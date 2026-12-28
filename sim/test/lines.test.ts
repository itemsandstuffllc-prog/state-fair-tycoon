/** Rules from Addendum 5, part E2: ride capacity and lines. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { OHIO_RIDES, RIDES_PER_HOUR } from '../src/data/ohio_rides.ts';
import { makeContext } from '../src/core/context.ts';
import { linePlan, ridesPerDollar, serveRides } from '../src/core/lines.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { makeLineup, todayLineup } from '../src/core/rides.ts';
import { simulateSeason } from '../src/core/season.ts';
import { runDay, tweak } from '../src/runners/lab.ts';
import { linedToday, lostTo } from '../src/runners/lines.ts';
import type { FairState, Policy, Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const SATURDAY = 10;
const NOBODY = [0, 1, 2].map(() => [0, 1, 2].map(() => [0, 0, 0]));
const day = (seed: number, p: Policy, w: Weather, change?: (s: FairState) => void) => runDay(seed, p, makeContext(seed, 1, SATURDAY, w), linedToday(seed, change));

test('every ride has a capacity from its kind', () => {
  for (const r of OHIO_RIDES) assert.ok(RIDES_PER_HOUR[r[5]] > 0, r[0]);
  for (const r of [...todayLineup(), ...newFair(1).rides]) assert.ok(r.perHour > 0);
});

test('ride lines follow the newer systems and stay off in the neutral start', () => {
  assert.equal(newFair(1).rideLines, true);
  assert.equal(newFair(1, 'today', true).rideLines, true);
  const s = newFair(1, 'today');
  assert.equal(s.rideLines, false);
  for (const d of simulateSeason(s, defaultPolicy()).days) assert.ok(d.rideAttempts === 0 && lostTo(d) === 0 && d.satisfactionLines.rideQueue === 0 && d.rideOutages === 0);
});

test('a plan shares out each segment in full, and a wristband buys more rides', () => {
  for (const rides of [todayLineup(), makeLineup([45, 8, 2], 7)]) for (const seg of linePlan(rides).want) near(sum(seg.flat()), 1);
  assert.ok(T.prices.wristband / T.lines.wristbandRides < T.lines.payPerRide);
  assert.ok(ridesPerDollar(3) > ridesPerDollar(2), 'teens hold more wristbands than seniors');
});

test('an hour on the rides: nothing is lost or made up, and no ride goes past its capacity', () => {
  const plan = linePlan(todayLineup()), idle = plan.rides.map(() => 1), seats = sum(plan.rides.map((r) => r.perHour));
  for (const load of [0, 5_000, 20_000, 80_000]) {
    const wants = [0.4, 0.2, 0.02, 0.38].map((x) => [x * load, x * load]);
    const r = serveRides(plan, wants, NOBODY, idle, 1, true);
    near(r.dollars + sum(r.lost) + sum(r.line.flat().map((q) => q[1]!)), load);
    near(r.units, r.dollars);
    const riders = r.attempts * (load > 0 ? r.dollars / load : 0);
    assert.ok(riders <= seats * 1.2);
    r.waits.forEach((w) => assert.ok(w >= 0 && w <= Math.max(...T.lines.patience) + 1e-9));
    const last = serveRides(plan, wants, NOBODY, idle, 1, false);
    assert.equal(sum(last.line.flat(2)), 0, 'nobody waits past closing');
    near(last.dollars + sum(last.lost), load);
  }
});

test('broken rides take nobody, and guests with a choice leave the scarce rides to small children', () => {
  const plan = linePlan(todayLineup()), wants = [[4_000, 4_000], [2_000, 2_000], [200, 200], [4_000, 4_000]];
  const none = serveRides(plan, wants, NOBODY, plan.rides.map(() => 0), 1, true);
  assert.equal(none.dollars, 0);
  near(sum(none.lost), 10_200);
  // One small ride anyone may use, one big ride for the tall only. Room for everyone if the tall walk to the big one.
  const two = { want: [[[1, 0, 0], [0, 0, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, 0], [1, 0, 0]]], rides: [{ cls: 0, perHour: 100, admits: [true, true, true], frail: 1 }, { cls: 0, perHour: 100, admits: [false, false, true], frail: 1 }] };
  const kids = 99 / ridesPerDollar(0), tall = 99 / ridesPerDollar(1);
  near(sum(serveRides(two, [[kids, kids], [tall, tall]], NOBODY, [1, 1], 1, true).lost), 0);
});

test('a day keeps its ride books, and lines only ever take sales away', () => {
  for (const w of ['fine', 'normal', 'hot', 'rain', 'storm'] as Weather[]) for (let s = 1; s <= 12; s++) {
    const p = defaultPolicy(), on = day(s, p, w), off = runDay(s, p, makeContext(s, 1, SATURDAY, w), newFair(s, 'today', true, false, false));
    near(on.rides, sum(on.ridesHourly));
    assert.ok(on.rides <= off.rides + 1e-6);
    // Whatever is not sold was lost to a line. Trouble at night can differ between the two, so only quiet days add up exactly.
    if (on.incidents.length + off.incidents.length === 0) near(on.rides + lostTo(on), off.rides, 1e-6);
    for (const x of [...on.rideLost, ...on.rideWaits.flat(), ...on.smallWaits, on.rideAttempts, on.rideOutages]) assert.ok(Number.isFinite(x) && x >= 0);
    assert.ok(on.satisfactionLines.rideQueue <= 0 && on.satisfactionLines.rideQueue >= -T.lines.satisfaction[1]);
  }
});

test('mechanics: a bigger crew means fewer broken ride-hours, none means rides stay broken', () => {
  const broken = (level: number) => { let n = 0; for (let s = 1; s <= 30; s++) n += day(s, tweak((p) => { p.staff.maintenance = level; }), 'fine').rideOutages; return n; };
  const [none, one, two] = [broken(0), broken(1), broken(2)];
  assert.ok(none > one * 2 && one > two);
});

test('a bigger carnival contract shortens the lines', () => {
  const lost = (n: number) => { let x = 0; for (let s = 1; s <= 30; s++) { const d = day(s, defaultPolicy(), 'fine', (f) => { f.rides = makeLineup([Math.round(n * 0.44), Math.round(n * 0.25), Math.round(n * 0.31)], 7); }); x += lostTo(d) / (d.rides + lostTo(d)); } return x; };
  assert.ok(lost(26) > lost(40) && lost(40) > lost(55));
});
