export type ResearchCondition = "traditional" | "smart";
export type ConsentStatus = "not_collected" | "consented" | "declined";

export type ResearchParticipant = {
  id: string;
  participantCode: string;
  siteCode: string;
  consentStatus: ConsentStatus;
};

export type ResearchActivity = {
  activityId: string;
  siteCode: string;
  condition: ResearchCondition;
  activityDate: string;
  sessionNumber: number;
  feedbackToken: string | null;
  researchBatch: string;
};

export type ResearchSession = {
  participantId: string;
  activityId: string;
  sessionNumber: number;
  siteCode: string;
  condition: ResearchCondition;
  activityDate: string;
};

export type PostActivityFeedback = {
  participantId: string;
  activityId: string;
  sessionNumber: number;
  siteCode: string;
  condition: ResearchCondition;
  rpe: number;
  activityLoadLevel: string;
  feedbackAnswers: {
    fatigue: string;
    groupingSatisfaction: string;
    waitingTimeSatisfaction: string;
    fairnessPerception: string;
    rotationSatisfaction: string;
    reParticipationIntent: string;
    other: string;
  };
  submittedAt: string;
  questionnaireVersion: "v3";
};

export type FeedbackActivityRecord = {
  activity: ResearchActivity;
  submittedParticipantIds: string[];
};

function randomHex(length: number) {
  const alphabet = "0123456789abcdef";
  let value = "";
  for (let index = 0; index < length; index += 1) {
    value += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return value;
}

export function createOpaqueId(prefix: string) {
  const webUuid = typeof globalThis.crypto?.randomUUID === "function" ? globalThis.crypto.randomUUID() : null;
  return `${prefix}-${webUuid ?? `${Date.now().toString(36)}-${randomHex(24)}`}`;
}

export function createFeedbackToken() {
  return createOpaqueId("feedback");
}

export function createResearchActivity(overrides: Partial<ResearchActivity> = {}): ResearchActivity {
  const date = new Date().toISOString().slice(0, 10);
  return {
    activityId: createOpaqueId("activity"),
    siteCode: "SITE_UNASSIGNED",
    condition: "smart",
    activityDate: date,
    sessionNumber: 1,
    feedbackToken: null,
    researchBatch: "picklesmart-research-p0",
    ...overrides,
  };
}

export function buildFeedbackUrl(token: string, origin?: string) {
  const base = origin ?? (typeof window !== "undefined" ? window.location.origin : "https://picklesmart.example.com");
  return `${base.replace(/\/$/, "")}/feedback/${encodeURIComponent(token)}`;
}

export function isValidRpe(value: number) {
  return Number.isInteger(value) && value >= 6 && value <= 20;
}
