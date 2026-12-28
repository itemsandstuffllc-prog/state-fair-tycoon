import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { boothsOf, furnitureOf, servicesOf, smallPaths, standsOf, withPlots } from '../../../src/grounds/layout.ts';
import { mainWays, readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { glasshousesOf } from '../../../src/grounds/glasshouse-plan.ts';
import { closed, inside, lengthOf, nearestOn, pointAlong } from '../../../src/grounds/shapes.ts';

const map = withPlots(sceneMap(readMap(data))), paths = smallPaths(map);
const spot = (id: string): Point => [...map.attractions, ...map.landmarks, ...map.stages].find((f) => f.id === id)!.at!;
const steps = (line: readonly Point[]): Point[] => { const n = Math.ceil(lengthOf(line) * 2); return Array.from({ length: n + 1 }, (_, i) => pointAlong(line, (lengthOf(line) * i) / n).at); };
const reach = (p: Point): number => Math.min(...paths.map((w) => nearestOn(p, w.line).distance));

describe('the small paths of the nature park and the cattle yards', () => {
  it('are small, with a width of their own', () => {
    // Four in the park, and the one by the cattle yards.
    expect(paths).toHaveLength(5);
    expect(paths.at(-1)!.id).toBe('cattle-yard-path');
    for (const w of paths) { expect(w.width).toBeGreaterThanOrEqual(3); expect(w.width).toBeLessThanOrEqual(6); }
  });
  it('run under the park gate and come close to every place in the park', () => {
    expect(reach(spot('nature-park-entrance'))).toBeLessThan(0.1);
    for (const [id, far] of [['songbird-walk', 11], ['butterfly-house', 20], ['the-big-redbird', 9], ['the-giant-ear-of-corn', 11], ['timber-amphitheater', 13]] as const) expect(reach(spot(id)), id).toBeLessThan(far);
  });
  it('are all joined to each other and to a main way', () => {
    const joined = [...mainWays(map)], left = [...paths], start = joined.length;
    for (let i = 0; i < paths.length; i++) { const k = left.findIndex((w) => [w.line[0]!, w.line.at(-1)!].some((p) => joined.some((j) => nearestOn(p, j.line).distance < 0.1))); if (k >= 0) joined.push(...left.splice(k, 1)); }
    expect(joined.length - start).toBe(paths.length);
  });
  it('cross no building, water, plot, stand, booth, hut, tree, glasshouse or landmark', () => {
    const { trees } = furnitureOf(map), house = glasshousesOf(map)[0]!.house, solid = [...map.buildings.map((b) => b.polygon), ...map.water.map((w) => w.polygon), ...map.parcels.flatMap((p) => (p.polygon ? [p.polygon] : [])), house];
    const things = [...map.foodLots.flatMap((r) => standsOf(r, map)), ...map.merchandise.flatMap((r) => boothsOf(r, map)), ...servicesOf(map).filter((s) => !s.indoors).map((s) => ({ x: s.at[0], z: s.at[1] }))];
    for (const w of paths) {
      const half = w.width! / 2;
      for (const p of steps(w.line)) for (const ring of solid) { expect(inside(p, ring), w.id).toBe(false); expect(nearestOn(p, closed(ring)).distance, w.id).toBeGreaterThan(half); }
      for (const t of things) expect(nearestOn([t.x, t.z], w.line).distance, w.id).toBeGreaterThan(half + 4);
      for (const t of [...trees.oaks, ...trees.pines]) expect(nearestOn([t.x, t.z], w.line).distance, w.id).toBeGreaterThan(half + 2);
      for (const id of ['songbird-walk', 'the-big-redbird', 'the-giant-ear-of-corn', 'timber-amphitheater']) expect(nearestOn(spot(id), w.line).distance, `${w.id} ${id}`).toBeGreaterThan(half + 3.5);
    }
  });
  it('have lamps of their own, off the path', () => {
    const near = furnitureOf(map).lamps.filter((l) => reach(l) < 7);
    expect(near.length).toBeGreaterThan(4);
    for (const l of near) expect(reach(l)).toBeGreaterThan(2.5);
  });
});
