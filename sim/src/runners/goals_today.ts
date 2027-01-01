/**
 * Aim T7 of Addendum 16: the goals of Addenda 12 and 13 that speak of today's fair, measured again with restrooms and shade counted there, beside what they
 * were with the game stalls that get full (table 126). They go into a table of their own and not into targets.csv, because the long test of the goals plays every row of that again.
 */
import { runCalendarGoals } from './calendar.ts';
import type { GoalPiece } from './calendar.ts';
import { moved } from './goals_again.ts';
import type { Cell, Table } from './lab.ts';
import { checkCalendarTargets } from './targets.ts';
import type { StartKind } from '../core/types.ts';
import { WITH_TODAYS_GROUNDS } from './todays_grounds.ts';

type Metrics = Record<string, number>;
/** The numbers of one fair, or of both. Each fair takes the better part of an hour with 1,000 seeds. */
export const measureGoalsAt = (n: number, only?: StartKind, pieces?: readonly GoalPiece[]): Metrics => runCalendarGoals(n, WITH_TODAYS_GROUNDS, pieces, only);
/** Counts of runs that changed, which each fair adds its own to. */
const COUNTS = /^cs_|lv_moved$/, TODAYS = /_td_/;
/** The numbers of the two fairs put together. */
export function bothFairs(rundown: Metrics, today: Metrics): Metrics {
  const out: Metrics = { ...rundown, ...today };
  for (const k of Object.keys(out)) if (COUNTS.test(k)) out[k] = (rundown[k] ?? 0) + (today[k] ?? 0);
  return out;
}
/** The goals that speak of today's fair: those whose row changes when the numbers of that fair are taken out. */
export function speaksOfToday(m: Metrics): Set<string> {
  const other = Object.fromEntries(Object.entries(m).map(([k, x]) => [k, TODAYS.test(k) || COUNTS.test(k) ? NaN : x])), now = checkCalendarTargets(m), then = checkCalendarTargets(other);
  return new Set(now.filter((t, i) => t.measured !== then[i]!.measured || t.hit !== then[i]!.hit).map((t) => t.id));
}
/** One row for each of those goals. `old` is the rows of table 126 without its head. */
export function todaysGoalsTable(metrics: Metrics, old: readonly (readonly string[])[]): Table {
  const mine = speaksOfToday(metrics);
  const rows = checkCalendarTargets(metrics).filter((t) => mine.has(t.id)).map((t): Cell[] => {
    const was = old.find((x) => x[0] === t.id); if (!was) throw new Error(`no row ${t.id} in table 126`);
    return [t.id, was[1]!, was[2]!, t.goal, was[5]!, t.measured, was[7]!, t.hit ? 'hit' : 'missed', moved(was[5]!, t.measured).join('; ')];
  });
  return todaysGoals(['row it measures again', 'first measured as', 'goal', 'asked', 'before', 'now', 'before', 'now', 'moved by over a tenth of its value'], rows);
}
export const todaysGoals = (columns: string[], rows: Cell[][]): Table => ({ id: '136_todays_goals', title: "The goals of Addenda 12 and 13 that speak of today's fair, with its restrooms and shade counted, beside what they were", columns, rows, note: '"Before" is table 126, with the game stalls that get full. The rows of targets.csv stay as they are.' });
