/** Rules from Addendum 5, part E4: concert acts with booking prices. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { ACTS } from '../src/data/acts.ts';
import { actOf, billFor, bookActs, buzz, concertOn, depositsPaid, priceResponse } from '../src/core/acts.ts';
import { makeContext } from '../src/core/context.ts';
import { collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { BILLS, onlyAct, withBill } from '../src/runners/acts.ts';
import { runDay } from '../src/runners/lab.ts';
import { linedToday } from '../src/runners/lines.ts';
import type { Booking, Policy } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const SATURDAY = 10, TUESDAY = 6;
const at = (ids: readonly (string | null)[]): (Booking | null)[] => ids.map((id) => (id ? { act: id, price: actOf(id).price } : null));

test('the roster has 24 acts, and an act is nothing but an id, a level, an audience and its numbers', () => {
  assert.equal(ACTS.length, 24);
  assert.equal(new Set(ACTS.map((a) => a.id)).size, 24);
  for (const a of ACTS) {
    // No name, no kind of music, no trouble value. A new field here needs a new decision.
    assert.deepEqual(Object.keys(a).sort(), ['audience', 'band', 'booking', 'draw', 'id', 'level', 'price']);
    assert.match(a.id, /^act\d\d$/);
    assert.ok(a.band[0] < a.price && a.price < a.band[1] && a.draw > 0 && a.booking > 0);
    near(sum(T.acts.audiences[a.audience]), 1);
  }
  for (const level of ['local', 'regional', 'national', 'headliner']) assert.equal(new Set(ACTS.filter((a) => a.level === level).map((a) => a.audience)).size, 4);
});

test('with no bill the original tiers play exactly as before, and an unused roster changes nothing', () => {
  assert.equal(defaultPolicy().bill, null);
  assert.equal(buzz(newFair(1), defaultPolicy()), 1);
  const s = newFair(2, 'today'), season = simulateSeason(s, defaultPolicy());
  assert.equal(season.prepaid, 0);
  assert.equal(winter(s, season, defaultPolicy(), []).state.bookings, null);
  for (const d of season.days) assert.equal(d.hallGuests, d.concertTickets);
});

test('demand: falls with price, best at the reference price when seats are no limit, and stars care least about the night', () => {
  for (const a of ACTS) {
    assert.equal(priceResponse(a, a.price), 1);
    const income = (x: number) => x * priceResponse(a, x);
    assert.ok(income(a.price) > income(a.price * 0.9) && income(a.price) > income(a.price * 1.1));
    assert.ok(priceResponse(a, 0) > 1 && priceResponse(a, a.band[1] * 1.5) < 0.4);
  }
  const demand = (id: string, day: number) => concertOn(linedToday(1), withBill(onlyAct(day, id, actOf(id).price)), makeContext(1, 1, day, 'normal')).demand / actOf(id).draw;
  assert.ok(demand('act06', SATURDAY) > demand('act23', SATURDAY) && demand('act23', SATURDAY) > 1);
  near(demand('act06', TUESDAY), 1);
});

test('the night answers to the crowd alone: same audience and numbers, same evening, whoever plays', () => {
  const bare = (p: Policy) => { p.security.night = [0, 0, 0, 0, 0, 0]; };
  const night = (audience: keyof typeof T.acts.audiences, seed: number) => {
    const a = ACTS.find((x) => x.level === 'regional' && x.audience === audience)!;
    return runDay(seed, withBill(onlyAct(SATURDAY, a.id, a.price), bare), makeContext(seed, 1, SATURDAY, 'fine'), linedToday(seed));
  };
  // Tension follows the unsupervised teens on the grounds and the size of the crowd.
  const mean = (audience: keyof typeof T.acts.audiences, f: (d: ReturnType<typeof runDay>) => number) => sum(Array.from({ length: 40 }, (_, i) => f(night(audience, i + 1)))) / 40;
  assert.ok(mean('teens and young adults', (d) => d.eveningUnsupervised) > mean('older adults', (d) => d.eveningUnsupervised));
  assert.ok(mean('teens and young adults', (d) => d.lateTension) > mean('older adults', (d) => d.lateTension));
  // The concert hands the day six numbers and an age mix. None of them is about trouble or says which act it is.
  const tonight = concertOn(linedToday(1), withBill(onlyAct(SATURDAY, 'act12', 35)), makeContext(1, 1, SATURDAY, 'fine'));
  assert.deepEqual(Object.keys(tonight).sort(), ['cost', 'demand', 'mix', 'price', 'show']);
});

test('seats cap the hall, the field adds more, and a free show sells nothing but fills up', () => {
  const day = (id: string, price: number, field = false) => runDay(1, withBill(onlyAct(TUESDAY, id, price)), makeContext(1, 1, TUESDAY, 'normal'), linedToday(1, (s) => { if (field) s.parcels.push({ id: 'grandstand', opensYear: 1 }); }));
  assert.equal(day('act23', 40).concertTickets, T.concerts.seats);
  assert.ok(day('act23', 40, true).concertTickets > T.concerts.seats);
  const paid = day('act13', 34), free = day('act13', 0);
  assert.ok(free.concertTickets === 0 && free.concertRevenue === 0 && free.hallGuests > paid.hallGuests);
  assert.ok(free.gate > paid.gate, 'guests at a free show pay the gate');
  assert.equal(free.concertCost, paid.concertCost);
});

test('deposits: half in winter, never more than the fair has, and cash balances through a run', () => {
  const p = withBill(at(BILLS.balanced)), costs = BILLS.balanced.map((id) => (id ? actOf(id).booking : 0));
  const rich = bookActs(p, 10_000_000);
  near(10_000_000 - rich.cash, sum(costs) / 2);
  assert.equal(rich.dropped, 0);
  const poor = bookActs(p, 200_000);
  assert.ok(poor.cash >= 0 && poor.dropped > 0 && poor.bookings!.length + poor.dropped === 10);
  // Only acts with a deposit play after the first winter.
  assert.equal(billFor({ bookings: poor.bookings }, p).filter((b) => b).length, poor.bookings!.length);
  assert.equal(billFor({ bookings: null }, p).filter((b) => b).length, 10);

  for (const start of ['today', 'rundown'] as const) for (let seed = 1; seed <= 6; seed++) {
    const first = { ...newFair(seed, start), cash: 8_000_000, loan: { balance: 0, payment: 0, yearsLeft: 0, misses: 0, paidOffYear: 0 } };
    let cash = first.cash, held = 0;
    for (const y of runFair(seed, fixedBot(p), 4, first).years) {
      near(y.season.costs.entertainment, sum(y.season.days.map((d) => d.concertCost)) + entertainmentBase(y.season.costs.entertainment, y.season.days.map((d) => d.concertCost)));
      near(y.season.prepaid, held);
      const next = sum((y.next.bookings ?? []).map((b) => b.paid));
      cash += y.season.net + held - next;
      held = next;
      near(y.cash, cash, 1e-9);
    }
  }
});
/** Free stages, the only other thing in that line. */
const entertainmentBase = (total: number, acts: number[]) => { const rest = total - sum(acts); assert.ok(rest > 0 && rest <= T.money.freeStages + 1e-6); return rest; };

test('dropping a signed act forfeits its deposit', () => {
  const p = withBill(at(BILLS.balanced)), changed = withBill(at(BILLS.balanced.map((id, d) => (d === 7 ? null : id))));
  const s = { ...linedToday(1), cash: 9_000_000 }, w = winter(collectLoan(s, simulateSeason(s, p), p).state, simulateSeason(s, p), p, []).state;
  const kept = depositsPaid(w, p), lost = depositsPaid(w, changed);
  assert.equal(kept.lost, 0);
  near(lost.lost, actOf('act23').booking / 2);
  near(lost.credit, kept.credit);
  // Swapping an act in summer does not get one that was never signed.
  assert.equal(billFor(w, withBill(at(BILLS.balanced.map((id, d) => (d === 7 ? 'act24' : id)))))[7], null);
  assert.ok(simulateSeason(w, changed).costs.entertainment > sum(simulateSeason(w, changed).days.map((d) => d.concertCost)) + lost.lost);
});

test('a big name lifts the whole fair a little, and never by much', () => {
  const s = linedToday(1);
  assert.equal(buzz(s, withBill(at(BILLS.local))), 1);
  const one = buzz(s, withBill(onlyAct(TUESDAY, 'act23', 68))), many = buzz(s, withBill(at(Array(12).fill('act22'))));
  assert.ok(one > 1 && one < 1.01 && many <= 1 + T.acts.buzzCap + 1e-12);
});
