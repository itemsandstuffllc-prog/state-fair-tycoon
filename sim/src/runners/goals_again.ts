/**
 * Aim G5 of Addendum 14: the goals of Addenda 12 and 13 measured again with the game stalls on, beside what they were. They go into a table of their own
 * and not into targets.csv, because the long test of the goals plays every row of that again and this alone takes over an hour.
 */
import { runCalendarGoals } from './calendar.ts';
import { WITH_GAMES } from './games.ts';
import type { Cell, Table } from './lab.ts';
import { checkCalendarTargets } from './targets.ts';
import type { Target } from './targets.ts';

export const measureGoals = (n: number): Record<string, number> => runCalendarGoals(n, WITH_GAMES);

/** The figures in a measured value, as they are written and as numbers. */
const figures = (text: string): [string, number][] => [...text.matchAll(/(?<![\w.])([-+]?)\$?(\d+(?:,\d{3})*(?:\.\d+)?)(M|%)?(?![\w])/g)].map(([all, sign, n, unit]) => [all, (sign === '-' ? -1 : 1) * Number(n!.replaceAll(',', '')) * (unit === 'M' ? 1e6 : 1)]);
/** The figures that moved by more than a tenth of their value, in the order they stand. */
export function moved(before: string, now: string): string[] {
  const a = figures(before), b = figures(now);
  if (a.length !== b.length) return ['the two do not line up'];
  return a.flatMap(([x, v], i) => (Math.abs(b[i]![1] - v) > Math.abs(v) / 10 + 1e-9 ? [`${x} to ${b[i]![0]}`] : []));
}
/** One row for each goal. `old` has the rows of targets.csv, of which 144 to 171 are goals 113 to 134 as the calendar rule left them. */
export function goalsTable(metrics: Record<string, number>, old: readonly Target[]): Table {
  const rows = checkCalendarTargets(metrics).map((t): Cell[] => {
    const was = old.find((x) => x.id === t.id); if (!was) throw new Error(`no row ${t.id} in targets.csv`);
    return [t.id, t.name.match(/^B4\. (\d+\w?) again/)?.[1] ?? '', t.name.replace(/^B4\. \d+\w? again, with the calendar rule\. /, ''), t.goal, was.measured, t.measured, was.hit ? 'hit' : 'missed', t.hit ? 'hit' : 'missed', moved(was.measured, t.measured).join('; ')];
  });
  return { id: '116_goals_again', title: 'The goals of Addenda 12 and 13 with the game stalls, beside what they were', columns: ['row it measures again', 'first measured as', 'goal', 'asked', 'before', 'now', 'before', 'now', 'moved by over a tenth of its value'], rows, note: 'The rows of targets.csv stay as they are.' };
}
