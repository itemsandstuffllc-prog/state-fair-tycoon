import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { GAMES, drawStalls, lotsIn, stallName, stallSize } from '../../../src/grounds/games.ts';
import { ridesOf, servicesOf, stallsOf, standsOf, takenGround } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { cornersOf } from '../../../src/grounds/pens.ts';
import { inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), stalls = stallsOf(map), kinds = Object.keys(GAMES.sizes);

describe('game stalls', () => {
  it('stand in every ride area, a few in each, in all eight designs', () => {
    for (const a of map.rideAreas) { const mine = stalls.filter((s) => s.area === a.id); expect(mine.length, a.id).toBeGreaterThanOrEqual(3); expect(mine.length).toBeLessThanOrEqual(lotsIn(a.id).length); for (const s of mine) expect(lotsIn(a.id)).toContain(s.kind); expect(new Set(mine.map((s) => s.kind)).size, a.id).toBe(mine.length); }
    expect(new Set(stalls.map((s) => s.kind))).toEqual(new Set(kinds));
  });
  it('stay in their area, off the paths, the stands, the huts and each other', () => {
    const stands = map.foodLots.flatMap((r) => standsOf(r, map)), huts = servicesOf(map).filter((s) => !s.indoors);
    stalls.forEach((s, i) => {
      const { wide, deep } = stallSize(s.kind), corners = cornersOf({ ...s, wide, deep }), area = map.rideAreas.find((a) => a.id === s.area)!;
      for (const c of corners) {
        expect(inside(c, area.polygon)).toBe(true);
        expect(Math.min(...map.walkways.map((w) => nearestOn(c, w.line).distance))).toBeGreaterThan(STYLE.widths.path / 2);
        for (const q of stands) expect(Math.hypot(q.x - c[0], q.z - c[1])).toBeGreaterThan(STANDS.room.wide / 2);
        for (const h of huts) expect(Math.hypot(h.at[0] - c[0], h.at[1] - c[1])).toBeGreaterThan(STYLE.services.room / 2);
      }
      for (const q of stalls.slice(i + 1)) expect(Math.hypot(q.x - s.x, q.z - s.z)).toBeGreaterThan(12);
    });
  });
  it('look toward the nearest path', () => {
    for (const s of stalls) { const near = map.walkways.map((w) => nearestOn([s.x, s.z], w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)); expect((near.at[0] - s.x) * Math.sin(s.turn) + (near.at[1] - s.z) * Math.cos(s.turn)).toBeGreaterThan(0); }
  });
  it('are kept clear of the rides', () => {
    const room = STYLE.rideRoom as Record<string, number>;
    for (const r of ridesOf(map, takenGround(map))) for (const s of stalls) expect(Math.hypot(r.at[0] - s.x, r.at[1] - s.z)).toBeGreaterThan(room[r.kind]! * 0.9);
  });
  it('fit their ground and carry their names', () => {
    for (const kind of kinds) {
      const p = newParts(), { wide, deep } = stallSize(kind);
      drawStalls(p, [{ kind, area: '', x: 0, z: 0, turn: 0 }], map.signs!.games);
      for (const m of [p.solid, p.glass, p.glow, p.signs]) m.points.forEach((v, i) => { if (i % 3 === 0) expect(Math.abs(v), kind).toBeLessThanOrEqual(wide / 2 + 0.01); if (i % 3 === 1) expect(v).toBeGreaterThanOrEqual(-0.01); if (i % 3 === 2) expect(Math.abs(v), kind).toBeLessThanOrEqual(deep / 2 + 0.05); });
      expect(paintsOf(p.signs).map((q) => JSON.parse(q).text)).toContain(stallName(kind, map.signs!.games).toUpperCase());
      // The numbers of the lanes are the only other lettering.
      expect(paintsOf(p.signs).map((q) => JSON.parse(q).text as string).filter((t) => !/^\d?$|^ $/.test(t) && t !== stallName(kind, map.signs!.games).toUpperCase())).toEqual([]);
    }
  });
});
