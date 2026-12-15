import { useLocale } from '../i18n';
import { Link } from 'react-router-dom';
import { CheckCircle, WarningCircle } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';

export default function DraftReviewPage() {
  const { t } = useLocale();
  const { draftReview } = usePresentation();
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('editors:reviewTitle')} backTo="/journey/edit" />
      <div className="page-content child-page">
        <div className="version-compare"><StatusPill tone="primary">{draftReview.fromVersion}</StatusPill><span>→</span><StatusPill tone="warning">{draftReview.toVersion}</StatusPill></div>
        <p className="muted small">{draftReview.effective}</p>
        <section className="section-stack"><SectionHeading title={t('editors:changeCount', { count: draftReview.changes.length })} />
          {draftReview.changes.map((change) => <GlassCard className="change-review-card" key={change.title}><h3>{change.title}</h3><p className="muted small">{change.subtitle}</p><div className="before-after"><div><span>{t('before')}</span><p>{change.before}</p></div><div><span>{t('after')}</span><p>{change.after}</p></div></div></GlassCard>)}
        </section>
        <section className="section-stack"><SectionHeading title={t('editors:checks')} /><GlassCard>{draftReview.checks.map((item) => <div className="check-line" key={item}><CheckCircle width={17} height={17} />{item}</div>)}<div className="warning-inline"><WarningCircle width={18} height={18} /><p>{draftReview.warning}</p></div></GlassCard></section>
        <GlassCard className="unchanged-card"><strong>{t('unchanged')}</strong><p>{draftReview.unchanged}</p></GlassCard>
        <div className="button-stack"><Link to="/journey" className="button button-primary">{t('editors:applyDraft')}</Link><Link to="/journey/edit" className="button button-secondary">{t('editors:continue')}</Link><Link to="/journey" className="text-button centered">{t('editors:discard')}</Link></div>
      </div>
    </AppShell>
  );
}
