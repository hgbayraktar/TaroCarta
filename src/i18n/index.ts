import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import { getLocales } from 'expo-localization';
import en from './locales/en.json';
import tr from './locales/tr.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import nl from './locales/nl.json';
import es from './locales/es.json';
import ar from './locales/ar.json';
import fa from './locales/fa.json';
import { getString, setString, STORAGE_KEYS } from '../services/storage';

export const SUPPORTED_LANGUAGES = ['en', 'tr', 'de', 'fr', 'nl', 'es', 'ar', 'fa'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string; flag: string }[] = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  { code: 'fa', label: 'فارسی', flag: '🇮🇷' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'nl', label: 'Nederlands', flag: '🇳🇱' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
];

const RTL_LANGUAGES: readonly SupportedLanguage[] = ['ar', 'fa'];

function isSupported(code: string | null | undefined): code is SupportedLanguage {
  return !!code && (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

export function isRTLLanguage(code: string): boolean {
  return (RTL_LANGUAGES as readonly string[]).includes(code);
}

function detectDeviceLanguage(): SupportedLanguage {
  try {
    const code = getLocales()[0]?.languageCode;
    return isSupported(code) ? code : 'en';
  } catch {
    return 'en';
  }
}

function resolveInitialLanguage(): SupportedLanguage {
  const stored = getString(STORAGE_KEYS.language);
  return isSupported(stored) ? stored : detectDeviceLanguage();
}

/**
 * Stores the layout direction natively. RTL only takes effect after the JS app reloads, so this
 * returns true when a reload is needed. expo-localization's supportsRTL is off on purpose: it
 * resets the direction to the device locale on every launch, overriding the in-app choice.
 */
function applyDirection(code: SupportedLanguage): boolean {
  const shouldBeRTL = isRTLLanguage(code);
  I18nManager.allowRTL(shouldBeRTL);
  I18nManager.forceRTL(shouldBeRTL);
  return I18nManager.isRTL !== shouldBeRTL;
}

/** Reloads the JS app so a new layout direction applies at once. */
export async function reloadForDirection(): Promise<void> {
  try {
    const Updates = await import('expo-updates');
    await Updates.reloadAsync();
  } catch {
    // reload unavailable (e.g. Expo Go): the direction applies on the next launch
  }
}

const initialLanguage = resolveInitialLanguage();
// The device language decides the first launch; reload once so RTL layout is right from the start.
if (applyDirection(initialLanguage) && getString(STORAGE_KEYS.rtlReloaded) !== initialLanguage) {
  setString(STORAGE_KEYS.rtlReloaded, initialLanguage);
  void reloadForDirection();
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    tr: { translation: tr },
    de: { translation: de },
    fr: { translation: fr },
    nl: { translation: nl },
    es: { translation: es },
    ar: { translation: ar },
    fa: { translation: fa },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

/** Changes and persists the app language; reloads the app when the text direction flips. */
export async function changeAppLanguage(code: SupportedLanguage, reload = true): Promise<void> {
  setString(STORAGE_KEYS.language, code);
  await i18n.changeLanguage(code);
  if (applyDirection(code) && reload) await reloadForDirection();
}

/** Reloads when the stored direction differs from the running layout (e.g. after onboarding). */
export async function ensureDirection(): Promise<void> {
  if (applyDirection(currentLanguage())) await reloadForDirection();
}

export function currentLanguage(): SupportedLanguage {
  return isSupported(i18n.language) ? i18n.language : 'en';
}

export default i18n;
