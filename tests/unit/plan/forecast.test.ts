import { describe, expect, it } from 'vitest';
import { overCharge } from '@sim/core/overcharge.ts';
import { beginSeason, openDay } from '@sim/core/season.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { INCIDENT_LABELS, PLAN_LABELS, aboutText, busLine, changeText, floorLine, forecastLines, forecastNote, fullDaysText, ideaText, ticketLine, worthLine, worthText } from '../../../src/labels.ts';
import { busBill, busLot, gateWorth, otherTickets, parkingSpaces, scaleOf } from '../../../src/plan/facts.ts';
import { forecast, forecastSeeds, ideasFor, inSlices } from '../../../src/plan/forecast.ts';
import type { Forecast } from '../../../src/plan/forecast.ts';
import { PLAN, pricesOf } from '../../../src/plan/plan.ts';
import type { Prices } from '../../../src/plan/plan.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const SATURDAY = PLAN.ideas.saturdays[0]!;
const STARTS = ['rundown', 'today'] as const;

describe('the forecast', () => {
  it('never plays the player\'s own seed, and always as many seasons', () => {
    for (const own of [1, ...PLAN.forecast.seeds]) {
      const seeds = forecastSeeds(own);
      expect(seeds).not.toContain(own);
      expect(new Set(seeds).size).toBe(PLAN.forecast.played);
    }
  });
  it('is the average of those seasons', async () => {
    const own = PLAN.forecast.seeds[0]!, s = settings({ seed: own }), prices = pricesFor(s), runs = await Promise.all(forecastSeeds(own).map((seed) => playSeason({ ...s, seed, plan: prices })));
    const mean = (of: (r: (typeof runs)[number]) => number): number => runs.reduce((sum, r) => sum + of(r), 0) / runs.length, told = await forecast(s, prices);
    expect(told.visitors).toBeCloseTo(mean((r) => r.season.visitors), 4);
    expect(told.money).toBeCloseTo(mean((r) => r.season.net), 4);
    expect(told.satisfaction).toBeCloseTo(mean((r) => r.season.satisfaction), 8);
    expect(told.name).toBeCloseTo(mean((r) => r.reputationAfter), 10);
    expect(told.fullDays).toBeCloseTo(mean((r) => r.season.days.filter((d) => d.capUsed >= 1).length), 8);
  });
  it('gives the same figures for the same plan every time', async () => {
    const s = settings(), prices = { ...pricesFor(s), gatePrice: 12.5 };
    expect(await forecast(s, prices)).toStrictEqual(await forecast(s, prices, inSlices(0)));
  });
  it('says nothing of the season to come: two fairs with the same prices are told the same', async () => {
    const prices = pricesFor(settings());
    expect(await forecast(settings({ seed: 1 }), prices)).toStrictEqual(await forecast(settings({ seed: 10 }), prices));
  });
  for (const start of STARTS) it(`has fewer visitors for a dearer gate and more for a bus lot on a Saturday: ${start}`, async () => {
    const s = settings({ start }), prices = pricesFor(s), now = await forecast(s, prices);
    let before = now.visitors;
    for (const more of [0.5, 2, 5]) { const { visitors } = await forecast(s, { ...prices, gatePrice: prices.gatePrice + more }); expect(visitors).toBeLessThan(before); before = visitors; }
    expect((await forecast(s, { ...prices, parkAndRide: prices.parkAndRide.map((n, d) => (d === SATURDAY ? n + 1 : n)) })).visitors).toBeGreaterThan(now.visitors);
  });
  for (const start of STARTS) it(`never has happier guests or a better name for a dearer gate than the manager's: ${start}`, async () => {
    const s = settings({ start }), prices = pricesFor(s), now = await forecast(s, prices);
    for (const gatePrice of [prices.gatePrice + 0.5, prices.gatePrice * 1.25, prices.gatePrice + 5, PLAN.steps.gatePrice.most]) {
      const dearer = await forecast(s, { ...prices, gatePrice });
      expect(dearer.satisfaction, String(gatePrice)).toBeLessThan(now.satisfaction);
      expect(dearer.name, String(gatePrice)).toBeLessThanOrEqual(now.name);
    }
    if (start === 'today') expect((await forecast(s, { ...prices, gatePrice: prices.gatePrice * 1.25 })).name).toBeLessThan(now.name);
  });
  it('stops when it is told to, and gives way to the page in between', async () => {
    const stop = new AbortController(), s = settings();
    let days = 0;
    await expect(forecast(s, pricesFor(s), async () => { if (++days === 5) stop.abort(); }, stop.signal)).rejects.toThrow();
    expect(days).toBe(5);
    let clock = 0, let_go = 0;
    const pause = inSlices(8, () => clock);
    for (let i = 0; i < 20; i++) { clock += 3; const at = pause(); let done = false; void at.then(() => { done = true; }); await Promise.resolve(); await Promise.resolve(); if (!done) let_go++; await at; }
    expect(let_go).toBe(6);
  });
});

describe('the words of the forecast', () => {
  const now: Forecast = { visitors: 577_019, money: 102_773, least: -520_000, most: 610_000, satisfaction: 57.3, name: 0.986, fullDays: 0 }, dearer: Forecast = { visitors: 567_800, money: 144_100, least: -480_000, most: 650_000, satisfaction: 53.8, name: 0.924, fullDays: 2.6 };
  it('always say about, in round numbers', () => {
    expect(aboutText(577_019, 'visitors')).toBe('about 580,000');
    expect(aboutText(-441_265, 'money')).toBe('about -$440,000');
    expect(changeText(-9_219, 'visitors')).toBe('about 9,000 fewer visitors');
    expect(changeText(41_327, 'money')).toBe('about $40,000 more');
    expect(changeText(300, 'visitors')).toBeNull();
    expect(fullDaysText(0)).toBe('None'); expect(fullDaysText(0.2)).toBe('Hardly ever'); expect(fullDaysText(2.6)).toBe('about 3 of 12');
  });
  it('set the plan beside the manager\'s', () => {
    expect(forecastLines(dearer, now, true).map((l) => l.note)).toEqual(["About 9,000 fewer visitors than with the manager's prices.", "About $40,000 more than with the manager's prices.", "About 3 points lower than with the manager's prices.", "About 7 points lower than with the manager's prices.", "About 3 days more than with the manager's prices."]);
    expect(forecastLines(now, now, false).map((l) => l.note)).toEqual(['', '', '', '', '']);
    expect(forecastLines(now, now, true)[0]!.note).toBe("About the same as with the manager's prices.");
    expect(forecastLines(now, now, true).slice(2, 4).map((l) => l.note)).toEqual(["The same as with the manager's prices.", "The same as with the manager's prices."]);
    expect(forecastLines(now, dearer, true).slice(2, 4).map((l) => l.note)).toEqual(["About 3 points higher than with the manager's prices.", "About 7 points higher than with the manager's prices."]);
  });
  it('give the guests\' score out of 100 and the name as a percent', () => {
    expect(forecastLines(now, now, false).slice(2, 4)).toEqual([{ label: 'Guest satisfaction', text: 'about 57 of 100', note: '' }, { label: "The fair's name after the season", text: 'about 99%', note: '' }]);
  });
  it('say why a name does not fall, at the simulation\'s own floor and only with a score that would take it lower', () => {
    const { min, perPoint } = T.reputation, holds = T.satisfaction.reference + (min - 1) / perPoint, low = { ...now, name: min, satisfaction: holds - 1 };
    const said = 'A name cannot fall below 80%, so a score this low keeps guests away next season instead.';
    expect(floorLine(low)).toBe(said);
    expect(forecastLines(low, low, false)[3]!.note).toBe(said);
    expect(forecastLines(low, low, true)[3]!.note).toBe(`The same as with the manager's prices. ${said}`);
    expect(floorLine({ ...low, satisfaction: holds + 1 })).toBeNull();
    expect(floorLine({ ...low, name: min + 0.02 })).toBeNull();
  });
  it('say that orders are not counted, and only when there are some', () => {
    expect(forecastNote(now, 'balanced', true)).toBe(`${forecastNote(now, 'balanced')} Your orders on the grounds are not counted.`);
    expect(forecastNote(now, 'balanced', false)).toBe(forecastNote(now, 'balanced'));
    expect(forecastNote(now, 'balanced')).not.toMatch(/orders/);
  });
  it('say where they come from, and name no fault', () => {
    const said = [forecastNote(now, 'balanced'), ...ideasFor(pricesFor(settings())).map((i) => ideaText(i, dearer, now).text)].join(' ');
    expect(said).toContain('12 other seasons');
    expect(said).toContain('from about -$520,000 to about $610,000');
    expect(said.toLowerCase()).not.toMatch(new RegExp(['fault', 'broken', 'shut', 'fix', ...Object.values(INCIDENT_LABELS)].join('|')));
  });
});

describe('the changes the page tells about', () => {
  it('are worked out from the plan as it stands', () => {
    const prices = pricesFor(settings()), ideas = ideasFor(prices);
    expect(ideas.map((i) => i.id)).toEqual(['gateUp', 'parking', 'freeParking', 'saturday']);
    expect(ideas[0]!.prices).toEqual({ ...prices, gatePrice: 12.5 });
    expect(ideas[3]!.prices.parkAndRide[SATURDAY]).toBe(prices.parkAndRide[SATURDAY]! + 1);
  });
  it('leave out what would change nothing or cannot be', () => {
    const prices = pricesFor(settings()), full = Array(12).fill(PLAN.lots);
    expect(ideasFor({ ...prices, parkingPrice: 12 }).map((i) => i.id)).not.toContain('parking');
    expect(ideasFor({ ...prices, parkingPrice: 0, parkAndRide: full, gatePrice: PLAN.steps.gatePrice.most }).map((i) => i.id)).toEqual(['parking']);
  });
});

describe('the scale under the gate price', () => {
  for (const start of STARTS) it(`follows the simulation's own worth of the gate: ${start}`, () => {
    for (const seed of [1, 7, 12]) {
      const s = settings({ seed, start }), opening = openFair(s), policy = policyFor(s, opening), worth = gateWorth(opening, policy);
      // What the simulation itself opens day one with.
      expect(openDay(opening, policy, beginSeason(opening, policy)).inputs.fairGate).toBeCloseTo(worth, 10);
      expect(scaleOf(worth, worth)).toMatchObject({ deal: 'about', costs: false, at: 0.5 });
      expect(scaleOf(worth * 0.8, worth)).toMatchObject({ deal: 'good', costs: false });
      expect(scaleOf(worth * 1.2, worth)).toMatchObject({ deal: 'over', costs: true });
      expect(scaleOf(worth * 1.02, worth)).toMatchObject({ deal: 'about', costs: true });
      expect(scaleOf(worth * 9, worth).at).toBe(1);
      const marks = [0.6, 0.9, 1, 1.1, 1.4].map((x) => scaleOf(worth * x, worth).at);
      expect(marks).toEqual([...marks].sort((a, b) => a - b));
      for (const x of [0.9, 1.02, 1.2]) { const { deal, at, band } = scaleOf(worth * x, worth); expect(deal).toBe(at < band[0] ? 'good' : at > band[1] ? 'over' : 'about'); }
    }
  });
  it('says points are lost exactly when the simulation takes them', async () => {
    for (const gatePrice of [8, 9.5, 10, 10.5, 12]) {
      const s = settings({ plan: { gatePrice } }), opening = openFair(s), scale = scaleOf(gatePrice, gateWorth(opening, policyFor(s, opening))), { season } = await playSeason(s);
      expect(season.days[5]!.satisfactionLines.price < 0, String(gatePrice)).toBe(scale.costs);
      expect(/no points are lost/.test(worthLine(gatePrice, scale)), String(gatePrice)).toBe(!scale.costs);
    }
  });
  for (const start of STARTS) it(`warns of no later cost at the manager's own price: ${start}`, () => {
    const s = settings({ start }), opening = openFair(s), policy = policyFor(s, opening);
    expect(worthLine(policy.gatePrice, scaleOf(policy.gatePrice, gateWorth(opening, policy)))).not.toContain('seasons after');
  });
  for (const start of STARTS) it(`warns of a later cost only at a price the scale calls over, and the simulation's overcharging rule counts every one of those: ${start}`, async () => {
    const told = new Set<string>();
    for (const gatePrice of [8, 10, 10.5, 11, 12.5, 13, 13.5, 14, 17]) {
      const s = settings({ start, plan: { gatePrice } }), opening = openFair(s), worth = gateWorth(opening, policyFor(s, opening)), scale = scaleOf(gatePrice, worth), { season } = await playSeason(s);
      expect(worthLine(gatePrice, scale).includes('seasons after'), String(gatePrice)).toBe(scale.deal === 'over');
      if (scale.deal === 'over') { expect(overCharge(gatePrice, worth), String(gatePrice)).toBeGreaterThan(0); expect(season.overcharge, String(gatePrice)).toBeDefined(); }
      told.add(scale.deal);
    }
    expect(told).toEqual(new Set(['good', 'about', 'over']));
  });
  it('says so in these words, and inside the middle band only that a few points are lost', () => {
    const line = (price: number): string => worthLine(price, scaleOf(price, 10));
    expect(line(8)).toBe('At $8.00 it is a good deal, so more of them come and no points are lost.');
    expect(line(10)).toBe('At $10.00 it is about what this fair is worth to them, so no points are lost.');
    for (const price of [10.29, 10.31]) expect(line(price)).toBe(`At $${price} it is about what this fair is worth to them, but a little above it, so they take a few points off.`);
    expect(line(12.5)).toBe('At $12.50 it is more than this fair is worth to them, and they take points off for it. You may take in more this year, but fewer guests come, and it can cost the fair in the seasons after.');
  });
  it('tells the worth in dollars, by the simulation\'s own figure, whatever the player asks', () => {
    for (const start of STARTS) for (const seed of [1, 12]) {
      const told = [undefined, { gatePrice: 5 }, { gatePrice: 25, parkingPrice: 0 }].map((plan) => { const s = settings({ seed, start, ...(plan ? { plan } : {}) }), opening = openFair(s); return worthText(gateWorth(opening, policyFor(s, opening))); });
      const s = settings({ seed, start }), opening = openFair(s), policy = policyFor(s, opening), { fairGate } = openDay(opening, policy, beginSeason(opening, policy)).inputs;
      expect(new Set(told)).toEqual(new Set([`Guests think an adult ticket to this fair is worth about $${fairGate.toFixed(2)}.`]));
    }
    expect(worthText(10.041)).toBe('Guests think an adult ticket to this fair is worth about $10.04.');
  });
  it('shows the other tickets the simulation sells', () => {
    expect(otherTickets(T.prices.adultGate)).toEqual({ reduced: 10, ahead: 9 });
    expect(ticketLine(otherTickets(10))).toBe('Youth and seniors $7.69 · Bought ahead $6.92 · Under six free');
  });
});

describe('parking and buses', () => {
  for (const start of STARTS) it(`count the spaces the simulation parks guests in: ${start}`, () => {
    const s = settings({ start }), opening = openFair(s), policy = policyFor(s, opening), { carCap } = openDay(opening, policy, beginSeason(opening, policy)).now.access;
    expect(parkingSpaces(opening, policy) * T.access.turnover * T.access.guestsPerCar).toBeCloseTo(carCap, 6);
  });
  for (const start of STARTS) it(`cost what the simulation's books charge: ${start}`, async () => {
    const lots = [0, 1, 0, 3, 0, 0, 0, 0, 0, 0, 2, 0], s = settings({ start, plan: { parkAndRide: lots } }), bill = busBill(lots, openFair(s)), { season } = await playSeason(s);
    expect(bill).toEqual({ days: 3, lots: 6, cost: season.costs.buses });
    expect(busLine(bill, busLot(openFair(s)))).toBe('6 lot days: $123,000. Each lot costs $20,500 a day and brings up to 5,500 guests.');
  });
  it('say so when none run', () => { const fair = openFair(settings()); expect(busLine(busBill(Array(12).fill(0), fair), busLot(fair))).toMatch(/^No bus lots\. Each lot costs/); expect(PLAN_LABELS.off).toBe('Off'); });
});
