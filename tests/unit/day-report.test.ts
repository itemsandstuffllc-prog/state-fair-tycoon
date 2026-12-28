import { describe, expect, it } from 'vitest';
import { TUNABLES } from '@sim/tunables.ts';
import type { PlayedDay } from '../../src/season-run.ts';
import { playSeason } from '../../src/season-run.ts';
import { dayCosts, dayIncome, nightNotes, satisfactionItems, total, weatherText } from '../../src/day-report.ts';

async function playedDays(seed: number, start: 'rundown' | 'today', manager: 'balanced' | 'no_security' = 'balanced'): Promise<PlayedDay[]> {
  const days: PlayedDay[] = [];
  await playSeason({ seed, start, manager }, { onDay: (d) => days.push(d) });
  return days;
}
const [sample] = await playedDays(1, 'rundown');
const quiet: PlayedDay = { ...sample!, accident: 'none', result: { ...sample!.result, incidents: [], hallGuests: 0, show: 'none' } };

describe('the money on a day row', () => {
  it('adds up to the net the simulation booked for the day', async () => {
    for (const start of ['rundown', 'today'] as const) for (const seed of [1, 2, 3]) {
      for (const { result } of await playedDays(seed, start)) {
        expect(total(dayIncome(result)) - total(dayCosts(result))).toBeCloseTo(result.contribution, 4);
      }
    }
  });
});

describe('satisfactionItems', () => {
  it('lists the lines largest first and leaves out lines that round to nothing', () => {
    const items = satisfactionItems(sample!.result);
    const sizes = items.map((i) => Math.abs(i.points));
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(sizes.every((s) => s >= 0.05)).toBe(true);
  });
});

describe('weatherText', () => {
  it('gives the hours of a storm', () => {
    const context = { ...sample!.context, weather: 'storm' as const, washout: false, stormFrom: 6, stormTo: 9 };
    expect(weatherText(context)).toBe('Storm, 3 PM to 6 PM');
  });
  it('names a washout', () => {
    expect(weatherText({ ...sample!.context, weather: 'storm', washout: true, stormFrom: 1, stormTo: 10 })).toBe('Washout, 10 AM to 7 PM');
  });
  it('is one word on a dry day', () => {
    expect(weatherText({ ...sample!.context, weather: 'fine', stormFrom: 99, stormTo: 99 })).toBe('Fine');
  });
});

describe('nightNotes', () => {
  it('says so when there was no trouble', () => {
    expect(nightNotes(quiet)[0]).toBe('No trouble.');
  });
  it('gives the hour, place and cost of trouble', () => {
    const notes = nightNotes({ ...quiet, result: { ...quiet.result, incidents: [{ day: 0, hour: 12, zone: 2, kind: 'brawl', cost: 25_000 }] } });
    expect(notes[0]).toBe('9 PM: fight, Midway, $25,000.');
  });
  it('has a place name for every zone the simulation uses', () => {
    TUNABLES.zones.names.forEach((_, zone) => {
      const notes = nightNotes({ ...quiet, result: { ...quiet.result, incidents: [{ day: 0, hour: 12, zone, kind: 'brawl', cost: 0 }] } });
      expect(notes[0]).not.toContain('undefined');
    });
  });
  it('reports a ride accident and the closed rides after it', () => {
    expect(nightNotes({ ...quiet, accident: 'today' })[0]).toContain('accident');
    expect(nightNotes({ ...quiet, accident: 'yesterday' })[0]).toContain('Rides stayed shut');
  });
});
