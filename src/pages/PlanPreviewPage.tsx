import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { Link } from 'react-router-dom';
import { CheckCircle, EditPencil, Spark } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function PlanPreviewPage() {
  return <PlanGate>{(plan) => <PlanPreviewView plan={plan} />}</PlanGate>;
}

function PlanPreviewView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { planPreview } = usePresentation();
  const guidanceItems = plan.guides;
  const workoutCatalog = plan.weeks[1]?.days.flatMap((day) => day.workout ? [day.workout] : []) ?? [];
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('editors:preview')} backTo="/concierge" />
      <div className="page-content child-page">
        <StatusPill tone="warning">{planPreview.version}</StatusPill>
        <h1 className="large-child-title">{planPreview.title}</h1>
        <p className="body-copy">{t('editors:request')} {planPreview.request}</p>
        <section className="section-stack"><SectionHeading title={t('editors:assumptions')} action={<button className="text-button"><EditPencil width={14} height={14} />{t('edit')}</button>} /><GlassCard>{planPreview.assumptions.map((item) => <div className="check-line" key={item}><CheckCircle width={17} height={17} />{item}</div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('weekly')} /><GlassCard padding="none">{workoutCatalog.map((item) => <div className="weekly-plan-row" key={item.id}><span className="day-bubble">{fmt.weekday(item.weekday)}</span><div><strong>{item.title}</strong><span>{item.time} · {fmt.minutes(item.duration)}</span></div></div>)}<p className="rest-note">{t('editors:rest')}</p></GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('editors:phases')} /><GlassCard className="phase-grid">{planPreview.phases.map((phase) => <div key={phase.week}><span>{phase.week}</span><strong>{phase.title}</strong></div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('editors:guidance')} meta={String(guidanceItems.length)} /><GlassCard padding="none">{guidanceItems.map((item) => <div className="guidance-row" key={item.id}><span className="guidance-copy"><span>{fmt.label(item.category)} · {item.scope}</span><strong>{item.title}</strong></span></div>)}</GlassCard></section>
        <GlassCard className="safety-card"><Spark width={17} height={17} /><p>{planPreview.disclaimer}</p></GlassCard>
        <p className="body-copy muted">{planPreview.checkIn}</p>
        <div className="button-stack"><Link to="/journey" className="button button-primary">{t('editors:activate')}</Link><Link to="/journey/edit" className="button button-secondary">{t('editors:manual')}</Link><Link to="/concierge" className="text-button centered">{t('editors:delegate')}</Link></div>
      </div>
    </AppShell>
  );
}
