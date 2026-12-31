/** The long test of the goals is in parts, see src/runners/goal_parts.ts. This one is fast, plays nothing, and sees to it that no goal falls between them or is in two. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readCsv } from '../src/runners/addendum13.ts';
import { AGAIN_MARK } from '../src/runners/calendar.ts';
import { GOAL_PARTS } from '../src/runners/goal_parts.ts';
import type { GoalPart } from '../src/runners/goal_parts.ts';
import { KNOWN_MISSES, checkLevelTargets } from '../src/runners/targets.ts';

const rows = readCsv(readFileSync(new URL('../results/targets.csv', import.meta.url), 'utf8')).slice(1);
/** The goals a part checks, found by handing it made-up numbers. Only the measured values depend on them. */
function goalsOf(part: GoalPart): { id: string; name: string; goal: string }[] {
  const asked = new Set<string>(), any = (own: Record<string, number>) => new Proxy(own, { get: (o, k) => (typeof k === 'string' ? (asked.add(k), o[k] ?? 1) : undefined) });
  // Addendum 13 picks the numbers of Addendum 12 out by their mark, so those have to be there by name.
  checkLevelTargets(any({}));
  return part.check(any(Object.fromEntries([...asked].map((k) => [`${AGAIN_MARK}${k}`, 1])))).map(({ id, name, goal }) => ({ id, name, goal }));
}

test('every row of targets.csv is checked by one part of the goals and by no other, by the same name and the same goal, in the same order', () => {
  const parts = GOAL_PARTS.map(goalsOf), by = (id: string) => parts.flatMap((p, i) => p.filter((t) => t.id === id).map(() => i + 1));
  for (const [id] of rows) assert.equal(by(id!).length, 1, `row ${id} is checked by ${by(id!).length === 0 ? 'no part' : `parts ${by(id!).join(' and ')}`}`);
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length); assert.deepEqual(parts.flat(), rows.map(([id, name, goal]) => ({ id, name, goal })));
  for (const id of Object.keys(KNOWN_MISSES)) assert.equal(by(id).length, 1, `known miss ${id}`);
});
test('every part has a file that plays it, and only that one, and a command of its own', () => {
  const dir = new URL('./goals/', import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith('.test.ts')).sort(), { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { scripts: Record<string, string> };
  assert.deepEqual(files, GOAL_PARTS.map((_, i) => `part${i + 1}.test.ts`));
  files.forEach((f, i) => { assert.deepEqual([...readFileSync(new URL(f, dir), 'utf8').matchAll(/checkPart\((\d+)\)/g)].map((m) => Number(m[1])), [i + 1]); assert.ok(scripts[`goals:${i + 1}`]?.endsWith(` test/goals/${f}`)); });
  assert.deepEqual(Object.keys(scripts).filter((k) => k.startsWith('goals:')), files.map((_, i) => `goals:${i + 1}`));
});
