/**
 * Runs only Addendum 16 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 16
 * of the report, and leaves every other table and part alone. Run addendum10.ts to addendum15.ts before this one and not after it. It also measures the goals of
 * Addenda 12 and 13 that speak of today's fair again, and writes them to 136_todays_goals.csv, which no other runner does. That takes most of its time, so each
 * fair can be measured by a command of its own first.
 * Usage: node src/runners/addendum16.ts goals [seeds] [rundown or today] [file to write] [levels, prices, cards or calendars. All of them when left out. A piece is added to what the file holds]
 *        node src/runners/addendum16.ts [seeds, the same as the results had] [the two files, the run-down fair's first. Left out, both are measured here]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab } from './lab.ts';
import { readCsv } from './addendum13.ts';
import type { GoalPiece } from './calendar.ts';
import { bothFairs, measureGoalsAt, todaysGoalsTable } from './goals_today.ts';
import { partSixteen } from './report_part16.ts';
import { checkTodaysGroundsTargets } from './targets.ts';
import { runTodaysGroundsLab } from './todays_grounds.ts';
import type { StartKind } from '../core/types.ts';

const FIRST = '\n186a,', PART = '\n# Part 16.';
export function addToResults(lab: Lab, goals: Record<string, number>, out: URL): void {
  const targets = checkTodaysGroundsTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const again = todaysGoalsTable(goals, readCsv(read('126_goals_with_full_stalls.csv')).slice(1)), row = `| 16. Restrooms and shade at today's fair | 186 to 192 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`;
  const report = before(read('REPORT.md'), PART)
    .replace('The report has fifteen parts.', 'The report has sixteen parts.').replace('Parts 2 to 15 are Addenda 2 to 15, each', 'Parts 2 to 16 are Addenda 2 to 16, each')
    .replace(/\n\| 16\. Restrooms and shade [^\n]*/, '').replace(/\n\| 15\. Game stalls [^\n]*/, (line) => `${line}\n${row}`);
  for (const t of [...lab.tables, again]) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partSixteen(lab, targets, again)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args[0] === 'goals') { const mine = measureGoalsAt(Number(args[1]), args[2] as StartKind, args[4] ? [args[4] as GoalPiece] : undefined), known = args[4] && existsSync(args[3]!) ? JSON.parse(readFileSync(args[3]!, 'utf8')) : {}; writeFileSync(args[3]!, JSON.stringify({ ...known, ...mine })); }
  else {
    const n = Number(args[0] ?? 1000), [rundown, today] = (['rundown', 'today'] as const).map((start, i): Record<string, number> => (args[i + 1] ? JSON.parse(readFileSync(args[i + 1]!, 'utf8')) : measureGoalsAt(n, start)));
    addToResults(runTodaysGroundsLab(n), bothFairs(rundown!, today!), new URL('../../results/', import.meta.url));
  }
}
