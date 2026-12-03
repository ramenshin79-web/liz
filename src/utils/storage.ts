import { QuizRecord, UserSettings } from '../types/quiz';

const RECORDS_KEY = 'numbridge_quiz_records_v1';
const SETTINGS_KEY = 'numbridge_user_settings_v1';

const DEFAULT_SETTINGS: UserSettings = {
  usdToKrw: 1400,
  soundEnabled: true,
  autoAdvanceOnCorrect: true,
};

export function loadRecords(): QuizRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecord(record: QuizRecord): QuizRecord[] {
  const current = loadRecords();
  const updated = [record, ...current].slice(0, 100);
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues
  }
  return updated;
}

export function clearAllRecords(): void {
  try {
    localStorage.removeItem(RECORDS_KEY);
  } catch {
    // Ignore
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
