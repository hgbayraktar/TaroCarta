import { create } from 'zustand';
import { getString, setString, STORAGE_KEYS } from '../services/storage';

interface SettingsStore {
  onboardingComplete: boolean;
  completeOnboarding: () => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  onboardingComplete: getString(STORAGE_KEYS.onboardingComplete) === 'true',
  completeOnboarding: () => {
    setString(STORAGE_KEYS.onboardingComplete, 'true');
    set({ onboardingComplete: true });
  },
}));
