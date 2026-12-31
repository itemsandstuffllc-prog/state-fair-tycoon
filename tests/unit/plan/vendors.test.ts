import { describe, expect, it, vi } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { GAME_RULES, RULES_BEFORE_OVERCHARGE } from '@sim/core/balance.ts';
import { runFair } from '@sim/core/run.ts';
import type { Bot } from '@sim/core/run.ts';
import { seasonMood } from '@sim/core/mood.ts';
import type { StartKind } from '@sim/core/types.ts';
import { TIERS, applicantGrades, foodMarkets, rateFor } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { INCIDENT_LABELS, gradeLines, menuText, planLine, rateIdeaText, rateLines, rateNotes, rateText, shabbyLine, standsLine, trapHolds, trapText, whoseRate, yearsLines, yearsNote } from '../../../src/labels.ts';
import type { RateOutlook } from '../../../src/labels.ts';
import { averageOf, forecastSeeds, inSlices, playForecast } from '../../../src/plan/forecast.ts';
import { PLAN, filled, heldRate, ownParts, pointsOf, pricesOf, ratesWith, readPlan, samePlan, stepRate, withPlan, writePlan } from '../../../src/plan/plan.ts';
import type { Plan, Prices } from '../../../src/plan/plan.ts';
import { leavingAt, looksShabby, menuPrices, rateRules, standSeason, standsOf } from '../../../src/plan/stands.ts';
import { tabIn, withTab } from '../../../src/plan/tabs.ts';
import { rateIdeas, trapPair } from '../../../src/plan/vendors.ts';
import { follow, forecastYears } from '../../../src/plan/years.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';
import { cleared, ownCalendar } from '../../../src/plan/schedule.ts';
import { count, dollars, percent } from '../figures.ts';

// Some of these tests play the forecast's seasons, which takes more than the usual five seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const STARTS = ['rundown', 'today'] as const;
const OTHERS: Plan = { gatePrice: 11.5, parkingPrice: 7, wristband: 41, parkAndRide: [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0] };
const TABS = ['prices', 'vendors'];

// Each forecast is worked out once and kept for every test that asks for it.
const kept = new Map<string, Promise<RateOutlook>>();
/** A plan with nothing on the manager's calendar. */
const bareOf = (start: StartKind, own: Plan): Plan => { const { calendar } = pricesFor(settings({ start })); return { ...own, calendar: ownCalendar(cleared(calendar), calendar)! }; };
/** In how many of the forecast's fairs the lender ends the run, played by the simulation itself. */
const endedBySim = (start: StartKind, own: Plan): number => forecastSeeds(settings().seed).slice(0, PLAN.years.runs).filter((seed) => { const bot = BOTS.balanced; return runFair(seed, { ...bot, policy: (state, last) => withPlan(bot.policy(state, last), own) }, PLAN.years.seasons, openFair(settings({ seed, start }))).final.fired; }).length;
function outlook(start: StartKind, own: Plan): Promise<RateOutlook> {
  const key = `${start} ${writePlan(own)}`;
  if (!kept.has(key)) kept.set(key, (async () => {
    const s = settings({ start }), opening = openFair(s), policy = policyFor(s, opening), managers = pricesOf(policy), prices = filled(own, managers), runs = await playForecast(s, prices);
    return { rate: prices.commission, menu: menuPrices(opening, policy, prices.commission), season: averageOf(runs), stands: standSeason(runs), years: await forecastYears(runs, ownParts(prices, managers)) };
  })());
  return kept.get(key)!;
}
const outlooks = (start: StartKind, rates: readonly number[], bare = false): Promise<RateOutlook[]> => Promise.all(rates.map((commission) => outlook(start, bare ? bareOf(start, { commission }) : { commission })));
const rises = (xs: readonly number[]): boolean => xs.every((x, i) => i === 0 || x > xs[i - 1]!);
const falls = (xs: readonly number[]): boolean => rises([...xs].reverse());

describe('the share of food sales in the manager\'s policy', () => {
  for (const manager of Object.keys(MANAGERS) as ManagerId[]) it(`goes in alone and with the other parts, and changes nothing else: ${manager}`, () => {
    const s = settings({ manager }), opening = openFair(s), without = policyFor(s, opening);
    expect(policyFor({ ...s, plan: { commission: 0.225 } }, opening)).toStrictEqual({ ...without, commission: 0.225 });
    expect(policyFor({ ...s, plan: { ...OTHERS, commission: 0.225 } }, opening)).toStrictEqual({ ...without, ...OTHERS, commission: 0.225 });
    expect(policyFor({ ...s, plan: { commission: undefined } }, opening)).toStrictEqual(without);
  });
  it('is what the stands pay in the season that is played', async () => {
    const { season, opening } = await playSeason(settings({ plan: { commission: 0.225 } })), rate = opening.vendors.map((v) => rateFor(v, { ...policyFor(settings(), opening), commission: 0.225 }));
    season.settlements.forEach((book, i) => expect(book.commission).toBeCloseTo(book.gross * rate[i]!, 6));
  });
});

describe('the range of the share', () => {
  it('runs from the simulation\'s floor to 30% in steps of two and a half points', () => {
    expect(ratesWith(0.15)).toEqual([0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25, 0.275, 0.3]);
    expect(ratesWith(0.15)[0]).toBe(T.balance.commissionFloor);
    for (const start of STARTS) { const s = settings({ start }), opening = openFair(s); expect(rateRules(opening, policyFor(s, opening), 0.15).floor).toBe(PLAN.rate.least / 100); }
  });
  it('is walked by minus and plus from end to end, and stops there', () => {
    const up = [PLAN.rate.least / 100];
    while (stepRate(up.at(-1)!, 1, 0.15) !== up.at(-1)) up.push(stepRate(up.at(-1)!, 1, 0.15));
    expect(up).toEqual(ratesWith(0.15));
    const down = [0.3];
    while (stepRate(down.at(-1)!, -1, 0.15) !== down.at(-1)) down.push(stepRate(down.at(-1)!, -1, 0.15));
    expect(down).toEqual([...up].reverse());
  });
  it('has the manager\'s own rate in it, and stops at that too', () => {
    const own = pricesFor(settings({ start: 'today' })).commission;
    expect(own).toBe(0.17);
    expect(ratesWith(own)).toEqual([0.1, 0.125, 0.15, 0.17, 0.175, 0.2, 0.225, 0.25, 0.275, 0.3]);
    expect([stepRate(0.15, 1, own), stepRate(0.17, 1, own), stepRate(0.175, -1, own), stepRate(0.17, -1, own)]).toEqual([0.17, 0.175, 0.17, 0.15]);
  });
});

describe('the share in the address', () => {
  it('is read back as it was, alone and with the rest', () => {
    for (const commission of ratesWith(0.15)) expect(readPlan(writePlan({ commission }))).toEqual({ commission });
    expect(writePlan({ ...OTHERS, commission: 0.125 })).toBe('g11.5-p7-w41-b000200000010-c12.5');
    expect(readPlan('g11.5-p7-w41-b000200000010-c12.5')).toEqual({ ...OTHERS, commission: 0.125 });
  });
  it('is not in an older one, which reads as before', () => { expect(readPlan('g11.5-p7-w41-b000200000010')).toEqual(OTHERS); });
  it('is held to the range and the steps, and nonsense is left out', () => {
    expect(['c0', 'c9', 'c99', 'c16', 'c17.4'].map((text) => readPlan(text)!.commission)).toEqual([0.1, 0.1, 0.3, 0.15, 0.175]);
    for (const bad of ['c', 'c-5', 'cten', 'c1e1', 'c12.555', 'C15', 'c 15']) expect(readPlan(bad), bad).toBeUndefined();
    expect(readPlan('c12.5-c20')).toEqual({ commission: 0.125 });
    expect(heldRate(0.17)).toBe(0.175);
    expect(pointsOf(0.175)).toBe(17.5);
  });
  it('goes between all three pages', () => {
    const s = settings({ plan: { commission: 0.2 } });
    for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(`?${address.split('?')[1]!}`).settings).toEqual(s);
  });
  it('is a changed plan for the orders, until it is set back', () => {
    const managers = pricesFor(settings());
    expect(samePlan(undefined, { commission: 0.2 }, managers)).toBe(false);
    expect(samePlan(undefined, { commission: managers.commission }, managers)).toBe(true);
    expect(ownParts({ ...managers, commission: 0.2 }, managers)).toEqual({ commission: 0.2 });
  });
  it('is named on the season page', () => {
    expect(planLine({ commission: 0.175 }, 'balanced')).toBe('Your choices: 17.5% of food sales. The balanced manager decides the rest.');
    expect(planLine({ gatePrice: 11, commission: 0.2 }, 'greedy')).toBe('Your choices: gate $11.00, 20% of food sales. The greedy manager decides the rest.');
  });
});

describe('the open tab in the address', () => {
  it('is kept with everything else, and the first tab is not named', () => {
    const query = '?seed=4&start=today&plan=g11-c20&fix=109b1';
    expect(withTab(query, 'vendors', TABS)).toBe(`${query}&tab=vendors`);
    expect(tabIn(withTab(query, 'vendors', TABS), TABS)).toBe('vendors');
    expect(withTab(withTab(query, 'vendors', TABS), 'prices', TABS)).toBe(query);
    expect(readDay(withTab(query, 'vendors', TABS))).toEqual(readDay(query));
  });
  it('is the first when it names none, or one that cannot be opened yet', () => { for (const query of ['', '?tab=', '?tab=staff', '?tab=nothing']) expect(tabIn(query, TABS)).toBe('prices'); });
});

describe('the notes under the rates', () => {
  for (const start of STARTS) it(`are what the simulation gives: ${start}`, () => {
    const s = settings({ start }), opening = openFair(s), policy = policyFor(s, opening), rules = rateRules(opening, policy, 0.2);
    // Signature stands: whatever the fair's name, by the simulation's own chances for each grade.
    for (const rate of ratesWith(0.15)) for (const name of [0.8, 0.9, 0.95, 1.1]) expect(applicantGrades(name, rate, 1)[3]! > 0, `${rate} ${name}`).toBe(rate <= rules.signatureTop && name > rules.signatureName);
    expect(rules.halls).toEqual({ count: opening.vendors.filter((v) => v.lot === 'hall').length, rate: 0.225 });
    expect(rules.leaving.map((l) => l.grade)).toEqual(standsOf(opening).map((l) => l.grade));
    for (const l of rules.leaving) { expect(l.low).toBe(leavingAt(opening, policy, 0.1)[l.grade]); expect(l.high).toBe(leavingAt(opening, policy, 0.3)[l.grade]); }
  });
  it('say that pop-ups take any rate and that the others do not', () => {
    const said = (start: StartKind, seed: number): string[] => { const s = settings({ start, seed }), opening = openFair(s); return rateNotes(rateRules(opening, policyFor(s, opening), 0.15), opening.reputation); };
    expect(said('rundown', 1)).toEqual([
      '10% is the least any stand pays. The 7 stands in the halls pay 17.5%.',
      'Above 17.5% no new signature stand comes to any fair. At that rate or less they come only to a fair with a name above 90%, and yours is 80%.',
      'Pop-ups take any rate here: after a normal year about 2 in 100 leave, at 10% and at 30% alike.',
      'After a normal year at 30%, about 30 in 100 plain trailers would leave. At 10% it is about 2 in 100.',
      'A higher rate also pushes up menu prices.',
    ]);
    expect(said('today', 12).join(' ')).not.toMatch(/pop-ups/i);
    expect(said('today', 12)[2]).toMatch(/^After a normal year at 30%, about 45 in 100 plain trailers, about 25 in 100 polished trailers and about 68 in 100 signature stands would leave\./);
  });
  it('give the menu prices the simulation opens with', () => {
    for (const start of STARTS) { const s = settings({ start }), opening = openFair(s), policy = policyFor(s, opening), all = ratesWith(0.15).map((rate) => menuPrices(opening, policy, rate)); expect(rises(all)).toBe(true); expect(all[4]).toBe(foodMarkets(opening, { ...policy, commission: 0.2 }).priceIndex); }
    expect([1, 1.002, 1.074, 0.969].map(menuText)).toEqual(['Normal', 'Normal', 'about 7% above normal', 'about 3% below normal']);
  });
});

describe('the stands', () => {
  for (const start of STARTS) for (const seed of [1, 12]) it(`are the simulation's own, by grade and by food: ${start}, seed ${seed}`, () => {
    const opening = openFair(settings({ start, seed })), told: string[] = [], real = opening.vendors.map((v) => `${TIERS.indexOf(v.tier)} ${T.items.list[v.item]![0]} ${v.lot}`);
    for (const { grade, count, foods } of standsOf(opening)) {
      expect(count).toBe(opening.vendors.filter((v) => v.tier === TIERS[grade]).length);
      expect(foods.reduce((sum, f) => sum + f.count, 0)).toBe(count);
      for (const f of foods) for (const [lot, n] of Object.entries(f.where)) told.push(...Array<string>(n).fill(`${grade} ${f.food} ${lot}`));
    }
    expect(told.sort()).toEqual(real.sort());
  });
  it('are counted in words, with what the simulation knows of each grade', () => {
    const run = openFair(settings()), today = openFair(settings({ start: 'today' }));
    expect(standsLine(standsOf(run))).toBe('67 stands: 45 pop-ups and 22 plain trailers.');
    expect(standsLine(standsOf(today))).toBe('134 stands: 50 plain trailers, 70 polished trailers and 14 signature stands.');
    expect(standsOf(run).flatMap(gradeLines)).toEqual(['A stand that earns well for two seasons in a row can move up a grade. None has a good season behind it yet.', 'A stand that earns well for two seasons in a row can move up a grade. It needs a power hookup then. None has a good season behind it yet.']);
    // Nobody moves up at today's fair, where the simulation leaves the grades as they are.
    expect(standsOf(today).flatMap(gradeLines)).toEqual(['All of them need a power hookup, and all have one.', 'All of them need a power hookup, and all have one.']);
    const short = standsOf({ ...today, vendors: today.vendors.map((v) => ({ ...v, hasHookup: v.tier === 'iconic' })) });
    expect(short.map((l) => l.noHookup)).toEqual([null, 70, 0]);
    expect(gradeLines(short[1]!)[0]).toBe('70 of the 70 need a power hookup and have none. For that alone about 50 in 100 of those leave over the winter.');
  });
  it('look shabby when the simulation says so', () => {
    for (const start of STARTS) { const s = settings({ start }), opening = openFair(s); expect(looksShabby(opening, policyFor(s, opening))).toBe(start === 'rundown'); }
    expect(shabbyLine()).toContain('25%');
  });
  it('have no mood before the first day, and at the end the one the simulation gives', async () => {
    const s = settings({ start: 'today' }), runs = await playForecast(s, { ...pricesFor(s), commission: 0.25 }), wanted = TIERS.map(() => 0);
    for (const { settings: played, opening, season } of runs) seasonMood(opening, policyFor(played, opening), season.days).days.at(-1)!.unhappy.forEach((share, g) => { wanted[g]! += (share * season.grades[g]!) / runs.length; });
    const told = standSeason(runs);
    told.unhappy.forEach((n, g) => expect(n).toBeCloseTo(wanted[g]!, 9));
    expect(told.commission).toBeCloseTo(runs.reduce((sum, r) => sum + r.season.revenue.foodCommission, 0) / runs.length, 4);
  });
});

describe('the forecast over the years', () => {
  it('goes on from the forecast seasons, and never plays the player\'s own seed', async () => {
    const own = PLAN.forecast.seeds[0]!, s = settings({ seed: own }), runs = await playForecast(s, pricesFor(s));
    expect(runs.map((r) => r.opening.seed)).toEqual(forecastSeeds(own));
    expect(runs.map((r) => r.opening.seed)).not.toContain(own);
    expect((await forecastYears(runs, undefined)).runs).toBe(PLAN.years.runs);
    expect(PLAN.years.runs).toBeLessThanOrEqual(PLAN.forecast.played);
  });
  for (const start of STARTS) for (const plan of [undefined, { commission: 0.225 }, { ...OTHERS, commission: 0.125 }] as (Plan | undefined)[]) it(`takes the simulation's own steps, with the plan held in every season: ${start} ${writePlan(plan)}`, async () => {
    const seed = PLAN.forecast.seeds[2]!, s = settings({ seed, start, ...(plan ? { plan } : {}) }), bot = BOTS.balanced, held: Bot = { ...bot, policy: (state, last) => withPlan(bot.policy(state, last), plan) };
    const course = await follow(await playSeason(s), plan), run = runFair(seed, held, PLAN.years.seasons, openFair(s));
    expect(course.seasons).toStrictEqual(run.years.map((y) => y.season));
    expect(course.names).toEqual(run.years.filter((y) => y.winter).map((y) => y.reputation));
    expect(course.ended).toBe(run.final.fired);
    expect(course.back).toBe(run.years[0]!.winter!.returned / (run.years[0]!.winter!.returned + run.years[0]!.winter!.left));
    // Held: the stands pay the player's share in the last season as in the first.
    if (plan) for (const { settlements } of course.seasons) expect(Math.max(...settlements.filter((b) => b.gross > 0).map((b) => b.commission / b.gross))).toBeLessThanOrEqual(plan.commission! + T.vendors.hallOffset + 1e-9);
  });
  it('opens by the game\'s own rules', async () => {
    const [run] = await playForecast(settings(), pricesFor(settings()));
    for (const rule of GAME_RULES) expect(run!.opening.balance[rule], rule).toBe(true);
  });
  it('gives the same figures for the same plan every time, and for two players with the same plan', async () => {
    const told = async (seed: number, pause?: () => Promise<void>) => { const s = settings({ seed }), own = { commission: 0.2 }; return forecastYears(await playForecast(s, { ...pricesFor(settings()), ...own }, pause), own, pause); };
    const one = await told(1);
    expect(await told(1, inSlices(0))).toStrictEqual(one);
    expect(await told(10)).toStrictEqual(one);
  });
  it('stops when it is told to', async () => {
    const stop = new AbortController(), run = await playSeason(settings({ seed: PLAN.forecast.seeds[0]! }));
    let seasons = 0;
    await expect(follow(run, undefined, async () => { if (++seasons === 2) stop.abort(); }, stop.signal)).rejects.toThrow();
    expect(seasons).toBe(2);
  });
});

// What the forecast seeds were measured to give. These are findings, not rules: a change to the balance may change them, and then the page changes with them.
describe('what the rate does on the forecast seeds', () => {
  const RATES = [0.1, 0.15, 0.175, 0.25, 0.3];
  for (const start of STARTS) it(`brings more this season the higher it is, with higher menu prices and less happy guests: ${start}`, async () => {
    const all = await outlooks(start, RATES);
    expect(rises(all.map((o) => o.stands.commission))).toBe(true);
    expect(rises(all.map((o) => o.season.money))).toBe(true);
    expect(rises(all.map((o) => o.menu))).toBe(true);
    expect(falls(all.map((o) => o.season.satisfaction))).toBe(true);
    expect(rises(all.map((o) => o.stands.unhappy.reduce((sum, n) => sum + n, 0)))).toBe(true);
  });
  for (const start of STARTS) it(`brings fewer stands back after the winter the higher it is: ${start}`, async () => { expect(falls((await outlooks(start, RATES)).map((o) => o.years.back!))).toBe(true); });
  it('leaves the run-down fair with more pop-ups, fewer signature stands, a worse name and less money after six seasons', async () => {
    // With the manager's own calendar, and with nothing on it.
    for (const bare of [false, true]) {
      const all = await outlooks('rundown', RATES, bare), last = all.map((o) => o.years.last!), ended = all.map((o) => o.years.ended);
      expect(rises(last.map((l) => l.popups))).toBe(true);
      expect(falls(last.map((l) => l.signature))).toBe(true);
      expect(falls(last.map((l) => l.name))).toBe(true);
      expect(falls(all.map((o) => o.years.money))).toBe(true);
      expect(ended.at(-1)!).toBeGreaterThan(Math.max(...ended.slice(0, -1)));
      for (const [i, commission] of RATES.entries()) expect(ended[i], `${commission}`).toBe(endedBySim('rundown', bare ? bareOf('rundown', { commission }) : { commission }));
    }
  });
  it('leaves today\'s fair with fewer signature stands and a worse name too, but the money is best near the manager\'s 17%', async () => {
    const rates = [0.1, 0.15, 0.17, 0.175, 0.25, 0.3];
    for (const bare of [false, true]) {
      const all = await outlooks('today', rates, bare), last = all.slice(0, -1).map((o) => o.years.last!), money = all.map((o) => o.years.money), ended = all.map((o) => o.years.ended);
      expect(falls(last.map((l) => l.signature))).toBe(true);
      expect(falls(last.map((l) => l.name))).toBe(true);
      expect(last.map((l) => l.popups)).toEqual([0, 0, 0, 0, 0]);
      // 17% and the step beside it are close, and which of the two is best hangs on the seasons. Everything further off is worse, the further the more.
      const best = Math.max(money[2]!, money[3]!);
      expect(rises([...money.slice(0, 2), best])).toBe(true); expect(falls([best, ...money.slice(4)])).toBe(true); expect(rises(money.slice(0, 3))).toBe(true); expect(falls(money.slice(3))).toBe(true);
      expect(rises([Math.max(...ended.slice(0, 4)), ...ended.slice(4)])).toBe(true);
      for (const [i, commission] of rates.entries()) expect(ended[i], `${commission}`).toBe(endedBySim('today', bare ? bareOf('today', { commission }) : { commission }));
    }
  });
  it('bears out the slow trap on both fairs', async () => {
    for (const [start, managers] of [['rundown', 0.15], ['today', 0.17]] as const) for (const rate of [0.1, 0.15, managers, 0.25, 0.3]) { const { low, high } = trapPair(rate, managers), [a, b] = await outlooks(start, [low, high]); expect(trapHolds(a!, b!), `${start} ${rate}`).toBe(true); }
  });
});

describe('what a gate up by a quarter does over six seasons', () => {
  it('brings the run-down fair more money this season, far less more than without the overcharging rule, and costs it guests and its name over the years, and money too with nothing on the calendar', async () => {
    // The older rules know no calendar of the manager's, so they are held against a season with nothing on it.
    const now = await outlook('rundown', bareOf('rundown', {})), dearer = await outlook('rundown', bareOf('rundown', { gatePrice: 12.5 })), s = settings();
    const without = averageOf(await Promise.all(forecastSeeds(s.seed).map((seed) => playSeason({ ...s, seed, plan: { gatePrice: 12.5 } }, {}, RULES_BEFORE_OVERCHARGE)))), gain = dearer.season.money - now.season.money;
    expect(gain).toBeGreaterThan(0);
    expect(gain).toBeLessThan((without.money - now.season.money) / 2);
    expect(dearer.season.visitors).toBeLessThan(without.visitors);
    expect(dearer.years.last!.name).toBeLessThan(now.years.last!.name);
    expect(dearer.years.last!.visitors).toBeLessThan(now.years.last!.visitors);
    expect(dearer.years.money).toBeLessThan(now.years.money);
    expect([now.years.ended, dearer.years.ended]).toEqual([endedBySim('rundown', bareOf('rundown', {})), endedBySim('rundown', bareOf('rundown', { gatePrice: 12.5 }))]);
    // With the manager's own calendar it is the same this season and with the guests and the name after six.
    const his = await outlook('rundown', {}), over = await outlook('rundown', { gatePrice: 12.5 });
    expect(over.season.money).toBeGreaterThan(his.season.money); expect(over.season.visitors).toBeLessThan(his.season.visitors);
    expect(over.years.last!.name).toBeLessThan(his.years.last!.name); expect(over.years.last!.visitors).toBeLessThan(his.years.last!.visitors);
    expect([his.years.ended, over.years.ended]).toEqual([endedBySim('rundown', {}), endedBySim('rundown', { gatePrice: 12.5 })]);
  });
  it('ends most runs at today\'s fair, and leaves the others with fewer guests, a worse name and far less money', async () => {
    for (const bare of [false, true]) {
      const plan = (own: Plan): Plan => (bare ? bareOf('today', own) : own), now = await outlook('today', plan({})), dearer = await outlook('today', plan({ gatePrice: 17 }));
      expect(dearer.season.money).toBeGreaterThan(now.season.money); expect(dearer.years.money).toBeLessThan(now.years.money - 1_000_000);
      expect(dearer.years.ended).toBe(endedBySim('today', plan({ gatePrice: 17 }))); expect(dearer.years.ended).toBeGreaterThan(PLAN.years.runs / 2); expect(dearer.years.ended).toBeGreaterThan(now.years.ended);
      if (dearer.years.ended === PLAN.years.runs) expect(dearer.years.last).toBeNull(); else { expect(dearer.years.last!.name).toBeLessThan(now.years.last!.name); expect(dearer.years.last!.visitors).toBeLessThan(now.years.last!.visitors); }
    }
  });
});

describe('the words of the Vendors tab', () => {
  it('name the rate and whose it is', () => {
    expect([0.1, 0.125, 0.17].map(rateText)).toEqual(['10%', '12.5%', '17%']);
    expect(whoseRate(0.15, 0.15, 'balanced')).toBe("The balanced manager's rate.");
    expect(whoseRate(0.2, 0.15, 'balanced')).toBe("Your rate. The manager's is 15%.");
  });
  it('tell of a step down, a step up and 25%, without the one that is chosen', () => {
    expect(rateIdeas(0.15, 0.15)).toEqual([0.125, 0.175, 0.25]);
    expect(rateIdeas(0.25, 0.15)).toEqual([0.225, 0.275]);
    expect(rateIdeas(0.1, 0.15)).toEqual([0.125, 0.25]);
    expect(rateIdeas(0.3, 0.3)).toEqual([0.25, 0.275]);
    for (const managers of [0.15, 0.17, 0.3]) for (const rate of ratesWith(managers)) { const { low, high } = trapPair(rate, managers); expect(low).toBeLessThan(high); for (const r of [low, high]) expect([managers, rate, ...rateIdeas(rate, managers)]).toContain(r); }
  });
  it('hold every line against the manager\'s rate, and only when it is another', async () => {
    const theirs = await outlook('rundown', {}), mine = await outlook('rundown', { commission: 0.25 }), lists = standsOf(openFair(settings())), lines = rateLines(mine, theirs, lists).flatMap((g) => g.lines);
    expect(lines.map((l) => l.label)).toEqual(['Money from food sales', 'Menu prices', 'Guest satisfaction', 'Stands unhappy at the end', 'Stands that come back', 'Pop-ups left', 'Signature stands', "The fair's name", 'Money over the six seasons', 'Ended by the lender']);
    for (const { note } of lines) expect(note).toContain("the manager's 15%");
    for (const { note } of rateLines(theirs, theirs, lists).flatMap((g) => g.lines)) expect(note).not.toContain('manager');
  });
  it('leave the pop-ups out at a fair that has none, and say so when no run got to the end', async () => {
    const theirs = await outlook('today', {}), worst = await outlook('today', { commission: 0.3 }), high = { ...worst, years: { ...worst.years, ended: 12, last: null } }, lines = rateLines(high, theirs, standsOf(openFair(settings({ start: 'today' })))).at(-1)!.lines;
    expect(lines.map((l) => l.label)).toEqual(['Money over the six seasons', 'Ended by the lender']);
    expect(lines[1]).toEqual({ label: 'Ended by the lender', text: '12 of 12 runs', note: `The lender ended every run before the six seasons were over. At the manager's 17%: ${theirs.years.ended}.` });
    expect(rateIdeaText(high, theirs).lines[1]).toContain('The lender ended every run');
    expect(yearsLines(high.years, theirs.years, true)[0]).toContain(`After six seasons at these prices: about ${dollars(high.years.money, 100_000)} in all`);
  });
  it('tell the slow trap in the forecast\'s figures, and not when they do not bear it out', async () => {
    const low = await outlook('rundown', { commission: 0.15 }), high = await outlook('rundown', { commission: 0.25 });
    const a = low.years.last!, b = high.years.last!, signature = Math.round(b.signature), more = high.stands.commission - low.stands.commission, less = low.years.money - high.years.money;
    expect(more).toBeGreaterThan(0); expect(less).toBeGreaterThan(0); expect(b.popups).toBeGreaterThan(a.popups + 1.5); expect(signature).toBe(0);
    expect(trapText(low, high)).toBe(`At 25% the fair keeps about ${dollars(more, 10_000)} more from food sales this season than at 15%, because the stands have already signed. They judge the year in winter, and the bill comes then and after. By season six the fair has ${Math.round(b.popups)} pop-ups against ${Math.round(a.popups)}, no signature stands against ${Math.round(a.signature)} and a name of ${percent(b.name)} against ${percent(a.name)}. All six seasons together leave about ${dollars(less, 100_000)} less.`);
    expect(trapText(low, { ...high, years: { ...high.years, money: low.years.money } })).toBeNull();
    expect(trapText(low, { ...high, years: { ...high.years, last: low.years.last } })).toBeNull();
    expect(trapText(high, low)).toBeNull();
  });
  it('close the prices forecast with the years, against the manager\'s prices', async () => {
    const theirs = await outlook('rundown', {}), mine = await outlook('rundown', { gatePrice: 12.5 });
    const said = ({ years: { last, money } }: RateOutlook): string => `the fair's name about ${percent(last!.name)}, about ${count(last!.visitors, 10_000)} visitors in season six, and about ${dollars(money, 100_000)} in all before loan payments.`;
    expect(said(mine)).not.toBe(said(theirs));
    expect(yearsLines(theirs.years, theirs.years, false)).toEqual([`After six seasons with the manager's prices: ${said(theirs)}`, ...(theirs.years.ended === 0 ? [] : [`The lender ended ${theirs.years.ended} of the 12 runs before that.`])]);
    expect(yearsLines(mine.years, theirs.years, true)).toEqual([`After six seasons at these prices: ${said(mine)}`, `With the manager's prices: ${said(theirs)}`, ...(mine.years.ended + theirs.years.ended === 0 ? [] : [`The lender ended ${mine.years.ended} of the 12 runs before that, and ${theirs.years.ended} with the manager's prices.`])]);
  });
  it('name no fault of opening week, and say nothing that differs between two fairs of the same plan', async () => {
    const theirs = await outlook('rundown', {}), mine = await outlook('rundown', { commission: 0.25 }), said = (seed: number): string => {
      const s = settings({ seed }), opening = openFair(s), lists = standsOf(opening);
      return [...rateLines(mine, theirs, lists).flatMap((g) => g.lines.flatMap((l) => [l.label, l.text, l.note])), standsLine(lists), ...lists.flatMap(gradeLines), shabbyLine(), yearsNote(mine.years, 'balanced'), ...rateIdeaText(mine, theirs).lines, trapText(theirs, mine)!, ...yearsLines(mine.years, theirs.years, true), rateNotes(rateRules(opening, policyFor(s, opening), 0.15), opening.reputation)[2]!].join(' ');
    };
    expect(said(1)).toBe(said(10));
    expect(said(1).toLowerCase()).not.toMatch(new RegExp(['fault', 'broken', 'shut', 'to fix', 'opening week', ...Object.values(INCIDENT_LABELS)].join('|')));
  });
});
