/** Rules from Addendum 6, part F1: restrooms. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { RESTROOMS_CLOSED, RESTROOM_BUILDINGS, RESTROOM_NEIGHBORS } from '../src/data/ohio_restrooms.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { accessibleUnits, afterMeals, closedRestrooms, freshRestrooms, portableRent, restroomHour, restroomPlan, restroomScore } from '../src/core/restrooms.ts';
import { simulateSeason } from '../src/core/season.ts';
import { applyWorks } from '../src/core/site.ts';
import { makeContext } from '../src/core/context.ts';
import { runDay, tweak } from '../src/runners/lab.ts';
import { fullToday } from '../src/runners/grounds.ts';
import type { Policy } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const R = T.restrooms, FIELD = R.fixtures * R.visitsPerFixture, SATURDAY = 10;
const plan = (p: Policy = defaultPolicy(), seed = 1) => restroomPlan(fullToday(seed), p);

test('the map has 23 buildings, 8 of them shut in the run-down fair, and neighbors go both ways', () => {
  assert.deepEqual(RESTROOM_BUILDINGS, [3, 0, 0, 3, 15, 2]);
  assert.equal(sum(RESTROOM_BUILDINGS), 23);
  assert.deepEqual(RESTROOMS_CLOSED, [1, 0, 0, 1, 5, 1]);
  assert.deepEqual(closedRestrooms(newFair(1)), RESTROOMS_CLOSED);
  assert.deepEqual(closedRestrooms(fullToday(1)), [0, 0, 0, 0, 0, 0]);
  RESTROOM_NEIGHBORS.forEach((near, z) => near.forEach((y) => assert.ok(RESTROOM_NEIGHBORS[y]!.includes(z) && y !== z)));
});

test('visit rates differ by the existing guest groups alone, and the youngest and oldest groups go most often', () => {
  assert.equal(R.visitsPerHour.length, T.segments.names.length);
  const [families, adults, seniors, teens] = R.visitsPerHour;
  assert.ok(families > adults && seniors > adults && families > teens && seniors > teens);
});

test('visits rise in the hour after each meal rush, and with evening beer', () => {
  assert.ok(afterMeals(4) > afterMeals(3) && afterMeals(4) > afterMeals(6));
  assert.ok(afterMeals(10) > afterMeals(9) && afterMeals(10) > afterMeals(12));
  assert.equal(afterMeals(0), 1);
  const visits = (cutoff: number) => runDay(1, tweak((p) => { p.beerCutoff = cutoff; }), makeContext(1, 1, SATURDAY, 'fine'), fullToday(1)).grounds!.restrooms!.visits;
  assert.ok(visits(13) > visits(9));
});

test('at least one portable unit in twenty in each zone is accessible, and it costs more', () => {
  for (const [n, a] of [[0, 0], [1, 1], [20, 1], [21, 2], [40, 2], [41, 3], [100, 5]] as const) assert.equal(accessibleUnits(n), a);
  for (let n = 1; n < 300; n++) assert.ok(accessibleUnits(n) / n >= R.accessibleShare);
  assert.ok(R.accessibleRent > R.unitRent);
  // By zone, not over the whole fair: two zones of ten need two, one zone of twenty needs one.
  near(portableRent(tweak((p) => { p.portables = [10, 10, 0, 0, 0, 0]; })) - portableRent(tweak((p) => { p.portables = [20, 0, 0, 0, 0, 0]; })), R.accessibleRent - R.unitRent);
});

test('an hour: own zone first, then the neighbors, then a line up to the tolerance, and nobody is lost or made up', () => {
  const one = (need: number[], p = plan(), open = true) => { const now = freshRestrooms(), home = restroomHour(p, now, need, 5, 1, open); return { now, home }; };
  const calm = one([FIELD, 0, 0, 0, 0, 0]);
  assert.ok(calm.now.waits.every((r) => r[5] === 0) && calm.now.pain === 0 && calm.home === 0);
  // Food Row has no building, so its guests walk next door and the walk counts.
  const walk = one([0, 500, 0, 0, 0, 0]);
  near(walk.now.waits[1]![5]!, R.walk);
  near(walk.now.pain, (500 * R.walk) / 60);
  near(walk.now.inBuildings, 500);
  // Far too many: capacity is used in full, some wait, some give up and some of those go home.
  const flood = one([0, 40_000, 0, 0, 0, 0]), served = flood.now.inBuildings + flood.now.inPortables, room = FIELD * (3 + 15);
  near(served, room);
  assert.ok(flood.now.waits[1]![5]! <= R.patience + R.walk + 1e-9 && flood.now.waits[1]![5]! > R.patience);
  near(flood.home, R.goHome * (40_000 - served - flood.now.line[1]!));
  assert.equal(sum(one([0, 40_000, 0, 0, 0, 0], plan(), false).now.line), 0);
  // A zone out of reach keeps its spare room.
  assert.ok(served < sum(plan().fixed));
});

test('portable units add room where they stand and count against condition however clean they are', () => {
  const p = plan(tweak((q) => { q.portables = [0, 50, 0, 0, 0, 0]; })), now = freshRestrooms();
  restroomHour(p, now, [0, 50 * R.visitsPerPortable, 0, 0, 0, 0], 5, 1, true);
  assert.equal(now.waits[1]![5], 0);
  near(now.inPortables, 50 * R.visitsPerPortable);
  assert.ok(now.dirt === 0 && restroomScore(now, 1000, 1).condition < -1);
});

test('condition falls with use, attendants bring it back, and both lines are capped', () => {
  const run = (level: number) => { const now = freshRestrooms(); for (let h = 0; h < 10; h++) restroomHour(plan(), now, [0, 0, 0, 0, 15 * FIELD, 0], h, level, true); return now; };
  const [none, half, full] = [run(0), run(0.5), run(1)];
  assert.ok(none.condition[4]! < half.condition[4]! + 1e-9 && half.dirt < none.dirt && full.dirt < half.dirt);
  const awful = { ...freshRestrooms(), pain: 1e9, dirt: 1e9, inBuildings: 1e9 };
  near(restroomScore(awful, 1, 5).lines, -R.lines[1]);
  near(restroomScore(awful, 1, 5).condition, -R.condition[1]);
  assert.ok(R.weight[0] === Math.max(...R.weight), 'families mind most');
});

test('attendants are paid by the day, and a day without any costs nothing', () => {
  const s = fullToday(2), p = tweak((q) => { q.attendants = [1, 0, 0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1]; }), days = simulateSeason(s, p).days.map((d) => d.grounds!.restrooms!.attendantCost);
  near(days[0]!, 23 * R.attendantsPerBuilding * T.staff.wage * T.staff.hoursPerDay);
  assert.equal(days[1], 0);
  near(days[2]!, days[0]! / 2);
});

test('winter work: closed buildings reopen, new ones stop at two a zone, and nothing is built on credit', () => {
  const s = { ...newFair(1), cash: 1_000_000 };
  const a = applyWorks(s, { lots: 0, projects: [], reopenRestrooms: [9, 9, 9, 9, 9, 9], buildRestrooms: [0, 5, 0, 0, 0, 0] });
  assert.deepEqual(a.restrooms, { open: [3, 2, 0, 3, 15, 2], built: [0, 2, 0, 0, 0, 0] });
  assert.equal(1_000_000 - a.cash, 8 * R.repair + 2 * R.build);
  assert.ok(R.build > 5 * R.repair);
  assert.deepEqual(applyWorks({ ...s, cash: R.repair * 2.5 }, { lots: 0, projects: [], reopenRestrooms: RESTROOMS_CLOSED.slice() }).restrooms.open, [3, 0, 0, 3, 10, 1]);
  assert.deepEqual(applyWorks({ ...s, parts: { ...s.parts, restrooms: false } }, { lots: 0, projects: [], reopenRestrooms: [1, 0, 0, 0, 0, 0] }).cash, 1_000_000);
});
