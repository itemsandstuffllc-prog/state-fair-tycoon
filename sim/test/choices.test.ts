/** H7 to H9 of Addendum 7: hall booths that follow the crowd, a price for the bigger carnivals, and cooling stations with a limit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { makeContext } from '../src/core/context.ts';
import { simulateDay } from '../src/core/day.ts';
import { bestMix, hallDay, hallEffect } from '../src/core/halls.ts';
import { newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { nextContract } from '../src/core/rides.ts';
import { simulateSeason } from '../src/core/season.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import type { BalanceSwitch, FairState, Policy, Weather } from '../src/core/types.ts';

const today = (s: number, ...on: BalanceSwitch[]): FairState => newFair(s, 'today', true, true, true, on);
const play = (f: FairState, p: Policy, w: Weather, day = 10) => simulateDay(f, p, foodMarkets(f, p), parcelEffects(f), makeContext(f.seed, 1, day, w));
const USUAL = T.segments.share, FAMILIES = [0.65, 0.2, 0.05, 0.1], SENIORS = [0.25, 0.33, 0.34, 0.08];

test('hallsByCrowd: families, seniors and rain each want a different hall', () => {
  const mixes = [bestMix(220, FAMILIES, 'fine'), bestMix(220, SENIORS, 'fine'), bestMix(220, USUAL, 'rain')];
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.notDeepEqual(mixes[i], mixes[j]);
  // Each is the best of the three for its own crowd.
  const cases = [[FAMILIES, 'fine'], [SENIORS, 'fine'], [USUAL, 'rain']] as const;
  cases.forEach(([crowd, w], i) => mixes.forEach((m, j) => { if (i !== j) assert.ok(hallDay(mixes[i]!, crowd, w) > hallDay(m, crowd, w), `${i} ${j}`); }));
});
test('hallsByCrowd: the default mix in a full hall is neutral for any crowd, and saturation costs the same for every category', () => {
  for (const crowd of [USUAL, FAMILIES, SENIORS]) for (const w of ['fine', 'rain'] as const) assert.ok(Math.abs(hallDay(T.halls.todayMix, crowd, w)) < 1e-9);
  assert.equal(new Set(T.halls.categories.map((c) => c.saturation)).size, 1);
  assert.ok(T.halls.crowd.every((c) => c.likes.length === T.segments.names.length));
});
test('hallsByCrowd: at today\'s crowd each category is liked about as much as before', () => {
  const w = T.segments.zoneDay.map((z, s) => z[4]! * USUAL[s]!), all = w.reduce((a, b) => a + b, 0);
  T.halls.crowd.forEach((c, i) => assert.ok(Math.abs(c.likes.reduce<number>((a, x, s) => a + (x * w[s]!) / all, 0) - T.halls.categories[i]!.appeal) < 0.05, T.halls.categories[i]!.id));
});
test('hallsByCrowd: off, the day uses the old score; on, only the halls line moves', () => {
  const booths = bestMix(220, FAMILIES, 'fine'), a = play({ ...today(1), booths }, defaultPolicy(), 'fine'), b = play({ ...today(1, 'hallsByCrowd'), booths }, defaultPolicy(), 'fine');
  assert.ok(Math.abs(a.satisfactionLines.halls - hallEffect({ ...today(1), booths }).perIndoor * a.indoorShare) < 1e-9);
  assert.notEqual(a.satisfactionLines.halls, b.satisfactionLines.halls);
  assert.deepEqual({ ...a.satisfactionLines, halls: 0 }, { ...b.satisfactionLines, halls: 0 }); assert.equal(a.visitors, b.visitors);
});

test('carnivalGuarantee: each contract has its yearly price, and only with the switch on', () => {
  for (const carnival of [0, 1, 2]) {
    const cost = (on: BalanceSwitch[]) => simulateSeason({ ...today(1, ...on), carnival }, defaultPolicy()).costs.carnival;
    assert.equal(cost([]), 0); assert.equal(cost(['carnivalGuarantee']), T.balance.carnival.guarantee[carnival as 0]);
  }
  assert.equal(simulateSeason(newFair(1, 'today', false, false, false, ['carnivalGuarantee']), defaultPolicy()).costs.carnival, 0);
});
test('carnivalGuarantee: a poor season or a smaller request steps the contract down, and the rides go with it', () => {
  const on = today(1, 'carnivalGuarantee'), off = today(1), ask = (carnival: number): Policy => ({ ...defaultPolicy(), carnival });
  const wanted = T.rides.contracts[2].crowd, poor = wanted * T.balance.carnival.keep - 0.01;
  assert.equal(nextContract(on, ask(2), wanted), 2); assert.equal(nextContract(on, ask(2), wanted * T.balance.carnival.keep), 2);
  assert.equal(nextContract(on, ask(2), poor), 1); assert.equal(nextContract(off, ask(2), poor), 2);
  assert.equal(nextContract(on, ask(0), 1), 1); assert.equal(nextContract(off, ask(0), 1), 2);
  assert.equal(nextContract({ ...on, carnival: 0 }, ask(2), 0.1), 0);
  const season = { ...simulateSeason(on, ask(2)), visitors: poor * T.starts.todayVisitors };
  assert.equal(winter(on, season, ask(2), []).state.rides.length, T.rides.contracts[1].rides);
  assert.equal(winter(off, season, ask(2), []).state.rides.length, T.rides.contracts[2].rides);
});

test('coolingCapacity: a large zone wants a second station, a small one does not, and each needs staff', () => {
  const heat = (f: FairState, n: number) => play(f, { ...defaultPolicy(f.start), cooling: [n, n, n, n, 0, 0] }, 'hot', f.start === 'today' ? 10 : 6).satisfactionLines.heat;
  const second = (f: FairState) => heat(f, 2) - heat(f, 1);
  const small = (...on: BalanceSwitch[]) => newFair(1, 'rundown', true, true, true, on);
  assert.ok(second(today(1, 'coolingCapacity')) > 0.6); assert.ok(second(small('coolingCapacity')) < 0.3);
  const cost = (f: FairState, w: Weather) => play(f, { ...defaultPolicy(), cooling: [1, 1, 0, 0, 0, 0] }, w).coolingCost;
  assert.ok(Math.abs(cost(today(1, 'coolingCapacity'), 'hot') - cost(today(1), 'hot') - 2 * T.balance.cooling.staff * T.staff.wage * T.staff.hoursPerDay) < 1e-6);
  assert.equal(cost(today(1, 'coolingCapacity'), 'fine'), 0);
});
