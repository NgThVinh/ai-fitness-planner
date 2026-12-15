import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { getSessionDetails, homePresentation } from '../src/mockData';
import { seedPlan } from '../src/data/planStore';
import type { PlanData } from '../src/data/planStore';
import { createHomeViewModel } from '../src/models/home';
import type { HomeSource } from '../src/models/home';
import MainPage from '../src/pages/MainPage';

/**
 * Home reads plan data from storage and presentation policy from `homePresentation`. The
 * tests build the same pair from the shared seed, so they exercise the real shape without
 * a fixture that duplicates the plan.
 */
const plan = seedPlan();

const source = (overrides: Partial<HomeSource> = {}): HomeSource => ({
  ...homePresentation,
  weeks: plan.weeks,
  guides: plan.guides,
  goal: plan.goal,
  version: plan.activeVersion,
  ...overrides,
});

const at = (date: string, localTime: string) =>
  createHomeViewModel(source({ context: { date, localTime } }));
const guideIds = (date: string, time: string) => at(date, time).guidance.map((guide) => guide.item.id);

describe('Home data selection', () => {
  it.each([
    ['15:59', ['water']],
    ['16:00', ['snack', 'water']],
    ['17:59', ['snack', 'water']],
    ['18:00', ['water', 'sleep']],
    ['18:14', ['water', 'sleep']],
    ['18:15', ['stretch', 'water']],
    ['20:14', ['stretch', 'water']],
    ['20:15', ['water', 'sleep']],
  ])('selects timely guidance at %s', (time: string, expected: string[]) => {
    expect(guideIds('2026-12-14', time)).toEqual(expected);
  });

  it('keeps a past scheduled session without claiming it was completed', () => {
    const home = at('2026-12-14', '23:00');
    expect(home.kind).toBe('workout');
    expect(home.featured?.status).toBe('Đã rút ngắn');
    expect(home.guidance.map((guide) => guide.item.id)).toEqual(['water', 'sleep']);
    const recovery = at('2026-12-14', '18:30').guidance.find((guide) => guide.item.id === 'stretch');
    expect(recovery?.contextLabel).toBe(homePresentation.copy.postSessionContext);
  });

  it('shows a rest day and the next actual session with its own date and count', () => {
    const home = at('2026-12-15', '12:00');
    expect(home.kind).toBe('rest');
    expect(home.featured?.title).toBe('Lower Body & Core');
    expect(home.featured?.dateLabel).toContain('16/12');
    expect(home.featured?.exerciseCountLabel).toBe('4 bài tập');
    expect(home.featured?.isToday).toBe(false);
    expect(home.featured?.status).toBeUndefined();
    expect(home.guidance.map((guide) => guide.item.id)).toEqual(['walk', 'water']);
  });

  it('finds the next session from the schedule after a slot is removed', () => {
    const weeks = structuredClone(plan.weeks);
    weeks.find((week) => week.week === 2)!.days[2].workout = undefined;
    const home = createHomeViewModel(source({ weeks, context: { date: '2026-12-15', localTime: '12:00' } }));
    expect(home.featured?.title).toBe('Toàn thân nhẹ');
    expect(home.featured?.dateLabel).toContain('18/12');
  });

  it('honors phase scope and evening-before guidance across the phase boundary', () => {
    expect(guideIds('2026-12-07', '19:00')).not.toContain('stretch');
    expect(guideIds('2026-12-20', '21:00')).toContain('longday');
    expect(guideIds('2026-12-20', '12:00')).not.toContain('longday');
    expect(guideIds('2026-12-27', '21:00')).not.toContain('longday');
    expect(guideIds('2026-12-14', '19:00')).not.toContain('tired');
  });

  it('derives the next phase from the selected week and stops at the last phase', () => {
    expect(at('2026-12-07', '12:00').upcoming?.title).toBe('Ổn định nhịp tập');
    expect(at('2026-12-14', '12:00').upcoming?.summary).toBe('3 buổi dự kiến · 30–35 phút/buổi');
    expect(at('2027-01-01', '12:00').journey?.progressLabel).toBe('Tuần 4/4 theo lịch');
    expect(at('2027-01-01', '12:00').upcoming).toBeUndefined();
  });

  it('does not invent a next workout at the end of the plan', () => {
    const home = at('2027-01-03', '12:00');
    expect(home.kind).toBe('rest');
    expect(home.featured).toBeUndefined();
    expect(home.upcoming).toBeUndefined();
  });

  it('handles an empty plan and a date outside the plan', () => {
    const empty = createHomeViewModel(source({ weeks: [] }));
    expect(empty.kind).toBe('empty');
    expect(empty.featured).toBeUndefined();
    expect(empty.guidance).toEqual([]);
    expect(empty.journey).toBeUndefined();
    expect(at('2027-01-05', '12:00').kind).toBe('empty');
  });

  it('builds draft prompts with the selected session without mutating source data', () => {
    const presentationBefore = structuredClone(homePresentation);
    const seedBefore = structuredClone(seedPlan());
    const home = at('2026-12-15', '12:00');
    expect(home.actions[0].prompt).toContain('Lower Body & Core');
    expect(home.actions[0].prompt).toContain('16/12');
    expect(home.actions[0].prompt).toContain('25 phút');
    expect(home.featured?.reschedule.prompt).toContain('Lower Body & Core');
    // The selector must not write back into the presentation policy or the seed fixtures.
    expect(homePresentation).toEqual(presentationBefore);
    expect(seedPlan()).toEqual(seedBefore);
  });
});

describe('Home rendering from changed data', () => {
  it('renders replacement content, counts, actions and progress without page changes', () => {
    const week = structuredClone(plan.weeks.find((item) => item.week === 2)!);
    week.days[0].workout = {
      ...week.days[0].workout!, title: 'Sức bền ngoài trời', duration: 42, location: 'Công viên',
      exercises: Array.from({ length: 5 }, (_, index) => ({ id: `example-${index}`, name: `Bài ${index}`, dose: '1 hiệp' })),
    };
    const data = createHomeViewModel(source({
      weeks: [week], goal: 'Vận động đều đặn', version: 'v9',
      actions: [{ id: 'outdoors', label: 'Tập ngoài trời', icon: 'location', prompt: 'Tôi muốn tập ngoài trời.' }],
    }));
    const html = renderToStaticMarkup(<MemoryRouter><MainPage data={data} /></MemoryRouter>);
    for (const content of ['Sức bền ngoài trời', '42 phút', '5 bài tập', 'Công viên', 'Vận động đều đặn', 'Tuần 1/1 theo lịch', 'v9', 'Tập ngoài trời']) {
      expect(html).toContain(content);
    }
    for (const staleContent of ['Upper Body', '15 phút', 'Tuần 2/4', 'Ít thời gian', 'exercise-row']) {
      expect(html).not.toContain(staleContent);
    }
    expect(html.match(/Vận động đều đặn/g)).toHaveLength(1);
  });

  it('renders an empty Home with no fabricated session, guidance or next phase', () => {
    const data = createHomeViewModel(source({ weeks: [], actions: [] }));
    const html = renderToStaticMarkup(<MemoryRouter><MainPage data={data} /></MemoryRouter>);
    expect(html).toContain(homePresentation.copy.emptyTitle);
    expect(html).not.toContain('home-session-title');
    expect(html).not.toContain('home-guidance-card');
    expect(html).not.toContain('home-upcoming-card');
    expect(html).not.toContain('home-quick-action');
  });
});

describe('Selected workout details', () => {
  it('matches the session ID, metadata and exercises linked from Home', () => {
    const home = at('2026-12-15', '12:00');
    const stored: PlanData = {
      weeks: plan.weeks,
      guides: plan.guides,
      goal: plan.goal,
      activeVersion: plan.activeVersion,
      versions: [],
      context: { preferredLanguage: 'vi', training: [], habits: [] },
    };
    const detail = getSessionDetails(stored, home.featured?.id);
    expect(detail.title).toBe('Lower Body & Core');
    expect(detail.dateLabel).toContain('16/12');
    expect(detail.mainExercises).toHaveLength(4);
    expect(detail.meta.find((item) => item.label === 'Thời lượng')?.value).toBe('25 phút');
    expect(detail.mainDurationMinutes).toBe(21);
    expect(detail.status).toBeUndefined();
  });
});
