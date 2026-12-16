/**
 * Domain types shared by the UI. The Rust structs in `src-tauri/src/models.rs` export the
 * same shapes to `src/bindings.ts`; `tests/contract.test.ts` keeps the two in sync.
 */

export type Priority = 'important' | 'recommended' | 'optional';
export type ContextOrigin = 'declared' | 'ai_confirmed' | 'inferred';

export interface GeneratedContent {
  contentLanguage: string;
  demo: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  dose?: string;
  sets?: number;
  repetitions?: number;
  durationSeconds?: number;
  perSide?: boolean;
  note?: string;
  description?: string;
}

export interface Workout extends GeneratedContent {
  id: string;
  weekday: number;
  date: string;
  title: string;
  time: string;
  duration: number;
  location: string;
  status?: string;
  summary?: string;
  exercises: Exercise[];
}

export interface GuidanceItem extends GeneratedContent {
  id: string;
  category: string;
  title: string;
  scope: string;
  timing: string;
  priority: Priority;
  applicability: 'daily' | 'before_session' | 'after_session' | 'rest_day' | 'conditional';
  phaseSequences?: number[];
  dayOffset?: number;
  description?: string;
  phase?: string;
  source?: {
    name: string;
    url: string;
    retrievedAt: string;
    reviewStatus: string;
  };
}

export interface JourneyDay {
  weekday: number;
  date: string;
  dayNumber: number;
  workout?: Workout;
}

export interface JourneyWeek extends GeneratedContent {
  week: number;
  phase: string;
  phaseSequence: number;
  days: JourneyDay[];
}

export interface ContextItem {
  id: string;
  label: string;
  value: string;
  origin: ContextOrigin;
  updatedAt?: string;
}

export interface JourneyVersion extends GeneratedContent {
  id: string;
  period: string;
  status: string;
  title: string;
  by: string;
  active?: boolean;
}

/**
 * Structured content the AI may return. PRD section 11.1 fixes this allowlist: the model never
 * returns code or free-form markup, and each kind maps to one component in `MessageBlocks`.
 */
export type ProposalStatus = 'pending' | 'approved' | 'declined';

export interface WorkoutSessionBlock {
  kind: 'workout_session';
  workout: Workout;
}

export interface ExerciseBlock {
  kind: 'exercise';
  exercise: Exercise;
  workoutTitle?: string;
}

export interface GuidanceBlock {
  kind: 'guidance';
  item: GuidanceItem;
}

export interface CalendarItemBlock {
  kind: 'calendar_item';
  week: number;
  day: JourneyDay;
}

/** A candidate plan change. It is not applied until the user approves it. */
export interface PlanRevisionBlock {
  kind: 'plan_revision';
  proposalId: string;
  title: string;
  changes: { title: string; before: string; after: string }[];
  reason?: string;
  status: ProposalStatus;
}

/** A candidate context item. It is not stored until the user confirms content and purpose. */
export interface ContextConfirmationBlock {
  kind: 'context_confirmation';
  proposalId: string;
  label: string;
  value: string;
  purpose: string;
  source: string;
  status: ProposalStatus;
}

export interface InsightBlock {
  kind: 'insight';
  title: string;
  basedOn: string;
  period: string;
  confidence: string;
}

export type MessageBlock =
  | WorkoutSessionBlock
  | ExerciseBlock
  | GuidanceBlock
  | CalendarItemBlock
  | PlanRevisionBlock
  | ContextConfirmationBlock
  | InsightBlock;

export interface ChatMessage {
  contentLanguage?: string;
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  variant?: 'normal' | 'system';
  blocks?: MessageBlock[];
}
