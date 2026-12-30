/**
 * Runs only Addendum 11 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 11
 * of the report, and leaves every other table and part alone. The files come out as a full run of experiments.ts would write them. Run addendum10.ts
 * before this one and not after it: that one ends the report with its own part.
 * Usage: node src/runners/addendum11.ts [seeds, the same as the results had]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab } from './lab.ts';
import { runNightsLab } from './nights.ts';
import { partEleven } from './report_part11.ts';
import { checkNightTargets } from './targets.ts';

const FIRST = '\n104a,', PART = '\n# Part 11.';
export function addToResults(lab: Lab, out: URL): void {
  const targets = checkNightTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const report = before(read('REPORT.md'), PART)
    .replace('The report has ten parts.', 'The report has eleven parts.').replace('Parts 2 to 10 are Addenda 2 to 10,', 'Parts 2 to 11 are Addenda 2 to 11,')
    .replace('The report has twelve parts.', 'The report has eleven parts.').replace('Parts 2 to 12 are Addenda 2 to 12,', 'Parts 2 to 11 are Addenda 2 to 11,').replace(/\n\| 12\. Three difficulty [^\n]*/, '').replace(/\n\| 11\. The nights [^\n]*/, '').replace(/\n\| 10\. Charging more [^\n]*/, (row) => `${row}\n| 11. The nights after closing, and the rules about teens | 104 to 112 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`);
  for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partEleven(lab, targets)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] ?? 1000), lab = runNightsLab(n);
  // A third argument keeps the numbers as well, so that the words of the report can be written again without another run.
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(lab));
  addToResults(lab, new URL('../../results/', import.meta.url));
}
