import { isTauri } from '@tauri-apps/api/core';
import { commands } from '../bindings';
import type { JourneyData_Serialize } from '../bindings';
import { homeSource } from '../mockData';
import type { HomeSource } from '../models/home';

export { isTauri };

/**
 * Merge the stored plan into the local `HomeSource` shape.
 *
 * Only domain data comes from SQLite. The preview clock, quick actions, guidance time
 * windows and UI copy stay in `mockData.ts`: they are presentation policy, and keeping one
 * copy of each Vietnamese string avoids a second source of truth in Rust.
 *
 * Optional Rust fields are omitted from the JSON (`skip_serializing_if`), so the stored
 * shape already matches the `field?: T` interfaces and needs no null normalization.
 */
export function mergeJourneyData(data: JourneyData_Serialize): HomeSource {
  return {
    ...homeSource,
    weeks: data.weeks,
    guides: data.guides,
    goal: data.goal,
    version: data.activeVersion,
  };
}

export type HomeSourceResult =
  | { status: 'ready'; source: HomeSource }
  | { status: 'error'; error: string };

/**
 * Load the Home source from SQLite.
 *
 * Outside Tauri there is no IPC bridge, so the artboard fixtures are the honest answer.
 * Inside Tauri a failure is reported instead of being papered over with fixtures: showing
 * sample data as if it were the user's plan would be worse than showing an error.
 */
export async function loadHomeSource(): Promise<HomeSourceResult> {
  if (!isTauri()) return { status: 'ready', source: homeSource };
  try {
    return { status: 'ready', source: mergeJourneyData(await commands.getJourneyData()) };
  } catch (error) {
    return { status: 'error', error: error instanceof Error ? error.message : String(error) };
  }
}
