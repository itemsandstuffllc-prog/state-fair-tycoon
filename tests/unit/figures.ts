import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { collectLoan, newFair } from '@sim/core/offseason.ts';
import { simulateSeason } from '@sim/core/season.ts';
import type { SeasonRun } from '../../src/season-run.ts';
import type { Settings } from '../../src/settings.ts';

// Figures of seasons for tests that hold a sentence against the simulation. They are worked out here and not with the page's own code, so that a sentence is not held against itself.

/** The average of some numbers. */
export const mean = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0) / xs.length;
/** The average of something over some seasons. */
export const each = (runs: readonly SeasonRun[], of: (r: SeasonRun) => number): number => mean(runs.map(of));

const near = (x: number, to: number): number => Math.round(x / to) * to;
/** A number to the nearest so many, with its commas. */
export const count = (x: number, to = 1): string => near(x, to).toLocaleString('en-US');
/** Dollars to the nearest so many, with their commas, and the minus before the sign. */
export const dollars = (x: number, to = 1): string => `${near(x, to) < 0 ? '-' : ''}$${Math.abs(near(x, to)).toLocaleString('en-US')}`;
/** A change in money to the nearest ten thousand, as the ideas tell it. */
export const moneyChange = (by: number): string => (near(by, 10_000) === 0 ? 'about the same money' : `about ${dollars(Math.abs(by), 10_000)} ${by > 0 ? 'more' : 'less'}`);
/** A change in visitors to the nearest thousand, as the ideas tell it. */
export const visitorsChange = (by: number): string => (near(by, 1_000) === 0 ? 'about as many visitors' : `about ${count(Math.abs(by), 1_000)} ${by > 0 ? 'more' : 'fewer'} visitors`);
/** A share as a whole percent. */
export const percent = (share: number): string => `${Math.round(share * 100)}%`;
/** A sentence with its first letter large. */
export const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Visitors, net and cash after the loan of a manager's own first season, played by the simulation itself under the game's rules and with none of the page's code. */
export function simTotals({ seed, start, manager, level }: Settings): [number, number, number] {
  const fair = newFair(seed, start, undefined, undefined, undefined, GAME_RULES, level), policy = BOTS[manager].policy(fair, null), season = simulateSeason(fair, policy);
  return [Math.round(season.visitors), Math.round(season.net), Math.round(collectLoan(fair, season, policy).state.cash)];
}

/** How many of the twelve days something holds on, as the pages tell it. */
export const daysOfTwelve = (days: number): string => (days === 0 ? 'none' : days < 0.5 ? 'hardly ever' : `about ${Math.round(days)} of 12`);
/** Minutes of waiting, and a share, as the Staff tab tells them. */
export const wait = (x: number): string => (Math.round(x) === 0 ? 'hardly any' : `about ${Math.round(x)} ${Math.round(x) === 1 ? 'minute' : 'minutes'}`);
export const shareOf = (x: number): string => (Math.round(x * 100) === 0 ? 'hardly any' : `about ${percent(x)}`);
/** Something that goes from one figure to another, or stays. */
export const goes = (from: string, to: string): string => (from === to ? `${to}, as now` : `from ${from} to ${to}`);
/** The guests' score against another, in whole points as they are shown. */
export const scoreChange = (mine: number, other: number): string => { const by = Math.round(mine) - Math.round(other); return by === 0 ? 'about the same' : `${Math.abs(by)} ${Math.abs(by) === 1 ? 'point' : 'points'} ${by > 0 ? 'higher' : 'lower'}`; };
