import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { RULES_BEFORE_TODAYS_GROUNDS } from '@sim/core/balance.ts';
import type { StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { PLAN, filled, ownParts, pricesOf, readPlan, samePlan, stepStations, stepUnits, withPlan, writePlan } from '../../../src/plan/plan.ts';
import type { Plan, Prices } from '../../../src/plan/plan.ts';
import { DAYS_OF, attendantsOn, fitted, fullCrew, kindOf, ownComfort } from '../../../src/plan/relief.ts';
import type { Comfort, FullComfort } from '../../../src/plan/relief.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const MANAGER_IDS = Object.keys(MANAGERS) as ManagerId[], STARTS: readonly StartKind[] = ['rundown', 'today'];
const query = (address: string): string => `?${address.split('?')[1]!}`, X = null;
/** Something in every part: two stations on Food Row and none on the Midway, every day, 20 units on the Midway, five attendants fewer on weekdays and one more at weekends. */
const OWN: Comfort = { stations: [X, 2, 0, X, X, X], daily: true, units: [X, X, 20, X, X, X], attendants: { week: -5, weekend: 1 } }, NONE: FullComfort = { stations: [0, 0, 0, 0, 0, 0], daily: false, units: [0, 0, 0, 0, 0, 0], attendants: { week: 0, weekend: 0 } };

describe("the manager's own comfort", () => {
  it('is a station on Food Row and one on the Midway at the run-down fair, five at today\'s, on hot days only, and units and attendants to match the fair', () => {
    const at = (start: StartKind, manager: ManagerId = 'balanced') => pricesFor(settings({ start, manager })).comfort;
    expect(at('rundown')).toEqual({ ...NONE, stations: [0, 1, 1, 0, 0, 0] }); expect(at('today')).toEqual({ ...NONE, stations: [1, 1, 1, 1, 1, 0], units: [0, 20, 20, 5, 0, 0] });
    expect(at('rundown', 'cautious')).toEqual(NONE); expect(at('today', 'cautious').units).toEqual([0, 5, 5, 0, 0, 0]); expect(at('today', 'greedy').units).toEqual(NONE.units);
    const TODAY: Record<ManagerId, [number, number]> = { balanced: [46, 55], cautious: [46, 46], greedy: [0, 0], no_security: [46, 55], baseline: [46, 46] };
    for (const manager of MANAGER_IDS) for (const start of STARTS) {
      const s = settings({ manager, start }), opening = openFair(s), policy = policyFor(s, opening);
      expect(fullCrew(opening, policy)).toBe(start === 'rundown' ? 30 : 46); expect([0, 3].map((day) => attendantsOn(opening, policy, day)), `${manager}, ${start}`).toEqual(start === 'rundown' ? [30, 30] : TODAY[manager]);
    }
  });
});

describe("comfort in the manager's policy", () => {
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`goes in part by part, and changes nothing else: ${manager}, ${start}`, () => {
    const s = settings({ manager, start }), opening = openFair(s), without = policyFor(s, opening), crew = fullCrew(opening, without), at = (comfort: Comfort | undefined, more: Plan = {}) => policyFor({ ...s, plan: { ...more, comfort } }, opening);
    for (const more of [{}, { gatePrice: 11.5 }] as Plan[]) {
      expect(at({ stations: [X, 2, X, X, X, 1] }, more)).toStrictEqual({ ...without, ...more, cooling: without.cooling.map((n, z) => (z === 1 ? 2 : z === 5 ? 1 : n)) });
      expect(at({ daily: true }, more)).toStrictEqual({ ...without, ...more, coolingHotDaysOnly: false });
      expect(at({ units: [X, X, 20, X, X, X] }, more)).toStrictEqual({ ...without, ...more, portables: without.portables.map((n, z) => (z === 2 ? 20 : n)) });
      const { attendants, ...rest } = at({ attendants: { week: -5, weekend: 1 } }, more), { attendants: _, ...theirs } = { ...without, ...more };
      expect(rest).toStrictEqual(theirs);
      attendants.forEach((share, day) => { expect(share * crew).toBeCloseTo(Math.max(0, without.attendants[day]! * crew + ([3, 4, 10, 11].includes(day) ? 1 : -5)), 9); });
    }
    for (const nothing of [undefined, {}, { attendants: { week: 0 } }]) expect(at(nothing)).toStrictEqual(without);
    expect(policyFor({ ...s, plan: pricesFor(s) }, opening)).toStrictEqual(without);
    expect(at({ attendants: { week: -99 } }).attendants[0]).toBe(0);
  });
  it('needs the fair for attendants, and leaves the policy it was given as it was', () => {
    const fair = openFair(settings()), policy = BOTS.balanced.policy(fair, null), before = structuredClone(policy);
    withPlan(policy, { comfort: OWN }, fair); expect(policy).toStrictEqual(before);
    expect(() => withPlan(policy, { comfort: OWN })).toThrow(/fair/);
  });
  it('knows the weekend days', () => {
    expect(DAYS_OF).toEqual({ week: [0, 1, 2, 5, 6, 7, 8, 9], weekend: [3, 4, 10, 11] }); expect(kindOf(3)).toBe('weekend'); expect(kindOf(5)).toBe('week');
  });
  it('drops the days of stations that are not there', () => {
    expect(ownComfort({ ...NONE, daily: true }, NONE)).toBeUndefined(); expect(ownComfort({ ...NONE, stations: [1, 0, 0, 0, 0, 0], daily: true }, NONE)).toEqual({ stations: [1, X, X, X, X, X], daily: true });
  });
  it('steps inside its limits', () => {
    const { stations, units } = PLAN.comfort;
    expect([stepStations(0, -1), stepStations(0, 1), stepStations(stations.most, 1)]).toEqual([0, 1, stations.most]); expect([stepUnits(0, -1, 0), stepUnits(0, 1, 0), stepUnits(units.most, 1, 0)]).toEqual([0, 5, units.most]);
  });
  it('leaves out units and attendants at a fair where the simulation counts no restrooms', () => {
    const s = settings({ start: 'today' }), today = openFair(s, RULES_BEFORE_TODAYS_GROUNDS), old = openFair(settings());
    expect(today.parts.restrooms).toBe(false); expect(old.parts.restrooms).toBe(true); expect(fitted({ comfort: OWN }, openFair(s))).toEqual({ comfort: OWN });
    expect(fitted({ gatePrice: 9, comfort: OWN }, old)).toEqual({ gatePrice: 9, comfort: OWN }); expect(fitted({ gatePrice: 9, comfort: OWN }, today)).toEqual({ gatePrice: 9, comfort: { stations: OWN.stations, daily: true } });
    expect(fitted({ comfort: { units: OWN.units! } }, today)).toBeUndefined(); expect(fitted(undefined, today)).toBeUndefined(); expect(fitted({ gatePrice: 9 } as Plan, today)).toEqual({ gatePrice: 9 });
  });
});

describe('comfort in the address', () => {
  it('is short, and is read back as it was, alone and with the rest', () => {
    expect(writePlan({ comfort: OWN })).toBe('ix20xxx-j1-ux.x.20.x.x.x-ql5.1');
    expect(writePlan({ comfort: { attendants: { weekend: 1 } } })).toBe('q0.1');
    const rest: Plan = { gatePrice: 11.5, commission: 0.225, staff: { gate: 'lean' }, security: { day: 14, rules: { closeHour: true } }, calendar: { dealDays: [1, 8], show: { kind: 'fireworks', days: [3] }, crew: 0.5 } };
    for (const comfort of [OWN, { stations: [0, 1, 2, 0, 1, 2] }, { daily: false }, { units: [0, 5, 60, X, X, X] }, { attendants: { week: -30 } }, { attendants: { week: 30, weekend: -1 } }] as Comfort[]) {
      expect(readPlan(writePlan({ comfort })), writePlan({ comfort })).toEqual({ comfort }); expect(readPlan(writePlan({ ...rest, comfort }))).toEqual({ ...rest, comfort });
    }
  });
  it("is not written for the manager's own, and every older address reads and writes as it did", () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) { const managers = pricesFor(settings({ manager, start })); expect(ownParts(managers, managers)).toBeUndefined(); expect(writePlan(ownParts({ ...managers, gatePrice: 11 }, { ...managers, gatePrice: 10 }))).toBe('g11'); }
    for (const old of ['g11.5-p12-w38-b000200000020-c12.5-slnf', 'd14-n3.x.20.x.x.0-kh-rxx1xxx0-h20-t21', 'a6f7s-e29-m2.5-ff4b-x50', 'o64b']) { expect(readPlan(old)?.comfort).toBeUndefined(); expect(readPlan(`${old}-i0`)).toEqual(readPlan(old)); }
    expect(writePlan(readPlan('a6f7s-e29-m2.5-ff4b-x50'))).toBe('a6f7s-e29-m2.5-ff4b-x50');
  });
  it('is left out where it makes no sense, or is there already, and is held to its limits', () => {
    for (const bad of ['i', 'ixxxxxx', 'i12345', 'i1234567', 'i12x4y6', 'j', 'j2', 'jx', 'u', 'u1.2.3', 'ux.x.x.x.x.x', 'u1.2.3.4.5.6.7', 'u-5.x.x.x.x.x', 'q', 'q0.0', 'q1', 'qx.1', 'ql.1', 'q1.2.3']) expect(readPlan(bad)?.comfort, bad).toBeUndefined();
    expect(readPlan('i9xxxxx-i1xxxxx-j1-j0-u7.999.x.x.x.x-u5.5.5.5.5.5-ql99.99-q1.1')).toEqual({ comfort: { stations: [2, X, X, X, X, X], daily: true, units: [5, 60, X, X, X, X], attendants: { week: -60, weekend: 60 } } });
  });
  it('goes between all three pages, and is a changed plan until it is set back', () => {
    const s = settings({ plan: { comfort: OWN } }), managers = pricesFor(settings());
    for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(query(address)).settings).toEqual(s);
    expect(samePlan({ comfort: OWN }, filled({ comfort: OWN }, managers), managers)).toBe(true); expect(ownParts(filled({ comfort: OWN }, managers), managers)).toEqual({ comfort: OWN });
    for (const one of [{ stations: [1, X, X, X, X, X] }, { daily: true }, { units: [5, X, X, X, X, X] }, { attendants: { week: 1 } }] as Comfort[]) expect(samePlan(undefined, { comfort: one }, managers)).toBe(false);
    expect(samePlan(undefined, { comfort: { stations: [X, 1, 1, X, X, X], daily: false } }, managers)).toBe(true);
  });
});

describe('a season with a comfort plan', () => {
  it('plays by it, the books have it, and a day on the grounds is the same day', async () => {
    const s = settings({ seed: 5, plan: { comfort: OWN } }), { season } = await playSeason(readDay(query(seasonAddress(s))).settings), { dailyCost, setup } = T.cooling, wage = T.staff.wage * T.staff.hoursPerDay;
    expect(season.costs.cooling).toBe(2 * setup + 12 * 2 * dailyCost);
    expect(season.costs.restrooms).toBeCloseTo(19 * T.restrooms.unitRent + T.restrooms.accessibleRent + (8 * 25 + 4 * 31) * wage, 6);
    const asked = readDay(query(dayAddress(s, 3))), day = new DayController(asked.settings);
    day.open(3, true); day.goTo(14); expect(day.report!.result).toStrictEqual(beforeMorning(season.days[3]!));
  });
});
