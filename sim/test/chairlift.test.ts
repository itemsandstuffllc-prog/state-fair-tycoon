/** Rules from Addendum 6, part F2: chairlift crews. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { canRun, crewShare, freshLift, liftHour, liftPlan, liftResponse, roundShare } from '../src/core/chairlift.ts';
import { makeContext } from '../src/core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay } from '../src/core/day.ts';
import type { HourChange } from '../src/core/day.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { fullToday } from '../src/runners/grounds.ts';
import { runDay, tweak } from '../src/runners/lab.ts';
import type { FairState, Policy, Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const C = T.chairlift, SATURDAY = 10, plan = liftPlan(fullToday(1), defaultPolicy());
const lift = (seed: number, p: Policy, w: Weather = 'fine', s: FairState = fullToday(seed)) => runDay(seed, p, makeContext(seed, 1, SATURDAY, w), s);
const crewed = (a: number, b = a) => tweak((p) => { p.chairlift.crew = Array.from({ length: 12 }, () => [a, b]); });

test('each attendant short of five lowers a station, and with fewer than two at either end nothing runs', () => {
  assert.equal(crewShare(5), 1);
  assert.equal(crewShare(9), 1);
  for (let n = 2; n <= 5; n++) assert.ok(crewShare(n) > crewShare(n - 1));
  assert.ok(canRun([2, 2]) && !canRun([5, 1]) && !canRun([0, 5]));
  const d = lift(1, crewed(5, 1)).grounds!.chairlift!;
  assert.ok(d.sales === 0 && d.rides === 0 && d.lost > 0 && d.crewCost > 0);
});

test('an hour: no more riders than chairs, the rest wait up to the tolerance or give up, and no sale is lost or made up', () => {
  for (const crowd of [1_000, 30_000, 200_000]) for (const crew of [2, 3, 5]) {
    const now = freshLift([crew, crew]);
    liftHour(plan, now, crowd, 5, 'normal', false, true);
    const wanted = crowd * C.perGuestHour, share = roundShare(plan.oneWay, plan.roundTrip), waiting = now.line.flat();
    near(now.sales + now.lost + (waiting[0]! + waiting[2]!) * plan.oneWay + (waiting[1]! + waiting[3]!) * plan.roundTrip, wanted * ((1 - share) * plan.oneWay + share * plan.roundTrip));
    assert.ok(now.rides <= 2 * C.capacity * crewShare(crew) + 1e-9 && now.waits[5]! <= C.patience + 1e-9);
    const last = freshLift([crew, crew]);
    liftHour(plan, last, crowd, 5, 'normal', false, false);
    assert.equal(last.line.flat().reduce((a, b) => a + b, 0), 0);
  }
});

test('riders on a round trip have paid and board first on the way back', () => {
  const now = freshLift([5, 5]);
  now.back = [C.capacity, 0];
  liftHour(plan, now, 200_000, 5, 'normal', false, true);
  assert.ok(now.back[1] === 0, 'nobody could start at the full station, so nobody is due at the other');
  near(now.rides, 2 * C.capacity);
  near(now.tickets, C.capacity);
});

test('tickets: a dearer ticket sells fewer, and nobody buys a round trip that costs as much as two rides', () => {
  assert.equal(liftResponse(5, 5), 1);
  assert.ok(liftResponse(8, 5) < 1 && liftResponse(2, 5) > 1);
  near(roundShare(C.oneWay, C.roundTrip), C.roundShare);
  assert.equal(roundShare(5, 10), 0);
  assert.ok(roundShare(5, 6) > roundShare(5, 8));
});

test('weather and condition: none in a storm, little in rain, and less of both before the overhaul', () => {
  const now = freshLift([5, 5]);
  liftHour(plan, now, 50_000, 5, 'storm', true, true);
  assert.ok(now.sales === 0 && now.lost === 0 && now.crewCost > 0);
  assert.ok(lift(1, defaultPolicy(), 'rain').grounds!.chairlift!.sales < 0.6 * lift(1, defaultPolicy(), 'fine').grounds!.chairlift!.sales);
  const worn = liftPlan(newFair(1), defaultPolicy()), mended = liftPlan({ projects: ['chairlift'] }, defaultPolicy());
  assert.ok(worn.capacity < mended.capacity && worn.demand < mended.demand);
  assert.deepEqual(mended, plan);
});

test('it is apart from the carnival: the wristband does not change it and it does not change the rides', () => {
  const a = lift(3, defaultPolicy()), b = lift(3, tweak((p) => { p.wristband = 60; })), c = lift(3, tweak((p) => { p.chairlift.oneWay = 9; p.chairlift.roundTrip = 15; }));
  near(a.grounds!.chairlift!.sales, b.grounds!.chairlift!.sales, 0.02);
  assert.equal(a.rides, c.rides);
  assert.notEqual(a.grounds!.chairlift!.sales, c.grounds!.chairlift!.sales);
  // Its line adds to the existing ride line score.
  assert.ok(lift(3, crewed(2)).satisfactionLines.rideQueue < a.satisfactionLines.rideQueue);
});

test('the crew can be changed between hours and is paid by the hour', () => {
  const s = fullToday(4), p = crewed(3), start = beginDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(4, 1, SATURDAY, 'fine'));
  const play = (change?: HourChange) => { let d = start; while (!dayOver(d)) d = advanceHour(d, d.now.hour === 6 ? change : undefined); return finishDay(d).grounds!.chairlift!; };
  const a = play(), b = play({ chairliftCrew: [5, 5] }), hours = C.lastHour;
  near(a.crewCost, 6 * hours * T.staff.wage);
  near(b.crewCost, (6 * 6 + 10 * (hours - 6)) * T.staff.wage);
  assert.ok(b.sales > a.sales);
  assert.throws(() => advanceHour(start, { chairliftCrew: [-1, 5] }), /chairliftCrew/);
});
