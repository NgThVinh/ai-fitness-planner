import { Link } from 'react-router-dom';
import { NavArrowRight } from 'iconoir-react';
import { AppShell, GlassCard, PageHeader, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function VersionHistoryPage() {
  return <PlanGate>{(plan) => <VersionHistoryView plan={plan} />}</PlanGate>;
}

function VersionHistoryView({ plan }: { plan: PlanData }) {
  const versions = plan.versions;
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Lịch sử phiên bản" backTo="/journey/edit" />
      <div className="page-content child-page">
        <div className="history-plan-heading"><p className="eyebrow">{plan.goal} · Goal v1</p><h2>Lộ trình hiện tại</h2></div>
        <GlassCard className="draft-status-card"><StatusPill tone="warning">Bản nháp · dựa trên v4</StatusPill><strong>2 thay đổi chưa áp dụng · bạn đang chỉnh</strong><Link to="/draft-review">Xem lại bản nháp <NavArrowRight width={15} height={15} /></Link></GlassCard>
        <div className="version-timeline">
          {versions.map((version) => <div className="version-timeline-item" key={version.id}><div className={`timeline-dot ${version.active ? 'active' : ''}`} /><GlassCard className="version-card"><div className="version-card-top"><strong>{version.id}</strong><StatusPill tone={version.active ? 'primary' : 'neutral'}>{version.status}</StatusPill></div><span className="muted small">{version.period}</span><h3>{version.title}</h3><p className="muted small">{version.by}</p><Link to="/version/v2" className="inline-link">Xem (chỉ đọc) <NavArrowRight width={15} height={15} /></Link></GlassCard></div>)}
        </div>
        <p className="footnote">Phiên bản cũ không sửa được. Muốn quay lại một phiên bản, mở nó và tạo bản nháp mới từ đó.</p>
      </div>
    </AppShell>
  );
}
