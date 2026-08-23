import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from "react";

export type ActivitySessionState = {
  checkedInPlayerIds: string[];
  rosterConfirmed: boolean;
  groupingConfirmed: boolean;
  completedRoundNumbers: number[];
  workflowStarted: boolean;
};

export const initialActivitySession: ActivitySessionState = {
  checkedInPlayerIds: [],
  rosterConfirmed: false,
  groupingConfirmed: false,
  completedRoundNumbers: [],
  workflowStarted: false,
};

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
  checkInPlayer: (playerId: string) => void;
  confirmRoster: () => void;
  clearGroupingConfirmation: () => void;
  confirmGrouping: () => void;
  confirmRoundComplete: (roundNumber: number) => void;
  clearRoundProgress: () => void;
  resetWorkflow: () => void;
};

const ActivitySessionContext = createContext<ActivitySessionContextValue | null>(null);

export function ActivitySessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<ActivitySessionState>(initialActivitySession);

  const beginCheckIn = useCallback(() => {
    setSession({ ...initialActivitySession, workflowStarted: true });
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

  const resetWorkflow = useCallback(() => setSession(initialActivitySession), []);

  const value = useMemo(
    () => ({
      ...session,
      beginCheckIn,
      checkInPlayer,
      confirmRoster,
      clearGroupingConfirmation,
      confirmGrouping,
      confirmRoundComplete,
      clearRoundProgress,
      resetWorkflow,
    }),
    [beginCheckIn, checkInPlayer, clearGroupingConfirmation, clearRoundProgress, confirmGrouping, confirmRoster, confirmRoundComplete, resetWorkflow, session],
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
