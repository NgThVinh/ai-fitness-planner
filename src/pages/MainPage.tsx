import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, HalfMoon, Leaf, MapPin, NavArrowRight, ProfileCircle, Spark, SparkSolid } from 'iconoir-react';
import type { HomeAction, HomeViewModel } from '../models/home';
import { AppShell, SectionHeading, StatusPill } from '../components/Layout';

const actionIcons: Record<HomeAction['icon'], typeof Clock> = { clock: Clock, rest: HalfMoon, location: MapPin };

export default function MainPage({ data }: { data: HomeViewModel }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const session = data.featured;
  return (
    <AppShell active="today">
      <div className="page-content home-page">
        <header className="hero-header home-header">
          <div><p className="home-date">{data.dateLabel}</p><h1>{data.title}</h1><p className="home-intro">{data.intro}</p></div>
          <Link to="/profile" className="icon-button" aria-label={t('home:profile')}><ProfileCircle width={25} height={25} /></Link>
        </header>

        <section className={`highlight-card home-session-card ${data.kind === 'rest' ? 'is-rest' : ''}`} aria-label={t('home:nearest')}>
          {data.kind !== 'workout' ? (
            <div className="home-rest-intro"><span className="home-rest-mark"><Leaf width={23} height={23} aria-hidden="true" /></span><div><h2>{data.kind === 'rest' ? data.restTitle : data.emptyTitle}</h2><p>{data.kind === 'rest' ? data.restDescription : data.emptyDescription}</p></div></div>
          ) : null}
          {session ? (
            <div className={data.kind === 'rest' ? 'home-next-workout' : undefined}>
              <div className="home-session-top"><span className="eyebrow">{session.isToday ? t('home:scheduled') : t('home:next')}</span>{session.status ? <StatusPill tone="warning">{session.status}</StatusPill> : null}</div>
              <p className="home-session-when">{session.isToday ? session.time : `${session.dateLabel} · ${session.time}`}</p>
              <h2 className="home-session-title" lang={session.contentLanguage}>{session.title}</h2>
              <div className="home-session-meta"><span><Clock width={14} height={14} aria-hidden="true" />{session.durationLabel}</span><span>{session.exerciseCountLabel}</span><span><MapPin width={14} height={14} aria-hidden="true" />{session.location}</span></div>
              <div className="home-session-actions"><Link to={session.href} className="button home-session-primary">{session.isToday ? t('view') : t('home:viewNext')}<ArrowRight width={16} height={16} aria-hidden="true" /></Link><Link to="/concierge" state={{ draft: session.reschedule.prompt }} className="home-reschedule">{session.reschedule.label}</Link></div>
            </div>
          ) : (
            <Link to={data.kind === 'rest' ? data.dayHref : '/concierge'} className="button home-session-primary">{data.kind === 'rest' ? t('home:viewJourney') : t('home:chat')}<ArrowRight width={16} height={16} aria-hidden="true" /></Link>
          )}
        </section>

        {data.actions.length ? (
          <section className="section-stack home-adjustments" aria-labelledby="home-adjustments-title">
            <div className="section-heading"><div><h2 id="home-adjustments-title">{t('home:changes')}</h2><p>{t('home:adjust')}</p></div></div>
            <div className="home-quick-actions">
              {data.actions.map((action) => {
                const Icon = actionIcons[action.icon];
                return <Link to="/concierge" state={{ draft: action.prompt }} className="home-quick-action" key={action.id}><Icon width={18} height={18} aria-hidden="true" /><span>{action.label}</span></Link>;
              })}
            </div>
          </section>
        ) : null}

        {data.guidance.length ? (
          <section className="section-stack" aria-labelledby="home-guidance-title">
            <div className="section-heading"><h2 id="home-guidance-title">{t('home:focus')}</h2><Link to={data.dayHref} className="text-button">{t('home:more')}<NavArrowRight width={14} height={14} aria-hidden="true" /></Link></div>
            <div className="home-guidance-grid">
              {data.guidance.map((guide) => (
                <Link to={guide.href} className="glass-card pad-md home-guidance-card" key={guide.item.id}>
                  <span className="home-guidance-context"><Spark width={16} height={16} aria-hidden="true" />{guide.contextLabel}</span>
                  <strong lang={guide.item.contentLanguage}>{guide.item.title}</strong>
                  <span className="home-guidance-footer"><span>{fmt.label(guide.item.category)}</span><ArrowRight width={15} height={15} aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {data.upcoming ? (
          <section className="section-stack">
            <SectionHeading title={t('home:upcoming')} />
            <Link to={data.upcoming.href} className="glass-card pad-md home-upcoming-card"><span className="home-upcoming-icon"><Calendar width={21} height={21} aria-hidden="true" /></span><span className="home-upcoming-copy"><span>{data.upcoming.label} · {data.upcoming.range}</span><strong lang={data.upcoming.contentLanguage}>{data.upcoming.title}</strong><span>{data.upcoming.summary}</span></span><NavArrowRight width={17} height={17} aria-hidden="true" /></Link>
          </section>
        ) : null}

        {data.journey ? (
          <Link to={data.journey.href} className="home-journey-link"><SparkSolid width={19} height={19} aria-hidden="true" /><span><strong>{data.journey.title}</strong><span>{data.journey.progressLabel}{data.journey.version ? ` · ${data.journey.version}` : ''}</span></span><NavArrowRight width={17} height={17} aria-hidden="true" /></Link>
        ) : null}
      </div>
    </AppShell>
  );
}
