import Storage from 'expo-sqlite/kv-store';

export const STORAGE_KEYS = {
  onboardingComplete: 'onboarding_complete',
  language: 'language',
  readingsDate: 'readings_date',
  readingsCount: 'readings_count',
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
