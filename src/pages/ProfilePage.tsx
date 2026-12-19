import { displayContext } from '../data/demo';
import { languages } from '../i18n/config';
import { setPreferredLanguage } from '../data/planStore';
import { setAppLanguage, useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { useState } from 'react';
import { Trash, Check, Xmark } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, DataRow, GlassCard, PrimaryButton, SecondaryButton, SectionHeading, StatusPill } from '../components/Layout';
import { demoMode } from '../data/runtime';
import PlanGate from '../components/PlanGate';
import AccountCard from '../components/AccountCard';
import type { PlanData } from '../data/planStore';

export default function ProfilePage() {
  return <PlanGate allowEmpty>{(plan) => <ProfileView plan={plan} />}</PlanGate>;
}

function ProfileView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const { profileTemporaryContext, profileInsight, privacyPreferences } = usePresentation();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const changeLanguage = async (kind: 'app' | 'ai', tag: string) => {
    if (saving || (tag !== 'en' && tag !== 'vi')) return;
    setSaving(true);
    setFailed(false);
    try {
      await (kind === 'app' ? setAppLanguage(tag) : setPreferredLanguage(tag));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };
  const [showDelete, setShowDelete] = useState(false);
  const [temporaryVisible, setTemporaryVisible] = useState(true);
  const [confirmedSleep, setConfirmedSleep] = useState(false);
  const [privacy, setPrivacy] = useState([true, true]);
  const [deleted, setDeleted] = useState(false);

  return (
    <AppShell active="profile">
      <div className="page-content">
        <header className="hero-header vertical"><h1>{t('profile:title')}</h1><p>{t('profile:description')}</p></header>
        {!demoMode && <AccountCard />}

        <section className="section-stack">
          <SectionHeading title={t('profile:languages')} />
          <GlassCard padding="none">
            {(['app', 'ai'] as const).map(kind => (
              <label key={kind} className="language-row">
                {kind === 'app' ? t('profile:appLanguage') : t('profile:aiLanguage')}
                <select
                  name={kind === 'app' ? 'appLanguage' : 'preferredLanguage'}
                  value={kind === 'app' ? language : plan.context.preferredLanguage}
                  disabled={saving}
                  onChange={event => void changeLanguage(kind, event.target.value)}
                >
                  {Object.entries(languages).map(([tag, name]) =>
                    <option key={tag} value={tag} lang={tag}>{name}</option>)}
                </select>
              </label>
            ))}
            <p className="language-help">{t('profile:help')}</p>
          </GlassCard>
          {failed && <p role="alert">{t('errors:save')}</p>}
        </section>

        {demoMode && <>
        <div className="origin-legend"><StatusPill tone="primary">{t('declared')}</StatusPill><StatusPill tone="info">{t('profile:confirmed')}</StatusPill><StatusPill tone="neutral">{t('inferred')}</StatusPill></div>

        <section className="section-stack">
          <SectionHeading title={t('profile:training')} />
          <GlassCard padding="none">
            {plan.context.training.map(item => displayContext(item, language)).map((item) => <DataRow key={item.id} label={item.label} value={item.value} trailing={<OriginPill origin={item.origin} />} />)}
          </GlassCard>
        </section>

        <section className="section-stack">
          <SectionHeading title={t('profile:habits')} />
          <GlassCard padding="none">
            {plan.context.habits.map(item => displayContext(item, language)).map((item) => <DataRow key={item.id} label={item.label} value={<>{item.value}<small className="row-subtext">{item.updatedAt}</small></>} trailing={<OriginPill origin={item.origin} />} />)}
            <div className="habit-confirmation">
              <p>{t('profile:checkSleep')}</p>
              <div className="inline-actions"><SecondaryButton onClick={() => setConfirmedSleep(true)}>{t('profile:valid')}</SecondaryButton><SecondaryButton onClick={() => setConfirmedSleep(false)}>{t('profile:update')}</SecondaryButton></div>
              {confirmedSleep ? <span className="success-hint"><Check width={14} height={14} />{t('profile:saved')}</span> : null}
            </div>
          </GlassCard>
        </section>

        {temporaryVisible ? <section className="section-stack"><SectionHeading title={t('profile:temporary')} /><GlassCard className="temporary-context"><div><strong>{profileTemporaryContext.title}</strong><span>{profileTemporaryContext.description}</span></div><button className="icon-button danger-icon" onClick={() => setTemporaryVisible(false)} aria-label={t('profile:removeTrip')}><Trash width={18} height={18} /></button></GlassCard></section> : null}

        <section className="section-stack">
          <SectionHeading title={t('profile:insight')} />
          <GlassCard className="insight-card">
            <StatusPill>{t('inferred')}</StatusPill>
            <h3 lang={plan.context.preferredLanguage}>{profileInsight.title}</h3>
            <DataRow label={t('profile:basis')} value={profileInsight.basedOn} />
            <DataRow label={t('profile:period')} value={profileInsight.period} />
            <DataRow label={t('profile:confidence')} value={profileInsight.confidence} />
            <div className="insight-actions"><button className="text-button">{t('profile:helpful')}</button><button className="text-button">{t('profile:incorrect')}</button></div>
          </GlassCard>
        </section>

        <section className="section-stack">
          <SectionHeading title={t('profile:permissions')} />
          <GlassCard className="privacy-card">
            {privacyPreferences.map((item, index) => <label className="toggle-row" key={item}><span>{item}</span><input type="checkbox" checked={privacy[index]} onChange={(event) => setPrivacy((current) => current.map((value, i) => i === index ? event.target.checked : value))} /></label>)}
            <DataRow label={t('profile:metrics')} value={t('profile:missing')} />
            <button className="danger-text-button" onClick={() => setShowDelete(true)}><Trash width={16} height={16} />{t('profile:delete')}</button>
          </GlassCard>
        </section>

        {showDelete ? <div className="modal-backdrop" role="presentation"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><button aria-label={t('close')} className="close-modal-button" onClick={() => setShowDelete(false)}><Xmark width={18} height={18} /></button><div className="modal-icon danger"><Trash width={22} height={22} /></div><h2 id="delete-title">{t('profile:confirmDelete')}</h2><p>{t('profile:deleteText')}</p><div className="modal-actions"><SecondaryButton onClick={() => setShowDelete(false)}>{t('cancel')}</SecondaryButton><PrimaryButton onClick={() => { setDeleted(true); setShowDelete(false); }}>{t('profile:deleteButton')}</PrimaryButton></div></div></div> : null}
        </>}
        {deleted ? <div className="saved-note"><Check width={15} height={15} />{t('profile:deleted')}</div> : null}
      </div>
    </AppShell>
  );
}

function OriginPill({ origin }: { origin: string }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  const tone = origin === 'ai_confirmed' ? 'info' : origin === 'declared' ? 'primary' : 'neutral';
  return <StatusPill tone={tone}>{fmt.label(origin)}</StatusPill>;
}
