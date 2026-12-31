/**
 * Runs only Addendum 15 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 15
 * of the report, and leaves every other table and part alone. Run addendum14.ts before this one and not after it. It takes the foot traffic from the map
 * (table 118) and measures the goals of Addenda 12 and 13 again (table 126), as addendum14.ts does, so hand both the same file of numbers. What Addendum 14 had
 * measured of those goals stands in table 126 and is kept there. No other runner writes these two tables.
 * Usage: node src/runners/addendum15.ts [seeds, the same as the results had] [a file with the numbers of the goals: read when it is there, and written when it is not]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab, Table } from './lab.ts';
import { readCsv } from './addendum13.ts';
import { footTraffic, readPage } from './foot_traffic.ts';
import type { Passing } from './foot_traffic.ts';
import { TWICE, goalsTwice, measureGoals } from './goals_again.ts';
import { partFifteen } from './report_part15.ts';
import { runStallsLab } from './stalls_full.ts';
import { checkStallTargets } from './targets.ts';
import type { Target } from './targets.ts';

export const PASSING_TABLE = { id: '118_foot_traffic', title: 'The foot traffic past each stall, from the map', note: 'Traffic = walk + hut + ride, rounded to 0.05, and 1 is a usual stall. Distances are in metres. The weights are in `PASSING` in src/runners/foot_traffic.ts.' };
export function passingTable(rows: readonly Passing[]): Table {
  const f = (x: number, d = 2) => +x.toFixed(d) + 0;
  return { ...PASSING_TABLE, columns: ['stall', 'kind', 'to the middle of the main walk', 'behind food stands', 'to a wristband hut', 'ride beside it', 'to the edge of that ride', 'from the walk', 'from the hut', 'from the ride', 'foot traffic'], rows: rows.map((r) => [r.id, r.kind, f(r.toWalk, 0), r.behind ? 'yes' : 'no', f(r.toHut, 0), r.ride, f(r.toRide, 0), f(r.walk), f(r.hut), f(r.rides), r.traffic]) };
}
const FIRST = '\n176a,', PART = '\n# Part 15.';
export function addToResults(lab: Lab, passing: Table, goals: Record<string, number>, out: URL): void {
  const targets = checkStallTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const known = readCsv(old).slice(1).map(([id, name, goal, measured, result, gap]): Target => ({ id: id!, name: name!, goal: goal!, measured: measured!, hit: result === 'hit', gap: gap ?? '' }));
  // What Addendum 14 measured: from this addendum's own table, or the first time from table 116 as Addendum 14 left it.
  const kept = existsSync(new URL(`${TWICE.id}.csv`, out)), was = readCsv(read(kept ? `${TWICE.id}.csv` : '116_goals_again.csv')).slice(1).map((r) => ({ id: r[0]!, measured: r[kept ? 4 : 5]!, result: r[kept ? 6 : 7]! })), twice = goalsTwice(goals, was);
  const report = before(read('REPORT.md'), PART)
    .replace('The report has fourteen parts.', 'The report has fifteen parts.').replace('Parts 2 to 14 are Addenda 2 to 14,', 'Parts 2 to 15 are Addenda 2 to 15,')
    .replace(/\n\| 15\. Game stalls [^\n]*/, '').replace(/\n\| 14\. Game stalls [^\n]*/, (row) => `${row}\n| 15. Game stalls that get full, and differ by where they stand | 176 to 185 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`);
  for (const t of [...lab.tables, passing, twice]) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partFifteen(lab, [...known, ...targets], passing, twice)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] ?? 1000), file = process.argv[3], passing = passingTable(footTraffic(await readPage())), goals: Record<string, number> = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : measureGoals(n);
  if (file && !existsSync(file)) writeFileSync(file, JSON.stringify(goals));
  addToResults(runStallsLab(n), passing, goals, new URL('../../results/', import.meta.url));
}
