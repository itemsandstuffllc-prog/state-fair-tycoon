/**
 * Runs only Addendum 12 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 12
 * of the report, and leaves every other table and part alone. The files come out as a full run of experiments.ts would write them. Run addendum10.ts
 * and addendum11.ts before this one and not after it: each of them ends the report with its own part, and so does this one. addendum13.ts comes after it.
 * Usage: node src/runners/addendum12.ts [seeds, the same as the results had]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab } from './lab.ts';
import { runLevelsLab } from './levels.ts';
import { partTwelve } from './report_part12.ts';
import { checkLevelTargets } from './targets.ts';

const FIRST = '\n113,', PART = '\n# Part 12.';
export function addToResults(lab: Lab, out: URL): void {
  const targets = checkLevelTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const report = before(read('REPORT.md'), PART)
    .replace('The report has thirteen parts.', 'The report has twelve parts.').replace('Parts 2 to 13 are Addenda 2 to 13,', 'Parts 2 to 12 are Addenda 2 to 12,').replace(/\n\| 13\. Theme days [^\n]*/, '')
    .replace('The report has eleven parts.', 'The report has twelve parts.').replace('Parts 2 to 11 are Addenda 2 to 11,', 'Parts 2 to 12 are Addenda 2 to 12,')
    .replace(/\n\| 12\. Three difficulty [^\n]*/, '').replace(/\n\| 11\. The nights [^\n]*/, (row) => `${row}\n| 12. Three difficulty levels | 113 to 134 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`);
  for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partTwelve(lab, targets)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] ?? 1000), lab = runLevelsLab(n);
  // A third argument keeps the numbers as well, so that the words of the report can be written again without another run.
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(lab));
  addToResults(lab, new URL('../../results/', import.meta.url));
}
