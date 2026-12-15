import { useLocale } from '../i18n';
import { appCopy } from '../mockData';
import { usePresentation } from '../data/usePresentation';
import { AppShell, GlassCard, StatusPill } from '../components/Layout';

export default function ThemePage() {
  const { t } = useLocale();
  const { themeTokens } = usePresentation();
  return (
    <AppShell showTabs={false} className="theme-frame">
      <div className="page-content child-page theme-page-content">
        <p className="eyebrow">{appCopy.appName}</p><h1 className="large-child-title">{t('theme:title')}</h1>
        <p className="body-copy">{t('theme:intro')}</p>
        <div className="theme-grid">
          <GlassCard><h2>{t('theme:colors')}</h2><div className="swatch-grid">{themeTokens.colors.map((color) => <div className="swatch-item" key={color.label}><i style={{ background: color.value }} /><div><strong>{color.label}</strong><span>{color.value}</span></div></div>)}</div></GlassCard>
          <GlassCard><h2>{t('theme:type')}</h2>{themeTokens.typography.map((item) => <div className="type-row" key={item.sample}><span>{item.sample}</span><small>{item.spec}</small></div>)}</GlassCard>
        </div>
        <section className="section-stack"><h2>{t('theme:surfaces')}</h2><div className="surface-grid">{themeTokens.surfaces.map((item, index) => <div className={`surface-sample surface-${index}`} key={item.title}><strong>{item.title}</strong><span>{item.description}</span></div>)}</div></section>
        <GlassCard><h2>{t('theme:buttons')}</h2><div className="theme-button-row"><button className="button button-primary">{t('theme:primary')}</button><button className="button button-secondary">{t('theme:secondary')}</button></div><p className="muted small">{t('theme:radius')} {themeTokens.radii.join(' · ')}. {t('theme:touch')}</p></GlassCard>
        <GlassCard><h2>{t('theme:badges')}</h2><div className="chip-scroller"><StatusPill tone="primary">{t('active')}</StatusPill><StatusPill tone="warning">{t('pending')}</StatusPill><StatusPill tone="neutral">{t('superseded')}</StatusPill><StatusPill>{t('nutrition')}</StatusPill><StatusPill tone="info">{t('ai_confirmed')}</StatusPill></div></GlassCard>
        <GlassCard><h2>{t('theme:filters')}</h2><div className="primary-tabs"><button className="selected">{t('schedule')}</button><button>{t('guidance')}</button></div><div className="segmented-control"><button className="selected">{t('theme:time')}</button><button>{t('theme:topic')}</button></div><div className="chip-scroller"><button className="filter-chip selected">{t('training')}</button><button className="filter-chip">{t('rest')}</button></div></GlassCard>
      </div>
    </AppShell>
  );
}
