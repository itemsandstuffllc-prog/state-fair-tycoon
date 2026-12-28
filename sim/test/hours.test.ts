/** Rules from Addendum 5, part E1: a day played hour by hour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { ACTS } from '../src/data/acts.ts';
import { makeContext } from '../src/core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay, simulateDay } from '../src/core/day.ts';
import type { DayState, HourChange } from '../src/core/day.ts';
import { isDealDay } from '../src/core/events.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { tweak } from '../src/runners/lab.ts';
import type { FairState, Policy, Weather } from '../src/core/types.ts';

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const SATURDAY = 10, NIGHT = T.calendar.nightStart, H = T.calendar.hours;
const WEATHER: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];
const open = (seed: number, p: Policy, day: number, w: Weather, state: FairState = newFair(seed, 'today')): DayState =>
  beginDay(state, p, foodMarkets(state, p, isDealDay(p, day)), parcelEffects(state), makeContext(seed, 1, day, w));
/** Plays a day out, with one change made at the top of one hour. */
const play = (d: DayState, at = -1, change?: HourChange) => {
  let day = d;
  while (!dayOver(day)) day = advanceHour(day, day.now.hour === at ? change : undefined);
  return finishDay(day);
};
/** Settings that switch on every branch of the day. */
const busy = tweak((p) => {
  p.calendar = ['kids', 'sensory', 'cause', 'charity', 'veterans', 'family', 'senior', 'freeMorning', 'college', 'charity', 'seniorMorning', null];
  p.dealDays = [1, 8, 10]; p.show = 'fireworks'; p.showDays = [2, 3, 9, 10]; p.parkAndRide = Array(12).fill(1);
  p.cooling = [1, 1, 1, 0, 0, 0]; p.ownStands = 2; p.chaperone = true; p.security.night = [2, 2, 2, 2, 2, 2];
  p.bill = ACTS.filter((_, i) => i % 2 === 0).map((a) => ({ act: a.id, price: a.price }));
});

test('stepping with no changes, through a saved copy each hour, equals the whole day', () => {
  for (const make of [(s: number) => newFair(s, 'today'), (s: number) => newFair(s, 'today', true), (s: number) => newFair(s)]) for (const p of [defaultPolicy(), busy]) {
    for (let seed = 1; seed <= 10; seed++) {
      const state = make(seed), day = seed % 12, w = WEATHER[seed % 5]!, market = foodMarkets(state, p, isDealDay(p, day)), e = parcelEffects(state), ctx = makeContext(seed, 1, day, w);
      let d = beginDay(state, p, market, e, ctx);
      while (!dayOver(d)) d = advanceHour(JSON.parse(JSON.stringify(d)) as DayState, {});
      assert.deepStrictEqual(finishDay(d), simulateDay(state, p, market, e, ctx));
    }
  }
});

test('a season played day by day and hour by hour equals the whole season', () => {
  for (let seed = 1; seed <= 6; seed++) for (const p of [defaultPolicy('rundown'), busy]) {
    const state = newFair(seed);
    let season = beginSeason(state, p);
    while (season.days.length < season.contexts.length) {
      let day = openDay(state, p, season);
      while (!dayOver(day)) day = advanceHour(day);
      season = closeDay(JSON.parse(JSON.stringify(season)), day);
    }
    assert.deepStrictEqual(finishSeason(state, p, season), simulateSeason(state, p));
  }
});

test('a step leaves the day it was given alone, so an earlier hour can be replayed', () => {
  let d = open(3, busy, SATURDAY, 'fine');
  for (let i = 0; i < 10; i++) d = advanceHour(d);
  const saved = structuredClone(d);
  const a = play(d), b = play(d, 10, { closeHour: 11 });
  assert.deepStrictEqual(d, saved);
  assert.deepStrictEqual(play(saved), a);
  assert.notDeepEqual(a, b);
});

test('a day cannot be finished early or stepped past its end', () => {
  const d = open(1, defaultPolicy(), 6, 'normal');
  assert.throws(() => finishDay(d), /not over/);
  let done = d;
  while (!dayOver(done)) done = advanceHour(done);
  assert.throws(() => advanceHour(done), /every hour/);
});

test('officers sent in during the evening calm it and are paid by the hour', () => {
  const bare = tweak((p) => { p.security.night = [0, 0, 0, 0, 0, 0]; });
  const more = [20, 25, 40, 15, 15, 20], at = NIGHT + 1;
  let calmer = 0, before = 0;
  for (let s = 1; s <= 40; s++) {
    const d = open(s, bare, SATURDAY, 'fine'), a = play(d), b = play(d, at, { officers: more });
    before += a.lateTension; calmer += b.lateTension;
    assert.ok(b.incidents.length <= a.incidents.length);
    if (!a.incidents.concat(b.incidents).some((i) => i.kind === 'panic')) assert.ok(Math.abs(b.securityCost - a.securityCost - T.security.hourlyRate * sum(more) * (H - at)) < 1e-6);
  }
  assert.ok(calmer < before * 0.7);
  // Officers named in the afternoon are neither paid nor counted until 18:00.
  const d = open(1, bare, SATURDAY, 'fine');
  assert.deepStrictEqual(play(d, 2, { officers: more }), play(d, NIGHT, { officers: more }));
});

test('moving staff helps one department at the cost of the other', () => {
  const lean = tweak((p) => { p.staff = { gate: 1.4, sanitation: 0.6, maintenance: 1 }; });
  const d = open(2, lean, SATURDAY, 'fine'), a = play(d), b = play(d, 6, { moveStaff: [{ from: 'gate', to: 'sanitation', people: 100 }] });
  assert.ok(b.satisfactionLines.litter > a.satisfactionLines.litter);
  const moved = advanceHour(d, { moveStaff: [{ from: 'gate', to: 'sanitation', people: 1e6 }] }).now.staff;
  assert.equal(moved.gate, 0);
  assert.ok(Math.abs(moved.gate * T.staff.gate + moved.sanitation * T.staff.sanitation - 1.4 * T.staff.gate - 0.6 * T.staff.sanitation) < 1e-9);
});

test('buses called in the morning bring more guests than buses called at dusk, and cost more', () => {
  const d = open(4, defaultPolicy(), SATURDAY, 'fine'), none = play(d), early = play(d, 1, { parkAndRide: 1 }), late = play(d, 9, { parkAndRide: 1 });
  assert.ok(early.visitors > late.visitors && late.visitors > none.visitors);
  assert.ok(early.busCost > late.busCost && late.busCost > none.busCost);
  // At opening it is the same as planning the lot.
  const planned = play(open(4, tweak((p) => { p.parkAndRide = Array(12).fill(1); }), SATURDAY, 'fine')), first = play(d, 0, { parkAndRide: 1 });
  for (const k of ['visitors', 'busCost', 'busRiders', 'gate', 'parking', 'satisfaction'] as const) assert.ok(Math.abs(first[k] - planned[k]) < 1e-6 * Math.max(1, planned[k]), k);
});

test('a cool room opened at noon eases a hot day and is charged for the hours left', () => {
  const d = open(5, defaultPolicy(), SATURDAY, 'hot'), a = play(d), b = play(d, 3, { openCoolRooms: [1, 2] });
  assert.ok(b.heatEvents < a.heatEvents && b.satisfactionLines.heat > a.satisfactionLines.heat);
  assert.ok(Math.abs(b.coolingCost - (2 * T.cooling.dailyCost * (H - 3)) / H) < 1e-9);
});

test('closing a zone or the grounds early costs sales and ends trouble there', () => {
  const bare = tweak((p) => { p.security.night = [0, 0, 0, 0, 0, 0]; p.show = 'fireworks'; p.showDays = [SATURDAY]; });
  let lost = 0;
  for (let s = 1; s <= 10; s++) {
    const d = open(s, bare, SATURDAY, 'fine'), plain = play(d);
    const zone = play(d, NIGHT + 2, { closeZones: [2] }), all = play(d, NIGHT + 2, { closeHour: NIGHT + 3 });
    lost += plain.rides - zone.rides;
    assert.ok(zone.incidents.every((i) => i.zone !== 2 || i.hour < NIGHT + 2));
    assert.equal(sum(zone.ridesHourly.slice(NIGHT + 2)), 0);
    assert.equal(sum(all.hourlyCrowd.slice(NIGHT + 3)), 0);
    assert.equal(all.show, 'cancelled');
    assert.ok(all.complaints > 0 && all.securityCost <= plain.securityCost);
    for (const r of [zone, all]) for (const x of [...r.bySegment, ...r.hourlyCrowd, ...r.food.flat(), r.gate, r.rides, r.satisfaction]) assert.ok(Number.isFinite(x) && x >= 0);
  }
  assert.ok(lost > 0);
  // Closing every zone closes the fair.
  assert.equal(sum(play(open(1, bare, SATURDAY, 'fine'), 5, { closeZones: [0, 1, 2, 3, 4, 5] }).hourlyCrowd.slice(5)), 0);
});
