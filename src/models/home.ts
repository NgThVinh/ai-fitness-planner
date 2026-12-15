import { translate } from '../i18n';
import { formatFor } from '../i18n/formatters';
import type { AppLanguage } from '../i18n/config';
import type { GuidanceItem, JourneyWeek } from '../types';
import { getDayGuidance, getScheduleDays } from './journey';

export interface HomeAction {
  id: string;
  label: string;
  prompt: string;
  icon: 'clock' | 'rest' | 'location';
}

/**
 * Presentation policy for Home: the preview clock, quick actions, guidance time windows and
 * UI copy. It carries no plan data, so it never duplicates what SQLite stores.
 */
export interface HomePresentation {
  language: AppLanguage;
  context: { date: string; localTime: string };
  actions: HomeAction[];
  reschedule: HomeAction;
  guidancePreferences: {
    limit: number;
    beforeSessionMinutes: number;
    afterSessionMinutes: number;
    windows: Record<string, { from?: string; until?: string }>;
  };
  copy: {
    title: string;
    intro: Record<'workout' | 'rest' | 'empty', string>;
    restTitle: string;
    emptyTitle: string;
    restDescription: string;
    emptyDescription: string;
    postSessionContext: string;
  };
}

/** Everything `createHomeViewModel` needs: presentation policy plus the stored plan. */
export interface HomeSource extends HomePresentation {
  weeks: JourneyWeek[];
  guides: GuidanceItem[];
  goal: string;
  version: string;
}

const minutesOf = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export function createHomeViewModel(source: HomeSource) {
  const t = translate(source.language);
  const fmt = formatFor(source.language);
  const days = getScheduleDays(source.weeks);
  const index = days.findIndex((entry) => entry.day.date === source.context.date);
  const today = days[index];
  const next = index < 0 ? undefined : days.slice(index + 1).find((entry) => entry.day.workout);
  const featured = today?.day.workout ? today : next;
  const workout = featured?.day.workout;
  const kind = today?.day.workout ? 'workout' : today ? 'rest' : 'empty';
  const now = minutesOf(source.context.localTime);
  const start = today?.day.workout ? minutesOf(today.day.workout.time) : undefined;
  const end = start === undefined ? undefined : start + today!.day.workout!.duration;
  const preferences = source.guidancePreferences;
  const applicable = today ? getDayGuidance(source.weeks, source.guides, today.week.week, today.dayIndex) : [];
  const focusGuides = applicable.filter((item) => {
    const window = preferences.windows[item.id];
    if (window?.from && now < minutesOf(window.from)) return false;
    if (window?.until && now >= minutesOf(window.until)) return false;
    if (item.dayOffset === -1) return true;
    if (item.applicability === 'before_session') return start !== undefined && now >= start - preferences.beforeSessionMinutes && now < start;
    if (item.applicability === 'after_session') return end !== undefined && now >= end && now < end + preferences.afterSessionMinutes;
    return true;
  }).slice(0, preferences.limit).map((item) => ({
    item,
    contextLabel: item.applicability === 'after_session' ? source.copy.postSessionContext : item.timing,
    href: `/guidance?item=${encodeURIComponent(item.id)}`,
  }));

  const contextPrompt = (prompt: string) => workout && featured
    ? prompt + '\n' + t('home:context', {
      title: workout.title, date: fmt.date(featured.day.date), time: workout.time, duration: fmt.minutes(workout.duration),
    })
    : prompt;
  const nextPhaseWeek = today ? source.weeks.find((week) => week.phaseSequence > today.week.phaseSequence) : undefined;
  const phaseWeeks = nextPhaseWeek ? source.weeks.filter((week) => week.phaseSequence === nextPhaseWeek.phaseSequence) : [];
  const phaseWorkouts = phaseWeeks.flatMap((week) => week.days.flatMap((day) => day.workout ? [day.workout] : []));
  const durations = phaseWorkouts.map((session) => session.duration);
  const minimum = durations.length ? Math.min(...durations) : undefined;
  const maximum = durations.length ? Math.max(...durations) : undefined;
  const lastPhaseWeek = phaseWeeks[phaseWeeks.length - 1];
  const upcoming = nextPhaseWeek ? {
    title: nextPhaseWeek.phase,
    contentLanguage: nextPhaseWeek.contentLanguage,
    label: t('phase', { number: nextPhaseWeek.phaseSequence }),
    range: fmt.range(nextPhaseWeek, lastPhaseWeek),
    summary: [t('planned', { count: phaseWorkouts.length }), minimum === undefined ? '' :
      t('perSession', { duration: minimum === maximum ? minimum : `${minimum}–${maximum}` })].filter(Boolean).join(' · '),
    href: `/journey?week=${nextPhaseWeek.week}&day=0`,
  } : undefined;
  const journeyHref = `/journey?view=overview${today ? `&week=${today.week.week}&day=${today.dayIndex}` : ''}`;

  return {
    title: source.copy.title,
    dateLabel: today ? fmt.day(today.day) : fmt.date(source.context.date),
    intro: source.copy.intro[kind],
    kind,
    restTitle: source.copy.restTitle,
    restDescription: source.copy.restDescription,
    emptyTitle: source.copy.emptyTitle,
    emptyDescription: source.copy.emptyDescription,
    featured: workout && featured ? {
      id: workout.id,
      title: workout.title,
      time: workout.time,
      durationLabel: fmt.minutes(workout.duration),
      exerciseCountLabel: t('exerciseCount', { count: workout.exercises.length }),
      contentLanguage: workout.contentLanguage,
      location: fmt.label(workout.location),
      dateLabel: fmt.day(featured.day),
      isToday: featured === today,
      status: workout.id === today?.day.workout?.id && workout.status ? fmt.label(workout.status) : undefined,
      href: `/session?workout=${encodeURIComponent(workout.id)}`,
      reschedule: { ...source.reschedule, prompt: contextPrompt(source.reschedule.prompt) },
    } : undefined,
    actions: source.actions.map((action) => ({ ...action, prompt: contextPrompt(action.prompt) })),
    guidance: focusGuides,
    dayHref: today ? `/journey?week=${today.week.week}&day=${today.dayIndex}` : journeyHref,
    upcoming,
    journey: source.weeks.length ? {
      title: source.goal,
      progressLabel: today ? t('progress', { week: source.weeks.indexOf(today.week) + 1, total: source.weeks.length })
        : t('home:total', { count: source.weeks.length }),
      version: source.version,
      href: journeyHref,
    } : undefined,
  };
}

export type HomeViewModel = ReturnType<typeof createHomeViewModel>;
