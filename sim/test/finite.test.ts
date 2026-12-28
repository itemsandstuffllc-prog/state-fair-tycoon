/** H0 of Addendum 7: no staff level, however low, may put a broken number into a result. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceHour, beginDay, dayOver, finishDay } from '../src/core/day.ts';
import { makeContext } from '../src/core/context.ts';
import { collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { simulateSeason } from '../src/core/season.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { notFinite } from '../src/runners/finite.ts';
import type { FairState, Policy, Weather } from '../src/core/types.ts';

const WEATHER: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];
const NOBODY: [string, (p: Policy) => void][] = [
  ['gate', (p) => { p.staff.gate = 0; }], ['sanitation', (p) => { p.staff.sanitation = 0; }], ['maintenance', (p) => { p.staff.maintenance = 0; }],
  ['day officers', (p) => { p.security.dayOfficers = 0; }], ['night officers', (p) => { p.security.night = [0, 0, 0, 0, 0, 0]; }],
  ['restroom attendants', (p) => { p.attendants = Array(12).fill(0); }], ['chairlift crew', (p) => { p.chairlift.crew = Array.from({ length: 12 }, () => [0, 0]); }],
  ['exit crew', (p) => { p.exitStaff = 0; p.show = 'fireworks'; p.showDays = [10]; }],
];
const plans: [string, (p: Policy) => void][] = [...NOBODY, ['everyone', (p) => { for (const [, f] of NOBODY) f(p); }]];
const starts: [string, (s: number) => FairState][] = [['today', (s) => newFair(s, 'today')], ['today, all on', (s) => newFair(s, 'today', true)], ['run-down', (s) => newFair(s)]];

test('no staff of any kind, in any weather: every number stays finite, hour by hour', () => {
  for (const [start, make] of starts) for (const [who, change] of plans) for (const w of WEATHER) for (const seed of [1, 2, 3]) {
    const s = make(seed), p = defaultPolicy(s.start); change(p);
    let d = beginDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(seed, 1, 10, w));
    while (!dayOver(d)) { d = advanceHour(d); assert.deepEqual(notFinite(d.now), [], `${start}, no ${who}, ${w}, hour ${d.now.hour}`); }
    assert.deepEqual(notFinite(finishDay(d)), [], `${start}, no ${who}, ${w}`);
  }
});

test('a storm season with nobody at the gate leaves the next season whole', () => {
  let storms = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const s = newFair(seed, 'today', true), p = defaultPolicy(); p.staff.gate = 0;
    const season = simulateSeason(s, p);
    if (season.days.some((d) => d.weather === 'storm')) storms++;
    const next = winter(collectLoan(s, season, p).state, season, p, []).state;
    assert.deepEqual(notFinite(season), []); assert.deepEqual(notFinite(next), []); assert.deepEqual(notFinite(simulateSeason(next, p)), []);
  }
  assert.ok(storms > 0);
});

test('an empty gate still counts as the worst line when guests arrive', () => {
  const s = newFair(1, 'today'), p = defaultPolicy(); p.staff.gate = 0;
  assert.equal(simulateSeason(s, p).days.find((d) => d.weather !== 'storm')!.satisfactionLines.gateQueue, -8);
});
