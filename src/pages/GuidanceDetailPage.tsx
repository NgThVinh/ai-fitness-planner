import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { useLocation, useSearchParams } from 'react-router-dom';
import { NavArrowRight } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';
import Availability from '../components/Availability';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function GuidanceDetailPage() {
  return <PlanGate>{(plan) => <GuidanceDetailView plan={plan} />}</PlanGate>;
}

function GuidanceDetailView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { guidanceDetail } = usePresentation();
  const guidanceItems = plan.guides;
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const detail = guidanceItems.find(guide => guide.id === searchParams.get('item'))
    ?? (!searchParams.has('item') ? guidanceItems.find(guide => guide.id === 'stretch') : undefined);
  const showRecoveryDetail = detail?.id === 'stretch' && detail.demo;
  const source = detail?.source;
  const backTo = typeof location.state?.backTo === 'string' && location.state.backTo.startsWith('/journey') ? location.state.backTo : '/today';
  if (!detail) return <Availability kind="missing" />;
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('guidance:details')} backTo={backTo} />
      <div className="page-content child-page">
        <div className="guidance-detail-heading"><p className="eyebrow">{t('journey')} · {fmt.label(detail.category)}</p><StatusPill tone="warning">{fmt.label(detail.priority)}</StatusPill></div>
        <h1 className="large-child-title" lang={detail.contentLanguage}>{detail.title}</h1>
        <GlassCard><p className="body-copy" lang={detail.contentLanguage}>{detail.description ?? detail.title}</p></GlassCard>
        <section className="section-stack"><SectionHeading title={t('guidance:scope')} /><GlassCard className="scope-card"><div><span>{t('guidance:when')}</span><strong lang={detail.contentLanguage}>{detail.timing}</strong></div><div><span>{t('guidance:effective')}</span><strong lang={detail.contentLanguage}>{detail.phase ?? detail.scope}</strong></div><div><span>{t('guidance:version')}</span><strong>{t('guidance:versionLabel', { version: plan.activeVersion })}</strong></div></GlassCard></section>
        {showRecoveryDetail ? <>
          <section className="section-stack"><SectionHeading title={t('guidance:related')} /><GlassCard padding="none">{guidanceDetail.schedule.map((session) => <div className="guidance-row" key={fmt.weekday(session.weekday)}><span className="day-bubble">{fmt.weekday(session.weekday)}</span><span className="guidance-copy"><strong>{plan.weeks[1]?.days.find(d => d.weekday === session.weekday)?.workout?.title}</strong><span>{session.description}</span></span><NavArrowRight width={16} height={16} /></div>)}</GlassCard></section>
          <section className="section-stack"><SectionHeading title={t('guidance:why')} /><GlassCard><p className="body-copy" lang={plan.context.preferredLanguage}>{guidanceDetail.why}</p></GlassCard></section>
        </> : null}
        {source ? <div className="source-meta"><strong>{t('guidance:source')}</strong><span>{source.name}</span><span>{t('guidance:retrieved')} {fmt.date(source.retrievedAt)}</span></div> : null}
      </div>
    </AppShell>
  );
}
