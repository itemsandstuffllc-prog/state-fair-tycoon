/**
 * Runs only Addendum 10 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 10
 * of the report, and leaves every other table and part alone. The files come out as a full run of experiments.ts would write them.
 * Usage: node src/runners/addendum10.ts [seeds, the same as the results had]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab } from './lab.ts';
import { runOverchargeLab } from './overcharge.ts';
import { partTen } from './report_part10.ts';
import { checkOverchargeTargets } from './targets.ts';

const FIRST = '\n98a,', PART = '\n# Part 10.';
export function addToResults(lab: Lab, out: URL): void {
  const targets = checkOverchargeTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const report = before(read('REPORT.md'), PART)
    .replace('The report has nine parts.', 'The report has ten parts.').replace('Parts 2 to 9 are Addenda 2 to 9,', 'Parts 2 to 10 are Addenda 2 to 10,')
    .replace(/\n\| 10\. Charging more [^\n]*/, '').replace(/\n\| 9\. Opening Wednesday [^\n]*/, (row) => `${row}\n| 10. Charging more than the fair is worth | 98 to 103 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`);
  for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partTen(lab, targets)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) addToResults(runOverchargeLab(Number(process.argv[2] ?? 1000)), new URL('../../results/', import.meta.url));
