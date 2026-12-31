/**
 * Runs only Addendum 14 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 14
 * of the report, and leaves every other table and part alone. Run addendum10.ts to addendum13.ts before this one and not after it. It also measures the
 * goals of Addenda 12 and 13 again, which takes most of its time, and writes them to 116_goals_again.csv, which no other runner does.
 * Usage: node src/runners/addendum14.ts [seeds, the same as the results had] [a file with the numbers of the goals: read when it is there, and written when it is not]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab } from './lab.ts';
import { readCsv } from './addendum13.ts';
import { runGamesLab } from './games.ts';
import { goalsTable, measureGoals } from './goals_again.ts';
import { partFourteen } from './report_part14.ts';
import { checkGamesTargets } from './targets.ts';
import type { Target } from './targets.ts';

const FIRST = '\n172a,', PART = '\n# Part 14.';
export function addToResults(lab: Lab, goals: Record<string, number>, out: URL): void {
  const targets = checkGamesTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const known = readCsv(old).slice(1).map(([id, name, goal, measured, result, gap]): Target => ({ id: id!, name: name!, goal: goal!, measured: measured!, hit: result === 'hit', gap: gap ?? '' })), again = goalsTable(goals, known);
  const report = before(read('REPORT.md'), PART)
    .replace('The report has thirteen parts.', 'The report has fourteen parts.').replace('Parts 2 to 13 are Addenda 2 to 13,', 'Parts 2 to 14 are Addenda 2 to 14,')
    .replace(/\n\| 14\. Game stalls [^\n]*/, '').replace(/\n\| 13\. Theme days [^\n]*/, (row) => `${row}\n| 14. Game stalls with books of their own | 172 to 175 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`);
  for (const t of [...lab.tables, again]) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partFourteen(lab, [...known, ...targets], again)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] ?? 1000), file = process.argv[3], goals: Record<string, number> = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : measureGoals(n);
  if (file && !existsSync(file)) writeFileSync(file, JSON.stringify(goals));
  addToResults(runGamesLab(n), goals, new URL('../../results/', import.meta.url));
}
