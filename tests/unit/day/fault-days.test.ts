import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { advanceHour, dayOver } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import { beginSeason, closeDay, openDay, simulateSeason } from '@sim/core/season.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import type { DayResult, FaultOrders, Policy } from '@sim/core/types.ts';
import { dayAddress, followDay, readDay, readOrders, seasonAddress, writeOrders } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import type { FaultOrder, KeptOrder } from '../../../src/day/faults.ts';
import { beforeMorning, dayCosts, dayIncome, total } from '../../../src/day-report.ts';
import { openFair, playSeason } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const RULES = [...new Set([...GAME_RULES, 'shakedown' as const])];
const settings = (seed: number, more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, seed, ...more });
const play = (s: Settings, orders: KeptOrder[] = []): DayController => new DayController(s, advanceHour, { rules: RULES, orders });
type Written = { day: number; hour: number } & FaultOrders;

/** Plays the first two days by hand, giving an order whenever something waits, and writes each order down for the simulation by itself. */
function byHand(c: DayController): { written: Written[]; hours: DayState[][] } {
  const written: Written[] = [], hours: DayState[][] = [];
  for (let d = 0; d < 12; d++) {
    c.open(d);
    const states: DayState[] = [];
    for (let h = 0; h < 14; h++) {
      const b = faultBoard(c.state)!, line = b.faults.filter((f) => f.state === 'waiting'), last = line.at(-1);
      let order: FaultOrder | null = null, core: FaultOrders = {};
      if (d < 2 && b.callIn.can.length > 0 && h < 5) { const id = b.callIn.can[0]!; order = { kind: 'fix', how: 'callIn', place: b.faults.findIndex((f) => f.id === id) }; core = { callIn: [id] }; }
      else if (d < 2 && last && h % 2 === 1) { order = { kind: 'fix', how: 'now', place: b.faults.indexOf(last) }; core = { send: [last.id] }; }
      else if (d < 2 && last && h % 4 === 2) { order = { kind: 'fix', how: 'next', place: b.faults.indexOf(last) }; core = { send: [...b.faults.filter((f) => f.state === 'working' && f.trade === last.trade).map((f) => f.id), last.id] }; }
      else if (d === 0 && h === 12) { order = { kind: 'overtime', on: true }; core = { overtime: true }; }
      if (order) { expect(c.order(order)).toBe(true); written.push({ day: d, hour: h, ...core }); }
      c.goTo(h + 1);
      states.push(c.state);
    }
    hours.push(states);
  }
  return { written, hours };
}

/** A season played without any page, with the orders written into the policy, hour by hour. */
function headless(s: Settings, orders: Written[]): { days: DayResult[]; hours: DayState[][] } {
  const state = openFair(s, RULES), policy: Policy = { ...BOTS[s.manager].policy(state, null), shakedown: { ...(s.inspection ? { inspection: true } : {}), orders } }, hours: DayState[][] = [];
  let season = beginSeason(state, policy);
  while (season.days.length < 12) { let day = openDay(state, policy, season); const list: DayState[] = []; while (!dayOver(day)) list.push(day = advanceHour(day)); hours.push(list); season = closeDay(season, day); }
  expect(season.days).toStrictEqual(simulateSeason(state, policy).days);
  return { days: season.days, hours };
}
/** An hour without the plan it was played by, which is the one thing that differs. */
const bare = ({ now }: DayState): object => ({ ...now, shake: { ...now.shake!, plan: null } });

describe('the match test', () => {
  for (const [seed, more] of [[1, {}], [2, {}], [3, { inspection: true }], [4, {}], [9, { start: 'today' }]] as [number, Partial<Settings>][]) it(`a season played by hand is the one played with its orders written down: seed ${seed}`, () => {
    const s = settings(seed, more), c = play(s), { written, hours } = byHand(c), sim = headless(s, written);
    expect(written.length).toBeGreaterThan(0);
    for (let d = 0; d < 12; d++) for (let h = 0; h < 14; h++) expect(bare(hours[d]![h]!), `day ${d} hour ${h}`).toEqual(bare(sim.hours[d]![h]!));
    expect(c.report!.result).toStrictEqual(beforeMorning(sim.days[11]!));
    // The same from the address alone, on a page opened afresh.
    const query = dayAddress(s, 2, c.orders).split('?')[1]!, asked = readDay(query), again = play(asked.settings, asked.orders);
    for (const d of [2, 3, 7]) { again.open(d); again.goTo(14); expect(again.report!.result).toStrictEqual(beforeMorning(sim.days[d]!)); }
  });
});

describe('orders from day to day', () => {
  const give = (c: DayController): void => { c.open(0); c.goTo(6); const b = faultBoard(c.state)!, p = b.faults.findIndex((f) => f.state === 'waiting'); expect(c.order({ kind: 'fix', how: 'now', place: p })).toBe(true); };
  it('hold on Thursday and Friday, and are gone when their own day starts again', () => {
    const c = play(settings(1)), plain = play(settings(1));
    give(c); c.goTo(14);
    expect(c.orders).toHaveLength(1);
    c.open(1); plain.open(1);
    expect(faultBoard(c.state)!.faults.map((f) => f.done)).not.toEqual(faultBoard(plain.state)!.faults.map((f) => f.done));
    c.again();
    expect(c.orders).toHaveLength(1);
    c.open(2); c.open(1);
    expect(c.orders).toHaveLength(1);
    c.open(0);
    expect(c.orders).toEqual([]);
    c.open(1);
    expect(faultBoard(c.state)).toEqual(faultBoard(plain.state));
  });
  it('hold as well when they were still waiting as the next day was opened', () => {
    const c = play(settings(1)), d = play(settings(1));
    give(c); c.open(1);
    give(d); d.goTo(14); d.open(1);
    expect(c.orders).toEqual(d.orders);
    expect(faultBoard(c.state)).toEqual(faultBoard(d.state));
  });
  it('of the day in the address are carried out at their hour, and shown as given', () => {
    const c = play(settings(1));
    give(c); c.goTo(14);
    const again = play(settings(1), c.orders);
    again.open(0, true);
    again.goTo(14);
    expect(again.done).toEqual(c.done);
    expect(again.report).toStrictEqual(c.report);
    expect(again.orders).toEqual(c.orders);
  });
  it('from the address give way once the player gives one', () => {
    const c = play(settings(1), [{ day: 0, hour: 13, order: { kind: 'overtime', on: true } }]);
    c.open(0, true);
    c.goTo(5);
    c.order({ kind: 'overtime', on: true });
    c.order({ kind: 'overtime', on: false });
    c.goTo(14);
    expect(c.done).toEqual([]);
    expect(faultBoard(c.state)!.overtime.booked).toBe(false);
  });
});

describe('the ride inspection', () => {
  it('can be booked at 9:00 on day one only, and then holds for every day', () => {
    const c = play(settings(1));
    expect(c.canInspect).toBe(true);
    expect(c.inspect(true)).toBe(true);
    expect(c.settings.inspection).toBe(true);
    c.goTo(1);
    expect(c.canInspect).toBe(false);
    expect(c.inspect(false)).toBe(false);
    for (const d of [0, 1, 5]) { c.open(d); expect(c.state.now.shake!.inspected).toBe(true); }
    c.open(0);
    expect(c.inspect(false)).toBe(true);
    expect(c.state.now.shake!.inspected).toBe(false);
  });
  it('gives the season the season page plays with the same choice', async () => {
    const s = settings(3, { inspection: true }), days: DayResult[] = [], run = await playSeason(s, { onDay: (d) => days.push(d.result) }, RULES), c = play(s);
    expect(run.season.shakedown!.spent.inspection).toBeGreaterThan(0);
    for (const d of [0, 1, 4]) { c.open(d); c.goTo(14); expect(c.report!.result).toStrictEqual(beforeMorning(days[d]!)); }
  });
  it('is not there without the rule', () => {
    const c = new DayController(settings(1), advanceHour, { rules: GAME_RULES.filter((r) => r !== 'shakedown') });
    expect([c.canInspect, c.inspect(true), c.list]).toEqual([false, false, null]);
  });
});

describe('the money of an opening day', () => {
  it('adds up to its net, with a line for the list, and counts overtime when it is worked', () => {
    for (const seed of [1, 2, 3]) {
      const c = play(settings(seed)), b = play(settings(seed));
      c.goTo(5); b.goTo(5);
      const at = c.clock.hour;
      c.order({ kind: 'overtime', on: true });
      c.goTo(14); b.goTo(14);
      const r = c.report!.result;
      expect(total(dayIncome(r)) - total(dayCosts(r))).toBeCloseTo(r.contribution, 4);
      expect(dayCosts(r).find((l) => l.label === 'Opening week repairs')!.amount).toBe(r.shakedown!.cost);
      for (let h = at; h < 13; h++) expect(c.readings[h]!.costs).toBeCloseTo(b.readings[h]!.costs, 6);
      expect(c.readings[13]!.net).toBeCloseTo(r.contribution, 4);
    }
  });
});

describe('orders in the address', () => {
  const orders: KeptOrder[] = [
    { day: 0, hour: 2, order: { kind: 'fix', how: 'now', place: 1 } }, { day: 0, hour: 4, order: { kind: 'fix', how: 'next', place: 11 } }, { day: 0, hour: 0, order: { kind: 'fix', how: 'callIn', place: 0 } },
    { day: 0, hour: 9, order: { kind: 'overtime', on: true } }, { day: 1, hour: 0, order: { kind: 'overtime', on: false } },
  ];
  it('are short, and come back as they were', () => {
    expect(writeOrders(orders)).toBe('111s2.113n12.109c1.118o.209x');
    expect(readOrders(writeOrders(orders))).toEqual(orders);
    expect(dayAddress(DEFAULT_SETTINGS, 1, orders)).toBe('./grounds.html?seed=1&start=rundown&day=2&fix=111s2.113n12.109c1.118o.209x');
    expect(readDay('?day=2&fix=111s2').orders).toEqual([orders[0]]);
  });
  it('that make no sense are left out', () => {
    for (const bad of ['', 'x', '111s0', '111s', '108s1', '123s1', '011s1', '911c1', '111o2', '111s2222', '.', '%']) expect(readOrders(bad)).toEqual([]);
    expect(readDay('?fix=')).toEqual(readDay(''));
  });
  it('carry the inspection with the settings', () => {
    const s = { ...DEFAULT_SETTINGS, inspection: true };
    expect(dayAddress(s, 0)).toBe('./grounds.html?seed=1&start=rundown&day=1&inspection=1');
    expect(readDay('?day=3&inspection=1')).toEqual({ settings: s, day: 2, hour: null });
    expect(readDay('?inspection=0').settings).toEqual(DEFAULT_SETTINGS);
  });
  it('follow the day without touching the rest of the address', () => {
    const s = { ...DEFAULT_SETTINGS, seed: 4, inspection: true };
    expect(followDay('?seed=4&clock=12&people=low&day=1', s, 0, orders.slice(0, 1))).toBe('?seed=4&clock=12&people=low&day=1&inspection=1&fix=111s2');
    expect(followDay('?seed=4&clock=12&inspection=1&fix=111s2', DEFAULT_SETTINGS, 2, [])).toBe('?seed=4&day=3');
    expect(seasonAddress(s)).toBe('./index.html?seed=4&start=rundown&inspection=1');
  });
  it('are passed over by the day when they are about a thing that is not on the list', () => {
    const c = play(settings(1), [{ day: 0, hour: 0, order: { kind: 'fix', how: 'now', place: 8 } }]), plain = play(settings(1));
    c.open(0, true); c.goTo(14); plain.goTo(14);
    expect(c.done).toEqual([]);
    expect(c.report).toStrictEqual(plain.report);
  });
});
