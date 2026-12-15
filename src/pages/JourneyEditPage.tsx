import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, EditPencil, ClockRotateRight } from 'iconoir-react';
import { AppShell, BackButton, GlassCard, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function JourneyEditPage() {
  return <PlanGate>{(plan) => <JourneyEditView plan={plan} />}</PlanGate>;
}

function JourneyEditView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const week = plan.weeks[1];
  const editableSessions = (week?.days ?? []).flatMap((day) => day.workout ? [{
    id: day.workout.id,
    day: fmt.weekday(day.workout.weekday),
    time: day.workout.time,
    title: day.workout.title,
    meta: `${day.workout.time} · ${fmt.minutes(day.workout.duration)} · ${t('exerciseCount', { count: day.workout.exercises.length })}`,
    changed: false,
    change: '',
  }] : []);
  const editableGuidance = plan.guides.map(({ id, category, title, scope }) => ({ id, category, title, scope }));
  const phases = plan.weeks
    .filter((item, index, all) => all.findIndex((entry) => entry.phaseSequence === item.phaseSequence) === index)
    .map((item) => ({ title: fmt.phase(item), meta: `${fmt.range(item)} · ${item.phaseSequence < (week?.phaseSequence ?? 1) ? t('past') : item.phaseSequence === week?.phaseSequence ? t('current') : t('upcoming')}` }));
  const [tab, setTab] = useState<'schedule' | 'phases' | 'guidance'>('schedule');
  return (
    <AppShell showTabs={false}>
      <div className="simple-topbar"><BackButton fallbackTo="/journey" className="topbar-text">{t('close')}</BackButton><h1>{t('editJourney')}</h1><Link to="/versions" className="icon-button" aria-label={t('versions')}><ClockRotateRight width={20} height={20} /></Link></div>
      <div className="page-content child-page">
        <div className="draft-banner"><StatusPill tone="warning">{t('draft')}</StatusPill><p>{t('editors:active')}</p></div>
        <div className="primary-tabs edit-tabs"><button className={tab === 'schedule' ? 'selected' : ''} onClick={() => setTab('schedule')}>{t('schedule')}</button><button className={tab === 'phases' ? 'selected' : ''} onClick={() => setTab('phases')}>{t('phaseLabel')}</button><button className={tab === 'guidance' ? 'selected' : ''} onClick={() => setTab('guidance')}>{t('guidance')}</button></div>

        {tab === 'schedule' ? <section className="section-stack"><SectionHeading title={week ? `${t('week', { week: week.week })} · ${fmt.range(week)}` : t('schedule')} />
          {editableSessions.map((item) => <GlassCard className={`editable-row-card ${item.changed ? 'changed' : ''}`} key={item.id}><div className="editable-row"><span className="day-bubble">{item.day}</span><div className="editable-copy"><strong>{item.title}</strong><span>{item.meta}</span>{item.change ? <small>{item.change}</small> : null}</div><Link to="/session/edit" className="small-edit-link"><EditPencil width={15} height={15} />{t('edit')}</Link></div></GlassCard>)}
          <button className="add-row-button"><Plus width={16} height={16} />{t('editors:addSession')}</button>
          <GlassCard className="helper-note">{t('editors:check')}</GlassCard>
        </section> : null}

        {tab === 'phases' ? <section className="section-stack"><SectionHeading title={t('phases')} />{phases.map((phase, index) => <GlassCard className="editable-row-card" key={phase.title}><div className="editable-row"><span className="phase-number">{index + 1}</span><div className="editable-copy"><strong>{phase.title}</strong><span>{phase.meta}</span></div>{index > 0 ? <Link to="/session/edit" className="small-edit-link"><EditPencil width={15} height={15} />{t('edit')}</Link> : <StatusPill>{t('editors:locked')}</StatusPill>}</div></GlassCard>)}<button className="add-row-button"><Plus width={16} height={16} />{t('editors:addPhase')}</button><GlassCard className="helper-note">{t('editors:phaseChange')}</GlassCard></section> : null}

        {tab === 'guidance' ? <section className="section-stack"><SectionHeading title={t('lifestyle')} />{editableGuidance.map((item) => <GlassCard className="editable-row-card" key={item.id}><div className="editable-copy"><span>{fmt.label(item.category)} · {item.scope}</span><strong>{item.title}</strong></div><Link to="/session/edit" className="small-edit-link"><EditPencil width={15} height={15} />{t('edit')}</Link></GlassCard>)}<button className="add-row-button"><Plus width={16} height={16} />{t('editors:addGuide')}</button><GlassCard className="helper-note">{t('editors:sources')} <Link to="/concierge">{t('editors:ask')}</Link>.</GlassCard></section> : null}

        <div className="draft-bottom-bar"><div><strong>{t('editors:changes')}</strong><span>{t('editors:pending')}</span></div><Link to="/draft-review" className="button button-primary">{t('editors:review')}</Link></div>
      </div>
    </AppShell>
  );
}
