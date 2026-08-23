import { describe, expect, it } from "vitest";

import { demoPlayers } from "../lib/demo-session";
import { demoRotationStrategy } from "../lib/rotation";

describe("示範輪轉排程", () => {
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
});
