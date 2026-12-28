import { describe, expect, it } from 'vitest';
import type { Weather } from '@sim/core/types.ts';
import { clockLight, mixLight, stillLight, sunHeight } from '../../../src/day/light.ts';
import type { Light, SkyDay } from '../../../src/day/light.ts';

const day = (weather: Weather, stormFrom = 99, stormTo = 99): SkyDay => ({ weather, stormFrom, stormTo });
const at = (clock: number, w: SkyDay = day('fine')): Light => clockLight(clock - 9, w);
const length = (v: readonly number[]): number => Math.hypot(...v);
const warmth = ({ sun }: Light): number => sun[0] - sun[2];

describe('the sun', () => {
  it('climbs through the morning, is highest early in the afternoon and is down at night', () => {
    const [nine, noon, two, six, dusk, night] = [9, 12, 13.6, 18, 20.5, 22].map(sunHeight) as [number, number, number, number, number, number];
    expect(nine).toBeGreaterThan(20);
    expect(noon).toBeGreaterThan(nine);
    expect(two).toBeCloseTo(68, 0);
    expect(six).toBeLessThan(noon);
    expect(dusk).toBeLessThan(5);
    expect(night).toBeLessThan(0);
  });
  it('comes from the east in the morning, the south at noon and the west in the evening', () => {
    expect(at(9).from[0]).toBeGreaterThan(0.4);
    expect(Math.abs(at(13.6).from[0])).toBeLessThan(0.05);
    expect(at(13.6).from[2]).toBeGreaterThan(0.3);
    expect(at(19).from[0]).toBeLessThan(-0.6);
  });
  it('always shines from a point above the ground at the same distance', () => {
    for (let t = 9; t <= 23; t += 0.25) {
      expect(length(at(t).from)).toBeCloseTo(1, 2);
      expect(at(t).from[1]).toBeGreaterThan(0.2);
    }
  });
  it('moves in steps, so the shadows are drawn again on a schedule', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 11 * 120; i++) seen.add(at(9 + i / 120).from.join());
    expect(seen.size).toBe(66);
    expect(new Set([21.2, 22, 23].map((t) => at(t).from.join())).size).toBe(1);
  });
  it('swaps the sun for the moon while neither gives much light', () => {
    expect(at(20.95).sunPower).toBeLessThan(0.2);
  });
});

describe('the light', () => {
  it('is warmer in the morning and long before dusk than at noon', () => {
    expect(warmth(at(9))).toBeGreaterThan(warmth(at(13)));
    expect(warmth(at(19.5))).toBeGreaterThan(warmth(at(9)));
  });
  it('lights the lamps at dusk and not before', () => {
    expect(at(18).night).toBe(0);
    expect(at(20.5).night).toBeCloseTo(0.5);
    expect(at(22).night).toBe(1);
  });
  it('ends as the night the page always had', () => {
    const still = stillLight(1), late = at(22);
    expect(late.from).toEqual(still.from);
    expect([late.sunPower, late.skyPower, late.fillPower, late.night]).toEqual([still.sunPower, still.skyPower, still.fillPower, 1]);
    expect(late.sun).toEqual(still.sun);
  });
  it('keeps the day and night looks of the buttons', () => {
    expect(stillLight(0)).toMatchObject({ sunPower: 3.1, skyPower: 1.6, fillPower: 0.42, night: 0, from: [-0.572, 0.724, 0.386] });
    expect(stillLight(1)).toMatchObject({ sunPower: 0.55, skyPower: 0.95, fillPower: 0.2, night: 1 });
  });
  it('differs for every kind of weather at 14:00', () => {
    const lights = (['fine', 'normal', 'hot', 'rain'] as const).map((w) => at(14, day(w)));
    const storm = at(14, day('storm', 4, 8)), power = [...lights, storm].map((l) => l.sunPower);
    expect(new Set(power).size).toBe(5);
    expect(lights[2]!.sunPower).toBeGreaterThan(lights[0]!.sunPower);
    expect(lights[3]!.sunPower).toBeLessThan(lights[1]!.sunPower / 2);
    expect(storm.skyPower).toBeLessThan(lights[3]!.skyPower);
    expect(warmth(lights[2]!)).toBeGreaterThan(warmth(lights[0]!));
  });
  it('darkens for the hours of a storm and clears after them', () => {
    const w = day('storm', 4, 7), dull = at(10, w), dark = at(14, w), after = at(17.5, w);
    expect(dark.sunPower).toBeLessThan(dull.sunPower / 3);
    expect(dark.night).toBeGreaterThan(0.3);
    expect(after.sunPower).toBeGreaterThan(dark.sunPower * 3);
    expect(after.night).toBe(0);
  });
  it('never jumps from one minute to the next', () => {
    for (const w of [day('fine'), day('hot'), day('rain'), day('storm', 5, 8)]) for (let t = 9; t < 23; t += 1 / 60) {
      const a = at(t, w), b = at(t + 1 / 60, w);
      expect(Math.abs(a.sunPower - b.sunPower)).toBeLessThan(0.12);
      expect(Math.abs(a.night - b.night)).toBeLessThan(0.03);
    }
  });
  it('blends two lights, and gives each one back whole at the ends', () => {
    const a = stillLight(0), b = at(19);
    expect(mixLight(a, b, 0)).toEqual(a);
    expect(mixLight(a, b, 1)).toEqual(b);
    expect(mixLight(a, b, 0.5).sunPower).toBeCloseTo((a.sunPower + b.sunPower) / 2);
  });
});
