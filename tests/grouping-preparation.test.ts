import { describe, expect, it } from "vitest";

import { createGuestPlayer } from "../lib/activity-session";
import { createSmartGroups, type Player } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";

function buildRosterWithNewPlayer(totalPlayers: number): { players: Player[]; newPlayer: Player } {
  const existingPlayers: Player[] = Array.from({ length: totalPlayers - 1 }, (_, index): Player => ({
    id: `real-${index + 1}`,
    name: `真實球友${index + 1}`,
    skillLevel: [2.5, 3, 3.5, 4][index % 4],
    gender: index % 2 === 0 ? "女" : "男",
    status: "已報到" as const,
    previousGroup: index % 2 === 0 ? "A" : "B",
  }));
  const newPlayer = createGuestPlayer(existingPlayers, {
    name: `新球友${totalPlayers}`,
    skillLevel: 3,
    gender: "女",
  });
  return { players: [...existingPlayers, newPlayer], newPlayer };
}

describe("十至十三人分組資料流", () => {
  it.each([
    { totalPlayers: 10, expectedGroupSize: 5 },
    { totalPlayers: 11, expectedGroupSize: 5 },
    { totalPlayers: 12, expectedGroupSize: 6 },
    { totalPlayers: 13, expectedGroupSize: 6 },
  ])("$totalPlayers 人時，新球友存在於共享名單與智慧分組輸入", ({ totalPlayers, expectedGroupSize }) => {
    const { players, newPlayer } = buildRosterWithNewPlayer(totalPlayers);
    const prepared = prepareGroupingPlayers(
      players,
      totalPlayers % 2 === 0 ? undefined : players[0].id,
    );

    expect(prepared.sourcePlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: newPlayer.name }));
    expect(prepared.inputPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: newPlayer.name }));
    expect(prepared.inputPlayers).toHaveLength(totalPlayers % 2 === 0 ? totalPlayers : totalPlayers - 1);

    const result = createSmartGroups(prepared.inputPlayers);
    const groupedPlayers = result.groups.flatMap((group) => group.members);
    expect(groupedPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: newPlayer.name }));
    expect(result.groups[0].members).toHaveLength(expectedGroupSize);
    expect(result.groups[1].members).toHaveLength(expectedGroupSize);

    if (totalPlayers % 2 !== 0) {
      expect(prepared.restingPlayer).toEqual(expect.objectContaining({ id: players[0].id }));
    } else {
      expect(prepared.restingPlayer).toBeNull();
    }
  });
});
