import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import type { CardId, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { planLine } from '../../../src/labels.ts';
import { PLAN, filled, ownParts, pricesOf, readPlan, samePlan, stepDeal, withPlan, writePlan } from '../../../src/plan/plan.ts';
import type { Plan, Prices } from '../../../src/plan/plan.ts';
import { CARDS, NOTHING_ON, fullCalendar, ownCalendar, withDay } from '../../../src/plan/schedule.ts';
import type { Calendar } from '../../../src/plan/schedule.ts';
import { tabIn, withTab } from '../../../src/plan/tabs.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const MANAGER_IDS = Object.keys(MANAGERS) as ManagerId[], STARTS: readonly StartKind[] = ['rundown', 'today'];
const query = (address: string): string => `?${address.split('?')[1]!}`;
/** A calendar with something in every part: a theme on the first Monday, food deals on both Thursdays below the usual price, and fireworks on both Saturdays with half the crew. */
const OWN: Calendar = { themes: { 5: 'family' }, dealDays: [1, 8], dealPrice: 2.5, show: { kind: 'fireworks', days: [3, 10] }, crew: 0.5 };
const REST: Plan = { gatePrice: 11.5, parkAndRide: [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0], commission: 0.225, staff: { gate: 'lean' }, security: { day: 14, rules: { closeHour: true } } };

describe('the calendar in the manager\'s policy', () => {
  it('is the one the simulation gives every manager the game has, and empty only with the default settings', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) {
      const s = settings({ manager, start }), calendar = pricesFor(s).calendar;
      const { calendar: themes, dealDays, dealPrice, show, showDays, exitStaff } = BOTS[manager].policy(openFair(s), null);
      expect(calendar, manager).toEqual({ themes, dealDays, dealPrice, show: { kind: show, days: showDays }, crew: exitStaff });
      expect(calendar).toMatchObject({ dealPrice: T.dealDay.defaultPrice, crew: 1 });
      if (manager === 'baseline') expect(calendar).toEqual({ themes: Array(12).fill(null), dealDays: [], dealPrice: T.dealDay.defaultPrice, show: { kind: 'none', days: [] }, crew: 1 }); else expect(calendar).not.toEqual(NOTHING_ON);
    }
  });
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`goes in part by part, and changes nothing else: ${manager}, ${start}`, () => {
    const s = settings({ manager, start }), opening = openFair(s), without = policyFor(s, opening), at = (calendar: Calendar | undefined, more: Plan = {}) => policyFor({ ...s, plan: { ...more, calendar } }, opening);
    for (const more of [{}, { gatePrice: 11.5, wristband: 41 }] as Plan[]) {
      for (const card of CARDS) for (const day of [0, 5, 11]) expect(at({ themes: { [day]: card } }, more)).toStrictEqual({ ...without, ...more, calendar: without.calendar.map((c, d) => (d === day ? card : c)) });
      expect(at({ dealDays: [1, 8] }, more)).toStrictEqual({ ...without, ...more, dealDays: [1, 8] });
      expect(at({ dealDays: [1], dealPrice: 2 }, more)).toStrictEqual({ ...without, ...more, dealDays: [1], dealPrice: 2 });
      for (const kind of ['fireworks', 'drones'] as const) expect(at({ show: { kind, days: [3] } }, more)).toStrictEqual({ ...without, ...more, show: kind, showDays: [3] });
      expect(at({ show: { kind: 'drones', days: [3] }, crew: 0 }, more)).toStrictEqual({ ...without, ...more, show: 'drones', showDays: [3], exitStaff: 0 });
    }
    for (const nothing of [undefined, {}, { themes: {} }]) expect(at(nothing)).toStrictEqual(without);
    expect(policyFor({ ...s, plan: { calendar: { ...pricesFor(s).calendar, themes: {} } } }, opening)).toStrictEqual(without);
    expect(policyFor({ ...s, plan: pricesFor(s) }, opening)).toStrictEqual(without);
  });
  it('leaves the manager\'s policy as it was', () => {
    const policy = BOTS.balanced.policy(openFair(settings()), null), before = structuredClone(policy);
    withPlan(policy, { calendar: OWN });
    expect(policy).toStrictEqual(before);
  });
  it('takes a day back from a manager who has something on it', () => {
    const theirs = { ...NOTHING_ON, themes: NOTHING_ON.themes.map((c, d) => (d === 6 ? 'senior' as CardId : c)), dealDays: [1, 8], show: { kind: 'fireworks' as const, days: [2, 3] } };
    const cleared = ownCalendar(NOTHING_ON, theirs)!;
    expect(cleared).toEqual({ themes: { 6: null }, dealDays: [], show: { kind: 'none', days: [] } });
    expect(readPlan(writePlan({ calendar: cleared }))).toEqual({ calendar: cleared });
    expect(writePlan({ calendar: cleared })).toBe('a70-e0-f0');
    expect(fullCalendar(cleared, theirs)).toEqual(NOTHING_ON);
    const policy = { ...BOTS.balanced.policy(openFair(settings()), null), calendar: [...theirs.themes], dealDays: [1, 8], show: 'fireworks' as const, showDays: [2, 3] };
    // One day of the player's leaves the manager's others as they are.
    expect(withPlan(policy, { calendar: { themes: { 0: 'kids' } } }).calendar).toEqual(theirs.themes.map((c, d) => (d === 0 ? 'kids' : c)));
    expect(withPlan(policy, { calendar: cleared })).toMatchObject({ calendar: Array(12).fill(null), dealDays: [], show: 'none', showDays: [] });
  });
});

describe('the parts of a calendar', () => {
  it('has every card of the simulation but the one its experiments keep', () => {
    expect([...CARDS].sort()).toEqual(Object.keys(T.themes.cards).filter((id) => id !== 'seniorMorning').sort());
  });
  it('steps the deal price by half a dollar between the simulation\'s two ends', () => {
    const [least, most] = T.dealDay.prices;
    expect(PLAN.calendar.deal).toMatchObject({ least, most });
    expect([stepDeal(3, 1, 3), stepDeal(3, -1, 3), stepDeal(least!, -1, 3), stepDeal(most!, 1, 3)]).toEqual([3.5, 2.5, least, most]);
  });
  it('switches a day on and off, and keeps the days in order', () => {
    expect(withDay([], 8)).toEqual([8]); expect(withDay([8], 1)).toEqual([1, 8]); expect(withDay([1, 8, 10], 8)).toEqual([1, 10]);
  });
  it('drops what changes nothing: the price without a deal day, and the crew without a show', () => {
    expect(ownCalendar({ ...NOTHING_ON, dealPrice: 2, crew: 0 }, NOTHING_ON)).toBeUndefined();
    expect(ownCalendar({ ...NOTHING_ON, dealDays: [1], dealPrice: 2, crew: 0 }, NOTHING_ON)).toEqual({ dealDays: [1], dealPrice: 2 });
    expect(ownCalendar({ ...NOTHING_ON, show: { kind: 'drones', days: [3] }, crew: 0 }, NOTHING_ON)).toEqual({ show: { kind: 'drones', days: [3] }, crew: 0 });
  });
});

describe('the calendar in the address', () => {
  it('is short, and is read back as it was, alone and with the rest', () => {
    expect(writePlan({ calendar: OWN })).toBe('a6f-e29-m2.5-ff4b-x50');
    for (const calendar of [OWN, ...CARDS.map((card) => ({ themes: { 0: card, 11: card } })), { dealDays: [0, 9, 10, 11] }, { show: { kind: 'drones', days: [2, 3, 9, 10] } }, { show: { kind: 'fireworks', days: Array.from({ length: 12 }, (_, d) => d) } }, { dealDays: [1], dealPrice: 5 }, { show: { kind: 'fireworks', days: [3] }, crew: 0 }] as Calendar[]) {
      expect(readPlan(writePlan({ calendar })), writePlan({ calendar })).toEqual({ calendar });
      expect(readPlan(writePlan({ ...REST, calendar }))).toEqual({ ...REST, calendar });
    }
    expect(writePlan({ calendar: { dealDays: [1, 8] } })).toBe('e29');
    expect(writePlan({ calendar: { themes: { 0: 'kids', 11: 'cause' } } })).toBe('a1kcw');
  });
  it('is not written for the manager\'s own, and every older address reads as it did', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) { const managers = pricesFor(settings({ manager, start })); expect(ownParts(managers, managers)).toBeUndefined(); expect(ownParts({ ...managers, gatePrice: 11 }, { ...managers, gatePrice: 10 })).toEqual({ gatePrice: 11 }); }
    for (const [old, plan] of [['g11.5-b000200000010-c22.5-slnn-d14-rxxxxxx1', REST], ['g11.5-p7-w41', { gatePrice: 11.5, parkingPrice: 7, wristband: 41 }], ['kh-h20-t21', { security: { weight: 'heavy', chaperoneHour: 11, curfew: 12 } }]] as [string, Plan][]) { expect(readPlan(old)).toEqual(plan); expect(writePlan(plan)).toBe(old); }
  });
  it('is left out where it makes no sense, or is there already, and holds the rest', () => {
    for (const bad of ['a', 'a6', 'a6z', 'a0f', 'adf', 'a6f6k', 'a6ff', 'e', 'ed', 'e22', 'e02', 'e2x', 'm', 'mx', 'm3', 'f', 'ff', 'fd', 'f3', 'fg3', 'ff33', 'f00', 'x', 'x-1', 'xx', 'x50']) expect(readPlan(bad)?.calendar?.themes ?? readPlan(bad)?.calendar?.dealDays ?? readPlan(bad)?.calendar?.show, bad).toBeUndefined();
    expect(readPlan('g11-a6z-ed-ff')).toEqual({ gatePrice: 11 });
    expect(readPlan('a6f-a7s-e2-e9')).toEqual({ calendar: { themes: { 5: 'family' }, dealDays: [1] } });
    // Days in any order are the same days.
    expect(readPlan('e92-ffb4')).toEqual({ calendar: { dealDays: [1, 8], show: { kind: 'fireworks', days: [3, 10] } } });
  });
  it('holds a price and a crew to what can be set', () => {
    expect(readPlan('e2-m99')!.calendar!.dealPrice).toBe(5); expect(readPlan('e2-m0')!.calendar!.dealPrice).toBe(2); expect(readPlan('e2-m2.7')!.calendar!.dealPrice).toBe(2.5);
    expect(readPlan('ff4-x60')!.calendar!.crew).toBe(0.5); expect(readPlan('ff4-x999')!.calendar!.crew).toBe(1);
  });
  it('goes between all three pages, and keeps its tab open', () => {
    const s = settings({ plan: { calendar: OWN } }), tabs = ['prices', 'vendors', 'staff', 'security', 'calendar'];
    for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(query(address)).settings).toEqual(s);
    expect(tabIn(withTab('?seed=4&plan=a6f', 'calendar', tabs), tabs)).toBe('calendar');
  });
  it('is a changed plan for the orders, until it is set back', () => {
    const managers = { ...pricesFor(settings()), calendar: NOTHING_ON }, given = filled({ calendar: OWN }, managers);
    expect(ownParts(given, managers)).toEqual({ calendar: OWN });
    // Against the balanced manager's own, the two deal Thursdays are his already.
    const { dealDays, ...rest } = OWN, his = pricesFor(settings()); expect(his.calendar.dealDays).toEqual(dealDays); expect(ownParts(filled({ calendar: OWN }, his), his)).toEqual({ calendar: rest }); expect(samePlan({ calendar: OWN }, { calendar: rest }, his)).toBe(true);
    expect(samePlan({ calendar: OWN }, given, managers)).toBe(true);
    for (const one of [{ themes: { 0: 'kids' } }, { dealDays: [1] }, { show: { kind: 'drones', days: [1] } }] as Calendar[]) expect(samePlan(undefined, { calendar: one }, managers)).toBe(false);
    expect(samePlan(undefined, { calendar: { dealPrice: 2, crew: 0 } }, managers)).toBe(true);
  });
});

describe('a season with a calendar', () => {
  for (const start of STARTS) it(`plays by it, and a day on the grounds is the same day: ${start}`, async () => {
    const s = settings({ seed: 5, start, plan: { calendar: { ...OWN, themes: Object.fromEntries(NOTHING_ON.themes.map((_, d) => [d, OWN.themes![d] ?? null])) } } }), { season } = await playSeason(readDay(query(seasonAddress(s))).settings), plain = await playSeason(settings({ seed: 5, start }));
    expect(season.days.map((d) => d.themeCost > 0)).toEqual(Array.from({ length: 12 }, (_, d) => d === 5));
    expect(season.days.map((d) => d.satisfactionLines.dealDay > 0)).toEqual(Array.from({ length: 12 }, (_, d) => d === 1 || d === 8));
    expect(season.days.map((d) => d.show !== 'none')).toEqual(Array.from({ length: 12 }, (_, d) => d === 3 || d === 10));
    // Without a plan the season has the manager's.
    const theirs = BOTS.balanced.policy(openFair(settings({ seed: 5, start })), null);
    expect(plain.season.days.map((d) => d.themeCost > 0)).toEqual(theirs.calendar.map((card) => card !== null)); expect(plain.season.days.map((d) => d.show !== 'none')).toEqual(theirs.calendar.map((_, d) => theirs.showDays.includes(d)));
    const asked = readDay(query(dayAddress(s, 3))), day = new DayController(asked.settings);
    day.open(3, true); day.goTo(14);
    expect(day.report!.result).toStrictEqual(beforeMorning(season.days[3]!));
  });
});

describe('the line on the season page', () => {
  it('names the calendar when it is the player\'s own', () => {
    expect(planLine({ calendar: OWN }, 'balanced')).toBe('Your choices: calendar (Family Discount Day on Mon 6, $2.50 food deal on 2 days, fireworks on 2 nights, half the traffic crew). The balanced manager decides the rest.');
    expect(planLine({ calendar: { themes: { 5: 'family', 6: 'senior' }, dealDays: [1], show: { kind: 'drones', days: [3] }, crew: 0 } }, 'greedy')).toContain('calendar (Family Discount Day on Mon 6, Senior Day on Tue 7, food deal on 1 day, drone show on 1 night, no traffic crew)');
    expect(planLine({ calendar: { themes: { 6: null }, dealDays: [], show: { kind: 'none', days: [] } } }, 'balanced')).toContain('calendar (no theme on Tue 7, no food deal, no closing show)');
    expect(planLine({ calendar: {} }, 'balanced')).toBeNull();
  });
});
