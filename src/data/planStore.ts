import { useMemo, useSyncExternalStore } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { commands } from '../bindings';
import { displayPlan } from './demo';
import { demoMode } from './runtime';
import { preferredLanguageKey, readLanguage } from '../i18n/config';
import type { AppError, Language, PlanData_Serialize } from '../bindings';
import {
  appCopy, guidanceItems, journeyWeeks, profileHabits, profileTraining, versions,
} from '../mockData';

export type PlanData = PlanData_Serialize;

export type PlanState =
  | { status: 'loading' }
  | { status: 'ready'; data: PlanData }
  | { status: 'error'; error: AppError['kind'] };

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
    context: { preferredLanguage: readLanguage(preferredLanguageKey), training: profileTraining, habits: profileHabits },
  };
}

let state: PlanState = { status: 'loading' };
export function emptyPlan(): PlanData {
  return {
    weeks: [], guides: [], goal: '', activeVersion: '', versions: [],
    context: { preferredLanguage: readLanguage(preferredLanguageKey), training: [], habits: [] },
  };
}

export function retryPlan(): void {
  started = false;
  publish({ status: 'loading' });
  loadPlan();
}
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
    publish({ status: 'ready', data: demoMode ? seedPlan() : emptyPlan() });
    return;
  }

  commands.getPlanData()
    .then((data) => publish({ status: 'ready', data }))
    .catch((error: unknown) => publish({
      status: 'error',
      error: errorKind(error),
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
  const raw = useSyncExternalStore(subscribe, snapshot, snapshot);
  return useMemo(() => raw.status === 'ready' && demoMode ? { ...raw, data: displayPlan(raw.data) } : raw, [raw]);
}

export function usePreferredLanguage(): Language {
  const state = useSyncExternalStore(subscribe, snapshot, snapshot);
  return state.status === 'ready' ? state.data.context.preferredLanguage : 'vi';
}

/** Test hook: reset the module cache between cases. */
export function resetPlanStore(): void {
  state = { status: 'loading' };
  started = false;
  listeners.clear();
}

function errorKind(error: unknown): AppError['kind'] {
  const kind = (error as Partial<AppError> | null)?.kind;
  return kind === 'storage' || kind === 'locked' ? kind : 'query';
}

export async function setPreferredLanguage(language: Language) {
  if (state.status !== 'ready') throw new Error('Plan unavailable');
  if (isTauri()) await commands.setPreferredLanguage(language);
  else localStorage.setItem(preferredLanguageKey, language);
  const { data } = state;
  publish({ status: 'ready', data: {
    ...data, context: { ...data.context, preferredLanguage: language },
  } });
}
