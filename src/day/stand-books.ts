import { dayOfWeek } from '@sim/core/context.ts';
import { houseRules } from '@sim/core/balance.ts';
import { isDealDay } from '@sim/core/events.ts';
import type { DayResult, FairState, Policy, Vendor } from '@sim/core/types.ts';
import { menuPrice, needsHookup, rateFor, settle } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';

// The profit and loss statement of a food stand, by the simulation's own rule for what a stand takes home. That rule has two kinds of numbers. Some go with every
// dollar sold: the fair's share, food and supplies, and what deal portions cost on top. The others are amounts for a whole season, owed whatever the weather: fixed
// costs, lodging or a hookup, and what the stand needs to come back. Those are never spread over days or hours, because the simulation does not do that either.

const V = T.vendors;

/** What is settled for a stand before the season starts. */
export interface StandTerms {
  /** The part of each dollar sold that food and supplies cost. */
  supplies: number;
  /** For the whole season: fixed costs, lodging or hookup, and the take-home it needs to come back. */
  fixed: number; lodging: number; needs: number;
  /** Where the owner stays: on a hookup of the fair, off the grounds for lack of one, or a stand that needs neither. */
  stay: 'hookup' | 'off' | 'none';
  /** What it pays the fair for the season beside its share. */
  fee: number;
}

/** What a stand sold in some time, the fair's share of it, and what deal portions cost it on top. */
export interface StandSold { sales: number; share: number; deals?: number }

/** The lines of a statement, in dollars. Costs are above zero. */
export interface StandLines { sales: number; share: number; left: number; supplies: number; deals: number; fixed: number; lodging: number; takes: number; needs: number; over: number }

/** The terms of one stand under the rules of the house. */
export function termsOf(v: Vendor, p: Policy): StandTerms {
  const stay = !needsHookup(v.tier) ? 'none' : v.hasHookup ? 'hookup' : 'off', fee = stay === 'hookup' ? p.rvFee : 0;
  return { supplies: V.variableCost / menuPrice(v, rateFor(v, p)), fixed: V.fixedCost * v.normalGross, lodging: stay === 'off' ? T.rv.offsiteCost : fee, needs: v.reservation * v.normalGross, stay, fee };
}

/** A statement from what was sold so far, or in a whole season. The amounts for the season are taken off in full either way. */
export function linesOf(t: Pick<StandTerms, 'supplies' | 'fixed' | 'lodging' | 'needs'>, { sales, share, deals = 0 }: StandSold): StandLines {
  const left = sales - share, supplies = sales * t.supplies, takes = left - supplies - deals - t.fixed - t.lodging;
  return { sales, share, left, supplies, deals, fixed: t.fixed, lodging: t.lodging, takes, needs: t.needs, over: takes - t.needs };
}

const NONE: StandLines = { sales: 0, share: 0, left: 0, supplies: 0, deals: 0, fixed: 0, lodging: 0, takes: 0, needs: 0, over: 0 };
/** The statements of many stands added up, line by line. */
export const totalsOf = (all: readonly StandLines[]): StandLines => Object.fromEntries((Object.keys(NONE) as (keyof StandLines)[]).map((k) => [k, all.reduce((sum, l) => sum + l[k], 0)])) as unknown as StandLines;

/** How a normal season's sales fall on its days, as the simulation's mood counts them. */
const PACE = Array.from({ length: T.calendar.seasonDays }, (_, d) => T.demand.dayOfWeek[dayOfWeek(d)]! * (d === 0 ? T.demand.openingDay : 1));
const pace = (days: readonly number[]): number => days.reduce((sum, d) => sum + PACE[d]!, 0);

/**
 * What each stand would sell in the whole season, and what deal portions would cost it, going by the whole days so far. It is the projection behind the mood of a
 * stand: early in the season one that sells below its usual year is counted partly by that year. The simulation keeps it to itself, so it is worked out again
 * here, and a test holds that the mood it leads to is the simulation's own. Null before the first day is over.
 */
export function paceOf(state: FairState, policy: Policy, days: readonly DayResult[]): { sales: number; share: number; deals: number }[] | null {
  if (days.length === 0) return null;
  const p = houseRules(state, policy), played = days.map((d) => d.day), done = pace(played) / pace(PACE.map((_, d) => d)), lean = T.mood.settle * (1 - done);
  const dealt = pace(played.filter((d) => isDealDay(p, d))), more = dealt > 0 ? pace([...new Set(p.dealDays)]) / dealt : 0;
  return settle(state, p, [...days]).map(({ gross, dealCost }, i) => { const v = state.vendors[i]!, sales = (1 - lean) * (gross / done) + lean * Math.max(gross / done, v.trend * v.normalGross); return { sales, share: sales * rateFor(v, p), deals: dealCost * more }; });
}

/** One row of the books of all stands: what it sold so far, and its statement for the whole season at this pace, or null while no pace is known. */
export interface BookRow { name: string; grade: number; today: number; lines: StandLines; ahead: StandLines | null }

/** What a row shows where a figure is not known yet. Rows without one sort below every row that has one. */
export const UNKNOWN = Number.NEGATIVE_INFINITY;
/** The columns of the books, by what a row has there. Sales and the fair's share are so far. What a stand takes home is for the whole season at this pace, since the season's costs come off in full from the first day and a figure so far would read as a loss for every stand. */
export const COLUMNS = {
  name: (r: BookRow) => r.name, grade: (r: BookRow) => r.grade, today: (r: BookRow) => r.today, season: (r: BookRow) => r.lines.sales, share: (r: BookRow) => r.lines.share, takes: (r: BookRow) => r.ahead?.takes ?? UNKNOWN, needs: (r: BookRow) => r.lines.needs,
};
/** A column that the books can be sorted by. */
export type Column = keyof typeof COLUMNS;

/** Rows sorted by what `of` finds in them, the largest or the last in the alphabet first when it goes down. Rows that are level there stay in the order of their names. */
export function sortRows<R extends { name: string }>(rows: readonly R[], of: (row: R) => string | number, down: boolean): R[] {
  const order = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true });
  return [...rows].sort((a, b) => { const x = of(a), y = of(b); return (typeof x === 'number' ? x - (y as number) : order(x, y as string)) * (down ? -1 : 1) || order(a.name, b.name); });
}

/** The rows of the books sorted by one of their columns. */
export const sortBooks = <R extends BookRow>(rows: readonly R[], column: Column, down: boolean): R[] => sortRows(rows, COLUMNS[column], down);
