/** Addendum 7: the balance switches H1 to H5. Each test names the switch it is about. All of them are off by default. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { THEME_BOTS } from '../src/bots.ts';
import { SWITCHES, someSwitches } from '../src/core/balance.ts';
import { makeContext } from '../src/core/context.ts';
import { simulateDay } from '../src/core/day.ts';
import { winterBooths } from '../src/core/halls.ts';
import { annuity, collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { siteEffects } from '../src/core/site.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import type { BalanceSwitch, DayResult, FairState, Policy, SeasonResult } from '../src/core/types.ts';

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const rundown = (s: number, ...on: BalanceSwitch[]): FairState => newFair(s, 'rundown', true, true, true, on);
const today = (s: number, ...on: BalanceSwitch[]): FairState => newFair(s, 'today', true, true, true, on);
const total = (r: { years: { season: SeasonResult }[] }) => r.years.reduce((a, y) => a + y.season.net, 0);

test('every switch is off by default, and a list turns on only what it names', () => {
  assert.deepEqual([...T.balance.on], []);
  for (const s of [newFair(1), newFair(1, 'today'), newFair(1, 'today', true)]) assert.ok(SWITCHES.every((k) => s.balance[k] === false));
  assert.deepEqual(SWITCHES.filter((k) => rundown(1, 'costCurve', 'stormClause').balance[k]), ['costCurve', 'stormClause']);
  assert.ok(SWITCHES.every((k) => someSwitches(true)[k]));
});

test('costCurve: the opening cost stays put, a full site costs less and growth past today costs more', () => {
  const cost = (f: FairState, crowd = f.crowdIndex) => siteEffects({ ...f, crowdIndex: crowd }, defaultPolicy()).cost;
  assert.ok(Math.abs(cost(rundown(1, 'costCurve')) - cost(rundown(1))) < 0.01);
  assert.ok(Math.abs(cost(today(1)) - 1) < 1e-9);
  assert.ok(Math.abs(cost(today(1, 'costCurve')) - 0.828) < 0.002);
  const steps = [0.6, 0.8, 1, 1.2].map((c) => cost(today(1, 'costCurve'), c)), rise = steps[1]! - steps[0]!;
  assert.ok(steps.every((x, i) => i === 0 || Math.abs(x - steps[i - 1]! - rise) < 1e-9), 'a straight line');
  assert.ok(cost(today(1, 'costCurve'), 0) >= 0.25);
  // Only running costs change. The plain start, and room to walk, do not.
  for (const k of ['comfort', 'draw', 'trade'] as const) assert.equal(siteEffects(rundown(1, 'costCurve'), defaultPolicy())[k], siteEffects(rundown(1), defaultPolicy())[k]);
  const plain = newFair(1, 'today', false, false, false, true);
  assert.equal(siteEffects(plain, defaultPolicy()).cost, 1);
});

test('costCurve: payroll follows a crowd larger than today\'s, and only with the switch on', () => {
  for (const [on, past] of [[[], false], [['costCurve'], true]] as [BalanceSwitch[], boolean][]) {
    const s = today(2, ...on), p = defaultPolicy(), season = { ...simulateSeason(s, p), visitors: 1.2 * T.starts.todayVisitors };
    assert.equal(winter(s, season, p, []).state.crowdIndex > 1, past);
  }
});

test('signatureLimit: never more than 20 signature stands, even at the lowest commission', () => {
  const low = THEME_BOTS.balanced, bot = { ...low, policy: (...a: Parameters<typeof low.policy>) => ({ ...low.policy(...a), commission: 0 }) };
  const most = (on: BalanceSwitch[]) => Math.max(...seeds(4).flatMap((s) => runFair(s, bot, 10, rundown(s, ...on), true).years.map((y) => y.season.iconicCount)));
  assert.ok(most([]) > T.vendors.maxIconic);
  assert.equal(most(['signatureLimit']), T.vendors.maxIconic);
});

test('signatureLimit: a commission under 10% counts as 10%, for money and for vendors', () => {
  const at = (commission: number, on: BalanceSwitch[]): Policy & { s: FairState } => ({ ...defaultPolicy(), commission, s: today(3, ...on) });
  const net = (c: number, on: BalanceSwitch[]) => { const { s, ...p } = at(c, on); return total(runFair(3, fixedBot(p), 2, s, true)); };
  assert.equal(net(0.02, ['signatureLimit']), net(0.1, ['signatureLimit']));
  assert.notEqual(net(0.02, []), net(0.1, []));
  const { s, ...p } = at(0, ['signatureLimit']);
  assert.ok(foodMarkets(s, p).blendedRate.flat().every((x) => x >= 0.1 - 1e-9));
});

const stormy = (s: FairState, p: Policy, storms: number, net: number): SeasonResult => {
  const r = simulateSeason(s, p);
  return { ...r, net, prepaid: 0, days: r.days.map((d, i): DayResult => ({ ...d, weather: i < storms ? 'storm' : 'fine' })) };
};
test('stormClause: one payment waits a year at the normal rate, once a loan', () => {
  const p = defaultPolicy('rundown'), s = { ...rundown(1, 'stormClause'), cash: 0 }, r = collectLoan(s, stormy(s, p, 3, 100_000), p);
  const owed = s.loan.balance * (1 + T.loan.rate) - 100_000;
  assert.equal(r.missed, false); assert.equal(r.sold, null); assert.equal(r.paid, 100_000); assert.equal(r.state.cash, 0);
  assert.equal(r.state.loan.misses, 0); assert.equal(r.state.loan.deferred, true); assert.equal(r.state.loan.yearsLeft, s.loan.yearsLeft);
  assert.ok(Math.abs(r.state.loan.balance - owed) < 1e-6 && Math.abs(r.state.loan.payment - annuity(owed, T.loan.rate, s.loan.yearsLeft)) < 1e-6);
  const again = collectLoan(r.state, stormy(s, p, 3, 0), p);
  assert.equal(again.missed, true); assert.equal(again.state.loan.misses, 1);
});
test('stormClause: two storm days, a payment that can be met, or the switch off change nothing', () => {
  const p = defaultPolicy('rundown');
  for (const [on, storms, net, missed] of [[true, 2, 100_000, true], [false, 5, 100_000, true], [true, 5, 2_000_000, false]] as const) {
    const s = { ...rundown(1, ...(on ? ['stormClause' as const] : [])), cash: 0 }, off = { ...rundown(1), cash: 0 };
    const a = collectLoan(s, stormy(s, p, storms, net), p), b = collectLoan(off, stormy(off, p, storms, net), p);
    assert.equal(a.missed, missed);
    assert.deepEqual({ ...a.state, balance: null }, { ...b.state, balance: null });
  }
});
test('stormClause: a loss is added to the balance, and a cleared loan clears the clause', () => {
  const p = defaultPolicy('rundown'), s = { ...rundown(1, 'stormClause'), cash: 0 }, r = collectLoan(s, stormy(s, p, 4, -250_000), p);
  assert.equal(r.paid, 0); assert.ok(Math.abs(r.state.loan.balance - (s.loan.balance * 1.08 + 250_000)) < 1e-6);
  const rich = { ...r.state, cash: 9_000_000 };
  assert.ok(!collectLoan(rich, stormy(s, p, 0, 0), { ...p, prepayLoan: true }).state.loan.deferred);
});

const night = (s: FairState, change: (p: Policy) => void, day = 10) => {
  const p = defaultPolicy(s.start); change(p);
  return simulateDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(s.seed, 1, day, 'fine'));
};
const nobody = (p: Policy) => { p.security.night = [0, 0, 0, 0, 0, 0]; };
test('chaperoneNeedsOfficers: with no officers the rule does nothing to the night', () => {
  for (const make of [today, rundown]) for (const seed of seeds(10)) {
    const s = make(seed, 'chaperoneNeedsOfficers'), off = night(s, nobody), on = night(s, (p) => { nobody(p); p.chaperone = true; });
    assert.deepEqual(on.peakTension, off.peakTension); assert.equal(on.lateTension, off.lateTension); assert.equal(on.eveningUnsupervised, off.eveningUnsupervised);
  }
});
test('chaperoneNeedsOfficers: enough officers give the full rule, too few give part of it', () => {
  const teens = (scale: number, on: BalanceSwitch[]) => night(today(4, ...on), (p) => { p.chaperone = true; p.security.night = p.security.night.map((n) => n * scale); }).eveningUnsupervised;
  assert.equal(teens(1, ['chaperoneNeedsOfficers']), teens(1, []));
  const part = [0, 0.1, 0.25, 1].map((k) => teens(k, ['chaperoneNeedsOfficers']));
  assert.ok(part.every((x, i) => i === 0 || x < part[i - 1]!), part.join(' '));
});

test('rentVacancy: rent over market leaves the same share of every category empty', () => {
  const p = (boothRent: number): Policy => ({ ...defaultPolicy(), boothRent }), at = (rent: number, on: boolean) => winterBooths(p(rent), 3, 1, 1, on);
  for (const rent of [0.8, 1]) assert.deepEqual(at(rent, true), at(rent, false));
  const full = at(1, true), dear = at(1.25, true);
  dear.forEach((n, i) => assert.equal(n, Math.round(full[i]! * 0.75)));
  assert.ok(at(2.5, true).every((n) => n === 0));
});
test('rentVacancy: rent 35% over market stops paying', () => {
  const gain = (on: BalanceSwitch[]) => seeds(4).reduce((a, s) => { const run = (boothRent: number) => total(runFair(s, fixedBot({ ...defaultPolicy(), boothRent }), 4, today(s, ...on), true)); return a + run(1.35) - run(1); }, 0);
  assert.ok(gain([]) > 0); assert.ok(gain(['rentVacancy']) < 0);
});

test('at default settings H2 to H5 leave season one alone', () => {
  const p = defaultPolicy('rundown'), a = simulateSeason(rundown(5), p), b = simulateSeason(rundown(5, 'signatureLimit', 'stormClause', 'rentVacancy', 'chaperoneNeedsOfficers'), p);
  assert.deepEqual(b, a);
});
