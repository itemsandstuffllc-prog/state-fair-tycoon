import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { dayGroup } from '@sim/core/day.ts';
import { defaultPolicy } from '@sim/core/policy.ts';
import { beginSeason, openDay } from '@sim/core/season.ts';
import { siteEffects } from '@sim/core/site.ts';
import type { Policy, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { dayCosts } from '../../../src/day-report.ts';
import { DayController } from '../../../src/day/controller.ts';
import { standing } from '../../../src/day/orders.ts';
import { DAY } from '../../../src/day/settings.ts';
import faultWords from '../../../src/day/faults.json';
import { MORNING_COST_LABEL, NIGHT_COST_LABEL, NOTHING_FOUND, PLAN_LABELS, QUIET_NIGHT, RULE_LABELS, SECURITY_LABELS, ZONE_LABELS, LAST_NIGHT, LEVEL_LINES, bothRulesText, coverText, curfewText, foundText, shortText, dayPatrolNote, morningBillText, nightRuleText, planLine, securityIdeaText, securityLines, securityNote, securityBill, warningSteps, weightName, weightNote, whoseNight, whosePatrol, yearsLines } from '../../../src/labels.ts';
import { averageOf, forecastSeeds, inSlices, playForecast } from '../../../src/plan/forecast.ts';
import type { Forecast } from '../../../src/plan/forecast.ts';
import { KINDS, STRONGEST, coverMark, nightPlan, nightSeason, securityIdeas } from '../../../src/plan/nights.ts';
import type { NightSeason } from '../../../src/plan/nights.ts';
import { PLAN, RULES, TEEN_HOURS, USUAL_TEENS, WEIGHTINGS, busyWeights, heavyWeights, waysFor, filled, ownParts, ownSecurity, pricesOf, readPlan, ruleCost, samePlan, securityOf, stepDay, stepNight, withPlan, writePlan } from '../../../src/plan/plan.ts';
import type { FullSecurity, NightRule, Plan, Prices, Security } from '../../../src/plan/plan.ts';
import { tabIn, withTab } from '../../../src/plan/tabs.ts';
import { forecastYears } from '../../../src/plan/years.ts';
import type { Years } from '../../../src/plan/years.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';
import { NOTHING_ON } from '../../../src/plan/schedule.ts';
import { daysOfTwelve, goes, moneyChange, scoreChange } from '../figures.ts';
import page from '../../../plan.html?raw';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const STARTS = ['rundown', 'today'] as const;
const MANAGER_IDS = Object.keys(MANAGERS) as ManagerId[];
const OTHERS: Plan = { gatePrice: 11.5, parkingPrice: 7, wristband: 41, parkAndRide: [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0], commission: 0.225 };
const MIXED: Security = { day: 14, night: [3, null, 20, null, null, 0], weight: 'even', rules: { lateActivity: true, closeHour: true } };
/** The two rules about teens together, in both of the ways they go: each for its own part of the evening, and the curfew alone. */
const TEENS: Security[] = [{ rules: { chaperone: true, lateActivity: true }, chaperoneHour: TEEN_HOURS[0]!, curfew: TEEN_HOURS[2]! }, { rules: { chaperone: true }, chaperoneHour: TEEN_HOURS[2]!, curfew: TEEN_HOURS[1]! }];
/** Words that the tab never uses of a night: ages, which only the two rules about age may name, and everything else that would say who people are, or make officers more than the fair's own staff. */
const AGES = ['teen', 'youth', 'young', 'kid', 'child', 'minor', 'juvenile', 'adolescen', 'adult'], OTHERS_FORBIDDEN = ['boy', 'girl', 'men', 'women', 'male', 'student', 'school', 'college', 'race', 'racial', 'ethnic', 'black', 'white', 'immigrant', 'gang', 'thug', 'neighbo', 'inner city', 'urban', 'cloth', 'hood', 'wearing', 'dress', 'look like', 'police', 'sheriff', 'deput', 'trooper', 'marshal', 'military', 'army', 'soldier', 'badge', 'chief', 'captain', 'sergeant', 'patrolman', 'weapon', 'gun', 'knife', 'armed', 'taser', 'baton', 'force', 'arrest', 'detain', 'search', 'frisk', 'eject', 'metal detector', 'cuff', 'blood', 'injur', 'hurt', 'attack', 'assault', 'stab', 'shoot', 'dead', 'kill'];
const NONE = [0, 0, 0, 0, 0, 0], SATURDAY = 2, MIDWAY = 2;
const total = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0), mean = (xs: readonly number[]): number => total(xs) / xs.length;

// Each forecast is worked out once and kept for every test that asks for it.
interface Told { runs: SeasonRun[]; season: Forecast; nights: NightSeason; years(): Promise<Years> }
const kept = new Map<string, Promise<Told>>();
/** The forecast with some security, under the manager's own calendar or with nothing on it. */
function told(start: StartKind, security: Security, manager: ManagerId = 'balanced', bare = false): Promise<Told> {
  const key = `${start} ${manager} ${writePlan({ security })}${bare ? ' bare' : ''}`;
  if (!kept.has(key)) kept.set(key, (async () => {
    const s = settings({ start, manager }), managers = pricesFor(s), prices = { ...filled({ security }, managers), ...(bare ? { calendar: NOTHING_ON } : {}) }, runs = await playForecast(s, prices);
    return { runs, season: averageOf(runs), nights: nightSeason(runs), years: () => forecastYears(runs, ownParts(prices, managers)) };
  })());
  return kept.get(key)!;
}

/** What each rule does to the policy, by the simulation's own fields. */
const FIELDS: Record<NightRule, { on: Partial<Policy>; off: Partial<Policy> }> = {
  lights: { on: { lights: true }, off: { lights: false } }, cameras: { on: { cameras: true }, off: { cameras: false } }, lateActivity: { on: { lateActivity: true }, off: { lateActivity: false } },
  beerCutoff: { on: { beerCutoff: 11 }, off: { beerCutoff: defaultPolicy().beerCutoff } }, bagChecks: { on: { bagChecks: true }, off: { bagChecks: false } }, chaperone: { on: { chaperone: true }, off: { chaperone: false } },
  closeHour: { on: { closeHour: 13 }, off: { closeHour: defaultPolicy().closeHour } },
};

describe('security in the manager\'s policy', () => {
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`goes in part by part, and changes nothing else: ${manager}, ${start}`, () => {
    const s = settings({ manager, start }), opening = openFair(s), without = policyFor(s, opening), at = (security: Security, more: Plan = {}): Policy => policyFor({ ...s, plan: { ...more, security } }, opening);
    for (const more of [{}, OTHERS] as Plan[]) {
      expect(at({ day: 14 }, more)).toStrictEqual({ ...without, ...more, security: { ...without.security, dayOfficers: 14 } });
      for (let zone = 0; zone < 6; zone++) expect(at({ night: NONE.map((_, z) => (z === zone ? 21 : null)) }, more)).toStrictEqual({ ...without, ...more, security: { ...without.security, night: without.security.night.map((n, z) => (z === zone ? 21 : n)) } });
      expect(at({ weight: 'even' }, more)).toStrictEqual({ ...without, ...more, security: { ...without.security, byDay: [1, 1, 1, 1] } });
      expect(at({ weight: 'busy' }, more)).toStrictEqual({ ...without, ...more, security: { ...without.security, byDay: [...busyWeights()] } });
      for (const rule of RULES) {
        expect(at({ rules: { [rule]: true } }, more), rule).toStrictEqual({ ...without, ...more, ...FIELDS[rule].on });
        expect(at({ rules: { [rule]: false } }, more), rule).toStrictEqual({ ...without, ...more, ...FIELDS[rule].off });
      }
      expect(at(MIXED, more)).toStrictEqual({ ...without, ...more, lateActivity: true, closeHour: 13, security: { dayOfficers: 14, night: [3, without.security.night[1], 20, without.security.night[3], without.security.night[4], 0], byDay: [1, 1, 1, 1] } });
    }
    for (const nothing of [undefined, {}, { weight: 'own' as const }, { rules: {} }, { night: Array(6).fill(null) }]) expect(policyFor({ ...s, plan: { security: nothing } }, opening)).toStrictEqual(without);
    expect(policyFor({ ...s, plan: { security: securityOf(without) } }, opening)).toStrictEqual(without);
  });
  it('leaves the manager\'s policy as it was', () => {
    const policy = BOTS.balanced.policy(openFair(settings()), null), before = structuredClone(policy);
    withPlan(policy, { security: MIXED });
    expect(policy).toStrictEqual(before);
  });
  it('takes the busy weights from the simulation\'s own balanced manager', () => {
    for (const start of STARTS) expect(busyWeights()).toEqual(BOTS.balanced.policy(openFair(settings({ start })), null).security.byDay);
    expect(busyWeights()[SATURDAY]).toBeGreaterThan(busyWeights()[0]!);
    expect(securityOf(policyFor(settings(), openFair(settings()))).weight).toBe('busy');
    const own = (manager: ManagerId) => { const s = settings({ manager }); return securityOf(policyFor(s, openFair(s))).weight; };
    expect([own('cautious'), own('baseline'), own('greedy'), own('no_security')]).toEqual(['own', 'even', 'even', 'busy']);
  });
  it('knows every rule a manager can set for the night, and each is off with every manager', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) { const s = settings({ manager, start }); expect(Object.values(securityOf(policyFor(s, openFair(s))).rules), manager).toEqual(RULES.map(() => false)); }
  });
});

describe('the weighting that is heavier on busy nights than any manager\'s', () => {
  const nights = KINDS.map((k) => k.nights), over = (weights: readonly number[]): number => total(weights.map((w, kind) => w * nights[kind]!)), share = (weights: readonly number[], kind: number): number => (weights[kind]! * nights[kind]!) / over(weights);
  const own = (manager: ManagerId, start: StartKind = 'rundown') => { const s = settings({ manager, start }), opening = openFair(s); return { s, opening, policy: policyFor(s, opening) }; };
  it('is the game\'s own, in plan.json, and reaches the policy alone and with the rest', () => {
    expect(heavyWeights()).toEqual(PLAN.security.heavy.weights);
    expect(PLAN.security.heavy.note).toContain("game's own");
    for (const manager of MANAGER_IDS) for (const start of STARTS) for (const more of [{}, OTHERS] as Plan[]) { const { s, opening, policy } = own(manager, start); expect(policyFor({ ...s, plan: { ...more, security: { weight: 'heavy' } } }, opening)).toStrictEqual({ ...policy, ...more, security: { ...policy.security, byDay: [...heavyWeights()] } }); }
  });
  it('puts more of its officers on Saturday than any manager does, and no fewer on a quiet night than the balanced one', () => {
    for (const manager of MANAGER_IDS) expect(share(heavyWeights(), SATURDAY), manager).toBeGreaterThan(share(own(manager).policy.security.byDay, SATURDAY));
    expect(heavyWeights()[SATURDAY]!).toBeGreaterThan(busyWeights()[SATURDAY]!); expect(heavyWeights()[0]).toBe(busyWeights()[0]);
  });
  it('moves officers and hardly adds any: within 1% of the balanced manager\'s officer-nights and cost over the twelve days', async () => {
    for (const start of STARTS) for (const night of [undefined, [9, 0, 31, 4, 12, 7]]) {
      const of = (weight: 'busy' | 'heavy') => { const { s, opening } = own('balanced', start), { kinds } = nightPlan(policyFor({ ...s, plan: { security: { weight, ...(night ? { night } : {}) } } }, opening)); return { officers: total(kinds.map((k, i) => k.all * nights[i]!)), cost: total(kinds.map((k, i) => k.cost * nights[i]!)) }; };
      for (const part of ['officers', 'cost'] as const) expect(Math.abs(of('heavy')[part] / of('busy')[part] - 1), part).toBeLessThan(0.01);
    }
    for (const start of STARTS) expect((await told(start, { weight: 'heavy' })).nights.bill.night / (await told(start, {})).nights.bill.night).toBeCloseTo(over(heavyWeights()) / over(busyWeights()), 6);
  });
  it('changes the plan under each of the five managers, and one button is always the one in use', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) {
      const { s, opening, policy } = own(manager, start), managers = pricesOf(policy), ways = waysFor(managers.security.weight), pressed = filled({ security: { weight: 'heavy' } }, managers);
      expect(ways).toContain('heavy'); expect(ways).toContain('even'); expect(ways).toContain(managers.security.weight); expect(managers.security.weight).not.toBe('heavy');
      expect(ownParts(pressed, managers), manager).toEqual({ security: { weight: 'heavy' } });
      expect(policyFor({ ...s, plan: { security: { weight: 'heavy' } } }, opening).security.byDay).not.toEqual(policy.security.byDay);
      expect(new Set(ways.map((w) => weightName(w, managers.security.weight))).size).toBe(ways.length);
    }
    expect(waysFor('busy')).toEqual(['busy', 'even', 'heavy']); expect(waysFor('own')).toEqual(['own', 'even', 'heavy']); expect(waysFor('even')).toEqual(['even', 'heavy']);
  });
  it('has a letter of its own, and an older address keeps the balanced manager\'s weighting it asked for', () => {
    expect(writePlan({ security: { weight: 'heavy' } })).toBe('kh'); expect(readPlan('kh')).toEqual({ security: { weight: 'heavy' } });
    expect(readPlan('g11-d14-kh-r1xxxxxx')).toEqual({ gatePrice: 11, security: { day: 14, weight: 'heavy', rules: { lights: true } } });
    const { s, opening } = own('cautious');
    expect(policyFor({ ...s, plan: readPlan('kb')! }, opening).security.byDay).toEqual([...busyWeights()]);
    for (const address of [planAddress, seasonAddress]) { const heavy = settings({ plan: { security: { weight: 'heavy' } } }); expect(readDay(`?${address(heavy).split('?')[1]!}`).settings).toEqual(heavy); }
  });
  it('says what each way does in one short line', () => {
    expect([weightName('busy', 'busy'), weightName('own', 'own'), weightName('busy', 'own'), weightName('even', 'even'), weightName('heavy', 'busy')]).toEqual(["The manager's own", "The manager's own", "The balanced manager's", 'Even on every night', 'Weight to busy nights']);
    expect(weightNote('heavy')).toBe('The largest share on Saturday.');
    expect(planLine({ security: { weight: 'heavy' } }, 'balanced')).toContain('security (weighted to busy nights)');
    expect(planLine({ security: { weight: 'busy' } }, 'cautious')).toContain("security (weighted like the balanced manager's)");
  });
  // Measured on the forecast seeds, not a rule. It is a small gain: Saturday takes officers from Sunday, and Sunday pays a little for it.
  for (const start of STARTS) it(`lowers the highest tension and Saturday's in the Midway, with no quiet night more restless and no zone closed more often: ${start}`, async () => {
    // Measured with nothing on the calendar, and then under the manager's own, whose Saturdays are busier.
    const theirs = await told(start, {}, 'balanced', true), heavy = await told(start, { weight: 'heavy' }, 'balanced', true), reach = (t: Told, kind: number, level: number): number => total(t.runs.map((r) => r.season.days.filter((d) => dayGroup(d.dow) === kind && d.peakTension.some((x) => x >= level)).length));
    expect(heavy.nights.top).toBeLessThan(theirs.nights.top - 0.9);
    expect(heavy.nights.kinds[SATURDAY]![MIDWAY]!).toBeLessThan(theirs.nights.kinds[SATURDAY]![MIDWAY]!);
    expect(reach(heavy, 0, T.tension.amber)).toBe(reach(theirs, 0, T.tension.amber));
    expect(heavy.nights.tense).toBeLessThanOrEqual(theirs.nights.tense + 1e-9); expect(heavy.nights.restless).toBeLessThanOrEqual(theirs.nights.restless);
    expect(heavy.nights.zoneClosed).toBe(theirs.nights.zoneClosed); expect(heavy.nights.groundsClosed).toBe(theirs.nights.groundsClosed);
    if (start === 'today') { expect(reach(heavy, SATURDAY, T.tension.red)).toBeLessThan(reach(theirs, SATURDAY, T.tension.red)); expect(reach(heavy, 3, T.tension.red)).toBeLessThanOrEqual(reach(theirs, 3, T.tension.red) + 1); }
    // At today's fair under his calendar two more nights in the twelve seasons are tense, and as many Saturdays. Over 60 seeds the top of a Saturday there is still 2.7 points lower.
    const his = await told(start, {}), his_ = await told(start, { weight: 'heavy' });
    expect(his_.nights.top).toBeLessThan(his.nights.top); expect(his_.nights.tense).toBeLessThanOrEqual(his.nights.tense + (start === 'today' ? 0.25 : 1e-9)); expect(reach(his_, 0, T.tension.amber)).toBe(reach(his, 0, T.tension.amber)); expect(reach(his_, SATURDAY, T.tension.red)).toBeLessThan(reach(his, SATURDAY, T.tension.red) + (start === 'today' ? 1 : 0));
    expect(his_.nights.zoneClosed).toBe(his.nights.zoneClosed); expect(his_.nights.groundsClosed).toBe(his.nights.groundsClosed); if (start === 'rundown') expect(his_.season.money).toBeLessThan(his.season.money); expect(Math.abs(his.season.money - his_.season.money)).toBeLessThan(10_000);
    // It costs a little more, and the season leaves that much less.
    expect(heavy.season.money).toBeLessThan(theirs.season.money); expect(theirs.season.money - heavy.season.money).toBeLessThan(10_000);
  });
});

describe('the steps of the officers', () => {
  it('stop at both ends, and at the manager\'s own number on the way', () => {
    const { by, least, most } = PLAN.security.day;
    expect(stepDay(26, 1, 26)).toBe(26 + by); expect(stepDay(least, -1, 26)).toBe(least); expect(stepDay(most, 1, 26)).toBe(most);
    expect(stepDay(26, 1, 27)).toBe(27); expect(stepDay(28, -1, 27)).toBe(27);
    expect([stepNight(0, -1), stepNight(5, -1), stepNight(5, 1), stepNight(PLAN.security.night.most, 1)]).toEqual([0, 4, 6, PLAN.security.night.most]);
  });
  it('never put more officers in a zone on the weighted Saturday than the grounds page lets a player post', () => { expect(PLAN.security.night.most * busyWeights()[SATURDAY]!).toBeLessThanOrEqual(DAY.steps.officers); });
});

describe('security in the address', () => {
  it('is read back as it was, alone and with the rest', () => {
    for (const security of [{ day: 0 }, { day: 14 }, { night: [0, 1, 2, 3, 4, 5] }, { night: [null, null, 20, null, null, null] }, { weight: 'even' }, { weight: 'busy' }, ...RULES.flatMap((r) => [{ rules: { [r]: true } }, { rules: { [r]: false } }]), MIXED] as Security[]) {
      expect(readPlan(writePlan({ security })), writePlan({ security })).toEqual({ security });
      expect(readPlan(writePlan({ ...OTHERS, staff: { gate: 'lean' }, security }))).toEqual({ ...OTHERS, staff: { gate: 'lean' }, security });
    }
    expect(writePlan({ ...OTHERS, staff: { gate: 'lean' }, security: MIXED })).toBe('g11.5-p7-w41-b000200000010-c22.5-slnn-d14-n3.x.20.x.x.0-ke-rxx1xxx1');
  });
  it('is not in an older one, which reads as before', () => { expect(readPlan('g11.5-p7-w41-b000200000010-c22.5-slnf')).toEqual({ ...OTHERS, staff: { gate: 'lean', maintenance: 'full' } }); });
  it('is left out when it makes no sense', () => {
    for (const bad of ['d', 'd-4', 'dx', 'd1e2', 'n', 'n1.2.3', 'n1.2.3.4.5.6.7', 'n1.2.3.4.5.y', 'n......', 'nx.x.x.x.x.x', 'k', 'kz', 'kee', 'r', 'r111', 'r11111112', 'r2222222', 'rxxxxxxx', 'R1111111']) expect(readPlan(bad), bad).toBeUndefined();
    expect(readPlan('g11-n1.2-kz-r1')).toEqual({ gatePrice: 11 });
    expect(readPlan('d10-d20-ke-kb')).toEqual({ security: { day: 10, weight: 'even' } });
  });
  it('is held to its ranges', () => {
    expect(readPlan('d9999-n0.99.x.x.x.x')).toEqual({ security: { day: PLAN.security.day.most, night: [0, PLAN.security.night.most, null, null, null, null] } });
  });
  it('goes between all three pages', () => {
    const s = settings({ plan: { security: MIXED } });
    for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(`?${address.split('?')[1]!}`).settings).toEqual(s);
  });
  it('is a changed plan for the orders, until it is set back', () => {
    for (const manager of MANAGER_IDS) {
      const managers = pricesFor(settings({ manager }));
      expect(ownParts(managers, managers)).toBeUndefined();
      expect(ownParts(filled({ security: MIXED }, managers), managers)!.security).toMatchObject({ day: 14, rules: MIXED.rules });
      for (const one of [{ day: 14 }, { night: [null, 33, null, null, null, null] }, { rules: { lights: true } }] as Security[]) { expect(samePlan(undefined, { security: one }, managers)).toBe(false); expect(samePlan({ security: one }, { security: one }, managers)).toBe(true); }
      expect(samePlan(undefined, { security: { ...managers.security } }, managers)).toBe(true);
      expect(samePlan(undefined, { security: { day: managers.security.day, rules: { chaperone: false } } }, managers)).toBe(true);
    }
    const managers = pricesFor(settings());
    expect(ownSecurity({ ...managers.security, night: managers.security.night.map((n, z) => (z === MIDWAY ? n + 1 : n)) }, managers.security)).toEqual({ night: [null, null, managers.security.night[MIDWAY]! + 1, null, null, null] });
  });
  it('keeps the Security tab open with it', () => {
    const tabs = ['prices', 'vendors', 'staff', 'security'], query = '?seed=4&start=today&plan=ke&fix=109b1';
    expect(withTab(query, 'security', tabs)).toBe(`${query}&tab=security`);
    expect(tabIn(withTab(query, 'security', tabs), tabs)).toBe('security');
    expect(tabIn('?tab=someday', tabs)).toBe('prices');
  });
});

describe('the night table', () => {
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`has the officers the simulation fields and the money it charges: ${manager}, ${start}`, async () => {
    for (const security of [{}, MIXED, { weight: 'busy', night: [9, 9, 9, 9, 9, 9] }] as Security[]) {
      const s = settings({ manager, start, plan: { security } }), opening = openFair(s), policy = policyFor(s, opening), { kinds, dayCost } = nightPlan(policy), { inputs } = openDay(opening, policy, beginSeason(opening, policy)), { season } = await playSeason(s);
      expect(kinds).toHaveLength(KINDS.length);
      expect(inputs.officers).toEqual(kinds[dayGroup(inputs.ctx.dow)]!.officers);
      for (const { officers, all } of kinds) expect(all).toBeCloseTo(total(officers), 9);
      expect(dayCost).toBeCloseTo(policy.security.dayOfficers * T.calendar.nightStart * T.security.hourlyRate, 6);
      // A crowd panic sends the officers home early too, so its nights are left out.
      for (const day of season.days.filter((d) => d.incidents.every((i) => i.kind !== 'panic'))) expect(day.securityCost, String(day.day)).toBeCloseTo(dayCost + kinds[dayGroup(day.dow)]!.cost, 4);
    }
  });
  it('has the officers the grounds page opens with', () => {
    const s = settings({ plan: { security: MIXED } }), { officers } = standing(new DayController(s).state);
    expect(officers).toEqual(nightPlan(policyFor(s, openFair(s))).kinds[0]!.officers);
  });
  it('counts every night of the season once', () => { expect(total(KINDS.map((k) => k.nights))).toBe(T.calendar.seasonDays); });
});

describe('the forecast\'s nights', () => {
  it('come from seasons that are the same but for the record of who stood where', async () => {
    for (const start of STARTS) for (const run of (await told(start, {})).runs) {
      const plain = await playSeason({ ...run.settings }), bare = structuredClone(run.season);
      for (const day of bare.days) { expect(day.coverage).toBeDefined(); delete day.coverage; }
      expect(bare).toStrictEqual(plain.season);
      expect([run.cashAfter, run.reputationAfter]).toEqual([plain.cashAfter, plain.reputationAfter]);
    }
    expect(GAME_RULES).not.toContain('readouts');
  });
  for (const start of STARTS) it(`are counted from the simulation's own tension and its two levels: ${start}`, async () => {
    const { runs, nights } = await told(start, { night: NONE }), tops = runs.map((r) => Math.max(...r.season.days.flatMap((d) => d.peakTension)));
    const over = (level: number): number => mean(runs.map((r) => r.season.days.filter((d) => d.peakTension.some((t) => t >= level)).length));
    expect(nights.top).toBeCloseTo(mean(tops), 9); expect(nights.worst).toBe(Math.max(...tops)); expect(nights.where).toBe(MIDWAY);
    expect(nights.restless).toBeCloseTo(over(T.tension.amber), 9); expect(nights.tense).toBeCloseTo(over(T.tension.red), 9);
    expect(nights.zoneClosed).toBe(runs.filter((r) => r.season.incidents.some((i) => i.kind === 'brawl')).length);
    expect(nights.groundsClosed).toBe(runs.filter((r) => r.season.incidents.some((i) => i.kind === 'panic')).length);
    expect(nights.seasons).toBe(PLAN.forecast.played);
  });
  for (const start of STARTS) it(`mark each kind of night by the tension that at least half of those nights reach: ${start}`, async () => {
    const { runs, nights } = await told(start, {});
    KINDS.forEach((_, kind) => nights.kinds[kind]!.forEach((tension, zone) => {
      const peaks = runs.flatMap((r) => r.season.days.filter((d) => dayGroup(d.dow) === kind).map((d) => d.peakTension[zone]!));
      expect(peaks.filter((t) => t >= tension).length * 2).toBeGreaterThanOrEqual(peaks.length);
      expect(peaks.filter((t) => t > tension).length * 2).toBeLessThanOrEqual(peaks.length);
    }));
  });
  for (const start of STARTS) it(`take the fuller Saturday of each season as the packed one, with the officers the simulation counts as full cover: ${start}`, async () => {
    const { runs, nights } = await told(start, { night: NONE }), packed = runs.map((r) => r.season.days.filter((d) => dayGroup(d.dow) === SATURDAY).reduce((a, b) => (b.visitors > a.visitors ? b : a)));
    nights.packed.forEach((p, zone) => {
      expect(p.tense).toBe(packed.filter((d) => d.peakTension[zone]! >= T.tension.red).length);
      expect(p.restless).toBe(packed.filter((d) => d.peakTension[zone]! >= T.tension.amber).length);
      expect(p.need).toBeCloseTo(mean(packed.map((d) => Math.max(...d.coverage!.full[zone]!))), 9);
    });
    expect(nights.busiest).toBe(MIDWAY);
  });
  it('turn their marks at the simulation\'s levels', () => {
    expect([0, T.tension.amber - 0.01, T.tension.amber, T.tension.red - 0.01, T.tension.red, 100].map(coverMark)).toEqual(['calm', 'calm', 'restless', 'restless', 'tense', 'tense']);
  });
  it('never come from the player\'s own seed, and are the same for the same plan every time', async () => {
    const own = PLAN.forecast.seeds[0]!, s = settings({ seed: own }), prices = filled({ security: MIXED }, pricesFor(s)), runs = await playForecast(s, prices);
    expect(runs.map((r) => r.opening.seed)).toEqual(forecastSeeds(own));
    const one = nightSeason(await playForecast(settings({ seed: 1 }), prices));
    expect(nightSeason(await playForecast(settings({ seed: 10 }), prices, inSlices(0)))).toStrictEqual(one);
  });
  it('take in the rest of the plan: a cheap gate and free parking fill the Midway, and it needs more officers', async () => {
    const s = settings(), prices = pricesFor(s), cheap = nightSeason(await playForecast(s, { ...prices, gatePrice: 5, parkingPrice: 0 }));
    expect(cheap.packed[MIDWAY]!.need).toBeGreaterThan((await told('rundown', {})).nights.packed[MIDWAY]!.need);
  });
  it('say nothing goes wrong in a zone with full cover all night, however tense', async () => {
    for (const run of (await told('today', {})).runs) for (const i of run.season.incidents) { const { officers, full } = run.season.days[i.day]!.coverage!, h = i.hour - T.calendar.nightStart; expect(officers[i.zone]![h]!).toBeLessThan(full[i.zone]![h]!); }
  });
});

describe('what security costs', () => {
  for (const start of STARTS) it(`is what the forecast seasons' books say, line by line: ${start}`, async () => {
    const all: Security = { rules: Object.fromEntries(RULES.map((r) => [r, true])) };
    for (const security of [{}, MIXED, all]) {
      const { runs, nights: { bill } } = await told(start, security), policies = runs.map((r) => policyFor(r.settings, r.opening));
      expect(bill.day + bill.night + bill.fixed).toBeCloseTo(mean(runs.map((r) => r.season.costs.security)), 3);
      expect(total(Object.values(bill.rules))).toBeCloseTo(mean(runs.map((r) => r.season.costs.policies)), 6);
      expect(bill.all).toBeCloseTo(mean(runs.map((r) => r.season.costs.security + r.season.costs.policies)), 3);
      expect(bill.fixed).toBeCloseTo(mean(runs.map((r, i) => T.security.fixed * siteEffects(r.opening, policies[i]!).cost)), 6);
      expect(bill.day).toBeCloseTo(nightPlan(policies[0]!).dayCost * T.calendar.seasonDays, 6);
    }
  });
  it('has the same fixed part with no officers at all', async () => { expect((await told('rundown', { day: 0, night: NONE })).nights.bill.fixed).toBeCloseTo((await told('rundown', {})).nights.bill.fixed, 6); });
  it('counts each rule at the price the simulation books, alone', async () => {
    for (const rule of RULES) expect(ruleCost(rule), rule).toBeCloseTo(mean((await told('rundown', { rules: { [rule]: true } })).runs.map((r) => r.season.costs.policies)), 6);
  });
});

// What the forecast seeds were measured to give. These are findings, not rules: a change to the balance may change them, and then the page changes with them.
describe('what security does on the forecast seeds', () => {
  const halved = (start: StartKind): Security => ({ night: pricesFor(settings({ start })).security.night.map((n) => Math.round(n / 2)) });
  for (const start of STARTS) it(`fewer night officers make for higher tension and more tense nights: ${start}`, async () => {
    const [as, half, none] = await Promise.all([told(start, {}), told(start, halved(start)), told(start, { night: NONE })]);
    expect(as.nights.top).toBeLessThan(half.nights.top); expect(half.nights.top).toBeLessThan(none.nights.top);
    expect(as.nights.tense).toBeLessThan(half.nights.tense); expect(half.nights.tense).toBeLessThan(none.nights.tense);
    expect(none.nights.zoneClosed).toBeGreaterThan(as.nights.zoneClosed);
    expect(none.season.money).toBeLessThan(as.season.money);
    expect(none.season.satisfaction).toBeLessThan(as.season.satisfaction);
  });
  it('half the night officers leave more money at the run-down fair this season only with nothing on, and less with the manager\'s calendar and at today\'s fair', async () => {
    const more = async (start: StartKind, bare: boolean): Promise<number> => (await told(start, halved(start), 'balanced', bare)).season.money - (await told(start, {}, 'balanced', bare)).season.money;
    expect(await more('rundown', true)).toBeGreaterThan(0); expect(await more('rundown', false)).toBeLessThan(0);
    expect(await more('today', true)).toBeLessThan(0); expect(await more('today', false)).toBeLessThan(0);
  });
  for (const start of STARTS) it(`half the day patrol leaves more money, tenser nights and lower satisfaction: ${start}`, async () => {
    const as = await told(start, {}), half = await told(start, { day: pricesFor(settings({ start })).security.day / 2 });
    expect(half.season.money).toBeGreaterThan(as.season.money); expect(half.nights.top).toBeGreaterThan(as.nights.top); expect(half.season.satisfaction).toBeLessThan(as.season.satisfaction);
  });
  for (const start of STARTS) it(`an even plan has tenser Saturdays than the weighted one, for more money: ${start}`, async () => {
     for (const bare of [true, false]) {
        const busy = await told(start, {}, 'balanced', bare), even = await told(start, { weight: 'even' }, 'balanced', bare), saturdays = (t: Told): number => total(t.runs.map((r) => r.season.days.filter((d) => dayGroup(d.dow) === SATURDAY && d.peakTension.some((x) => x >= T.tension.red)).length));
        expect(even.nights.top).toBeGreaterThan(busy.nights.top); expect(even.nights.bill.night).toBeGreaterThan(busy.nights.bill.night); expect(saturdays(even)).toBeGreaterThan(saturdays(busy));
        // Under his calendar a packed Saturday at today's fair is at the very top of the scale either way.
        const [a, b] = [even, busy].map((t) => t.nights.kinds[SATURDAY]![MIDWAY]!); if (b === 100) expect([a, bare, start]).toEqual([100, false, 'today']); else expect(a!).toBeGreaterThan(b!);
        expect(even.nights.kinds[0]![MIDWAY]!).toBeLessThan(busy.nights.kinds[0]![MIDWAY]!);
      }
    });
    for (const start of STARTS) it(`each rule lowers the tension, but for the bag checks, which leave it alone: ${start}`, async () => {
     for (const bare of [true, false]) {
      const as = await told(start, {}, 'balanced', bare), by = Object.fromEntries(await Promise.all(RULES.map(async (r) => [r, await told(start, { rules: { [r]: true } }, 'balanced', bare)] as const))) as Record<NightRule, Told>;
      for (const rule of RULES) if (rule === 'bagChecks') expect(by[rule].nights.top).toBeCloseTo(as.nights.top, 9); else expect(by[rule].nights.top, rule).toBeLessThan(as.nights.top);
      expect(RULES.reduce((a, b) => (by[b].nights.top < by[a].nights.top ? b : a))).toBe(STRONGEST);
      // Every rule leaves less money this season, even those with no charge. Closing early also takes the closing shows off the bill, so with those booked it is held without what they cost.
      const shows = (t: Told): number => mean(t.runs.map((r) => r.season.costs.show));
      expect(shows(by.closeHour)).toBe(0); expect(shows(as) > 0).toBe(!bare);
      // At today's fair the cameras about pay for themselves with the trouble they save: $5,000 more over 60 seeds, before restrooms and shade counted there and since.
      for (const rule of RULES) expect(by[rule].season.money - (rule === 'closeHour' ? shows(as) : 0), rule).toBeLessThan(as.season.money + (rule === 'cameras' && start === 'today' ? 10_000 : 0));
      // The three that guests complain about take points, and the other four do not.
      for (const rule of ['bagChecks', 'chaperone', 'closeHour'] as const) expect(by[rule].season.satisfaction, rule).toBeLessThan(as.season.satisfaction - 0.2);
      for (const rule of ['lights', 'cameras', 'lateActivity', 'beerCutoff'] as const) expect(by[rule].season.satisfaction, rule).toBeGreaterThanOrEqual(as.season.satisfaction - 0.01);
      expect(by.chaperone.season.visitors).toBeLessThan(as.season.visitors);
    }
  });
  it('the chaperone rule does nothing for the tension with no officers to ask', async () => {
    const none = await told('rundown', { night: NONE }), rule = await told('rundown', { night: NONE, rules: { chaperone: true } });
    expect(rule.nights.top).toBeCloseTo(none.nights.top, 9); expect(rule.season.money).toBeLessThan(none.season.money);
  });
});

describe('the changes the Security tab tells about', () => {
  const full = (more: Partial<FullSecurity> = {}): FullSecurity => ({ ...pricesFor(settings()).security, ...more });
  it('are half the day patrol, two officers fewer in the busiest zone and the strongest rule the other way', () => {
    const now = full(), ideas = securityIdeas(now, MIDWAY);
    expect(ideas.map((i) => i.id)).toEqual(['day', 'zone', 'rule']);
    expect(ideas[0]!.security).toEqual({ ...now, day: 13 });
    expect(ideas[1]!.security).toEqual({ ...now, night: now.night.map((n, z) => (z === MIDWAY ? n - 2 : n)) });
    expect(ideas[2]!.security).toEqual({ ...now, rules: { ...now.rules, chaperone: true } });
    expect(securityIdeas(full({ rules: { ...now.rules, chaperone: true } }), MIDWAY)[2]!.security.rules.chaperone).toBe(false);
  });
  it('leave out what would change nothing', () => { expect(securityIdeas(full({ day: 0, night: NONE }), MIDWAY).map((i) => i.id)).toEqual(['rule']); expect(securityIdeas(full({ night: [0, 0, 1, 0, 0, 0] }), MIDWAY)[1]!.security.night[MIDWAY]).toBe(0); });
});

describe('the words of the Security tab', () => {
  /** Everything the tab can say for some plan, as one text. */
  async function said(security: Security, seed = 1, start: StartKind = 'rundown'): Promise<string> {
    const s = settings({ seed, start }), opening = openFair(s), managers = pricesFor(s).security, now = filled({ security }, pricesFor(s)).security, theirs = await told(start, {}), mine = await told(start, security), years = [await mine.years(), await theirs.years()] as const;
    const deep = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(deep) : []);
    return [...deep(SECURITY_LABELS), ...RULES.flatMap((r) => deep(nightRuleText(r, now))), ...deep(curfewText(now)), bothRulesText(now), whosePatrol(now.day, managers.day, 'balanced'), whoseNight(now, managers, 'balanced'), dayPatrolNote(mine.nights), ...WEIGHTINGS.flatMap((w) => [weightNote(w), weightName(w, 'busy'), weightName(w, 'own')]), ...warningSteps(),
      ...mine.nights.packed.map((p, z) => coverText(p, nightPlan(policyFor({ ...s, plan: { security } }, opening)).kinds[SATURDAY]!.officers[z]!)),
      ...[...securityLines(mine, theirs, true), ...securityBill(mine.nights.bill, theirs.nights.bill, now, true)].flatMap(deep), securityNote(mine.season, 'balanced', true), ...yearsLines(...years, true, PLAN_LABELS.theirSecurity, SECURITY_LABELS.these),
      ...(await Promise.all(securityIdeas(now, mine.nights.busiest).map(async (i) => deep(securityIdeaText(i, await told(start, ownSecurity(i.security, managers) ?? {}), mine))))).flat()].join('\n');
  }
  it('keep to the rule on how night trouble is told', async () => {
    const all = `${await said({})}\n${await said(MIXED)}\n${await said({ night: NONE, rules: { chaperone: true, bagChecks: true } }, 12, 'today')}\n${(await Promise.all(TEENS.map((security) => said(security)))).join('\n')}\n${[MIXED, ...TEENS].map((security) => planLine({ security }, 'balanced')).join('\n')}`;
    // The name of a zone has leave. So do the name and the line of the three rules that are about age, and nothing else: not in what a night does, nor in any other rule.
    const names = [USUAL_TEENS, ...TEENS.map((t) => ({ ...USUAL_TEENS, ...t }))].flatMap((t) => [...(['lateActivity', 'chaperone'] as const).map((rule) => nightRuleText(rule, t)), curfewText(t)].flatMap(({ name, text }) => [text, name])).sort((a, b) => b.length - a.length), left = [...ZONE_LABELS, ...names].reduce((t, name) => t.replaceAll(name, ''), all);
    const rest = left.toLowerCase().replaceAll('teen evening event', '').replaceAll('chaperone rule', '').replaceAll('teen curfew', ''), text = ZONE_LABELS.reduce((t, name) => t.replaceAll(name, ''), all).toLowerCase();
    expect(all).toContain('Teen evening event'); expect(all).toContain('teens need an adult with them'); expect(all).toContain('teens go home'); expect(all).toContain('Both rules hold'); expect(all).toContain('Only the curfew counts');
    // How the two go together names them once more, in one sentence of its own and nowhere else.
    expect(rest.match(/teens need an adult from \d+ pm and go home at \d+ pm/g)).not.toBeNull();
    // Inside those three, an age is all that is named.
    for (const word of OTHERS_FORBIDDEN) expect(text, word).not.toMatch(new RegExp(`\\b${word}`));
    for (const word of [...AGES, ...OTHERS_FORBIDDEN]) expect(rest.replace(/teens need an adult from \d+ pm and go home at \d+ pm/g, ''), word).not.toMatch(new RegExp(`\\b${word}`));
    expect(text).toContain('unsupervised groups');
    expect(text).not.toMatch(/unsupervised (?!groups)/);
    expect(all).not.toContain('\u2014');
  }, 60_000);
  it('keep to the same rule on the season page and on the grounds, in every sentence about a night', () => {
    const deep = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(deep) : []), said: string[] = [NIGHT_COST_LABEL, MORNING_COST_LABEL, QUIET_NIGHT, NOTHING_FOUND, morningBillText(12_345), LAST_NIGHT, ...Object.values(LEVEL_LINES), RULE_LABELS.nights, ...deep(faultWords.overnight), faultWords.labels.found, faultWords.labels.thisMorning, faultWords.labels.never];
    ZONE_LABELS.forEach((_, zone) => { for (const kind of ['stand', 'damage', 'mess'] as const) for (const what of ['ride', 'building'] as const) for (const shut of [false, true]) said.push(foundText({ zone, kind, what, shut, cost: 12_345 })); });
    for (const shares of [[1], [0.9], [0.7, 0.7], [1, 0.5], [0.8, 0.5, 0.4, 0.4]]) for (const found of [[], [1], [3, 2, 1]]) for (const quiet of found.length > 0 ? [false] : [false, true]) said.push(shortText(shares.map((share, zone) => ({ zone, share })), quiet, found)!);
    // And as the two pages have them, over a season with no night officers.
    const s = settings({ plan: { security: { night: NONE } } }), c = new DayController(s);
    let told = 0;
    for (let d = 1; d < T.calendar.seasonDays; d++) { c.open(d); told += c.found.length; said.push(...c.morning); c.goTo(1); if (d >= T.shakedown.monday) said.push(...deep(c.list)); }
    expect(told).toBeGreaterThan(8);
    const text = ZONE_LABELS.reduce((t, name) => t.replaceAll(name, ''), said.join('\n')).toLowerCase();
    for (const word of [...AGES, ...OTHERS_FORBIDDEN]) expect(text, word).not.toMatch(new RegExp(`\\b${word}`));
    // It is told by what happened, never by anybody who did it.
    expect(text).not.toMatch(/\b(thie(f|ves)|vandals?|robbers?|burglars?|culprits?|suspects?|somebody|someone|who|they|them|people)\b/); expect(text).not.toMatch(/[\u2013\u2014]/);
  });
  it('are the same rule in the page itself', () => { expect(page.slice(page.indexOf('id="security"')).toLowerCase()).not.toMatch(/teen|youth|police|arrest|weapon/); });
  it('name no fault, and are the same for two fairs with the same plan', async () => {
    expect(await said(MIXED, 1)).toBe(await said(MIXED, 10));
    expect((await said(MIXED)).toLowerCase()).not.toMatch(/fault|to fix|generator|card reader|no-show|water|late stand|opening week/);
  });
  it('give each rule its price and what it does, in the simulation\'s own numbers', () => {
    expect(nightRuleText('lights').price).toBe('$25,000');
    expect(nightRuleText('lateActivity').price).toBe('$5,000 a night, $60,000 in all');
    expect(nightRuleText('beerCutoff')).toMatchObject({ name: 'Beer sales stop at 8 PM', price: 'No charge' });
    expect(nightRuleText('closeHour')).toMatchObject({ name: 'Close at 10 PM', price: 'No charge' });
    expect(nightRuleText('bagChecks').text).toContain('15% slower'); expect(nightRuleText('bagChecks').text).toContain('about 3 complaints');
    expect(nightRuleText('chaperone').text).toContain('35 officers on duty for every 100,000 guests'); expect(nightRuleText('chaperone').text).toContain('60%'); expect(nightRuleText('chaperone').text).toContain('about 9 complaints');
    expect(nightRuleText('closeHour').text).toContain('about 5 complaints');
    expect(nightRuleText('lateActivity')).toMatchObject({ name: 'Teen evening event', text: 'The fair runs a staffed evening event for teens. It draws about 22% of the unsupervised groups out of the crowd, and turns nobody away.' });
    expect(nightRuleText('chaperone')).toMatchObject({ name: 'Chaperone rule after 6 PM', text: expect.stringMatching(/^After 6 PM, teens need an adult with them\. That takes up to 60% of the unsupervised groups out of the crowd\./) });
    expect(nightRuleText('cameras').text).toContain('2.5');
    // What the two do for the hours after closing is the most they can: a chance that is high already falls by a little less.
    expect(nightRuleText('lights').text).toMatch(/up to 40% off the chance of theft and damage after closing\.$/); expect(nightRuleText('cameras').text).toMatch(/up to 65% off the chance of theft and damage after closing\.$/);
  });
  it('mark a packed Saturday with a word, how often it gets tense, and the officers of full cover when there are fewer', () => {
    expect(coverText({ tension: 12, restless: 0, tense: 0, need: 18.2 }, 14)).toBe('');
    expect(coverText({ tension: 20, restless: 2, tense: 1, need: 24.4 }, 24)).toBe('Tense in 1 of 12 seasons.');
    expect(coverText({ tension: 74, restless: 12, tense: 8, need: 40.3 }, 26)).toBe('Tense in 8 of 12 seasons. Full cover is about 40.');
    expect(coverText({ tension: 44, restless: 7, tense: 0, need: 40.3 }, 41)).toBe('Restless in 7 of 12 seasons.');
  });
  it('tell the warnings in the simulation\'s order and at its levels', () => {
    const steps = warningSteps();
    expect(steps).toHaveLength(3);
    // The simulation can let something go wrong in the very hour that a zone turns tense, so the page must not promise a pause.
    expect(steps[2]).toContain('in the same hour');
    expect(steps[0]).toContain('Restless'); expect(steps[0]).toContain('40'); expect(steps[1]).toContain('Tense'); expect(steps[1]).toContain('70');
  });
  it('hold what to expect against the manager\'s security, with the money and the score from the same lines as the other tabs', async () => {
    const theirs = await told('rundown', {}), mine = await told('rundown', { night: NONE }), lines = securityLines(mine, theirs, true);
    expect(lines.map((l) => l.label)).toEqual(['Highest tension', 'Nights a zone gets restless', 'Nights a zone gets tense', 'Nights with something found', 'A zone had to close', 'The grounds had to close', PLAN_LABELS.satisfaction, PLAN_LABELS.money]);
    const a = mine.nights, b = theirs.nights, closed = (n: number): string => (n === 0 ? 'in none' : `in ${n} of 12 seasons`);
    expect(a.top).toBeGreaterThan(b.top + 10); expect(a.zoneClosed).toBeGreaterThan(b.zoneClosed); expect(daysOfTwelve(a.tense)).not.toBe(daysOfTwelve(b.tense));
    expect(lines[0]).toEqual({ label: 'Highest tension', text: `about ${Math.round(a.top)} of 100`, note: `In the Midway. In the worst of the 12 seasons: ${Math.round(a.worst)}. With the manager's security: about ${Math.round(b.top)}.` });
    expect(lines[2]).toEqual({ label: 'Nights a zone gets tense', text: daysOfTwelve(a.tense), note: `Tension of 70 or more. With the manager's security: ${daysOfTwelve(b.tense)}.` });
    expect(lines[4]).toEqual({ label: 'A zone had to close', text: closed(a.zoneClosed), note: `With the manager's security: ${closed(b.zoneClosed)}.` });
    expect(securityLines(theirs, theirs, false).map((l) => l.note).join(' ')).not.toContain('manager');
    // Nothing closed with either, so there is nothing to compare.
    expect(securityLines(theirs, theirs, true).slice(4, 6).map((l) => l.note)).toEqual(['', '']);
  });
  it('say what a change would do in plain sentences, and what had to close only where that changes', async () => {
    const at = async (start: StartKind, i: number) => { const now = pricesFor(settings({ start })).security, mine = await told(start, {}), idea = securityIdeas(now, mine.nights.busiest)[i]!; return securityIdeaText(idea, await told(start, ownSecurity(idea.security, now)!), mine); };
    // The figures are those of the same seasons with and without the change, taken from them here.
    const lines = (now: Told, then: Told): string[] => [
      `The season leaves ${moneyChange(then.season.money - now.season.money)}. Satisfaction: ${scoreChange(then.season.satisfaction, now.season.satisfaction)}.`,
      `Highest tension: from about ${Math.round(now.nights.top)} to about ${Math.round(then.nights.top)} of 100. Nights a zone gets tense: ${goes(daysOfTwelve(now.nights.tense), daysOfTwelve(then.nights.tense))}.`,
    ], half = pricesFor(settings()).security.day / 2, rule = await told('today', { rules: { chaperone: true } }), his = await told('today', {});
    expect(await at('rundown', 0)).toEqual({ title: `Day patrol of ${half}, half of now.`, lines: lines(await told('rundown', {}), await told('rundown', { day: half })) });
    expect(his.nights.zoneClosed).toBeGreaterThan(0); expect([rule.nights.zoneClosed, his.nights.groundsClosed, rule.nights.groundsClosed]).toEqual([0, 0, 0]);
    expect(await at('today', 2)).toEqual({ title: 'Chaperone rule after 6 PM, on.', lines: [...lines(his, rule), `A zone had to close: from ${his.nights.zoneClosed} of 12 seasons to none.`] });
  });
  it('add the bill up from the books, and say what is fixed', async () => {
    const theirs = await told('rundown', {}), security: Security = { day: 14, rules: { cameras: true, beerCutoff: true } }, mine = await told('rundown', security), now = filled({ security }, pricesFor(settings())).security, lines = securityBill(mine.nights.bill, theirs.nights.bill, now, true);
    expect(lines.map((l) => l.label)).toEqual(['Day patrol', 'Night officers', 'Command post, medics and radios', 'Cameras', 'Beer sales stop at 8 PM', 'All security']);
    expect(lines[0]).toEqual({ label: 'Day patrol', text: '$99,792', note: "$85,536 less than with the manager's security." });
    expect(lines[2]!.note).toBe('Fixed. The fair pays it even with no officers at all.');
    expect(lines[4]!.text).toBe('No charge');
  });
  it('are on the season page when the player has set any of it', () => {
    expect(planLine({ security: { day: 14 } }, 'balanced')).toBe('Your choices: security (14 on day patrol). The balanced manager decides the rest.');
    expect(planLine({ gatePrice: 11, security: MIXED }, 'greedy')).toBe('Your choices: gate $11.00, security (14 on day patrol, night officers in 3 zones, even on every night, teen evening event, close at 10 PM). The greedy manager decides the rest.');
    expect(planLine({ security: { rules: { chaperone: false } } }, 'balanced')).toBe('Your choices: security (no chaperone rule). The balanced manager decides the rest.');
    expect(planLine({ security: {} }, 'balanced')).toBeNull();
  });
  it('call the event the same in the day report', async () => {
    const { runs } = await told('rundown', { rules: { lateActivity: true } }), line = dayCosts(runs[0]!.season.days[3]!).find((l) => l.label === nightRuleText('lateActivity').name);
    expect(line).toEqual({ label: 'Teen evening event', amount: T.policies.activityCostPerNight });
  });
  it('leave no tab for later', () => {
    const main = Object.values(import.meta.glob<string>('/src/plan/main.ts', { query: '?raw', import: 'default', eager: true }))[0]!;
    for (const tab of Object.keys(PLAN_LABELS.tabs)) expect(main, tab).toContain(`panel: get('${tab}')`);
  });
});
