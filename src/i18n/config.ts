import vi_common from './locales/vi/common.json';
import vi_errors from './locales/vi/errors.json';
import vi_theme from './locales/vi/theme.json';
import vi_home from './locales/vi/home.json';
import vi_journey from './locales/vi/journey.json';
import vi_concierge from './locales/vi/concierge.json';
import vi_profile from './locales/vi/profile.json';
import vi_editors from './locales/vi/editors.json';
import vi_session from './locales/vi/session.json';
import vi_guidance from './locales/vi/guidance.json';
import vi_demo from './locales/vi/demo.json';
import en_common from './locales/en/common.json';
import en_errors from './locales/en/errors.json';
import en_theme from './locales/en/theme.json';
import en_home from './locales/en/home.json';
import en_journey from './locales/en/journey.json';
import en_concierge from './locales/en/concierge.json';
import en_profile from './locales/en/profile.json';
import en_editors from './locales/en/editors.json';
import en_session from './locales/en/session.json';
import en_guidance from './locales/en/guidance.json';
import en_demo from './locales/en/demo.json';

export const resources = {
  vi: {
    common: vi_common,
    errors: vi_errors,
    theme: vi_theme,
    home: vi_home,
    journey: vi_journey,
    concierge: vi_concierge,
    profile: vi_profile,
    editors: vi_editors,
    session: vi_session,
    guidance: vi_guidance,
    demo: vi_demo,
  },
  en: {
    common: en_common,
    errors: en_errors,
    theme: en_theme,
    home: en_home,
    journey: en_journey,
    concierge: en_concierge,
    profile: en_profile,
    editors: en_editors,
    session: en_session,
    guidance: en_guidance,
    demo: en_demo,
  },
} as const;

export type AppLanguage = keyof typeof resources;
export const languages = { vi: 'Tiếng Việt', en: 'English' } as const;
export const appLanguageKey = 'kinetiq.appLanguage';
export const preferredLanguageKey = 'kinetiq.context.preferredLanguage';

export function readLanguage(key: string): AppLanguage {
  try {
    return localStorage.getItem(key) === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}
