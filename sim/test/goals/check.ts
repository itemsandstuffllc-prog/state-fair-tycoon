/**
 * One test per target of a part of the goals. A miss fails unless it is written up in KNOWN_MISSES, in which case it shows as "todo"
 * with its measured value. A known miss that starts passing also fails, so the list cannot go stale.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { GOAL_PARTS, playPart } from '../../src/runners/goal_parts.ts';
import { KNOWN_MISSES } from '../../src/runners/targets.ts';

const seeds = Number(process.env.TARGET_SEEDS ?? 500);
/** Plays and checks a part, by its id. */
export function checkPart(id: string | number): void {
  const part = GOAL_PARTS.find((p) => p.id === String(id));
  if (!part) throw new Error(`no part of the goals called ${id}`);
  const targets = part.check(playPart(part, seeds));
  if (process.env.GOALS_OUT) writeFileSync(process.env.GOALS_OUT, JSON.stringify(targets));
  for (const t of targets) {
    const known = KNOWN_MISSES[t.id];
    test(`target ${t.id}: ${t.name}`, known ? { todo: known } : {}, (ctx) => {
      ctx.diagnostic(`goal ${t.goal}; measured ${t.measured}`);
      assert.ok(t.hit, `MISSED: goal ${t.goal}, measured ${t.measured}`);
    });
    if (known) test(`target ${t.id} is still a known miss`, () => assert.ok(!t.hit, 'now hits: remove it from KNOWN_MISSES'));
  }
}
