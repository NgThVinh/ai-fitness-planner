import type { GuidanceItem, JourneyWeek } from '../mockData';

export function getScheduleDays(weeks: JourneyWeek[]) {
  return weeks.flatMap((week) => week.days.map((day, dayIndex) => ({ week, day, dayIndex })));
}

export function getDayGuidance(weeks: JourneyWeek[], guides: GuidanceItem[], weekNumber: number, dayIndex: number) {
  const days = getScheduleDays(weeks);
  const index = days.findIndex((entry) => entry.week.week === weekNumber && entry.dayIndex === dayIndex);
  if (index < 0) return [];

  return guides.filter((item) => {
    if (item.applicability === 'conditional') return false;
    const target = days[index - (item.dayOffset ?? 0)];
    if (!target || (item.phaseSequences && !item.phaseSequences.includes(target.week.phaseSequence))) return false;
    if (item.applicability === 'daily') return true;
    if (item.applicability === 'rest_day') return !target.day.workout;
    return Boolean(target.day.workout);
  }).sort((first, second) => Number(first.applicability === 'daily') - Number(second.applicability === 'daily'));
}
