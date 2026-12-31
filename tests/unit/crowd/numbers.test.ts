import { describe, expect, it } from 'vitest';
import { TUNABLES as T } from '@sim/tunables.ts';
import { advanceHour } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import { allIn, crowdIn } from '../../../src/crowd/numbers.ts';
import { DayController } from '../../../src/day/controller.ts';
import { TEEN_HOURS } from '../../../src/plan/plan.ts';
import type { Security } from '../../../src/plan/plan.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

/** Plays a day and keeps every state of it. */
function played(seed: number, start: Settings['start'], d: number, orders?: (day: DayController, hour: number) => void, security?: Security): { day: DayController; states: DayState[] } {
  const states: DayState[] = [], day = new DayController({ ...DEFAULT_SETTINGS, seed, start, ...(security ? { plan: { security } } : {}) }, (state, change) => { const next = advanceHour(state, change); states.push(next); return next; });
  day.open(d);
  states.length = 0;
  states.push(day.state);
  for (let h = 0; h < 14; h++) { orders?.(day, h); day.goTo(h + 1); }
  return { day, states };
}
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

describe('who is where', () => {
  // Seed 10 has heat on days 1, 2 and 5, rain on 6 and 10, and storms on 3, 7 and 8.
  for (const [seed, start] of [[1, 'rundown'], [10, 'rundown'], [12, 'today']] as const) it(`adds up to the simulation's own crowd in every hour: seed ${seed}, ${start}`, () => {
    for (let d = 0; d < 12; d++) {
      const { day, states } = played(seed, start, d);
      expect(day.crowds).toHaveLength(14);
      day.crowds.forEach((c, h) => {
        const true_ = states[h + 1]!.now.hourlyCrowd[h]!;
        expect(Math.abs(allIn(c) - true_), `day ${d + 1} hour ${h}`).toBeLessThan(1e-6 * Math.max(1, true_));
        expect(c.zones.flat().every((n) => n >= 0)).toBe(true);
      });
    }
  });
  it('puts as many in each zone as the simulation does, as its litter tells by day', () => {
    // On a mild day litter grows by the crowd over the zone's comfort, less the same cleaning everywhere. So the difference between two zones gives the difference of their crowds.
    const { day, states } = played(1, 'rundown', 3);
    let seen = 0;
    day.crowds.forEach((c, h) => {
      const rise = (z: number): number | null => { const a = states[h]!.now.litter[z]!, b = states[h + 1]!.now.litter[z]!; return a > 0 && a < 1 && b > 0 && b < 1 ? b - a : null; }, comfort = states[h]!.inputs.comfort;
      for (let z = 1; z < 6; z++) { const a = rise(0), b = rise(z); if (a === null || b === null) continue; seen++; expect(sum(c.zones[z]!) / comfort[z]! - sum(c.zones[0]!) / comfort[0]!).toBeCloseTo((b - a) / T.staff.littering, 6); }
    });
    expect(seen).toBeGreaterThan(8);
  });
  it('follows a closed zone, and an early close', () => {
    const { day, states } = played(1, 'rundown', 3, (at, h) => { if (h === 5) at.order({ kind: 'closeZone', zone: 2 }); if (h === 8) at.order({ kind: 'closeGrounds', hour: 11 }); });
    day.crowds.forEach((c, h) => expect(allIn(c)).toBeCloseTo(states[h + 1]!.now.hourlyCrowd[h]!, 4));
    expect(sum(day.crowds[4]!.zones[2]!)).toBeGreaterThan(100);
    expect(sum(day.crowds[7]!.zones[2]!)).toBe(0);
    expect(day.crowds[7]!.closed[2]).toBe(true);
    expect(allIn(day.crowds[12]!)).toBe(0);
  });
  it('knows the heat, the shade, the storm and the buses', () => {
    const hot = played(10, 'rundown', 0).day.crowds, storm = played(10, 'rundown', 2).day.crowds, bus = played(12, 'today', 3).day.crowds;
    expect(hot[4]!.resting[3]).toBeGreaterThan(0.05);
    expect(hot[0]!.resting[3]).toBe(0);
    expect(storm.some((c) => c.storm)).toBe(true);
    expect(bus[3]!.bus).toBeGreaterThan(0.01);
    for (const c of [...hot, ...storm, ...bus]) { expect(c.bus).toBeLessThan(1); expect(c.waits.food[0]!.every((m) => m >= 0)).toBe(true); }
  });
  // The two rules about teens change how many people are on the grounds, by the simulation's own numbers for the evening.
  const [SIX, EIGHT, NINE] = TEEN_HOURS as [number, number, number], rules = { chaperone: true };
  for (const [name, security] of [['an adult from 6 PM', { rules }], ['from 8 PM', { rules, chaperoneHour: EIGHT }], ['from 9 PM', { rules, chaperoneHour: NINE }], ['a curfew at 6 PM', { curfew: SIX }], ['at 9 PM', { curfew: NINE }], ['both', { rules, curfew: EIGHT }]] as [string, Security][]) it(`adds up under the rules about teens too: ${name}`, () => {
    for (const [seed, start] of [[1, 'rundown'], [10, 'rundown'], [12, 'today']] as const) for (const d of [0, 2, 3, 6, 10]) {
      const { day, states } = played(seed, start, d, undefined, security);
      day.crowds.forEach((c, h) => {
        const now = states[h + 1]!.now;
        expect(Math.abs(allIn(c) - now.hourlyCrowd[h]!), `seed ${seed} day ${d + 1} hour ${h}`).toBeLessThan(1e-6 * Math.max(1, now.hourlyCrowd[h]!));
      });
    }
  });
  it('has fewer people from the curfew on, and as many as ever until the first of those with a concert ticket come', () => {
    // On opening day no earlier evening has made a difference yet.
    const with_ = played(1, 'rundown', 0, undefined, { curfew: NINE }).day.crowds, without = played(1, 'rundown', 0).day.crowds;
    // Some tickets are not sold, and the guests with one come from 4 PM on.
    for (let h = 0; h < 7; h++) expect(allIn(with_[h]!)).toBeCloseTo(allIn(without[h]!), 4);
    for (let h = NINE; h < 14; h++) expect(allIn(with_[h]!)).toBeLessThan(allIn(without[h]!));
  });
  it('gives the same crowd from the same two states', () => {
    const { day, states } = played(1, 'rundown', 0);
    expect(crowdIn(states[3]!, states[4]!)).toEqual(day.crowds[3]);
  });
});
