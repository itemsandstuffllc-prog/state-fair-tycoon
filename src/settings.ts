import type { BOTS } from '@sim/bots.ts';
import { LEVELS } from '@sim/core/levels.ts';
import type { Level, StartKind } from '@sim/core/types.ts';
import { readPlan, writePlan } from './plan/plan.ts';
import type { Plan } from './plan/plan.ts';

/** One of the simulation's scripted managers. */
export type ManagerId = keyof typeof BOTS;

/** What the player picks before a run. The same settings always give the same season. */
export interface Settings {
  seed: number;
  start: StartKind;
  manager: ManagerId;
  /** The difficulty level the fair is started on, for its whole run. Left out on standard. */
  level?: Level;
  /** Set when every ride is inspected before the season opens. Left out otherwise. */
  inspection?: boolean;
  /** What the player has set himself before opening. Whatever it leaves out is up to the manager. Left out when the manager decides it all. */
  plan?: Plan;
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

/** The difficulty levels on offer, with the name shown on the page. */
export const LEVEL_NAMES: Record<Level, string> = { easy: 'Easy', standard: 'Standard', hard: 'Hard' };

/** The settings the page opens with. */
export const DEFAULT_SETTINGS: Settings = { seed: 1, start: 'rundown', manager: 'balanced' };

/** The largest seed the simulation tells apart from every smaller one. Its random numbers use 32 bits. */
export const MAX_SEED = 2 ** 31 - 1;

/** Reads the starting state from the page's address. Only ?start=today changes it. */
export function startFromUrl(query: string): StartKind {
  return new URLSearchParams(query).get('start') === 'today' ? 'today' : DEFAULT_SETTINGS.start;
}

/** The level named in a page's address. An address that names none, or one the simulation does not have, means standard. */
export function levelFromUrl(query: string): Level {
  const asked = new URLSearchParams(query).get('level');
  return LEVELS.find((level) => level === asked) ?? 'standard';
}

/** A level as settings carry it: nothing at all for standard. */
export const levelSetting = (level: Level): Pick<Settings, 'level'> => (level === 'standard' ? {} : { level });

/** Whether the page's address asks for the ride inspection. Only ?inspection=1 does. */
export const inspectionFromUrl = (query: string): boolean => new URLSearchParams(query).get('inspection') === '1';

/** The player's plan in a page's address, or nothing when there is none that makes sense. */
export const planFromUrl = (query: string): Plan | undefined => readPlan(new URLSearchParams(query).get('plan') ?? '');

/** The manager named in a page's address. An address that names none, or nobody the game knows, means the usual one. */
export function managerFromUrl(query: string): ManagerId {
  const asked = new URLSearchParams(query).get('manager') ?? '';
  return Object.hasOwn(MANAGERS, asked) ? asked as ManagerId : DEFAULT_SETTINGS.manager;
}

/** The part of an address that carries a season's settings: the seed, the start, the level unless it is standard, the manager if it is not the usual one, the inspection if it is booked and the player's plan if there is one. */
export const settingsQuery = ({ seed, start, level = 'standard', manager, inspection, plan }: Settings): Record<string, string> => ({
  seed: String(seed), start, ...levelSetting(level), ...(manager === DEFAULT_SETTINGS.manager ? {} : { manager }), ...(inspection ? { inspection: '1' } : {}), ...(writePlan(plan) ? { plan: writePlan(plan) } : {}),
});

/** Whether two settings are of the same season but for the player's plan. The orders given on the grounds belong to one such season, and are for no other. */
export const sameSeason = (a: Settings, b: Settings): boolean => a.seed === b.seed && a.start === b.start && (a.level ?? 'standard') === (b.level ?? 'standard') && a.manager === b.manager && !a.inspection === !b.inspection;

/** Reads a typed seed. Gives null for anything but a whole number from 0 to MAX_SEED. */
export function parseSeed(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const seed = Number(trimmed);
  return seed <= MAX_SEED ? seed : null;
}
