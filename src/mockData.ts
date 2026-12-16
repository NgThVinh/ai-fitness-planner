/**
 * Presentation fixtures for screens that have no backend yet: chat, drafts, proposals,
 * theme tokens and the Home preview clock. Plan data (weeks, guidance, versions, context)
 * lives in `shared/seed.json` and is served by SQLite at runtime.
 */
import { translate } from './i18n';
import { formatFor } from './i18n/formatters';
import type { AppLanguage } from './i18n/config';
import type { Language } from './bindings';
import type { HomePresentation } from './models/home';
import { getScheduleDays } from './models/journey';
import seed from '../shared/seed.json';
import type {
  ChatMessage, ContextItem, GuidanceItem, JourneyVersion, JourneyWeek,
} from './types';
import type { PlanData } from './data/planStore';

export type {
  ChatMessage, ContextItem, ContextOrigin, Exercise, GuidanceItem, JourneyDay, JourneyVersion,
  JourneyWeek, Priority, Workout,
} from './types';
export type { HomePresentation, HomeSource } from './models/home';

// The plan fixtures live in `shared/seed.json`, which the Rust seeder also reads, so the
// artboard data and the seeded database can never drift apart.
export const journeyWeeks: JourneyWeek[] = seed.weeks as JourneyWeek[];
export const guidanceItems: GuidanceItem[] = seed.guides as GuidanceItem[];
export const versions: JourneyVersion[] = seed.versions as JourneyVersion[];

export const appCopy = { appName: 'KINETIQ', goal: seed.goal, dinnerTime: '20:30' };
export const todayWorkout = journeyWeeks[1].days[0].workout!;
export const profileTraining = seed.context.training as ContextItem[];
export const profileHabits = seed.context.habits as ContextItem[];

export const exerciseDetail = {
  workout: 'Upper Body',
  name: 'Incline Push-up',
  dose: '2 × 10 · trong buổi Upper Body',
  intro: 'Concierge tóm tắt từ tìm kiếm web',
  description: 'Hít đất với tay đặt trên bề mặt cao như bàn hoặc ghế chắc chắn, giúp giảm tải so với hít đất thường. Giữ thân thẳng từ đầu đến gót khi hạ xuống và đẩy lên. Dừng lại nếu thấy đau vai hoặc cổ tay.',
  videoLabel: 'Xem video hướng dẫn tại đây.',
  sources: ['[Tên nguồn 1]', '[Tên nguồn 2]'],
  retrievedAt: '14/12 09:12',
  status: 'Từ tìm kiếm web, chưa được review nội bộ.',
};

export function presentation(language: AppLanguage, preferredLanguage: Language) {
  const t = translate(language);
  const ai = translate(preferredLanguage);
  const guidanceGroupsByTime = [
    { name: t('journey:dailyGroup'), itemIds: ['water', 'sleep'], note: t('journey:everyNote') },
    { name: t('training'), itemIds: ['snack', 'stretch'], note: t('journey:workoutNote') },
    { name: t('rest'), itemIds: ['walk'], note: t('journey:restNote') },
    { name: t('journey:byPhase'), itemIds: ['longday'], note: t('journey:phaseNote') },
    { name: t('journey:conditional'), itemIds: ['tired'], note: t('journey:conditionalNote') },
  ];

  const profileTemporaryContext = {
    title: t('profile:trip'),
    description: t('profile:tripScope'),
  };

  const profileInsight = {
    title: ai('demo:habit'),
    basedOn: ai('demo:evidence'),
    period: formatFor(language).period('2026-12-07/2026-12-14'),
    confidence: ai('demo:confidence'),
  };

  const privacyPreferences = [
    t('profile:schedule'),
    t('profile:nutrition'),
  ];

  const chatMessages: ChatMessage[] = [
    { id: 'm1', sender: 'user', text: ai('demo:requestShort'), time: '09:10' },
    { id: 'm2', sender: 'assistant', contentLanguage: preferredLanguage, text: ai('demo:short'), time: '09:10' },
    {
      id: 'm3', sender: 'assistant', contentLanguage: language, text: t('demo:applied'), time: '09:10', variant: 'system',
      blocks: [{
        kind: 'plan_revision',
        proposalId: 'demo-revision-1',
        title: t('concierge:applied'),
        changes: [{ title: t('concierge:warmup'), before: t('concierge:warmupBefore'), after: t('concierge:warmupAfter') }],
        reason: t('concierge:created'),
        status: 'approved',
      }],
    },
    { id: 'm4', sender: 'user', text: ai('demo:dinner'), time: '09:11' },
    {
      id: 'm5', sender: 'assistant', contentLanguage: preferredLanguage, text: ai('demo:remember'), time: '09:11',
      blocks: [{
        kind: 'context_confirmation',
        proposalId: 'demo-context-1',
        label: t('concierge:remember'),
        value: t('concierge:dinner'),
        purpose: t('concierge:use'),
        source: t('concierge:extracted'),
        status: 'pending',
      }],
    },
  ];

  const chatHistory = [
    { id: 'today', period: t('today'), title: ai('demo:shorter'), meta: ai('demo:shortSummary'), status: 'open' },
    { id: 'travel', period: t('concierge:yesterday'), title: ai('demo:travel'), meta: ai('demo:travelSummary'), status: 'pending' },
    { id: 'push-up', period: t('concierge:yesterday'), title: ai('demo:technique'), meta: ai('demo:techniqueSummary') },
    { id: 'equipment', period: t('concierge:lastWeek'), title: ai('demo:equipment'), meta: ai('demo:equipmentSummary') },
    { id: 'plan', period: t('concierge:lastWeek'), title: ai('demo:create'), meta: ai('demo:createSummary') },
  ];

  const planPreview = {
    version: t('editors:previewVersion'),
    title: ai('demo:preview'),
    request: ai('demo:request'),
    assumptions: [
      ai('demo:time'),
      ai('demo:equipmentAssumption'),
      ai('demo:jumping'),
    ],
    phases: [
      { week: t('week', { week: 1 }), title: ai('demo:phaseOne') },
      { week: t('week', { week: 2 }), title: ai('demo:phaseTwo') },
      { week: t('week', { week: 3 }), title: ai('demo:phaseThree') },
      { week: t('week', { week: 4 }), title: ai('demo:phaseFour') },
    ],
    checkIn: ai('demo:checkIn'),
    disclaimer: ai('demo:disclaimer'),
  };

  const scheduleProposal = {
    prompt: ai('demo:tripRequest'),
    options: [
      {
        id: 'a', title: ai('demo:move'),
        description: ai('demo:moveDetails'),
        changes: [
          { title: 'Lower Body & Core', before: t('editors:lowerBefore'), after: t('editors:lowerAfter') },
          { title: ai('demo:full'), before: t('editors:fullBefore'), after: t('editors:fullAfter') },
        ],
        reason: ai('demo:moveReason'),
      },
      {
        id: 'b', title: ai('demo:hotel'),
        description: ai('demo:hotelDetails'),
        changes: [
          { title: ai('demo:hotelLower'), before: t('editors:lowerHome'), after: t('editors:lowerHotel') },
          { title: ai('demo:hotelFull'), before: t('editors:fullHome'), after: t('editors:fullHotel') },
        ],
        reason: ai('demo:hotelReason'),
      },
    ],
    unchanged: ai('demo:unchanged'),
  };

  const draftReview = {
    fromVersion: t('editors:from'),
    toVersion: t('editors:to'),
    effective: t('editors:effective'),
    changes: [
      {
        title: 'Lower Body & Core', subtitle: t('editors:multiple'),
        before: t('editors:earlier'), after: t('editors:later'),
      },
      {
        title: ai('demo:full'), subtitle: t('editors:onlyFriday'),
        before: t('editors:four'), after: t('editors:five'),
      },
    ],
    checks: [
      t('editors:conflicts'),
      t('editors:recovery'),
      t('editors:availability'),
    ],
    warning: t('editors:warning'),
    unchanged: t('editors:preserved'),
  };

  const guidanceDetail = {
    why: ai('demo:whyStretch'),
    schedule: [
      { weekday: 1, description: ai('demo:shortStretch') },
      { weekday: 3, description: ai('demo:legsStretch') },
      { weekday: 5, description: ai('demo:fullStretch') },
    ],
  };

  const sessionDetails = {
    warmup: [
      { id: 'arm-circles', name: 'Arm Circles', durationSeconds: 60 },
      { id: 'march', name: 'March in Place', durationSeconds: 60 },
    ],
    cooldown: ai('demo:cooldown'),
    safety: ai('demo:safety'),
    notePlaceholder: t('session:placeholder'),
    warmupDurationMinutes: 2,
    cooldownDurationMinutes: 2,
  };

  const sessionEditData = {
    title: t('editors:editSession'),
    workoutName: 'Lower Body & Core',
    initialDay: 3,
    duration: 25,
    availableDays: [1, 2, 3, 4, 5, 6, 7],
    busyDays: [1, 5],
    startTime: '18:00',
    locationOptions: ['home', 'gym', 'outdoors'],
    appliesTo: [t('editors:justOnce'), t('editors:recurring')],
  };

  const versionTwo = {
    status: t('editors:read'),
    superseded: t('editors:replaced'),
    title: t('versionTwo'),
    effective: t('editors:effectiveV2'),
    author: t('automatic'),
    changes: [
      { from: 'Dumbbell Row', to: t('editors:superman') },
      { from: 'Goblet Squat', to: t('editors:squat') },
    ],
    reason: ai('demo:reason'),
  };

  const themeTokens = {
    colors: [
      { name: 'Primary', label: 'Primary', value: '#2E4FD6' },
      { name: 'Text primary', label: t('theme:text'), value: '#0F172A' },
      { name: 'Text secondary', label: t('theme:secondaryText'), value: '#334155' },
      { name: 'Muted', label: t('theme:muted'), value: '#475569' },
      { name: 'Warning', label: t('theme:warning'), value: '#92400E' },
      { name: 'Info', label: t('theme:info'), value: '#0E7490' },
      { name: 'Active', label: t('active'), value: '#2E4FD6' },
      { name: 'Danger', label: t('theme:danger'), value: '#B91C1C' },
    ],
    typography: [
      { sample: t('today'), label: t('theme:tabTitle'), spec: '30/700' },
      { sample: 'Upper Body', label: t('theme:screenTitle'), spec: '26/700' },
      { sample: t('theme:cardTitle'), label: t('theme:cardTitle'), spec: '21/700' },
      { sample: t('editors:editSession'), label: t('theme:modalTitle'), spec: '17/700' },
      { sample: t('theme:heading'), label: t('theme:heading'), spec: '15/600' },
      { sample: t('theme:body'), label: t('theme:body'), spec: t('theme:spec') },
      { sample: t('theme:caption'), label: t('theme:caption'), spec: '12–13/400' },
      { sample: t('theme:group'), label: t('theme:groupLabel'), spec: t('theme:uppercase') },
    ],
    radii: ['8px', '12px', '16px', '20px', '999px'],
    surfaces: [
      { title: t('theme:card'), description: t('theme:cardInfo') },
      { title: t('theme:panel'), description: t('theme:panelInfo') },
      { title: t('theme:bar'), description: t('theme:barInfo') },
      { title: t('theme:highlight'), description: t('theme:highlightInfo') },
    ],
  };

  // The artboard demo uses an explicit preview clock. A future data source can supply
  // the user's local date/time without changing the Home component or its selector.
  const homePresentation: HomePresentation = {
    language,
    context: { date: todayWorkout.date, localTime: '16:30' },
    actions: [
      { id: 'less-time', label: t('home:less'), icon: 'clock', prompt: t('home:lessDraft') },
      { id: 'low-energy', label: t('home:tired'), icon: 'rest', prompt: t('home:tiredDraft') },
      { id: 'new-location', label: t('home:location'), icon: 'location', prompt: t('home:locationDraft') },
    ],
    reschedule: { id: 'reschedule', label: t('home:reschedule'), icon: 'clock', prompt: t('home:rescheduleDraft') },
    guidancePreferences: {
      limit: 2,
      beforeSessionMinutes: 120,
      afterSessionMinutes: 120,
      windows: {
        sleep: { from: '18:00' },
        longday: { from: '18:00' },
        walk: { from: '06:00', until: '20:00' },
      },
    },
    copy: {
      title: t('today'),
      intro: {
        workout: t('home:workoutIntro'),
        rest: t('home:restIntro'),
        empty: t('home:emptyIntro'),
      },
      restTitle: t('home:restTitle'),
      restDescription: t('journey:recover'),
      emptyTitle: t('home:emptyTitle'),
      emptyDescription: t('home:emptyDescription'),
      postSessionContext: t('home:postSession'),
    },
  };

  return {
    guidanceGroupsByTime,
    profileTemporaryContext,
    profileInsight,
    privacyPreferences,
    chatMessages,
    chatHistory,
    planPreview,
    scheduleProposal,
    draftReview,
    guidanceDetail,
    sessionDetails,
    sessionEditData,
    versionTwo,
    themeTokens,
    homePresentation,
  };
}

export const { homePresentation } = presentation('vi', 'vi');

export function getSessionDetails(plan: PlanData, workoutId?: string | null, language: AppLanguage = 'vi') {
  const t = translate(language);
  const ai = translate(plan.context.preferredLanguage);
  const fmt = formatFor(language);
  const { sessionDetails } = presentation(language, plan.context.preferredLanguage);
  const journeyWeeks = plan.weeks;
  const todayWorkout = journeyWeeks[1]?.days[0]?.workout;
  const schedule = getScheduleDays(journeyWeeks);
  const entry = schedule.find((item) => item.day.workout?.id === workoutId)
    ?? schedule.find((item) => item.day.workout?.id === todayWorkout?.id);
  const workout = entry?.day.workout ?? todayWorkout;
  return {
    ...sessionDetails,
    title: workout?.title ?? t('workout'),
    phase: entry ? fmt.phase(entry.week) : '',
    dateLabel: entry ? fmt.day(entry.day) : workout?.date ?? '',
    status: workout?.status && fmt.label(workout.status),
    contentLanguage: workout?.contentLanguage ?? plan.context.preferredLanguage,
    meta: [
      { label: t('time'), value: workout ? `${fmt.weekday(workout.weekday)} · ${workout.time}` : '—' },
      { label: t('duration'), value: workout ? fmt.minutes(workout.duration) : '—' },
      { label: t('location'), value: workout ? fmt.label(workout.location) : '—' },
    ],
    why: workout?.summary ?? ai('demo:defaultGoal'),
    mainExercises: workout?.exercises ?? [],
    mainDurationMinutes: Math.max(0, (workout?.duration ?? 0) - sessionDetails.warmupDurationMinutes - sessionDetails.cooldownDurationMinutes),
  };
}
