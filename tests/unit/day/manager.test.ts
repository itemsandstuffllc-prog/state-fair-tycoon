import { describe, expect, it } from 'vitest';
import { advanceHour, dayOver } from '@sim/core/day.ts';
import type { HourChange } from '@sim/core/day.ts';
import { beginSeason, closeDay, finishSeason, openDay } from '@sim/core/season.ts';
import type { DayResult, SeasonResult } from '@sim/core/types.ts';
import { dayAddress, followDay, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { DayController } from '../../../src/day/controller.ts';
import type { KeptOrder } from '../../../src/day/faults.ts';
import { HAND_LABELS, handLine } from '../../../src/labels.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS, sameSeason } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const OTHERS = (Object.keys(MANAGERS) as ManagerId[]).filter((m) => m !== DEFAULT_SETTINGS.manager);
const query = (address: string): string => `?${address.split('?')[1]!}`;
const ORDERS: readonly KeptOrder[] = [
  { day: 0, hour: 0, order: { kind: 'lots', to: 3 } }, { day: 0, hour: 2, order: { kind: 'staff', from: 'gate', to: 'maintenance', people: 20 } },
  { day: 1, hour: 5, order: { kind: 'closeZone', zone: 4 } }, { day: 2, hour: 3, order: { kind: 'officers', zone: 2, to: 25 } }, { day: 3, hour: 8, order: { kind: 'closeGrounds', hour: 12 } },
];

/** The season with no page at all, in the simulation's own words: staff are sent again each morning, and officers as many more than planned as they were left. */
function headless(s: Settings, orders: readonly KeptOrder[]): SeasonResult {
  const opening = openFair(s), policy = policyFor(s, opening);
  let season = beginSeason(opening, policy), more = 0;
  for (let d = 0; d < 12; d++) {
    let day = openDay(opening, policy, season);
    const plan = [...day.now.officers], extra = more;
    while (!dayOver(day)) {
      const h = day.now.hour, change: HourChange = {};
      if (h === 0 && extra !== 0) change.officers = plan.map((n, z) => (z === 2 ? Math.max(0, n + extra) : n));
      for (const { day: on, hour, order: o } of orders) {
        if (o.kind === 'staff' && ((on === d && hour === h) || (on < d && h === 0))) change.moveStaff = [{ from: o.from, to: o.to, people: o.people }];
        if (on !== d || hour !== h) continue;
        if (o.kind === 'lots') change.parkAndRide = o.to;
        if (o.kind === 'closeZone') change.closeZones = [o.zone];
        if (o.kind === 'closeGrounds') change.closeHour = o.hour;
        if (o.kind === 'officers') { change.officers = plan.map((n, z) => (z === o.zone ? o.to : n)); more = o.to - Math.round(plan[2]!); }
      }
      day = advanceHour(day, change);
    }
    season = closeDay(season, day);
  }
  return finishSeason(opening, policy, season);
}

describe('a season under another manager', () => {
  for (const manager of OTHERS) for (const orders of [[], ORDERS]) it(`is the same on the grounds, on the season page and in the simulation: ${manager}, ${orders.length} orders`, async () => {
    const s = settings({ seed: 10, manager }), sim = headless(s, orders), days: DayResult[] = [];
    const asked = readDay(query(dayAddress(s, 0, orders))), c = new DayController(asked.settings, undefined, { orders: asked.orders ?? [] });
    for (let d = 0; d < 12; d++) { c.open(d, true); c.goTo(14); days.push(c.report!.result); }
    expect(days).toStrictEqual(sim.days.map(beforeMorning));
    const back = readDay(query(seasonAddress(c.settings, c.orders)));
    expect((await playSeason(back.settings, {}, undefined, back.orders)).season).toStrictEqual(sim);
    // It is not the usual manager's.
    expect(sim.days).not.toEqual(headless(settings({ seed: 10 }), orders).days);
  });
});

describe('the manager in the address', () => {
  for (const manager of OTHERS) it(`goes between all three pages and back: ${manager}`, () => {
    const s = settings({ seed: 4, manager, inspection: true, plan: { gatePrice: 11 } });
    for (const address of [seasonAddress(s, ORDERS), planAddress(s, ORDERS), dayAddress(s, 0, ORDERS)]) {
      expect(new URLSearchParams(query(address)).get('manager')).toBe(manager);
      expect(readDay(query(address))).toEqual({ settings: s, day: 0, hour: null, orders: ORDERS });
    }
    expect(readDay(followDay(query(dayAddress(s, 0)), s, 5, ORDERS))).toEqual({ settings: s, day: 5, hour: null, orders: ORDERS });
  });
  it('is left out for the usual one, and an address without one means that one', () => {
    for (const address of [seasonAddress(settings()), planAddress(settings()), dayAddress(settings(), 3)]) expect(address).not.toContain('manager');
    for (const text of ['?seed=4&day=2', '?seed=4&day=2&manager=', '?seed=4&day=2&manager=nobody', '?seed=4&day=2&manager=balanced']) expect(readDay(text)).toEqual({ settings: settings({ seed: 4 }), day: 1, hour: null });
  });
  it('tells nothing beside the choices that were made', () => {
    for (const manager of OTHERS) {
      const s = settings({ manager });
      expect([...new URLSearchParams(query(dayAddress(s, 0))).keys()].sort()).toEqual(['day', 'manager', 'seed', 'start']);
      expect([...new URLSearchParams(query(planAddress(s))).keys()].sort()).toEqual(['manager', 'seed', 'start']);
    }
  });
});

describe('the orders and the manager they were given under', () => {
  it('part when the manager changes and meet again when it is set back', () => {
    const given = settings({ seed: 4, manager: 'cautious' });
    expect(sameSeason(given, { ...given })).toBe(true);
    for (const manager of ['balanced', 'greedy', 'no_security', 'baseline'] as const) expect(sameSeason(given, { ...given, manager }), manager).toBe(false);
    expect(sameSeason(given, { ...given, manager: 'cautious' })).toBe(true);
  });
  it('part for the seed, the start and the inspection as before', () => {
    const given = settings();
    for (const other of [{ seed: 2 }, { start: 'today' as const }, { inspection: true }]) expect(sameSeason(given, settings(other))).toBe(false);
    expect(sameSeason(given, settings({ inspection: false }))).toBe(true);
  });
  it('are left out in words that name the manager', () => { expect(HAND_LABELS.left).toContain('seed, start, level, manager or inspection'); });
  it('leave one manager to name for the rest of the season', () => {
    expect(handLine(ORDERS.slice(0, 1), 'cautious')).toBe('Day 1 (Wed) was played with the orders you gave on the grounds. From day 2 on the cautious manager runs the fair.');
  });
});

describe('what the planning page may know', () => {
  it('is nothing of the list of opening week', () => {
    const sources = Object.entries(import.meta.glob<string>('/src/plan/*.ts', { query: '?raw', import: 'default', eager: true }));
    expect(sources.length).toBeGreaterThan(4);
    for (const [file, source] of sources) expect(source, file).not.toMatch(/faultBoard|shakedown|\.faults|beginSeason|openDay/i);
  });
});
