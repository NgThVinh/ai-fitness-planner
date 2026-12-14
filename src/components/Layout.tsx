import type { ReactNode } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { HomeSimple, Calendar, ChatBubble, ProfileCircle, ArrowLeft, EditPencil, ClockRotateRight } from 'iconoir-react';

export type MainTab = 'today' | 'journey' | 'concierge' | 'profile';

const navItems = [
  { to: '/today', label: 'Hôm nay', Icon: HomeSimple },
  { to: '/journey', label: 'Lộ trình', Icon: Calendar },
  { to: '/concierge', label: 'Concierge', Icon: ChatBubble },
  { to: '/profile', label: 'Hồ sơ', Icon: ProfileCircle },
];

export function BottomNav({ active }: { active: MainTab }) {
  return (
    <nav className="bottom-nav" aria-label="Điều hướng chính">
      {navItems.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={active === to.slice(1) ? 'nav-item active' : 'nav-item'}>
          <Icon width={21} height={21} strokeWidth={active === to.slice(1) ? 2 : 1.5} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell({
  children,
  active,
  showTabs = true,
  className = '',
}: {
  children: ReactNode;
  active?: MainTab;
  showTabs?: boolean;
  className?: string;
}) {
  return (
    <div className="app-stage">
      <div className={`app-frame ${className}`}>
        <main className="screen-scroll">{children}</main>
        {showTabs && active ? <BottomNav active={active} /> : null}
        {!showTabs ? <div className="safe-bottom" /> : null}
      </div>
    </div>
  );
}

export function BackButton({ fallbackTo, children, className = 'back-link', label }: {
  fallbackTo: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const navigate = useNavigate();
  const goBack = () => {
    // React Router's index counts in-app entries; history.length also includes other sites.
    const index = window.history.state?.idx;
    if (typeof index === 'number' && index > 0) {
      navigate(-1);
    } else {
      navigate(fallbackTo, { replace: true });
    }
  };

  return <button type="button" className={className} onClick={goBack} aria-label={label}>{children}</button>;
}

export function PageHeader({
  title,
  backTo = '/journey',
  backLabel = 'Quay lại',
  action,
  compact = false,
}: {
  title: string;
  backTo?: string;
  backLabel?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <header className={`page-header ${compact ? 'compact' : ''}`}>
      <BackButton className="icon-button back-button" fallbackTo={backTo} label={backLabel}>
        <ArrowLeft width={22} height={22} />
      </BackButton>
      <h1>{title}</h1>
      <div className="page-header-action">{action ?? <span className="header-spacer" />}</div>
    </header>
  );
}

export function JourneyEditActions() {
  return (
    <div className="header-actions">
      <Link className="icon-button" to="/versions" aria-label="Lịch sử phiên bản"><ClockRotateRight width={20} height={20} /></Link>
      <span className="active-version">v4</span>
    </div>
  );
}

export function EditAction() {
  return (
    <Link className="icon-button" to="/journey/edit" aria-label="Chỉnh sửa lộ trình">
      <EditPencil width={20} height={20} />
    </Link>
  );
}

export function GlassCard({ children, className = '', padding = 'md', as: Tag = 'section' }: {
  children: ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg' | 'none';
  as?: 'section' | 'article' | 'div';
}) {
  return <Tag className={`glass-card pad-${padding} ${className}`}>{children}</Tag>;
}

export function HighlightCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`highlight-card ${className}`}>{children}</section>;
}

export function SubtlePanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`subtle-panel ${className}`}>{children}</div>;
}

export function SectionHeading({ title, meta, action }: { title: string; meta?: string; action?: ReactNode }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {meta ? <p>{meta}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow">{children}</div>;
}

export function StatusPill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'primary' | 'warning' | 'info' | 'danger' }) {
  return <span className={`status-pill ${tone}`}>{children}</span>;
}

export function PrimaryButton({ children, onClick, type = 'button', disabled = false }: {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  return <button className="button button-primary" type={type} onClick={onClick} disabled={disabled}>{children}</button>;
}

export function SecondaryButton({ children, onClick, type = 'button' }: {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
}) {
  return <button className="button button-secondary" type={type} onClick={onClick}>{children}</button>;
}

export function TextButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <button className="text-button" type="button" onClick={onClick}>{children}</button>;
}

export function DataRow({ label, value, trailing }: { label: string; value: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="data-row">
      <div className="data-row-copy"><span>{label}</span><strong>{value}</strong></div>
      {trailing}
    </div>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return <BackButton fallbackTo={to}><ArrowLeft width={16} height={16} />{children}</BackButton>;
}
