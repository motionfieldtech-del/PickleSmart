import { describe, expect, it } from "vitest";

import { getParticipantCount } from "../lib/attendance";
import { createGuestPlayer } from "../lib/activity-session";
import { demoPlayers } from "../lib/grouping";

describe("活動參加名單", () => {
  it("首頁人數由共享今日名單推導，新增球友後會由 12 變為 13", () => {
    const newPlayer = createGuestPlayer(demoPlayers, { name: "林新球友", skillLevel: 3, gender: "女" });
    const todayPlayers = [...demoPlayers, newPlayer];

    expect(getParticipantCount(todayPlayers)).toBe(13);
    expect(todayPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: "林新球友" }));
  });
});
