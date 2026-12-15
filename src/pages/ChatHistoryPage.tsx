import { useLocale } from '../i18n';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChatBubble, Trash, Xmark, NavArrowRight } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, PageHeader, PrimaryButton, SecondaryButton, StatusPill } from '../components/Layout';

export default function ChatHistoryPage() {
  const { t } = useLocale();
  const { chatHistory } = usePresentation();
  const [query, setQuery] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [cleared, setCleared] = useState(false);
  const filtered = useMemo(() => chatHistory.filter((item) => `${item.title} ${item.meta}`.toLowerCase().includes(query.toLowerCase())), [query, chatHistory]);
  return (
    <AppShell showTabs={false}>
      <PageHeader title={t('concierge:historyTitle')} backTo="/concierge" />
      <div className="page-content child-page">
        <div className="history-top"><p className="muted">{t('concierge:review')}</p><Link className="button button-secondary compact-button" to="/concierge">{t('concierge:newChat')}</Link></div>
        <label className="search-box"><Search width={17} height={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('concierge:search')} /></label>
        {cleared ? <GlassCard><p className="body-copy">{t('concierge:cleared')}</p></GlassCard> : (
          <div className="history-list">{filtered.map((item, index) => <section key={item.id} className="history-group"><div className="history-period">{index === 0 || filtered[index - 1].period !== item.period ? item.period : ''}</div><GlassCard padding="none"><Link to="/concierge" className="history-row"><span className="history-icon"><ChatBubble width={18} height={18} /></span><span className="history-copy"><strong>{item.title}</strong><span>{item.meta}</span>{item.status ? <StatusPill tone={item.status === 'open' ? 'primary' : 'warning'}>{item.status === 'open' ? t('concierge:open') : t('pending')}</StatusPill> : null}</span><NavArrowRight width={17} height={17} /></Link></GlassCard></section>)}</div>
        )}
        <GlassCard className="privacy-note">{t('concierge:privacy')}</GlassCard>
        <button className="danger-text-button" onClick={() => setShowConfirm(true)}><Trash width={16} height={16} />{t('concierge:clear')}</button>
        {showConfirm ? <div className="modal-backdrop"><div className="confirm-modal" role="dialog" aria-modal="true"><button aria-label={t('close')} className="close-modal-button" onClick={() => setShowConfirm(false)}><Xmark width={18} height={18} /></button><h2>{t('concierge:confirmClear')}</h2><p>{t('concierge:preserve')}</p><div className="modal-actions"><SecondaryButton onClick={() => setShowConfirm(false)}>{t('cancel')}</SecondaryButton><PrimaryButton onClick={() => { setCleared(true); setShowConfirm(false); }}>{t('concierge:clearButton')}</PrimaryButton></div></div></div> : null}
      </div>
    </AppShell>
  );
}
