/**
 * Runs only Addendum 17 and puts it into results/, for when nothing before it has changed. It writes its own tables, its rows of targets.csv and Part 17
 * of the report, and leaves every other table and part alone. Run addendum10.ts to addendum16.ts before this one and not after it. It also measures the goals of
 * Addenda 12 and 13 again at both fairs, and writes them to 141_goals_with_levels_again.csv, which no other runner does. That takes most of its time, so each
 * piece can be measured by a command of its own first, with a file of its own if they run side by side.
 * Usage: node src/runners/addendum17.ts goals [seeds] [rundown or today] [levels, prices, cards or calendars] [file to write]
 *        node src/runners/addendum17.ts lab [seeds] [managers or prices] [file to write]
 *        node src/runners/addendum17.ts join [the folder with all ten files and nothing else. Their names start with rundown, today or lab]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toCsv } from './csv.ts';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import type { Lab, Table } from './lab.ts';
import { readCsv } from './addendum13.ts';
import { runCalendarGoals } from './calendar.ts';
import type { GoalPiece } from './calendar.ts';
import { moved } from './goals_again.ts';
import { bothFairs } from './goals_today.ts';
import { LAB_PIECES, WITH_LEVELS_AGAIN, runLevelsAgainLab } from './levels_again.ts';
import { partSeventeen } from './report_part17.ts';
import { checkCalendarTargets, checkLevelsAgainTargets } from './targets.ts';
import type { StartKind } from '../core/types.ts';

export const LATEST = { id: '141_goals_with_levels_again', title: 'The goals of Addenda 12 and 13 with the new level numbers, beside what they were', note: '"Before" is table 136 for the goals that speak of today\'s fair and table 126 for the others. The rows of targets.csv stay as they are.' };
/** One row for each older goal. `old` is the rows of tables 126 and 136 without their heads, the later one last. */
export function latestGoals(metrics: Record<string, number>, old: readonly (readonly string[])[]): Table {
  const was = new Map(old.map((r) => [r[0]!, r]));
  return { ...LATEST, columns: ['row it measures again', 'first measured as', 'goal', 'asked', 'before', 'now', 'before', 'now', 'moved by over a tenth of its value'], rows: checkCalendarTargets(metrics).map((t) => {
    const r = was.get(t.id); if (!r) throw new Error(`no row ${t.id} in table 126`);
    return [t.id, r[1]!, r[2]!, t.goal, r[5]!, t.measured, r[7]!, t.hit ? 'hit' : 'missed', moved(r[5]!, t.measured).join('; ')];
  }) };
}
const FIRST = '\n193a,', PART = '\n# Part 17.';
export function addToResults(lab: Lab, goals: Record<string, number>, out: URL): void {
  const targets = checkLevelsAgainTargets(lab.metrics), read = (name: string) => readFileSync(new URL(name, out), 'utf8');
  /** A file up to where this addendum begins, whether or not it is in there already. */
  const before = (text: string, mark: string) => (text.includes(mark) ? text.slice(0, text.indexOf(mark) + 1) : text);
  const old = before(read('targets.csv'), FIRST), rows = toCsv({ columns: ['id'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) });
  const again = latestGoals(goals, ['126_goals_with_full_stalls.csv', '136_todays_goals.csv'].flatMap((f) => readCsv(read(f)).slice(1))), row = `| 17. Overcharging and hard that bite again | 193 to 199 | ${targets.filter((t) => t.hit).length} of ${targets.length} |`;
  const report = before(read('REPORT.md'), PART)
    .replace('The report has sixteen parts.', 'The report has seventeen parts.').replace('Parts 2 to 16 are Addenda 2 to 16, each', 'Parts 2 to 17 are Addenda 2 to 17, each')
    .replace(/\n\| 17\. Overcharging and hard [^\n]*/, '').replace(/\n\| 16\. Restrooms and shade [^\n]*/, (line) => `${line}\n${row}`);
  for (const t of [...lab.tables, again]) writeFileSync(new URL(`${t.id}.csv`, out), toCsv(t));
  writeFileSync(new URL('targets.csv', out), old + rows.slice(rows.indexOf('\n') + 1));
  writeFileSync(new URL('REPORT.md', out), `${report.trimEnd()}\n\n${partSeventeen(lab, targets, again)}`);
  for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, a, b, c, d] = process.argv.slice(2);
  if (what === 'goals' && d) writeFileSync(d, JSON.stringify(runCalendarGoals(Number(a), WITH_LEVELS_AGAIN, [c as GoalPiece], b as StartKind)));
  else if (what === 'lab' && c) writeFileSync(c, JSON.stringify(runLevelsAgainLab(Number(a), [b as (typeof LAB_PIECES)[number]])));
  else if (what === 'join' && a) {
    const at = (start: string) => readdirSync(a).filter((f) => f.startsWith(start)).sort().map((f) => JSON.parse(readFileSync(`${a}/${f}`, 'utf8'))), labs = at('lab') as Lab[];
    addToResults({ tables: labs.flatMap((l) => l.tables).sort((x, y) => parseInt(x.id, 10) - parseInt(y.id, 10)), metrics: Object.assign({}, ...labs.map((l) => l.metrics)) }, bothFairs(Object.assign({}, ...at('rundown')), Object.assign({}, ...at('today'))), new URL('../../results/', import.meta.url));
  } else throw new Error('usage: addendum17.ts goals|lab|join, see the head of this file');
}
