import type { Player } from "./grouping";

export type CourtAssignment = {
  courtNumber: 1 | 2 | 3;
  players: Player[];
};

export type RotationRound = {
  roundNumber: 1 | 2 | 3 | 4;
  timeLabel: string;
  courts: CourtAssignment[];
  /** 本輪所有輪休者；12 人既有排程維持未設定。 */
  restingPlayers?: Player[];
  /** 相容既有 13 人顯示與測試的第一位輪休者。 */
  restingPlayer?: Player;
};

export type RotationSchedule = {
  rounds: RotationRound[];
  repeatPartnerCount: number;
  minimumCourtVariety: number;
  mode?: "doubles-rotation" | "singles";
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

function getRestCount(playerCount: number) {
  if (playerCount <= 8 || playerCount === 12) {
    return 0;
  }
  if (playerCount >= 9 && playerCount <= 11) {
    return playerCount - 8;
  }
  if (playerCount >= 12 && playerCount <= 16) {
    return playerCount - 12;
  }
  return 0;
}

/**
 * 8 至 16 人的現場智慧輪轉：8 人與 12 人全員上場；9 至 11 人使用兩面球場，
 * 13 至 16 人使用三面球場。輪休名單每輪往後輪替，確保上一輪輪休者不會連續休息。
 */
export function createSmartRotationSchedule(
  players: Player[],
  variation: number,
  firstRestingPlayerId?: string,
): RotationSchedule {
  if (players.length < 8 || players.length > 16) {
    throw new Error("智慧輪轉排程需要 8 至 16 位已報到球員。");
  }

  if (players.length === 12) {
    return demoRotationStrategy.createSchedule(players, variation);
  }

  const restCount = getRestCount(players.length);
  const selectedRestingIndex = firstRestingPlayerId
    ? players.findIndex((player) => player.id === firstRestingPlayerId)
    : (variation * Math.max(restCount, 1)) % players.length;

  if (firstRestingPlayerId && selectedRestingIndex < 0) {
    throw new Error("第一輪輪休球員必須存在於正式名單中。");
  }

  const rounds: RotationRound[] = TIME_LABELS.map((timeLabel, roundIndex) => {
    const restingPlayers = Array.from(
      { length: restCount },
      (_, restIndex) => players[(selectedRestingIndex + roundIndex * restCount + restIndex) % players.length],
    );
    const restingPlayerIds = new Set(restingPlayers.map((player) => player.id));
    const activePlayers = players.filter((player) => !restingPlayerIds.has(player.id));
    const rotatedPlayers = rotatePlayers(activePlayers, variation + roundIndex);
    const courts: CourtAssignment[] = Array.from({ length: activePlayers.length / 4 }, (_, courtIndex) => ({
      courtNumber: (courtIndex + 1) as CourtAssignment["courtNumber"],
      players: rotatedPlayers.slice(courtIndex * 4, courtIndex * 4 + 4),
    }));

    return {
      roundNumber: (roundIndex + 1) as RotationRound["roundNumber"],
      timeLabel,
      courts,
      ...(restingPlayers.length > 0 ? { restingPlayers, restingPlayer: restingPlayers[0] } : {}),
    };
  });

  return {
    rounds,
    repeatPartnerCount: calculateRepeatPartners(rounds),
    minimumCourtVariety: calculateMinimumCourtVariety(rounds, players),
  };
}

/** 方案 A：兩位已報到球員進行一場 1v1 正式單打；不改變多人四輪規則。 */
export function createSinglesRotationSchedule(players: Player[]): RotationSchedule {
  if (players.length !== 2) {
    throw new Error("單打排程需要剛好 2 位已報到球員。");
  }
  const round: RotationRound = {
    roundNumber: 1,
    timeLabel: TIME_LABELS[0],
    courts: [{ courtNumber: 1, players: [...players] }],
  };
  return {
    rounds: [round],
    repeatPartnerCount: 0,
    minimumCourtVariety: 1,
    mode: "singles",
  };
}

/** 13 人模式保留既有公開介面，並改由通用的 8 至 16 人輪轉策略處理。 */
export function createThirteenPlayerRotationSchedule(
  players: Player[],
  firstRestingPlayerId: string,
  variation: number,
): RotationSchedule {
  if (players.length !== 13) {
    throw new Error("13 人輪休排程需要剛好 13 位球員。");
  }
  return createSmartRotationSchedule(players, variation, firstRestingPlayerId);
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
