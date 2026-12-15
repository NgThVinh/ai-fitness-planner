import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, SendDiagonalSolid, Spark, Xmark, SparkSolid } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PrimaryButton, SecondaryButton, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function ConciergePage() {
  return <PlanGate>{(plan) => <ConciergeView plan={plan} />}</PlanGate>;
}

function ConciergeView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { chatMessages } = usePresentation();
  const todayWorkout = plan.weeks[1]?.days[0]?.workout;
  const location = useLocation();
  const [showMemory, setShowMemory] = useState(true);
  const [draft, setDraft] = useState(() => typeof location.state?.draft === 'string' ? location.state.draft : '');
  const [saved, setSaved] = useState(false);
  const [sent, setMessages] = useState<typeof chatMessages>([]);
  const messages = [...chatMessages, ...sent];

  const sendMessage = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((current) => [...current, { id: `local-${current.length}`, sender: 'user', text: trimmed, time: t('concierge:now') }]);
    setDraft('');
  };

  return (
    <AppShell active="concierge" className="chat-frame">
      <div className="chat-page">
        <header className="chat-header"><div className="concierge-avatar"><SparkSolid width={21} height={21} /></div><div><h1>Concierge</h1><span>{t('concierge:subtitle')}</span></div><Link to="/chat-history" className="chat-history-link">{t('concierge:history')}</Link></header>
        <div className="chat-scroll-area">
          <div className="chat-date-label">{t('concierge:conversation')}</div>
          {messages.map((message) => (
            <div className={`message-row ${message.sender === 'user' ? 'from-user' : 'from-assistant'}`} key={message.id}>
              {message.sender === 'assistant' ? <div className="mini-avatar"><SparkSolid width={14} height={14} /></div> : null}
              <div className={`message-bubble ${message.variant === 'system' ? 'system-bubble' : ''}`}>
                <span lang={message.contentLanguage}>{message.text}</span>
                <span className="message-time">{message.time}</span>
              </div>
            </div>
          ))}

          <GlassCard className="change-summary-card">
            <div className="change-summary-top"><div><EyebrowText>{t('concierge:applied')}</EyebrowText><strong>{todayWorkout?.title ?? t('workout')}</strong></div><StatusPill tone="primary">{fmt.minutes(todayWorkout?.duration ?? 0)}</StatusPill></div>
            <div className="summary-exercise"><span>{t('concierge:warmup')}</span><del>{fmt.minutes(5)}</del><b>→ {fmt.minutes(2)}</b></div>
            {(todayWorkout?.exercises ?? []).map((exercise) => <div className="summary-exercise" key={exercise.id}><span>{exercise.name}</span><b>{fmt.dose(exercise)}</b></div>)}
            <div className="summary-removed"><span>{t('concierge:removed')}</span><p>{t('concierge:cooldown')}</p></div>
            <div className="summary-footer">{t('concierge:created')}</div>
            <div className="inline-actions"><button className="text-button">{t('concierge:undo')}</button><Link className="text-button" to="/session">{t('view')}</Link></div>
          </GlassCard>

          {showMemory && !saved ? (
            <GlassCard className="memory-prompt-card">
              <button className="close-modal-button" onClick={() => setShowMemory(false)} aria-label={t('close')}><Xmark width={17} height={17} /></button>
              <div className="memory-title"><Spark width={17} height={17} /><strong>{t('concierge:remember')}</strong></div>
              <p>{t('concierge:dinner')}</p>
              <div className="memory-meta"><span>{t('concierge:purpose')}</span><strong>{t('concierge:use')}</strong><span>{t('concierge:source')}</span><strong>{t('concierge:extracted')}</strong></div>
              <div className="memory-actions"><SecondaryButton onClick={() => { setSaved(true); setShowMemory(false); }}>{t('concierge:decline')}</SecondaryButton><PrimaryButton onClick={() => { setSaved(true); setShowMemory(false); }}>{t('save')}</PrimaryButton></div>
              <small>{t('concierge:manage')} <Link to="/profile">{t('profile')}</Link>.</small>
            </GlassCard>
          ) : null}
          {saved ? <div className="saved-note"><Check width={15} height={15} />{showMemory ? t('concierge:saved') : t('concierge:recorded')}</div> : null}
        </div>

        <div className="chat-shortcuts"><Link to="/plan-preview">{t('concierge:draft')}</Link><Link to="/revision">{t('concierge:proposal')}</Link></div>
        <div className="suggestion-chips"><button onClick={() => setDraft(t('concierge:today'))}>{t('concierge:today')}</button><button onClick={() => setDraft(t('concierge:travel'))}>{t('concierge:travel')}</button><button onClick={() => setDraft(t('concierge:memory'))}>{t('concierge:memory')}</button></div>
        <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={t('concierge:placeholder')} aria-label={t('concierge:placeholder')} />
          <button type="submit" aria-label={t('concierge:send')}><SendDiagonalSolid width={19} height={19} /></button>
        </form>
      </div>
    </AppShell>
  );
}

function EyebrowText({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}
