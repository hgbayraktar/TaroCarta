import Storage from 'expo-sqlite/kv-store';

export const STORAGE_KEYS = {
  onboardingComplete: 'onboarding_complete',
  language: 'language',
  readingsDate: 'readings_date',
  readingsCount: 'readings_count',
  readingsBonus: 'readings_bonus',
  installId: 'install_id',
  streakLastDay: 'streak_last_day',
  streakCount: 'streak_count',
  streakBest: 'streak_best',
  rtlReloaded: 'rtl_reloaded',
  cardBack: 'card_back',
  birthDate: 'birth_date',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export function getString(key: StorageKey): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

export function setString(key: StorageKey, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // storage unavailable — keep in-memory state only
  }
}
