import { doorSide, sideFacing } from '../grounds/buildings.ts';
import { dairyDoor } from '../grounds/dairy-plan.ts';
import type { Building, GroundsMap, Point } from '../grounds/map.ts';
import { doorsOf, isOpenBarn } from '../grounds/pens.ts';
import { boxOf, intoBox, turnTo } from '../grounds/shapes.ts';
import { inFront, plainBricksOf, showcasesOf } from '../grounds/showcase-plan.ts';
import { CROWD } from './settings.ts';

const { door: OFF } = CROWD.places;

/** A spot before a door, a step from the wall, and the turn that looks at the door. */
export interface DoorSpot { x: number; z: number; turn: number }

/** Whether guests go into a building. Nobody goes into one that is closed to the public or that stands outside the fair, and a stage has no inside. */
export const isVisited = (b: Building): boolean => !(b.public === false || !b.zone || b.kind === 'stage' || (b.kind === 'service' && b.look !== 'restroom-block'));

/** The doors that guests use, the front door first. The crowd goes to them, and the paths to the halls are laid to them (see tools/map/hall-paths.ts). */
export function doorSpots(b: Building, map: GroundsMap): DoorSpot[] {
  const box = boxOf(b.polygon), c = Math.cos(box.turn), s = Math.sin(box.turn), from = (u: number, v: number): Point => [box.x + u * c + v * s, box.z + v * c - u * s];
  // The showcase hall and the gallery are drawn with one front door, in the middle of the wall that looks at the way.
  const face = [...showcasesOf(map), ...plainBricksOf(map)].find((h) => h.id === b.id)?.frame, door = dairyDoor(b, map);
  if (face) { const [x, z] = inFront(face, 0, OFF); return [{ x, z, turn: face.turn + Math.PI }]; }
  // The dairy building's doors are at one corner of its front.
  if (door) return [{ x: door.at[0] + Math.sin(door.turn) * OFF, z: door.at[1] + Math.cos(door.turn) * OFF, turn: door.turn + Math.PI }];
  if (isOpenBarn(b)) return doorsOf(b.polygon.map((q) => intoBox(q, box))).map((d) => { const at = from(d.at[0] + d.out[0] * OFF, d.at[1] + d.out[1] * OFF), to = from(d.at[0] - d.out[0], d.at[1] - d.out[1]); return { x: at[0], z: at[1], turn: turnTo([to[0] - at[0], to[1] - at[1]]) }; });
  // The front door, and one on each other side of a big hall that has room.
  const front = sideFacing(box, doorSide(b, map));
  return (box.length > 45 ? [front, (front + 2) % 4, (front + 1) % 4, (front + 3) % 4] : [front]).flatMap((side) => {
    const [u, v] = [[0, 1], [1, 0], [0, -1], [-1, 0]][side]!, a = from(u! * (box.length / 2 + 60), v! * (box.width / 2 + 60)), hit = edgeAt(b.polygon, from(0, 0), a);
    if (!hit) return [];
    const d: Point = [a[0] - box.x, a[1] - box.z], l = Math.hypot(...d);
    return [{ x: hit[0] + (d[0] / l) * OFF, z: hit[1] + (d[1] / l) * OFF, turn: turnTo([-d[0], -d[1]]) }];
  });
}

/** Where a line from inside an outline to a spot far away crosses its edge last. */
function edgeAt(ring: readonly Point[], from: Point, to: Point): Point | null {
  let best: Point | null = null, most = -1;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, dx = to[0] - from[0], dz = to[1] - from[1], ex = b[0] - a[0], ez = b[1] - a[1], d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-9) return;
    const t = ((a[0] - from[0]) * ez - (a[1] - from[1]) * ex) / d, u = ((a[0] - from[0]) * dz - (a[1] - from[1]) * dx) / d;
    if (t >= 0 && t <= 1 && u >= -1e-9 && u <= 1 + 1e-9 && t > most) { most = t; best = [from[0] + dx * t, from[1] + dz * t]; }
  });
  return best;
}
