import { describe, expect, it } from 'vitest';
import { advanceHour } from '@sim/core/day.ts';
import { DayController } from '../../../src/day/controller.ts';
import { beforeMorning, dayCosts, dayIncome, total } from '../../../src/day-report.ts';
import { playSeason } from '../../../src/season-run.ts';
import type { PlayedDay } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const settings = (seed = 1, start: Settings['start'] = 'rundown'): Settings => ({ ...DEFAULT_SETTINGS, seed, start });
async function season(s: Settings): Promise<PlayedDay[]> { const days: PlayedDay[] = []; await playSeason(s, { onDay: (d) => days.push(d) }); return days; }

/** A controller that counts how often it plays an hour. */
function counted(s = settings()): { day: DayController; hours: number[] } {
  const hours: number[] = [];
  return { day: new DayController(s, (state, change) => { hours.push(state.now.hour); return advanceHour(state, change); }), hours };
}
const ALL = Array.from({ length: 14 }, (_, i) => i);

describe('an untouched day', () => {
  // Seed 10 has heat, rain and storms. Today's fair adds buses, concerts and its own stands.
  for (const s of [settings(1), settings(10), settings(12, 'today')]) it(`ends with the season page's report on every day: seed ${s.seed}, ${s.start}`, async () => {
    const wanted = await season(s), day = new DayController(s);
    for (let d = 0; d < 12; d++) {
      day.open(d);
      day.play();
      day.tick(1e6);
      // The evening knows nothing of what the next morning finds.
      const evening = beforeMorning(wanted[d]!.result), bill = d === 0 ? 0 : wanted[d - 1]!.found.reduce((sum, f) => sum + f.cost, 0);
      // It has the bill of the night before, which the season page has a day earlier.
      expect(day.report).toStrictEqual({ ...wanted[d], result: evening, found: [], ...(bill > 0 ? { bill } : {}) });
      expect(day.reading!.net).toBeCloseTo(evening.contribution - bill, 4);
      expect(day.reading!.satisfaction).toBeCloseTo(wanted[d]!.result.satisfaction, 9);
    }
  });
  it('opens on day 1 and offers all twelve', () => {
    const day = new DayController(settings());
    expect(day.day).toBe(0);
    expect(day.contexts).toHaveLength(12);
    expect(day.contexts[0]!.dow).toBe(2);
    expect(day.reading).toBeNull();
  });
});

describe('one step for each hour', () => {
  it.each([1, 2, 4])('plays each hour once at %dx, in short frames', (speed) => {
    const { day, hours } = counted();
    day.speed(speed);
    day.play();
    while (!day.over) day.tick(0.7);
    expect(hours).toEqual(ALL);
  });
  it('plays each hour once through frames longer than an hour', () => {
    const { day, hours } = counted();
    day.speed(4);
    day.play();
    for (let i = 0; i < 40; i++) day.tick(61);
    expect(hours).toEqual(ALL);
  });
  it('plays nothing while paused', () => {
    const { day, hours } = counted();
    day.tick(500);
    expect(hours).toEqual([]);
    day.play();
    day.tick(1);
    day.pause();
    day.tick(500);
    expect(hours).toEqual([0]);
  });
  it('gives the same numbers however the time is cut up', () => {
    const a = new DayController(settings(10)), b = new DayController(settings(10));
    a.open(3); b.open(3);
    a.play(); b.play();
    a.tick(1e5);
    while (!b.over) b.tick(3.3);
    expect(a.report).toStrictEqual(b.report);
  });
});

describe('the numbers on screen', () => {
  it('ease from one hour to the next and are true on the hour', () => {
    const day = new DayController(settings());
    day.goTo(3);
    const three = day.shown!;
    day.goTo(4);
    const four = day.shown!;
    day.goTo(3.5);
    expect(three.guests).toBe(day.readings[2]!.guests);
    expect(four.guests).toBe(day.readings[3]!.guests);
    expect(day.shown!.guests).toBeCloseTo((three.guests + four.guests) / 2);
  });
  it('count money the day has seen so far, never the whole day at 9:00', async () => {
    for (const s of [settings(1), settings(10), settings(12, 'today')]) {
      const day = new DayController(s);
      for (const d of [0, 3, 6]) {
        day.open(d);
        day.goTo(14);
        const r = day.readings, end = day.report!.result;
        r.slice(1).forEach((x, i) => { expect(x.income).toBeGreaterThanOrEqual(r[i]!.income - 1); expect(x.costs).toBeGreaterThanOrEqual(r[i]!.costs - 1); });
        expect(r[0]!.costs).toBeLessThan(total(dayCosts(end)) / 4);
        expect(r.at(-1)!.income).toBeCloseTo(total(dayIncome(end)), 4);
      }
    }
  });
  it('add up arrivals to the day\'s visitors', () => {
    const day = new DayController(settings());
    day.goTo(14);
    expect(day.readings.reduce((n, r) => n + r.arrivals, 0)).toBeCloseTo(day.report!.result.visitors, 4);
  });
  it('give moods only from 18:00', () => {
    const day = new DayController(settings());
    day.goTo(14);
    expect(day.readings.map((r) => r.moods !== null)).toEqual(ALL.map((h) => h >= 9));
    expect(day.readings[10]!.moods).toHaveLength(6);
  });
  it('list no more than three lines, longest first', () => {
    const day = new DayController(settings(1, 'today'));
    day.open(3);
    day.goTo(14);
    expect(day.readings.some((r) => r.lines.length > 0)).toBe(true);
    for (const { lines } of day.readings) {
      expect(lines.length).toBeLessThanOrEqual(3);
      expect(lines.map((l) => l.minutes)).toEqual(lines.map((l) => l.minutes).sort((a, b) => b - a));
    }
  });
});

describe('starting again', () => {
  it('goes back to 9:00 of the same day, waiting', () => {
    const day = new DayController(settings());
    day.open(4);
    day.play();
    day.tick(400);
    day.again();
    expect([day.day, day.clock.hour, day.clock.playing, day.readings.length]).toEqual([4, 0, false, 0]);
  });
});
