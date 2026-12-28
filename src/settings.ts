import type { BOTS } from '@sim/bots.ts';
import type { StartKind } from '@sim/core/types.ts';

/** One of the simulation's scripted managers. */
export type ManagerId = keyof typeof BOTS;

/** What the player picks before a run. The same settings always give the same season. */
export interface Settings {
  seed: number;
  start: StartKind;
  manager: ManagerId;
}

/** The managers on offer, with the name shown on the page. */
export const MANAGERS: Record<ManagerId, string> = {
  balanced: 'Balanced',
  baseline: 'Default settings',
  cautious: 'Cautious',
  greedy: 'Greedy',
  no_security: 'No security',
};

/** The starting states on offer, with the name shown on the page. */
export const STARTS: Record<StartKind, string> = {
  rundown: 'Run-down fair',
  today: "Today's fair",
};

/** The settings the page opens with. */
export const DEFAULT_SETTINGS: Settings = { seed: 1, start: 'rundown', manager: 'balanced' };

/** The largest seed the simulation tells apart from every smaller one. Its random numbers use 32 bits. */
export const MAX_SEED = 2 ** 31 - 1;

/** Reads the starting state from the page's address. Only ?start=today changes it. */
export function startFromUrl(query: string): StartKind {
  return new URLSearchParams(query).get('start') === 'today' ? 'today' : DEFAULT_SETTINGS.start;
}

/** Reads a typed seed. Gives null for anything but a whole number from 0 to MAX_SEED. */
export function parseSeed(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const seed = Number(trimmed);
  return seed <= MAX_SEED ? seed : null;
}
