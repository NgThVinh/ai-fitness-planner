import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, SendDiagonalSolid, Spark, Xmark, SparkSolid } from 'iconoir-react';
import { chatMessages } from '../mockData';
import { AppShell, GlassCard, PrimaryButton, SecondaryButton, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function ConciergePage() {
  return <PlanGate>{(plan) => <ConciergeView plan={plan} />}</PlanGate>;
}

function ConciergeView({ plan }: { plan: PlanData }) {
  const todayWorkout = plan.weeks[1]?.days[0]?.workout;
  const location = useLocation();
  const [showMemory, setShowMemory] = useState(true);
  const [draft, setDraft] = useState(() => typeof location.state?.draft === 'string' ? location.state.draft : '');
  const [saved, setSaved] = useState(false);
  const [messages, setMessages] = useState(chatMessages);

  const sendMessage = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((current) => [...current, { id: `local-${current.length}`, sender: 'user', text: trimmed, time: 'Bây giờ' }]);
    setDraft('');
  };

  return (
    <AppShell active="concierge" className="chat-frame">
      <div className="chat-page">
        <header className="chat-header"><div className="concierge-avatar"><SparkSolid width={21} height={21} /></div><div><h1>Concierge</h1><span>Trợ lý lộ trình của bạn</span></div><Link to="/chat-history" className="chat-history-link">Lịch sử</Link></header>
        <div className="chat-scroll-area">
          <div className="chat-date-label">Hôm nay · Rút ngắn buổi hôm nay · bắt đầu 09:10</div>
          {messages.map((message) => (
            <div className={`message-row ${message.sender === 'user' ? 'from-user' : 'from-assistant'}`} key={message.id}>
              {message.sender === 'assistant' ? <div className="mini-avatar"><SparkSolid width={14} height={14} /></div> : null}
              <div className={`message-bubble ${message.variant === 'system' ? 'system-bubble' : ''}`}>
                {message.text}
                <span className="message-time">{message.time}</span>
              </div>
            </div>
          ))}

          <GlassCard className="change-summary-card">
            <div className="change-summary-top"><div><EyebrowText>Đã áp dụng</EyebrowText><strong>{todayWorkout?.title ?? 'Buổi tập'}</strong></div><StatusPill tone="primary">15 phút</StatusPill></div>
            <div className="summary-exercise"><span>Khởi động</span><del>5 phút</del><b>→ 2 phút</b></div>
            {(todayWorkout?.exercises ?? []).map((exercise) => <div className="summary-exercise" key={exercise.id}><span>{exercise.name}</span><b>{exercise.dose}</b></div>)}
            <div className="summary-removed"><span>Lược bỏ</span><p>Glute Bridge · Thả lỏng rút còn 2 phút</p></div>
            <div className="summary-footer">Đã tạo Lộ trình v4 từ v3 · Goal và các buổi khác không đổi.</div>
            <div className="inline-actions"><button className="text-button">Hoàn tác</button><Link className="text-button" to="/session">Xem buổi tập</Link></div>
          </GlassCard>

          {showMemory && !saved ? (
            <GlassCard className="memory-prompt-card">
              <button className="close-modal-button" onClick={() => setShowMemory(false)} aria-label="Đóng"><Xmark width={17} height={17} /></button>
              <div className="memory-title"><Spark width={17} height={17} /><strong>Ghi nhớ thói quen?</strong></div>
              <p>Thường ăn tối khoảng 20:30</p>
              <div className="memory-meta"><span>Dùng cho</span><strong>Xếp lịch tập · Gợi ý dinh dưỡng</strong><span>Nguồn</span><strong>AI trích xuất từ tin nhắn của bạn</strong></div>
              <div className="memory-actions"><SecondaryButton onClick={() => { setSaved(true); setShowMemory(false); }}>Không lưu</SecondaryButton><PrimaryButton onClick={() => { setSaved(true); setShowMemory(false); }}>Lưu</PrimaryButton></div>
              <small>Bạn có thể xem, sửa hoặc xóa bất cứ lúc nào trong <Link to="/profile">Hồ sơ</Link>.</small>
            </GlassCard>
          ) : null}
          {saved ? <div className="saved-note"><Check width={15} height={15} />{showMemory ? 'Đã lưu' : 'Đã ghi nhận lựa chọn của bạn'}</div> : null}
        </div>

        <div className="chat-shortcuts"><Link to="/plan-preview">Mở bản nháp v1</Link><Link to="/revision">Đề xuất tuần đi công tác</Link></div>
        <div className="suggestion-chips"><button onClick={() => setDraft('Hôm nay tôi tập gì?')}>Hôm nay tôi tập gì?</button><button onClick={() => setDraft('Tuần này tôi đi công tác')}>Tuần này tôi đi công tác</button><button onClick={() => setDraft('Bạn đang lưu gì về tôi?')}>Bạn đang lưu gì về tôi?</button></div>
        <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Nhắn cho Concierge" aria-label="Nhắn cho Concierge" />
          <button type="submit" aria-label="Gửi tin nhắn"><SendDiagonalSolid width={19} height={19} /></button>
        </form>
      </div>
    </AppShell>
  );
}

function EyebrowText({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}
