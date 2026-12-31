import { describe, expect, it } from 'vitest';
import type { DayContext } from '@sim/core/types.ts';
import { storyOf } from '../../../src/day/story.ts';
import type { HourFacts } from '../../../src/day/story.ts';
import type { Mood, Reading } from '../../../src/day/readings.ts';
import { DayController } from '../../../src/day/controller.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { SHOW_NEWS } from '../../../src/labels.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';

const calm = (): Mood[] => Array<Mood>(6).fill('calm');
const reading = (hour: number, change: Partial<Reading> = {}): Reading => ({ hour, guests: 10_000, arrivals: 2_000, income: 0, costs: 0, net: 0, satisfaction: 60, lines: [], moods: hour >= 9 ? calm() : null, ...change });
const facts = (hour: number, change: Partial<HourFacts> = {}): HourFacts => ({
  reading: reading(hour), before: reading(hour - 1, { guests: 9_000 }), weather: { weather: 'normal', stormFrom: 99, stormTo: 99 } as DayContext,
  concert: 0, show: 'none', kind: 'fireworks', off: 'rain', closeHour: 14, incidents: [], ...change,
});
const says = (f: HourFacts): string => storyOf(f).join(' ');

describe('the story of an hour', () => {
  it('opens the gates at 9:00', () => { expect(says(facts(0, { before: null }))).toContain('The gates opened'); });
  it('names the lunch rush and the dinner rush, and their longest food line', () => {
    expect(says(facts(3))).toContain('The lunch rush is on.');
    expect(says(facts(9))).toContain('The dinner rush is on.');
    expect(says(facts(3, { reading: reading(3, { lines: [{ label: 'Meals, outside', minutes: 24.4, food: true }] }) }))).toContain('24 minutes');
    expect(says(facts(6))).not.toContain('rush');
  });
  it('tells of a concert at 18:00 and the closing show at 22:00', () => {
    expect(says(facts(9, { concert: 2_445 }))).toContain('2,445');
    expect(says(facts(10, { concert: 2_445 }))).not.toContain('concert');
    expect(says(facts(13, { show: 'on' }))).toContain('closing show');
    expect(says(facts(13, { show: 'cancelled' }))).toContain('called off');
  });
  it('tells what the weather does, hour by hour', () => {
    const weather = (weather: DayContext['weather'], stormFrom = 99, stormTo = 99) => ({ weather, stormFrom, stormTo }) as DayContext;
    expect(says(facts(5, { weather: weather('hot') }))).toMatch(/hot|heat/i);
    expect(says(facts(12, { weather: weather('hot') }))).not.toMatch(/shade/);
    expect(says(facts(5, { weather: weather('rain') }))).toContain('Rain');
    expect(says(facts(5, { weather: weather('storm', 5, 8) }))).toContain('storm hit');
    expect(says(facts(6, { weather: weather('storm', 5, 8) }))).toContain('still');
    expect(says(facts(8, { weather: weather('storm', 5, 8) }))).toContain('passed');
  });
  it('puts trouble and tense zones first at night', () => {
    const moods = calm(); moods[2] = 'tense';
    expect(storyOf(facts(11, { reading: reading(11, { moods }) }))[0]).toContain('Midway is tense');
    expect(storyOf(facts(11, { incidents: [{ day: 0, hour: 11, zone: 2, kind: 'brawl', cost: 1 }], concert: 1 }))[0]).toContain('Midway');
  });
  it('says the grounds are closed once they are', () => { expect(says(facts(12, { closeHour: 12, reading: reading(12, { guests: 0, arrivals: 0 }) }))).toContain('closed'); });
  it('writes one or two short plain sentences for every hour of every kind of day', () => {
    for (const seed of [1, 10, 12, 35]) for (const manager of ['balanced', 'no_security'] as const) {
      const day = new DayController({ ...DEFAULT_SETTINGS, seed, manager });
      for (let d = 0; d < 12; d++) {
        day.open(d);
        day.goTo(14);
        expect(day.stories).toHaveLength(14);
        for (const [hour, story] of day.stories.entries()) {
          expect(story.length).toBeGreaterThan(0);
          // The hour of the closing show may have a third one, and then it is the one that tells of the show.
          if (story.length > 2) { expect(hour).toBe(T.show.hour); expect(story).toHaveLength(3); expect([...Object.values(SHOW_NEWS.on), ...Object.values(SHOW_NEWS.off)]).toContain(story[2]); }
          for (const line of story) {
            expect(line).toMatch(/^[A-Z0-9][^—–]*\.$/);
            expect(line.length).toBeLessThan(150);
            expect(line).not.toMatch(/teen|kids? who|youth|young|undefined|NaN/i);
          }
        }
      }
    }
  });
});
