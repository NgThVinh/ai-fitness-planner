import { useMemo } from 'react';
import { useLocale } from '../i18n';
import { presentation } from '../mockData';
import { usePreferredLanguage } from './planStore';

export function usePresentation() {
  const { language } = useLocale();
  const preferred = usePreferredLanguage();
  return useMemo(() => presentation(language, preferred), [language, preferred]);
}
