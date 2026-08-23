import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from "react";

import type { Player } from "./grouping";

export type NewPlayerDetails = Pick<Player, "name" | "skillLevel" | "gender">;

export type ActivitySessionState = {
  todayPlayers: Player[];
  checkedInPlayerIds: string[];
  rosterConfirmed: boolean;
  groupingConfirmed: boolean;
  completedRoundNumbers: number[];
  workflowStarted: boolean;
  restingPlayerId: string | null;
};

/** 正式活動只由使用者新增的真實球友建立；絕不載入示範 NPC。 */
export function createInitialActivitySession(initialPlayers: Player[] = []): ActivitySessionState {
  return {
    todayPlayers: initialPlayers.map((player) => ({ ...player })),
    checkedInPlayerIds: [],
    rosterConfirmed: false,
    groupingConfirmed: false,
    completedRoundNumbers: [],
    workflowStarted: false,
    restingPlayerId: null,
  };
}

export const initialActivitySession: ActivitySessionState = createInitialActivitySession();

export function createGuestPlayer(existingPlayers: Player[], details: NewPlayerDetails): Player {
  const sequence = existingPlayers.filter((player) => player.id.startsWith("guest-")).length + 1;
  return {
    id: `guest-${sequence}`,
    name: details.name.trim(),
    skillLevel: details.skillLevel,
    gender: details.gender,
    status: "已報到",
    previousGroup: sequence % 2 === 0 ? "B" : "A",
  };
}

/** 只記錄一次報到，不改變既有 Player 示範資料結構。 */
export function recordCheckIn(checkedInPlayerIds: string[], playerId: string) {
  return checkedInPlayerIds.includes(playerId) ? checkedInPlayerIds : [...checkedInPlayerIds, playerId];
}

/** 主持人確認完成本輪後，才能前進到下一輪。 */
export function canEnterNextRound(completedRoundNumbers: number[], currentRoundNumber: number, totalRounds = 4) {
  return currentRoundNumber < totalRounds && completedRoundNumbers.includes(currentRoundNumber);
}

type ActivitySessionContextValue = ActivitySessionState & {
  beginCheckIn: () => void;
  addGuestPlayer: (details: NewPlayerDetails) => boolean;
  checkInPlayer: (playerId: string) => void;
  confirmRoster: () => void;
  clearGroupingConfirmation: () => void;
  confirmGrouping: () => void;
  selectRestingPlayer: (playerId: string) => void;
  confirmRoundComplete: (roundNumber: number) => void;
  clearRoundProgress: () => void;
  resetWorkflow: () => void;
};

const ActivitySessionContext = createContext<ActivitySessionContextValue | null>(null);

export function ActivitySessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<ActivitySessionState>(createInitialActivitySession);

  const beginCheckIn = useCallback(() => {
    setSession((current) => ({ ...current, workflowStarted: true }));
  }, []);

  const addGuestPlayer = useCallback((details: NewPlayerDetails) => {
    if (!details.name.trim()) {
      return false;
    }

    setSession((current) => {
      if (current.rosterConfirmed) {
        return current;
      }

      const guestPlayer = createGuestPlayer(current.todayPlayers, details);
      return {
        ...current,
        todayPlayers: [...current.todayPlayers, guestPlayer],
        checkedInPlayerIds: recordCheckIn(current.checkedInPlayerIds, guestPlayer.id),
        workflowStarted: true,
      };
    });
    return true;
  }, []);

  const checkInPlayer = useCallback((playerId: string) => {
    setSession((current) => ({
      ...current,
      workflowStarted: true,
      checkedInPlayerIds: current.rosterConfirmed ? current.checkedInPlayerIds : recordCheckIn(current.checkedInPlayerIds, playerId),
    }));
  }, []);

  const confirmRoster = useCallback(() => {
    setSession((current) => ({ ...current, rosterConfirmed: true, workflowStarted: true }));
  }, []);

  const clearGroupingConfirmation = useCallback(() => {
    setSession((current) => ({ ...current, groupingConfirmed: false }));
  }, []);

  const confirmGrouping = useCallback(() => {
    setSession((current) => ({ ...current, groupingConfirmed: true, workflowStarted: true }));
  }, []);

  const selectRestingPlayer = useCallback((playerId: string) => {
    setSession((current) => ({ ...current, restingPlayerId: playerId, workflowStarted: true }));
  }, []);

  const confirmRoundComplete = useCallback((roundNumber: number) => {
    setSession((current) => ({
      ...current,
      completedRoundNumbers: current.completedRoundNumbers.includes(roundNumber)
        ? current.completedRoundNumbers
        : [...current.completedRoundNumbers, roundNumber],
      workflowStarted: true,
    }));
  }, []);

  const clearRoundProgress = useCallback(() => {
    setSession((current) => ({ ...current, completedRoundNumbers: [] }));
  }, []);

  const resetWorkflow = useCallback(() => setSession(createInitialActivitySession()), []);

  const value = useMemo(
    () => ({
      ...session,
      beginCheckIn,
      addGuestPlayer,
      checkInPlayer,
      confirmRoster,
      clearGroupingConfirmation,
      confirmGrouping,
      selectRestingPlayer,
      confirmRoundComplete,
      clearRoundProgress,
      resetWorkflow,
    }),
    [addGuestPlayer, beginCheckIn, checkInPlayer, clearGroupingConfirmation, clearRoundProgress, confirmGrouping, confirmRoster, confirmRoundComplete, resetWorkflow, selectRestingPlayer, session],
  );

  return <ActivitySessionContext.Provider value={value}>{children}</ActivitySessionContext.Provider>;
}

export function useActivitySession() {
  const context = useContext(ActivitySessionContext);
  if (!context) {
    throw new Error("useActivitySession 必須在 ActivitySessionProvider 內使用。");
  }
  return context;
}
