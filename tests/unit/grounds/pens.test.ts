import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { ANIMALS } from '../../../src/grounds/animals.ts';
import { newParts, drawBuilding } from '../../../src/grounds/buildings.ts';
import { pensOf, standsOf, takenGround, yardsOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { animalsIn, cornersOf, isOpenBarn } from '../../../src/grounds/pens.ts';
import { inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), barns = map.buildings.filter(isOpenBarn), pens = pensOf(map), yards = yardsOf(map), animals = animalsIn(pens);

describe('the open barns', () => {
  it('are the barns of the barns\' own zone', () => {
    expect(barns.length).toBe(5);
    expect(barns.every((b) => b.kind === 'barn' && b.zone === STYLE.barns.zone)).toBe(true);
  });
  it('have pens inside their walls, and none across another', () => {
    for (const b of barns) {
      const mine = pens.filter((p) => p.barn === b.id && !p.yard);
      expect(mine.length, b.id).toBeGreaterThan(8);
      mine.forEach((p, i) => {
        for (const c of cornersOf(p, -0.1)) expect(inside(c, b.polygon), b.id).toBe(true);
        for (const q of mine.slice(i + 1)) expect(inside([q.x, q.z], cornersOf(p)), b.id).toBe(false);
      });
    }
  });
  it('are open above a low wall', () => {
    const p = newParts();
    drawBuilding(p, barns[0]!, [0, 0]);
    expect(p.glass.triangles).toBe(0);
    expect(p.solid.triangles).toBeGreaterThan(500);
  });
  it('have yards that keep off the walkways, the buildings, the stands and each other', () => {
    const stands = map.foodLots.flatMap((r) => standsOf(r, map)), taken = takenGround(map);
    expect(yards.length).toBeGreaterThan(4);
    yards.forEach((y, i) => {
      for (const c of [...cornersOf(y), [y.x, y.z] as const]) {
        expect(Math.min(...map.walkways.map((w) => nearestOn(c, w.line).distance))).toBeGreaterThan(STYLE.widths.path / 2);
        expect(map.buildings.some((b) => inside(c, b.polygon))).toBe(false);
        expect(stands.some((s) => Math.hypot(s.x - c[0], s.z - c[1]) < 5)).toBe(false);
        for (const q of yards.slice(i + 1)) expect(inside(c, cornersOf(q))).toBe(false);
      }
      expect(taken.free([y.x, y.z])).toBe(false);
    });
  });
});

describe('the animals', () => {
  it('are all five kinds, the same each time, and only a few hundred', () => {
    expect(new Set(animals.map((a) => a.kind))).toEqual(new Set(Object.keys(ANIMALS)));
    expect(animalsIn(pens)).toEqual(animals);
    expect(animals.length).toBeLessThan(500);
  });
  it('stand inside a pen and not in each other', () => {
    animals.forEach((a, i) => {
      expect(pens.some((p) => inside([a.x, a.z], cornersOf(p)))).toBe(true);
      for (const b of animals.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.8);
    });
  });
  it('stand on the ground, each kind a shape of its own', () => {
    const counts = Object.values(ANIMALS).map((make) => { const m = make(); expect(Math.min(...m.points.filter((_, k) => k % 3 === 1))).toBe(0); expect(m.triangles).toBeLessThan(300); return m.points.join(); });
    expect(new Set(counts).size).toBe(counts.length);
  });
});
