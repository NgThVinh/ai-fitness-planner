import { useSyncExternalStore } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { commands } from '../bindings';
import type { PlanData_Serialize } from '../bindings';
import {
  appCopy, guidanceItems, journeyWeeks, profileHabits, profileTraining, versions,
} from '../mockData';

export type PlanData = PlanData_Serialize;

export type PlanState =
  | { status: 'loading' }
  | { status: 'ready'; data: PlanData }
  | { status: 'error'; error: string };

/**
 * Fixtures used only when the page runs outside Tauri (a plain browser). They come from
 * `shared/seed.json`, the same file the Rust seeder writes, so they are the seed content
 * rather than a separate hand-written copy.
 */
export function seedPlan(): PlanData {
  return {
    weeks: journeyWeeks,
    guides: guidanceItems,
    goal: appCopy.goal,
    activeVersion: versions.find((version) => version.active)?.id ?? '',
    versions,
    context: { training: profileTraining, habits: profileHabits },
  };
}

let state: PlanState = { status: 'loading' };
let started = false;
const listeners = new Set<() => void>();

function publish(next: PlanState) {
  state = next;
  listeners.forEach((listener) => listener());
}

/** Load the plan once per session and share it with every screen. */
export function loadPlan(): void {
  if (started) return;
  started = true;

  if (!isTauri()) {
    publish({ status: 'ready', data: seedPlan() });
    return;
  }

  commands.getPlanData()
    .then((data) => publish({ status: 'ready', data }))
    .catch((error: unknown) => publish({
      status: 'error',
      error: error instanceof Error ? error.message : String(error),
    }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  loadPlan();
  return () => {
    listeners.delete(listener);
  };
}

const snapshot = () => state;

/** Current plan state without subscribing. Used by tests and non-React callers. */
export function getPlanState(): PlanState {
  loadPlan();
  return state;
}

/** The stored plan, shared across screens. Starts loading on first use. */
export function usePlan(): PlanState {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Test hook: reset the module cache between cases. */
export function resetPlanStore(): void {
  state = { status: 'loading' };
  started = false;
  listeners.clear();
}
