import { useState } from 'react';
import { Trash, Check, Xmark } from 'iconoir-react';
import { profileTemporaryContext, profileInsight, privacyPreferences } from '../mockData';
import { AppShell, DataRow, GlassCard, PrimaryButton, SecondaryButton, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function ProfilePage() {
  return <PlanGate>{(plan) => <ProfileView plan={plan} />}</PlanGate>;
}

function ProfileView({ plan }: { plan: PlanData }) {
  const profileTraining = plan.context.training;
  const profileHabits = plan.context.habits;
  const [showDelete, setShowDelete] = useState(false);
  const [temporaryVisible, setTemporaryVisible] = useState(true);
  const [confirmedSleep, setConfirmedSleep] = useState(false);
  const [privacy, setPrivacy] = useState([true, true]);
  const [deleted, setDeleted] = useState(false);

  return (
    <AppShell active="profile">
      <div className="page-content">
        <header className="hero-header vertical"><h1>Hồ sơ &amp; Ngữ cảnh</h1><p>Những gì Concierge biết về bạn — chỉ dùng để cá nhân hóa lộ trình. Mọi thông tin đều tùy chọn.</p></header>

        <div className="origin-legend"><StatusPill tone="primary">Bạn khai báo</StatusPill><StatusPill tone="info">AI trích xuất · bạn đã xác nhận</StatusPill><StatusPill tone="neutral">Hệ thống suy luận</StatusPill></div>

        <section className="section-stack">
          <SectionHeading title="Hồ sơ tập luyện" />
          <GlassCard padding="none">
            {profileTraining.map((item) => <DataRow key={item.label} label={item.label} value={item.value} trailing={<OriginPill origin={item.origin} />} />)}
          </GlassCard>
        </section>

        <section className="section-stack">
          <SectionHeading title="Thói quen sinh hoạt" />
          <GlassCard padding="none">
            {profileHabits.map((item) => <DataRow key={item.label} label={item.label} value={<>{item.value}<small className="row-subtext">{item.updatedAt}</small></>} trailing={<OriginPill origin={item.origin} />} />)}
            <div className="habit-confirmation">
              <p>Thông tin giờ ngủ đã được một thời gian. Còn đúng với bạn không?</p>
              <div className="inline-actions"><SecondaryButton onClick={() => setConfirmedSleep(true)}>Vẫn đúng</SecondaryButton><SecondaryButton onClick={() => setConfirmedSleep(false)}>Cập nhật</SecondaryButton></div>
              {confirmedSleep ? <span className="success-hint"><Check width={14} height={14} />Đã xác nhận thông tin giờ ngủ.</span> : null}
            </div>
          </GlassCard>
        </section>

        {temporaryVisible ? <section className="section-stack"><SectionHeading title="Cập nhật ngắn hạn" /><GlassCard className="temporary-context"><div><strong>{profileTemporaryContext.title}</strong><span>{profileTemporaryContext.description}</span></div><button className="icon-button danger-icon" onClick={() => setTemporaryVisible(false)} aria-label="Xóa cập nhật đi công tác"><Trash width={18} height={18} /></button></GlassCard></section> : null}

        <section className="section-stack">
          <SectionHeading title="Insight của AI" />
          <GlassCard className="insight-card">
            <StatusPill>Hệ thống suy luận</StatusPill>
            <h3>{profileInsight.title}</h3>
            <DataRow label="Dựa trên" value={profileInsight.basedOn} />
            <DataRow label="Khoảng thời gian" value={profileInsight.period} />
            <DataRow label="Độ chắc chắn" value={profileInsight.confidence} />
            <div className="insight-actions"><button className="text-button">Hữu ích</button><button className="text-button">Không đúng</button></div>
          </GlassCard>
        </section>

        <section className="section-stack">
          <SectionHeading title="Quyền & quyền riêng tư" />
          <GlassCard className="privacy-card">
            {privacyPreferences.map((item, index) => <label className="toggle-row" key={item}><span>{item}</span><input type="checkbox" checked={privacy[index]} onChange={(event) => setPrivacy((current) => current.map((value, i) => i === index ? event.target.checked : value))} /></label>)}
            <DataRow label="Chỉ số cơ thể (chiều cao, cân nặng)" value="Chưa cung cấp · không bắt buộc" />
            <button className="danger-text-button" onClick={() => setShowDelete(true)}><Trash width={16} height={16} />Xóa dữ liệu ngữ cảnh…</button>
          </GlassCard>
        </section>

        {showDelete ? <div className="modal-backdrop" role="presentation"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><button className="close-modal-button" onClick={() => setShowDelete(false)}><Xmark width={18} height={18} /></button><div className="modal-icon danger"><Trash width={22} height={22} /></div><h2 id="delete-title">Xóa dữ liệu ngữ cảnh?</h2><p>Thao tác này xóa các thông tin cá nhân hóa đang lưu trong mockup. Lộ trình và lịch sử trò chuyện không bị thay đổi.</p><div className="modal-actions"><SecondaryButton onClick={() => setShowDelete(false)}>Hủy</SecondaryButton><PrimaryButton onClick={() => { setDeleted(true); setShowDelete(false); }}>Xóa dữ liệu</PrimaryButton></div></div></div> : null}
        {deleted ? <div className="saved-note"><Check width={15} height={15} />Đã xóa dữ liệu ngữ cảnh trong phiên mockup này.</div> : null}
      </div>
    </AppShell>
  );
}

function OriginPill({ origin }: { origin: string }) {
  const tone = origin.startsWith('AI') ? 'info' : origin.startsWith('Bạn') ? 'primary' : 'neutral';
  return <StatusPill tone={tone}>{origin}</StatusPill>;
}
