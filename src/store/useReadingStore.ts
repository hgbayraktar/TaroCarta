import { create } from 'zustand';
import type { Reading } from '../domain/entities/Reading';
import { FREE_LIMITS } from '../constants/plans';
import { getString, setString, STORAGE_KEYS } from '../services/storage';

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function loadToday(key: typeof STORAGE_KEYS.readingsCount | typeof STORAGE_KEYS.readingsBonus): number {
  if (getString(STORAGE_KEYS.readingsDate) !== todayKey()) return 0;
  const parsed = parseInt(getString(key) ?? '0', 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

const loadTodayCount = () => loadToday(STORAGE_KEYS.readingsCount);
const loadTodayBonus = () => loadToday(STORAGE_KEYS.readingsBonus);

/** Writes today's counters, starting fresh when the stored day is old. */
function saveToday(count: number, bonus: number) {
  setString(STORAGE_KEYS.readingsDate, todayKey());
  setString(STORAGE_KEYS.readingsCount, String(count));
  setString(STORAGE_KEYS.readingsBonus, String(bonus));
}

interface ReadingStore {
  currentReading: Reading | null;
  setCurrentReading: (reading: Reading) => void;
  aiInterpretation: string | null;
  setAIInterpretation: (text: string) => void;
  isLoadingAI: boolean;
  setIsLoadingAI: (loading: boolean) => void;
  clearReading: () => void;

  /** Number of AI readings used today (free tier counter). */
  readingsToday: number;
  refreshDailyCount: () => void;
  remainingFreeReadings: () => number;
  canRead: (isPremium: boolean) => boolean;
  consumeReading: () => void;
  /** Rewarded-ad bonuses still available today. */
  rewardsLeft: () => number;
  grantBonus: () => void;
}

export const useReadingStore = create<ReadingStore>((set, get) => ({
  currentReading: null,
  setCurrentReading: (reading) => set({ currentReading: reading }),
  aiInterpretation: null,
  setAIInterpretation: (text) => set({ aiInterpretation: text }),
  isLoadingAI: false,
  setIsLoadingAI: (loading) => set({ isLoadingAI: loading }),
  clearReading: () => set({ currentReading: null, aiInterpretation: null, isLoadingAI: false }),

  readingsToday: loadTodayCount(),
  refreshDailyCount: () => set({ readingsToday: loadTodayCount() }),
  remainingFreeReadings: () =>
    Math.max(0, FREE_LIMITS.readingsPerDay + loadTodayBonus() - loadTodayCount()),
  canRead: (isPremium) => isPremium || get().remainingFreeReadings() > 0,
  consumeReading: () => {
    const next = loadTodayCount() + 1;
    saveToday(next, loadTodayBonus());
    set({ readingsToday: next });
  },
  rewardsLeft: () => Math.max(0, FREE_LIMITS.rewardedPerDay - loadTodayBonus()),
  grantBonus: () => {
    saveToday(loadTodayCount(), loadTodayBonus() + 1);
    set({ readingsToday: loadTodayCount() });
  },
}));
