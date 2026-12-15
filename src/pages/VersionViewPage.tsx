import { Link } from 'react-router-dom';
import { Lock } from 'iconoir-react';
import { versionTwo } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function VersionViewPage() {
  return <PlanGate>{(plan) => <VersionView plan={plan} />}</PlanGate>;
}

function VersionView({ plan }: { plan: PlanData }) {
  const journeyWeeks = plan.weeks;
  const guidanceItems = plan.guides;
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Phiên bản v2" backTo="/versions" action={<StatusPill>Chỉ đọc</StatusPill>} />
      <div className="page-content child-page">
        <GlassCard className="read-only-banner"><Lock width={16} height={16} /><p>{versionTwo.status} {versionTwo.superseded}</p></GlassCard>
        <h1 className="large-child-title">{versionTwo.title}</h1>
        <p className="muted small">{versionTwo.effective}</p>
        <p className="muted small">{versionTwo.author}</p>
        <section className="section-stack"><SectionHeading title="Khác với v1" /><GlassCard>{versionTwo.changes.map((item) => <div className="version-change-row" key={item.from}><span>{item.from}</span><b>→</b><strong>{item.to}</strong></div>)}<p className="muted small">Lý do: {versionTwo.reason}</p></GlassCard></section>
        <section className="section-stack"><SectionHeading title="Lịch mỗi tuần" /><GlassCard padding="none">{journeyWeeks[0].days.filter((day) => day.workout).map((day) => <div className="weekly-plan-row" key={day.date}><span className="day-bubble">{day.weekday}</span><div><strong>{day.workout?.title}</strong><span>{day.workout?.meta}</span></div></div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title="Giai đoạn" /><GlassCard>{['1 · Làm quen chuyển động · tuần 1', '2 · Ổn định nhịp tập · tuần 2', '3 · Tăng nhẹ thời lượng · tuần 3', '4 · Củng cố thói quen · tuần 4'].map((item) => <div className="check-line" key={item}>{item}</div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title="Hướng dẫn sinh hoạt · 7" /><GlassCard padding="none">{guidanceItems.map((item) => <div className="guidance-row" key={item.id}><span className="guidance-copy"><span>{item.category} · {item.scope}</span><strong>{item.title}</strong></span></div>)}</GlassCard></section>
        <Link to="/journey/edit" className="button button-primary full-width">Tạo bản nháp từ v2</Link>
        <p className="footnote">Phiên bản v4 vẫn áp dụng cho đến khi bạn duyệt bản nháp mới.</p>
      </div>
    </AppShell>
  );
}
