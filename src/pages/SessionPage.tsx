import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChatBubble, InfoCircle } from 'iconoir-react';
import { getSessionDetails } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import { ExerciseRows } from '../components/WorkoutComponents';
import type { PlanData } from '../data/planStore';

export default function SessionPage() {
  return <PlanGate>{(plan) => <SessionView plan={plan} />}</PlanGate>;
}

function SessionView({ plan }: { plan: PlanData }) {
  const [searchParams] = useSearchParams();
  const sessionDetails = getSessionDetails(plan, searchParams.get('workout'));
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Chi tiết buổi tập" backTo="/today" />
      <div className="page-content child-page">
        <div className="detail-hero"><p className="eyebrow">{sessionDetails.dateLabel} · {sessionDetails.phase}</p><h1>{sessionDetails.title}</h1>{sessionDetails.status ? <StatusPill tone="primary">{sessionDetails.status}</StatusPill> : null}</div>
        <GlassCard className="session-meta-grid">
          {sessionDetails.meta.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}
        </GlassCard>
        <section className="section-stack"><SectionHeading title="Mục tiêu buổi tập" /><GlassCard><p className="body-copy">{sessionDetails.why}</p></GlassCard></section>
        <section className="section-stack"><SectionHeading title="Bài tập" meta={`Khởi động · ${sessionDetails.warmupDurationMinutes} phút`} /><GlassCard padding="none"><div className="session-exercise-section"><ExerciseRows exercises={sessionDetails.warmup} compact /></div><div className="session-exercise-section"><div className="section-label">Bài chính · ~{sessionDetails.mainDurationMinutes} phút</div><ExerciseRows exercises={sessionDetails.mainExercises} /></div><div className="session-exercise-section"><div className="section-label">Thả lỏng · {sessionDetails.cooldownDurationMinutes} phút</div><p className="body-copy">{sessionDetails.cooldown}</p></div></GlassCard></section>
        <GlassCard className="safety-card">
          <InfoCircle width={17} height={17} />
          <div className="safety-content">
            <h2 className="safety-title">Lưu ý an toàn</h2>
            <p>{sessionDetails.safety}</p>
          </div>
        </GlassCard>
        <section className="section-stack"><SectionHeading title="Ghi chú cho Concierge" /><GlassCard><textarea rows={3} value={note} onChange={(event) => { setNote(event.target.value); setSaved(false); }} placeholder={sessionDetails.notePlaceholder} /><button className="button button-secondary note-save" onClick={() => setSaved(true)}>Lưu ghi chú</button>{saved ? <span className="success-hint">Ghi chú đã lưu trong phiên mockup.</span> : null}</GlassCard></section>
        <Link to="/concierge" className="wide-secondary-link"><ChatBubble width={17} height={17} />Hỏi Concierge</Link>
      </div>
    </AppShell>
  );
}
