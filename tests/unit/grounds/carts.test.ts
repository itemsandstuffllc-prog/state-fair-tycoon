import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { CARTS, cartCorners, cartsOf, drawCart } from '../../../src/grounds/carts.ts';
import { boothsOf, fencesOf, lampsOf, ridesOf, servicesOf, stallsOf, standsOf, takenGround, treeKinds, withPlots, yardsOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { Model } from '../../../src/grounds/model.ts';
import { trianglesOf } from '../../../src/grounds/models.ts';
import { cornersOf } from '../../../src/grounds/pens.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';

const map = withPlots(sceneMap(readMap(data))), taken = takenGround(map);
ridesOf(map, taken);
const lamps = lampsOf(map, taken);
for (const l of lamps) taken.spot(l, 3);
const trees = treeKinds(map, taken), fences = fencesOf(map), things: Point[] = [...lamps, ...[...trees.oaks, ...trees.pines, ...fences.fair, ...fences.plots].map((t): Point => [t.x, t.z])], carts = cartsOf(map, things);
const stands = map.foodLots.flatMap((r) => standsOf(r, map));

/** The least distance from a cart's edge to a point, or zero inside it. */
const off = (ring: readonly Point[], p: Point): number => (inside(p, ring) ? 0 : nearestOn(p, closed(ring)).distance);

describe('the staff carts', () => {
  it('are six to twelve, the same each time, by services, food rows and gates', () => {
    expect(carts.length).toBe(CARTS.spots.length);
    expect(carts.length).toBeGreaterThanOrEqual(6);
    expect(carts.length).toBeLessThanOrEqual(12);
    expect(cartsOf(map, things)).toEqual(carts);
    expect(new Set(CARTS.spots.map((s) => s.by))).toEqual(new Set(['service', 'row', 'gate']));
  });
  it('keep off every walkway, with room to spare', () => {
    for (const c of carts) for (const way of [...map.walkways, map.foodSpine]) for (const p of [...cartCorners(c), [c.x, c.z] as const]) expect(nearestOn(p, way.line).distance).toBeGreaterThan(STYLE.widths.path / 2 + CARTS.clear.way - 0.01);
  });
  it('stand in nothing: no building, stand, booth, hut, stall, yard, lamp, tree, fence or other cart', () => {
    const huts = servicesOf(map).filter((s) => !s.indoors), booths = map.merchandise.flatMap((r) => boothsOf(r, map)), rides = ridesOf(map, takenGround(map));
    carts.forEach((c, i) => {
      const ring = cartCorners(c);
      for (const p of [...ring, [c.x, c.z] as const]) {
        expect([...map.buildings, ...map.water].some((b) => inside(p, b.polygon))).toBe(false);
        expect(yardsOf(map).some((y) => inside(p, cornersOf(y)))).toBe(false);
      }
      for (const s of stands) expect(cornersOf({ x: s.x, z: s.z, turn: s.turn, wide: STANDS.room.wide * (s.scale ?? 1), deep: STANDS.room.deep * (s.scale ?? 1) }).some((p) => inside(p, ring)) || inside([c.x, c.z], cornersOf({ x: s.x, z: s.z, turn: s.turn, wide: STANDS.room.wide, deep: STANDS.room.deep }))).toBe(false);
      for (const q of [...things, ...huts.map((h) => h.at), ...booths.map((b): Point => [b.x, b.z]), ...stallsOf(map).map((s): Point => [s.x, s.z])]) expect(off(ring, q)).toBeGreaterThan(CARTS.clear.thing - 0.01);
      for (const r of rides) expect(off(ring, r.at)).toBeGreaterThan(6);
      for (const o of carts.slice(i + 1)) expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThan(3);
    });
  });
  it('never stand before a counter', () => {
    for (const s of stands) for (const c of carts) for (const p of cartCorners(c)) {
      const x = p[0] - s.x, z = p[1] - s.z, ahead = x * Math.sin(s.turn) + z * Math.cos(s.turn), aside = Math.abs(x * Math.cos(s.turn) - z * Math.sin(s.turn));
      expect(ahead > 0 && ahead < (STANDS.room.deep / 2) + CARTS.clear.serving && aside < STANDS.room.wide / 2).toBe(false);
    }
  });
  it('never stand before the front of a hut', () => {
    for (const h of servicesOf(map).filter((s) => !s.indoors)) for (const c of carts) for (const p of [...cartCorners(c), [c.x, c.z] as const]) {
      const x = p[0] - h.at[0], z = p[1] - h.at[1], ahead = x * Math.sin(h.turn) + z * Math.cos(h.turn), aside = Math.abs(x * Math.cos(h.turn) - z * Math.sin(h.turn));
      expect(ahead > 0 && ahead < 6 && aside < 2.6, h.id).toBe(false);
    }
  });
  it('stay near what they serve', () => {
    CARTS.spots.forEach((s, i) => {
      const c = carts[i]!, at: Point[] = s.by === 'service' ? [servicesOf(map).find((q) => q.id === s.id)!.at] : s.by === 'gate' ? [map.gates.find((g) => g.id === s.id)!.at] : standsOf(map.foodLots.find((r) => r.id === s.id)!, map).map((q) => [q.x, q.z]);
      expect(Math.min(...at.map((p) => Math.hypot(p[0] - c.x, p[1] - c.z))), s.id).toBeLessThan(s.by === 'gate' ? 25 : 14);
    });
  });
  it('are painted from the data, each part named', () => {
    const m = new Model();
    drawCart(m, carts[0]!);
    expect(m.triangles).toBe(trianglesOf('cart'));
    expect(new Set(m.colors)).toEqual(new Set([CARTS.bodies[0], ...Object.values(CARTS.paint)]));
  });
});
