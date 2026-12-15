import type { ReactNode } from 'react';
import { usePlan } from '../data/planStore';
import type { PlanData } from '../data/planStore';

/**
 * Renders its children once the stored plan has loaded, and shows a loading or error state
 * otherwise. Screens that read plan data go through this instead of importing fixtures.
 */
export default function PlanGate({ children }: { children: (plan: PlanData) => ReactNode }) {
  const plan = usePlan();

  if (plan.status === 'loading') {
    return <p className="page-content home-loading" role="status">Đang tải lộ trình…</p>;
  }

  if (plan.status === 'error') {
    return (
      <div className="page-content home-loading" role="alert">
        <h1>Không tải được lộ trình</h1>
        <p>{plan.error}</p>
      </div>
    );
  }

  return <>{children(plan.data)}</>;
}
