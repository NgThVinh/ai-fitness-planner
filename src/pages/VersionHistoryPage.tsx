import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { Link } from 'react-router-dom';
import { NavArrowRight } from 'iconoir-react';
import { AppShell, GlassCard, PageHeader, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function VersionHistoryPage() {
  return <PlanGate>{(plan) => <VersionHistoryView plan={plan} />}</PlanGate>;
}

function VersionHistoryView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const versions = plan.versions;
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('versions')} backTo="/journey/edit" />
      <div className="page-content child-page">
        <div className="history-plan-heading"><p className="eyebrow">{plan.goal} · {t('editors:goalVersion', { version: 'v1' })}</p><h2>{t('editors:current')}</h2></div>
        <GlassCard className="draft-status-card"><StatusPill tone="warning">{t('draft')}</StatusPill><strong>{t('editors:pendingChanges')}</strong><Link to="/draft-review">{t('editors:reviewDraft')} <NavArrowRight width={15} height={15} /></Link></GlassCard>
        <div className="version-timeline">
          {versions.map((version) => <div className="version-timeline-item" key={version.id}><div className={`timeline-dot ${version.active ? 'active' : ''}`} /><GlassCard className="version-card"><div className="version-card-top"><strong>{version.id}</strong><StatusPill tone={version.active ? 'primary' : 'neutral'}>{fmt.label(version.status)}</StatusPill></div><span className="muted small">{fmt.period(version.period)}</span><h3 lang={version.contentLanguage}>{version.title}</h3><p className="muted small">{fmt.label(version.by)}</p><Link to="/version/v2" className="inline-link">{t('editors:view')} <NavArrowRight width={15} height={15} /></Link></GlassCard></div>)}
        </div>
        <p className="footnote">{t('editors:historyNote')}</p>
      </div>
    </AppShell>
  );
}
