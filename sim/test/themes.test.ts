/** Rules from Addendum 4: theme cards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, EVENT_BOTS, THEME_BOTS } from '../src/bots.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import { makeContext } from '../src/core/context.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { makeLineup } from '../src/core/rides.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { cardOf, kidsScale, shiftedVisits, themeFor, themeLift } from '../src/core/themes.ts';
import { liveToday } from '../src/runners/growth.ts';
import { runDay, tweak } from '../src/runners/lab.ts';
import { CARDS, only } from '../src/runners/themes.ts';
import type { CardId, DayResult, Policy, Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const TUESDAY = 6;
const on = (card: CardId | null, day: number, f: (p: Policy) => void = () => {}) => tweak((p) => { p.calendar = only(card, day); f(p); });
const sample = (p: Policy, day: number, w: Weather, n = 80): DayResult[] => Array.from({ length: n }, (_, i) => runDay(i + 1, p, makeContext(i + 1, 1, day, w), newFair(i + 1, 'today')));
const avg = (xs: DayResult[], f: (d: DayResult) => number) => sum(xs.map(f)) / xs.length;

test('the calendar is empty by default and Ohio 2026 names ten of twelve days', () => {
  assert.ok(defaultPolicy().calendar.every((c) => c === null) && defaultPolicy().calendar.length === 12);
  assert.equal(T.themes.ohio2026.filter((c) => c !== null).length, 10);
  assert.equal(themeFor(defaultPolicy(), 3), null);
});

/** Visitors, gate and day contribution on a normal Tuesday, seeds 1 to 3, from the code as committed before the cards existed. */
const FROZEN: Partial<Record<CardId, number[][]>> = {senior: [[81550.45, 491838.81, 704263.99], [87200.59, 520573.14, 792697.02], [83442.63, 503550.88, 725040.53]], freeMorning: [[80735.73, 503386.95, 727547.38], [86346.03, 532850.72, 817568.55], [82608.07, 515370.98, 748963.02]], seniorMorning: [[88549.21, 439225.97, 679250.86], [94611.46, 464472.11, 765825.39], [90607.86, 449708.51, 699454.12]]};
test('the senior day and free morning give the same numbers as cards', () => {
  for (const [card, rows] of Object.entries(FROZEN)) rows!.forEach((row, i) => {
    const d = runDay(i + 1, on(card as CardId, TUESDAY), makeContext(i + 1, 1, TUESDAY, 'normal'), newFair(i + 1, 'today'));
    assert.deepEqual([d.visitors, d.gate, d.contribution].map((x) => Math.round(x * 100) / 100), row);
  });
});

test('money conserves and nothing goes negative with a full calendar, deals and shows', () => {
  const p = tweak((q) => { q.calendar = ['kids', 'sensory', 'cause', 'charity', 'veterans', 'family', 'senior', 'freeMorning', 'college', 'charity', 'family', 'seniorMorning']; q.dealDays = [1, 8]; q.show = 'drones'; q.showDays = [2, 3, 9, 10]; q.wristband = 45; });
  for (const start of ['today', 'rundown'] as const) for (let seed = 1; seed <= 12; seed++) for (const y of runFair(seed, fixedBot(p), 3, newFair(seed, start), true).years) {
    const s = y.season;
    near(s.foodSpend, sum(s.settlements.map((v) => v.take + v.commission)));
    near(s.revenue.foodCommission, sum(s.days.map((d) => d.foodCommission)));
    near(s.costs.themes, sum(p.calendar.map((c) => (c ? cardOf(c).cost : 0))));
    near(s.net, sum(Object.values(s.revenue)) - sum(Object.values(s.costs)));
    for (const d of s.days) for (const x of [...d.bySegment, ...d.hourlyCrowd, d.gate, d.rides, d.rideUnits, d.beer, d.lateTension]) assert.ok(Number.isFinite(x) && x >= 0);
  }
});

test('shifted visits: a set share leaves the other days, none from the card day', () => {
  const p = on('charity', TUESDAY), weights = Array(12).fill(1);
  const moved = shiftedVisits(p, weights, 1, () => 1);
  const extra = sum(themeLift(themeFor(p, TUESDAY)!, 1).map((x, s) => x * T.segments.share[s]!));
  assert.equal(moved[TUESDAY], 0);
  near(sum(moved), T.themes.shifted * extra);
  assert.ok(shiftedVisits(on('cause', TUESDAY), weights, 1, () => 1).every((x) => x === 0), 'a card with no discount moves nobody');
  assert.ok(shiftedVisits(p, weights, 1, () => 0).every((x) => x === 0), 'nor does a card on a full day');
});

test('repeats draw less and goodwill has a season cap', () => {
  const p = tweak((q) => { q.calendar = Array(12).fill('veterans'); });
  assert.equal(themeFor(p, 0)!.fresh, 1);
  near(themeFor(p, 1)!.fresh, T.themes.repeat);
  const total = (q: Policy) => sum(q.calendar.map((_, d) => themeFor(q, d)?.goodwill ?? 0));
  const varied = tweak((q) => { q.calendar = ['veterans', 'senior', 'charity', 'kids', 'sensory', 'family', 'freeMorning', 'college', 'cause', 'veterans', 'senior', 'charity']; });
  near(total(varied), T.themes.goodwillCap);
  assert.ok(total(p) <= T.themes.goodwillCap + 1e-9);
});

test('every card behaves: discounts draw and cut the gate, others leave the gate price alone', () => {
  const base = sample(defaultPolicy(), TUESDAY, 'normal');
  for (const card of CARDS) {
    const ds = sample(on(card, TUESDAY), TUESDAY, 'normal');
    if (cardOf(card).discount) {
      assert.ok(avg(ds, (d) => d.visitors) > avg(base, (d) => d.visitors) * 1.02, card);
      assert.ok(avg(ds, (d) => d.gate / d.visitors) < avg(base, (d) => d.gate / d.visitors), card);
    } else near(avg(ds, (d) => d.gate / d.visitors), avg(base, (d) => d.gate / d.visitors), 0.002);
  }
});

test('Kids Day needs rides that small children can use', () => {
  near(kidsScale(1), 1);
  assert.equal(kidsScale(T.themes.kidsFrom), 0);
  const gain = (counts: number[]) => {
    const f = (p: Policy) => { let v = 0; for (let s = 1; s <= 40; s++) v += runDay(s, p, makeContext(s, 1, TUESDAY, 'normal'), liveToday(s, (x) => { x.rides = makeLineup(counts, 7); })).visitors; return v; };
    return f(on('kids', TUESDAY)) - f(defaultPolicy());
  };
  assert.ok(gain([45, 8, 2]) < gain([15, 12, 28]) / 2);
});

test('a uniformed presence calms the night and never counts as officers', () => {
  const bare = (p: Policy) => { p.security.night = [0, 0, 0, 0, 0, 0]; };
  const plain = sample(on(null, 4, bare), 4, 'fine'), vets = sample(on('veterans', 4, bare), 4, 'fine');
  assert.ok(avg(vets, (d) => d.eveningUnsupervised) < avg(plain, (d) => d.eveningUnsupervised));
  assert.ok(avg(vets, (d) => d.lateTension) < avg(plain, (d) => d.lateTension));
  near(avg(vets, (d) => d.securityCost), avg(plain, (d) => d.securityCost));
});

test('managers: only the theme set uses cards, and baseline, greedy and no_security never do', () => {
  for (const set of [BOTS, EVENT_BOTS, THEME_BOTS]) for (const [name, bot] of Object.entries(set)) for (const start of ['today', 'rundown'] as const) {
    const s = newFair(1, start), used = bot.policy(s, simulateSeason(s, defaultPolicy(start))).calendar.some((c) => c !== null);
    assert.equal(used, set === THEME_BOTS && (name === 'cautious' || name === 'balanced'), `${name} ${start}`);
  }
});
