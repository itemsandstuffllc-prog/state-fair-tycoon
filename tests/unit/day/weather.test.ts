import { describe, expect, it } from 'vitest';
import type { Weather } from '@sim/core/types.ts';
import { brightness, clockLight, lampsFor, stillLight, stillUnder } from '../../../src/day/light.ts';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import sky from '../../../src/day/sky.json';
import { STEEPEST, cloudGlow, fallingAt, skyOf, weatherAsked } from '../../../src/day/weather.ts';
import type { SkyDay } from '../../../src/day/weather.ts';

const ALL: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];
const day = (weather: Weather): SkyDay => ({ weather, stormFrom: weather === 'storm' ? -9 : 99, stormTo: 99 });
const at = (clock: number, weather: Weather): ReturnType<typeof clockLight> => clockLight(clock - 9, day(weather));
const cool = ({ sun }: { sun: readonly number[] }): number => sun[2]! - sun[0]!;

describe('the light of each weather', () => {
  it('follows its data at noon: the powers are those of the hour times those of the weather', () => {
    for (const w of ['fine', 'normal', 'hot'] as const) {
      const plain = sky.hours.find((h) => h.at === 13.6)!, air = sky.weather[w], light = at(13.6, w);
      expect(light.sunPower).toBeCloseTo(plain.sunPower * air.sun, 6);
      expect(light.skyPower).toBeCloseTo(plain.skyPower * air.sky, 6);
      expect(light.hazy).toBeCloseTo(air.haze, 6);
      expect(light.shadow).toBe(air.shadow);
    }
  });
  it('is crisp when fine, hazy and warm when hot, dim, cool and soft in rain and darkest in a storm, all day long', () => {
    for (let t = 9; t <= 18; t += 0.5) {
      const [fine, normal, hot, rain, storm] = ALL.map((w) => at(t, w)) as [ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>];
      expect(fine.hazy).toBeLessThan(normal.hazy);
      expect(hot.hazy).toBeGreaterThan(normal.hazy);
      expect(cool(hot)).toBeLessThan(cool(normal));
      expect(cool(rain)).toBeGreaterThan(cool(normal));
      expect(brightness(rain)).toBeLessThan(brightness(normal) * 0.6);
      expect(brightness(storm)).toBeLessThan(brightness(rain) * 0.7);
      expect(rain.shadow).toBeLessThan(0.5);
      expect(storm.shadow).toBeLessThan(0.1);
      expect(rain.soft).toBeGreaterThan(fine.soft);
    }
  });
  it('makes no night brighter than it was before there was weather to see', () => {
    // The brightness of the night in each weather at 20:57, 21:36 and 23:00 as the page had it on December 28.
    const was: Record<Weather, readonly number[]> = { fine: [0.2382, 0.3802, 0.3802], normal: [0.2372, 0.3735, 0.3735], hot: [0.2282, 0.3894, 0.3894], rain: [0.1989, 0.3092, 0.3092], storm: [0.1635, 0.2797, 0.2797] };
    for (const w of ALL) [20.95, 21.6, 23].forEach((t, i) => expect(brightness(at(t, w)), `${w} ${t}`).toBeLessThanOrEqual(was[w][i]! + 2e-3));
    for (const w of ALL) for (let t = 21.6; t <= 23; t += 0.1) { expect(brightness(at(t, w))).toBeLessThanOrEqual(brightness(stillLight(1)) + 1e-9); expect(at(t, w).night).toBe(1); }
  });
  it('brings dusk early under a storm', () => {
    expect(brightness(at(20, 'storm')) / brightness(at(17, 'storm'))).toBeLessThan(brightness(at(20, 'normal')) / brightness(at(17, 'normal')));
    expect(at(19.7, 'storm').night).toBeGreaterThan(at(19.7, 'normal').night + 0.3);
  });
  it('has the lamps on whenever the light is under the level that turns them on, whatever the hour', () => {
    let dim = 0;
    for (const w of ALL) for (let t = 9; t <= 23; t += 0.1) {
      const light = at(t, w), bright = brightness(light);
      if (bright < sky.lamps.on - 0.01) { expect(light.night, `${w} ${t}`).toBeGreaterThan(0); if (t < 18) dim++; }
      expect(light.night).toBeGreaterThanOrEqual(lampsFor(bright));
    }
    expect(dim).toBeGreaterThan(50);
    expect(at(13, 'fine').night).toBe(0);
    expect(at(13, 'storm').night).toBeGreaterThan(0.4);
  });
  it('puts the same weather over the looks of the two buttons', () => {
    expect(stillUnder(1, 'fine').sunPower).toBeCloseTo(stillLight(1).sunPower);
    expect(brightness(stillUnder(0, 'rain'))).toBeLessThan(brightness(stillLight(0)) * 0.6);
    for (const w of ALL) expect(brightness(stillUnder(1, w))).toBeLessThanOrEqual(brightness(stillLight(1)) + 1e-9);
  });
});

describe('what falls', () => {
  it('is nothing in fine, normal and hot weather, and more in a storm than in rain', () => {
    for (const w of ['fine', 'normal', 'hot'] as const) for (let h = 0; h <= 14; h += 0.5) expect(fallingAt(h, day(w))).toEqual({ rain: 0, wet: 0, storm: 0 });
    expect(fallingAt(4, day('rain')).rain).toBeGreaterThan(0.2);
    expect(fallingAt(4, day('storm')).rain).toBeGreaterThan(fallingAt(4, day('rain')).rain);
    expect(fallingAt(4, day('storm')).wet).toBeGreaterThanOrEqual(fallingAt(4, day('rain')).wet);
  });
  it('keeps to the hours of a storm, and the ground dries slowly after it', () => {
    const storm: SkyDay = { weather: 'storm', stormFrom: 5, stormTo: 8 };
    expect(fallingAt(3, storm)).toEqual({ rain: 0, wet: 0, storm: 0 });
    expect(fallingAt(6, storm).rain).toBe(1);
    expect(fallingAt(8.6, storm).rain).toBe(0);
    expect(fallingAt(8.6, storm).wet).toBeGreaterThan(0.6);
    expect(fallingAt(9.5, storm).wet).toBeLessThan(fallingAt(8.6, storm).wet);
    expect(fallingAt(11, storm).wet).toBe(0);
    for (let h = 0; h < 14; h += 1 / 60) for (const k of ['rain', 'wet'] as const) expect(Math.abs(fallingAt(h + 1 / 60, storm)[k] - fallingAt(h, storm)[k])).toBeLessThan(0.06);
  });
});

describe('the glow of a storm', () => {
  it('never changes faster than a slow pulse, and comes only now and then', () => {
    let lit = 0, most = 0;
    for (let i = 0; i < 60 * 600; i++) {
      const a = cloudGlow(i / 60, 1, true), b = cloudGlow((i + 1) / 60, 1, true);
      expect(Math.abs(b - a) * 60).toBeLessThanOrEqual(STEEPEST * 1.3);
      if (a > 0) lit++;
      most = Math.max(most, a);
    }
    expect(most).toBeGreaterThan(0.6);
    expect(most).toBeLessThanOrEqual(1);
    expect(lit / (60 * 600)).toBeLessThan(0.45);
  });
  it('is not there with motion off, nor without a storm', () => {
    for (let s = 0; s < 200; s += 0.3) { expect(cloudGlow(s, 1, false)).toBe(0); expect(cloudGlow(s, 0, true)).toBe(0); }
  });
});

describe('a look at any weather from the address', () => {
  it('knows the five kinds and nothing else', () => {
    for (const w of ALL) expect(weatherAsked(`?start=today&weather=${w}`)).toBe(w);
    for (const q of ['', '?weather=', '?weather=snow', '?weather=toString']) expect(weatherAsked(q)).toBeNull();
  });
  it('changes the look and no number: the day that is played is the same with it and without', () => {
    const query = '?start=today&seed=10&day=6&clock=13', plain = readDay(query), asked = readDay(`${query}&weather=storm`);
    expect(asked).toEqual(plain);
    const play = ({ settings, day: d, hour }: typeof plain): DayController => { const c = new DayController(settings); c.open(d); c.goTo(hour!); return c; }, a = play(plain), b = play(asked);
    expect(b.readings).toEqual(a.readings); expect(b.crowds).toEqual(a.crowds); expect(b.zones).toEqual(a.zones); expect(b.stories).toEqual(a.stories);
    expect(b.context.weather).toBe('rain');
    expect(fallingAt(4, skyOf(b.context, 'fine')).rain).toBe(0);
    expect(clockLight(4, skyOf(b.context, 'storm')).sunPower).toBeLessThan(clockLight(4, b.context).sunPower);
  });
  it('has the weather asked for at every hour, and leaves the day alone when nothing is asked', () => {
    const own = day('fine');
    expect(skyOf(own, null)).toBe(own);
    for (let h = 0; h <= 14; h++) expect(fallingAt(h, skyOf(own, 'storm')).rain).toBe(1);
  });
});
