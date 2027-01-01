import { afterEach, describe, expect, it, vi } from 'vitest';
import { RULES_BEFORE_TODAYS_GROUNDS } from '@sim/core/balance.ts';
import { LEVELS } from '@sim/core/levels.ts';
import type { DayResult, Level, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { planAddress, readDay } from '../../../src/day/address.ts';
import { COMFORT_LABELS, attendantLines, attendantsText, buildingsText, comfortBill, comfortIdeaText, comfortLines, comfortNote, conditionLine, coolingLines, dayComfortLines, hotDaysLine, hoursText, noRestroomsText, planLine, restroomLines, seasonComfortLine, unitsText, waitCells, whoseComfort, zoneCover } from '../../../src/labels.ts';
import { attendantPay, comfortFacts, comfortIdeas, comfortSeason, heldAttendants, unitBill, waitMark } from '../../../src/plan/care.ts';
import type { ComfortSeason } from '../../../src/plan/care.ts';
import { dayReport, seasonSummary } from '../../../src/page.ts';
import { averageOf, playForecast } from '../../../src/plan/forecast.ts';
import type { Forecast } from '../../../src/plan/forecast.ts';
import { PLAN, filled, ownParts, pricesOf } from '../../../src/plan/plan.ts';
import type { Prices } from '../../../src/plan/plan.ts';
import { fullComfort } from '../../../src/plan/relief.ts';
import type { Comfort } from '../../../src/plan/relief.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { PlayedDay, SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { fakePage } from '../page-dom.ts';

// These tests play hundreds of seasons.
vi.setConfig({ testTimeout: 90_000 });

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
interface Fair { start: StartKind; level: Level }
const FAIRS: Fair[] = (['rundown', 'today'] as StartKind[]).flatMap((start) => LEVELS.map((level) => ({ start, level }))), OLD = FAIRS.filter((f) => f.start === 'rundown'), name = ({ start, level }: Fair): string => `${start}, ${level}`;
const each = (n: number): number[] => Array<number>(6).fill(n), total = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]): number => total(xs) / xs.length;
const OWN: Comfort = { stations: [1, null, null, 1, null, null], units: [null, 20, null, null, null, null], attendants: { weekend: 1 } }, STANDARD: Fair = { start: 'rundown', level: 'standard' };

// Each forecast is worked out once and kept for every test that asks for it.
interface Told { runs: SeasonRun[]; season: Forecast; comfort: ComfortSeason; hot: DayResult[]; other: DayResult[] }
const kept = new Map<string, Promise<Told>>();
function told(fair: Fair, comfort: Comfort = {}): Promise<Told> {
  const key = JSON.stringify([fair, comfort]);
  if (!kept.has(key)) kept.set(key, (async () => {
    const s = settings(fair), runs = await playForecast(s, filled({ comfort }, pricesFor(s))), days = runs.flatMap((r) => r.season.days);
    return { runs, season: averageOf(runs), comfort: comfortSeason(runs), hot: days.filter((d) => d.weather === 'hot'), other: days.filter((d) => d.weather !== 'hot') };
  })());
  return kept.get(key)!;
}

describe('what a cooling station says, held against the seasons', () => {
  for (const fair of FAIRS) it(`keeps guests longer on a hot day, with less help needed, fewer points off and fewer drinks sold, and does nothing on another: ${name(fair)}`, async () => {
    const none = await told(fair, { stations: each(0) }), one = await told(fair, { stations: each(1) }), daily = await told(fair, { stations: each(1), daily: true });
    expect(one.hot.length).toBeGreaterThan(0);
    expect(one.comfort.stay).toBeGreaterThan(none.comfort.stay); expect(one.comfort.help).toBeLessThan(none.comfort.help); expect(one.comfort.heat).toBeLessThan(none.comfort.heat);
    const drinks = (d: DayResult): number => d.food[0]![0]! + d.food[1]![0]!;
    expect(mean(one.hot.map((d) => drinks(d) / d.guestHours))).toBeLessThan(mean(none.hot.map((d) => drinks(d) / d.guestHours)));
    // The help that is needed is what the rule gives for the heat that is left, which is 15% for guests who are all served.
    const left = mean(one.hot.map((d) => d.heatEvents / ((T.cooling.illnessPer100k * d.visitors) / 1e5)));
    expect(left).toBeGreaterThan(1 - T.cooling.maxRelief - 0.05); expect(left).toBeLessThan(0.35);
    // Every other day is the same day with stations and without, but for what they cost.
    const same = (d: DayResult) => [d.guestHours, d.satisfactionLines.heat, drinks(d), d.heatEvents, d.gate];
    // A fuller evening can bring damage in the night, which the days after have to do with, so a season is held up to the first morning that differs.
    none.runs.forEach((r, i) => {
      const with_ = one.runs[i]!.season, apart = r.season.days.findIndex((d, k) => JSON.stringify(d.overnight) !== JSON.stringify(with_.days[k]!.overnight));
      if (r.season.incidents.length !== with_.incidents.length) return;
      r.season.days.forEach((d, k) => { if (d.weather !== 'hot' && (apart < 0 || k <= apart)) same(d).forEach((x, n) => { expect(same(with_.days[k]!)[n]).toBeCloseTo(x, 3); }); });
    });
    expect(one.other.every((d) => d.coolingCost === 0)).toBe(true); expect(daily.other.every((d) => d.coolingCost === 6 * T.cooling.dailyCost)).toBe(true);
    expect(daily.season.satisfaction).toBe(one.season.satisfaction); expect(daily.comfort.stay).toBe(one.comfort.stay); expect(daily.season.money).toBeLessThan(one.season.money);
  });
  for (const fair of FAIRS) it(`needs no second one in a zone that never fills: ${name(fair)}`, async () => {
    const one = await told(fair, { stations: each(1) }), two = await told(fair, { stations: each(2) });
    expect(two.comfort.heat).toBeLessThanOrEqual(one.comfort.heat + 1e-9); expect(one.comfort.heat - two.comfort.heat).toBeLessThan(0.3); expect(two.season.money).toBeLessThan(one.season.money);
  });
  it('is told in full, with the shade only where the simulation has some', () => {
    const facts = comfortFacts(openFair(settings())), without = comfortFacts(openFair(settings({ start: 'today' }), RULES_BEFORE_TODAYS_GROUNDS));
    expect(facts.shade).toEqual([700, 500, 300, 2_250, 0, 0]); expect(comfortFacts(openFair(settings({ start: 'today' }))).shade).toEqual([700, 500, 300, 4_500, 0, 0]); expect(without.shade).toBeNull();
    const lines = coolingLines(facts);
    expect(lines.slice(0, 4)).toEqual([
      'A station costs $6,000 to set up for the season and $2,000 for each day it runs.',
      'On a hot day it takes about 85% of the heat off up to 7,000 guests in its zone at a time. They stay longer, fewer need help in the heat, and they take fewer points off. A second station in a zone helps only while more guests than that are there.',
      'Its water is free, so on a hot day the guests it serves buy about 7% fewer drinks.',
      'On any other day it does nothing for guests, so stations that run every day only cost more.',
    ]);
    expect(lines[4]).toContain("This fair has 3,750 shaded places, most of them in Kids' Rides and Park, and from 11 AM to 6 PM"); expect(coolingLines(without)).toEqual(lines.slice(0, 4));
    expect([zoneCover(0, facts), zoneCover(0, without), zoneCover(4, facts)]).toEqual(['Outdoors, 700 shaded places', 'Outdoors', 'Indoors']);
  });
  it('keeps the guests who rest in the shade from buying as much', async () => {
    for (const fair of FAIRS) for (const d of (await told(fair)).hot) { const { restHours, restSpend, otherSpend } = d.grounds!.shade!; expect(restHours).toBeGreaterThan(0); expect(restSpend).toBeLessThan(otherSpend); }
  });
});

describe('what the restrooms say, held against the seasons', () => {
  for (const fair of OLD) it(`shortens the lines with units, in the zones next door too, and too many cost points: ${name(fair)}`, async () => {
    const none = await told(fair), some = await told(fair, { units: [null, 20, null, null, null, null] }), all = await told(fair, { units: each(PLAN.comfort.units.most) }), at = (t: Told, zone: number) => t.comfort.restrooms!.zones[zone]!;
    for (const zone of [1, 2]) expect(at(some, zone).weekend).toBeLessThan(at(none, zone).weekend);
    expect(some.comfort.restrooms!.left).toBeLessThan(none.comfort.restrooms!.left); expect(all.comfort.restrooms!.left).toBeLessThan(1);
    // The zones need nowhere near so many. The most there can be score lower than what an idea of the page adds up to in every zone.
    const enough = await told(fair, { units: [0, 30, 30, 20, 0, 20] });
    expect(all.season.satisfaction).toBeLessThan(enough.season.satisfaction); expect(all.season.money).toBeLessThan(enough.season.money);
  });
  for (const fair of OLD) it(`keeps the buildings clean with attendants, until more of them do nothing: ${name(fair)}`, async () => {
    const at = async (n: number) => told(fair, { attendants: { week: n, weekend: n } }), [none, few, his, more, most] = await Promise.all([at(-30), at(-10), told(fair), at(20), at(30)] as const), clean = (t: Told): number => t.comfort.restrooms!.condition.all;
    expect(clean(none)).toBeLessThan(clean(few)); expect(clean(few)).toBeLessThan(clean(his)); expect(clean(his)).toBeLessThan(clean(more));
    expect(few.season.satisfaction).toBeLessThan(his.season.satisfaction); expect(more.season.satisfaction).toBeGreaterThan(his.season.satisfaction);
    expect(most.season.satisfaction).toBeCloseTo(more.season.satisfaction, 2); expect(none.comfort.restrooms!.left).toBeCloseTo(his.comfort.restrooms!.left, 0);
  });
  it('reads the waits by zone and hour, and the condition for the whole fair', async () => {
    const { runs, comfort: { restrooms } } = await told(STANDARD), day = (r: SeasonRun, d: number) => r.season.days[d]!.grounds!.restrooms!;
    expect(restrooms!.zones[1]!.weekend).toBeCloseTo(mean(runs.flatMap((r) => [3, 4, 10, 11].map((d) => Math.max(...day(r, d).waits[1]!)))), 9); expect(restrooms!.zones[1]!.week).toBeCloseTo(mean(runs.flatMap((r) => [0, 1, 2, 5, 6, 7, 8, 9].map((d) => Math.max(...day(r, d).waits[1]!)))), 9);
    const { day: at, hour, minutes } = restrooms!.zones[1]!.peak; expect(minutes).toBeCloseTo(mean(runs.map((r) => day(r, at).waits[1]![hour]!)), 9); expect(at).toBe(10);
    expect(restrooms!.zones[restrooms!.worst]!.weekend).toBe(Math.max(...restrooms!.zones.map((z) => z.weekend)));
    expect(restrooms!.condition.low).toEqual({ day: 10, clean: expect.closeTo(mean(runs.map((r) => day(r, 10).condition)), 9) });
    expect(comfortSeason([await playSeason(settings({ start: 'today' }), {}, RULES_BEFORE_TODAYS_GROUNDS)]).restrooms).toBeNull();
  });
  it('is told in full', () => {
    const facts = comfortFacts(openFair(settings())), today = comfortFacts(openFair(settings({ start: 'today' }))), without = comfortFacts(openFair(settings({ start: 'today' }), RULES_BEFORE_TODAYS_GROUNDS));
    expect(facts.buildings!.map(buildingsText)).toEqual(['2 of 3 restroom buildings open', 'No restroom building', 'No restroom building', '2 of 3 restroom buildings open', '10 of 15 restroom buildings open', '1 of 2 restroom buildings open']);
    expect(today.buildings!.map(buildingsText)[4]).toBe('15 of 15 restroom buildings open'); expect(restroomLines(today)[0]).toMatch(/^A portable unit costs/);
    expect(without).toMatchObject({ buildings: null, open: 23, all: 23 }); expect(noRestroomsText(without)).toBe('All 23 restroom buildings of this fair are open. The game counts no restroom lines here, so there are no units to rent and no attendants to set.');
    expect(restroomLines(facts).slice(0, 3)).toEqual([
      "8 of the fair's 23 restroom buildings are closed. Reopening one is work for a winter.",
      'A portable unit costs $600 for the season. In each zone at least one in 20 has to be an accessible unit, at $950. Those are counted in your number.',
      'A unit serves about 20 visits an hour, and a restroom building about 432. Guests like a clean building better than any unit, so more units than the lines need cost points as well as money.',
    ]);
    const policy = policyFor(settings({ plan: { comfort: { units: [5, 25, null, null, null, null] } } }), openFair(settings()));
    expect(unitBill(policy)).toEqual({ units: 30, accessible: 3, rent: 27 * 600 + 3 * 950 }); expect(unitsText(unitBill(policy))).toBe('30 units, 3 of them accessible: $19,050 for the season.'); expect(unitsText({ units: 0, accessible: 0, rent: 0 })).toBe('No portable units.');
    expect(attendantLines()[0]).toContain('An attendant costs $90 a day.'); expect(attendantsText(31, attendantPay(31))).toBe('$2,802 a day.'); expect(attendantsText(0, 0)).toContain('Nobody cleans');
    expect([0, 2.9, 3, 7.9, 8].map(waitMark)).toEqual(['short', 'short', 'some', 'some', 'long']);
    expect(waitCells({ week: 0.2, weekend: 8.6, peak: { day: 10, hour: 4, minutes: 13.5 } }).map((c) => [c.text, c.when])).toEqual([['No wait', ''], ['9 min', ''], ['14 min', 'Sat 11, 1 PM']]);
    expect([heldAttendants(-99, 30), heldAttendants(99, 30), heldAttendants(-30, 12)]).toEqual([-30, 60, -12]);
  });
});

describe('the forecast of comfort', () => {
  for (const fair of FAIRS) it(`has the bill as the books have it, and what the heat did: ${name(fair)}`, async () => {
    const { runs, comfort, hot } = await told(fair, OWN), { bill } = comfort, books = (k: 'cooling' | 'restrooms'): number => mean(runs.map((r) => r.season.costs[k])), stations = total(filled({ comfort: OWN }, pricesFor(settings(fair))).comfort.stations);
    expect(bill.all).toBeCloseTo(books('cooling') + books('restrooms'), 6); expect(bill.setup).toBe(stations * T.cooling.setup); expect(bill.running).toBeCloseTo((hot.length / 12) * stations * T.cooling.dailyCost, 6);
    // At today's fair he has 20 units on the Midway and five in Kids' Rides and Park too, and nine attendants more at weekends.
    const [units, people] = fair.start === 'rundown' ? [12_350, 8 * 30 + 4 * 31] : [12_350 + 12_350 + 3_350, 8 * 46 + 4 * 56]; expect(bill.units).toBe(units); expect(bill.attendants).toBeCloseTo(people * 11.3 * 8, 6);
    expect(comfort.hot).toMatchObject({ days: hot.length, seasons: 12, least: 0, most: 6 }); expect(comfort.help).toBeCloseTo(total(hot.map((d) => d.heatEvents)) / 12, 9);
  });
  it("is told beside the manager's", async () => {
    const mine = await told(STANDARD, OWN), theirs = await told(STANDARD), lines = comfortLines(mine, theirs, true), now = fullComfort(OWN, pricesFor(settings()).comfort);
    expect(lines.map((l) => l.label)).toEqual(['Hot days in a season', 'How long a guest stays on a hot day', 'Points off for the heat on a hot day', 'Guests who needed help in the heat', 'Longest restroom wait at weekends', 'Guests who go home over restroom lines', 'How clean the restrooms are', 'Guest satisfaction', 'Money before the loan payment']);
    expect(lines[0]).toEqual({ label: 'Hot days in a season', text: 'about 2.5', note: 'From none to 6 in the forecast seasons.' }); expect(lines[2]!.note).toMatch(/^With the manager's comfort plan: \d\.\d points\.$/);
    expect(comfortLines(theirs, theirs, false).every((l) => !l.note.includes('manager'))).toBe(true); const today = await told({ start: 'today', level: 'standard' }); expect(comfortLines(today, today, false)).toHaveLength(9);
    expect(comfortBill(mine.comfort.bill, theirs.comfort.bill, now, true).map((l) => l.label)).toEqual(['Setting up the stations', 'Running the stations', 'Portable units', 'Restroom attendants', 'All of it']); expect(comfortBill(today.comfort.bill, today.comfort.bill, now, false)).toHaveLength(5);
    expect(hotDaysLine(mine.comfort)).toBe('The 12 forecast seasons had 30 hot days between them, from none to 6 in a season.'); expect(conditionLine(mine.comfort.restrooms!)).toMatch(/at about \d+ of 100 on weekdays and about \d+ of 100 on weekend days/);
    expect([3.78, 3.99, 1].map(hoursText)).toEqual(['about 3 hours 45 minutes', 'about 4 hours', 'about 1 hour']);
    expect(comfortNote(mine.season, 'balanced')).toMatch(/Over the years a number you set stays as it is\./);
  });
  it('holds what is set in each of the six seasons', async () => {
    const s = settings(), managers = pricesFor(s), { runs } = await told(STANDARD, OWN), { follow } = await import('../../../src/plan/years.ts'), course = await follow(runs[0]!, ownParts(filled({ comfort: OWN }, managers), managers));
    expect(course.seasons.length).toBeGreaterThan(1); for (const season of course.seasons) expect(season.costs.restrooms).toBeCloseTo(12_350 + (8 * 30 + 4 * 31) * 11.3 * 8, 6);
  });
  it('tells about two to four changes, none of them the plan as it stands', async () => {
    for (const fair of FAIRS) {
      const now = await told(fair), at = pricesFor(settings(fair)).comfort, ideas = comfortIdeas(at, now.comfort.restrooms);
      expect(ideas.map((i) => i.id)).toEqual(['every', 'none', 'units', 'attendants']);
      for (const idea of ideas) {
        expect(idea.comfort).not.toEqual(at); const { title, lines } = comfortIdeaText(idea, await told(fair, idea.comfort), now);
        expect(title).not.toBe(''); expect(lines).toHaveLength(2); expect(lines.join(' ')).not.toMatch(/undefined|NaN/); expect(lines[0]).toMatch(/visitors and about .* Satisfaction: /);
      }
    }
    const { restrooms } = (await told(STANDARD)).comfort, full = { stations: each(1), daily: false, units: each(60), attendants: { week: 0, weekend: 60 } }; expect(comfortIdeas(full, restrooms).map((i) => i.id)).toEqual(['none']);
    expect(comfortIdeas({ ...full, units: each(50) }, restrooms)[1]).toMatchObject({ id: 'units', more: 10 });
  });
});

describe('what the season page and the day reports say', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("names the plan when it is the player's own", () => {
    expect(planLine({ comfort: OWN }, 'balanced')).toBe('Your choices: comfort (cooling stations set in 2 zones, portable restroom units set in 1 zone, 1 more restroom attendant at weekends). The balanced manager decides the rest.');
    expect(planLine({ comfort: { daily: true, attendants: { week: -5 } } }, 'balanced')).toContain('comfort (cooling every day, 5 fewer restroom attendants on weekdays)'); expect(planLine({ comfort: {} }, 'balanced')).toBeNull();
  });
  it("tells of the heat and the lines with the day's own figures, at both fairs and every level", async () => {
    fakePage();
    for (const fair of FAIRS) {
      const { hot, other } = await told(fair);
      for (const d of [...hot, ...other]) {
        const lines = dayComfortLines(d); expect(lines).toHaveLength(Number(d.weather === 'hot') + 1); expect(lines.join(' ')).not.toMatch(/undefined|NaN|Infinity/);
        if (d.weather === 'hot') { expect(lines[0]).toMatch(/^It was a hot day\. .*Guests who needed help in the heat: (hardly any|about \d+)\. Cooling cost \$[\d,]+\. The day's score lost \d\.\d points? for the heat\.$/); expect(lines[0]).toContain('went home early'); }
        { const longest = Math.max(...d.grounds!.restrooms!.waits.flat()); expect(lines.at(-1)!.startsWith('No long lines')).toBe(longest < 3); if (longest >= 3) expect(lines.at(-1)).toContain(`about ${Math.round(longest)} minutes`); }
      }
    }
    const days: PlayedDay[] = [], run = await playSeason(settings({ plan: { comfort: OWN } }), { onDay: (d) => days.push(d) });
    expect(dayReport(days[3]!).textContent).toContain(dayComfortLines(days[3]!.result).at(-1)!); expect(seasonSummary(run).textContent).toContain(seasonComfortLine(run.season));
  });
  it('sums up the season', async () => {
    const { runs } = await told(STANDARD), none = runs.find((r) => r.season.days.every((d) => d.weather !== 'hot'))!, six = runs.find((r) => r.season.days.filter((d) => d.weather === 'hot').length === 6)!;
    expect(seasonComfortLine(none.season)).toMatch(/^No day was hot\. Cooling cost \$12,000\. Restroom units and attendants cost \$32,544\./); expect(seasonComfortLine(six.season)).toMatch(/^6 hot days\. Guests who needed help in the heat: about \d+\. Cooling cost \$36,000\./);
    const without = await playSeason(settings({ start: 'today', plan: { comfort: { stations: each(0) } } }), {}, RULES_BEFORE_TODAYS_GROUNDS); expect(seasonComfortLine(without.season)).not.toMatch(/cost|Restroom/);
  });
});

describe('the words of the tab', () => {
  it('have no em dash, no alarm, and say nothing of the trolley or of park and ride', async () => {
    const flat = (x: unknown): string[] => (typeof x === 'string' ? [x] : x !== null && typeof x === 'object' ? Object.values(x).flatMap(flat) : []), facts = comfortFacts(openFair(settings())), { comfort, hot } = await told(STANDARD);
    const all = [...flat(COMFORT_LABELS), ...coolingLines(facts), ...restroomLines(facts), ...attendantLines(), hotDaysLine(comfort), conditionLine(comfort.restrooms!), whoseComfort(true, 'units', 'balanced'), whoseComfort(false, 'stations', 'greedy'), ...hot.flatMap(dayComfortLines)];
    for (const text of all) { expect(text).not.toMatch(/\u2014|\bdear\b|undefined|NaN/i); expect(text).not.toMatch(/trolley|park and ride|danger|emergency|collapse|stroke|victim|toilet|trouble/i); }
  });
});

describe('the Comfort tab on its page', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  const open = async (search: string, forecasts = false) => {
    const page = fakePage(search);
    if (!forecasts) vi.stubGlobal('window', { setTimeout: () => 0 });
    await import('../../../src/plan/main.ts');
    if (forecasts) await vi.waitFor(() => { expect(document.body.dataset.all).toBeDefined(); }, { timeout: 60_000 });
    return { ...page, plan: () => readDay(page.kept.at(-1)!).settings.plan, press: (id: string, at: number) => page.get(id).all('button')[at]!.tell('click') };
  };
  it("sets each part by a press, keeps it in the address, and puts the manager's back", async () => {
    const { get, kept: addresses, plan, press } = await open('?seed=1&start=rundown&plan=g11&tab=comfort');
    // Two buttons to a zone, less and more. The attendants have four to a kind of day.
    await press('cool-zones', 1); await press('cool-zones', 2); expect(plan()).toEqual({ gatePrice: 11, comfort: { stations: [1, 0, null, null, null, null] } });
    await press('cool-runs', 1); await press('room-table', 5); await press('room-table', 5); await press('tend-days', 0); await press('tend-days', 6);
    expect(addresses.at(-1)).toBe('?seed=1&start=rundown&plan=g11-i10xxxx-j1-ux.x.10.x.x.x-ql5.1&tab=comfort');
    expect(get('room-all').textContent).toBe('10 units, 1 of them accessible: $6,350 for the season.'); expect(get('tend-days').textContent).toContain('$2,802 a day.manager 30'); expect(get('cool-whose').textContent).toBe('Your stations.');
    for (const id of ['com-run-link', 'run-link', 'com-grounds-link']) expect(readDay(`?${get(id).href.split('?')[1]!}`).settings.plan).toEqual(plan());
    await get('reset').tell('click'); expect(plan()).toEqual({ comfort: { stations: [1, 0, null, null, null, null], daily: true, units: [null, null, 10, null, null, null], attendants: { week: -5, weekend: 1 } } });
    for (let i = 0; i < 9; i++) await press('tend-days', 0); expect(plan()!.comfort!.attendants!.week).toBe(-30); expect(get('tend-days').textContent).toContain('Nobody cleans the restrooms');
    await get('com-reset').tell('click'); expect(addresses.at(-1)).toBe('?seed=1&start=rundown&tab=comfort'); expect(get('cool-whose').textContent).toBe("The balanced manager's stations.");
  });
  it('shows the forecast of the comfort in the address, zone by zone and in all', async () => {
    const { get } = await open(`?${planAddress(settings({ plan: { comfort: OWN } })).split('?')[1]!}&tab=comfort`, true), { comfort } = await told(STANDARD, OWN);
    expect(get('room-table').textContent).toContain(waitCells(comfort.restrooms!.zones[1]!)[1]!.text); expect(get('cool-hot').textContent).toBe(hotDaysLine(comfort)); expect(get('com-years').textContent).toContain('After six seasons with this comfort plan'); expect(get('com-idea-list').textContent).toContain('A cooling station in every zone.');
    for (const id of ['com-forecast', 'com-years', 'cool-hot', 'room-table', 'room-clean', 'com-bill-list', 'com-idea-list']) expect(get(id).attributes.get('aria-busy')).toBe('false');
  });
  it("offers units and attendants at today's fair too, counted from his own there", async () => {
    const { get, press, plan } = await open('?seed=1&start=today&plan=i0xxxxx-ux.25.x.x.x.x-q0.1&tab=comfort'), own = { stations: [0, null, null, null, null, null], units: [null, 25, null, null, null, null] };
    expect(get('room-table').hidden).toBe(false); expect(get('com-attendants').hidden).toBe(false); expect(get('room-table').textContent).toContain('15 of 15 restroom buildings open'); expect(get('tend-days').textContent).toContain('manager 55');
    expect(get('room-all').textContent).toBe('50 units, 4 of them accessible: $31,400 for the season.'); expect(readDay(`?${get('com-run-link').href.split('?')[1]!}`).settings.plan).toEqual({ comfort: { ...own, attendants: { weekend: 1 } } });
    for (let i = 0; i < 12; i++) await press('tend-days', 0); expect(plan()!.comfort!.attendants).toEqual({ week: -46, weekend: 1 }); expect(get('tend-days').textContent).toContain('Nobody cleans the restrooms');
  });
});
