import { describe, expect, it } from 'vitest';
import { ACTS } from '@sim/data/acts.ts';
import { actOf } from '@sim/core/acts.ts';
import type { StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import roster from '../../../assets/data/ohio/acts.json';
import { actName } from '../../../src/act-names.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { planLine } from '../../../src/labels.ts';
import data from '../../../src/plan/plan.json';
import { filled, ownParts, pricesOf, readPlan, samePlan, withPlan, writePlan } from '../../../src/plan/plan.ts';
import type { Plan, Prices } from '../../../src/plan/plan.ts';
import { DARK, NO_PARADE, billLike, heldTicket, stepTicket, topTicket, withNight } from '../../../src/plan/bill.ts';
import type { Bill } from '../../../src/plan/bill.ts';
import { NOTHING_ON, fullCalendar, ownCalendar } from '../../../src/plan/schedule.ts';
import type { Calendar } from '../../../src/plan/schedule.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const MANAGER_IDS = Object.keys(MANAGERS) as ManagerId[], STARTS: readonly StartKind[] = ['rundown', 'today'];
const query = (address: string): string => `?${address.split('?')[1]!}`;
/** A headliner on the second Saturday at a price of the player's, a free local show on the first Monday, and one act at its usual price. */
const BILL: Bill = DARK.map((_, day) => (day === 10 ? { act: 'act23', price: 60 } : day === 5 ? { act: 'act05', price: 0 } : day === 3 ? { act: 'act12', price: 35 } : null));
const PARADE = { time: 'afternoon', days: [3, 10], floats: 6 } as const;
const OWN: Calendar = { bill: BILL, parade: PARADE };

describe('the names of the acts', () => {
  it('are the parody names, and the invented name where an act has none', () => {
    expect(data.actNames).toBe('parody');
    for (const act of roster.acts) expect(actName(act.id)).toBe(act.parody || act.invented);
    expect(actName('act23')).not.toBe(roster.acts.find((a) => a.id === 'act23')!.invented); expect(actName('act01')).toBe('Professor Bubbles Kids Show');
  });
  it('are the invented ones with one word changed in the data, and there is one for every act of the simulation', () => {
    for (const act of ACTS) { const named = roster.acts.find((a) => a.id === act.id)!; expect(actName(act.id, 'invented')).toBe(named.invented); expect([named.level, named.audience]).toEqual([act.level, act.audience]); }
    expect(new Set(ACTS.map((a) => actName(a.id))).size).toBe(ACTS.length);
    expect(() => actName('act99')).toThrow();
  });
});

describe('the bill and the parade in the policy', () => {
  it('are no manager\'s: every one of them has the older sizes and no parade', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) {
      const s = settings({ manager, start }), { bill, parade } = pricesFor(s).calendar, policy = policyFor(s, openFair(s));
      expect([bill, parade, policy.bill, policy.extras], manager).toEqual([undefined, undefined, null, undefined]); expect(policy.concerts.some((c) => c !== 'none')).toBe(true);
    }
  });
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`go in, and change nothing else: ${manager}, ${start}`, () => {
    const s = settings({ manager, start }), opening = openFair(s), without = policyFor(s, opening), at = (calendar: Calendar) => policyFor({ ...s, plan: { calendar } }, opening);
    expect(at({ bill: BILL })).toStrictEqual({ ...without, bill: BILL });
    expect(at({ parade: PARADE })).toStrictEqual({ ...without, extras: { parade: PARADE } });
    expect(at({ parade: NO_PARADE })).toStrictEqual(without);
  });
  it('leave whatever else the extras of a policy hold', () => {
    const policy = { ...policyFor(settings(), openFair(settings())), extras: { office: true } };
    expect(withPlan(policy, { calendar: { parade: PARADE } }).extras).toEqual({ office: true, parade: PARADE }); expect(policy.extras).toEqual({ office: true });
  });
});

describe('starting a bill', () => {
  it('takes the acts nearest the manager\'s sizes, night for night, and keeps his dark nights dark', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) {
      const { concerts } = policyFor(settings({ manager, start }), openFair(settings({ manager, start }))), bill = billLike(concerts);
      expect(bill.map((b) => b === null)).toEqual(concerts.map((c) => c === 'none'));
      bill.forEach((b, day) => { if (b) { const act = actOf(b.act); expect(act.level).toBe({ local: 'local', mid: 'regional', top: 'headliner' }[concerts[day] as 'mid']); expect(b.price).toBe(act.price); } });
    }
    // The nearest by the tickets fans want comes first, and nobody plays twice before everybody of that level has played.
    const all = billLike(Array(12).fill('mid')).map((b) => b!.act), tier = T.concerts.tiers.mid, regional = ACTS.filter((a) => a.level === 'regional');
    expect(all[0]).toBe('act12'); expect(new Set(all.slice(0, regional.length)).size).toBe(regional.length); expect(all[regional.length]).toBe(all[0]);
    expect(Math.min(...regional.map((a) => Math.abs(a.draw - tier.draw)))).toBe(Math.abs(actOf(all[0]!).draw - tier.draw));
  });
  it('sets and clears one night, and leaves the others', () => {
    const one = withNight(BILL, 0, { act: 'act01', price: 15 });
    expect(one[0]).toEqual({ act: 'act01', price: 15 }); expect(one.slice(1)).toEqual(BILL.slice(1)); expect(withNight(one, 0, null)).toEqual(BILL);
  });
  it('steps a ticket by the level of the act, and stops at the price its fans are used to, at free and at the top', () => {
    expect([stepTicket('act23', 68, 1), stepTicket('act23', 68, -1), stepTicket('act23', 65, 1), stepTicket('act12', 34, 1), stepTicket('act12', 35, 1)]).toEqual([70, 65, 68, 35, 36]);
    for (const act of ACTS) { const top = topTicket(act.id); expect(top).toBeGreaterThan(act.band[1]); expect(stepTicket(act.id, top, 1)).toBe(top); expect(stepTicket(act.id, 0, -1)).toBe(0); expect(stepTicket(act.id, act.band[0], -1)).toBeLessThan(act.band[0]); }
    expect([heldTicket('act23', 999), heldTicket('act23', 61)]).toEqual([topTicket('act23'), 61]);
    // A show can be free with admission: stepping down from the usual price comes to exactly nothing for every act, and stays there.
    for (const act of ACTS) { let price = act.price; for (let i = 0; i < 200 && price > 0; i++) price = stepTicket(act.id, price, -1); expect(price, act.id).toBe(0); expect(stepTicket(act.id, 1, -1), act.id).toBe(0); }
  });
});

describe('the bill and the parade in the address', () => {
  it('are short, and are read back as they were, alone and with the rest', () => {
    expect(writePlan({ calendar: OWN })).toBe('lzzzlze0zzzzw60-o64b');
    const more: Plan = { gatePrice: 11.5, security: { day: 14 }, commission: 0.225 };
    for (const calendar of [OWN, { bill: BILL }, { parade: PARADE }, { bill: DARK }, { parade: { time: 'dusk', days: [0, 11], floats: 0 } }, { parade: { time: 'morning', days: [9], floats: 3 } }, { bill: billLike(Array(12).fill('mid')) }, { themes: { 5: 'family' }, dealDays: [1], show: { kind: 'drones', days: [3] }, ...OWN }] as Calendar[]) {
      expect(readPlan(writePlan({ calendar })), writePlan({ calendar })).toEqual({ calendar }); expect(readPlan(writePlan({ ...more, calendar }))).toEqual({ ...more, calendar });
    }
    expect(writePlan({ calendar: { bill: DARK } })).toBe('l0'); expect(writePlan({ calendar: { parade: { time: 'dusk', days: [3], floats: 0 } } })).toBe('od04'); expect(writePlan({ calendar: { parade: { time: 'morning', days: [3], floats: 2 } } })).toBe('om24');
    for (const act of ACTS) { const bill = withNight(DARK, 0, { act: act.id, price: act.price }); expect(writePlan({ calendar: { bill } })).toMatch(/^l[a-x]$/); expect(readPlan(writePlan({ calendar: { bill } }))).toEqual({ calendar: { bill } }); }
  });
  it('are not written for the manager\'s own, and part one\'s addresses read as they did', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) { const managers = pricesFor(settings({ manager, start })); expect(ownParts(managers, managers)).toBeUndefined(); expect(ownParts({ ...managers, calendar: { ...managers.calendar, parade: NO_PARADE } }, managers)).toBeUndefined(); }
    const old = 'g11.5-b000200000010-c22.5-slnn-d14-rxxxxxx1-a6f7s-e29-m2.5-ff4b-x50', plan = readPlan(old)!;
    expect(writePlan(plan)).toBe(old); expect(plan.calendar).toEqual({ themes: { 5: 'family', 6: 'senior' }, dealDays: [1, 8], dealPrice: 2.5, show: { kind: 'fireworks', days: [3, 10] }, crew: 0.5 });
  });
  it('are left out where they make no sense, or are there already, and a price is held to what can be asked', () => {
    for (const bad of ['l', 'ly', 'l5', 'l00', 'la1234', 'lz9', 'laaaaaaaaaaaaa', 'lA', 'o', 'o6', 'o74', 'oa64', 'o644', 'o60', 'om', 'od4', 'o6d']) expect(readPlan(bad), bad).toBeUndefined();
    expect(readPlan('la-lb-o64-o65')).toEqual({ calendar: { bill: withNight(DARK, 0, { act: 'act01', price: 15 }), parade: { time: 'afternoon', days: [3], floats: 6 } } });
    expect(readPlan('lw999')!.calendar!.bill![0]).toEqual({ act: 'act23', price: topTicket('act23') }); expect(readPlan('o6b4')!.calendar!.parade!.days).toEqual([3, 10]);
    expect(readPlan('o0')).toEqual({ calendar: { parade: NO_PARADE } });
  });
  it('go between all three pages, and are a changed plan for the orders', () => {
    const s = settings({ plan: { calendar: OWN } }), managers = pricesFor(settings());
    for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(query(address)).settings).toEqual(s);
    expect(samePlan({ calendar: OWN }, { calendar: structuredClone(OWN) as Calendar }, managers)).toBe(true); expect(samePlan(undefined, { calendar: { parade: PARADE } }, managers)).toBe(false);
    expect(samePlan({ calendar: OWN }, { calendar: { ...OWN, bill: withNight(BILL, 10, { act: 'act23', price: 65 }) } }, managers)).toBe(false);
    expect(ownParts(filled({ calendar: OWN }, managers), managers)).toEqual({ calendar: OWN }); expect(fullCalendar(OWN, NOTHING_ON)).toEqual({ ...NOTHING_ON, ...OWN });
    // A manager with a parade of his own can have it taken away.
    const theirs = { ...NOTHING_ON, parade: PARADE }; expect(ownCalendar({ ...NOTHING_ON, parade: NO_PARADE }, theirs)).toEqual({ parade: NO_PARADE }); expect(fullCalendar({ parade: NO_PARADE }, theirs).parade).toBeUndefined();
  });
});

describe('a season with a bill and a parade', () => {
  for (const start of STARTS) it(`plays by them, and a day on the grounds is the same day: ${start}`, async () => {
    const s = settings({ seed: 5, start, plan: { calendar: OWN } }), { season } = await playSeason(readDay(query(seasonAddress(s))).settings);
    // The bill stands for all twelve nights. No night keeps a size of the manager's.
    expect(season.days.map((d) => d.concertCost)).toEqual(BILL.map((b) => (b ? actOf(b.act).booking : 0))); expect(season.days.map((d) => d.hallGuests > 0)).toEqual(BILL.map((b) => b !== null));
    expect(season.days[5]!.concertTickets).toBe(0); expect(season.days[10]!.concertRevenue).toBeCloseTo(season.days[10]!.concertTickets * 60, 6);
    // No winter comes before a first season, so no deposit was paid and every act is paid in full at the fair.
    expect(season.prepaid).toBe(0);
    expect(season.days.map((d) => d.extras!.paradeCost)).toEqual(BILL.map((_, d) => (d === 3 || d === 10 ? 9_000 : 0))); expect(season.extras!.income.floats).toBe(15_000);
    const asked = readDay(query(dayAddress(s, 3))), day = new DayController(asked.settings);
    day.open(3, true); day.goTo(14); expect(day.report!.result).toStrictEqual(beforeMorning(season.days[3]!));
  });
});

describe('the line on the season page', () => {
  it('names the concerts and the parade when they are the player\'s own', () => {
    expect(planLine({ calendar: OWN }, 'balanced')).toBe('Your choices: calendar (your own acts on 3 nights, afternoon parade on 2 days). The balanced manager decides the rest.');
    expect(planLine({ calendar: { bill: DARK, parade: NO_PARADE } }, 'balanced')).toContain('calendar (no concerts, no parade)');
    expect(planLine({ calendar: { dealDays: [1], parade: { time: 'dusk', days: [3], floats: 1 } } }, 'balanced')).toContain('calendar (food deal on 1 day, dusk parade on 1 day)');
  });
});
