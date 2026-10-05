import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

import { classifyActivityLoad } from "./activity-load";
import { calculateAfs, type AfsResult } from "./afs";
import type { Player } from "./grouping";
import type { RotationSchedule } from "./rotation";
import type { MatchResult } from "./match-results";
import { createResearchActivity, type ResearchActivity, type ResearchActivityInput } from "./research-types";
import { researchFeedbackRepository } from "./research-feedback-repository";
import { ACTIVITY_SESSION_STORAGE_KEY, localPersistenceAdapter, type PersistenceAdapter, PersistenceFormatError } from "./persistence-adapter";

export type NewPlayerDetails = Pick<Player, "name" | "skillLevel" | "gender">;
export type ActivityEndChoice = "keep" | "delete-new";
export type CompletedActivitySummary = {
  participantCount: number;
  completedRoundCount: number;
  groupingCompleted: boolean;
  status: "已完成";
  afsResult: AfsResult;
  /** Completed activity result snapshot retained after active-session reset. */
  matchResultsSnapshot: MatchResult[];
  rotationScheduleSnapshot: RotationSchedule | null;
};

export type ActivitySessionState = {
  /** 本機球友資料庫；只保存正式真實球友，絕不含示範 NPC。 */
  savedPlayers: Player[];
  /** 本次正式活動參加者；首頁、正式分組與輪轉唯一讀取此清單。 */
  todayPlayers: Player[];
  /** 本次由「我要參加」建立的真實球友 ID；刪除操作只會使用此清單。 */
  newPlayerThisSessionIds: string[];
  checkedInPlayerIds: string[];
  rosterConfirmed: boolean;
  groupingConfirmed: boolean;
  completedRoundNumbers: number[];
  workflowStarted: boolean;
  restingPlayerId: string | null;
  completedActivitySummary: CompletedActivitySummary | null;
  completedResearchActivity: ResearchActivity | null;
  researchActivityConfig: ResearchActivityInput | null;
  groupingParticipantIds: string[] | null;
  rotationSchedule: RotationSchedule | null;
  matchResults: MatchResult[];
};

export type RosterConfirmationGuardMessage = {
  title: "尚未完成今日確認";
  message: "請先完成今日名單確認，才能進入下一步。";
  actionLabel: "返回今日名單";
};

/** 今日名單確認是正式流程前進的唯一條件；不以報到、RPE 或分組狀態替代。 */
export function canProceedAfterRosterConfirmation(session: Pick<ActivitySessionState, "rosterConfirmed">): boolean {
  return session.rosterConfirmed === true;
}

/** 集中管理今日名單尚未確認時的使用者提示。 */
export function getRosterConfirmationGuardMessage(): RosterConfirmationGuardMessage {
  return {
    title: "尚未完成今日確認",
    message: "請先完成今日名單確認，才能進入下一步。",
    actionLabel: "返回今日名單",
  };
}

/** 正式活動只由真實球友建立；不會載入任何示範 NPC。 */
export function createInitialActivitySession(initialPlayers: Player[] = [], savedPlayers: Player[] = []): ActivitySessionState {
  return {
    savedPlayers: savedPlayers.map((player) => ({ ...player })),
    todayPlayers: initialPlayers.map((player) => ({ ...player })),
    newPlayerThisSessionIds: [],
    checkedInPlayerIds: [],
    rosterConfirmed: false,
    groupingConfirmed: false,
    completedRoundNumbers: [],
    workflowStarted: false,
    restingPlayerId: null,
    completedActivitySummary: null,
    completedResearchActivity: null,
    researchActivityConfig: null,
    groupingParticipantIds: null,
    rotationSchedule: null,
    matchResults: [],
  };
}

export const initialActivitySession: ActivitySessionState = createInitialActivitySession();

function isOfficialPlayer(value: unknown): value is Player {
  if (!value || typeof value !== "object") {
    return false;
  }
  const player = value as Partial<Player>;
  return typeof player.id === "string"
    && !player.id.startsWith("demo-")
    && typeof player.name === "string"
    && typeof player.skillLevel === "number"
    && (player.gender === "男" || player.gender === "女")
    && player.status === "已報到"
    && typeof player.previousGroup === "string";
}

function normalizePlayerActivityLoad(player: Player): Player {
  if (typeof player.rpe === "number" && Number.isInteger(player.rpe) && player.rpe >= 6 && player.rpe <= 20) {
    return { ...player, rpe: player.rpe, activityLoadLevel: classifyActivityLoad(player.rpe).loadLevel };
  }

  const { rpe: _rpe, activityLoadLevel: _activityLoadLevel, ...withoutActivityLoad } = player;
  return withoutActivityLoad;
}

function stripPlayerActivityLoad(player: Player): Player {
  const { rpe: _rpe, activityLoadLevel: _activityLoadLevel, ...withoutActivityLoad } = player;
  return withoutActivityLoad;
}

/** 名單確認至少需要兩位正式球友已報到；不足時不可保留分組或輪轉進度。 */
function normalizeRosterConfirmation(session: ActivitySessionState): ActivitySessionState {
  const validTodayPlayerIds = new Set(session.todayPlayers.map((player) => player.id));
  const checkedInPlayerIds = session.checkedInPlayerIds.filter((id) => validTodayPlayerIds.has(id));
  const hasMinimumRosterSize = checkedInPlayerIds.length >= 2;

  if (hasMinimumRosterSize) {
    return checkedInPlayerIds.length === session.checkedInPlayerIds.length
      ? session
      : { ...session, checkedInPlayerIds };
  }

  return {
    ...session,
    checkedInPlayerIds,
    rosterConfirmed: false,
    groupingConfirmed: false,
    completedRoundNumbers: [],
    restingPlayerId: null,
  };
}

/** 僅還原正式真實玩家資料；即使儲存內容被污染，也會捨棄示範 NPC。 */
export function restoreActivitySession(value: unknown): ActivitySessionState {
  if (!value || typeof value !== "object") {
    return createInitialActivitySession();
  }
  const stored = value as Partial<ActivitySessionState>;
  const savedPlayers = Array.isArray(stored.savedPlayers)
    ? stored.savedPlayers.filter(isOfficialPlayer).map(stripPlayerActivityLoad)
    : [];
  const todayPlayers = Array.isArray(stored.todayPlayers)
    ? stored.todayPlayers.filter(isOfficialPlayer).map(normalizePlayerActivityLoad)
    : [];
  const validTodayPlayerIds = new Set(todayPlayers.map((player) => player.id));
  const checkedInPlayerIds = Array.isArray(stored.checkedInPlayerIds) ? stored.checkedInPlayerIds.filter((id): id is string => typeof id === "string" && validTodayPlayerIds.has(id)) : [];
  const newPlayerThisSessionIds = Array.isArray(stored.newPlayerThisSessionIds) ? stored.newPlayerThisSessionIds.filter((id): id is string => typeof id === "string" && validTodayPlayerIds.has(id)) : [];
  const completedRoundNumbers = Array.isArray(stored.completedRoundNumbers) ? stored.completedRoundNumbers.filter((round): round is number => typeof round === "number" && round >= 1 && round <= 4) : [];
  const completedActivitySummary = stored.completedActivitySummary && typeof stored.completedActivitySummary === "object"
    ? {
      ...(stored.completedActivitySummary as CompletedActivitySummary),
      matchResultsSnapshot: Array.isArray((stored.completedActivitySummary as Partial<CompletedActivitySummary>).matchResultsSnapshot)
        ? (stored.completedActivitySummary as Partial<CompletedActivitySummary>).matchResultsSnapshot as MatchResult[]
        : [],
      rotationScheduleSnapshot: (stored.completedActivitySummary as Partial<CompletedActivitySummary>).rotationScheduleSnapshot ?? null,
    }
    : null;

  return normalizeRosterConfirmation({
    ...createInitialActivitySession(todayPlayers, savedPlayers),
    checkedInPlayerIds,
    newPlayerThisSessionIds,
    rosterConfirmed: stored.rosterConfirmed === true,
    groupingConfirmed: stored.groupingConfirmed === true,
    completedRoundNumbers,
    workflowStarted: stored.workflowStarted === true,
    restingPlayerId: typeof stored.restingPlayerId === "string" && validTodayPlayerIds.has(stored.restingPlayerId) ? stored.restingPlayerId : null,
    completedActivitySummary,
    completedResearchActivity: stored.completedResearchActivity && typeof stored.completedResearchActivity === "object"
      ? stored.completedResearchActivity as ResearchActivity
      : null,
    researchActivityConfig: stored.researchActivityConfig && typeof stored.researchActivityConfig === "object"
      ? stored.researchActivityConfig as ResearchActivityInput
      : null,
    groupingParticipantIds: Array.isArray(stored.groupingParticipantIds)
      ? stored.groupingParticipantIds.filter((id): id is string => typeof id === "string" && validTodayPlayerIds.has(id))
      : null,
    rotationSchedule: stored.rotationSchedule && typeof stored.rotationSchedule === "object"
      ? stored.rotationSchedule as RotationSchedule
      : null,
    matchResults: Array.isArray(stored.matchResults) ? stored.matchResults as MatchResult[] : [],
  });
}

export function createGuestPlayer(existingPlayers: Player[], details: NewPlayerDetails): Player {
  const usedGuestIds = new Set(existingPlayers.filter((player) => player.id.startsWith("guest-")).map((player) => player.id));
  let sequence = 1;
  while (usedGuestIds.has(`guest-${sequence}`)) {
    sequence += 1;
  }

  return {
    id: `guest-${sequence}`,
    name: details.name.trim(),
    skillLevel: details.skillLevel,
    gender: details.gender,
    status: "已報到",
    previousGroup: sequence % 2 === 0 ? "B" : "A",
  };
}

/** 只記錄一次報到，不改變既有 Player 資料結構。 */
export function recordCheckIn(checkedInPlayerIds: string[], playerId: string) {
  return checkedInPlayerIds.includes(playerId) ? checkedInPlayerIds : [...checkedInPlayerIds, playerId];
}

/** 主持人確認完成本輪後，才能前進到下一輪。 */
export function canEnterNextRound(completedRoundNumbers: number[], currentRoundNumber: number, totalRounds = 4) {
  return currentRoundNumber < totalRounds && completedRoundNumbers.includes(currentRoundNumber);
}

export function getNewPlayersThisSession(session: ActivitySessionState) {
  const newPlayerIds = new Set(session.newPlayerThisSessionIds);
  return session.todayPlayers.filter((player) => newPlayerIds.has(player.id));
}

function mergeSavedPlayers(existingPlayers: Player[], playersToKeep: Player[]) {
  const existingIds = new Set(existingPlayers.map((player) => player.id));
  return [...existingPlayers, ...playersToKeep.filter((player) => !existingIds.has(player.id)).map(stripPlayerActivityLoad)];
}

/**
 * 結束正式活動的純資料轉換：今日活動清空；只有本次新增球友可被保留或刪除。
 * savedPlayers 與示範 NPC 沒有任何交集，示範資料永遠不在此函式輸入中。
 */
export function settleCompletedActivity(session: ActivitySessionState, choice: ActivityEndChoice) {
  const newPlayers = getNewPlayersThisSession(session);
  const savedPlayers = choice === "keep" ? mergeSavedPlayers(session.savedPlayers, newPlayers) : session.savedPlayers;
  const researchActivity = session.researchActivityConfig ? createResearchActivity(session.researchActivityConfig) : null;
  const summary: CompletedActivitySummary = {
    participantCount: session.todayPlayers.length,
    completedRoundCount: session.completedRoundNumbers.length,
    groupingCompleted: session.groupingConfirmed,
    status: "已完成",
    matchResultsSnapshot: session.matchResults.map((result) => ({ ...result, teamAPlayerIds: [...result.teamAPlayerIds], teamBPlayerIds: [...result.teamBPlayerIds] })),
    rotationScheduleSnapshot: session.rotationSchedule ? JSON.parse(JSON.stringify(session.rotationSchedule)) as RotationSchedule : null,
    afsResult: calculateAfs({
      activityId: researchActivity?.activityId,
      participants: session.todayPlayers.filter((player) => session.checkedInPlayerIds.includes(player.id)),
      schedule: session.rotationSchedule ?? undefined,
      completedRoundNumbers: session.completedRoundNumbers,
      rosterConfirmed: session.rosterConfirmed,
      groupingConfirmed: session.groupingConfirmed,
      groupingParticipantIds: session.groupingParticipantIds ?? undefined,
      activityCompleted: true,
    }),
  };
  const nextSession = createInitialActivitySession([], savedPlayers);

  return {
    nextSession: { ...nextSession, completedActivitySummary: summary, completedResearchActivity: researchActivity },
    savedPlayers,
    summary,
    removedPlayerIds: choice === "delete-new" ? newPlayers.map((player) => player.id) : [],
  };
}

type ActivitySessionContextValue = ActivitySessionState & {
  newPlayersThisSession: Player[];
  beginCheckIn: () => void;
  addGuestPlayer: (details: NewPlayerDetails) => boolean;
  addSavedPlayerToActivity: (playerId: string) => boolean;
  setPlayerRpe: (playerId: string, rpe: number) => boolean;
  checkInPlayer: (playerId: string) => void;
  confirmRoster: () => void;
  clearGroupingConfirmation: () => void;
  confirmGrouping: () => void;
  selectRestingPlayer: (playerId: string) => void;
  confirmRoundComplete: (roundNumber: number) => void;
  clearRoundProgress: () => void;
  completeActivity: (choice: ActivityEndChoice) => void;
  configureResearchActivity: (config: ResearchActivityInput) => void;
  setGroupingParticipantIds: (ids: string[]) => void;
  setRotationSchedule: (schedule: RotationSchedule) => void;
  setMatchResults: (results: MatchResult[]) => void;
  clearMatchResults: () => void;
  clearCompletedActivitySummary: () => void;
  resetWorkflow: () => void;
  isSessionRestored: boolean;
  persistenceRecoveryNeeded: boolean;
};

const ActivitySessionContext = createContext<ActivitySessionContextValue | null>(null);

export function ActivitySessionProvider({ children, persistenceAdapter = localPersistenceAdapter }: PropsWithChildren & { persistenceAdapter?: PersistenceAdapter }) {
  const [session, setSession] = useState<ActivitySessionState>(createInitialActivitySession);
  const [isSessionRestored, setIsSessionRestored] = useState(false);
  const [persistenceRecoveryNeeded, setPersistenceRecoveryNeeded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    persistenceAdapter.read<ActivitySessionState>(ACTIVITY_SESSION_STORAGE_KEY)
      .then((storedSession) => {
        if (isMounted && storedSession) {
          setSession(restoreActivitySession(storedSession.data));
        }
      })
      .catch((error: unknown) => {
        if (isMounted && error instanceof PersistenceFormatError) {
          setPersistenceRecoveryNeeded(true);
        }
        // 儲存失敗時維持當前空白正式活動，不影響示範教學，也不覆寫原始損壞資料。
      })
      .finally(() => {
        if (isMounted) {
          setIsSessionRestored(true);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [persistenceAdapter]);

  useEffect(() => {
    if (!isSessionRestored || persistenceRecoveryNeeded) {
      return;
    }
    persistenceAdapter.write(ACTIVITY_SESSION_STORAGE_KEY, session).catch(() => {
      // 儲存失敗時仍可完成目前本機活動；不會改寫任何示範資料。
    });
  }, [isSessionRestored, persistenceAdapter, persistenceRecoveryNeeded, session]);

  useEffect(() => {
    if (isSessionRestored) {
      setSession((current) => normalizeRosterConfirmation(current));
    }
  }, [isSessionRestored]);

  const beginCheckIn = useCallback(() => {
    setSession((current) => ({ ...current, workflowStarted: true, completedActivitySummary: null }));
  }, []);

  const addGuestPlayer = useCallback((details: NewPlayerDetails) => {
    if (!details.name.trim()) {
      return false;
    }

    setSession((current) => {
      if (current.rosterConfirmed) {
        return current;
      }

      const guestPlayer = createGuestPlayer([...current.savedPlayers, ...current.todayPlayers], details);
      return {
        ...current,
        todayPlayers: [...current.todayPlayers, guestPlayer],
        newPlayerThisSessionIds: recordCheckIn(current.newPlayerThisSessionIds, guestPlayer.id),
        checkedInPlayerIds: recordCheckIn(current.checkedInPlayerIds, guestPlayer.id),
        workflowStarted: true,
        completedActivitySummary: null,
      };
    });
    return true;
  }, []);

  const addSavedPlayerToActivity = useCallback((playerId: string) => {
    if (session.rosterConfirmed || session.todayPlayers.some((player) => player.id === playerId)) {
      return false;
    }
    const savedPlayer = session.savedPlayers.find((player) => player.id === playerId);
    if (!savedPlayer) {
      return false;
    }
    setSession((current) => ({
      ...current,
      todayPlayers: [...current.todayPlayers, { ...savedPlayer }],
      workflowStarted: true,
      completedActivitySummary: null,
    }));
    return true;
  }, [session.rosterConfirmed, session.savedPlayers, session.todayPlayers]);

  const setPlayerRpe = useCallback((playerId: string, rpe: number) => {
    if (!Number.isInteger(rpe) || rpe < 6 || rpe > 20) {
      return false;
    }

    setSession((current) => ({
      ...current,
      todayPlayers: current.todayPlayers.map((player) =>
        player.id === playerId ? { ...player, rpe, activityLoadLevel: classifyActivityLoad(rpe).loadLevel } : player,
      ),
      workflowStarted: true,
      completedActivitySummary: null,
    }));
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
    setSession((current) => {
      const normalized = normalizeRosterConfirmation(current);
      if (normalized.checkedInPlayerIds.length < 2) {
        return normalized;
      }
      return { ...normalized, rosterConfirmed: true, workflowStarted: true };
    });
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

  const completeActivity = useCallback((choice: ActivityEndChoice) => {
    setSession((current) => {
      const settled = settleCompletedActivity(current, choice);
      if (settled.nextSession.completedResearchActivity) {
        void researchFeedbackRepository.createActivity(settled.nextSession.completedResearchActivity);
      }
      return settled.nextSession;
    });
  }, []);

  const configureResearchActivity = useCallback((config: ResearchActivityInput) => {
    setSession((current) => ({ ...current, researchActivityConfig: config }));
  }, []);

  const setGroupingParticipantIds = useCallback((ids: string[]) => {
    setSession((current) => ({ ...current, groupingParticipantIds: [...ids] }));
  }, []);

  const setRotationSchedule = useCallback((schedule: RotationSchedule) => {
    setSession((current) => ({ ...current, rotationSchedule: schedule }));
  }, []);

  const setMatchResults = useCallback((results: MatchResult[]) => {
    setSession((current) => ({ ...current, matchResults: results }));
  }, []);

  const clearMatchResults = useCallback(() => {
    setSession((current) => ({ ...current, matchResults: [] }));
  }, []);

  const clearCompletedActivitySummary = useCallback(() => {
    setSession((current) => ({ ...current, completedActivitySummary: null }));
  }, []);

  const resetWorkflow = useCallback(() => {
    setSession((current) => createInitialActivitySession([], current.savedPlayers));
  }, []);

  const newPlayersThisSession = useMemo(() => getNewPlayersThisSession(session), [session]);
  const value = useMemo(
    () => ({
      ...session,
      isSessionRestored,
      persistenceRecoveryNeeded,
      newPlayersThisSession,
      beginCheckIn,
      addGuestPlayer,
      addSavedPlayerToActivity,
      setPlayerRpe,
      checkInPlayer,
      confirmRoster,
      clearGroupingConfirmation,
      confirmGrouping,
      selectRestingPlayer,
      confirmRoundComplete,
      clearRoundProgress,
      completeActivity,
      configureResearchActivity,
      setGroupingParticipantIds,
      setRotationSchedule,
      setMatchResults,
      clearMatchResults,
      clearCompletedActivitySummary,
      resetWorkflow,
    }),
    [addGuestPlayer, addSavedPlayerToActivity, beginCheckIn, checkInPlayer, clearCompletedActivitySummary, clearGroupingConfirmation, clearMatchResults, clearRoundProgress, completeActivity, configureResearchActivity, confirmGrouping, confirmRoster, confirmRoundComplete, isSessionRestored, newPlayersThisSession, persistenceRecoveryNeeded, resetWorkflow, selectRestingPlayer, session, setGroupingParticipantIds, setMatchResults, setPlayerRpe, setRotationSchedule],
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
