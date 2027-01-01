import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { advanceHour, dayOver } from '@sim/core/day.ts';
import type { DayState, HourChange } from '@sim/core/day.ts';
import { beginSeason, closeDay, finishSeason, openDay } from '@sim/core/season.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import type { DayResult, FaultBoard, Policy, SeasonResult } from '@sim/core/types.ts';
import { dayAddress, followDay, readDay, readOrders, seasonAddress, writeOrders } from '../../../src/day/address.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { DayController } from '../../../src/day/controller.ts';
import type { KeptOrder } from '../../../src/day/faults.ts';
import { standing } from '../../../src/day/orders.ts';
import type { Order } from '../../../src/day/orders.ts';
import { handLine } from '../../../src/labels.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';
import { simTotals } from '../figures.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const at = (day: number, hour: number, order: Order): KeptOrder => ({ day, hour, order });

/** One of every kind of order but those about the list, over the first days, some of them at 9:00 and some twice. */
const EVERY: readonly KeptOrder[] = [
  at(0, 0, { kind: 'lots', to: 1 }), at(0, 2, { kind: 'staff', from: 'gate', to: 'maintenance', people: 20 }), at(0, 3, { kind: 'officers', zone: 2, to: 17 }), at(0, 3, { kind: 'officers', zone: 1, to: 2 }), at(0, 4, { kind: 'crew', station: 1, to: 3 }),
  at(1, 1, { kind: 'cool', zone: 1 }), at(1, 5, { kind: 'closeZone', zone: 4 }), at(1, 6, { kind: 'staff', from: 'maintenance', to: 'sanitation', people: 10 }), at(1, 8, { kind: 'closeGrounds', hour: 12 }),
  at(3, 9, { kind: 'officers', zone: 2, to: 30 }), at(3, 9, { kind: 'staff', from: 'gate', to: 'sanitation', people: 5 }),
];

/** The simulation's own words for an order at an hour. It is written out here so that the game's own translation is under test. */
function coreOf(orders: readonly Order[], { now }: DayState): HourChange {
  const c: HourChange = {};
  for (const o of orders) {
    if (o.kind === 'officers') { c.officers ??= [...now.officers]; c.officers[o.zone] = o.to; }
    if (o.kind === 'staff') c.moveStaff = [...(c.moveStaff ?? []), { from: o.from, to: o.to, people: o.people }];
    if (o.kind === 'lots') c.parkAndRide = o.to;
    if (o.kind === 'cool') c.openCoolRooms = [o.zone];
    if (o.kind === 'closeZone') c.closeZones = [o.zone];
    if (o.kind === 'closeGrounds') c.closeHour = o.hour;
    if (o.kind === 'crew') { const crew = [...(c.chairliftCrew ?? now.grounds!.chairlift!.crew)] as [number, number]; crew[o.station] = o.to; c.chairliftCrew = crew; }
  }
  return c;
}

/** Plays the season on the controller, giving the orders by hand, and an order about the list whenever something waits on the first two days. */
function byHand(s: Settings, orders: readonly KeptOrder[]): { c: DayController; hours: DayState[][]; faults: Map<string, HourChange['faults']> } {
  const c = new DayController(s), hours: DayState[][] = [], faults = new Map<string, HourChange['faults']>();
  for (let d = 0; d < 12; d++) {
    c.open(d);
    hours.push([]);
    for (let h = 0; h < 14; h++) {
      for (const o of orders) if (o.day === d && o.hour === h) expect(c.order(o.order), `${d} ${h} ${o.order.kind}`).toBe(true);
      const b = faultBoard(c.state)!, last = b.faults.filter((f) => f.state === 'waiting').at(-1);
      if (d < 2 && last && h % 3 === 2) { expect(c.order({ kind: 'fix', how: 'now', place: b.faults.indexOf(last) })).toBe(true); faults.set(`${d} ${h}`, { send: [last.id] }); }
      if (d === 0 && h === 12) { c.order({ kind: 'overtime', on: true }); faults.set('0 12', { ...faults.get('0 12'), overtime: true }); }
      c.goTo(h + 1);
      hours[d]!.push(c.state);
    }
  }
  return { c, hours, faults };
}

/** The same season with no page at all: each day opens with the plan, and at 9:00 staff and crews are sent where the days before left them, and officers as many more or fewer than planned as they were left. */
function headless(s: Settings, orders: readonly KeptOrder[], faults = new Map<string, HourChange['faults']>()): { hours: DayState[][]; season: SeasonResult } {
  const opening = openFair(s), policy: Policy = policyFor(s, opening), hours: DayState[][] = [];
  const more = [0, 0, 0, 0, 0, 0];
  let season = beginSeason(opening, policy);
  for (let d = 0; d < 12; d++) {
    let day = openDay(opening, policy, season);
    const plan = [...day.now.officers], sent = more.some((n) => n !== 0) ? { officers: plan.map((n, z) => Math.max(0, n + more[z]!)) } : {};
    for (const { day: on, order: o } of orders) if (on === d && o.kind === 'officers') more[o.zone] = o.to - Math.round(plan[o.zone]!);
    hours.push([]);
    while (!dayOver(day)) {
      const h = day.now.hour, before = h === 0 ? orders.filter((o) => o.day < d && ['staff', 'crew'].includes(o.order.kind)) : [], due = [...before, ...orders.filter((o) => o.day === d && o.hour === h)].map((o) => o.order), f = faults.get(`${d} ${h}`);
      day = advanceHour(day, { ...(h === 0 ? sent : {}), ...coreOf(due, day), ...(f ? { faults: f } : {}) });
      hours[d]!.push(day);
    }
    season = closeDay(season, day);
  }
  return { hours, season: finishSeason(opening, policy, season) };
}

describe('the match test for every kind of order', () => {
  for (const s of [settings(), settings({ seed: 10 }), settings({ seed: 12, start: 'today' }), settings({ seed: 3, inspection: true })]) it(`a season played by hand is the headless one with the same orders: seed ${s.seed}, ${s.start}`, async () => {
    // Today's fair has no chairlift.
    const orders = EVERY.filter((o) => s.start === 'rundown' || o.order.kind !== 'crew'), { c, hours, faults } = byHand(s, orders), sim = headless(s, orders, faults);
    expect(faults.size).toBeGreaterThan(0);
    for (let d = 0; d < 12; d++) for (let h = 0; h < 14; h++) expect(hours[d]![h]!.now, `day ${d} hour ${h}`).toEqual(sim.hours[d]![h]!.now);
    expect(c.report!.result).toStrictEqual(beforeMorning(sim.season.days[11]!));
    // From the address alone, on a page opened afresh.
    const asked = readDay(dayAddress(s, 4, c.orders).split('?')[1]!);
    expect(asked.orders).toEqual(c.orders);
    for (const d of [4, 1, 0]) { const again = new DayController(asked.settings, undefined, { orders: asked.orders }); again.open(d, true); again.goTo(14); expect(again.report!.result, `day ${d}`).toStrictEqual(beforeMorning(sim.season.days[d]!)); expect(again.orders).toEqual(c.orders); }
    // And the season page.
    const days: DayResult[] = [], run = await playSeason(s, { onDay: (p) => days.push(p.result) }, undefined, c.orders);
    expect(days).toStrictEqual(sim.season.days);
    expect(run.season).toStrictEqual(sim.season);
  });
  for (const only of ['officers', 'staff', 'lots', 'cool', 'closeZone', 'closeGrounds', 'crew'] as const) it(`holds for ${only} alone, and the order changes something`, () => {
    const s = settings({ seed: 10 }), orders = EVERY.filter((o) => o.order.kind === only), { hours } = byHand(s, orders), day = orders[0]!.day, plain = headless(s, []);
    expect(orders.length).toBeGreaterThan(0);
    const { faults } = byHand(s, orders), sim = headless(s, orders, faults);
    for (let d = 0; d < 12; d++) expect(hours[d]!.map((x) => x.now)).toEqual(sim.hours[d]!.map((x) => x.now));
    expect(sim.season.days[day]).not.toEqual(plain.season.days[day]);
  });
});

describe('where people stand', () => {
  const played = (orders: readonly KeptOrder[], day: number, s = settings()): DayController => { const c = new DayController(s, undefined, { orders }); c.open(day); return c; };
  it('is where the player left them when the next day opens, and the day after', () => {
    const c = new DayController(settings()), plan = standing(c.state);
    for (const [hour, order] of EVERY.filter((o) => o.day === 0).map((o) => [o.hour, o.order] as const)) { c.goTo(hour); c.order(order); }
    c.goTo(14);
    const night = standing(c.state);
    for (const d of [1, 2, 7]) {
      c.open(d);
      const now = standing(c.state), usual = standing(played([], d).state);
      expect(now.staff).toEqual(night.staff);
      expect(now.staff.gate).toBeCloseTo(plan.staff.gate - 20);
      // The plan of the first Wednesday reads 9 officers in the Midway and 5 in Food Row.
      expect(now.officers[2]).toBeCloseTo(usual.officers[2]! + 17 - 9, 9);
      expect(now.officers[1]).toBeCloseTo(usual.officers[1]! + 2 - 5, 9);
      expect(now.crew![1]).toBe(3);
      // Zones and stations nobody touched follow the plan of the day.
      for (const z of [0, 3, 4, 5]) expect(now.officers[z]).toBe(usual.officers[z]);
      expect(now.crew![0]).toBe(usual.crew![0]);
    }
  });
  it('keeps the weekend strength of a zone that was given more officers', () => {
    const peak = (orders: readonly KeptOrder[], day: number): { officers: number; peak: number } => { const c = played(orders, day), officers = standing(c.state).officers[2]!; c.goTo(14); return { officers, peak: Math.max(...c.report!.result.peakTension) }; };
    // The first Wednesday's plan reads 9 officers in the Midway, and the player makes it 13.
    const order = [at(0, 4, { kind: 'officers', zone: 2, to: 13 })];
    for (const saturday of [3, 10]) {
      const mine = peak(order, saturday), usual = peak([], saturday);
      expect(mine.officers).toBe(usual.officers + 4);
      expect(mine.peak).toBeLessThanOrEqual(usual.peak);
    }
  });
  it('never has fewer officers than none, and follows the plan again once a zone is set back to it', () => {
    const none = played([at(3, 4, { kind: 'officers', zone: 2, to: 0 })], 5);
    expect(standing(none.state).officers[2]).toBe(0);
    const back = played([at(0, 4, { kind: 'officers', zone: 2, to: 13 }), at(1, 4, { kind: 'officers', zone: 2, to: 9 })], 3);
    expect(standing(back.state)).toEqual(standing(played([], 3).state));
    expect(back.carried).toEqual([]);
  });
  it('is the same when the orders were still waiting as the next day was opened', () => {
    const c = new DayController(settings());
    c.goTo(3); c.order({ kind: 'officers', zone: 2, to: 14 }); c.open(1);
    expect(standing(c.state).officers[2]).toBeCloseTo(standing(played([], 1).state).officers[2]! + 5, 9);
  });
  it('goes back to the plan when the day of the order starts again', () => {
    const c = played(EVERY, 1);
    c.open(0); c.goTo(14); c.open(1);
    expect(standing(c.state)).toEqual(standing(played([], 1).state));
    // Those of the other days are still to come.
    expect(c.orders).toEqual(EVERY.filter((o) => o.day !== 0));
    expect(c.carried).toEqual([]);
  });
  it('leaves out what was ordered for one day', () => {
    for (const d of [1, 2]) {
      const now = standing(played(EVERY, d).state), usual = standing(played([], d).state);
      expect([now.lots, now.cooling, now.closed, now.closeHour]).toEqual([usual.lots, usual.cooling, usual.closed, usual.closeHour]);
    }
  });
  it('counts in what the list says of tomorrow', () => {
    // With more hands on repairs, tonight and tomorrow, the list promises what the next morning then says.
    for (const seed of [4, 7, 16]) {
      const c = new DayController(settings({ seed })), due = (b: FaultBoard): object[] => b.faults.filter((f) => f.trade === 'maintenance' && f.state !== 'done').map((f) => ({ id: f.id, done: f.done }));
      c.goTo(12); c.order({ kind: 'staff', from: 'gate', to: 'maintenance', people: 25 }); c.goTo(14);
      const said = due(c.boardAfter(13)!);
      expect(said.length).toBeGreaterThan(1);
      // The simulation by itself expects everybody back where the plan has them.
      expect(due(faultBoard(c.state)!)).not.toEqual(said);
      c.open(1);
      expect(due(standing(c.state).board!)).toEqual(said);
    }
  });
  it('is told in a line or two of plain words', () => {
    expect(played([], 1).carried).toEqual([]);
    const plan = standing(played([], 1).state).staff, all = played(EVERY, 1), [who, crew, officers, ended, ...more] = all.carried;
    expect(who).toBe(`Staff: gates ${plan.gate - 20}, cleaning ${Math.round(plan.sanitation)}, ride repairs ${Math.round(plan.maintenance) + 20}.`);
    expect(crew).toBe('Chairlift crew: Gate Plaza 3.');
    expect(officers).toMatch(/^Food Row: 3 fewer officers than planned, 2 tonight\. Midway: 8 more, 17 tonight\. Costs \$[\d,]+ tonight\.$/);
    expect(ended).toBe("Yesterday's bus lots ended with the day.");
    expect(more).toEqual([]);
    expect(played(EVERY, 2).carried.at(-1)).toBe("Yesterday's cool rooms, closed zone and early closing ended with the day.");
    expect(played([at(0, 4, { kind: 'officers', zone: 2, to: 13 })], 3).carried[0]).toMatch(/^Midway: 4 more officers than planned, 28 tonight\. Costs \$[\d,]+ tonight\.$/);
    expect(played([at(0, 4, { kind: 'officers', zone: 2, to: 8 })], 3).carried[0]).toMatch(/^Midway: 1 fewer officer than planned, 23 tonight\. Saves \$[\d,]+ tonight\.$/);
  });
  it('costs in the books what the line says', () => {
    const c = played([at(0, 4, { kind: 'officers', zone: 2, to: 13 })], 3), usual = played([], 3), said = Number(/\$([\d,]+)/.exec(c.carried[0]!)![1]!.replace(',', ''));
    c.goTo(14); usual.goTo(14);
    expect(Math.round(c.report!.result.securityCost - usual.report!.result.securityCost)).toBe(said);
    expect(c.readings[13]!.net).toBeCloseTo(c.report!.result.contribution, 4);
  });
  it('says nothing of who stayed when only one-day orders were given', () => {
    expect(played([EVERY[0]!], 1).carried).toEqual(["Yesterday's bus lots ended with the day."]);
  });
});

describe('the address with every kind of order', () => {
  const all: KeptOrder[] = [...EVERY, at(9, 2, { kind: 'lots', to: 0 }), at(11, 13, { kind: 'closeZone', zone: 5 }), at(4, 0, { kind: 'fix', how: 'now', place: 11 })];
  it('is short and reads back the same', () => {
    expect(writeOrders(EVERY.slice(0, 8))).toBe('109b1.111mgr20.112p317.112p22.113l23.210k2.214z5.215mrc10');
    expect(writeOrders([EVERY[8]!, all[11]!, all[12]!])).toBe('217e21.1011b0.1222z6');
    expect(readOrders(writeOrders(all))).toEqual(all);
    for (const o of all) expect(readOrders(writeOrders([o]))).toEqual([o]);
    expect(readDay(`?${dayAddress(DEFAULT_SETTINGS, 3, all).split('?')[1]!}`).orders).toEqual(all);
  });
  it('still reads one written before there were other orders', () => {
    expect(readDay('?seed=4&start=rundown&day=2&fix=111s2.113n12.109c1.118o.209x')).toEqual({
      settings: settings({ seed: 4 }), day: 1, hour: null,
      orders: [at(0, 2, { kind: 'fix', how: 'now', place: 1 }), at(0, 4, { kind: 'fix', how: 'next', place: 11 }), at(0, 0, { kind: 'fix', how: 'callIn', place: 0 }), at(0, 9, { kind: 'overtime', on: true }), at(1, 0, { kind: 'overtime', on: false })],
    });
  });
  it('leaves out what makes no sense', () => {
    for (const bad of ['109b', '109b9', '1309b1', '009b1', '109p7', '109p71', '109p1', '109mgg5', '109mgr0', '109mgx5', '109l31', '109l16', '109z0', '109z7', '109k', '113e10', '109e23', '109e08', '1209c1', '109q1']) expect(readOrders(bad), bad).toEqual([]);
  });
  it('goes from one page to the other and back', () => {
    const s = settings({ seed: 4 }), link = seasonAddress(s, all);
    expect(link).toBe(`./index.html?seed=4&start=rundown&fix=${writeOrders(all)}`);
    expect(readDay(link.split('?')[1]!)).toEqual({ settings: s, day: 0, hour: null, orders: all });
    expect(followDay('?seed=4&day=1&crowd=low', s, 1, all)).toBe(`?seed=4&day=2&crowd=low&fix=${writeOrders(all)}`);
    // The hour that the day has reached is kept too, so that a reload does not start the day again. 9:00 needs no word.
    for (const hour of [1, 6, 14]) expect(readDay(followDay('?seed=4&day=2', s, 1, all, hour))).toMatchObject({ day: 1, hour });
    expect(followDay('?seed=4&day=2&clock=15', s, 1, [], 0)).toBe('?seed=4&day=2');
  });
  it('keeps the orders of later days while an earlier one is only looked at', () => {
    const c = new DayController(settings(), undefined, { orders: EVERY });
    c.open(0, true);
    expect(c.orders).toEqual(EVERY);
    c.goTo(14);
    expect(c.orders).toEqual(EVERY);
    expect(c.done.map((g) => g.order)).toEqual(EVERY.filter((o) => o.day === 0).map((o) => o.order));
  });
});

describe('the season page', () => {
  const net = async (s: Settings, orders: readonly KeptOrder[] = []): Promise<[number, number, number]> => { const r = await playSeason(s, {}, undefined, orders); return [Math.round(r.season.visitors), Math.round(r.season.net), Math.round(r.cashAfter)]; };
  it('plays today\'s numbers when nobody gave an order', async () => {
    const all = [settings(), settings({ seed: 10 }), settings({ seed: 1, manager: 'greedy' }), settings({ seed: 12, start: 'today' })], said = await Promise.all(all.map((s) => net(s)));
    expect(said).toEqual(all.map(simTotals)); expect(new Set(said.map(String)).size).toBe(4);
  });
  it('plays the days of the orders as they were played on the grounds, with one manager for the whole season', async () => {
    const nets = new Set<number>();
    for (const manager of ['balanced', 'greedy', 'cautious', 'baseline', 'no_security'] as ManagerId[]) {
      const s = settings({ seed: 10, manager }), mine: DayResult[] = [], c = new DayController(s, undefined, { orders: EVERY });
      for (let d = 0; d < 12; d++) { c.open(d, true); c.goTo(14); mine.push(c.report!.result); }
      const run = await playSeason(s, {}, undefined, EVERY);
      expect(run.season.days.map(beforeMorning), manager).toStrictEqual(mine);
      nets.add(run.season.net);
      // Every manager has prices of its own, from the first day on.
      const gate = BOTS[manager].policy(openFair(s), null).gatePrice;
      if (manager === 'greedy') expect(gate).toBeGreaterThan(BOTS.balanced.policy(openFair(s), null).gatePrice);
    }
    expect(nets.size).toBeGreaterThan(3);
  });
  it('books officers of days nobody touched, and of the days played by hand, under the manager of the form', async () => {
    const orders = [at(0, 0, { kind: 'lots', to: 1 })], run = await playSeason(settings({ manager: 'no_security' }), {}, undefined, orders), usual = await playSeason(settings(), {}, undefined, orders);
    expect(run.season.days.map((d) => d.securityCost)).toEqual(Array(12).fill(0));
    expect(usual.season.days[0]!.securityCost).toBeGreaterThan(0);
  });
  it('says which days were played by hand', () => {
    expect(handLine([], 'balanced')).toBeNull();
    expect(handLine([at(0, 0, { kind: 'lots', to: 1 })], 'balanced')).toBe('Day 1 (Wed) was played with the orders you gave on the grounds. From day 2 on the balanced manager runs the fair.');
    expect(handLine(EVERY, 'balanced')).toBe('Day 1 (Wed), Day 2 (Thu) and Day 4 (Sat) were played with the orders you gave on the grounds. You gave none on Day 3 (Fri). From day 5 on the balanced manager runs the fair, with your changes to staff, officers and chairlift crews still in place.');
    expect(handLine([at(0, 0, { kind: 'lots', to: 1 })], 'greedy')).toBe('Day 1 (Wed) was played with the orders you gave on the grounds. From day 2 on the greedy manager runs the fair.');
    expect(handLine([at(11, 0, { kind: 'lots', to: 1 })], 'balanced')).toContain('Day 12 (Sun) was played with');
    expect(handLine([at(11, 0, { kind: 'lots', to: 1 })], 'balanced')).not.toContain('From day');
  });
});
