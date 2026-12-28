/** Addendum 6 as a whole: the switches, the books, and stepped days with every part on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, THEME_BOTS } from '../src/bots.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import { makeContext } from '../src/core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay, simulateDay } from '../src/core/day.ts';
import type { DayState } from '../src/core/day.ts';
import { PARTS, someParts } from '../src/core/grounds.ts';
import { collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { portableRent } from '../src/core/restrooms.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { applyWorks } from '../src/core/site.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { fullToday } from '../src/runners/grounds.ts';
import { addendumFive } from '../src/runners/earlier.ts';
import type { FairState, Policy, Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const WEATHER: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];
const busy = (p: Policy): Policy => ({
  ...p, portables: [12, 4, 30, 20, 0, 41], attendants: [1, 0, 0.5, 1, 2, 1, 1, 0, 1, 1, 0.5, 1], chairlift: { oneWay: 6, roundTrip: 9, crew: Array.from({ length: 12 }, (_, d) => [d % 6, 4]) },
  newButterTheme: true, dairy: { open: true, price: 0.5 }, cooling: [1, 1, 1, 0, 0, 0], sponsorAssets: [...p.sponsorAssets, 'butter'], ownStands: 2, show: 'fireworks', showDays: [2, 3, 9, 10], calendar: ['kids', null, null, null, null, 'family', null, null, 'college', null, null, null],
});
const starts: ((s: number) => FairState)[] = [(s) => fullToday(s), (s) => newFair(s)];

test('the parts follow the newer systems, and each has its own switch', () => {
  for (const k of PARTS) assert.ok(newFair(1).parts[k] && newFair(1, 'today', true).parts[k] && !newFair(1, 'today').parts[k] && !addendumFive(1).parts[k]);
  for (const only of PARTS) {
    const s = newFair(2, 'today', true, true, [only]), d = simulateSeason(s, defaultPolicy()).days[0]!;
    assert.deepEqual(s.parts, someParts([only]));
    for (const k of ['restrooms', 'chairlift', 'dairy', 'shade'] as const) assert.equal(d.grounds![k] !== null, k === only);
    assert.equal('restroomLines' in d.satisfactionLines, only === 'restrooms');
  }
});

test('with every part off a day has no trace of them, whatever the new settings say', () => {
  const s = addendumFive(3, 'today', true), a = simulateSeason(s, defaultPolicy());
  const p = { ...defaultPolicy(), portables: [50, 50, 50, 50, 50, 50], attendants: Array(12).fill(0), newButterTheme: true, dairy: { open: true, price: 0.2 } };
  assert.deepEqual(simulateSeason(s, p), a);
  assert.deepEqual(winter(s, a, p, [], { lots: 0, projects: [], reopenRestrooms: [1, 1, 1, 1, 1, 1], buildRestrooms: [2, 2, 2, 2, 2, 2], plantTrees: 1 }), winter(s, a, defaultPolicy(), []));
  for (const d of a.days) assert.ok(!('grounds' in d) && !('restroomLines' in d.satisfactionLines));
});

test('money conserves with every part on', () => {
  for (const make of starts) for (const settle of [(s: FairState) => defaultPolicy(s.start), (s: FairState) => busy(defaultPolicy(s.start))]) for (let seed = 1; seed <= 8; seed++) {
    for (const y of runFair(seed, fixedBot(settle(make(seed))), 3, make(seed), true).years) {
      const s = y.season, day = (f: (g: NonNullable<(typeof s.days)[0]['grounds']>) => number) => sum(s.days.map((d) => f(d.grounds!)));
      near(s.foodSpend, sum(s.settlements.map((v) => v.take + v.commission)) + s.revenue.ownStands);
      near(s.net, sum(Object.values(s.revenue)) - sum(Object.values(s.costs)));
      near(s.revenue.chairlift, day((g) => g.chairlift!.sales));
      near(s.revenue.dairy, day((g) => g.dairy?.sales ?? 0));
      near(s.costs.restrooms, day((g) => g.restrooms!.attendantCost) + portableRent(settle(make(seed))));
      for (const v of [...Object.values(s.revenue), ...Object.values(s.costs)]) assert.ok(Number.isFinite(v) && v >= 0);
      for (const d of s.days) for (const x of [...d.hourlyCrowd, ...d.food.flat(), d.rides, d.grounds!.heatExits, ...d.grounds!.restrooms!.waits.flat(), d.grounds!.chairlift!.lost]) assert.ok(Number.isFinite(x) && x >= 0);
    }
  }
});

test('cash balances over a winter of restroom repairs and trees', () => {
  const s = { ...newFair(4), cash: 900_000 }, p = defaultPolicy('rundown'), season = simulateSeason(s, p), paid = collectLoan(s, season, p).state;
  const works = { lots: 0, projects: [], reopenRestrooms: [1, 0, 0, 1, 5, 1], plantTrees: 1 }, w = winter(paid, season, p, [], works).state;
  near(w.cash, applyWorks(paid, works).cash);
  near(paid.cash - w.cash, 8 * T.restrooms.repair + T.shade.trees.price);
  assert.equal(sum(w.restrooms.open), 23);
});

test('stepping through a saved copy equals the whole day with every part on', () => {
  for (const make of starts) for (const settle of [(s: FairState) => defaultPolicy(s.start), (s: FairState) => busy(THEME_BOTS.balanced.policy(s, null)), (s: FairState) => busy(BOTS.greedy.policy(s, null))]) for (let seed = 1; seed <= 25; seed++) {
    const s = make(seed), p = settle(s), market = foodMarkets(s, p), e = parcelEffects(s), ctx = makeContext(seed, 1, seed % 12, WEATHER[seed % 5]!);
    let d = beginDay(s, p, market, e, ctx);
    while (!dayOver(d)) d = advanceHour(JSON.parse(JSON.stringify(d)) as DayState, {});
    assert.deepStrictEqual(finishDay(d), simulateDay(s, p, market, e, ctx));
  }
});

test('a season stepped hour by hour equals the whole season, and saving a result loses nothing', () => {
  for (const make of starts) for (let seed = 1; seed <= 4; seed++) {
    const s = make(seed), p = busy(defaultPolicy(s.start));
    let season = beginSeason(s, p);
    while (season.days.length < season.contexts.length) { let day = openDay(s, p, season); while (!dayOver(day)) day = advanceHour(day); season = closeDay(JSON.parse(JSON.stringify(season)), day); }
    const whole = simulateSeason(s, p);
    assert.deepStrictEqual(finishSeason(s, p, season), whole);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(whole)), whole);
  }
});
