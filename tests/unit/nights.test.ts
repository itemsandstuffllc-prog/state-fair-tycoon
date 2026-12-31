import { describe, expect, it } from 'vitest';
import type { NightFind, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { beforeMorning, dayCosts, dayIncome, nightNotes, openingLine, seasonCosts, total } from '../../src/day-report.ts';
import { COST_LABELS, LAST_NIGHT, LEVEL_LINES, MORNING_COST_LABEL, NOTHING_FOUND, QUIET_NIGHT, ZONE_LABELS, foundText, morningBillText, shortText } from '../../src/labels.ts';
import { pricesOf } from '../../src/plan/plan.ts';
import { openFair, playSeason, policyFor } from '../../src/season-run.ts';
import type { Found, PlayedDay, SeasonRun } from '../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../src/settings.ts';
import type { Settings } from '../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
/** The manager's own fair with half his night officers, or with none. */
const thin = (seed: number, share: number, start: StartKind = 'rundown'): Settings => { const s = settings({ seed, start }), { night } = pricesOf(policyFor(s, openFair(s))).security; return { ...s, plan: { security: { night: night.map((n) => Math.round(n * share)) } } }; };
async function played(s: Settings): Promise<{ run: SeasonRun; days: PlayedDay[] }> { const days: PlayedDay[] = []; return { run: await playSeason(s, { onDay: (d) => days.push(d) }), days }; }
const SEASONS = await Promise.all((['rundown', 'today'] as const).flatMap((start) => [1, 2, 3, 4].flatMap((seed) => [0, 0.5, 1].map((share) => played(thin(seed, share, start))))));
const DAYS = SEASONS.flatMap((s) => s.days), LAST = T.calendar.seasonDays - 1;

describe('what a morning found, in words', () => {
  const find = (zone: number, more: Partial<Found>): Found => ({ zone, kind: 'stand', cost: 12_000.4, shut: false, ...more });
  it('tells of a stand, damage and a mess with the zone\'s own name and the amount', () => {
    expect(foundText(find(1, {}))).toBe('Overnight a stand on Food Row was broken into. The fair pays $12,000 of the loss, and its owner is less sure to come back.');
    expect(foundText(find(2, { kind: 'damage', cost: 23_000, what: 'ride', where: 0, shut: true }))).toBe('Overnight a ride on the Midway was damaged. Repairs cost $23,000, and it stays closed until a crew has fixed it.');
    expect(foundText(find(0, { kind: 'damage', cost: 23_000, what: 'building', where: 0, shut: true }))).toBe('Overnight a restroom at the Gate Plaza was damaged. Repairs cost $23,000, and it stays closed until a crew has fixed it.');
    expect(foundText(find(0, { kind: 'mess', cost: 4_000 }))).toBe('Overnight the Gate Plaza was left in a mess. Cleaners are on it, and it costs $4,000.');
  });
  it('says that something stays closed only where a crew has to fix it', () => {
    expect(foundText(find(1, { kind: 'damage', cost: 12_326, what: 'building', where: 0 }))).toBe('Overnight a building on Food Row was damaged. Repairs cost $12,326.');
    expect(foundText(find(2, { kind: 'damage', cost: 12_326, what: 'ride', where: 0 }))).toBe('Overnight a ride on the Midway was damaged. Repairs cost $12,326.');
  });
  it('reads well in every zone', () => {
    const told = ZONE_LABELS.map((_, zone) => foundText(find(zone, {})).split(' was ')[0]);
    expect(told).toEqual(['Overnight a stand at the Gate Plaza', 'Overnight a stand on Food Row', 'Overnight a stand on the Midway', "Overnight a stand in Kids' Rides and Park", 'Overnight a stand in Barns and Exhibits', 'Overnight a stand in the Concert Hall']);
    ZONE_LABELS.forEach((name, zone) => { for (const kind of ['stand', 'damage', 'mess'] as const) { const text = foundText(find(zone, { kind, shut: true, what: 'building', cost: 33_999 })); expect(text).toContain(name); expect(text).toMatch(/^[A-Z][^\u2014\u2013;:]*\.$/); expect(text.length).toBeLessThan(150); } });
  });
});

describe('what the grounds say of a night, on its morning and in the day report', () => {
  it('is told plainly, by what happened and when', () => {
    expect(QUIET_NIGHT).toBe('A quiet night. Everything is where it was.');
    expect(MORNING_COST_LABEL).toBe('Found this morning, from the night before');
    expect(morningBillText(17_212.6)).toBe('Day costs here include $17,213 for what was found this morning. It belongs to the night before, so the season page has it under the day before.');
    for (const zones of [[1], [0.7, 0.7], [0.6, 0.65, 0.75], [0.4, 1, 1], ZONE_LABELS.map(() => 1)]) for (const found of [[], [0], [2, 0]]) for (const quiet of found.length > 0 ? [false] : [false, true]) expect(shortText(zones.map((share, zone) => ({ zone, share })), quiet, found)).toMatch(/^[A-Z][^\u2014\u2013;:]*\.$/);
    for (const line of Object.values(LEVEL_LINES)) expect(line).toMatch(/^[A-Z][^\u2014\u2013;:]*\.$/);
    for (const text of [QUIET_NIGHT, NOTHING_FOUND, LAST_NIGHT, morningBillText(33_999)]) { expect(text).toMatch(/^[A-Z][^\u2014\u2013;:]*\.$/); expect(text.length).toBeLessThan(150); }
    // A mess is no theft and no damage, so the words for the bill name neither.
    expect(`${MORNING_COST_LABEL} ${morningBillText(1)}`).not.toMatch(/theft|damage|stolen|broken/i);
  });
});

describe('what the season page tells of the nights', () => {
  it('puts what was found the next morning under Night, and adds nothing to a quiet one', () => {
    expect(DAYS.some((d) => d.found.length === 0)).toBe(true); expect(DAYS.some((d) => d.found.length === 2)).toBe(true);
    for (const d of DAYS) {
      const quiet = { ...d, found: [] }, finds: NightFind[] = d.result.overnight!.finds;
      expect(d.found.map(({ shut: _, ...f }) => f)).toEqual(finds);
      // With a find to follow, a calm evening is said to have been calm before closing, so that the two do not read as a contradiction.
      const evening = nightNotes(quiet).map((note) => (d.found.length > 0 && note === 'No trouble.' ? 'No trouble before closing.' : note));
      expect(nightNotes(d)).toEqual([...evening, ...d.found.map(foundText)]);
      expect(nightNotes(quiet).join(' ')).not.toContain('vernight');
    }
  });
  it('never says flatly that there was no trouble on a night whose morning found something', () => {
    let calmWithFind = 0;
    for (const d of DAYS) {
      const notes = nightNotes(d), calm = d.result.incidents.length === 0;
      if (d.found.length > 0) { expect(notes).not.toContain('No trouble.'); expect(notes.includes('No trouble before closing.')).toBe(calm); if (calm) calmWithFind++; }
      else expect(notes.includes('No trouble.')).toBe(calm);
    }
    expect(calmWithFind).toBeGreaterThan(0);
  });
  it('says a thing stays closed exactly when it is on the simulation\'s list the next morning', () => {
    let shut = 0, open = 0;
    for (const { run, days } of SEASONS) for (const d of days) {
      const on = run.season.shakedown!.faults.filter((f) => f.overnight && f.day === d.result.day + 1), said = d.found.filter((f) => f.shut);
      expect(said.length).toBe(on.length); expect(said.map((f) => f.what === 'ride')).toEqual(on.map((f) => f.kind === 'ride'));
      if (d.result.day === LAST) expect(said).toEqual([]);
      shut += said.length; open += d.found.filter((f) => f.kind === 'damage' && !f.shut).length;
    }
    expect(shut).toBeGreaterThan(10); expect(open).toBeGreaterThan(0);
  });
  it('has the bills among the day\'s costs, so that a row still adds up to its net', () => {
    for (const { result } of DAYS) {
      const line = dayCosts(result).find((l) => l.label === 'Theft and damage after closing')!;
      expect(line.amount).toBeCloseTo(total(result.overnight!.finds.map((f) => ({ label: '', amount: f.cost }))), 6);
      expect(total(dayIncome(result)) - total(dayCosts(result))).toBeCloseTo(result.contribution, 4);
    }
  });
  it('gives them a line of their own in the season\'s books, and the total stays', () => {
    for (const { run: { season } } of SEASONS) {
      const lines = seasonCosts(season), of = (label: string): number => lines.find((l) => l.label === label)!.amount, all = Object.values(season.costs).reduce((a, b) => a + b, 0);
      expect(of('Theft and damage after closing')).toBe(season.nights!.cost);
      expect(of(COST_LABELS.incidents)).toBeCloseTo(season.costs.incidents - season.nights!.cost, 6);
      expect(total(lines)).toBeCloseTo(all, 4);
    }
  });
  it('keeps damage of the nights out of the line on opening week', () => {
    let some = 0;
    for (const { run: { season } } of SEASONS) {
      const week = season.shakedown!, own = week.faults.filter((f) => !f.overnight), met = own.filter((f) => f.shown || f.known), night = week.faults.filter((f) => f.overnight && f.kind === 'water');
      expect(openingLine(week)).toContain(`${met.length} things turned up`);
      const paid = season.costs.shakedown! - night.reduce((sum, f) => sum + f.cost, 0);
      expect(openingLine(week)).toContain(`cost $${Math.round(paid).toLocaleString('en-US')}.`);
      some += night.length;
    }
    expect(some).toBeGreaterThan(0);
  });
  it('calls what a day after opening week pays for the list by its name', () => {
    const late = DAYS.filter((d) => d.result.day >= T.shakedown.monday && (d.result.shakedown?.cost ?? 0) > 0);
    expect(late.length).toBeGreaterThan(0);
    for (const { result } of late) { const labels = dayCosts(result).filter((l) => l.amount > 0).map((l) => l.label); expect(labels).toContain('Portable restrooms'); expect(labels).not.toContain('Opening week repairs'); }
  });
});

describe('a day before its next morning', () => {
  it('has no trace of what will be found, in its books or its notes', () => {
    for (const { result } of DAYS) {
      const evening = beforeMorning(result);
      expect(evening).not.toHaveProperty('overnight');
      expect(evening.contribution).toBeCloseTo(result.contribution + result.overnight!.finds.reduce((sum, f) => sum + f.cost, 0), 6);
      expect({ ...evening, contribution: 0 }).toEqual({ ...result, overnight: undefined, contribution: 0 });
      expect(total(dayIncome(evening)) - total(dayCosts(evening))).toBeCloseTo(evening.contribution, 4);
    }
  });
});
