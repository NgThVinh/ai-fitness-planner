import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'iconoir-react';
import { sessionEditData, appCopy } from '../mockData';
import { AppShell, BackButton, GlassCard } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import type { PlanData } from '../data/planStore';

export default function SessionEditPage() {
  return <PlanGate>{(plan) => <SessionEditView plan={plan} />}</PlanGate>;
}

function SessionEditView({ plan }: { plan: PlanData }) {
  const exercises = plan.weeks[1]?.days[2]?.workout?.exercises ?? [];
  const [day, setDay] = useState(sessionEditData.initialDay);
  const [duration, setDuration] = useState(sessionEditData.duration);
  const [location, setLocation] = useState(sessionEditData.locationOptions[0]);
  const [applyTo, setApplyTo] = useState(0);
  const [workoutName, setWorkoutName] = useState(sessionEditData.workoutName);
  const endAt = useMemo(() => {
    const [h, m] = sessionEditData.startTime.split(':').map(Number);
    const total = h * 60 + m + duration;
    return `${Math.floor(total / 60).toString().padStart(2, '0')}:${(total % 60).toString().padStart(2, '0')}`;
  }, [duration]);
  return (
    <AppShell showTabs={false}>
      <div className="simple-topbar"><BackButton fallbackTo="/journey/edit" className="topbar-text">Hủy</BackButton><h1>Sửa buổi tập</h1><span className="header-spacer" /></div>
      <div className="page-content child-page edit-form-page">
        <section className="form-section"><label className="field-label" htmlFor="workout-name">Tên buổi</label><input id="workout-name" value={workoutName} onChange={(event) => setWorkoutName(event.target.value)} /></section>
        <section className="form-section"><div className="field-label">Ngày trong tuần</div><div className="weekday-picker">{sessionEditData.availableDays.map((item) => <button key={item} className={day === item ? 'selected' : ''} onClick={() => setDay(item)} aria-pressed={day === item}>{item}{sessionEditData.busyDays.includes(item) ? <i /> : null}</button>)}</div><p className="field-hint">Chấm nhỏ: ngày đã có buổi khác trong lộ trình.</p></section>
        <section className="form-section"><div className="field-label">Giờ bắt đầu</div><GlassCard className="time-static"><strong>{sessionEditData.startTime}</strong><span>Mốc giờ mẫu từ bản thiết kế</span></GlassCard></section>
        <section className="form-section"><div className="field-label">Thời lượng</div><GlassCard className="duration-control"><button className="icon-button" onClick={() => setDuration((value) => Math.max(10, value - 5))} disabled={duration <= 10}><Minus width={18} height={18} /></button><strong>{duration} <small>phút</small></strong><button className="icon-button" onClick={() => setDuration((value) => Math.min(60, value + 5))} disabled={duration >= 60}><Plus width={18} height={18} /></button></GlassCard><p className="field-hint">Kết thúc khoảng {endAt} · trước giờ ăn tối thường ngày của bạn ({appCopy.dinnerTime}).</p></section>
        <section className="form-section"><div className="field-label">Địa điểm</div><div className="choice-list">{sessionEditData.locationOptions.map((item) => <button key={item} className={location === item ? 'selected' : ''} onClick={() => setLocation(item)}>{item}</button>)}</div></section>
        <section className="form-section"><div className="field-label">Bài tập · {exercises.length}</div><GlassCard padding="none">{exercises.map((item) => <div className="editable-exercise-row" key={item.id}><div><strong>{item.name}</strong><span>{item.dose}</span></div><span className="drag-mark">⋮⋮</span></div>)}</GlassCard><button className="add-row-button"><Plus width={16} height={16} />Thêm bài tập</button><p className="field-hint">Giữ và kéo để đổi thứ tự. Chạm số hiệp để sửa.</p></section>
        <section className="form-section"><div className="field-label">Áp dụng cho</div><div className="choice-list vertical">{sessionEditData.appliesTo.map((item, index) => <button key={item} className={applyTo === index ? 'selected' : ''} onClick={() => setApplyTo(index)}>{item}</button>)}</div></section>
        <GlassCard className="helper-note">Lộ trình v4 không đổi cho đến khi bạn áp dụng bản nháp.</GlassCard>
        <Link to="/draft-review" className="button button-primary full-width">Lưu vào bản nháp</Link>
      </div>
    </AppShell>
  );
}
