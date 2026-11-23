import { describe, expect, it } from "vitest";

import { createDemoPlayers, demoPlayers } from "../lib/demo-session";
import { createSinglesRotationSchedule, createSmartRotationSchedule, createThirteenPlayerRotationSchedule, demoRotationStrategy } from "../lib/rotation";

describe("示範輪轉排程", () => {
  it("2 人建立一場 1v1 單打排程", () => {
    const schedule = createSinglesRotationSchedule(createDemoPlayers(2));
    expect(schedule.mode).toBe("singles");
    expect(schedule.rounds).toHaveLength(1);
    expect(schedule.rounds[0].courts).toHaveLength(1);
    expect(schedule.rounds[0].courts[0].players).toHaveLength(2);
  });

  it("建立四輪、每輪三面球場且每場四人的排程", () => {
    const schedule = demoRotationStrategy.createSchedule(demoPlayers, 0);

    expect(schedule.rounds).toHaveLength(4);
    schedule.rounds.forEach((round) => {
      expect(round.courts).toHaveLength(3);
      expect(round.courts.map((court) => court.players).flat()).toHaveLength(12);
      expect(new Set(round.courts.flatMap((court) => court.players.map((player) => player.id))).size).toBe(12);
      expect(round.courts.every((court) => court.players.length === 4)).toBe(true);
    });
  });

  it("讓每位球員至少輪換至三面不同球場", () => {
    const schedule = demoRotationStrategy.createSchedule(demoPlayers, 0);

    expect(schedule.minimumCourtVariety).toBeGreaterThanOrEqual(3);
  });

  it("重新產生時提供另一個仍符合規格的示範方案", () => {
    const original = demoRotationStrategy.createSchedule(demoPlayers, 0);
    const regenerated = demoRotationStrategy.createSchedule(demoPlayers, 1);

    expect(original.rounds[0].courts[0].players.map((player) => player.id)).not.toEqual(
      regenerated.rounds[0].courts[0].players.map((player) => player.id),
    );
    expect(regenerated.rounds.every((round) => round.courts.every((court) => court.players.length === 4))).toBe(true);
  });

  it("13 人模式每輪輪休 1 位，輪休者下一輪重新加入且四輪沒有重複輪休", () => {
    const players = createDemoPlayers(13);
    const schedule = createThirteenPlayerRotationSchedule(players, players[0].id, 0);
    const restingPlayerIds = schedule.rounds.map((round) => round.restingPlayer?.id);

    expect(schedule.rounds).toHaveLength(4);
    expect(restingPlayerIds).toEqual(["demo-01", "demo-02", "demo-03", "demo-04"]);
    expect(new Set(restingPlayerIds).size).toBe(4);

    schedule.rounds.forEach((round, roundIndex) => {
      const activePlayerIds = round.courts.flatMap((court) => court.players.map((player) => player.id));
      expect(round.restingPlayer).toBeDefined();
      expect(activePlayerIds).toHaveLength(12);
      expect(new Set(activePlayerIds).size).toBe(12);
      expect(activePlayerIds).not.toContain(round.restingPlayer?.id);
      if (roundIndex > 0) {
        expect(activePlayerIds).toContain(schedule.rounds[roundIndex - 1].restingPlayer?.id);
      }
    });
  });

  it("8–16 人均會建立實際變化的四輪球場分組與公平輪休", () => {
    const cases = [
      { playerCount: 8, courtCount: 2, restCount: 0 },
      { playerCount: 10, courtCount: 2, restCount: 2 },
      { playerCount: 11, courtCount: 2, restCount: 3 },
      { playerCount: 12, courtCount: 3, restCount: 0 },
      { playerCount: 13, courtCount: 3, restCount: 1 },
      { playerCount: 14, courtCount: 3, restCount: 2 },
      { playerCount: 15, courtCount: 3, restCount: 3 },
      { playerCount: 16, courtCount: 3, restCount: 4 },
    ];

    cases.forEach(({ playerCount, courtCount, restCount }) => {
      const players = createDemoPlayers(playerCount);
      const firstRestingPlayerId = playerCount % 2 !== 0 ? players[0].id : undefined;
      const schedule = createSmartRotationSchedule(players, 0, firstRestingPlayerId);
      const roundSignatures = schedule.rounds.map((round) => round.courts.flatMap((court) => court.players.map((player) => player.id)).join("-"));
      const restCounts = new Map(players.map((player) => [player.id, 0]));

      expect(schedule.rounds).toHaveLength(4);
      expect(new Set(roundSignatures).size).toBeGreaterThan(1);
      if (firstRestingPlayerId) {
        expect(schedule.rounds[0].restingPlayers?.map((player) => player.id)).toContain(firstRestingPlayerId);
      }
      schedule.rounds.forEach((round, roundIndex) => {
        const activePlayerIds = round.courts.flatMap((court) => court.players.map((player) => player.id));
        const restingPlayerIds = round.restingPlayers?.map((player) => player.id) ?? [];

        expect(round.courts).toHaveLength(courtCount);
        expect(round.courts.every((court) => court.players.length === 4)).toBe(true);
        expect(activePlayerIds).toHaveLength(playerCount - restCount);
        expect(new Set(activePlayerIds).size).toBe(playerCount - restCount);
        expect(restingPlayerIds).toHaveLength(restCount);
        restingPlayerIds.forEach((playerId) => restCounts.set(playerId, (restCounts.get(playerId) ?? 0) + 1));

        if (roundIndex > 0) {
          const previousRestingPlayerIds = schedule.rounds[roundIndex - 1].restingPlayers?.map((player) => player.id) ?? [];
          expect(restingPlayerIds.some((playerId) => previousRestingPlayerIds.includes(playerId))).toBe(false);
          previousRestingPlayerIds.forEach((playerId) => expect(activePlayerIds).toContain(playerId));
        }
      });

      const counts = [...restCounts.values()];
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    });
  });

  it("14、15、16 人符合輪休公平性，16 人四輪每人恰好輪休一次", () => {
    const expectations = [
      { playerCount: 14, expectedRestCount: 2 },
      { playerCount: 15, expectedRestCount: 3 },
      { playerCount: 16, expectedRestCount: 4 },
    ];

    expectations.forEach(({ playerCount, expectedRestCount }) => {
      const players = createDemoPlayers(playerCount);
      const schedule = createSmartRotationSchedule(players, 0);
      const restCounts = new Map(players.map((player) => [player.id, 0]));

      schedule.rounds.forEach((round, roundIndex) => {
        const restingIds = round.restingPlayers?.map((player) => player.id) ?? [];
        const activeIds = round.courts.flatMap((court) => court.players.map((player) => player.id));

        expect(restingIds).toHaveLength(expectedRestCount);
        expect(activeIds).toHaveLength(12);
        expect(new Set(activeIds).size).toBe(12);
        restingIds.forEach((id) => restCounts.set(id, (restCounts.get(id) ?? 0) + 1));
        expect(restingIds.every((id) => !activeIds.includes(id))).toBe(true);

        if (roundIndex > 0) {
          const previousRestingIds = schedule.rounds[roundIndex - 1].restingPlayers?.map((player) => player.id) ?? [];
          expect(previousRestingIds.every((id) => activeIds.includes(id))).toBe(true);
          expect(restingIds.some((id) => previousRestingIds.includes(id))).toBe(false);
        }
      });

      const counts = [...restCounts.values()];
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      if (playerCount === 16) {
        expect(counts.every((count) => count === 1)).toBe(true);
      }
    });
  });
});
