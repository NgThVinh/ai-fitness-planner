import { useLocale } from '../i18n';
import type { ReactNode } from 'react';
import Availability from './Availability';
import { retryPlan, usePlan } from '../data/planStore';
import type { PlanData } from '../data/planStore';

/**
 * Renders its children once the stored plan has loaded, and shows a loading or error state
 * otherwise. Screens that read plan data go through this instead of importing fixtures.
 */
export default function PlanGate({ children, allowEmpty = false }: { children: (plan: PlanData) => ReactNode; allowEmpty?: boolean }) {
  const { t } = useLocale();
  const plan = usePlan();

  if (plan.status === 'loading') {
    return <p className="page-content home-loading" role="status">{t('errors:loading')}</p>;
  }

  if (plan.status === 'error') {
    return (
      <div className="page-content home-loading" role="alert">
        <h1>{t('errors:failed')}</h1>
        <button onClick={retryPlan}>{t('errors:retry')}</button>
        <p>{t(`errors:${plan.error}`)}</p>
      </div>
    );
  }

  if (!allowEmpty && !plan.data.weeks.length) return <Availability kind="empty" />;
  return <>{children(plan.data)}</>;
}
