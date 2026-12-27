/** Rules from Addendum 3: food deal days and the closing show. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, WEEKEND_NIGHTS } from '../src/bots.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import { makeContext } from '../src/core/context.ts';
import { dealDepth, dealEffect, showCost, showPull, showTonight } from '../src/core/events.ts';
import { spareRoom } from '../src/core/day.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { runDay, serious, tweak } from '../src/runners/lab.ts';
import type { DayResult, Policy, Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const EVERY = Array.from({ length: 12 }, (_, i) => i);
const show = (kind: 'fireworks' | 'drones', f: (p: Policy) => void = () => {}) => tweak((p) => { p.show = kind; p.showDays = WEEKEND_NIGHTS; f(p); });
const sample = (p: Policy, day: number, w: Weather, n = 80): DayResult[] => Array.from({ length: n }, (_, i) => runDay(i + 1, p, makeContext(i + 1, 1, day, w), newFair(i + 1, 'today')));
const avg = (xs: DayResult[], f: (d: DayResult) => number) => sum(xs.map(f)) / xs.length;

test('no deal days and no show is the default, and an unused price or crew changes nothing', () => {
  const p = defaultPolicy();
  assert.deepEqual([p.dealDays, p.show, p.showDays], [[], 'none', []]);
  const idle = tweak((q) => { q.dealPrice = 2; q.exitStaff = 0; q.showDays = EVERY; });
  for (let seed = 1; seed <= 5; seed++) assert.deepEqual(runFair(seed, fixedBot(idle), 3, newFair(seed, 'today')), runFair(seed, fixedBot(p), 3, newFair(seed, 'today')));
});

test('deal effect: deeper at lower prices, thinner when repeated, better with variety', () => {
  const at = (price: number, days: number[], items = 21) => dealEffect(tweak((p) => { p.dealDays = days; p.dealPrice = price; }), 8, items)!;
  near(dealDepth(T.dealDay.defaultPrice), 1);
  assert.equal(dealEffect(defaultPolicy(), 8, 21), null);
  assert.ok(at(2, [8]).items > at(3, [8]).items && at(3, [8]).items > at(5, [8]).items && at(2, [8]).sale < at(3, [8]).sale);
  assert.ok(at(3, EVERY).lift[0]! < at(3, [1, 8]).lift[0]!);
  assert.ok(at(3, [8], 6).taste < at(3, [8]).taste && at(3, [8], 6).items < at(3, [8]).items);
  assert.ok(at(3, [8]).lift[0]! > at(3, [8]).lift[1]!, 'families respond more than adults');
  const p = defaultPolicy(), e = parcelEffects(newFair(1, 'today'));
  assert.equal(spareRoom(40_000, p, e), 1);
  assert.equal(spareRoom(150_000, p, e), 0);
});

test('money conserves with deal days, shows and own stands together', () => {
  const p = show('fireworks', (q) => { q.dealDays = [1, 3, 8]; q.dealPrice = 2; q.ownStands = 3; q.exitStaff = 0.5; });
  for (const start of ['today', 'rundown'] as const) for (let seed = 1; seed <= 12; seed++) for (const y of runFair(seed, fixedBot(p), 3, newFair(seed, start), true).years) {
    const s = y.season;
    near(s.foodSpend, sum(s.settlements.map((v) => v.gross)) + s.revenue.ownStands);
    near(s.revenue.foodCommission, sum(s.days.map((d) => d.foodCommission)));
    near(s.revenue.foodCommission, sum(s.settlements.map((v) => v.commission)));
    near(s.costs.show, sum(s.days.map((d) => d.showCost)));
    near(s.net, sum(Object.values(s.revenue)) - sum(Object.values(s.costs)));
    for (const d of s.days) near(sum(d.ridesHourly), d.rides);
    assert.ok(s.settlements.every((v) => v.dealCost >= 0) && sum(s.settlements.map((v) => v.dealCost)) > 0);
  }
});

test('weather cancels a show and half the price is still owed', () => {
  const p = show('fireworks'), c = (w: Weather, day = 10, wind = 0.5) => ({ day, weather: w, wind });
  assert.equal(showTonight(p, c('fine')), 'on');
  assert.equal(showTonight(p, c('fine', 6)), 'none');
  assert.equal(showTonight(p, c('rain')), 'cancelled');
  assert.equal(showTonight(p, c('storm')), 'cancelled');
  assert.equal(showTonight(p, c('fine', 10, 0)), 'on', 'wind does not stop fireworks');
  assert.equal(showTonight(show('drones'), c('fine', 10, 0)), 'cancelled');
  assert.equal(showTonight(tweak((q) => { q.show = 'fireworks'; q.showDays = [10]; q.closeHour = 13; }), c('fine')), 'none', 'no show after closing time');
  near(showCost(p, 'on') - showCost(p, 'cancelled'), T.show.cost.fireworks / 2);
  assert.equal(showCost(p, 'none'), 0);
  assert.ok(showPull(tweak((q) => { q.show = 'fireworks'; q.showDays = EVERY; })) < showPull(p));
  const rain = sample(p, 10, 'rain');
  assert.ok(rain.every((d) => d.show === 'cancelled' && d.satisfactionLines.show < 0 && d.satisfactionLines.exitQueue === 0));
});

test('a show holds guests late, a lean crew spoils the exit, and no officers makes it dangerous', () => {
  const none = sample(tweak((p) => { p.security.night = Array(6).fill(60); }), 10, 'normal');
  const full = sample(show('fireworks', (p) => { p.security.night = Array(6).fill(60); }), 10, 'normal');
  const lean = sample(show('fireworks', (p) => { p.security.night = Array(6).fill(60); p.exitStaff = 0; }), 10, 'normal');
  assert.ok(avg(full, (d) => d.guestHours / d.visitors) > avg(none, (d) => d.guestHours / d.visitors));
  assert.ok(avg(lean, (d) => d.satisfactionLines.exitQueue) < avg(full, (d) => d.satisfactionLines.exitQueue) - 1);
  assert.ok(avg(full, (d) => d.complaints) > 0 && avg(sample(show('drones'), 10, 'normal'), (d) => d.complaints) === 0);
  const open = (p: Policy) => avg(sample(p, 10, 'normal', 250), (d) => (serious(d) ? 1 : 0));
  const bare = (p: Policy) => { p.security.night = Array(6).fill(0); };
  assert.ok(open(show('fireworks', bare)) > open(tweak(bare)));
});

test('many deal days drive off the best stands first, and a drone sponsor needs a drone show', () => {
  const back = (days: number[]) => { const rs = Array.from({ length: 60 }, (_, i) => runFair(i + 1, fixedBot(tweak((p) => { p.dealDays = days; })), 1, newFair(i + 1, 'today'), true).years[0]!.winter!.returnByGrade); return [1, 2, 3].map((g) => sum(rs.map((r) => r[g]!)) / rs.length); };
  const none = back([]), all = back(EVERY);
  assert.ok(none[2]! - all[2]! > none[1]! - all[1]! && none[1]! > all[1]!);
  const sponsored = (p: Policy) => runFair(3, fixedBot(p), 6, newFair(3, 'today', true), true).years.some((y) => y.next.deals.some((d) => d.asset === 'drones'));
  assert.ok(sponsored(show('drones', (p) => { p.sponsorAssets = ['drones']; })));
  assert.ok(!sponsored(show('fireworks', (p) => { p.sponsorAssets = ['drones']; })));
});

test('the original managers use no events', () => {
  for (const bot of Object.values(BOTS)) for (const start of ['today', 'rundown'] as const) {
    const p = bot.policy(newFair(1, start), simulateSeason(newFair(1, start), defaultPolicy(start)));
    assert.deepEqual([p.dealDays, p.show], [[], 'none']);
  }
});
