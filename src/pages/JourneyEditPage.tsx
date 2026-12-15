import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, EditPencil, ClockRotateRight } from 'iconoir-react';
import { AppShell, BackButton, GlassCard, SectionHeading, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function JourneyEditPage() {
  return <PlanGate>{(plan) => <JourneyEditView plan={plan} />}</PlanGate>;
}

function JourneyEditView({ plan }: { plan: PlanData }) {
  const week = plan.weeks[1];
  const editableSessions = (week?.days ?? []).flatMap((day) => day.workout ? [{
    id: day.workout.id,
    day: day.workout.weekday,
    time: day.workout.time,
    title: day.workout.title,
    meta: `${day.workout.time} · ${day.workout.duration} phút · ${day.workout.exercises.length} bài`,
    changed: false,
    change: '',
  }] : []);
  const editableGuidance = plan.guides.map(({ id, category, title, scope }) => ({ id, category, title, scope }));
  const phases = plan.weeks
    .filter((item, index, all) => all.findIndex((entry) => entry.phaseSequence === item.phaseSequence) === index)
    .map((item) => ({ title: item.phase, meta: `${item.range} · ${item.phaseSequence < (week?.phaseSequence ?? 1) ? 'Đã qua theo lịch' : item.phaseSequence === week?.phaseSequence ? 'Đang diễn ra' : 'Sắp tới'}` }));
  const [tab, setTab] = useState<'schedule' | 'phases' | 'guidance'>('schedule');
  return (
    <AppShell showTabs={false}>
      <div className="simple-topbar"><BackButton fallbackTo="/journey" className="topbar-text">Đóng</BackButton><h1>Chỉnh sửa lộ trình</h1><Link to="/versions" className="icon-button" aria-label="Lịch sử phiên bản"><ClockRotateRight width={20} height={20} /></Link></div>
      <div className="page-content child-page">
        <div className="draft-banner"><StatusPill tone="warning">Bản nháp · dựa trên v4</StatusPill><p>Phiên bản v4 vẫn áp dụng cho đến khi bạn xác nhận.</p></div>
        <div className="primary-tabs edit-tabs"><button className={tab === 'schedule' ? 'selected' : ''} onClick={() => setTab('schedule')}>Lịch tập</button><button className={tab === 'phases' ? 'selected' : ''} onClick={() => setTab('phases')}>Giai đoạn</button><button className={tab === 'guidance' ? 'selected' : ''} onClick={() => setTab('guidance')}>Hướng dẫn</button></div>

        {tab === 'schedule' ? <section className="section-stack"><SectionHeading title={week ? `Tuần ${week.week} · ${week.range}` : 'Lịch tập'} />
          {editableSessions.map((item) => <GlassCard className={`editable-row-card ${item.changed ? 'changed' : ''}`} key={item.id}><div className="editable-row"><span className="day-bubble">{item.day}</span><div className="editable-copy"><strong>{item.title}</strong><span>{item.meta}</span>{item.change ? <small>{item.change}</small> : null}</div><Link to="/session/edit" className="small-edit-link"><EditPencil width={15} height={15} />Sửa</Link></div></GlassCard>)}
          <button className="add-row-button"><Plus width={16} height={16} />Thêm buổi tập</button>
          <GlassCard className="helper-note">Khi áp dụng, hệ thống kiểm tra trùng lịch, ngày nghỉ giữa các buổi và khung giờ rảnh của bạn.</GlassCard>
        </section> : null}

        {tab === 'phases' ? <section className="section-stack"><SectionHeading title="Các giai đoạn" />{phases.map((phase, index) => <GlassCard className="editable-row-card" key={phase.title}><div className="editable-row"><span className="phase-number">{index + 1}</span><div className="editable-copy"><strong>{phase.title}</strong><span>{phase.meta}</span></div>{index > 0 ? <Link to="/session/edit" className="small-edit-link"><EditPencil width={15} height={15} />Sửa</Link> : <StatusPill>Đã khóa</StatusPill>}</div></GlassCard>)}<button className="add-row-button"><Plus width={16} height={16} />Thêm giai đoạn</button><GlassCard className="helper-note">Đổi giai đoạn là thay đổi cấu trúc lộ trình — bạn sẽ xem lại toàn bộ trước khi áp dụng.</GlassCard></section> : null}

        {tab === 'guidance' ? <section className="section-stack"><SectionHeading title="Hướng dẫn sinh hoạt" />{editableGuidance.map((item) => <GlassCard className="editable-row-card" key={item.id}><div className="editable-copy"><span>{item.category} · {item.scope}</span><strong>{item.title}</strong></div><Link to="/session/edit" className="small-edit-link"><EditPencil width={15} height={15} />Sửa</Link></GlassCard>)}<button className="add-row-button"><Plus width={16} height={16} />Thêm hướng dẫn</button><GlassCard className="helper-note">Muốn có nội dung kèm nguồn tham khảo? <Link to="/concierge">Nhờ Concierge gợi ý</Link>.</GlassCard></section> : null}

        <div className="draft-bottom-bar"><div><strong>2 thay đổi</strong><span>chưa áp dụng</span></div><Link to="/draft-review" className="button button-primary">Xem lại &amp; áp dụng</Link></div>
      </div>
    </AppShell>
  );
}
