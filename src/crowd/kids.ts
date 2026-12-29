import { furnitureOf } from '../grounds/layout.ts';
import type { GroundsMap, Point } from '../grounds/map.ts';
import { closed, inside, nearestOn } from '../grounds/shapes.ts';
import { CROWD } from '../people/settings.ts';

// How many of the guests are children, and which ground is made for them. The designer's rule: the share of children follows the hour and the kind of
// place. The numbers are under "young" in src/people/crowd.json. Which child and which adult somebody is, is not decided here.

const Y = CROWD.young;

/** The share of children among the guests at an hour of the fair's clock, counted from opening: in the places made for children or elsewhere, on Kids Day or on another. */
export function childShare(hour: number, area = false, kidsDay = false): number {
  const list = Y.hours, at = hour + 9, k = list.findIndex(([h]) => h! > at), [a, b] = k < 0 ? [list.at(-1)!, list.at(-1)!] : [list[Math.max(0, k - 1)]!, list[k]!];
  const t = b[0]! > a[0]! ? Math.min(1, Math.max(0, (at - a[0]!) / (b[0]! - a[0]!))) : 0;
  return Math.min(Y.most, (a[1]! + (b[1]! - a[1]!) * t) * (area ? Y.area : 1) * (kidsDay ? Y.kidsDay : 1));
}

/** The ground that the map gives to children: outlines, and spots with some ground round each. */
export interface KidGround { ids: string[]; outlines: (readonly Point[])[]; spots: Point[] }

/** Finds the ground for children on a map: every ride area where the small rides stand, and the buildings and attractions of the map that the data names by their ids. */
export function kidGround(map: GroundsMap): KidGround {
  const { rides } = furnitureOf(map), { buildings, attractions } = Y.map;
  const areas = map.rideAreas.filter((a) => rides.some((r) => r.kind === 'small' && inside(r.at, a.polygon))), houses = map.buildings.filter((b) => buildings.includes(b.id)), spots = map.attractions.filter((a) => attractions.includes(a.id));
  return { ids: [...areas, ...houses, ...spots].map((f) => f.id), outlines: [...areas, ...houses].map((f) => f.polygon), spots: spots.map((a) => a.at) };
}

/** True when a spot is on the children's ground or right beside it. */
export const onKidGround = (g: KidGround, p: Point): boolean => g.outlines.some((o) => inside(p, o) || nearestOn(p, closed(o)).distance < Y.beside) || g.spots.some((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < Y.round);
