import { describe, expect, it } from 'vitest';
import type {
  ContextItem_Serialize,
  GuidanceItem_Serialize,
  JourneyData_Serialize,
  JourneyVersion_Serialize,
  JourneyWeek_Serialize,
} from '../src/bindings';
import { homeSource } from '../src/mockData';
import type { ContextItem, GuidanceItem, JourneyVersion, JourneyWeek } from '../src/mockData';
import { isTauri, loadHomeSource, mergeJourneyData } from '../src/data/homeSource';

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

  it('exposes exactly the fields Home reads from storage', () => {
    assertEqual<keyof JourneyData_Serialize, 'weeks' | 'guides' | 'goal' | 'activeVersion'>(true);
    expect(true).toBe(true);
  });
});

describe('Home source loading', () => {
  it('reports a plain browser as outside Tauri', () => {
    expect(isTauri()).toBe(false);
  });

  it('falls back to the fixtures when there is no IPC bridge', async () => {
    await expect(loadHomeSource()).resolves.toEqual({ status: 'ready', source: homeSource });
  });

  it('merges stored domain data while keeping local copy and preferences', () => {
    const stored = {
      weeks: [],
      guides: [],
      goal: 'Vận động đều đặn',
      activeVersion: 'v9',
    } satisfies JourneyData_Serialize;
    const merged = mergeJourneyData(stored);
    expect(merged.goal).toBe('Vận động đều đặn');
    expect(merged.version).toBe('v9');
    expect(merged.weeks).toEqual([]);
    expect(merged.copy).toBe(homeSource.copy);
    expect(merged.actions).toBe(homeSource.actions);
    expect(merged.guidancePreferences).toBe(homeSource.guidancePreferences);
    expect(merged.context).toBe(homeSource.context);
  });
});
