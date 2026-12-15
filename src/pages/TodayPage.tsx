import { useLocale } from '../i18n';
import { useMemo } from 'react';
import { createHomeViewModel } from '../models/home';
import type { HomeSource } from '../models/home';
import { usePresentation } from '../data/usePresentation';
import { usePlan } from '../data/planStore';
import MainPage from './MainPage';

export default function TodayPage() {
  const { t } = useLocale();
  const { homePresentation } = usePresentation();
  const plan = usePlan();
  const data = useMemo(() => plan.status !== 'ready' ? undefined : createHomeViewModel({
    ...homePresentation,
    weeks: plan.data.weeks,
    guides: plan.data.guides,
    goal: plan.data.goal,
    version: plan.data.activeVersion,
  } satisfies HomeSource), [plan, homePresentation]);

  if (plan.status === 'loading') {
    return <p className="page-content home-loading" role="status">{t('errors:loading')}</p>;
  }

  if (plan.status === 'error') {
    return (
      <div className="page-content home-loading" role="alert">
        <h1>{t('errors:failed')}</h1>
        <p>{t(`errors:${plan.error}`)}</p>
      </div>
    );
  }

  return data ? <MainPage data={data} /> : null;
}
