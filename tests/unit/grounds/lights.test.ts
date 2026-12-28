import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { ridesOf, slideOf, takenGround } from '../../../src/grounds/layout.ts';
import { LIGHTS, LIT_TURNERS, standingLights, stripColor, turningLights } from '../../../src/grounds/lights.ts';
import type { LightSet } from '../../../src/grounds/lights.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { hazeAt } from '../../../src/grounds/materials.ts';
import { Movers } from '../../../src/grounds/movers.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), rides = ridesOf(map, takenGround(map)), sets = Object.keys(LIGHTS.sets) as LightSet[], sum = (c: readonly number[]): number => c.reduce((a, b) => a + b, 0);

describe('the colour of a light strip', () => {
  it('is the same at the same second, and has moved on a while later', () => {
    expect(stripColor('violet', 3, 20)).toEqual(stripColor('violet', 3, 20));
    expect(stripColor('violet', 3, 20)).not.toEqual(stripColor('violet', 3, 32));
  });
  it('starts on the first colour of its set', () => { stripColor('amber', 0, 0).forEach((v, i) => expect(v).toBeCloseTo(parseInt(LIGHTS.sets.amber[0]!.slice(1 + i * 2, 3 + i * 2), 16) / 255)); });
  it('drifts without a jump, never goes dark, and never pulses faster than once in two seconds', () => {
    expect(LIGHTS.wave).toBeGreaterThanOrEqual(2);
    for (const set of sets) for (const step of [0, 7, 15]) for (let t = 0; t < LIGHTS.drift + 2; t += 1 / 30) {
      const a = stripColor(set, step, t), b = stripColor(set, step, t + 1 / 30);
      a.forEach((v, i) => { expect(Math.abs(v - b[i]!)).toBeLessThan(0.02); expect(v).toBeLessThanOrEqual(1); expect(v).toBeGreaterThanOrEqual(0); });
      expect(sum(a)).toBeGreaterThan(0.9);
    }
  });
});

describe('where the strips run', () => {
  const still = standingLights(map, rides), near = (x: number, z: number, r: number): number[] => still.points.flatMap((v, i) => (i % 3 === 1 && Math.hypot(still.points[i - 1]! - x, still.points[i + 1]! - z) < r ? [v] : []));
  it('follow the full height of the drop tower', () => { const t = rides.find((r) => r.kind === 'tower')!, ys = near(t.at[0], t.at[1], 3); expect(Math.min(...ys)).toBeLessThan(1); expect(Math.max(...ys)).toBeGreaterThan(35); });
  it('follow the slide and both chairlift stations', () => {
    const slide = slideOf(map)!;
    expect(Math.max(...near(slide.x, slide.z, 22))).toBeGreaterThan(12);
    for (const s of map.landmarks.find((l) => l.line)!.line!) expect(near(s[0], s[1], 13).length).toBeGreaterThan(50);
  });
  it('stay on the ride they belong to', () => { for (const kind of LIT_TURNERS) { const m = turningLights(kind); expect(m.triangles, kind).toBeGreaterThan(50); expect(Math.max(...m.points.map(Math.abs)), kind).toBeLessThan(16); } });
  it('turn with their rides at night and are hidden by day', () => {
    const movers = new Movers(map, rides);
    movers.pose(10);
    expect(movers.lights.length).toBe(LIT_TURNERS.length);
    expect(movers.lights.every((m) => !m.visible)).toBe(true);
    movers.light(true);
    movers.pose(10);
    expect(movers.lights.every((m) => m.visible)).toBe(true);
    // The wheel is the first of the rides, and its strips are the first of the lights.
    expect([...movers.lights[0]!.instanceMatrix.array]).toEqual([...movers.meshes[0]!.instanceMatrix.array]);
  });
});

describe('the haze', () => {
  it('is clear close up, grows with the view and stops at its most', () => {
    expect(hazeAt(24)).toBe(0);
    expect(hazeAt(50)).toBeGreaterThan(0);
    expect(hazeAt(70)).toBeGreaterThan(hazeAt(50));
    expect(hazeAt(900)).toBe(STYLE.air.haze.most);
  });
});
