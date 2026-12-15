import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { appLanguageKey, readLanguage, resources } from './config';
import type { AppLanguage } from './config';

const namespaces = ['common', 'errors', 'theme', 'home', 'journey', 'concierge', 'profile', 'editors', 'session', 'guidance', 'demo'] as const;
const initialLanguage = readLanguage(appLanguageKey);
if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLanguage;
  i18n.on('languageChanged', language => { document.documentElement.lang = language; });
}

export const ready = i18n.use(initReactI18next).init({
  lng: initialLanguage,
  fallbackLng: 'vi',
  supportedLngs: Object.keys(resources),
  resources,
  defaultNS: 'common',
  ns: Object.keys(resources.vi),
  interpolation: { escapeValue: false },
  initAsync: false,
});

export async function setAppLanguage(language: AppLanguage) {
  const previous = i18n.language;
  try {
    await i18n.changeLanguage(language);
    localStorage.setItem(appLanguageKey, language);
  } catch (error) {
    await i18n.changeLanguage(previous);
    throw error;
  }
}

export function useLocale() {
  const { t, i18n } = useTranslation(namespaces);
  const language: AppLanguage = i18n.resolvedLanguage === 'en' ? 'en' : 'vi';
  return { t, language };
}

export const translate = (language: AppLanguage) => i18n.getFixedT(language, namespaces);
