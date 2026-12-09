import { create } from 'zustand';
import { getString, setString, STORAGE_KEYS } from '../services/storage';
import { CARD_BACK_IDS, type CardBackId } from '../components/cards/CardBackArt';

interface SettingsStore {
  onboardingComplete: boolean;
  completeOnboarding: () => void;
  cardBack: CardBackId;
  setCardBack: (id: CardBackId) => void;
}

function storedCardBack(): CardBackId {
  const value = getString(STORAGE_KEYS.cardBack);
  return (CARD_BACK_IDS as readonly string[]).includes(value ?? '') ? (value as CardBackId) : 'celestial';
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  onboardingComplete: getString(STORAGE_KEYS.onboardingComplete) === 'true',
  completeOnboarding: () => {
    setString(STORAGE_KEYS.onboardingComplete, 'true');
    set({ onboardingComplete: true });
  },
  cardBack: storedCardBack(),
  setCardBack: (id) => {
    setString(STORAGE_KEYS.cardBack, id);
    set({ cardBack: id });
  },
}));
