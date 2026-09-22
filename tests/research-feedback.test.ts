import { describe, expect, it } from "vitest";

import { createFeedbackToken, createResearchActivity, buildFeedbackUrl, isValidRpe } from "../lib/research-types";
import { settleCompletedActivity, createInitialActivitySession, createGuestPlayer } from "../lib/activity-session";

function makeSession() {
  const initial = createInitialActivitySession();
  const first = createGuestPlayer([], { name: "研究球友甲", skillLevel: 2.5, gender: "男" });
  const second = createGuestPlayer([first], { name: "研究球友乙", skillLevel: 3, gender: "女" });
  return {
    ...initial,
    todayPlayers: [first, second],
    checkedInPlayerIds: [first.id, second.id],
    newPlayerThisSessionIds: [first.id, second.id],
    rosterConfirmed: true,
    groupingConfirmed: true,
    completedRoundNumbers: [1, 2, 3, 4],
  };
}

describe("research feedback P0", () => {
  it("creates unique opaque activity IDs and feedback tokens", () => {
    const activityA = createResearchActivity();
    const activityB = createResearchActivity();
    expect(activityA.activityId).not.toBe(activityB.activityId);
    expect(createFeedbackToken()).not.toBe(createFeedbackToken());
    expect(activityA.activityId).not.toContain("研究");
  });

  it("builds a token-only feedback URL", () => {
    const url = buildFeedbackUrl("feedback-secret-token", "https://research.example.test/");
    expect(url).toBe("https://research.example.test/feedback/feedback-secret-token");
    expect(url).not.toContain("participant");
  });

  it("validates the existing RPE 6–20 range", () => {
    expect(isValidRpe(6)).toBe(true);
    expect(isValidRpe(20)).toBe(true);
    expect(isValidRpe(5)).toBe(false);
    expect(isValidRpe(21)).toBe(false);
    expect(isValidRpe(6.5)).toBe(false);
  });

  it("creates research metadata only when an official activity is completed", () => {
    const settled = settleCompletedActivity(makeSession(), "keep");
    expect(settled.nextSession.completedResearchActivity?.activityId).toMatch(/^activity-/);
    expect(settled.nextSession.completedResearchActivity?.feedbackToken).toMatch(/^feedback-/);
    expect(settled.nextSession.completedResearchActivity?.condition).toBe("smart");
    expect(settled.nextSession.completedResearchActivity?.sessionNumber).toBe(1);
    expect(settled.summary.completedRoundCount).toBe(4);
    expect(settled.nextSession.todayPlayers).toHaveLength(0);
  });

  it("does not include demo IDs in generated research activity metadata", () => {
    const settled = settleCompletedActivity(makeSession(), "delete-new");
    expect(settled.nextSession.completedResearchActivity?.activityId).not.toContain("demo-");
    expect(settled.removedPlayerIds).toHaveLength(2);
  });
});
