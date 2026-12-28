import { describe, expect, it } from 'vitest';
import { GAMES, stallGround } from '../../../src/grounds/games.ts';
import { stallsOf } from '../../../src/grounds/layout.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { GRADES, standGround, standLook } from '../../../src/grounds/stands.ts';
import type { Grade } from '../../../src/grounds/stands.ts';
import { solidsOf, standsIn } from '../../../src/crowd/ground.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { map, walks } from './grounds.ts';

type Spot = { x: number; z: number; turn: number };
const spot = (s: Spot, u: number, v: number): Point => [s.x + u * Math.cos(s.turn) + v * Math.sin(s.turn), s.z - u * Math.sin(s.turn) + v * Math.cos(s.turn)];

describe('guests and the bodies of the stands', () => {
  for (const grade of GRADES) it(`keeps them off every truck, trailer and hut at grade ${grade}, each with its counter and its line`, () => {
    const gradeOf = (): Grade => grade, stands = standsIn(map, gradeOf), rings = solidsOf(map, gradeOf).rings.filter((r) => r.what === 'stand'), here = new Walks(map, gradeOf), places = here.places.filter((p) => p.kind === 'stand');
    expect(rings).toHaveLength(stands.length);
    expect(places).toHaveLength(stands.length);
    stands.forEach((s, i) => {
      const { type } = standLook(i, grade), { wide } = standGround(type), ring = rings[i]!.ring, { x, z } = places[i]!.at, long = wide * (s.scale / 1.4);
      for (const u of [-0.48, 0, 0.48]) for (const v of [s.back + 0.1, 0, s.front - 0.1]) expect(inside(spot(s, u * long, v), ring), `${type} ${i}`).toBe(true);
      expect(here.ground.roomAt(s.x, s.z), `${type} ${i}`).toBeLessThanOrEqual(0.05);
      // Whoever is served stands right before the counter, not in it.
      const far = nearestOn([x, z], closed(ring)).distance;
      expect(inside([x, z], ring), `${type} ${i}`).toBe(false); expect(far, `${type} ${i}`).toBeGreaterThan(0.3); expect(far, `${type} ${i}`).toBeLessThan(1.2);
      expect(places[i]!.slots.length, `${type} ${i}`).toBeGreaterThan(5);
      for (const q of places[i]!.slots) for (const r of rings) expect(inside([q.x, q.z], r.ring), `${type} ${i}`).toBe(false);
    });
  });
});

describe('guests and the game stalls', () => {
  const stalls = stallsOf(map), rings = solidsOf(map).rings.filter((r) => r.what === 'stall'), ids = new Set(stalls.map((s) => `${s.area}-${s.kind}`)), places = walks.places.filter((p) => p.kind === 'game' && ids.has(p.id));
  it('keeps them off the whole of every stall, with room to play before each', () => {
    expect(rings).toHaveLength(stalls.length);
    expect(places).toHaveLength(stalls.length);
    stalls.forEach((s, i) => {
      const { wide, back, front } = stallGround(s.kind), ring = rings[i]!.ring;
      for (const u of [-0.49, 0, 0.49]) for (const v of [back + 0.05, 0, front - 0.05]) expect(inside(spot(s, u * wide, v), ring), s.kind).toBe(true);
      expect(places[i]!.slots.length, s.kind).toBeGreaterThan(3);
      for (const q of [places[i]!.at, ...places[i]!.slots]) for (const r of rings) expect(inside([q.x, q.z], r.ring), s.kind).toBe(false);
    });
  });
  it('has the four new ones among them, on the lots of the midway', () => { for (const kind of ['balloons', 'bottles', 'water-race', 'three-games']) expect(stalls.some((s) => s.kind === kind && s.area.startsWith('midway')), kind).toBe(true); expect(Object.keys(GAMES.sizes)).toEqual(expect.arrayContaining(stalls.map((s) => s.kind))); });
});
