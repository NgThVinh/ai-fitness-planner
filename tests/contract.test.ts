import { describe, expect, it } from 'vitest';
import { isTauri } from '@tauri-apps/api/core';
import type {
  ContextItem_Serialize,
  GuidanceItem_Serialize,
  JourneyVersion_Serialize,
  JourneyWeek_Serialize,
  PlanData_Serialize,
} from '../src/bindings';
import { seedPlan } from '../src/data/planStore';
import type { ContextItem, GuidanceItem, JourneyVersion, JourneyWeek } from '../src/types';
import { getPlanState, resetPlanStore } from '../src/data/planStore';

// Optional Rust fields are exported as `field?: T` (specta `optional` + `skip_serializing_if`),
// so the generated types compare directly against the UI interfaces with no normalization.

/** Fails to compile when `A` and `B` are not mutually assignable. */
type Equals<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const assertEqual = <A, B>(_ok: Equals<A, B> extends true ? true : never) => undefined;

describe('Rust bindings match the UI domain types', () => {
  it('keeps journey weeks, guidance, context and versions structurally identical', () => {
    assertEqual<JourneyWeek_Serialize, JourneyWeek>(true);
    assertEqual<GuidanceItem_Serialize, GuidanceItem>(true);
    assertEqual<ContextItem_Serialize, ContextItem>(true);
    assertEqual<JourneyVersion_Serialize, JourneyVersion>(true);
    expect(true).toBe(true);
  });

  it('exposes exactly the fields the screens read from storage', () => {
    assertEqual<
      keyof PlanData_Serialize,
      'weeks' | 'guides' | 'goal' | 'activeVersion' | 'versions' | 'context'
    >(true);
    expect(true).toBe(true);
  });
});

describe('Plan store', () => {
  it('reports a plain browser as outside Tauri', () => {
    expect(isTauri()).toBe(false);
  });

  it('serves the seed fixtures when there is no IPC bridge', async () => {
    resetPlanStore();
    const state = getPlanState();
    expect(state.status).toBe('ready');
    if (state.status !== 'ready') return;
    const seed = seedPlan();
    expect(state.data.weeks).toEqual(seed.weeks);
    expect(state.data.goal).toBe(seed.goal);
    expect(state.data.context.training.length).toBeGreaterThan(0);
  });
});
