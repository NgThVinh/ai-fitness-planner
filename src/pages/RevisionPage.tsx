import { useState } from 'react';
import { Link } from 'react-router-dom';
import { scheduleProposal } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';

export default function RevisionPage() {
  const [picked, setPicked] = useState('a');
  const selected = scheduleProposal.options.find((item) => item.id === picked) ?? scheduleProposal.options[0];
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Đề xuất phiên bản mới" backTo="/concierge" />
      <div className="page-content child-page">
        <StatusPill tone="info">Đề xuất phiên bản mới · dựa trên v4</StatusPill>
        <h1 className="large-child-title">Sắp xếp lại tuần đi công tác</h1>
        <p className="eyebrow">Bạn đã nói</p><GlassCard><p className="body-copy">{scheduleProposal.prompt}</p></GlassCard>
        <section className="section-stack"><SectionHeading title="Chọn một phương án" />
          {scheduleProposal.options.map((option) => <button className={`proposal-option ${picked === option.id ? 'selected' : ''}`} key={option.id} onClick={() => setPicked(option.id)} aria-pressed={picked === option.id}>
            <span className="radio-indicator" />
            <span className="proposal-option-copy"><strong>{option.title}</strong><span>{option.description}</span></span>
          </button>)}
        </section>
        <GlassCard className="proposal-changes-card">
          <div className="section-heading"><h2>Thay đổi · {selected.changes.length} buổi</h2><StatusPill tone="warning">Bản đề xuất</StatusPill></div>
          {selected.changes.map((change) => <div className="change-block" key={change.title}><strong>{change.title}</strong><div className="before-after"><div><span>TRƯỚC</span><p>{change.before}</p></div><div><span>SAU</span><p>{change.after}</p></div></div></div>)}
          <p className="muted small">Lý do: {selected.reason}</p>
        </GlassCard>
        <GlassCard className="unchanged-card"><strong>Không thay đổi</strong><p>{scheduleProposal.unchanged}</p></GlassCard>
        <div className="button-stack"><Link to="/draft-review" className="button button-primary">Áp dụng phiên bản mới</Link><Link to="/journey" className="button button-secondary">Không, giữ lịch cũ</Link></div>
      </div>
    </AppShell>
  );
}
