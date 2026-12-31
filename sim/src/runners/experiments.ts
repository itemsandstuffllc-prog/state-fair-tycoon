/** Runs every experiment, writes results/*.csv and results/REPORT.md. Usage: node src/runners/experiments.ts [seeds] */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { runLab } from './lab.ts';
import { toCsv as csv } from './csv.ts';
import { buildReport } from './report.ts';
import { allTargets } from './targets.ts';
import { readCsv } from './addendum13.ts';

const n = Number(process.argv[2] ?? 1000);
const out = new URL('../../results/', import.meta.url);
mkdirSync(out, { recursive: true });

const lab = runLab(n);
const targets = allTargets(lab.metrics);
for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), csv(t));
writeFileSync(new URL('targets.csv', out), csv({ columns: ['id', 'target', 'goal', 'measured', 'result', 'gap'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) }));
// The older goals measured again with the game stalls are not played here. The table of them that addendum14.ts left is put into the report as it is.
const file = new URL('116_goals_again.csv', out), [columns, ...rows] = existsSync(file) ? readCsv(readFileSync(file, 'utf8')) : [];
const again = columns && { id: '116_goals_again', title: 'The goals of Addenda 12 and 13 with the game stalls, beside what they were', columns, rows, note: 'The rows of targets.csv stay as they are.' };
writeFileSync(new URL('REPORT.md', out), buildReport(lab, targets, n, again));
for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
console.log(`${lab.tables.length} tables from ${n} seeds written to results/`);
