import { describe, expect, it } from 'vitest';
import type { DayState } from '@sim/core/day.ts';
import { advanceHour } from '@sim/core/day.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { DayController } from '../../../src/day/controller.ts';
import { effectWords, effectsOf } from '../../../src/day/weather-effects.ts';
import type { Effects } from '../../../src/day/weather-effects.ts';
import { DAY } from '../../../src/day/settings.ts';
import zones from '../../../src/day/zones.json';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
/** Plays a day to its end and keeps every state of it. */
function played(seed: number, d: number, start: Settings['start'] = 'today'): { day: DayController; states: DayState[] } {
  const states: DayState[] = [], day = new DayController({ ...DEFAULT_SETTINGS, seed, start }, (state, change) => { const next = advanceHour(state, change); states.push(next); return next; });
  day.open(d - 1); states.length = 0; states.push(day.state); day.goTo(14);
  return { day, states };
}
// Seed 10: hot on day 1, normal on day 4, rain on day 6, a storm from 14:00 to 19:00 on day 7.
const DAYS = [1, 4, 6, 7].map((d) => ({ d, ...played(10, d) })), OLD = { d: 1, ...played(10, 1, 'rundown') };

describe('the numbers of a zone', () => {
  it('add up over the zones to what the hour panel shows, in every hour', () => {
    for (const { day, d } of [...DAYS, OLD]) day.zones.forEach((list, h) => {
      const now = day.readings[h]!, before = day.readings[h - 1];
      expect(list).toHaveLength(6);
      expect(sum(list.map((z) => z.guests)), `guests, day ${d} hour ${h}`).toBeCloseTo(now.guests, 4);
      expect(sum(list.map((z) => z.money)), `money, day ${d} hour ${h}`).toBeCloseTo(now.income - (before?.income ?? 0), 3);
    });
  });
  it('add up at any moment of an hour too', () => {
    const day = new DayController({ ...DEFAULT_SETTINGS, seed: 10, start: 'today' });
    day.goTo(4.4);
    const list = [0, 1, 2, 3, 4, 5].map((z) => day.zoneShown(z)!);
    expect(sum(list.map((z) => z.guests))).toBeCloseTo(day.shown!.guests, 4);
    expect(sum(list.map((z) => z.money))).toBeCloseTo(day.shown!.income - day.readings[3]!.income, 3);
    day.again();
    expect(day.zoneShown(2)).toBeNull();
  });
  it("are the simulation's for that zone and hour: its people, its litter, its room, its mood and its lines", () => {
    for (const { day, states } of [...DAYS, OLD]) day.zones.forEach((list, h) => {
      const { now, inputs } = states[h + 1]!, crowd = day.crowds[h]!;
      list.forEach((z, i) => {
        expect(z.guests).toBeCloseTo(sum(crowd.zones[i]!), 6);
        expect(z.mood).toBe(day.readings[h]!.moods?.[i] ?? null);
        const litter = z.hurts.find((q) => q.kind === 'litter'), tight = z.hurts.find((q) => q.kind === 'crowding');
        if (litter) expect(litter.share).toBe(now.litter[i]); else expect(now.litter[i]!).toBeLessThan(zones.comfort.litterShown);
        if (tight) expect(tight.share).toBeCloseTo((z.guests * (1 - crowd.resting[i]!)) / inputs.comfort[i]!, 6);
        if (z.line) expect(z.line.minutes).toBeGreaterThanOrEqual(DAY.lines.shortest);
      });
      // The longest line of the fair is the longest line of some zone.
      const top = day.readings[h]!.lines[0], mine = Math.max(0, ...list.map((z) => z.line?.minutes ?? 0));
      if (top) expect(mine).toBeCloseTo(top.minutes, 6); else expect(mine).toBe(0);
    });
  });
  it('puts the gate at the plaza, rides at the midway, and concerts at the hall', () => {
    const { day } = DAYS[1]!;
    expect(day.zones[1]![0]!.money).toBeGreaterThan(sum(day.zones[1]!.slice(1).map((z) => z.money)));
    const hall = day.zones.map((z) => z[5]!.money);
    if (sum(hall) > 0) expect(hall.indexOf(Math.max(...hall))).toBe(T.calendar.nightStart);
    for (const list of day.zones) for (const z of list) expect(z.money).toBeGreaterThanOrEqual(-1e-6);
  });
  it('names the heat on a hot day, the rain on a wet one, and neither on a normal one', () => {
    const [hot, normal, rain, storm] = DAYS.map(({ day }) => day.zones[6]!) as [typeof DAYS[0]['day']['zones'][0], typeof DAYS[0]['day']['zones'][0], typeof DAYS[0]['day']['zones'][0], typeof DAYS[0]['day']['zones'][0]];
    expect(hot[2]!.hurts.some((q) => q.kind === 'heat')).toBe(true);
    expect(rain[2]!.hurts.some((q) => q.kind === 'rain')).toBe(true);
    expect(rain[4]!.hurts.some((q) => q.kind === 'rain')).toBe(false);
    expect(rain[2]!.comfort).not.toBe('good');
    expect(storm[2]!.hurts.some((q) => q.kind === 'storm')).toBe(true);
    for (const z of normal) expect(z.hurts.some((q) => ['heat', 'rain', 'storm'].includes(q.kind))).toBe(false);
  });
});

describe('what the weather did, in a sentence with its number', () => {
  it('counts the guests as the simulation moves them', () => {
    const { day, states } = DAYS[3]!, h = day.crowds.findIndex((c) => c.storm), { moved } = day.crowds[h]!;
    expect(moved!.left).toBeCloseTo(sum(states[h]!.now.crowd) * T.weather.stormLeave, 4);
    expect(states[h + 1]!.now.hourlyCrowd[h]!).toBeCloseTo(sum(states[h]!.now.crowd) - moved!.left, 4);
    expect(moved!.indoors).toBeGreaterThan(100);
    const wet = DAYS[2]!.day.crowds[4]!, outdoors = sum(wet.zones.slice(0, 4).map(sum));
    expect(wet.moved!.indoors).toBeCloseTo((outdoors * T.weather.indoorShift.rain) / (1 - T.weather.indoorShift.rain), 3);
    const old = OLD.day.crowds[5]!;
    expect(old.moved!.shade).toBeCloseTo(sum(old.zones.map((row, z) => sum(row) * old.resting[z]!)), 3);
    expect(DAYS[1]!.day.crowds.every((c) => sum(Object.values(c.moved!)) === 0)).toBe(true);
  });
  it('finds more drinks sold in the heat and fewer in the rain, and nothing on a normal day', () => {
    const of = ({ day, states }: (typeof DAYS)[0], h: number): Effects | null => effectsOf(states[h]!, states[h + 1]!, day.crowds[h]!);
    expect(of(DAYS[0]!, 5)!.drinks).toBeGreaterThan(0);
    expect(of(DAYS[2]!, 5)!.drinks).toBeLessThan(0);
    expect(of(DAYS[2]!, 5)!.rides).toBeLessThan(0);
    expect(of(DAYS[1]!, 5)).toBeNull();
  });
  it('says so in one of the sentences of every hour that it moved, with the number', () => {
    for (const { day, states } of [DAYS[0]!, DAYS[2]!, DAYS[3]!, OLD]) day.stories.forEach((story, h) => {
      const e = effectsOf(states[h]!, states[h + 1]!, day.crowds[h]!);
      expect(story.length).toBeLessThanOrEqual(2);
      if (e && day.readings[h]!.guests > 0 && Math.max(e.shade, e.indoors, e.left) > e.guests * zones.worth.guests) expect(story.join(' '), `hour ${h}`).toMatch(/([Hh]eat|hot|[Rr]ain|storm).*\d/);
    });
    for (const story of DAYS[1]!.day.stories) expect(story.join(' ')).not.toMatch(/heat|rain|storm|mild/i);
  });
  it('keeps to short plain words', () => {
    const e: Effects = { guests: 60_000, shade: 21_600, indoors: 32_100, left: 41_200, drinks: -112_300, food: -212_300, rides: -181_000 };
    for (const w of ['hot', 'rain', 'storm'] as const) for (const hour of [4, 5]) for (const heat of [true, false]) for (const begins of [true, false]) { const said = effectWords(e, w, { hour, heat, begins }); expect(said).toMatch(/^[A-Z][^—–]*\.$/); expect(said!.length).toBeLessThan(150); }
    expect(effectWords({ guests: 5000, shade: 0, indoors: 0, left: 0, drinks: 100, food: 0, rides: 0 }, 'hot', { hour: 5, heat: true })).toBeNull();
  });
});
