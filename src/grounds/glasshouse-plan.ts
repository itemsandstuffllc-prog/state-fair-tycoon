import data from './glasshouse.json';
import type { Light } from './ground.ts';
import { mainWays } from './map.ts';
import type { GroundsMap, Point } from './map.ts';
import { closed, inside, nearestOn, turnTo } from './shapes.ts';

/** Every size, colour and count of the glasshouse. The numbers live in glasshouse.json, in metres. */
export const GLASSHOUSE = data;

/** The look in the map that is drawn as a glasshouse. */
export const GLASS_LOOK = 'glass-house';

/** Where a glasshouse stands on the grounds: its outline with the porch, and its forecourt. The map's own path leads to the forecourt. */
export interface GlasshouseSite { id: string; name: string; at: Point; turn: number; house: Point[]; yard: Point[] }

/** A point of the glasshouse's own ground, across and then toward its front, in scene units. */
const spot = (at: Point, turn: number, x: number, z: number): Point => { const c = Math.cos(turn), s = Math.sin(turn); return [at[0] + x * c + z * s, at[1] + z * c - x * s]; };

/** Every glasshouse on the map. The front looks at the nearest of the fair's main ways. */
export function glasshousesOf(map: GroundsMap): GlasshouseSite[] {
  const { size, porch, yard } = GLASSHOUSE, w = size.wide / 2, l = size.long / 2, y = yard.wide / 2;
  return map.attractions.filter((a) => a.look === GLASS_LOOK).map(({ id, name, at }) => {
    const way = mainWays(map).map((k) => nearestOn(at, k.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at, turn = turnTo([way[0] - at[0], way[1] - at[1]]), put = (x: number, z: number): Point => spot(at, turn, x, z), p = porch.wide / 2, front = l + porch.deep;
    return {
      id, name, at, turn,
      house: [put(-w, -l), put(w, -l), put(w, l), put(p, l), put(p, front), put(-p, front), put(-p, l), put(-w, l)],
      yard: [put(-y, l), put(y, l), put(y, l + yard.deep), put(-y, l + yard.deep)],
    };
  });
}

/** Tells whether a tree at a point would stand in a glasshouse or on its forecourt. */
export function glasshouseGround(map: GroundsMap): (p: Point) => boolean {
  const { trees } = GLASSHOUSE, sites = glasshousesOf(map);
  const by = (p: Point, ring: readonly Point[]): boolean => inside(p, ring) || nearestOn(p, closed(ring)).distance < trees.house;
  return (p) => sites.some((s) => by(p, s.house) || by(p, s.yard));
}

/** The warm light that a glasshouse throws at night, for the picture of light on the ground. */
export function glasshouseLights(map: GroundsMap): Light[] {
  return glasshousesOf(map).flatMap(({ at, turn }) => GLASSHOUSE.night.map(({ z, reach, power, color }): Light => ({ at: spot(at, turn, 0, z), reach, power, color: color as [number, number, number] })));
}
