import { describe, expect, it } from 'vitest';
import { coversOf } from '../../../src/crowd/cover.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Vec } from '../../../src/grounds/model.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { drawShowcase } from '../../../src/grounds/showcase.ts';
import { SHOWCASE, showcasesOf } from '../../../src/grounds/showcase-plan.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, walks } from '../crowd/grounds.ts';
import { HEADINGS, hits, near, toCamera } from './sight.ts';

// The big umbrella on the plaza has two jobs at once: a roof over every seat at its tables, and a clear view of whoever sits there.

const site = showcasesOf(map)[0]!, { at } = site.standing.find((s) => s.kind === 'umbrella')!, { shade } = SHOWCASE.umbrella, foot = shade.high - shade.valance;
const parts = newParts();
drawShowcase(parts, site);
const about = near([...parts.solid.points, ...parts.glass.points, ...parts.glow.points], at, 6), UP: Vec = [0, 1, 0], ROUND = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);
const place = walks.places.find((p) => p.id === `${site.id}-tables`)!, dry = coversOf(map).find((c) => c.kind === 'umbrella')!.dry!;
/** The spots at the edge of the room that a seat needs: the margin of the data file, all the way round it. */
const margin = (s: { x: number; z: number }): [number, number][] => ROUND.map((a) => [s.x + Math.sin(a) * shade.over, s.z + Math.cos(a) * shade.over]);

describe('the roof of the plaza umbrella', () => {
  it('is drawn over every seat, with the margin of the data file to spare all round', () => {
    expect(shade.over).toBeGreaterThanOrEqual(0.3);
    expect(place.slots).toHaveLength(SHOWCASE.umbrella.tables * 2);
    place.slots.forEach((s, i) => { for (const [x, z] of [[s.x, s.z] as const, ...margin(s)]) expect(hits(about, [x, 2, z], UP).some((p) => p[1] >= foot - 0.01), `seat ${i}`).toBe(true); });
  });
  it('keeps the ground dry under every seat, with the same margin', () => { place.slots.forEach((s, i) => { for (const p of margin(s)) expect(inside(p, dry), `seat ${i}`).toBe(true); }); });
  it('hides nobody at the tables from any quarter turn, up to the top of the head', () => {
    // The pole may cross a guest. The canopy may not.
    const roof: number[] = [];
    for (let i = 0; i < about.length; i += 9) if ([1, 4, 7].every((k) => about[i + k]! >= foot - 0.01)) roof.push(...about.slice(i, i + 9));
    expect(roof.length).toBeGreaterThan(0);
    for (const h of HEADINGS) place.slots.forEach((s, i) => { for (const up of [0.25, 0.45, 0.65, 0.85]) expect(hits(roof, [s.x, s.seat! + up, s.z], toCamera(h)), `seat ${i} at ${h.toFixed(2)}`).toEqual([]); });
  });
  it('takes a few hundred triangles at most, tables and all', () => { expect(near(parts.solid.points, at, 4.5).length / 9).toBeLessThan(700); });
});

describe('guests at the tables of the plaza in the rain', () => {
  // Seed 10 of today's fair has rain on day 6. What each party that sat at the tables did: when it sat down and got up, where it went, and whether it was out of the rain all the while.
  type Sitting = { p: Party; sat: number; up: number; next: string; dry: boolean };
  const HOUR = DAY.secondsPerHour, day = new DayController({ ...DEFAULT_SETTINGS, seed: 10, start: 'today' });
  day.open(5); day.goTo(14);
  /** Plays some hours of that day, dry until one of them and with rain from then on. */
  const play = (from: number, rain: number, to: number, seed: number): Sitting[] => {
    const hours = day.crowds.map((c, i) => (i < rain ? { ...c, sky: null } : c)), crowd = new Crowd(walks, CROWD.levels.top, seed, () => folkMaker(seed)), out: Sitting[] = [];
    expect(hours.slice(rain, to).every((c) => c.sky === 'rain')).toBe(true);
    for (let t = from * HOUR; t <= to * HOUR; t += 0.5) {
      const hour = t / HOUR;
      crowd.advance(hour, hours.slice(0, Math.ceil(hour)), null);
      const sitting = new Set(crowd.parties.filter((p) => p.place === place && p.doing === 'stay'));
      for (const v of out) if (v.up === Infinity) { if (sitting.delete(v.p)) { if (hour > rain + 0.05 && !crowd.sheltered(v.p)) v.dry = false; } else { v.up = t; v.next = v.p.place?.kind ?? ''; } }
      for (const p of sitting) out.push({ p, sat: t, up: Infinity, next: '', dry: true });
    }
    return out;
  };
  const all = [1, 2, 3].flatMap((seed) => play(4, 5, 7, seed)), start = 5 * HOUR;
  it('keep their seats when it starts, out of the rain, and do not run for another roof', () => {
    const there = all.filter((v) => v.sat < start && v.up > start + 0.1 * HOUR);
    expect(there.length).toBeGreaterThan(0);
    for (const v of there) { expect(v.dry).toBe(true); expect(v.next).not.toBe('cover'); }
  });
  it('still come there while it rains, and some sit for as long as anybody rests in the shade', () => {
    const came = all.filter((v) => v.sat > start + 0.1 * HOUR);
    expect(came.length).toBeGreaterThanOrEqual(3);
    for (const v of came) { expect(v.dry).toBe(true); expect(v.next).not.toBe('cover'); }
    expect(Math.max(...came.map((v) => Math.min(v.up, 7 * HOUR) - v.sat))).toBeGreaterThan(CROWD.stay.shade[0]);
  });
});
