import { useLocale } from '../i18n';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PageHeader, SectionHeading, StatusPill } from '../components/Layout';

export default function RevisionPage() {
  const { t } = useLocale();
  const { scheduleProposal } = usePresentation();
  const [picked, setPicked] = useState('a');
  const selected = scheduleProposal.options.find((item) => item.id === picked) ?? scheduleProposal.options[0];
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('editors:proposal')} backTo="/concierge" />
      <div className="page-content child-page">
        <StatusPill tone="info">{t('editors:based')}</StatusPill>
        <h1 className="large-child-title">{t('editors:travel')}</h1>
        <p className="eyebrow">{t('editors:said')}</p><GlassCard><p className="body-copy">{scheduleProposal.prompt}</p></GlassCard>
        <section className="section-stack"><SectionHeading title={t('editors:choose')} />
          {scheduleProposal.options.map((option) => <button className={`proposal-option ${picked === option.id ? 'selected' : ''}`} key={option.id} onClick={() => setPicked(option.id)} aria-pressed={picked === option.id}>
            <span className="radio-indicator" />
            <span className="proposal-option-copy"><strong>{option.title}</strong><span>{option.description}</span></span>
          </button>)}
        </section>
        <GlassCard className="proposal-changes-card">
          <div className="section-heading"><h2>{t('editors:sessionChanges', { count: selected.changes.length })}</h2><StatusPill tone="warning">{t('editors:proposed')}</StatusPill></div>
          {selected.changes.map((change) => <div className="change-block" key={change.title}><strong>{change.title}</strong><div className="before-after"><div><span>{t('before')}</span><p>{change.before}</p></div><div><span>{t('after')}</span><p>{change.after}</p></div></div></div>)}
          <p className="muted small">{t('reason')} {selected.reason}</p>
        </GlassCard>
        <GlassCard className="unchanged-card"><strong>{t('unchanged')}</strong><p>{scheduleProposal.unchanged}</p></GlassCard>
        <div className="button-stack"><Link to="/draft-review" className="button button-primary">{t('editors:apply')}</Link><Link to="/journey" className="button button-secondary">{t('editors:keep')}</Link></div>
      </div>
    </AppShell>
  );
}
