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
  const parts = GOAL_PARTS.map(goalsOf), by = (id: string) => parts.flatMap((p, i) => p.filter((t) => t.id === id).map(() => GOAL_PARTS[i]!.id));
  for (const [id] of rows) assert.equal(by(id!).length, 1, `row ${id} is checked by ${by(id!).length === 0 ? 'no part' : `parts ${by(id!).join(' and ')}`}`);
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length); assert.deepEqual(parts.flat(), rows.map(([id, name, goal]) => ({ id, name, goal })));
  for (const id of Object.keys(KNOWN_MISSES)) assert.equal(by(id).length, 1, `known miss ${id}`);
});
test('every part has a file that plays it, and only that one, and a command of its own', () => {
  const dir = new URL('./goals/', import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith('.test.ts')).sort(), { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { scripts: Record<string, string> };
  const ids = GOAL_PARTS.map((p) => p.id); assert.equal(new Set(ids).size, ids.length); assert.deepEqual(files, ids.map((id) => `part${id}.test.ts`).sort());
  for (const id of ids) { assert.deepEqual([...readFileSync(new URL(`part${id}.test.ts`, dir), 'utf8').matchAll(/checkPart\(([^)]*)\)/g)].map((m) => m[1]!.replaceAll("'", '')), [id]); assert.ok(scripts[`goals:${id}`]?.endsWith(` test/goals/part${id}.test.ts`)); assert.ok(scripts.test!.includes(`npm run goals:${id}`)); }
  assert.deepEqual(Object.keys(scripts).filter((k) => k.startsWith('goals:')).sort(), ids.map((id) => `goals:${id}`).sort());
});
