import type { Exercise, JourneyDay, JourneyWeek, Workout } from '../types';
import { translate } from './index';
import type { AppLanguage } from './config';

const codes = {
  home: 'home', gym: 'gym', outdoors: 'outdoors', shortened: 'shortened',
  nutrition: 'nutrition', recovery: 'recovery', water: 'water', sleep: 'sleep', light_activity: 'light_activity',
  active: 'active', superseded: 'superseded', automatic: 'automatic', approved: 'approved', created: 'created',
  important: 'important', recommended: 'recommended', optional: 'optional',
  declared: 'declared', inferred: 'inferred', ai_confirmed: 'ai_confirmed',
} as const;

const weekdays = {
  vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

export function createFormatters(language: AppLanguage) {
  const t = translate(language);
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  // Calendar dates have no time zone. Never shift them into the webview's local day.
  const shortDate = new Intl.DateTimeFormat(locale, {
    day: 'numeric', month: language === 'vi' ? 'numeric' : 'short', timeZone: 'UTC',
  });
  const dayName = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  const date = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const day = new Date(value);
    return Number.isNaN(day.valueOf()) ? value : shortDate.format(day);
  };
  const weekday = (value: number) => weekdays[language][value - 1] ?? '—';
  const day = (item: JourneyDay) => {
    const value = new Date(item.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || Number.isNaN(value.valueOf())) return item.date;
    const name = dayName.format(value);
    return name.charAt(0).toUpperCase() + name.slice(1) + ', ' + date(item.date);
  };
  const range = (first: JourneyWeek, last = first) =>
    [first.days[0]?.date, last.days[last.days.length - 1]?.date].filter(Boolean).map(date).join(' – ');
  const period = (value: string) => {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
      return t('from', { date: date(value.slice(0, 10)) + ' ' + value.slice(11) });
    }
    return /^\d{4}-\d\d-\d\d\/\d{4}-\d\d-\d\d$/.test(value) ? value.split('/').map(date).join(' – ') : value;
  };
  const label = (code: string) => Object.prototype.hasOwnProperty.call(codes, code)
    ? t(codes[code as keyof typeof codes]) : code;
  const minutes = (count: number) => t('minutes', { count });
  const dose = (item: Exercise) => {
    const amount = item.durationSeconds != null ? t('seconds', { count: item.durationSeconds })
      : item.repetitions == null ? item.dose ?? ''
      : item.perSide ? t('perSide', { count: item.repetitions }) : item.repetitions;
    return item.sets == null ? String(amount) : `${item.sets} × ${amount}`;
  };
  const meta = (item: Workout) => [item.time, minutes(item.duration), label(item.location)].join(' · ');
  const phase = (week: JourneyWeek) => t('phase', { number: week.phaseSequence }) + ' · ' + week.phase;
  return { date, day, weekday, range, period, label, minutes, dose, meta, phase };
}

const formatters = { vi: createFormatters('vi'), en: createFormatters('en') };
export const formatFor = (language: AppLanguage) => formatters[language];
