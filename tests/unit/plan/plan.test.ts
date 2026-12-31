import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { dayAddress, followDay, planAddress, readDay, seasonAddress, writeOrders } from '../../../src/day/address.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { DayController } from '../../../src/day/controller.ts';
import type { KeptOrder } from '../../../src/day/faults.ts';
import { DAY } from '../../../src/day/settings.ts';
import { planLine } from '../../../src/labels.ts';
import { PLAN, filled, heldPrice, ownParts, pricesOf, readPlan, samePlan, stepLots, stepPrice, writePlan } from '../../../src/plan/plan.ts';
import type { Plan, PricePart } from '../../../src/plan/plan.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS, managerFromUrl } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const LOTS = [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0];
/** One of each part, none of them a price that any manager asks. */
const WHOLE: Omit<Required<Plan>, 'commission' | 'staff' | 'security' | 'calendar' | 'comfort'> = { gatePrice: 11.5, parkingPrice: 7, wristband: 41, parkAndRide: LOTS };
const PARTS = Object.keys(WHOLE) as (keyof typeof WHOLE)[];
const ORDERS: readonly KeptOrder[] = [{ day: 0, hour: 0, order: { kind: 'lots', to: 1 } }, { day: 1, hour: 3, order: { kind: 'officers', zone: 2, to: 17 } }];
const query = (address: string): string => `?${address.split('?')[1]!}`;
const totals = async (s: Settings): Promise<[number, number, number]> => { const r = await playSeason(s); return [Math.round(r.season.visitors), Math.round(r.season.net), Math.round(r.cashAfter)]; };

describe('a season without a plan', () => {
  it('has the numbers it always had', async () => {
    expect(await totals(settings())).toEqual([622_059, 560_358, 659_445]);
    expect(await totals(settings({ seed: 10 }))).toEqual([521_695, -441_265, 0]);
    expect(await totals(settings({ manager: 'greedy' }))).toEqual([524_261, 1_193_639, 1_292_726]);
    expect(await totals(settings({ seed: 12, start: 'today' }))).toEqual([946_057, 93_020, 192_107]);
  });
  it('is the same season as one with the manager\'s own prices set by hand', async () => {
    const s = settings({ seed: 12, start: 'today' }), plan = pricesOf(policyFor(s, openFair(s)));
    expect((await playSeason({ ...s, plan })).season).toStrictEqual((await playSeason(s)).season);
  });
});

describe('the plan in the manager\'s policy', () => {
  for (const manager of Object.keys(MANAGERS) as ManagerId[]) it(`puts each part in, and nothing else: ${manager}`, () => {
    const s = settings({ manager }), opening = openFair(s), without = policyFor(s, opening);
    expect(without).toStrictEqual(BOTS[manager].policy(opening, null));
    for (const part of PARTS) expect(policyFor({ ...s, plan: { [part]: WHOLE[part] } }, opening), part).toStrictEqual({ ...without, [part]: WHOLE[part] });
    expect(policyFor({ ...s, plan: WHOLE }, opening)).toStrictEqual({ ...without, ...WHOLE });
    expect(policyFor({ ...s, plan: {} }, opening)).toStrictEqual(without);
    expect(policyFor({ ...s, plan: { gatePrice: undefined } }, opening)).toStrictEqual(without);
  });
  it('goes with the ride inspection', () => {
    const s = settings({ inspection: true }), opening = openFair(s);
    expect(policyFor({ ...s, plan: WHOLE }, opening)).toStrictEqual({ ...policyFor(s, opening), ...WHOLE });
  });
  it('holds for the days after the last order too, whoever runs them', async () => {
    const run = await playSeason(settings({ manager: 'greedy', plan: WHOLE }), {}, undefined, ORDERS);
    expect(run.season.days.map((d) => d.busCost > 0)).toEqual(LOTS.map((n, d) => n > 0 || d === 0));
  });
});

describe('the steps', () => {
  it('go by the simulation\'s own half dollar at the gate, up to the ends', () => {
    expect(stepPrice('gatePrice', 10, 1, 10)).toBe(10.5);
    expect(stepPrice('gatePrice', 10, -1, 10)).toBe(9.5);
    for (const part of Object.keys(PLAN.steps) as PricePart[]) {
      const { least, most, by } = PLAN.steps[part];
      expect(stepPrice(part, least, -1, 10)).toBe(least);
      expect(stepPrice(part, most, 1, 10)).toBe(most);
      let price = least, presses = 0;
      while (price < most) { price = stepPrice(part, price, 1, least); presses++; }
      expect(presses).toBe((most - least) / by);
    }
    for (const start of ['rundown', 'today'] as const) for (const manager of ['balanced', 'cautious'] as const) for (const seed of [1, 2, 3]) {
      const s = settings({ seed, start, manager }), { gatePrice } = policyFor(s, openFair(s));
      expect(heldPrice('gatePrice', gatePrice)).toBe(gatePrice);
    }
  });
  it('stop at a manager\'s price between two steps', () => {
    expect(stepPrice('gatePrice', 16.9, 1, 16.9)).toBe(17);
    expect(stepPrice('gatePrice', 17, -1, 16.9)).toBe(16.9);
    expect(stepPrice('gatePrice', 16.9, -1, 16.9)).toBe(16.5);
    expect(stepPrice('gatePrice', 16.5, 1, 16.9)).toBe(16.9);
  });
  it('take a day through off, one, two and three lots and off, as many as the panel on the grounds allows', () => {
    expect([0, 1, 2, 3, 4].map(stepLots)).toEqual([1, 2, 3, 0, 0]);
    expect(PLAN.lots).toBe(DAY.steps.lots);
  });
});

describe('the plan in the address', () => {
  it('is short, and is read back as it was', () => {
    expect(writePlan(WHOLE)).toBe('g11.5-p7-w41-b000200000010');
    expect(readPlan(writePlan(WHOLE))).toEqual(WHOLE);
    for (const part of PARTS) expect(readPlan(writePlan({ [part]: WHOLE[part] })), part).toEqual({ [part]: WHOLE[part] });
    expect(readPlan(writePlan({ parkingPrice: 0, parkAndRide: Array(12).fill(0) }))).toEqual({ parkingPrice: 0, parkAndRide: Array(12).fill(0) });
  });
  it('takes three lots, and still reads a plan written when two were the most', () => {
    const three = [0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 3, 1];
    expect(writePlan({ parkAndRide: three })).toBe('b000300000031');
    expect(readPlan('b000300000031')).toEqual({ parkAndRide: three });
    expect(readPlan('g11.5-p7-w41-b000200000010')).toEqual(WHOLE);
    expect(readPlan('b000400000000')!.parkAndRide![3]).toBe(3);
  });
  it('is left out when there is none', () => {
    expect(readDay('?seed=4')).toEqual({ settings: settings({ seed: 4 }), day: 0, hour: null });
    expect(readDay('?plan=')).toEqual(readDay(''));
    expect(seasonAddress(settings({ plan: {} }))).toBe('./index.html?seed=1&start=rundown');
  });
  it('leaves out nonsense and keeps the rest', () => {
    for (const bad of ['x', 'g', 'g-5', 'gten', 'g1e3', 'g10.555', 'gNaN', 'b1', 'b0002000000101', 'b00020000000x', '<b>', '11', '----', 'G11', 'g 11']) expect(readPlan(bad), bad).toBeUndefined();
    expect(readPlan('gx-p12-q3-b77')).toEqual({ parkingPrice: 12 });
    expect(readPlan('g11-g12')).toEqual({ gatePrice: 11 });
  });
  it('holds what is out of range or between two steps', () => {
    expect(readPlan('g999999-p99-w1-b000900000000')).toEqual({ gatePrice: PLAN.steps.gatePrice.most, parkingPrice: PLAN.steps.parkingPrice.most, wristband: PLAN.steps.wristband.least, parkAndRide: [0, 0, 0, PLAN.lots, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(readPlan('g0-p2.4')).toEqual({ gatePrice: PLAN.steps.gatePrice.least, parkingPrice: 2 });
    expect(readPlan('g10.74')).toEqual({ gatePrice: 10.5 });
  });
  it('goes between all three pages with the orders and the inspection', () => {
    const s = settings({ seed: 4, inspection: true, plan: WHOLE }), plan = 'plan=g11.5-p7-w41-b000200000010';
    expect(planAddress(s, ORDERS)).toBe(`./plan.html?seed=4&start=rundown&inspection=1&${plan}&fix=${writeOrders(ORDERS)}`);
    expect(seasonAddress(s, ORDERS)).toBe(`./index.html?seed=4&start=rundown&inspection=1&${plan}&fix=${writeOrders(ORDERS)}`);
    expect(dayAddress(s, 2, ORDERS)).toBe(`./grounds.html?seed=4&start=rundown&day=3&inspection=1&${plan}&fix=${writeOrders(ORDERS)}`);
    for (const address of [planAddress(s, ORDERS), seasonAddress(s, ORDERS), dayAddress(s, 0, ORDERS)]) expect(readDay(query(address))).toEqual({ settings: s, day: 0, hour: null, orders: ORDERS });
    // The grounds page only touches the day and the orders of its own address.
    expect(readDay(followDay(query(dayAddress(s, 0)), s, 1, ORDERS))).toEqual({ settings: s, day: 1, hour: null, orders: ORDERS });
  });
  it('names a manager only when it is not the usual one', () => {
    expect(planAddress(settings())).toBe('./plan.html?seed=1&start=rundown');
    const s = settings({ manager: 'greedy' });
    expect(planAddress(s)).toBe('./plan.html?seed=1&start=rundown&manager=greedy');
    expect(seasonAddress(s)).toBe('./index.html?seed=1&start=rundown&manager=greedy');
    expect(managerFromUrl(query(planAddress(s)))).toBe('greedy');
    for (const bad of ['', '?manager=', '?manager=nobody', '?manager=toString']) expect(managerFromUrl(bad)).toBe('balanced');
  });
});

describe('the orders and the plan they were given under', () => {
  const managers = pricesOf(policyFor(settings(), openFair(settings())));
  it('part when a price changes and meet again when it is set back', () => {
    const own: Plan = { gatePrice: 11 }, given = filled(own, managers);
    expect(samePlan(own, given, managers)).toBe(true);
    const dearer = { ...given, gatePrice: stepPrice('gatePrice', 11, 1, managers.gatePrice) };
    expect(samePlan(own, dearer, managers)).toBe(false);
    expect(samePlan(own, { ...dearer, gatePrice: stepPrice('gatePrice', dearer.gatePrice, -1, managers.gatePrice) }, managers)).toBe(true);
  });
  it('hold when a price is set to what the manager asks anyway', () => {
    expect(samePlan(undefined, managers, managers)).toBe(true);
    expect(samePlan(undefined, { gatePrice: managers.gatePrice }, managers)).toBe(true);
    expect(samePlan(undefined, { gatePrice: managers.gatePrice + 1 }, managers)).toBe(false);
  });
  it('part for a bus lot too', () => {
    const day = { ...managers, parkAndRide: LOTS };
    expect(samePlan(undefined, day, managers)).toBe(false);
    expect(samePlan({ parkAndRide: LOTS }, day, managers)).toBe(true);
  });
  it('leaves only the player\'s own parts in the address', () => {
    expect(ownParts(managers, managers)).toBeUndefined();
    expect(ownParts({ ...managers, wristband: 41 }, managers)).toEqual({ wristband: 41 });
    expect(ownParts({ ...managers, ...WHOLE }, managers)).toEqual(WHOLE);
  });
});

describe('a day on the grounds', () => {
  for (const start of ['rundown', 'today'] as const) it(`is the day the season page plays with the same plan: ${start}`, async () => {
    const s = settings({ seed: 5, start, plan: WHOLE }), asked = readDay(query(dayAddress(s, 3))), { season } = await playSeason(readDay(query(seasonAddress(s))).settings);
    const day = new DayController(asked.settings);
    day.open(asked.day, true);
    day.goTo(14);
    expect(day.report!.result).toStrictEqual(beforeMorning(season.days[3]!));
    expect(season.days[3]!.busCost).toBeGreaterThan(0);
  });
});

describe('the line on the season page', () => {
  it('names the player\'s own prices and who decides the rest', () => {
    expect(planLine({ gatePrice: 11, parkingPrice: 12, wristband: 38, parkAndRide: [0, 0, 1, 2, 1, 0, 0, 0, 0, 1, 1, 0] }, 'balanced')).toBe('Your choices: gate $11.00, parking $12, wristband $38, bus lots on 5 days. The balanced manager decides the rest.');
    expect(planLine({ parkingPrice: 0, parkAndRide: Array(12).fill(0) }, 'greedy')).toBe('Your choices: free parking, no bus lots. The greedy manager decides the rest.');
    expect(planLine({ parkAndRide: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0] }, 'balanced')).toContain('bus lots on 1 day.');
  });
  it('stands in one place, by the form', () => {
    const page = Object.values(import.meta.glob<string>('/src/main.ts', { query: '?raw', import: 'default', eager: true }))[0]!, form = Object.values(import.meta.glob<string>('/index.html', { query: '?raw', import: 'default', eager: true }))[0]!;
    expect(page.match(/planLine\(/g)).toHaveLength(1);
    expect(page.match(/get\('plan-note'\)\.textContent =/g)).toHaveLength(1);
    expect(form.slice(form.indexOf('<form id="controls"'), form.indexOf('</form>'))).toContain('id="plan-note"');
  });
  it('is not there without a plan', () => { expect(planLine(undefined, 'balanced')).toBeNull(); expect(planLine({}, 'balanced')).toBeNull(); });
});
