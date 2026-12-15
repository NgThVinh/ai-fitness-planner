import { useMemo } from 'react';
import { createHomeViewModel } from '../models/home';
import type { HomeSource } from '../models/home';
import { homePresentation } from '../mockData';
import { usePlan } from '../data/planStore';
import MainPage from './MainPage';

export default function TodayPage() {
  const plan = usePlan();
  const data = useMemo(() => plan.status !== 'ready' ? undefined : createHomeViewModel({
    ...homePresentation,
    weeks: plan.data.weeks,
    guides: plan.data.guides,
    goal: plan.data.goal,
    version: plan.data.activeVersion,
  } satisfies HomeSource), [plan]);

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

  return data ? <MainPage data={data} /> : null;
}
