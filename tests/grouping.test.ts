import { describe, expect, it } from "vitest";

import { createSmartGroups, demoPlayers } from "../lib/grouping";

describe("智慧分組", () => {
  it("將示範球員平均分為兩組，且球技平均值相同", () => {
    const result = createSmartGroups(demoPlayers);
    const [firstGroup, secondGroup] = result.groups;

    expect(firstGroup.members).toHaveLength(6);
    expect(secondGroup.members).toHaveLength(6);
    expect(firstGroup.averageSkill).toBeCloseTo(secondGroup.averageSkill, 1);
  });

  it("讓兩組維持男女混合，並盡量降低連續同組的人數", () => {
    const result = createSmartGroups(demoPlayers);

    expect(result.groups.every((group) => group.femaleCount > 0 && group.maleCount > 0)).toBe(true);
    expect(result.repeatCount).toBeLessThanOrEqual(2);
  });

  it("重新分組提供不同的平衡候選方案", () => {
    const initial = createSmartGroups(demoPlayers, 0);
    const alternative = createSmartGroups(demoPlayers, 1);

    expect(initial.groups[0].members.map((player) => player.id)).not.toEqual(
      alternative.groups[0].members.map((player) => player.id),
    );
  });
});
