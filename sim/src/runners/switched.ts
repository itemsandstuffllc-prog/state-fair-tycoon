/**
 * Runs every experiment from before Addendum 7 with some balance switches on and checks every target, to see which ones a switch breaks.
 * Usage: node src/runners/switched.ts <switches, off, five or all> [seeds]. For example: node src/runners/switched.ts costCurve,stormClause 300
 * Writes results/switches/<name>.csv. The ordinary results are left alone.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ALL_SWITCHES, SWITCHES, TOP_FIVE, TRIAL_SWITCHES } from '../core/balance.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { AnySwitch } from '../core/types.ts';
import { toCsv } from './csv.ts';
import { runLab } from './lab.ts';
import { allTargets } from './targets.ts';

const name = process.argv[2] ?? 'off', n = Number(process.argv[3] ?? 300);
const on = name === 'off' ? [] : name === 'five' ? TOP_FIVE : name === 'all' ? SWITCHES : (name.split(',') as AnySwitch[]);
const known: readonly AnySwitch[] = [...ALL_SWITCHES, ...TRIAL_SWITCHES];
for (const k of on) if (!known.includes(k)) throw new Error(`no switch called ${k}. There are: ${known.join(', ')}`);
// Every new fair in this process starts with these.
(T.balance as { on: readonly AnySwitch[] }).on = on;

const targets = allTargets(runLab(n, false).metrics);
const out = new URL('../../results/switches/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL(`${name}.csv`, out), toCsv({ columns: ['id', 'target', 'goal', 'measured', 'result', 'gap'], rows: targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed', t.gap]) }));
for (const t of targets.filter((x) => !x.hit)) console.log(`MISSED ${t.id} ${t.name}: goal ${t.goal}, measured ${t.measured}`);
console.log(`${name}: ${targets.filter((t) => t.hit).length} of ${targets.length} targets hit with ${n} seeds`);
