import { useLocation, useSearchParams } from 'react-router-dom';
import { NavArrowRight } from 'iconoir-react';
import { guidanceDetail } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function GuidanceDetailPage() {
  return <PlanGate>{(plan) => <GuidanceDetailView plan={plan} />}</PlanGate>;
}

function GuidanceDetailView({ plan }: { plan: PlanData }) {
  const guidanceItems = plan.guides;
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const item = guidanceItems.find((guide) => guide.id === searchParams.get('item'));
  const showRecoveryDetail = !item || item.id === 'stretch';
  const detail = showRecoveryDetail ? guidanceDetail : {
    category: item.category,
    priority: item.priority,
    title: item.title,
    description: item.description ?? item.title,
    timing: item.timing,
    effect: item.phase ?? item.scope,
    planVersion: guidanceDetail.planVersion,
  };
  const source = showRecoveryDetail ? guidanceDetail.source : item?.source;
  const backTo = typeof location.state?.backTo === 'string' && location.state.backTo.startsWith('/journey') ? location.state.backTo : '/today';
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Chi tiết hướng dẫn" backTo={backTo} />
      <div className="page-content child-page">
        <div className="guidance-detail-heading"><p className="eyebrow">Lộ trình · {detail.category}</p><StatusPill tone="warning">{detail.priority}</StatusPill></div>
        <h1 className="large-child-title">{detail.title}</h1>
        <GlassCard><p className="body-copy">{detail.description}</p></GlassCard>
        <section className="section-stack"><SectionHeading title="Phạm vi áp dụng" /><GlassCard className="scope-card"><div><span>Khi nào</span><strong>{detail.timing}</strong></div><div><span>Hiệu lực</span><strong>{detail.effect}</strong></div><div><span>Thuộc</span><strong>{detail.planVersion}</strong></div></GlassCard></section>
        {showRecoveryDetail ? <>
          <section className="section-stack"><SectionHeading title="Đi kèm các buổi tuần này" /><GlassCard padding="none">{guidanceDetail.schedule.map((session) => <div className="guidance-row" key={session.weekday}><span className="day-bubble">{session.weekday}</span><span className="guidance-copy"><strong>{session.title}</strong><span>{session.description}</span></span><NavArrowRight width={16} height={16} /></div>)}</GlassCard></section>
          <section className="section-stack"><SectionHeading title="Vì sao có hướng dẫn này" /><GlassCard><p className="body-copy">{guidanceDetail.why}</p></GlassCard></section>
        </> : null}
        {source ? <div className="source-meta"><strong>Nguồn:</strong><span>{source.name}</span><span>Truy xuất {source.retrievedAt}</span></div> : null}
      </div>
    </AppShell>
  );
}
