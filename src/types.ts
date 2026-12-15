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

export interface ChatMessage {
  contentLanguage?: string;
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  variant?: 'normal' | 'system';
}
