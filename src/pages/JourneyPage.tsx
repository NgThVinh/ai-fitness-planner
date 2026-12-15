import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, Droplet, HalfMoon, Leaf, MapPin, NavArrowDown, NavArrowLeft, NavArrowRight, Spark } from 'iconoir-react';
import { usePresentation } from '../data/usePresentation';
import type { GuidanceItem, JourneyWeek } from '../types';
import { AppShell, EditAction, GlassCard, StatusPill } from '../components/Layout';
import PlanGate from '../components/PlanGate';
import { ExerciseRows } from '../components/WorkoutComponents';
import type { PlanData } from '../data/planStore';
import { getDayGuidance as getGuidanceForDay, getScheduleDays } from '../models/journey';

const guidanceIcons: Record<string, typeof Leaf> = { nutrition: Leaf, recovery: Spark, water: Droplet, sleep: HalfMoon, light_activity: Leaf };

function getDayGuidance(plan: PlanData, week: JourneyWeek, dayIndex: number) {
  return getGuidanceForDay(plan.weeks, plan.guides, week.week, dayIndex);
}

function GuidanceRow({ item, backTo, showScope = false }: { item: GuidanceItem; backTo: string; showScope?: boolean }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  const Icon = guidanceIcons[item.category] ?? Spark;
  return (
    <Link to={`/guidance?item=${item.id}`} state={{ backTo }} className="guidance-row journey-guidance-row">
      <span className="guidance-icon"><Icon width={17} height={17} aria-hidden="true" /></span>
      <span className="guidance-copy">
        <span>{showScope ? item.scope : `${item.timing} · ${fmt.label(item.category)}`}</span>
        <strong lang={item.contentLanguage}>{item.title}</strong>
      </span>
      <NavArrowRight width={16} height={16} className="muted-icon" aria-hidden="true" />
    </Link>
  );
}

export default function JourneyPage() {
  return <PlanGate>{(plan) => <JourneyView plan={plan} />}</PlanGate>;
}

function JourneyView({ plan }: { plan: PlanData }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { guidanceGroupsByTime } = usePresentation();
  const journeyWeeks = plan.weeks;
  const guidanceItems = plan.guides;
  const todayWorkout = journeyWeeks[1]?.days[0]?.workout;
  const todayWeek = journeyWeeks.find((week) => week.days.some((day) => day.date === todayWorkout?.date)) ?? journeyWeeks[0];
  const todayDayIndex = Math.max(0, todayWeek.days.findIndex((day) => day.date === todayWorkout?.date));
  const scheduleDays = getScheduleDays(journeyWeeks);
  const phaseGroups = [...new Set(journeyWeeks.map((week) => week.phaseSequence))].map((sequence) => {
    const weeks = journeyWeeks.filter((week) => week.phaseSequence === sequence);
    return { sequence, title: weeks[0].phase, weeks };
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const contentRef = useRef<HTMLDivElement>(null);
  const [openPhases, setOpenPhases] = useState([todayWeek.phaseSequence]);
  const view = searchParams.get('view') === 'overview' ? 'overview' : 'daily';
  const week = journeyWeeks.find((item) => item.week === Number(searchParams.get('week'))) ?? todayWeek;
  const requestedDay = Number(searchParams.get('day') ?? todayDayIndex);
  const selectedDay = Number.isInteger(requestedDay) && requestedDay >= 0 && requestedDay < week.days.length ? requestedDay : todayDayIndex;
  const day = week.days[selectedDay];
  const weekIndex = journeyWeeks.indexOf(week);
  const isToday = week.week === todayWeek.week && selectedDay === todayDayIndex;
  const dayGuidance = getDayGuidance(plan, week, selectedDay);
  const selectedIndex = scheduleDays.findIndex((entry) => entry.week.week === week.week && entry.dayIndex === selectedDay);
  const nextWorkout = scheduleDays.slice(selectedIndex + 1).find((entry) => entry.day.workout);
  const planWorkouts = scheduleDays.filter((entry) => entry.day.workout);
  const planRange = fmt.range(journeyWeeks[0], journeyWeeks[journeyWeeks.length - 1]);
  const backTo = `/journey${searchParams.size ? `?${searchParams.toString()}` : ''}`;

  const changeView = (nextView: 'daily' | 'overview') => {
    const params = new URLSearchParams(searchParams);
    if (nextView === 'overview') params.set('view', 'overview');
    else params.delete('view');
    setSearchParams(params, { replace: true });
  };

  const selectDay = (weekNumber: number, dayIndex: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('week', String(weekNumber));
    params.set('day', String(dayIndex));
    params.delete('view');
    setSearchParams(params, { replace: true });
    requestAnimationFrame(() => contentRef.current?.closest('.screen-scroll')?.scrollTo({ top: 0 }));
  };

  const togglePhase = (sequence: number) => {
    setOpenPhases((current) => current.includes(sequence) ? current.filter((item) => item !== sequence) : [...current, sequence]);
  };

  return (
    <AppShell active="journey">
      <div className="page-content journey-page" ref={contentRef}>
        <header className="hero-header journey-header">
          <div><h1>{t('journey')}</h1><p>{plan.goal}</p></div>
          <EditAction />
        </header>

        <div className="journey-view-tabs" role="tablist" aria-label={t('journey:view')} onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const nextView = event.key === 'Home' ? 'daily' : event.key === 'End' ? 'overview' : view === 'daily' ? 'overview' : 'daily';
          changeView(nextView);
          document.getElementById(`journey-${nextView}-tab`)?.focus();
        }}>
          <button type="button" id="journey-daily-tab" role="tab" aria-selected={view === 'daily'} aria-controls="journey-daily-panel" tabIndex={view === 'daily' ? 0 : -1} onClick={() => changeView('daily')}>{t('journey:daily')}</button>
          <button type="button" id="journey-overview-tab" role="tab" aria-selected={view === 'overview'} aria-controls="journey-overview-panel" tabIndex={view === 'overview' ? 0 : -1} onClick={() => changeView('overview')}>{t('journey:overview')}</button>
        </div>

        <section className="journey-panel" id="journey-daily-panel" role="tabpanel" aria-labelledby="journey-daily-tab" hidden={view !== 'daily'}>
          <div className="section-stack">
            <div className="week-switcher">
              <button type="button" className="icon-button" aria-label={t('journey:previous')} onClick={() => selectDay(journeyWeeks[weekIndex - 1].week, selectedDay)} disabled={weekIndex === 0}><NavArrowLeft width={20} height={20} /></button>
              <div><strong>{t('week', { week: week.week })} · {fmt.range(week)}</strong><span>{fmt.phase(week)}</span></div>
              <button type="button" className="icon-button" aria-label={t('journey:next')} onClick={() => selectDay(journeyWeeks[weekIndex + 1].week, selectedDay)} disabled={weekIndex === journeyWeeks.length - 1}><NavArrowRight width={20} height={20} /></button>
            </div>
            <div className="week-days" aria-label={t('journey:select')}>
              {week.days.map((item, index) => (
                <button type="button" key={item.date} className={`week-day ${selectedDay === index ? 'selected' : ''} ${week.week === todayWeek.week && index === todayDayIndex ? 'today' : ''}`} onClick={() => selectDay(week.week, index)} aria-label={`${fmt.day(item)} · ${item.workout ? item.workout.title : t('rest')}`} aria-pressed={selectedDay === index} aria-current={week.week === todayWeek.week && index === todayDayIndex ? 'date' : undefined}>
                  <span>{fmt.weekday(item.weekday)}</span><strong>{item.dayNumber}</strong><i className={item.workout ? 'has-session' : ''} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="journey-day-heading">
            <h2>{fmt.day(day)}</h2>
            {isToday ? <StatusPill tone="primary">{t('today')}</StatusPill> : <button type="button" className="text-button" onClick={() => selectDay(todayWeek.week, todayDayIndex)}>{t('journey:today')}</button>}
          </div>

          <GlassCard className={`day-detail-card journey-workout-card ${day.workout ? '' : 'journey-rest-card'}`}>
            {day.workout ? (
              <>
                <div className="day-title-row">
                  <div><p className="eyebrow">{t('workout')}</p><h2 lang={day.workout.contentLanguage}>{day.workout.title}</h2></div>
                  {day.workout.id === todayWorkout?.id && day.workout.status ? <StatusPill tone="warning">{fmt.label(day.workout.status)}</StatusPill> : null}
                </div>
                <div className="workout-meta-row">
                  <span><Clock width={14} height={14} />{day.workout.time} · {fmt.minutes(day.workout.duration)}</span>
                  <span><MapPin width={14} height={14} />{fmt.label(day.workout.location)}</span>
                </div>
                <ExerciseRows exercises={day.workout.exercises} compact />
                <Link className="inline-link" to={`/session?workout=${encodeURIComponent(day.workout.id)}`}>{t('journey:details')} <NavArrowRight width={16} height={16} /></Link>
              </>
            ) : (
              <>
                <div className="journey-rest-heading"><span className="journey-rest-icon"><Leaf width={22} height={22} aria-hidden="true" /></span><div><h2>{t('rest')}</h2><p>{t('journey:recover')}</p></div></div>
                <p className="journey-next-session">{nextWorkout ? t('journey:nextWorkout', { date: fmt.day(nextWorkout.day), title: nextWorkout.day.workout!.title }) : t('journey:end')}</p>
              </>
            )}
          </GlassCard>

          <section className="section-stack compact-stack" aria-labelledby="journey-daily-guidance-title">
            <div className="section-heading"><h2 id="journey-daily-guidance-title">{t('journey:dailyGuides')}</h2><span className="journey-count">{dayGuidance.length}</span></div>
            <GlassCard padding="none" className="journey-guidance-list">
              {dayGuidance.map((item) => <GuidanceRow key={item.id} item={item} backTo={backTo} />)}
            </GlassCard>
          </section>
        </section>
        <section className="journey-panel" id="journey-overview-panel" role="tabpanel" aria-labelledby="journey-overview-tab" hidden={view !== 'overview'}>
          <GlassCard className="journey-plan-summary">
            <span className="journey-summary-icon"><Calendar width={22} height={22} aria-hidden="true" /></span>
            <div><strong>{t('weeks', { count: journeyWeeks.length })} · {t('perWeek', { count: todayWeek.days.filter(entry => entry.workout).length })}</strong><span>{planRange} · {t('planned', { count: planWorkouts.length })}</span></div>
          </GlassCard>

          <section className="section-stack" aria-labelledby="journey-phases-title">
            <div className="section-heading"><h2 id="journey-phases-title">{t('phases')}</h2><span className="muted small">{t('progress', { week: todayWeek.week, total: journeyWeeks.length })}</span></div>
            <div className="journey-phase-list">
              {phaseGroups.map((phase) => {
                const expanded = openPhases.includes(phase.sequence);
                const current = phase.sequence === todayWeek.phaseSequence;
                const status = phase.sequence < todayWeek.phaseSequence ? t('past') : current ? t('current') : t('upcoming');
                const workouts = phase.weeks.flatMap((item) => item.days.flatMap((entry) => entry.workout ? [entry.workout] : []));
                const durations = workouts.map((item) => item.duration);
                const duration = durations.length ? t('perSession', {
                  duration: [...new Set([Math.min(...durations), Math.max(...durations)])].join('–'),
                }) : t('journey:restGuides');
                const firstWeek = phase.weeks[0];
                const lastWeek = phase.weeks[phase.weeks.length - 1];
                const range = fmt.range(firstWeek, lastWeek);
                const phaseGuidance = guidanceItems.filter((item) => item.phaseSequences?.includes(phase.sequence));
                const focusGuidance = phaseGuidance.find((item) => item.dayOffset === -1) ?? phaseGuidance[0];
                return (
                  <GlassCard padding="none" className={`journey-phase-card ${current ? 'is-current' : ''}`} key={phase.sequence}>
                    <h3 className="journey-phase-heading">
                      <button type="button" className="journey-phase-toggle" aria-expanded={expanded} aria-controls={`journey-phase-${phase.sequence}`} onClick={() => togglePhase(phase.sequence)}>
                        <span className="journey-phase-number">{phase.sequence}</span>
                        <span className="journey-phase-copy"><span className="journey-phase-status">{t('phase', { number: phase.sequence })} · {status}</span><strong>{phase.title}</strong><span>{range} · {t('planned', { count: workouts.length })}</span></span>
                        <NavArrowDown width={18} height={18} className={expanded ? 'is-expanded' : ''} aria-hidden="true" />
                      </button>
                    </h3>
                    <div className="journey-phase-note"><span><Clock width={13} height={13} aria-hidden="true" />{duration}</span>{focusGuidance ? <span className="journey-phase-guidance">{focusGuidance.title}</span> : null}</div>
                    <div id={`journey-phase-${phase.sequence}`} className="journey-phase-body" hidden={!expanded}>
                      {phase.weeks.map((phaseWeek) => (
                        <div className="journey-phase-week" key={phaseWeek.week}>
                          <div className="journey-week-label">{t('week', { week: phaseWeek.week })}</div>
                          {phaseWeek.days.map((phaseDay, index) => {
                            const guides = getDayGuidance(plan, phaseWeek, index);
                            const preview = guides.find((item) => item.applicability !== 'daily') ?? guides[0];
                            const today = phaseWeek.week === todayWeek.week && index === todayDayIndex;
                            return (
                              <button type="button" className={`journey-agenda-row ${today ? 'is-today' : ''}`} key={phaseDay.date} onClick={() => selectDay(phaseWeek.week, index)} aria-label={`${fmt.day(phaseDay)}: ${phaseDay.workout?.title ?? t('rest')}, ${t('guides', { count: guides.length })}`}>
                                <span className="journey-agenda-date"><span>{fmt.weekday(phaseDay.weekday)}</span><strong>{phaseDay.dayNumber}</strong></span>
                                <span className="journey-agenda-copy"><strong>{phaseDay.workout?.title ?? t('rest')}</strong><span>{phaseDay.workout ? `${phaseDay.workout.time} · ${fmt.minutes(phaseDay.workout.duration)} · ` : ''}{t('guides', { count: guides.length })}</span>{preview ? <span className="journey-agenda-guidance" lang={preview.contentLanguage}>{preview.title}</span> : null}</span>
                                <NavArrowRight width={16} height={16} aria-hidden="true" />
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </section>

          <section className="section-stack" aria-labelledby="journey-all-guidance-title">
            <div className="section-heading"><h2 id="journey-all-guidance-title">{t('journey:allGuides')}</h2><span className="journey-count">{guidanceItems.length}</span></div>
            <GlassCard padding="none" className="journey-guidance-catalog">
              {guidanceGroupsByTime.map((group) => (
                <details className="journey-guidance-group" key={group.name}>
                  <summary><span>{group.name}</span><span className="journey-count">{group.itemIds.length}</span><NavArrowDown width={16} height={16} aria-hidden="true" /></summary>
                  <div>{group.itemIds.map((id) => {
                    const item = guidanceItems.find((guide) => guide.id === id);
                    return item ? <GuidanceRow key={item.id} item={item} backTo={backTo} showScope /> : null;
                  })}{group.note ? <p className="journey-group-note">{group.note}</p> : null}</div>
                </details>
              ))}
            </GlassCard>
          </section>
        </section>
      </div>
    </AppShell>
  );
}
