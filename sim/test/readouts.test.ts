/** H6 of Addendum 7: security coverage and the loan warning. They explain, and change nothing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { THEME_BOTS } from '../src/bots.ts';
import { makeContext } from '../src/core/context.ts';
import { simulateDay } from '../src/core/day.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { loanWarning } from '../src/core/readouts.ts';
import { runFair } from '../src/core/run.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import type { DayResult, FairState, Policy } from '../src/core/types.ts';

const fair = (s: number, on: boolean): FairState => newFair(s, 'today', true, true, true, on ? ['readouts'] : []);
const play = (f: FairState, p: Policy): DayResult => simulateDay(f, p, foodMarkets(f, p), parcelEffects(f), makeContext(f.seed, 1, 10, 'fine'));

test('readouts change no result: only the coverage itself is added', () => {
  for (const bot of [THEME_BOTS.balanced, THEME_BOTS.greedy]) for (const start of ['today', 'rundown'] as const) {
    const run = (on: boolean) => runFair(3, bot, 4, newFair(3, start, true, true, true, on ? ['readouts'] : []));
    const strip = (r: ReturnType<typeof runFair>) => JSON.stringify(r, (k, v) => (k === 'coverage' || k === 'balance' ? undefined : v));
    const on = run(true), off = run(false);
    assert.equal(strip(on), strip(off));
    assert.ok(on.years[0]!.season.days[0]!.coverage && !off.years[0]!.season.days[0]!.coverage);
  }
});

test('coverage: officers past the useful number add nothing, one fewer takes something away', () => {
  const p = defaultPolicy(); p.security.night = [90, 90, 90, 90, 90, 90];
  const d = play(fair(2, true), p), c = d.coverage!;
  assert.equal(c.officers.length, 6); assert.equal(c.officers[0]!.length, T.calendar.hours - T.calendar.nightStart);
  // Enough for the busiest hour in each zone gives exactly the night that 90 a zone does.
  const enough = c.useful.map((hours) => Math.max(...hours));
  const same = play(fair(2, true), { ...p, security: { ...p.security, night: enough } });
  assert.deepEqual(same.peakTension, d.peakTension); assert.equal(same.lateTension, d.lateTension); assert.equal(same.satisfaction, d.satisfaction);
  assert.ok(same.securityCost < d.securityCost);
  const fewer = play(fair(2, true), { ...p, security: { ...p.security, night: enough.map((n) => Math.floor(n / 2)) } });
  assert.ok(fewer.lateTension > d.lateTension);
  assert.ok(c.day.useful > 0 && c.day.officers === p.security.dayOfficers);
});

test('loan warning: speaks up for a poor plan, stays quiet for a rich fair, and does not peek at the coming weather', () => {
  const f = newFair(5, 'rundown', true, true, true, ['readouts']), bad = { ...defaultPolicy('rundown'), gatePrice: 0 };
  const w = loanWarning({ ...f, cash: 0 }, bad);
  assert.ok(w.short && w.shortBy > 0 && w.due === f.loan.payment);
  assert.equal(loanWarning({ ...f, cash: 50_000_000 }, bad).short, false);
  assert.equal(loanWarning({ ...f, loan: { ...f.loan, balance: 0, payment: 0 } }, bad).due, 0);
  // The same plan at the same fair gets the same warning whatever this season's weather is going to be.
  assert.deepEqual(loanWarning({ ...f, seed: 999 }, bad), loanWarning(f, bad));
  assert.deepEqual(f, newFair(5, 'rundown', true, true, true, ['readouts']));
});
