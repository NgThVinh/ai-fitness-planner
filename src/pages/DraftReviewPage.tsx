import { Link } from 'react-router-dom';
import { CheckCircle, WarningCircle } from 'iconoir-react';
import { draftReview } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';

export default function DraftReviewPage() {
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Xem lại trước khi áp dụng" backTo="/journey/edit" />
      <div className="page-content child-page">
        <div className="version-compare"><StatusPill tone="primary">{draftReview.fromVersion}</StatusPill><span>→</span><StatusPill tone="warning">{draftReview.toVersion}</StatusPill></div>
        <p className="muted small">{draftReview.effective}</p>
        <section className="section-stack"><SectionHeading title="Thay đổi · 2" />
          {draftReview.changes.map((change) => <GlassCard className="change-review-card" key={change.title}><h3>{change.title}</h3><p className="muted small">{change.subtitle}</p><div className="before-after"><div><span>TRƯỚC</span><p>{change.before}</p></div><div><span>SAU</span><p>{change.after}</p></div></div></GlassCard>)}
        </section>
        <section className="section-stack"><SectionHeading title="Kiểm tra" /><GlassCard>{draftReview.checks.map((item) => <div className="check-line" key={item}><CheckCircle width={17} height={17} />{item}</div>)}<div className="warning-inline"><WarningCircle width={18} height={18} /><p>{draftReview.warning}</p></div></GlassCard></section>
        <GlassCard className="unchanged-card"><strong>Không thay đổi</strong><p>{draftReview.unchanged}</p></GlassCard>
        <div className="button-stack"><Link to="/journey" className="button button-primary">Áp dụng phiên bản v5</Link><Link to="/journey/edit" className="button button-secondary">Sửa tiếp</Link><Link to="/journey" className="text-button centered">Hủy bản nháp</Link></div>
      </div>
    </AppShell>
  );
}
