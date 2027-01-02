import data from '../../../src/grounds/map.json';
import { withPlots } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import source from '../../../assets/data/ohio/map.json';
import closer from '../../../tools/map/closer.json';
import { shrink } from '../../../tools/map/closer.ts';
import { solidsOf } from '../../../src/crowd/ground.ts';
import { Walks } from '../../../src/crowd/walk.ts';

/** The real map, its network, and a plain way to ask what is in the way at a spot, worked out from the outlines and not from the network's own cells. */
export const map = withPlots(sceneMap(readMap(data)));
export const walks = new Walks(map);

/** Where a spot of the source map, in scene units, lies on the closer one. The tests name places by where they are on the source map. */
export const spotAt = (x: number, z: number): Point => { const { width, height } = source.bounds.frame, now = map.bounds.frame; return [shrink(x + width / 2, closer.east) - now.width / 2, now.height / 2 - shrink(height / 2 - z, closer.north)]; };

type Thing = { what: string; far: (p: Point) => number; box: [number, number, number, number] };
const solids = solidsOf(map), boxOf = (ring: readonly Point[], by: number): Thing['box'] => { const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); return [Math.min(...xs) - by, Math.min(...zs) - by, Math.max(...xs) + by, Math.max(...zs) + by]; };
const things: Thing[] = [
  ...solids.rings.map(({ ring, what }): Thing => ({ what, box: boxOf(ring, 2), far: (p) => (inside(p, ring) ? -1 : 1) * nearestOn(p, closed(ring)).distance })),
  ...solids.rounds.map(({ at, r, what }): Thing => ({ what, box: boxOf([at], r + 2), far: (p) => Math.hypot(p[0] - at[0], p[1] - at[1]) - r })),
  ...solids.lines.map(({ line, r, what }): Thing => ({ what, box: boxOf(line, 2), far: (p) => nearestOn(p, line).distance - r })),
];
const bins = new Map<string, Thing[]>();
for (const t of things) for (let i = Math.floor(t.box[0] / 20); i <= Math.floor(t.box[2] / 20); i++) for (let j = Math.floor(t.box[1] / 20); j <= Math.floor(t.box[3] / 20); j++) { const k = `${i},${j}`; bins.set(k, [...(bins.get(k) ?? []), t]); }

/** The nearest solid thing within two metres of a spot, and how far off it is. Below zero is inside it. */
export function nearestThing(x: number, z: number, skip: readonly string[] = []): { what: string; far: number } {
  let best = { what: 'nothing', far: 2 };
  for (const t of bins.get(`${Math.floor(x / 20)},${Math.floor(z / 20)}`) ?? []) if (!skip.includes(t.what) && x >= t.box[0] && x <= t.box[2] && z >= t.box[1] && z <= t.box[3]) { const far = t.far([x, z]); if (far < best.far) best = { what: t.what, far }; }
  return best;
}
