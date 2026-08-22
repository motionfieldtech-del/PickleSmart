import type { Player } from "./grouping";

export type CourtAssignment = {
  courtNumber: 1 | 2 | 3;
  players: Player[];
};

export type RotationRound = {
  roundNumber: 1 | 2 | 3 | 4;
  timeLabel: string;
  courts: CourtAssignment[];
};

export type RotationSchedule = {
  rounds: RotationRound[];
  repeatPartnerCount: number;
  minimumCourtVariety: number;
};

export interface RotationStrategy {
  createSchedule(players: Player[], variation: number): RotationSchedule;
}

const TIME_LABELS = ["09:00 — 09:18", "09:20 — 09:38", "09:40 — 09:58", "10:00 — 10:18"];

// 已驗證的示範配置：每一輪依序為球場 1、2、3 的四位球員索引。
// 未來正式策略可實作 RotationStrategy 後取代此資料來源，頁面毋須調整。
const COURT_PLAYER_INDEXES = [
  [
    [2, 1, 0, 5],
    [3, 9, 6, 8],
    [10, 11, 4, 7],
  ],
  [
    [6, 7, 0, 1],
    [9, 5, 4, 3],
    [11, 8, 2, 10],
  ],
  [
    [11, 8, 4, 6],
    [7, 2, 10, 5],
    [9, 0, 3, 1],
  ],
  [
    [9, 10, 7, 3],
    [1, 0, 11, 8],
    [5, 2, 4, 6],
  ],
] as const;

function rotatePlayers(players: Player[], variation: number) {
  const offset = (variation * 3) % players.length;
  return players.map((_, index) => players[(index + offset) % players.length]);
}

function buildRounds(players: Player[]): RotationRound[] {
  return COURT_PLAYER_INDEXES.map((roundCourts, roundIndex) => {
    const courts: CourtAssignment[] = roundCourts.map((playerIndexes, courtIndex) => ({
      courtNumber: (courtIndex + 1) as CourtAssignment["courtNumber"],
      players: playerIndexes.map((playerIndex) => players[playerIndex]),
    }));

    return {
      roundNumber: (roundIndex + 1) as RotationRound["roundNumber"],
      timeLabel: TIME_LABELS[roundIndex],
      courts,
    };
  });
}

function calculateRepeatPartners(rounds: RotationRound[]) {
  const pairCounts = new Map<string, number>();

  rounds.forEach((round) => {
    round.courts.forEach((court) => {
      for (let first = 0; first < court.players.length; first += 1) {
        for (let second = first + 1; second < court.players.length; second += 1) {
          const pair = [court.players[first].id, court.players[second].id].sort().join("-");
          pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1);
        }
      }
    });
  });

  return [...pairCounts.values()].reduce((total, count) => total + Math.max(0, count - 1), 0);
}

function calculateMinimumCourtVariety(rounds: RotationRound[], players: Player[]) {
  return Math.min(
    ...players.map((player) => {
      const courts = new Set<number>();
      rounds.forEach((round) => {
        round.courts.forEach((court) => {
          if (court.players.some((candidate) => candidate.id === player.id)) {
            courts.add(court.courtNumber);
          }
        });
      });
      return courts.size;
    }),
  );
}

/**
 * 第一版為介面驗證用的可替換示範策略：固定四輪結構，並以不同起始位移生成替代方案。
 * 日後可用正式智慧輪轉演算法實作同一個 RotationStrategy 介面而不改動頁面。
 */
export const demoRotationStrategy: RotationStrategy = {
  createSchedule(players, variation) {
    if (players.length !== 12) {
      throw new Error("示範輪轉排程需要剛好 12 位球員。");
    }

    const rotatedPlayers = rotatePlayers(players, variation);
    const rounds = buildRounds(rotatedPlayers);

    return {
      rounds,
      repeatPartnerCount: calculateRepeatPartners(rounds),
      minimumCourtVariety: calculateMinimumCourtVariety(rounds, rotatedPlayers),
    };
  },
};
