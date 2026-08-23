import type { Player } from "./grouping";

export type PreparedGrouping = {
  sourcePlayers: Player[];
  inputPlayers: Player[];
  restingPlayer: Player | null;
};

/**
 * 將已報到名單準備為既有兩組等量分組核心可接受的偶數輸入。
 * 奇數人時由主持人明確選定一位本輪輪休，避免偷偷遺漏任何球友。
 */
export function prepareGroupingPlayers(players: Player[], restingPlayerId?: string): PreparedGrouping {
  if (players.length < 2) {
    throw new Error("請至少完成 2 位球員報到後，再進行示範分組。");
  }

  if (players.length % 2 === 0) {
    return { sourcePlayers: [...players], inputPlayers: [...players], restingPlayer: null };
  }

  const restingPlayer = players.find((player) => player.id === restingPlayerId);
  if (!restingPlayer) {
    throw new Error("目前人數為奇數，請先選擇 1 位本輪輪休球員。");
  }

  return {
    sourcePlayers: [...players],
    inputPlayers: players.filter((player) => player.id !== restingPlayer.id),
    restingPlayer,
  };
}
