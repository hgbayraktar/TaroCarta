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

/** Applies layout direction. Returns true when the change needs an app restart to take effect. */
function applyDirection(code: SupportedLanguage): boolean {
  const shouldBeRTL = isRTLLanguage(code);
  I18nManager.allowRTL(shouldBeRTL);
  if (I18nManager.isRTL !== shouldBeRTL) {
    I18nManager.forceRTL(shouldBeRTL);
    return true;
  }
  return false;
}

const initialLanguage = resolveInitialLanguage();
applyDirection(initialLanguage);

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

/** Changes and persists the app language. Returns true when a restart is required for RTL/LTR. */
export async function changeAppLanguage(code: SupportedLanguage): Promise<boolean> {
  setString(STORAGE_KEYS.language, code);
  await i18n.changeLanguage(code);
  return applyDirection(code);
}

export function currentLanguage(): SupportedLanguage {
  return isSupported(i18n.language) ? i18n.language : 'en';
}

export default i18n;
