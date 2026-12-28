import { describe, expect, it } from 'vitest';
import { drawMass, newParts, roofProfile } from '../../../src/grounds/buildings.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { Model, foldedRing, heightIn } from '../../../src/grounds/model.ts';
import { boxOf, centroid, grow, inside, intoBox, nearestOn, pointAlong, signedArea, slice, spread, Taken } from '../../../src/grounds/shapes.ts';
import { massOf } from '../../../src/grounds/style.ts';

const block: Point[] = [[-20, -10], [20, -10], [20, 10], [-20, 10]], ell: Point[] = [[0, 0], [40, 0], [40, 10], [15, 10], [15, 30], [0, 30]];
const corners = (m: Model): [number, number, number][] => Array.from({ length: m.colors.length }, (_, i) => [m.points[i * 3]!, m.points[i * 3 + 1]!, m.points[i * 3 + 2]!]);
/** Each triangle's normal, scaled by twice its area, with its middle. */
const faces = (m: Model): { n: number[]; c: number[] }[] => {
  const p = corners(m);
  return Array.from({ length: m.triangles }, (_, i) => {
    const [a, b, c] = p.slice(i * 3, i * 3 + 3) as unknown as [number[], number[], number[]], u = b.map((v, k) => v - a[k]!), w = c.map((v, k) => v - a[k]!);
    return { n: [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!], c: a.map((v, k) => (v + b[k]! + c[k]!) / 3) };
  });
};
const flatArea = (m: Model): number => faces(m).reduce((sum, f) => sum + f.n[1]! / 2, 0);

describe('shapes', () => {
  it('lays a box along the longest side, whatever way it is turned', () => {
    const a = 0.5, turned = block.map(([x, z]): Point => [100 + x * Math.cos(a) + z * Math.sin(a), 50 - x * Math.sin(a) + z * Math.cos(a)]), box = boxOf(turned);
    expect(box).toEqual({ x: expect.closeTo(100), z: expect.closeTo(50), turn: expect.closeTo(0.5), length: expect.closeTo(40), width: expect.closeTo(20) });
    turned.forEach((p, i) => intoBox(p, box).forEach((n, k) => expect(n).toBeCloseTo(block[i]![k]!)));
  });
  it('measures, cuts and grows outlines', () => {
    expect(Math.abs(signedArea(ell))).toBe(700);
    expect(centroid(block)).toEqual([expect.closeTo(0), expect.closeTo(0)]);
    expect(Math.abs(signedArea(slice(block, -10, 0)))).toBeCloseTo(400);
    expect(Math.abs(signedArea(grow(block, 2)))).toBeCloseTo(44 * 24);
    expect(inside([5, 20], ell)).toBe(true);
    expect(inside([30, 20], ell)).toBe(false);
  });
  it('walks along lines', () => {
    const line: Point[] = [[0, 0], [10, 0], [10, 10]];
    expect(pointAlong(line, 15).at).toEqual([10, 5]);
    expect(spread(line, 4).map((p) => p.at)).toEqual([[2.5, 0], [7.5, 0], [10, 2.5], [10, 7.5]]);
    expect(nearestOn([4, 3], line)).toMatchObject({ at: [4, 0], distance: 3 });
  });
  it('keeps track of taken ground', () => {
    const taken = new Taken({ width: 100, height: 100 });
    taken.area(block, 4);
    expect(taken.free([0, 0])).toBe(false);
    expect(taken.free([22, 0])).toBe(false);
    expect(taken.free([30, 0])).toBe(true);
    expect(taken.free([60, 0])).toBe(false);
  });
});

describe('models', () => {
  it('faces every side of a solid outward', () => {
    const shapes: ((m: Model) => void)[] = [(m) => m.box(2, 2, 2, 0, -1, 0, '#fff'), (m) => m.round(1, 1, 2, 0, -1, 0, '#fff'), (m) => m.round(1, 0, 2, 0, -1, 0, '#fff'), (m) => m.ball(1, 0, 0, 0, '#fff'), (m) => m.ball(1, 0, 0, 0, '#fff', { fine: true }), (m) => m.bar([-1, -1, -1], [1, 1, 1], 0.2, '#fff'), (m) => m.bar([0, -1, 0], [0, 1, 0], 0.2, '#fff'), (m) => m.walls(block, -1, 1, '#fff')];
    for (const draw of shapes) {
      const m = new Model();
      draw(m);
      expect(m.triangles).toBeGreaterThan(0);
      for (const { n, c } of faces(m)) expect(n[0]! * c[0]! + n[1]! * c[1]! + n[2]! * c[2]!).toBeGreaterThan(-1e-9);
    }
  });
  it('moves, turns and nests', () => {
    const m = new Model();
    m.at(10, 0, 0, Math.PI / 2, () => m.at(0, 1, 5, 0, () => m.tri([0, 0, 0], [0, 0, 1], [1, 0, 0], '#fff')));
    corners(m).forEach((p, i) => p.forEach((n, k) => expect(n).toBeCloseTo([[15, 1, 0], [16, 1, 0], [15, 1, -1]][i]![k]!)));
  });
  it('fills an outline of any shape, facing up', () => {
    const m = new Model();
    m.sheet(ell, 0, '#fff');
    expect(flatArea(m)).toBeCloseTo(700);
  });
});

describe('roofs', () => {
  it('has the right cross section for each kind', () => {
    expect(roofProfile('flat', 20, 6, 0)).toEqual([[-10, 6], [10, 6]]);
    expect(roofProfile('gable', 20, 6, 4)).toEqual([[-10, 6], [0, 10], [10, 6]]);
    const arch = roofProfile('arch', 20, 6, 4);
    expect(arch[0]![1]).toBeCloseTo(6); expect(arch[5]).toEqual([0, 10]); expect(heightIn(arch)([0, 5])).toBeGreaterThan(8);
  });
  it('covers the whole outline, bends at the ridge and keeps the ridge height', () => {
    for (const [roof, ring] of [['gable', block], ['arch', block], ['gable', ell.map(([x, z]): Point => [x - 20, z - 15])]] as const) {
      const m = new Model(), width = boxOf(ring).width;
      m.roof(ring, roofProfile(roof, width, 6, 4), '#fff');
      expect(flatArea(m)).toBeCloseTo(Math.abs(signedArea(ring)), 3);
      const heights = corners(m).map((p) => p[1]);
      expect(Math.max(...heights)).toBeCloseTo(10); expect(Math.min(...heights)).toBeGreaterThan(5.99);
    }
  });
  it('gives the end walls a corner under the ridge', () => {
    expect(foldedRing(block, roofProfile('gable', 20, 6, 4))).toEqual([[-20, -10], [20, -10], [20, 0], [20, 10], [-20, 10], [-20, 0]]);
  });
  it('takes its height and roof from the kind, then from the look', () => {
    expect(massOf('barn').roof).toBe('gable');
    expect(massOf('hall', 'vendor-hall').roof).toBe('flat');
    expect(massOf('no such kind')).toEqual(massOf('other'));
    const p = newParts();
    drawMass(p, block, boxOf(block), massOf('barn'));
    expect(Math.max(...corners(p.solid).map((c) => c[1]))).toBeCloseTo(massOf('barn').height + massOf('barn').rise);
    expect(p.glass.triangles).toBeGreaterThan(0);
  });
});
