/** The fingerprints that hold results against those of an older version of the code. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../src/bots.ts';
import { newFair } from '../src/core/offseason.ts';
import { simulateSeason } from '../src/core/season.ts';
import { fingerprint, sameFingerprint } from '../src/runners/fingerprint.ts';

const s = newFair(3), season = simulateSeason(s, BOTS.balanced.policy(s, null)), was = fingerprint(season), same = (x: unknown) => sameFingerprint(fingerprint(x), was);
/** The results with every number that is not whole changed by a share of itself, one up and the next down. */
function shaken(by: number): unknown { let i = 0; return JSON.parse(JSON.stringify(season), (_, x: unknown) => (typeof x === 'number' && !Number.isInteger(x) ? x * (1 + (i++ % 3 - 1) * by) : x)); }

test('a fingerprint does not see the last digits of a number, which differ between computers', () => {
  assert.ok(same(structuredClone(season))); assert.notDeepEqual(shaken(1e-13), JSON.parse(JSON.stringify(season))); assert.ok(same(shaken(1e-13)));
});
test('a fingerprint sees one value that moves, trades places, appears or goes', () => {
  assert.ok(!same({ ...season, net: season.net + 1 })); assert.ok(!same({ ...season, net: -season.net })); assert.ok(!same({ ...season, satisfaction: season.satisfaction + 0.001 }));
  assert.ok(!same({ ...season, more: 0 })); assert.ok(!same({ ...season, days: season.days.slice(1) })); assert.ok(!same({ ...season, days: season.days.with(0, season.days[1]!).with(1, season.days[0]!) }));
  const [first, ...rest] = season.days; assert.ok(!same({ ...season, days: [{ ...first!, weather: 'x' }, ...rest] })); assert.ok(!same({ ...season, days: [{ ...first!, gate: first!.gate + 0.01 }, ...rest] }));
});
