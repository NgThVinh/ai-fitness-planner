import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { Link } from 'react-router-dom';
import { Lock } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function VersionViewPage() {
  return <PlanGate>{(plan) => <VersionView plan={plan} />}</PlanGate>;
}

function VersionView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { versionTwo } = usePresentation();
  const journeyWeeks = plan.weeks;
  const guidanceItems = plan.guides;
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('versionTwo')} backTo="/versions" action={<StatusPill>{t('reading')}</StatusPill>} />
      <div className="page-content child-page">
        <GlassCard className="read-only-banner"><Lock width={16} height={16} /><p>{versionTwo.status} {versionTwo.superseded}</p></GlassCard>
        <h1 className="large-child-title">{versionTwo.title}</h1>
        <p className="muted small">{versionTwo.effective}</p>
        <p className="muted small">{versionTwo.author}</p>
        <section className="section-stack"><SectionHeading title={t('editors:compared')} /><GlassCard>{versionTwo.changes.map((item) => <div className="version-change-row" key={item.from}><span>{item.from}</span><b>→</b><strong>{item.to}</strong></div>)}<p className="muted small">{t('reason')} {versionTwo.reason}</p></GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('weekly')} /><GlassCard padding="none">{journeyWeeks[0].days.filter((day) => day.workout).map((day) => <div className="weekly-plan-row" key={day.date}><span className="day-bubble">{fmt.weekday(day.weekday)}</span><div><strong>{day.workout?.title}</strong><span>{day.workout && fmt.meta(day.workout)}</span></div></div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('phaseLabel')} /><GlassCard>{journeyWeeks.map(week => `${week.phaseSequence} · ${week.phase} · ${t('week', { week: week.week })}`).map((item) => <div className="check-line" key={item}>{item}</div>)}</GlassCard></section>
        <section className="section-stack"><SectionHeading title={t('lifestyle') + ' · ' + guidanceItems.length} /><GlassCard padding="none">{guidanceItems.map((item) => <div className="guidance-row" key={item.id}><span className="guidance-copy"><span>{fmt.label(item.category)} · {item.scope}</span><strong>{item.title}</strong></span></div>)}</GlassCard></section>
        <Link to="/journey/edit" className="button button-primary full-width">{t('editors:restore')}</Link>
        <p className="footnote">{t('editors:activeNotice')}</p>
      </div>
    </AppShell>
  );
}
