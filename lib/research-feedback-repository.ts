import AsyncStorage from "@react-native-async-storage/async-storage";

import { createFeedbackToken as makeFeedbackToken, type FeedbackActivityRecord, type PostActivityFeedback, type ResearchActivity } from "./research-types";

export interface ResearchFeedbackRepository {
  createActivity(activity: ResearchActivity): Promise<ResearchActivity>;
  createFeedbackToken(activityId: string): Promise<string>;
  getFeedbackActivityByToken(token: string): Promise<ResearchActivity | null>;
  submitFeedback(feedback: PostActivityFeedback): Promise<{ accepted: boolean; duplicate: boolean }>;
  checkDuplicateSubmission(activityId: string, participantId: string): Promise<boolean>;
}

const ACTIVITY_KEY = "picklesmart.research.feedback.activities.v1";
const SUBMISSIONS_KEY = "picklesmart.research.feedback.submissions.v1";

async function readActivities(): Promise<ResearchActivity[]> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVITY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeActivities(activities: ResearchActivity[]) {
  await AsyncStorage.setItem(ACTIVITY_KEY, JSON.stringify(activities));
}

async function readSubmissions(): Promise<PostActivityFeedback[]> {
  try {
    const raw = await AsyncStorage.getItem(SUBMISSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export class LocalResearchFeedbackRepository implements ResearchFeedbackRepository {
  async createActivity(activity: ResearchActivity) {
    const activities = await readActivities();
    const next = [...activities.filter((item) => item.activityId !== activity.activityId), activity];
    await writeActivities(next);
    return activity;
  }

  async createFeedbackToken(activityId: string) {
    const activities = await readActivities();
    const activity = activities.find((item) => item.activityId === activityId);
    if (!activity) {
      throw new Error("找不到可建立回饋 token 的研究活動。");
    }
    if (!activity.feedbackToken) {
      activity.feedbackToken = makeFeedbackToken();
      await writeActivities(activities);
    }
    return activity.feedbackToken;
  }

  async getFeedbackActivityByToken(token: string) {
    const activities = await readActivities();
    return activities.find((activity) => activity.feedbackToken === token) ?? null;
  }

  async checkDuplicateSubmission(activityId: string, participantId: string) {
    const submissions = await readSubmissions();
    return submissions.some((item) => item.activityId === activityId && item.participantId === participantId);
  }

  async submitFeedback(feedback: PostActivityFeedback) {
    const duplicate = await this.checkDuplicateSubmission(feedback.activityId, feedback.participantId);
    if (duplicate) {
      return { accepted: false, duplicate: true };
    }
    const submissions = await readSubmissions();
    await AsyncStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([...submissions, feedback]));
    return { accepted: true, duplicate: false };
  }
}

export const researchFeedbackRepository = new LocalResearchFeedbackRepository();

export function createEmptyFeedbackRecord(activity: ResearchActivity): FeedbackActivityRecord {
  return { activity, submittedParticipantIds: [] };
}
