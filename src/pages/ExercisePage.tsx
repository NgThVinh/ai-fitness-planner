import { Link } from 'react-router-dom';
import { ArrowUpRight, ChatBubble } from 'iconoir-react';
import { exerciseDetail } from '../mockData';
import { AppShell, GlassCard, PageHeader, StatusPill } from '../components/Layout';

export default function ExercisePage() {
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Giải thích bài tập" backTo="/session" />
      <div className="page-content child-page">
        <p className="eyebrow">{exerciseDetail.workout}</p>
        <h1 className="large-child-title">{exerciseDetail.name}</h1>
        <p className="muted">{exerciseDetail.dose}</p>
        <GlassCard className="exercise-info-card" >
          <StatusPill tone="info">{exerciseDetail.intro}</StatusPill>
          <p className="body-copy">{exerciseDetail.description}</p>
          <a className="inline-link" href="#exercise-info" id="exercise-info">{exerciseDetail.videoLabel}<ArrowUpRight width={15} height={15} /></a>
        </GlassCard>
        <div className="source-meta"><strong>Nguồn:</strong>{exerciseDetail.sources.map((source) => <span key={source}>{source}</span>)}<span>Truy xuất {exerciseDetail.retrievedAt}</span></div>
        <p className="footnote">{exerciseDetail.status}</p>
        <Link className="wide-secondary-link" to="/concierge"><ChatBubble width={17} height={17} />Hỏi tiếp trong Concierge</Link>
      </div>
    </AppShell>
  );
}
