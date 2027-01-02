import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { drawSpots } from '../../../src/grounds/features.ts';
import { clear, drawButterfly, drawGlasshouse, glasshouseRoof } from '../../../src/grounds/glasshouse.ts';
import { GLASSHOUSE, glasshouseGround, glasshouseLights, glasshousesOf } from '../../../src/grounds/glasshouse-plan.ts';
import { boothsOf, servicesOf, smallPaths, standsOf, takenGround, treeKinds, treesOf } from '../../../src/grounds/layout.ts';
import { mainWays, readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { geometryOf } from '../../../src/grounds/materials.ts';
import { Model, heightIn } from '../../../src/grounds/model.ts';
import { closed, inside, nearestOn, pointAlong, lengthOf, turnTo } from '../../../src/grounds/shapes.ts';
import { showcaseGround } from '../../../src/grounds/showcase-plan.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), place = (id: string) => map.attractions.find((a) => a.id === id)!, house = place('butterfly-house'), birds = place('songbird-walk');
const site = glasshousesOf(map)[0]!, { size } = GLASSHOUSE, path = map.walkways.find((w) => w.id === 'park-path-butterfly-house')!;

/** Points every half metre along a line. */
const along = (line: readonly Point[]): Point[] => { const n = Math.ceil(lengthOf(line) * 2); return Array.from({ length: n + 1 }, (_, i) => pointAlong(line, (lengthOf(line) * i) / n).at); };
/** The least gap between two outlines, or zero when they overlap. */
const gap = (a: readonly Point[], b: readonly Point[]): number => (along(closed(a)).some((p) => inside(p, b)) || along(closed(b)).some((p) => inside(p, a)) ? 0 : Math.min(...along(closed(a)).map((p) => nearestOn(p, closed(b)).distance)));
/** A rectangle that looks along a turn. */
const box = ([x, z]: Point, turn: number, wide: number, deep: number): Point[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]): Point => [x + (u * wide * Math.cos(turn) + v * deep * Math.sin(turn)) / 2, z + (v * deep * Math.cos(turn) - u * wide * Math.sin(turn)) / 2]);
const birdHouse = (): Point[] => { const way = mainWays(map).map((w) => nearestOn(birds.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at; return box(birds.at, turnTo([way[0] - birds.at[0], way[1] - birds.at[1]]), 16.4, 10.6); };

describe('the look of the butterfly house', () => {
  it('is a glasshouse, and the bird house keeps its timber and mesh', () => {
    expect(house.look).toBe('glass-house');
    expect(birds.look).toBe('mesh-house');
    expect(map.attractions.filter((a) => a.look === 'glass-house')).toHaveLength(1);
  });
  it('has straight sides and a roof that rises to its point in the middle', () => {
    const roof = glasshouseRoof(), high = heightIn(roof);
    expect(high([0, 0])).toBeCloseTo(size.ridge, 6);
    for (const s of [-1, 1]) expect(high([0, (s * size.wide) / 2])).toBeCloseTo(size.eaves, 6);
    roof.slice(1).forEach(([x, y], i) => { expect(x).toBeGreaterThan(roof[i]![0]); if (x <= 0) expect(y).toBeGreaterThan(roof[i]![1]); else expect(y).toBeLessThan(roof[i]![1]); });
    expect(STYLE.markerHeights['glass-house']).toBeGreaterThan(size.ridge);
  });
  it('has a butterfly whose wings mirror each other exactly', () => {
    const m = new Model(), key = (flip: number): string[] => m.colors.flatMap((c, i) => (i % 3 ? [] : [`${c} ${[0, 1, 2].map((k) => [m.points[(i + k) * 3]! * flip, m.points[(i + k) * 3 + 1]!, m.points[(i + k) * 3 + 2]!].map((v) => (Math.round(v * 1e6) / 1e6 + 0).toFixed(6)).join(',')).sort().join(' ')}`])).sort();
    drawButterfly(m);
    expect(m.triangles).toBeGreaterThan(100);
    expect(key(-1)).toEqual(key(1));
  });
  it('has a butterfly wider than the doors that stays inside the end wall', () => {
    const m = new Model(), high = heightIn(glasshouseRoof()), { porch, butterfly: b, plate } = GLASSHOUSE;
    drawButterfly(m);
    const xs = m.points.filter((_, i) => i % 3 === 0), ys = m.points.filter((_, i) => i % 3 === 1);
    expect(Math.max(...xs) * 2).toBeGreaterThan((porch.doorsAt + porch.doorWide) * 2);
    xs.forEach((x, i) => expect(ys[i]! + b.y).toBeLessThan(high([0, x])));
    expect(Math.min(...ys) + b.y).toBeGreaterThanOrEqual(plate.y + plate.high);
  });
  it('takes the name on its plate from the map', () => {
    const p = newParts(), drawn = newParts();
    drawGlasshouse(p, 'Some Other Name');
    expect(paintsOf(p.signs).map((q) => JSON.parse(q).text)).toEqual(['SOME OTHER NAME']);
    drawSpots(drawn, map);
    expect(paintsOf(drawn.signs).map((q) => JSON.parse(q).text)).toEqual([house.name.toUpperCase()]);
  });
  it('is cheap, and its glass can be seen through while other glass cannot', () => {
    const p = newParts(), plain = new Model(), glass = new Model();
    drawGlasshouse(p, 'X');
    expect(p.solid.triangles + p.glass.triangles + p.glow.triangles + p.signs.triangles).toBeLessThan(9000);
    plain.box(1, 1, 1, 0, 0, 0, '#ffd48a');
    expect(geometryOf([plain]).getAttribute('color').itemSize).toBe(3);
    glass.box(1, 1, 1, 0, 0, 0, clear('#ffffff', 0.4));
    glass.box(1, 1, 1, 0, 0, 0, '#ffd48a');
    const color = geometryOf([glass]).getAttribute('color');
    expect([color.itemSize, color.getW(0), color.getW(30)].map((v) => Math.round(v * 100) / 100)).toEqual([4, 0.4, 1]);
  });
});

describe('the spot of the butterfly house', () => {
  const grounds = [site.house, site.yard];
  it('faces the nearest main way, with a forecourt that the park path runs up to', () => {
    const way = mainWays(map).map((w) => nearestOn(house.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at;
    expect(site.turn).toBeCloseTo(turnTo([way[0] - house.at[0], way[1] - house.at[1]]), 6);
    expect(nearestOn(path.line.at(-1)!, closed(site.yard)).distance).toBeLessThan(0.5);
    // Only the end of the path touches the forecourt, and none of it goes under the house.
    expect(along(path.line).filter((p) => inside(p, site.yard)).length).toBeLessThan(3);
    expect(along(path.line).some((p) => inside(p, site.house))).toBe(false);
  });
  it('keeps the house and forecourt clear of the bird house, the park gate and every other walkway', () => {
    const gate = box(place('nature-park-entrance').at, 0, 14, 14);
    for (const ring of grounds) {
      expect(gap(ring, birdHouse())).toBeGreaterThan(4);
      expect(gap(ring, gate)).toBeGreaterThan(4);
      for (const w of [...map.walkways, map.foodSpine]) if (w !== path) expect(Math.min(...along(closed(ring)).map((p) => nearestOn(p, w.line).distance)), w.id).toBeGreaterThan((w.width ?? STYLE.widths.path) / 2 + 1);
    }
  });
  it('keeps the house and forecourt off buildings, water, plots, stands and huts', () => {
    const solid = [...map.buildings, ...map.water].map((b) => b.polygon), spots = [...map.foodLots.flatMap((r) => standsOf(r, map)), ...map.merchandise.flatMap((r) => boothsOf(r, map)), ...servicesOf(map).filter((s) => !s.indoors).map((s) => ({ x: s.at[0], z: s.at[1] }))];
    for (const ring of solid) { for (const g of grounds) expect(gap(g, ring)).toBeGreaterThan(4); }
    for (const f of map.parcels) if (f.polygon) for (const g of grounds) expect(gap(g, f.polygon), f.id).toBeGreaterThan(2);
    for (const s of spots) { for (const g of grounds) expect(gap(g, [[s.x - 3, s.z - 3], [s.x + 3, s.z - 3], [s.x + 3, s.z + 3]])).toBeGreaterThan(4); }
  });
  it('has no tree in it or over a small path, and leaves every other tree as it was', () => {
    // The ways to the halls move a few trees of their own (see hall-paths.test.ts).
    const over = (p: Point): boolean => glasshouseGround(map)(p) || showcaseGround(map)(p) || smallPaths(map).some((w) => nearestOn(p, w.line).distance < w.width! / 2 + STYLE.trees.pathGap), { oaks, pines } = treeKinds({ ...map, hallPaths: [] }, takenGround(map)), without = { ...map, attractions: map.attractions.map((a) => (a.id === house.id ? { ...a, look: 'mesh-house' } : a)) };
    expect(over(house.at)).toBe(true);
    expect([...oaks, ...pines].some((t) => over([t.x, t.z]))).toBe(false);
    const before = treesOf(without, takenGround(without));
    expect(oaks).toEqual(before.filter((t, i) => i % 5 !== 0 && !over([t.x, t.z])));
    expect(pines).toEqual(before.filter((t, i) => i % 5 === 0 && !over([t.x, t.z])));
  });
  it('throws its light at night from inside and in front', () => {
    const lights = glasshouseLights(map);
    expect(lights).toHaveLength(GLASSHOUSE.night.length);
    for (const l of lights) expect(Math.hypot(l.at[0] - house.at[0], l.at[1] - house.at[1])).toBeLessThan(size.long / 2 + GLASSHOUSE.yard.deep);
  });
});
