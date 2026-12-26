import type {
  ActivityItem,
  InterventionRecommendation,
  InvestigationRecord,
  UserPreferences,
} from '../types/domain';

const KEYS = {
  userInvestigations: 'nearmiss_user_investigations_v1',
  interventions: 'nearmiss_interventions_v1',
  activities: 'nearmiss_activities_v1',
  preferences: 'nearmiss_preferences_v1',
  welcomeDismissed: 'nearmiss_welcome_seen_v1',
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  analystName: 'Road Safety Analyst',
  organization: 'Municipal Mobility Review Unit',
  showDemoData: true,
  onboardingCompleted: false,
  ttcThresholdSec: 2.0,
  defaultFrameSampleCount: 4,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const loadUserInvestigations = (): InvestigationRecord[] =>
  readJson<InvestigationRecord[]>(KEYS.userInvestigations, []);

export const saveUserInvestigations = (records: InvestigationRecord[]): void => {
  // Strip heavy base64 frame thumbnails beyond small count to prevent localStorage bloat
  const compact = records.map((r) => ({
    ...r,
    sampleFrameUrls: r.sampleFrameUrls?.slice(0, 2),
  }));
  writeJson(KEYS.userInvestigations, compact);
};

export const loadUserInterventions = (): InterventionRecommendation[] =>
  readJson<InterventionRecommendation[]>(KEYS.interventions, []);

export const saveUserInterventions = (items: InterventionRecommendation[]): void =>
  writeJson(KEYS.interventions, items);

export const loadUserActivities = (): ActivityItem[] =>
  readJson<ActivityItem[]>(KEYS.activities, []);

export const saveUserActivities = (items: ActivityItem[]): void =>
  writeJson(KEYS.activities, items.slice(0, 40));

export const loadPreferences = (): UserPreferences => ({
  ...DEFAULT_PREFERENCES,
  ...readJson<Partial<UserPreferences>>(KEYS.preferences, {}),
});

export const savePreferences = (prefs: UserPreferences): void =>
  writeJson(KEYS.preferences, prefs);

export const hasSeenWelcome = (): boolean => {
  try {
    return localStorage.getItem(KEYS.welcomeDismissed) === 'true';
  } catch {
    return false;
  }
};

export const markWelcomeSeen = (): void => {
  try {
    localStorage.setItem(KEYS.welcomeDismissed, 'true');
  } catch {
    // Ignore
  }
};
