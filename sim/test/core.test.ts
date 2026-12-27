import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BOTS } from '../src/bots.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import { makeContext, seasonContexts } from '../src/core/context.ts';
import { annuity, collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { runDay, serious } from '../src/runners/lab.ts';
import type { Policy, SeasonResult } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const policy = (f: (p: Policy) => void) => { const p = defaultPolicy(); f(p); return p; };

/** Odd settings that should never break the books. */
const wild: Policy[] = [
  defaultPolicy(),
  policy((p) => { p.commission = 0.3; p.gatePrice = 30; p.parkingPrice = 40; }),
  policy((p) => { p.commission = 0.08; p.gatePrice = 0; p.parkingPrice = 0; p.rvFee = 0; }),
  policy((p) => { p.security.night = [0, 0, 0, 0, 0, 0]; p.security.dayOfficers = 0; p.staff = { gate: 0.3, sanitation: 0, maintenance: 0 }; }),
  policy((p) => { p.parkAndRide = Array(12).fill(3); p.concerts = Array(12).fill('top'); p.cooling = [3, 3, 3, 3, 3, 3]; p.rvHookups = 0; }),
  policy((p) => { p.chaperone = true; p.bagChecks = true; p.lights = true; p.cameras = true; p.lateActivity = true; p.closeHour = 11; p.calendar[0] = 'seniorMorning'; }),
];

test('same seed gives the same run, a different seed does not', () => {
  const a = runFair(42, BOTS.balanced, 5, newFair(42, 'today')), b = runFair(42, BOTS.balanced, 5, newFair(42, 'today')), c = runFair(43, BOTS.balanced, 5, newFair(43, 'today'));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('the core reads no clock, no global randomness and no files', () => {
  const dir = new URL('../src/core/', import.meta.url);
  const files = readdirSync(dir).map((f) => new URL(f, dir)).concat(new URL('../src/tunables.ts', import.meta.url), new URL('../src/bots.ts', import.meta.url));
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /Math\.random|Date\.|new Date|process\.|node:|require\(/, f.pathname);
});

test('simulating does not change the state it was given', () => {
  const s = newFair(7, 'today'), before = structuredClone(s), p = defaultPolicy();
  const season = simulateSeason(s, p);
  const paid = collectLoan(s, season, p);
  winter(paid.state, season, p, ['armory']);
  assert.deepEqual(s, before);
});

test('money conserves: guest food spend = vendor take + fair commission', () => {
  for (const p of wild) for (let seed = 1; seed <= 15; seed++) {
    for (const y of runFair(seed, fixedBot(p), 3, newFair(seed, 'today'), true).years) {
      const s = y.season;
      near(s.foodSpend, sum(s.settlements.map((v) => v.take)) + sum(s.settlements.map((v) => v.commission)));
      near(s.revenue.foodCommission, sum(s.days.map((d) => d.foodCommission)));
      near(s.foodSpend, sum(s.days.map((d) => sum(d.foodHourly.flat()))));
      near(s.revenue.midwayShare, s.rideSpend * T.midway.fairShare);
      near(s.net, sum(Object.values(s.revenue)) - sum(Object.values(s.costs)));
    }
  }
});

test('no negative crowds, sales, costs or revenue under odd settings', () => {
  const ok = (x: number, what: string) => assert.ok(Number.isFinite(x) && x >= 0, `${what}: ${x}`);
  for (const p of wild) for (let seed = 1; seed <= 25; seed++) {
    const s: SeasonResult = simulateSeason(newFair(seed, 'today'), p);
    for (const [k, v] of Object.entries({ ...s.revenue, ...s.costs })) ok(v, k);
    for (const d of s.days) {
      [...d.hourlyCrowd, ...d.bySegment, ...d.food.flat(), ...d.foodLost, d.rides, d.gate, d.parking, d.turnedAway, d.eveningCrowd, d.concertTickets].forEach((x) => ok(x, 'day value'));
      assert.ok(d.satisfaction >= 0 && d.satisfaction <= 100);
      assert.ok(d.peakTension.every((t) => t >= 0 && t <= 100));
      near(sum(d.bySegment), d.visitors);
    }
  }
});

test('cash changes by exactly the season result, the loan payment and land', () => {
  for (let seed = 1; seed <= 80; seed++) {
    let cash: number = T.loan.startCash;
    for (const y of runFair(seed, BOTS.baseline, 5, newFair(seed, 'today')).years) {
      if (y.missed) break; // restructuring moves the shortfall into the loan
      assert.ok(y.paid >= 0);
      cash += y.season.net - y.paid;
      near(y.cash, cash);
    }
  }
});

test('loan: five equal payments clear it, a second miss ends the run', () => {
  const L = T.loan, pay = annuity(L.principal, L.rate, L.years);
  let b: number = L.principal;
  for (let i = 0; i < L.years; i++) b = b * (1 + L.rate) - pay;
  near(b, 0, 1e-3);
  const p = defaultPolicy(), s = newFair(1, 'today'), season = { ...simulateSeason(s, p), net: -2_000_000 };
  const first = collectLoan(s, season, p);
  assert.ok(first.missed && !first.state.fired && first.state.cash >= 0);
  assert.ok(first.state.loan.balance > L.principal * (1 + L.rate));
  assert.ok(collectLoan(first.state, season, p).state.fired);
});

test('policy changes never reshuffle the weather', () => {
  const kinds = (p: Policy) => runFair(9, fixedBot(p), 3, newFair(9, 'today'), true).years.map((y) => y.season.days.map((d) => d.weather));
  assert.deepEqual(kinds(wild[0]!), kinds(wild[1]!));
  assert.deepEqual(seasonContexts(5, 2), seasonContexts(5, 2));
});

test('directions make sense', () => {
  const day = (p: Policy, w: 'fine' | 'hot' | 'rain' = 'fine', d = 10) => {
    const xs = Array.from({ length: 150 }, (_, i) => runDay(i + 1, p, makeContext(i + 1, 1, d, w)));
    const m = (f: (x: (typeof xs)[0]) => number) => sum(xs.map(f)) / xs.length;
    return { visitors: m((x) => x.visitors), serious: m((x) => (serious(x) ? 1 : 0)), sat: m((x) => x.satisfaction), lost: m((x) => x.foodLost[1]!), stay: m((x) => x.guestHours / x.visitors) };
  };
  const base = day(defaultPolicy());
  assert.ok(day(policy((p) => { p.gatePrice = 20; })).visitors < base.visitors);
  assert.ok(day(policy((p) => { p.parkAndRide = Array(12).fill(1); })).visitors > base.visitors);
  assert.ok(day(policy((p) => { p.security.night = [0, 0, 0, 0, 0, 0]; })).serious > base.serious);
  assert.ok(day(policy((p) => { p.staff.sanitation = 0.4; })).sat < base.sat);
  assert.ok(day(policy((p) => { p.cooling = [2, 2, 2, 2, 2, 0]; }), 'hot').stay > day(defaultPolicy(), 'hot').stay);
});
