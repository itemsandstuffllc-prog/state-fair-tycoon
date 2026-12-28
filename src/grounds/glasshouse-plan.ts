import data from './glasshouse.json';
import type { Light } from './ground.ts';
import type { GroundsMap, Point } from './map.ts';
import { closed, inside, nearestOn, turnTo } from './shapes.ts';

/** Every size, colour and count of the glasshouse. The numbers live in glasshouse.json, in metres. */
export const GLASSHOUSE = data;

/** The look in the map that is drawn as a glasshouse. */
export const GLASS_LOOK = 'glass-house';

/** Where a glasshouse stands on the grounds: its outline with the porch, its forecourt, and the path that joins it to a walkway. */
export interface GlasshouseSite { id: string; name: string; at: Point; turn: number; house: Point[]; yard: Point[]; path: Point[] }

/** A point of the glasshouse's own ground, across and then toward its front, in scene units. */
const spot = (at: Point, turn: number, x: number, z: number): Point => { const c = Math.cos(turn), s = Math.sin(turn); return [at[0] + x * c + z * s, at[1] + z * c - x * s]; };

/** Every glasshouse on the map. The front looks at the nearest walkway. The path leaves the side of the forecourt, goes in under the park's gate where the map has one, and ends on that walkway. */
export function glasshousesOf(map: GroundsMap): GlasshouseSite[] {
  const { size, porch, yard, path } = GLASSHOUSE, w = size.wide / 2, l = size.long / 2, y = yard.wide / 2, nearest = (p: Point): Point => map.walkways.map((k) => nearestOn(p, k.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at;
  return map.attractions.filter((a) => a.look === GLASS_LOOK).map(({ id, name, at }) => {
    const way = nearest(at), turn = turnTo([way[0] - at[0], way[1] - at[1]]), put = (x: number, z: number): Point => spot(at, turn, x, z), p = porch.wide / 2, front = l + porch.deep;
    const gate = map.attractions.find((a) => a.look === 'timber-arch')?.at, middle = l + yard.deep / 2, through: Point[] = [];
    // The side of the forecourt that the gate is on.
    let side = 1;
    if (gate) {
      const end = nearest(gate), far = Math.hypot(end[0] - gate[0], end[1] - gate[1]) || 1;
      through.push([gate[0] - ((end[0] - gate[0]) / far) * path.gate, gate[1] - ((end[1] - gate[1]) / far) * path.gate], gate, end);
      const [a, b] = [put(y, middle), put(-y, middle)].map((q) => Math.hypot(q[0] - gate[0], q[1] - gate[1])) as [number, number];
      side = a < b ? 1 : -1;
    } else through.push(way);
    return {
      id, name, at, turn,
      house: [put(-w, -l), put(w, -l), put(w, l), put(p, l), put(p, front), put(-p, front), put(-p, l), put(-w, l)],
      yard: [put(-y, l), put(y, l), put(y, l + yard.deep), put(-y, l + yard.deep)],
      path: gate ? [put(side * (y - 1), middle), put(side * (y + path.out), middle), ...through] : [put(0, l + yard.deep - 1), ...through],
    };
  });
}

/** Tells whether a tree at a point would stand in a glasshouse, on its forecourt or over its path. */
export function glasshouseGround(map: GroundsMap): (p: Point) => boolean {
  const { trees, path } = GLASSHOUSE, sites = glasshousesOf(map);
  const by = (p: Point, ring: readonly Point[]): boolean => inside(p, ring) || nearestOn(p, closed(ring)).distance < trees.house;
  return (p) => sites.some((s) => by(p, s.house) || by(p, s.yard) || nearestOn(p, s.path).distance < path.wide / 2 + trees.path);
}

/** The warm light that a glasshouse throws at night, for the picture of light on the ground. */
export function glasshouseLights(map: GroundsMap): Light[] {
  return glasshousesOf(map).flatMap(({ at, turn }) => GLASSHOUSE.night.map(({ z, reach, power, color }): Light => ({ at: spot(at, turn, 0, z), reach, power, color: color as [number, number, number] })));
}
