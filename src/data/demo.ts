import type { PlanData } from './planStore';
import { resources } from '../i18n/config';
import type { AppLanguage } from '../i18n/config';
import type { ContextItem, GeneratedContent } from '../types';
import seed from '../../shared/seed.json';

const originals = resources.vi.demo;
type Key = keyof typeof originals;
const phases = ['phaseOne', 'phaseTwo', 'phaseThree', 'phaseFour'] as const;
const summaryKeys: Record<string, Key> = {
  'week1-upper': 'upper', 'upper-body-2026-12-14': 'upper', 'week3-upper': 'upper', 'week4-upper': 'upper',
  'week1-lower': 'lower', 'lower-body-2026-12-16': 'lower', 'week3-lower': 'lower', 'week4-lower': 'lower',
};
const exercises: Record<string, Key> = { squat: 'squat', 'incline-push-up': 'incline-push-up', plank: 'plank' };
const workouts = new Map(seed.weeks.flatMap(week =>
  week.days.flatMap(day => day.workout ? [[day.workout.id, day.workout] as const] : [])));

const contextValues = {
  experience: 'beginner', equipment: 'gear', availability: 'evenings', avoid: 'jumping',
  dinner_time: 'dinnerTime', sleep_time: 'sleepHours',
} as const;

// Only translate the built-in examples. User-entered values are verbatim.
export function displayContext(item: ContextItem, language: AppLanguage): ContextItem {
  const original = [...seed.context.training, ...seed.context.habits].find(entry => entry.id === item.id);
  if (!original || !Object.prototype.hasOwnProperty.call(contextValues, item.id)) return item;
  const key = item.id as keyof typeof contextValues;
  const messages = resources[language];
  const value = messages.profile[contextValues[key]];
  const updatedAt = key === 'dinner_time' ? messages.profile.confirmedToday : messages.profile.updated;
  return {
    ...item,
    label: item.label === original.label ? messages.profile[key] : item.label,
    value: item.value === original.value ? value : item.value,
    updatedAt: 'updatedAt' in original && item.updatedAt === original.updatedAt ? updatedAt : item.updatedAt,
  };
}

// Translate only the demo projection. Never write the translated data back into the plan.
export function displayPlan(plan: PlanData): PlanData {
  const language = plan.context.preferredLanguage;
  if (language === 'vi') return plan;
  const demo = (item: GeneratedContent) => item.demo && item.contentLanguage === 'vi';
  const text = <T extends string | undefined>(key: string, value: T): T | string =>
    value && originals[key as Key] === value ? resources[language].demo[key as Key] : value;
  return {
    ...plan,
    goal: plan.weeks.some(demo) ? text('goal', plan.goal) : plan.goal,
    weeks: plan.weeks.map(week => {
      const phase = demo(week) ? text(phases[week.phaseSequence - 1], week.phase) : week.phase;
      return {
        ...week, phase, contentLanguage: phase === week.phase ? week.contentLanguage : language,
        days: week.days.map(day => {
          const w = day.workout;
          if (!w || !demo(w)) return day;
          const original = workouts.get(w.id);
          if (!original || w.title !== original.title || w.summary !== original.summary) return day;
          const summary = text(summaryKeys[w.id], w.summary);
          return { ...day, workout: {
            ...w, title: text('full', w.title), summary, contentLanguage: language,
            exercises: w.exercises.map(e => ({ ...e, note: text(exercises[e.id], e.note) })),
          } };
        }),
      };
    }),
    guides: plan.guides.map(g => {
      if (!demo(g) || text(g.id + '_title', g.title) === g.title) return g;
      const original = seed.guides.find(guide => guide.id === g.id);
      if (!original || original.description !== g.description) return g;
      return {
        ...g, title: text(g.id + '_title', g.title), description: text(g.id + '_description', g.description),
        scope: text(g.id + '_scope', g.scope), timing: text(g.id + '_timing', g.timing),
        phase: text(g.id + '_phase', g.phase), contentLanguage: language,
        source: g.source && { ...g.source, name: text('source', g.source.name) },
      };
    }),
    versions: plan.versions.map(v => demo(v) && text(v.id, v.title) !== v.title
      ? { ...v, title: text(v.id, v.title), contentLanguage: language } : v),
  };
}
