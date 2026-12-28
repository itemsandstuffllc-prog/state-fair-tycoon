/** Rules from Addendum 6, part F5: shade. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { makeContext } from '../src/core/context.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { seekShade, shadePlan, shadeRelief } from '../src/core/shade.ts';
import { applyWorks } from '../src/core/site.ts';
import { fullToday } from '../src/runners/grounds.ts';
import { runDay, tweak } from '../src/runners/lab.ts';
import type { GroundsPart, Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const S = T.shade, SATURDAY = 10, NO_SHADE: GroundsPart[] = ['restrooms', 'chairlift', 'butter', 'dairy'];
const day = (w: Weather, shade: boolean, cooling = 0, seed = 1) => runDay(seed, tweak((p) => { p.cooling = Array(6).fill(cooling); }), makeContext(seed, 1, SATURDAY, w), fullToday(seed, undefined, shade ? true : NO_SHADE));

test('the park has by far the most shade and the most places, and half the places before its project', () => {
  assert.ok(S.value.every((v) => v >= 0 && v <= 1));
  assert.ok(S.value[3] >= 2 * Math.max(...S.value.slice(0, 3)) && S.places[3] >= 2 * Math.max(...S.places.slice(0, 3)));
  assert.equal(shadePlan({ projects: [], trees: [], year: 1 }).places[3], S.places[3] / 2);
  assert.deepEqual(shadePlan({ projects: ['park'], trees: [], year: 1 }).places, [...S.places]);
});

test('guests rest in their own zone first, then walk to spare places, and never more than there are', () => {
  const plan = shadePlan({ projects: ['park'], trees: [], year: 1 });
  for (const k of [0.1, 1, 3]) {
    const zone = [5_000 * k, 9_000 * k, 7_000 * k, 6_000 * k, 9_000, 1_000], before = sum(zone), rest = seekShade(plan, zone);
    near(sum(zone), before);
    rest.forEach((n, z) => assert.ok(n >= 0 && n <= plan.places[z]! + 1e-9 && n <= zone[z]! + 1e-9));
    near(sum(rest), Math.min(sum(plan.places), S.seek * 27_000 * k));
    assert.deepEqual(zone.slice(4), [9_000, 1_000]);
  }
});

test('shade only acts in the heat of a hot day', () => {
  for (const w of ['fine', 'normal', 'rain'] as Weather[]) {
    const { grounds: a, ...rest } = day(w, true), { grounds: b, ...same } = day(w, false);
    assert.deepEqual(rest, same);
    assert.equal(a!.shade!.restHours, 0);
    assert.equal(b!.shade, null);
  }
  assert.ok(day('hot', true).grounds!.shade!.restHours > 0);
});

test('shade eases the heat at no running cost, overlaps with cooling stations, and resting guests spend less', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const [none, shade, cool, both] = [day('hot', false, 0, seed), day('hot', true, 0, seed), day('hot', false, 1, seed), day('hot', true, 1, seed)];
    const exits = (d: typeof none) => d.grounds!.heatExits, saved = (d: typeof none) => exits(none) - exits(d);
    assert.ok(saved(shade) > 0 && saved(cool) > saved(shade) && saved(both) > saved(cool) && saved(both) < saved(shade) + saved(cool));
    assert.ok(shade.satisfactionLines.heat > none.satisfactionLines.heat);
    assert.equal(shade.coolingCost, 0);
    assert.ok(shade.grounds!.shade!.restSpend < shade.grounds!.shade!.otherSpend);
  }
  const plan = shadePlan({ projects: ['park'], trees: [], year: 1 });
  assert.ok(shadeRelief(plan, 3, 0.5) < shadeRelief(plan, 3, 0) && shadeRelief(plan, 3, 1) === 0);
});

test('trees: paid at once, nothing in the first season, then a little more each year until grown', () => {
  const s = { ...fullToday(1), cash: 100_000 }, a = applyWorks(s, { lots: 0, projects: [], plantTrees: 1 });
  assert.equal(100_000 - a.cash, S.trees.price);
  assert.deepEqual(a.trees, [{ zone: 1, planted: 2 }]);
  const places = (year: number) => shadePlan({ projects: ['park'], trees: a.trees, year }).places[1]! - S.places[1];
  assert.equal(places(2), 0);
  assert.equal(places(3), S.trees.places);
  assert.equal(places(2 + S.trees.seasons), S.trees.seasons * S.trees.places);
  assert.equal(places(30), S.trees.seasons * S.trees.places);
  // One planting a zone, outdoors only, and only with the money in hand.
  assert.equal(applyWorks({ ...s, trees: a.trees }, { lots: 0, projects: [], plantTrees: 1 }).cash, 100_000);
  assert.equal(applyWorks(s, { lots: 0, projects: [], plantTrees: 4 }).cash, 100_000);
  assert.equal(applyWorks({ ...s, cash: S.trees.price - 1 }, { lots: 0, projects: [], plantTrees: 1 }).trees.length, 0);
});

test('default settings plant nothing', () => assert.equal(defaultPolicy().newButterTheme, false));
