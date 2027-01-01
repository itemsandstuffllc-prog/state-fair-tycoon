/** Runs every experiment, writes results/*.csv and results/REPORT.md. Usage: node src/runners/experiments.ts [seeds] */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { runLab } from './lab.ts';
import { toCsv as csv } from './csv.ts';
import { buildReport } from './report.ts';
import { allTargets } from './targets.ts';
import { readCsv } from './addendum13.ts';
import { todaysGoals } from './goals_today.ts';
import { LATEST } from './addendum17.ts';
import { PASSING_TABLE } from './addendum15.ts';
import { GOALS_TITLE, TWICE } from './goals_again.ts';
import type { Table } from './lab.ts';

const n = Number(process.argv[2] ?? 1000);
const out = new URL('../../results/', import.meta.url);
mkdirSync(out, { recursive: true });

const lab = runLab(n);
const targets = allTargets(lab.metrics);
for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), csv(t));
writeFileSync(new URL('targets.csv', out), csv({ columns: ['id', 'target', 'goal', 'measured', 'result', 'gap'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) }));
/** A table that is not made here: the older goals measured again, and the foot traffic from the map. What addendum14.ts and addendum15.ts left is put into the report as it is. */
const left = (about: Pick<Table, 'id' | 'title' | 'note'>): Table | undefined => { const file = new URL(`${about.id}.csv`, out), [columns, ...rows] = existsSync(file) ? readCsv(readFileSync(file, 'utf8')) : []; return columns && { ...about, columns, rows }; };
const again = left({ id: '116_goals_again', title: GOALS_TITLE, note: 'The rows of targets.csv stay as they are.' });
// The older goals that speak of today's fair, which addendum16.ts measured with its restrooms and shade counted.
const todays = left({ id: '136_todays_goals', title: '' });
writeFileSync(new URL('REPORT.md', out), buildReport(lab, targets, n, again, left(PASSING_TABLE), left(TWICE), todays && todaysGoals(todays.columns, todays.rows.map((r) => r.map(String))), left(LATEST)));
for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
console.log(`${lab.tables.length} tables from ${n} seeds written to results/`);
