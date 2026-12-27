/**
 * One test per spec target. A miss fails unless it is written up in KNOWN_MISSES, in which case it shows as "todo"
 * with its measured value. A known miss that starts passing also fails, so the list cannot go stale.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { runLab } from '../src/runners/lab.ts';
import { KNOWN_MISSES, checkTargets } from '../src/runners/targets.ts';

const seeds = Number(process.env.TARGET_SEEDS ?? 500);
for (const t of checkTargets(runLab(seeds).metrics)) {
  const known = KNOWN_MISSES[t.id];
  test(`target ${t.id}: ${t.name}`, known ? { todo: known } : {}, (ctx) => {
    ctx.diagnostic(`goal ${t.goal}; measured ${t.measured}`);
    assert.ok(t.hit, `MISSED: goal ${t.goal}, measured ${t.measured}`);
  });
  if (known) test(`target ${t.id} is still a known miss`, () => assert.ok(!t.hit, 'now hits: remove it from KNOWN_MISSES'));
}
