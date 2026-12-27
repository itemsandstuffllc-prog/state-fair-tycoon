/** Runs every experiment, writes results/*.csv and results/REPORT.md. Usage: node src/runners/experiments.ts [seeds] */
import { mkdirSync, writeFileSync } from 'node:fs';
import { runLab } from './lab.ts';
import type { Table } from './lab.ts';
import { buildReport } from './report.ts';
import { checkTargets } from './targets.ts';

const n = Number(process.argv[2] ?? 1000);
const out = new URL('../../results/', import.meta.url);
mkdirSync(out, { recursive: true });
const csv = (t: Pick<Table, 'columns' | 'rows'>) => [t.columns, ...t.rows]
  .map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replaceAll('"', '""')}"` : c)).join(',')).join('\n') + '\n';

const lab = runLab(n);
const targets = checkTargets(lab.metrics);
for (const t of lab.tables) writeFileSync(new URL(`${t.id}.csv`, out), csv(t));
writeFileSync(new URL('targets.csv', out), csv({ columns: ['id', 'target', 'goal', 'measured', 'result', 'gap'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) }));
writeFileSync(new URL('REPORT.md', out), buildReport(lab, targets, n));
for (const t of targets) console.log(`${t.hit ? 'hit   ' : 'MISSED'} ${t.id.padEnd(4)} ${t.name}: ${t.measured}`);
console.log(`${lab.tables.length} tables from ${n} seeds written to results/`);
