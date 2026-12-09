import { create } from 'zustand';
import { getString, setString, STORAGE_KEYS } from '../services/storage';
import { dayKey, nextStreak } from '../utils/streak';

function readInt(key: (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]): number {
  const n = parseInt(getString(key) ?? '0', 10);
  return Number.isFinite(n) ? n : 0;
}

interface StreakStore {
  current: number;
  best: number;
  /** Records today's visit and updates the streak. */
  checkIn: () => void;
}

export const useStreakStore = create<StreakStore>((set) => ({
  current: readInt(STORAGE_KEYS.streakCount),
  best: readInt(STORAGE_KEYS.streakBest),
  checkIn: () => {
    const today = new Date();
    const current = nextStreak(getString(STORAGE_KEYS.streakLastDay), readInt(STORAGE_KEYS.streakCount), today);
    const best = Math.max(current, readInt(STORAGE_KEYS.streakBest));
    setString(STORAGE_KEYS.streakLastDay, dayKey(today));
    setString(STORAGE_KEYS.streakCount, String(current));
    setString(STORAGE_KEYS.streakBest, String(best));
    set({ current, best });
  },
}));
