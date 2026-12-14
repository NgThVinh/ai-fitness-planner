import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChatBubble, Trash, Xmark, NavArrowRight } from 'iconoir-react';
import { chatHistory } from '../mockData';
import { AppShell, GlassCard, PageHeader, PrimaryButton, SecondaryButton, StatusPill } from '../components/Layout';

export default function ChatHistoryPage() {
  const [query, setQuery] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [cleared, setCleared] = useState(false);
  const filtered = useMemo(() => chatHistory.filter((item) => `${item.title} ${item.meta}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return (
    <AppShell showTabs={false}>
      <PageHeader title="Lịch sử trò chuyện" backTo="/concierge" />
      <div className="page-content child-page">
        <div className="history-top"><p className="muted">Xem lại các cuộc trò chuyện với Concierge.</p><Link className="button button-secondary compact-button" to="/concierge">Trò chuyện mới</Link></div>
        <label className="search-box"><Search width={17} height={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm trong lịch sử trò chuyện" /></label>
        {cleared ? <GlassCard><p className="body-copy">Lịch sử trò chuyện đã được xóa khỏi phiên mockup.</p></GlassCard> : (
          <div className="history-list">{filtered.map((item, index) => <section key={item.id} className="history-group"><div className="history-period">{index === 0 || filtered[index - 1].period !== item.period ? item.period : ''}</div><GlassCard padding="none"><Link to="/concierge" className="history-row"><span className="history-icon"><ChatBubble width={18} height={18} /></span><span className="history-copy"><strong>{item.title}</strong><span>{item.meta}</span>{item.status ? <StatusPill tone={item.status === 'Đang mở' ? 'primary' : 'warning'}>{item.status}</StatusPill> : null}</span><NavArrowRight width={17} height={17} /></Link></GlassCard></section>)}</div>
        )}
        <GlassCard className="privacy-note">Lịch sử chỉ để bạn xem lại cuộc trò chuyện. Lộ trình và thông tin về bạn được lưu riêng — xóa lịch sử không đổi Lộ trình hay Hồ sơ.</GlassCard>
        <button className="danger-text-button" onClick={() => setShowConfirm(true)}><Trash width={16} height={16} />Xóa toàn bộ lịch sử trò chuyện…</button>
        {showConfirm ? <div className="modal-backdrop"><div className="confirm-modal" role="dialog" aria-modal="true"><button className="close-modal-button" onClick={() => setShowConfirm(false)}><Xmark width={18} height={18} /></button><h2>Xóa toàn bộ lịch sử trò chuyện?</h2><p>Lộ trình và hồ sơ không bị thay đổi.</p><div className="modal-actions"><SecondaryButton onClick={() => setShowConfirm(false)}>Hủy</SecondaryButton><PrimaryButton onClick={() => { setCleared(true); setShowConfirm(false); }}>Xóa lịch sử</PrimaryButton></div></div></div> : null}
      </div>
    </AppShell>
  );
}
