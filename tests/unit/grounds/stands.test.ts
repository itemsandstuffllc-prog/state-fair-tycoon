import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import type { Copy } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { inside, nearestOn, turnTo } from '../../../src/grounds/shapes.ts';
import { GRADES, bodyFor, drawStand, gradeSetting, plainGrade, standGround, standLook } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), rows = map.foodLots.filter((r) => r.line), stands = rows.flatMap((r) => standsOf(r, map)), types = Object.keys(STANDS.types);

describe('where the stands stand', () => {
  const { wide, deep } = STANDS.room;
  /** The outline of a stand's ground, as points round its edge. */
  const edge = (s: Copy): Point[] => [-1, -0.5, 0, 0.5, 1].flatMap((u) => [-1, 0, 1].map((v): Point => { const a = (u * wide * s.scale!) / 2, b = (v * deep * s.scale!) / 2; return [s.x + a * Math.cos(s.turn) + b * Math.sin(s.turn), s.z - a * Math.sin(s.turn) + b * Math.cos(s.turn)]; }));
  it('has as many as the map counts', () => { for (const row of rows) expect(standsOf(row, map).length, row.id).toBe(row.count); });
  it('has none on a walkway, in a building or on another stand', () => {
    stands.forEach((s, i) => {
      for (const p of edge(s)) {
        expect(Math.min(...map.walkways.map((w) => nearestOn(p, w.line).distance)), `stand ${i}`).toBeGreaterThan(STYLE.widths.path / 2);
        expect(map.buildings.some((b) => inside(p, b.polygon)), `stand ${i}`).toBe(false);
      }
      for (const q of stands.slice(i + 1)) expect(Math.hypot(q.x - s.x, q.z - s.z), `stand ${i}`).toBeGreaterThan(wide * Math.min(s.scale!, q.scale!));
    });
  });
  it('keeps every stand near its own row', () => { for (const row of rows) for (const s of standsOf(row, map)) expect(nearestOn([s.x, s.z], row.line!).distance, row.id).toBeLessThan(20); });
  it('looks toward the nearest walkway, and lines the food street on both sides', () => {
    const street = rows.filter((r) => r.zone === map.foodSpine.zone);
    expect(street.length).toBe(2);
    const sides = street.map((r) => standsOf(r, map).map((s) => {
      const near = map.walkways.map((w) => nearestOn([s.x, s.z], w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)), to = turnTo([near.at[0] - s.x, near.at[1] - s.z]);
      expect(Math.cos(s.turn - to), r.id).toBeGreaterThan(0.3);
      return Math.sign(s.x - nearestOn([s.x, s.z], map.foodSpine.line).at[0]);
    }));
    expect(new Set(sides[0]).size).toBe(1); expect(new Set(sides[1]).size).toBe(1); expect(sides[0]![0]).toBe(-sides[1]![0]!);
  });
});

describe('what the stands look like', () => {
  it('picks the same look for the same stand every time', () => { for (const i of [0, 7, 105]) expect(standLook(i, 2)).toEqual(standLook(i, 2)); });
  it('has at least four types and six signs, all in use, with no two neighbours alike', () => {
    const looks = stands.map((_, i) => standLook(i, 2));
    expect(types.length).toBeGreaterThanOrEqual(4);
    expect(new Set(looks.map((l) => l.type)).size).toBe(types.length);
    expect(new Set(looks.map((l) => l.sign)).size).toBe(6);
    looks.slice(1).forEach((l, i) => { expect(l.type).not.toBe(looks[i]!.type); expect(l.main).not.toBe(looks[i]!.main); });
    // Each family turns up with each sign.
    expect(new Set(looks.map((l) => `${l.family} ${l.sign}`)).size).toBe(STANDS.families.length * 6);
  });
  it('gets brighter and taller with its grade', () => {
    const strength = (hex: string): number => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
    for (let i = 0; i < 12; i++) {
      const at = GRADES.map((g) => standLook(i, g)), tall = GRADES.map((g) => { const p = newParts(); drawStand(p, standLook(i, g), 1, 'TEST NAME'); return Math.max(...p.signs.points.filter((_, k) => k % 3 === 1)); });
      for (let g = 1; g < 4; g++) { expect(strength(at[g]!.main)).toBeGreaterThan(strength(at[g - 1]!.main)); expect(at[g]!.family).toBe(at[0]!.family); }
      // Lettering on an awning and a board on the ground do not reach above the roof.
      if (!['awning', 'sandwich'].includes(at[0]!.sign)) expect(tall[3]).toBeGreaterThan(tall[0]! + 0.3);
    }
  });
  it('keeps every type and sign inside the ground it is given, standing on it', () => {
    const { wide, deep } = STANDS.room;
    for (let i = 0; i < 24; i++) for (const g of GRADES) {
      const p = newParts(), xs: number[] = [], zs: number[] = [], ys: number[] = [];
      drawStand(p, standLook(i, g), 1, 'TEST NAME');
      for (const m of [p.solid, p.glass, p.glow, p.signs]) m.points.forEach((v, k) => { [xs, ys, zs][k % 3]!.push(v); });
      const name = `${standLook(i, g).type} ${standLook(i, g).sign}`;
      expect(Math.max(...xs.map(Math.abs)), name).toBeLessThanOrEqual(wide / 2 + 0.01);
      expect(Math.max(...zs.map(Math.abs)), name).toBeLessThanOrEqual(deep / 2 + 0.01);
      expect(Math.min(...ys), name).toBeGreaterThanOrEqual(0);
    }
  });
  it('gives each type a shape of its own', () => {
    const counts = types.map((type) => { const p = newParts(); drawStand(p, { ...standLook(0, 2), type }); return p.solid.triangles; });
    expect(new Set(counts).size).toBe(types.length);
  });
});

describe('the bodies of trucks and trailers', () => {
  const mix = STANDS.mix as unknown as Record<string, Record<string, number>[]>, count = 4000;
  it('follow from the data, the grade and the seed', () => {
    for (const family of STANDS.families) for (const g of GRADES) {
      const shares = mix[family]![g - 1]!, all = Object.values(shares).reduce((a, b) => a + b, 0), got = Array.from({ length: count }, (_, i) => bodyFor(family, i, g));
      expect(got).toEqual(Array.from({ length: count }, (_, i) => bodyFor(family, i, g)));
      expect(new Set(got)).toEqual(new Set(Object.keys(shares)));
      for (const [type, share] of Object.entries(shares)) expect(Math.abs(got.filter((t) => t === type).length / count - share / all), `${family} ${g} ${type}`).toBeLessThan(0.04);
    }
    const bodies = (seed: number): string[] => Array.from({ length: 60 }, (_, i) => bodyFor('truck', i, 2, seed));
    expect(bodies(1)).toEqual(bodies(1));
    expect(bodies(1)).not.toEqual(bodies(2));
  });
  it('use every body on the real rows at every grade that has it, and only measured ones', () => {
    for (const g of GRADES) expect(new Set(stands.map((_, i) => standLook(i, g).type))).toEqual(new Set(STANDS.families.flatMap((f) => Object.keys(mix[f]![g - 1]!))));
    for (const type of types) { expect(STANDS.ground).toHaveProperty(type); expect(STANDS.cards).toHaveProperty(type); }
  });
  it('take their grade from the address only when it makes sense', () => {
    expect(gradeSetting('?stands=4')(7)).toBe(4);
    for (const q of ['', '?stands=9', '?stands=x', '?stands=2.5']) expect(gradeSetting(q)).toBe(plainGrade);
  });
  it('stand on the ground that guests keep off, and have their window on the front', () => {
    for (const type of ['step', 'van', 'tandem']) for (const g of GRADES) {
      const p = newParts(), { wide, back, front } = standGround(type), low: Point[] = [];
      drawStand(p, { ...standLook(0, g), type, sign: 'letters' }, 1, 'TEST NAME');
      for (const m of [p.solid, p.glass, p.glow]) for (let i = 0; i < m.points.length; i += 3) if (m.points[i + 1]! < 2) low.push([m.points[i]!, m.points[i + 2]!]);
      for (const [x, z] of low) { expect(Math.abs(x), `${type} ${g}`).toBeLessThanOrEqual(wide / 2 + 0.02); expect(z, `${type} ${g}`).toBeGreaterThanOrEqual(back - 0.02); expect(z, `${type} ${g}`).toBeLessThanOrEqual(front + 0.02); }
      // The solid ground is no wider than it has to be, and the counter reaches out farther than the far wall does.
      expect(Math.max(...low.map(([x]) => Math.abs(x))), `${type} ${g}`).toBeGreaterThan(wide / 2 - 0.5);
      expect(Math.max(...low.map(([, z]) => z)), `${type} ${g}`).toBeGreaterThan(-Math.min(...low.map(([, z]) => z)));
    }
  });
});
