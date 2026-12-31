/**
 * Runs only Addendum 13 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 13
 * of the report, and leaves every other table and part alone. The files come out as a full run of experiments.ts would write them. Run addendum10.ts to
 * addendum12.ts before this one and not after it. What the managers did before is read from the tables of Addendum 12.
 * Usage: node src/runners/addendum13.ts [seeds, the same as the results had] [a file to keep the numbers in] [`again` to read them from it]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { runCalendarLab } from './calendar.ts';
import { partThirteen } from './report_part13.ts';
import { checkCalendarTargets } from './targets.ts';
import type { Target } from './targets.ts';

/** The rows of a CSV file that toCsv wrote. */
export function readCsv(text: string): string[][] {
  return text.trimEnd().split('\n').map((line) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].slice(0, -1).map(([, cell]) => (cell!.startsWith('"') ? cell!.slice(1, -1).replaceAll('""', '"') : cell!)));
}

const FIRST = '\n135,', PART = '\n# Part 13.';
export function addToResults(lab: Lab, out: URL): void {
  const targets = checkCalendarTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const older = ['90a_levels', '90b_levels_today'].map((id): Table => { const [columns, ...cells] = readCsv(read(`${id}.csv`)); return { id, title: '', columns: columns!, rows: cells.map((r) => r.map((c): Cell => (c !== '' && Number.isFinite(Number(c)) ? Number(c) : c))) }; });
  const known = readCsv(old).slice(1).map(([id, name, goal, measured, result, gap]): Target => ({ id: id!, name: name!, goal: goal!, measured: measured!, hit: result === 'hit', gap: gap ?? '' }));
  const report = before(read('REPORT.md'), PART)
    .replace('The report has twelve parts.', 'The report has thirteen parts.').replace('Parts 2 to 12 are Addenda 2 to 12,', 'Parts 2 to 13 are Addenda 2 to 13,')
    .replace(/\n\| 13\. Theme days [^\n]*/, '').replace(/\n\| 12\. Three difficulty [^\n]*/, (row) => `${row}\n| 13. Theme days that pay their way, and managers with a calendar | 135 to 171 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`);
  for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partThirteen(lab, [...known, ...targets], older)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] ?? 1000), file = process.argv[3], lab: Lab = file && process.argv[4] === 'again' ? JSON.parse(readFileSync(file, 'utf8')) : runCalendarLab(n);
  // The numbers are kept as well when a file is named, so that the words of the report can be written again without another run.
  if (file && process.argv[4] !== 'again') writeFileSync(file, JSON.stringify(lab));
  addToResults(lab, new URL('../../results/', import.meta.url));
}
