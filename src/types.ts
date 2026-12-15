/**
 * Domain types shared by the UI. The Rust structs in `src-tauri/src/models.rs` export the
 * same shapes to `src/bindings.ts`; `tests/contract.test.ts` keeps the two in sync.
 */

export type Priority = 'Quan trọng' | 'Khuyến nghị' | 'Tùy chọn';
export type ContextOrigin = 'Bạn khai báo' | 'AI · đã xác nhận' | 'Hệ thống suy luận';

export interface Exercise {
  id: string;
  name: string;
  dose: string;
  note?: string;
  description?: string;
}

export interface Workout {
  id: string;
  weekday: string;
  date: string;
  title: string;
  time: string;
  duration: number;
  location: string;
  meta: string;
  status?: string;
  summary?: string;
  exercises: Exercise[];
}

export interface GuidanceItem {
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
  weekday: string;
  weekdayLong: string;
  date: string;
  dayNumber: number;
  workout?: Workout;
}

export interface JourneyWeek {
  week: number;
  range: string;
  phase: string;
  phaseSequence: number;
  days: JourneyDay[];
}

export interface ContextItem {
  label: string;
  value: string;
  origin: ContextOrigin;
  updatedAt?: string;
}

export interface JourneyVersion {
  id: string;
  period: string;
  status: string;
  title: string;
  by: string;
  active?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  variant?: 'normal' | 'system';
}
