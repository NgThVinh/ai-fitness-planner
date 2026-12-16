import { useLocale } from '../i18n';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SendDiagonalSolid, SparkSolid } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell } from '../components/Layout';
import { MessageBlocks } from '../components/MessageBlocks';
import PlanGate from '../components/PlanGate';
import type { ChatMessage, ProposalStatus } from '../types';

export default function ConciergePage() {
  return <PlanGate>{() => <ConciergeView />}</PlanGate>;
}

function ConciergeView() {
  const { t } = useLocale();
  const { chatMessages } = usePresentation();
  const location = useLocation();
  const [draft, setDraft] = useState(() => typeof location.state?.draft === 'string' ? location.state.draft : '');
  const [sent, setMessages] = useState<ChatMessage[]>([]);
  const messages = [...chatMessages, ...sent];

  const sendMessage = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((current) => [...current, { id: `local-${current.length}`, sender: 'user', text: trimmed, time: t('concierge:now') }]);
    setDraft('');
  };

  /**
   * Proposals stay pending until the user decides. Approving here only records the choice in the
   * conversation; applying it is the backend's job, so nothing is written from the chat itself.
   */
  const decide = (proposalId: string, status: Exclude<ProposalStatus, 'pending'>) => {
    setMessages((current) => current.map((message) => {
      if (!message.blocks?.some((block) => 'proposalId' in block && block.proposalId === proposalId)) return message;
      return {
        ...message,
        blocks: message.blocks.map((block) => 'proposalId' in block && block.proposalId === proposalId
          ? { ...block, status } : block),
      };
    }));
  };

  return (
    <AppShell active="concierge" className="chat-frame">
      <div className="chat-page">
        <header className="chat-header"><div className="concierge-avatar"><SparkSolid width={21} height={21} /></div><div><h1>Concierge</h1><span>{t('concierge:subtitle')}</span></div><Link to="/chat-history" className="chat-history-link">{t('concierge:history')}</Link></header>
        <div className="chat-scroll-area">
          <div className="chat-date-label">{t('concierge:conversation')}</div>
          {messages.map((message) => (
            <div className="message-entry" key={message.id}>
              <div className={`message-row ${message.sender === 'user' ? 'from-user' : 'from-assistant'}`}>
                {message.sender === 'assistant' ? <div className="mini-avatar"><SparkSolid width={14} height={14} /></div> : null}
                <div className={`message-bubble ${message.variant === 'system' ? 'system-bubble' : ''}`}>
                  <span lang={message.contentLanguage}>{message.text}</span>
                  <span className="message-time">{message.time}</span>
                </div>
              </div>
              {message.blocks?.length ? <MessageBlocks blocks={message.blocks} onDecide={decide} /> : null}
            </div>
          ))}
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
