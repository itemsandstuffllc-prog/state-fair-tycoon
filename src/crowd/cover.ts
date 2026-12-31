import { lookOf } from '../grounds/buildings.ts';
import { dropOffOf, furnitureOf, nearestWay } from '../grounds/layout.ts';
import type { GroundsMap, Point } from '../grounds/map.ts';
import { cornersOf } from '../grounds/pens.ts';
import { SHOWCASE, showcasesOf } from '../grounds/showcase-plan.ts';
import { closed, grow, inside, lengthOf, outward, pointAlong, turnTo } from '../grounds/shapes.ts';
import { plainGrade, standLook } from '../grounds/stands.ts';
import type { Grade } from '../grounds/stands.ts';
import { STANDS, massOf } from '../grounds/style.ts';
import { standsIn } from './ground.ts';
import { CROWD } from './settings.ts';

// Where people can wait out of the rain or the sun: along the walls of the halls and barns, whose roofs reach out over them, at the counters under the awnings of
// the food stands, at the bus stop, under the big umbrella, and, for shade only, under more of the trees. It is worked out from what the page draws.

const C = CROWD.cover;

/** A spot out of the weather and which way to look from it. */
interface Spot { x: number; z: number; turn: number }
/** Somewhere to wait out of the weather: what it is, the ground it keeps dry, or none under a tree, and its spots, side by side. By is where people come to it from, where that is not the middle of its spots: a counter has no way along it. */
export interface Cover { id: string; kind: 'eave' | 'awning' | 'stop' | 'umbrella' | 'tree'; dry: Point[] | null; spots: Spot[]; by?: Spot }

/** The buildings with a plain roof that reaches out far enough to stand under. Those with a front of their own are left out. */
const eaved = (map: GroundsMap): { id: string; ring: Point[]; over: number }[] => map.buildings.flatMap((b) => {
  const look = lookOf(b), m = massOf(b.kind, look);
  return b.zone && b.kind !== 'stage' && m.height > 0 && m.over >= C.eave.least && !['showcase-hall', 'dairy-barn', 'restroom-block'].includes(look ?? '') ? [{ id: b.id, ring: outward(b.polygon), over: m.over }] : [];
});

/** The awnings that food stands hold out over their counters: the ground under each, and the stand's middle and turn. */
const awnings = (map: GroundsMap, gradeOf: (index: number) => Grade): { id: string; x: number; z: number; turn: number; wide: number; from: number; to: number; dry: Point[] }[] => standsIn(map, gradeOf).flatMap((s) => {
  const { type } = standLook(s.index, gradeOf(s.index));
  if (!C.awning.types.includes(type)) return [];
  const { slope } = (STANDS.types as unknown as Record<string, { slope: { x: number; wide: number; front: number[] } }>)[type]!, k = s.scale, wide = slope.wide * k, to = slope.front[1]! * k + C.awning.past, deep = to, m = to / 2;
  return [{ id: `${s.row}-${s.index + 1}`, x: s.x, z: s.z, turn: s.turn, wide, from: s.front, to, dry: cornersOf({ x: s.x + Math.sin(s.turn) * m, z: s.z + Math.cos(s.turn) * m, turn: s.turn, wide, deep }) }];
});

/** Every place on the grounds to wait out of the weather, and which ground stays dry in the rain. */
export function coversOf(map: GroundsMap, gradeOf: (index: number) => Grade = plainGrade): Cover[] {
  const out: Cover[] = [], { eave, awning, stop, tree } = C;
  for (const { id, ring, over } of eaved(map)) {
    const dry = grow(ring, over), wall = closed(grow(ring, eave.off)), long = lengthOf(wall), n = Math.floor(long / eave.gap);
    const line = Array.from({ length: n }, (_, i): Spot => { const { at, along } = pointAlong(wall, (i + 0.5) * eave.gap), way: Point = [along[1], -along[0]], off = inside([at[0] + way[0] * 0.5, at[1] + way[1] * 0.5], closed(grow(ring, eave.off))) ? -1 : 1; return { x: at[0], z: at[1], turn: turnTo([way[0] * off, way[1] * off]) }; });
    for (let i = 0; i < n; i += eave.group) out.push({ id: `${id}-eave-${i / eave.group + 1}`, kind: 'eave', dry: i ? null : dry, spots: line.slice(i, i + eave.group) });
  }
  for (const a of awnings(map, gradeOf)) {
    const c = Math.cos(a.turn), s = Math.sin(a.turn), z = a.from + awning.off, spots: Spot[] = [];
    // The middle of the counter is left to those who are served.
    for (const side of [-1, 1]) for (let x = awning.from; x <= a.wide / 2; x += awning.gap) spots.push({ x: a.x + c * x * side + s * z, z: a.z - s * x * side + c * z, turn: a.turn });
    const step = a.from + awning.out;
    out.push({ id: `${a.id}-awning`, kind: 'awning', dry: a.dry, spots, by: { x: a.x + s * step + c * awning.from, z: a.z + c * step - s * awning.from, turn: a.turn + Math.PI } });
  }
  const bus = dropOffOf(map);
  if (bus) {
    const way = nearestWay(bus.at, map.walkways).at, turn = turnTo([way[0] - bus.at[0], way[1] - bus.at[1]]), c = Math.cos(turn), s = Math.sin(turn), at = (x: number, z: number): Point => [bus.at[0] + x * c + z * s, bus.at[1] - x * s + z * c], [wide, deep, mid] = stop.roof as [number, number, number], m = at(0, mid);
    const spots = stop.rows.flatMap((z) => Array.from({ length: Math.floor(stop.wide / stop.gap) }, (_, i): Spot => { const [x, y] = at((i + 0.5) * stop.gap - stop.wide / 2, z); return { x, z: y, turn }; }));
    out.push({ id: 'bus-stop', kind: 'stop', dry: cornersOf({ x: m[0], z: m[1], turn, wide, deep }), spots });
  }
  // The umbrella keeps dry what is under its shade as drawn. The round of ground it takes is wider, since the tables stand round it.
  for (const h of showcasesOf(map)) for (const q of h.standing) if (q.kind === 'umbrella') out.push({ id: `${h.id}-umbrella`, kind: 'umbrella', dry: Array.from({ length: 16 }, (_, i): Point => [q.at[0] + Math.sin((i / 8) * Math.PI) * SHOWCASE.umbrella.shade.r, q.at[1] + Math.cos((i / 8) * Math.PI) * SHOWCASE.umbrella.shade.r]), spots: [] });
  // In the heat of the day the sun stands from the southeast to the southwest, so the shade of a tree lies to its north.
  furnitureOf(map).trees.oaks.forEach((t, i) => { const size = t.scale ?? 1; if (nearestWay([t.x, t.z], map.walkways).distance < tree.near) out.push({ id: `tree-shade-${i}`, kind: 'tree', dry: null, spots: tree.spots.map(([x, z]): Spot => ({ x: t.x + x! * size, z: t.z + z! * size, turn: turnTo([x!, z!]) })) }); });
  return out;
}

/** The part of each cell of a picture of the ground that a roof keeps dry, written into the fourth channel: 255 is out in the rain, 0 is dry. The cells run as those of the picture of the lamps. */
export function dryInto(bytes: Uint8Array, dry: readonly (readonly Point[])[], size: { width: number; height: number }, columns: number, rows: number): void {
  const cw = size.width / columns, ch = size.height / rows, fine = 4;
  for (const ring of dry) {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), a = Math.max(0, Math.floor((Math.min(...xs) + size.width / 2) / cw)), b = Math.min(columns - 1, Math.floor((Math.max(...xs) + size.width / 2) / cw)), c = Math.max(0, Math.floor((Math.min(...zs) + size.height / 2) / ch)), d = Math.min(rows - 1, Math.floor((Math.max(...zs) + size.height / 2) / ch));
    for (let row = c; row <= d; row++) for (let column = a; column <= b; column++) {
      let n = 0;
      for (let i = 0; i < fine; i++) for (let j = 0; j < fine; j++) if (inside([(column + (i + 0.5) / fine) * cw - size.width / 2, (row + (j + 0.5) / fine) * ch - size.height / 2], ring)) n++;
      const at = (row * columns + column) * 4 + 3;
      bytes[at] = Math.min(bytes[at]!, Math.round(255 * (1 - n / (fine * fine))));
    }
  }
}
