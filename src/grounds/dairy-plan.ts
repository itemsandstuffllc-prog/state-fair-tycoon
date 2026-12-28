import { doorSide, lookOf, sideFacing } from './buildings.ts';
import data from './dairy.json';
import type { Building, GroundsMap, Point } from './map.ts';
import { boxOf } from './shapes.ts';

/** The measures, words and colours of the dairy building. They live in dairy.json, in metres. */
export const DAIRY = data;

/** Where the dairy building stands: its middle, the way its front looks, how wide it is along its front and how deep behind it. */
export interface DairyFrame { x: number; z: number; turn: number; wide: number; deep: number }

/** The frame of a dairy building whose front looks at a point. */
export function dairyFrame(b: Building, toward: Point): DairyFrame {
  const box = boxOf(b.polygon), side = sideFacing(box, toward), along = side % 2 === 0;
  return { x: box.x, z: box.z, turn: box.turn + [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]!, wide: along ? box.length : box.width, deep: along ? box.width : box.length };
}

/** A spot of the building's own ground, across its front and out from its middle, on the fair's ground. */
const from = (f: DairyFrame, x: number, z: number): Point => [f.x + x * Math.cos(f.turn) + z * Math.sin(f.turn), f.z - x * Math.sin(f.turn) + z * Math.cos(f.turn)];

/** The middle of the doors of the dairy building in its front wall, and the way they look. Null for any other building. */
export function dairyDoor(b: Building, map: GroundsMap): { at: Point; turn: number } | null {
  if (lookOf(b) !== 'dairy-barn') return null;
  const f = dairyFrame(b, doorSide(b, map));
  return { at: from(f, f.wide / 2 - data.door.in, f.deep / 2), turn: f.turn };
}

/** Where the tables and the bins stand before the building: across from its middle, out from its front wall, and how much round ground each takes. */
export function dairySpots(f: DairyFrame): { x: number; z: number; r: number; kind: 'table' | 'bin' }[] {
  const left = -f.wide / 2 + data.wing.wide, door = f.wide / 2 - data.door.in;
  return [...data.tables.map(([x, z]) => ({ x: left + x!, z: f.deep / 2 + z!, r: data.table, kind: 'table' as const })), ...data.bins.map((x) => ({ x: door + x, z: f.deep / 2 + 0.7, r: 0.4, kind: 'bin' as const }))];
}

/** The tables and bins before every dairy building, on the fair's ground. Guests walk round them. */
export function dairyOutside(map: GroundsMap): { at: Point; r: number }[] {
  return map.buildings.filter((b) => lookOf(b) === 'dairy-barn').flatMap((b) => { const f = dairyFrame(b, doorSide(b, map)); return dairySpots(f).map((s) => ({ at: from(f, s.x, s.z), r: s.r })); });
}
