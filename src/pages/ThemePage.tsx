import { appCopy, themeTokens } from '../mockData';
import { AppShell, GlassCard, StatusPill } from '../components/Layout';

export default function ThemePage() {
  return (
    <AppShell showTabs={false} className="theme-frame">
      <div className="page-content child-page theme-page-content">
        <p className="eyebrow">{appCopy.appName}</p><h1 className="large-child-title">Theme &amp; thành phần</h1>
        <p className="body-copy">Một bộ token dùng chung cho mọi màn hình. Bảng màu Cobalt &amp; Slate: xanh cobalt làm màu chủ đạo, chữ và nền theo dải slate, kính mờ trên nền gradient mượt. Chữ Plus Jakarta Sans cho mọi cấp (hỗ trợ đủ dấu tiếng Việt). Icon Iconoir: nét mảnh, nhấn đậm tab đang chọn.</p>
        <div className="theme-grid">
          <GlassCard><h2>Màu</h2><div className="swatch-grid">{themeTokens.colors.map((color) => <div className="swatch-item" key={color.label}><i style={{ background: color.value }} /><div><strong>{color.label}</strong><span>{color.value}</span></div></div>)}</div></GlassCard>
          <GlassCard><h2>Chữ</h2>{themeTokens.typography.map((item) => <div className="type-row" key={item.sample}><span>{item.sample}</span><small>{item.spec}</small></div>)}</GlassCard>
        </div>
        <section className="section-stack"><h2>Bề mặt kính</h2><div className="surface-grid">{themeTokens.surfaces.map((item, index) => <div className={`surface-sample surface-${index}`} key={item.title}><strong>{item.title}</strong><span>{item.description}</span></div>)}</div></section>
        <GlassCard><h2>Nút</h2><div className="theme-button-row"><button className="button button-primary">Chính · 48</button><button className="button button-secondary">Phụ · nền gần đặc</button></div><p className="muted small">Bo góc: {themeTokens.radii.join(' · ')}. Vùng chạm tối thiểu 44px.</p></GlassCard>
        <GlassCard><h2>Chip &amp; dòng buổi tập</h2><div className="chip-scroller"><StatusPill tone="primary">Đang áp dụng</StatusPill><StatusPill tone="warning">Chờ xác nhận</StatusPill><StatusPill tone="neutral">Đã thay thế</StatusPill><StatusPill>Dinh dưỡng</StatusPill><StatusPill tone="info">AI · đã xác nhận</StatusPill></div></GlassCard>
        <GlassCard><h2>Tab cấp trang &amp; bộ lọc</h2><div className="primary-tabs"><button className="selected">Lịch tập</button><button>Hướng dẫn</button></div><div className="segmented-control"><button className="selected">Thời điểm</button><button>Chủ đề</button></div><div className="chip-scroller"><button className="filter-chip selected">Ngày tập</button><button className="filter-chip">Ngày nghỉ</button></div></GlassCard>
      </div>
    </AppShell>
  );
}
