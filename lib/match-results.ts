import type { CourtAssignment, RotationRound } from "./rotation";

export type MatchTeam = "A" | "B";
export type MatchStatus = "pending" | "completed";

export type MatchResult = {
  matchId: string;
  roundNumber: 1 | 2 | 3 | 4;
  courtNumber: 1 | 2 | 3;
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
  teamAScore: number | null;
  teamBScore: number | null;
  winnerTeam: MatchTeam | null;
  loserTeam: MatchTeam | null;
  status: MatchStatus;
  completedAt: string | null;
};

export type ScoreValidation =
  | { valid: true; teamAScore: number; teamBScore: number }
  | { valid: false; error: string };

export function getMatchId(roundNumber: number, courtNumber: number) {
  return `round-${roundNumber}-court-${courtNumber}`;
}

export function createPendingMatchResult(round: RotationRound, court: CourtAssignment): MatchResult {
  return {
    matchId: getMatchId(round.roundNumber, court.courtNumber),
    roundNumber: round.roundNumber,
    courtNumber: court.courtNumber,
    teamAPlayerIds: court.players.slice(0, 2).map((player) => player.id),
    teamBPlayerIds: court.players.slice(2, 4).map((player) => player.id),
    teamAScore: null,
    teamBScore: null,
    winnerTeam: null,
    loserTeam: null,
    status: "pending",
    completedAt: null,
  };
}

export function validateScoreInputs(teamAInput: string, teamBInput: string): ScoreValidation {
  const a = teamAInput.trim();
  const b = teamBInput.trim();
  if (!a || !b) return { valid: false, error: "請輸入兩隊比分。" };
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return { valid: false, error: "比分必須為整數。" };
  const teamAScore = Number(a);
  const teamBScore = Number(b);
  if (!Number.isSafeInteger(teamAScore) || !Number.isSafeInteger(teamBScore)) return { valid: false, error: "比分必須為有效整數。" };
  if (teamAScore < 0 || teamBScore < 0) return { valid: false, error: "比分不可小於 0。" };
  if (teamAScore === teamBScore) return { valid: false, error: "兩隊比分不可相同。" };
  return { valid: true, teamAScore, teamBScore };
}

export function completeMatchResult(
  pending: MatchResult,
  teamAInput: string,
  teamBInput: string,
  completedAt = new Date().toISOString(),
): MatchResult | { error: string } {
  if (pending.status === "completed") return pending;
  const validation = validateScoreInputs(teamAInput, teamBInput);
  if (!validation.valid) return validation;
  const winnerTeam: MatchTeam = validation.teamAScore > validation.teamBScore ? "A" : "B";
  return {
    ...pending,
    teamAScore: validation.teamAScore,
    teamBScore: validation.teamBScore,
    winnerTeam,
    loserTeam: winnerTeam === "A" ? "B" : "A",
    status: "completed",
    completedAt,
  };
}

export function isRoundComplete(matchResults: MatchResult[], roundNumber: number, courtCount: number) {
  return Array.from({ length: courtCount }, (_, index) => getMatchId(roundNumber, index + 1))
    .every((matchId) => matchResults.some((result) => result.matchId === matchId && result.status === "completed"));
}

export function mergeMatchResult(matchResults: MatchResult[], nextResult: MatchResult) {
  const existingIndex = matchResults.findIndex((result) => result.matchId === nextResult.matchId);
  if (existingIndex < 0) return [...matchResults, nextResult];
  return matchResults.map((result, index) => (index === existingIndex ? nextResult : result));
}
