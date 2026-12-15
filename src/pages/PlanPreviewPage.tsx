import { Link } from 'react-router-dom';
import { CheckCircle, EditPencil, Spark } from 'iconoir-react';
import { planPreview } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function PlanPreviewPage() {
  return <PlanGate>{(plan) => <PlanPreviewView plan={plan} />}</PlanGate>;
}

function PlanPreviewView({ plan }: { plan: PlanData }) {
  const guidanceItems = plan.guides;
  const workoutCatalog = plan.weeks[1]?.days.flatMap((day) => day.workout ? [day.workout] : []) ?? [];
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Duyệt bản nháp lộ trình" backTo="/concierge" />
      <div className="page-content child-page">
        <StatusPill tone="warning">{planPreview.version}</StatusPill>
        <h1 className="large-child-title">{planPreview.title}</h1>
        <p className="body-copy">Từ yêu cầu của bạn: {planPreview.request}</p>
        <section className="section-stack"><SectionHeading title="Giả định khi lập lộ trình" action={<button className="text-button"><EditPencil width={14} height={14} />Sửa</button>} /><GlassCard>{planPreview.assumptions.map((item) => <div className="check-line" key={item}><CheckCircle width={17} height={17} />{item}</div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title="Lịch mỗi tuần" /><GlassCard padding="none">{workoutCatalog.map((item) => <div className="weekly-plan-row" key={item.id}><span className="day-bubble">{item.weekday}</span><div><strong>{item.title}</strong><span>{item.time} · {item.duration} phút</span></div></div>)}<p className="rest-note">T3, T5, T7, CN là ngày nghỉ — chỉ có lưu ý phục hồi nếu phù hợp.</p></GlassCard></section>
        <section className="section-stack"><SectionHeading title="4 giai đoạn" /><GlassCard className="phase-grid">{planPreview.phases.map((phase) => <div key={phase.week}><span>{phase.week}</span><strong>{phase.title}</strong></div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title="Hướng dẫn sinh hoạt đi kèm" meta="7" /><GlassCard padding="none">{guidanceItems.map((item) => <div className="guidance-row" key={item.id}><span className="guidance-copy"><span>{item.category} · {item.scope}</span><strong>{item.title}</strong></span></div>)}</GlassCard></section>
        <GlassCard className="safety-card"><Spark width={17} height={17} /><p>{planPreview.disclaimer}</p></GlassCard>
        <p className="body-copy muted">{planPreview.checkIn}</p>
        <div className="button-stack"><Link to="/journey" className="button button-primary">Duyệt &amp; kích hoạt phiên bản v1</Link><Link to="/journey/edit" className="button button-secondary">Tự chỉnh sửa</Link><Link to="/concierge" className="text-button centered">Nhờ Concierge sửa</Link></div>
      </div>
    </AppShell>
  );
}
