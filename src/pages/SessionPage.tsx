import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChatBubble, InfoCircle } from 'iconoir-react';
import { getSessionDetails } from '../mockData';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import Availability from '../components/Availability';
import PlanGate from '../components/PlanGate';
import { ExerciseRows } from '../components/WorkoutComponents';
import type { PlanData } from '../data/planStore';

export default function SessionPage() {
  return <PlanGate>{(plan) => <SessionView plan={plan} />}</PlanGate>;
}

function SessionView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const [searchParams] = useSearchParams();
  const sessionDetails = getSessionDetails(plan, searchParams.get('workout'), language);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const id = searchParams.get('workout');
  if (id && !plan.weeks.some(week => week.days.some(day => day.workout?.id === id))) return <Availability kind="missing" />;
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('session:details')} backTo="/today" />
      <div className="page-content child-page">
        <div className="detail-hero"><p className="eyebrow">{sessionDetails.dateLabel} · {sessionDetails.phase}</p><h1 lang={sessionDetails.contentLanguage}>{sessionDetails.title}</h1>{sessionDetails.status ? <StatusPill tone="primary">{sessionDetails.status}</StatusPill> : null}</div>
        <GlassCard className="session-meta-grid">
          {sessionDetails.meta.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}
        </GlassCard>
        <section className="section-stack"><SectionHeading title={t('session:goal')} /><GlassCard><p className="body-copy"><span lang={sessionDetails.contentLanguage}>{sessionDetails.why}</span></p></GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('exercises')} meta={t('session:warmup', { duration: fmt.minutes(sessionDetails.warmupDurationMinutes) })} /><GlassCard padding="none"><div className="session-exercise-section"><ExerciseRows exercises={sessionDetails.warmup} compact /></div><div className="session-exercise-section"><div className="section-label">{t('session:main', { duration: fmt.minutes(sessionDetails.mainDurationMinutes) })}</div><ExerciseRows exercises={sessionDetails.mainExercises} contentLanguage={sessionDetails.contentLanguage} /></div><div className="session-exercise-section"><div className="section-label">{t('session:cooldown', { duration: fmt.minutes(sessionDetails.cooldownDurationMinutes) })}</div><p className="body-copy" lang={plan.context.preferredLanguage}>{sessionDetails.cooldown}</p></div></GlassCard></section>
        <GlassCard className="safety-card">
          <InfoCircle width={17} height={17} />
          <div className="safety-content">
            <h2 className="safety-title">{t('session:safety')}</h2>
            <p lang={plan.context.preferredLanguage}>{sessionDetails.safety}</p>
          </div>
        </GlassCard>
        <section className="section-stack"><SectionHeading title={t('session:notes')} /><GlassCard><textarea rows={3} value={note} onChange={(event) => { setNote(event.target.value); setSaved(false); }} placeholder={sessionDetails.notePlaceholder} /><button className="button button-secondary note-save" onClick={() => setSaved(true)}>{t('session:saveNote')}</button>{saved ? <span className="success-hint">{t('session:saved')}</span> : null}</GlassCard></section>
        <Link to="/concierge" className="wide-secondary-link"><ChatBubble width={17} height={17} />{t('session:ask')}</Link>
      </div>
    </AppShell>
  );
}
