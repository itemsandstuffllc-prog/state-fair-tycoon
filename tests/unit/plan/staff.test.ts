import { describe, expect, it, vi } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { advanceHour, dayOver } from '@sim/core/day.ts';
import { beginSeason, openDay } from '@sim/core/season.ts';
import { crewsFrom, maintenancePeople } from '@sim/core/shakedown.ts';
import { siteEffects } from '@sim/core/site.ts';
import type { FairState, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { standing } from '../../../src/day/orders.ts';
import { INCIDENT_LABELS, PLAN_LABELS, STAFF_LABELS, crewIdeaText, crewText, daysNote, fewText, figureText, forecastLines, openingText, payrollLines, planLine, staffLines, staffNote, wearText, whoseCrew, yearsLines } from '../../../src/labels.ts';
import { crewIdeas, crewSeason, crewSize, markOf, payrollOf, repairCrews, stillOn, waitOn, wearFrom } from '../../../src/plan/crews.ts';
import type { CrewSeason } from '../../../src/plan/crews.ts';
import { averageOf, forecastSeeds, inSlices, playForecast } from '../../../src/plan/forecast.ts';
import type { Forecast } from '../../../src/plan/forecast.ts';
import { CREWS, PLAN, SIZES, filled, nextSize, ownParts, pricesOf, readPlan, samePlan, sizeOf, withCrew, withPlan, writePlan } from '../../../src/plan/plan.ts';
import type { Crews, Plan, Prices } from '../../../src/plan/plan.ts';
import { tabIn, withTab } from '../../../src/plan/tabs.ts';
import { forecastYears } from '../../../src/plan/years.ts';
import type { Years } from '../../../src/plan/years.ts';
import { bookDay, openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';
import { count, dollars, goes, moneyChange, percent, shareOf, wait } from '../figures.ts';
import front from '../../../index.html?raw';

// Some of these tests play the forecast's seasons, which takes more than the usual five seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const STARTS = ['rundown', 'today'] as const;
const MANAGER_IDS = Object.keys(MANAGERS) as ManagerId[];
const OTHERS: Plan = { gatePrice: 11.5, parkingPrice: 7, wristband: 41, parkAndRide: [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0], commission: 0.225 };
const MIXED: Crews = { gate: 'lean', maintenance: 'full' };
const { share } = PLAN.crews;
const total = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0), mean = (xs: readonly number[]): number => total(xs) / xs.length;
const rises = (xs: readonly number[]): boolean => xs.every((x, i) => i === 0 || x > xs[i - 1]!), falls = (xs: readonly number[]): boolean => rises([...xs].reverse());

// Each forecast is worked out once and kept for every test that asks for it.
interface Told { runs: SeasonRun[]; season: Forecast; crews: CrewSeason; years: Years }
const kept = new Map<string, Promise<Told>>();
function told(start: StartKind, staff: Crews): Promise<Told> {
  const key = `${start} ${writePlan({ staff })}`;
  if (!kept.has(key)) kept.set(key, (async () => {
    const s = settings({ start }), managers = pricesFor(s), prices = { ...managers, staff }, runs = await playForecast(s, prices);
    return { runs, season: averageOf(runs), crews: crewSeason(runs), years: await forecastYears(runs, ownParts(prices, managers)) };
  })());
  return kept.get(key)!;
}

describe('the crew sizes in the manager\'s policy', () => {
  for (const manager of MANAGER_IDS) it(`go in alone and with the other parts, and change nothing else: ${manager}`, () => {
    const s = settings({ manager }), opening = openFair(s), without = policyFor(s, opening);
    for (const crew of CREWS) for (const size of SIZES) {
      const staff = { ...without.staff, [crew]: without.staff[crew] * share[size] };
      expect(policyFor({ ...s, plan: { staff: { [crew]: size } } }, opening), `${crew} ${size}`).toStrictEqual({ ...without, staff });
      expect(policyFor({ ...s, plan: { ...OTHERS, staff: { [crew]: size } } }, opening), `${crew} ${size}`).toStrictEqual({ ...without, ...OTHERS, staff });
    }
    expect(policyFor({ ...s, plan: { staff: { gate: 'lean', sanitation: 'full', maintenance: 'lean' } } }, opening).staff).toStrictEqual({ gate: without.staff.gate * share.lean, sanitation: without.staff.sanitation * share.full, maintenance: without.staff.maintenance * share.lean });
    for (const staff of [undefined, {}, { gate: 'normal' as const }]) expect(policyFor({ ...s, plan: { staff } }, opening)).toStrictEqual(without);
  });
  it('are the manager\'s own number at Normal, the same share less at Lean as more at Full', () => {
    expect(share.normal).toBe(1);
    expect(1 - share.lean).toBeCloseTo(share.full - 1, 10);
    expect(share.lean).toBeLessThan(1);
  });
  it('leave the manager\'s policy as it was', () => {
    const policy = BOTS.balanced.policy(openFair(settings()), null), before = structuredClone(policy);
    withPlan(policy, { staff: MIXED });
    expect(policy).toStrictEqual(before);
  });
  it('go one size at a time, and stop at the ends', () => {
    expect(SIZES.map((size) => [nextSize(size, -1), nextSize(size, 1)])).toEqual([[null, 'normal'], ['lean', 'full'], ['normal', null]]);
    expect(withCrew(MIXED, 'gate', 'normal')).toEqual({ maintenance: 'full' });
    expect(withCrew({}, 'sanitation', 'lean')).toEqual({ sanitation: 'lean' });
    expect(CREWS.map((crew) => sizeOf(MIXED, crew))).toEqual(['lean', 'normal', 'full']);
    expect(sizeOf(undefined, 'gate')).toBe('normal');
  });
});

describe('the crew sizes in the address', () => {
  it('are read back as they were, alone and with the rest', () => {
    for (const gate of SIZES) for (const sanitation of SIZES) for (const maintenance of SIZES) {
      const own = Object.fromEntries(Object.entries({ gate, sanitation, maintenance }).filter(([, size]) => size !== 'normal'));
      expect(readPlan(writePlan({ staff: { gate, sanitation, maintenance } }))).toEqual(Object.keys(own).length > 0 ? { staff: own } : undefined);
    }
    expect(writePlan({ ...OTHERS, staff: MIXED })).toBe('g11.5-p7-w41-b000200000010-c22.5-slnf');
    expect(readPlan('g11.5-p7-w41-b000200000010-c22.5-slnf')).toEqual({ ...OTHERS, staff: MIXED });
  });
  it('are not in an older one, which reads as before', () => { expect(readPlan('g11.5-p7-w41-b000200000010-c22.5')).toEqual(OTHERS); });
  it('are left out when they make no sense', () => {
    for (const bad of ['s', 'sl', 'sln', 'slnff', 'slxf', 'sLNF', 's123', 'snnn', 's lnf']) expect(readPlan(bad), bad).toBeUndefined();
    expect(readPlan('g11-slxf')).toEqual({ gatePrice: 11 });
    expect(readPlan('slnn-sfnn')).toEqual({ staff: { gate: 'lean' } });
  });
  it('go between all three pages', () => {
    const s = settings({ plan: { staff: MIXED } });
    for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(`?${address.split('?')[1]!}`).settings).toEqual(s);
  });
  it('are a changed plan for the orders, until they are set back', () => {
    const managers = pricesFor(settings());
    expect(managers.staff).toEqual({});
    expect(samePlan(undefined, { staff: MIXED }, managers)).toBe(false);
    expect(samePlan({ staff: MIXED }, undefined, managers)).toBe(false);
    expect(samePlan({ staff: MIXED }, { staff: { maintenance: 'full', gate: 'lean', sanitation: 'normal' } }, managers)).toBe(true);
    expect(samePlan(undefined, { staff: { gate: 'normal' } }, managers)).toBe(true);
    expect(ownParts(filled({ staff: MIXED }, managers), managers)).toEqual({ staff: MIXED });
  });
  it('keep the Staff tab open with them', () => {
    const tabs = ['prices', 'vendors', 'staff'], query = '?seed=4&start=today&plan=slnf&fix=109b1';
    expect(withTab(query, 'staff', tabs)).toBe(`${query}&tab=staff`);
    expect(tabIn(withTab(query, 'staff', tabs), tabs)).toBe('staff');
    expect(tabIn('?tab=security', tabs)).toBe('prices');
  });
});

describe('the head counts and the pay', () => {
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`are the simulation's: ${manager}, ${start}`, async () => {
    for (const staff of [{}, MIXED, { gate: 'full', sanitation: 'lean', maintenance: 'lean' }] as Crews[]) {
      const s = settings({ manager, start, plan: { staff } }), opening = openFair(s), policy = policyFor(s, opening), { inputs: { site } } = openDay(opening, policy, beginSeason(opening, policy));
      for (const crew of CREWS) {
        const { people, day } = crewSize(opening, policy, crew);
        expect(people).toBeCloseTo(T.staff[crew] * policy.staff[crew] * site.staff, 9);
        expect(day).toBeCloseTo(people * T.staff.wage * T.staff.hoursPerDay, 6);
      }
      const pay = payrollOf(opening, policy), { season } = await playSeason(s);
      expect(pay.gate + pay.sanitation + pay.maintenance + pay.others).toBeCloseTo(pay.all, 6);
      expect(pay.all).toBeCloseTo(season.costs.wages, 4);
      for (const crew of CREWS) expect(pay[crew]).toBeCloseTo(crewSize(opening, policy, crew).day * T.calendar.seasonDays, 6);
    }
  });
  it('are the head counts the grounds page opens with', () => {
    const s = settings({ plan: { staff: MIXED } }), opening = openFair(s), policy = policyFor(s, opening), now = standing(new DayController(s).state);
    for (const crew of CREWS) expect(now.staff[crew]).toBeCloseTo(crewSize(opening, policy, crew).people, 9);
  });
  it('are the books of the forecast seasons, crew by crew', async () => {
    for (const start of STARTS) for (const staff of [{}, MIXED] as Crews[]) {
      const { runs, crews: { pay } } = await told(start, staff);
      expect(pay.all).toBeCloseTo(mean(runs.map((r) => r.season.costs.wages)), 4);
      for (const crew of CREWS) expect(pay[crew]).toBeCloseTo(mean(runs.map((r) => payrollOf(r.opening, policyFor(r.settings, r.opening))[crew])), 4);
    }
  });
});

describe('what a day says of the crews', () => {
  /** The days of a season, each with its state at closing time and its report. */
  function days(s: Settings): { opening: FairState; list: { result: SeasonRun['season']['days'][number]; gateQueue: number; litter: number; told: number }[] } {
    const opening = openFair(s), policy = policyFor(s, opening), list = [];
    let progress = beginSeason(opening, policy);
    while (progress.days.length < T.calendar.seasonDays) {
      let day = openDay(opening, policy, progress);
      while (!dayOver(day)) day = advanceHour(day);
      const booked = bookDay(progress, day);
      progress = booked.progress;
      list.push({ result: booked.played.result, gateQueue: day.now.gateQueue, litter: day.now.litterPain / day.now.guestHours, told: booked.played.litter });
    }
    return { opening, list };
  }
  for (const start of STARTS) it(`is the simulation's own wait and litter: ${start}`, () => {
    for (const staff of [{}, { gate: 'lean', sanitation: 'lean' }] as Crews[]) for (const seed of [1, 12, ...forecastSeeds(1)]) for (const { result, gateQueue, litter, told } of days(settings({ start, seed, plan: { staff } })).list) {
      expect(waitOn(result)).toBeCloseTo((60 * gateQueue) / result.visitors, 8);
      expect(told).toBeCloseTo(litter, 8);
    }
  });
  it('does not count the points for a mess that a night left as litter of the crew', () => {
    const messy = days(settings({ start: 'today', plan: { security: { night: [0, 0, 0, 0, 0, 0] } } })).list.filter((_, d, list) => list[d - 1]?.result.overnight!.finds.some((f) => f.kind === 'mess'));
    expect(messy.length).toBeGreaterThan(0);
    for (const { result, told } of messy) expect(-result.satisfactionLines.litter).toBeGreaterThan(told * T.satisfaction.litter[0] + 0.1);
  });
  it('stops at the longest wait the simulation takes points for', () => {
    const past = days(settings({ start: 'today', plan: { gatePrice: 1, staff: { gate: 'lean' } } })).list.filter(({ result }) => -result.satisfactionLines.gateQueue >= T.satisfaction.gateQueue[1]);
    expect(past.length).toBeGreaterThan(0);
    for (const { result, gateQueue } of past) { expect(waitOn(result)).toBeLessThanOrEqual((60 * gateQueue) / result.visitors + 1e-9); expect(waitOn(result)).toBeGreaterThan(20); }
  });
  it('is the share of the ride hours lost to breakdowns, where the simulation runs the rides one by one', () => {
    const { opening, list } = days(settings());
    for (const { result } of list) expect(stillOn(result, opening)).toBeCloseTo(result.rideOutages / (opening.rides.length * T.calendar.hours), 10);
  });
  it('is not kept by the day at today\'s fair, where the simulation takes one share off all rides instead', () => {
    const { opening, list } = days(settings({ start: 'today' }));
    for (const { result } of list) { expect(result.rideOutages).toBe(0); expect(stillOn(result, opening)).toBeNull(); }
  });
});

describe('the marks of the twelve days', () => {
  it('turn at the two thresholds of plan.json, on the figure as it is shown', () => {
    for (const crew of CREWS) {
      const { tight, short, round } = PLAN.crews.marks[crew];
      expect(markOf(crew, 0)).toBe('fine');
      expect([tight - round * 0.51, tight - round * 0.49, short - round * 0.51, short - round * 0.49].map((x) => markOf(crew, x)), crew).toEqual(['fine', 'tight', 'tight', 'short']);
    }
  });
  it('follow the forecast seasons, day by day', async () => {
    for (const start of STARTS) {
      const { runs, crews } = await told(start, { gate: 'lean' });
      expect(crews.days).toHaveLength(T.calendar.seasonDays);
      crews.days.forEach((day, d) => {
        expect(day.gate).toBeCloseTo(mean(runs.map((r) => waitOn(r.season.days[d]!))), 9);
        expect(day.sanitation).toBeCloseTo(mean(runs.map((r) => r.litter[d]!)), 9);
        if (start === 'today') expect(day.maintenance).toBeNull(); else expect(day.maintenance).toBeCloseTo(mean(runs.map((r) => stillOn(r.season.days[d]!, r.opening)!)), 9);
      });
    }
  });
  it('never come from the player\'s own seed, and are the same for the same plan every time', async () => {
    const own = PLAN.forecast.seeds[0]!, s = settings({ seed: own }), prices = { ...pricesFor(s), staff: MIXED }, runs = await playForecast(s, prices);
    expect(runs.map((r) => r.opening.seed)).toEqual(forecastSeeds(own));
    expect(runs.map((r) => r.opening.seed)).not.toContain(own);
    const one = crewSeason(await playForecast(settings({ seed: 1 }), prices));
    expect(crewSeason(await playForecast(settings({ seed: 10 }), prices, inSlices(0)))).toStrictEqual(one);
  });
  it('take in the rest of the plan too: a dearer gate brings fewer guests and a shorter line', async () => {
    const s = settings(), prices = { ...pricesFor(s), staff: { gate: 'lean' } as Crews }, at = async (gatePrice: number) => crewSeason(await playForecast(s, { ...prices, gatePrice })).wait;
    expect(await at(16)).toBeLessThan(await at(prices.gatePrice));
  });
});

// What the forecast seeds were measured to give. These are findings, not rules: a change to the balance may change them, and then the page changes with them.
describe('what the crew sizes do on the forecast seeds', () => {
  const each = (start: StartKind, crew: (typeof CREWS)[number]): Promise<Told[]> => Promise.all(SIZES.map((size) => told(start, withCrew({}, crew, size))));
  for (const start of STARTS) it(`a lean gate crew makes for longer waits and a full one for shorter: ${start}`, async () => {
    const all = await each(start, 'gate');
    expect(falls(all.map((t) => t.crews.wait))).toBe(true);
    all[0]!.crews.days.forEach((day, d) => expect(day.gate).toBeGreaterThanOrEqual(all[1]!.crews.days[d]!.gate));
    expect(all.map((t) => t.crews.litter)).toEqual(Array(3).fill(all[1]!.crews.litter));
  });
  for (const start of STARTS) it(`a lean cleaning crew makes for more litter and a full one for less: ${start}`, async () => {
    const all = await each(start, 'sanitation');
    expect(falls(all.map((t) => t.crews.litter))).toBe(true);
    all[0]!.crews.days.forEach((day, d) => expect(day.sanitation).toBeGreaterThanOrEqual(all[1]!.crews.days[d]!.sanitation));
  });
  it('a lean maintenance crew leaves rides standing still for longer at the run-down fair, on every day', async () => {
    const all = await each('rundown', 'maintenance');
    expect(falls(all.map((t) => t.crews.still))).toBe(true);
    for (let d = 0; d < T.calendar.seasonDays; d++) expect(falls(all.map((t) => t.crews.days[d]!.maintenance!))).toBe(true);
  });
  it('the maintenance crew does not change how long rides are out at today\'s fair this season, only their wear after it', async () => {
    const all = await each('today', 'maintenance');
    expect(new Set(all.map((t) => t.crews.still)).size).toBe(1);
    const s = settings({ start: 'today' }), opening = openFair(s);
    expect(falls(SIZES.map((size) => wearFrom(policyFor({ ...s, plan: { staff: { maintenance: size } } }, opening))))).toBe(true);
  });
});

describe('the repair crews', () => {
  for (const manager of MANAGER_IDS) for (const start of STARTS) it(`are the simulation's own rule, and so is the next one: ${manager}, ${start}`, () => {
    for (const size of SIZES) {
      const s = settings({ manager, start, plan: { staff: { maintenance: size } } }), opening = openFair(s), policy = policyFor(s, opening), { people, crews, next } = repairCrews(opening, policy);
      expect(people).toBeCloseTo(maintenancePeople(policy.staff.maintenance, siteEffects(opening, policy).staff), 9);
      expect(crews).toBe(crewsFrom(people));
      expect(crewsFrom(next)).toBe(crews + 1);
      expect(crewsFrom(next - 1)).toBe(crews);
      // The whole numbers that are shown tell the same story.
      expect(crewsFrom(Math.round(people))).toBe(crews);
    }
  });
});

describe('the wear of the rides', () => {
  it('changes over a year by the simulation\'s own winter rule', async () => {
    for (const start of STARTS) for (const size of SIZES) {
      const s = settings({ start }), plan: Plan = { staff: { maintenance: size } }, run = await playSeason({ ...s, plan }), { winter } = await import('@sim/core/offseason.ts'), policy = policyFor({ ...s, plan }, run.opening);
      const { state } = winter(run.opening, run.season, policy, []);
      expect(state.wear - run.opening.wear).toBeCloseTo(wearFrom(policy), 10);
    }
  });
});

describe('the changes the Staff tab tells about', () => {
  it('are each crew one size down and one size up', () => {
    expect(crewIdeas({}).map((i) => [i.crew, i.size])).toEqual(CREWS.flatMap((crew) => [[crew, 'lean'], [crew, 'full']]));
    expect(crewIdeas(MIXED)).toEqual([
      { crew: 'gate', size: 'normal', staff: { maintenance: 'full' } }, { crew: 'sanitation', size: 'lean', staff: { ...MIXED, sanitation: 'lean' } }, { crew: 'sanitation', size: 'full', staff: { ...MIXED, sanitation: 'full' } },
      { crew: 'maintenance', size: 'normal', staff: { gate: 'lean' } },
    ]);
  });
});

describe('the words of the Staff tab', () => {
  it('name the size of a crew, what it costs and whose it is', () => {
    expect(crewText({ people: 141.75, day: 12_814.2 })).toBe('142 people, $12,814 a day');
    expect(whoseCrew('normal', 189, 'balanced')).toBe("The balanced manager's size.");
    expect(whoseCrew('lean', 189, 'greedy')).toBe("Your size. The manager's is 189 people.");
  });
  it('say what too few means only as the simulation has it', () => {
    expect(fewText('gate', true)).toBe('Too few: longer waits to get in, and guests take points off for them.');
    expect(fewText('sanitation', true)).toBe('Too few: litter builds up. Guests take points off for it, and the nights get tenser.');
    expect(fewText('maintenance', true)).toBe('Too few: broken rides stand still for longer, and all rides wear faster from year to year.');
    expect(fewText('maintenance', false)).toBe('Too few: rides wear faster from year to year. This season they are out as often at any size.');
    expect([-0.066, 0.0055, 0.004, -0.0101].map(wearText)).toEqual(['A year at this size takes about 7 points of 100 off the wear of the rides.', 'A year at this size adds about 1 point of 100 to the wear of the rides.', 'A year at this size leaves the wear of the rides about where it was.', 'A year at this size takes about 1 point of 100 off the wear of the rides.']);
  });
  it('give a day in a few letters, in the figure that its mark goes by', () => {
    expect([figureText('gate', 7.6), figureText('gate', 0.3), figureText('sanitation', 0.137), figureText('maintenance', 0.106)]).toEqual(['8 min', '0 min', '14%', '11%']);
    for (const crew of CREWS) { const { tight, short } = PLAN.crews.marks[crew], said = daysNote(true)[CREWS.indexOf(crew) + 1]!; expect(said).toContain(crew === 'gate' ? `${tight} minutes` : `${tight * 100}%`); expect(said).toContain(crew === 'gate' ? String(short) : `${short * 100}%`); }
    expect(daysNote(false).join(' ')).toContain('no marks');
  });
  it('hold what to expect against the manager\'s sizes, with the money and the score from the same lines as the other tabs', async () => {
    const theirs = await told('rundown', {}), mine = await told('rundown', { gate: 'lean' }), lines = staffLines(mine, theirs, true);
    expect(lines.map((l) => l.label)).toEqual(['Wait to get in', 'Litter', 'Rides standing still', PLAN_LABELS.satisfaction, PLAN_LABELS.money]);
    // The last Saturday is the biggest day, and it has the longest wait and the most litter.
    const { wait: waited, litter, still, days } = mine.crews, { crews: his } = theirs, against = (a: string, b: string): string => (a === b ? "The same as with the manager's sizes." : `With the manager's sizes: ${b}.`), longest = Math.max(...days.map((d) => d.gate)), worst = Math.max(...days.map((d) => d.sanitation));
    expect([days[10]!.gate, days[10]!.sanitation]).toEqual([longest, worst]); expect(wait(waited)).not.toBe(wait(his.wait));
    expect(lines.slice(0, 3)).toEqual([
      { label: 'Wait to get in', text: wait(waited), note: `Longest on Saturday, day 11: ${wait(longest)}. ${against(wait(waited), wait(his.wait))}` },
      { label: 'Litter', text: shareOf(litter), note: `Worst on Saturday, day 11: ${shareOf(worst)}. ${against(shareOf(litter), shareOf(his.litter))}` },
      { label: 'Rides standing still', text: `${shareOf(still)} of the time`, note: against(shareOf(still), shareOf(his.still)) },
    ]);
    const shared = forecastLines(mine.season, theirs.season, true, PLAN_LABELS.theirSizes);
    for (const line of lines.slice(3)) expect(shared).toContainEqual(line);
    for (const { note } of staffLines(theirs, theirs, false)) expect(note).not.toContain('manager');
  });
  it('say so when the crew does not move the rides this season', async () => {
    const theirs = await told('today', {}), mine = await told('today', { maintenance: 'lean' });
    expect(staffLines(mine, theirs, true)[2]).toEqual({ label: 'Rides standing still', text: 'about 9% of the time', note: 'The same at every crew size this season.' });
  });
  it('add the payroll up from the books', async () => {
    const theirs = (await told('rundown', {})).crews.pay, mine = (await told('rundown', { gate: 'lean' })).crews.pay, lines = payrollLines(mine, theirs, true);
    expect(lines).toEqual([
      { label: 'Gate crew', text: '$153,770', note: "$51,257 less than at the manager's size." }, { label: 'Cleaning crew', text: '$192,118', note: '' }, { label: 'Maintenance crew', text: '$88,845', note: '' },
      { label: 'Everyone else, 147 people', text: '$159,466', note: '' }, { label: 'All seasonal staff', text: '$594,199', note: "$51,257 less than with the manager's sizes." },
    ]);
    for (const { note } of payrollLines(theirs, theirs, false)) expect(note).toBe('');
  });
  it('tell the repair crews by the rule, and nothing of what is on the list', () => {
    expect(openingText({ people: 81.9, crews: 1, next: 90 })).toBe('In opening week the maintenance crew also works the To fix list on the grounds. 82 people make one repair crew. It takes 90 to make two.');
    expect(openingText({ people: 146.25, crews: 3, next: 180 })).toContain('146 people make three repair crews. It takes 180 to make four.');
  });
  it('say what one size down or up does to the pay, the season and the crew\'s own work', async () => {
    const now = await told('rundown', {}), text = async (i: number) => { const idea = crewIdeas({})[i]!, s = settings({ plan: { staff: idea.staff } }), opening = openFair(s), at = (staff: Crews) => { const policy = policyFor({ ...s, plan: { staff } }, opening); return { people: crewSize(opening, policy, idea.crew).people, repair: repairCrews(opening, policy).crews, wear: wearFrom(policy) }; }; return crewIdeaText(idea, { ...await told('rundown', idea.staff), ...at(idea.staff) }, { ...now, ...at({}) }); };
    // The figures are those of the same seasons, taken from their books here.
    const lean = await told('rundown', { gate: 'lean' }), clean = await told('rundown', { sanitation: 'full' }), rides = await told('rundown', { maintenance: 'full' }), pay = (t: Told): number => Math.round(t.crews.pay.all - now.crews.pay.all), left = (t: Told): string => moneyChange(t.season.money - now.season.money), most = (t: Told, part: 'gate' | 'sanitation'): number => Math.max(...t.crews.days.map((d) => d[part]));
    expect(pay(lean)).toBeLessThan(0); expect(pay(clean)).toBeGreaterThan(0); expect(pay(rides)).toBeGreaterThan(0);
    const people = (staff: Crews, crew: (typeof CREWS)[number]): string => { const s = settings({ plan: { staff } }), opening = openFair(s); return count(crewSize(opening, policyFor(s, opening), crew).people); };
    expect(await text(0)).toEqual({ title: `Lean gate crew, ${people({ gate: 'lean' }, 'gate')} people.`, lines: [`Saves ${dollars(-pay(lean))} in pay. The season leaves ${left(lean)}.`, `Average wait: ${goes(wait(now.crews.wait), wait(lean.crews.wait))}. On the worst day: ${goes(wait(most(now, 'gate')), wait(most(lean, 'gate')))}.`] });
    expect(await text(3)).toEqual({ title: `Full cleaning crew, ${people({ sanitation: 'full' }, 'sanitation')} people.`, lines: [`Costs ${dollars(pay(clean))} more in pay. The season leaves ${left(clean)}.`, `Litter: ${goes(shareOf(now.crews.litter), shareOf(clean.crews.litter))}. On the worst day: ${goes(shareOf(most(now, 'sanitation')), shareOf(most(clean, 'sanitation')))}.`] });
    const s = settings({ plan: { staff: { maintenance: 'full' } } }), wear = wearFrom(policyFor(s, openFair(s)));
    expect(wear).toBeLessThan(0);
    expect(await text(5)).toEqual({ title: `Full maintenance crew, ${people({ maintenance: 'full' }, 'maintenance')} people.`, lines: [`Costs ${dollars(pay(rides))} more in pay. The season leaves ${left(rides)}.`, `Rides standing still: ${goes(`${shareOf(now.crews.still)} of the time`, `${shareOf(rides.crews.still)} of the time`)}. A year at this size takes about ${Math.round(-wear * 100)} points of 100 off the wear of the rides.`, 'It makes two repair crews in opening week, not one.'] });
  });
  it('close with the years, against the manager\'s sizes', async () => {
    const theirs = await told('rundown', {}), mine = await told('rundown', { gate: 'lean' });
    expect(yearsLines(mine.years, theirs.years, true, PLAN_LABELS.theirSizes, STAFF_LABELS.these).slice(0, 2)).toEqual([
      expect.stringContaining(`After six seasons with these crews: the fair's name about ${percent(mine.years.last!.name)}`),
      `With the manager's sizes: the fair's name about ${percent(theirs.years.last!.name)}, about ${count(theirs.years.last!.visitors, 10_000)} visitors in season six, and about ${dollars(theirs.years.money, 100_000)} in all before loan payments.`,
    ]);
  });
  it('call the whole plan by its name on the Prices tab once the crews are in it', async () => {
    const theirs = await told('rundown', {}), mine = await told('rundown', { gate: 'lean' });
    expect(yearsLines(mine.years, theirs.years, true, PLAN_LABELS.theirPlan, PLAN_LABELS.yourPlan).slice(0, 2)).toEqual([expect.stringMatching(/^After six seasons with your plan: /), expect.stringMatching(/^With everything left to the manager: /)]);
  });
  it('give the same difference for one crew as for the whole payroll it moves', async () => {
    const theirs = (await told('rundown', {})).crews.pay;
    for (const crew of CREWS) for (const size of ['lean', 'full'] as const) { const notes = payrollLines((await told('rundown', { [crew]: size })).crews.pay, theirs, true).map((l) => l.note.split(' ')[0]).filter((x) => x !== ''); expect(notes).toHaveLength(2); expect(notes[0]).toBe(notes[1]); }
  });
  it('are on the season page when the player has set them', () => {
    expect(planLine({ staff: { gate: 'lean' } }, 'balanced')).toBe('Your choices: lean gate crew. The balanced manager decides the rest.');
    expect(planLine({ gatePrice: 11, commission: 0.2, staff: MIXED }, 'greedy')).toBe('Your choices: gate $11.00, 20% of food sales, lean gate crew, full maintenance crew. The greedy manager decides the rest.');
    expect(planLine({ staff: {} }, 'balanced')).toBeNull();
    expect(front).toContain('>Plan before opening</a>');
    expect(front).not.toContain('Set prices before opening');
  });
  it('name no fault, and are the same for two fairs with the same plan', async () => {
    const theirs = await told('rundown', {}), mine = await told('rundown', MIXED), said = (seed: number): string => {
      const s = settings({ seed, plan: { staff: MIXED } }), opening = openFair(s), policy = policyFor(s, opening);
      const facts = { people: 1, repair: repairCrews(opening, policy).crews, wear: wearFrom(policy) };
      return [...[...staffLines(mine, theirs, true), ...payrollLines(mine.crews.pay, theirs.crews.pay, true)].flatMap((l) => [l.label, l.text, l.note]), ...CREWS.map((crew) => crewText(crewSize(opening, policy, crew))), ...CREWS.map((crew) => fewText(crew, true)), wearText(wearFrom(policy)),
        ...daysNote(true), staffNote(mine.season, 'balanced'), openingText(repairCrews(opening, policy)), ...crewIdeas(MIXED).flatMap((i) => crewIdeaText(i, { ...theirs, ...facts }, { ...mine, ...facts }).lines)].join(' ');
    };
    expect(said(1)).toBe(said(10));
    expect(said(1).replace('To fix list', '').toLowerCase()).not.toMatch(new RegExp(['fault', 'shut', 'to fix', 'generator', 'card reader', 'no-show', 'water', 'late stand', ...Object.values(INCIDENT_LABELS)].join('|')));
  });
});
