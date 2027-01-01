import type { Walks } from '../crowd/walk.ts';
import { CROWD } from '../crowd/settings.ts';
import { FURNISH, Quiet, hang } from './furnish.ts';
import type { Hung, Things } from './furnish.ts';
import { furnitureOf } from './layout.ts';
import type { Copy } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import data from './midway-fill.json';
import { MIDWAY } from './midway.ts';
import { closed, inside, nearestOn, random } from './shapes.ts';
import { STYLE } from './style.ts';

// The scenery that fills the open ground between the rides: groups of game tents, trees in planters, beds of grass, strings of bulbs over the walks and paved paths from
// ride to ride. Nobody can visit any of it, so the crowd only walks round it. How it looks is in midway-fill-draw.ts.

/** Counts, sizes and colours of the scenery. They live in midway-fill.json. */
export const FILL = data;

/** A round piece of ground that the crowd walks round. */
export interface Disc { x: number; z: number; r: number }
/** What fills the midway. */
export interface Fill {
  /** The tents, the trees in planters and the grass beds, each with the group it stands in. */
  tents: (Copy & { group: number })[]; trees: (Copy & { group: number })[]; grass: (Disc & { group: number })[];
  /** The poles, which stand inside the groups, and what hangs between them and the ticket booths. Booths come last in the list. */
  poles: Point[]; held: number; hung: Hung;
  /** The middles of the paved paths. */
  paths: (readonly [Point, Point])[];
}

/** The ground that a ride takes, as the crowd knows it. */
export const rideGround = (map: GroundsMap): Disc[] => furnitureOf(map).rides.map(({ kind, at }) => ({ x: at[0], z: at[1], r: (STYLE.rideRoom as Record<string, number>)[kind]! * CROWD.blocks.ride }));

/** Paths from the edge of a ride to the edge of the next: first what joins all the rides of an area, then more of the short ones. None runs through a ride or over another path. */
export function pathsOf(map: GroundsMap): [Point, Point][] {
  const { most, each, clear, start, wide } = data.paths, all = rideGround(map), paths: [Point, Point][] = [];
  for (const area of map.rideAreas) {
    const rides = all.filter((d) => inside([d.x, d.z], area.polygon)), part = rides.map((_, i) => i), held = rides.map(() => 0);
    const pairs = rides.flatMap((a, i) => rides.slice(i + 1).flatMap((b, k) => {
      const far = Math.hypot(a.x - b.x, a.z - b.z), at = (d: number): Point => [a.x + ((b.x - a.x) * d) / far, a.z + ((b.z - a.z) * d) / far], line: [Point, Point] = [at(a.r + start), at(far - b.r - start)];
      return rides.some((q) => q !== a && q !== b && nearestOn([q.x, q.z], line).distance < q.r + wide / 2 + clear) ? [] : [{ i, j: i + 1 + k, line, long: far - a.r - b.r }];
    })).sort((p, q) => p.long - q.long);
    const laid: typeof pairs = [], lay = (p: (typeof pairs)[number]): void => { laid.push(p); held[p.i]!++; held[p.j]!++; };
    const crosses = (p: (typeof pairs)[number]): boolean => laid.some((q) => cross(p.line, q.line));
    for (const p of pairs) if (part[p.i] !== part[p.j] && !crosses(p)) { const from = part[p.j]!, to = part[p.i]!; part.forEach((v, k) => { if (v === from) part[k] = to; }); lay(p); }
    for (const p of pairs) if (!laid.includes(p) && p.long < most && held[p.i]! < each && held[p.j]! < each && !crosses(p)) lay(p);
    paths.push(...laid.map((p) => p.line));
  }
  return paths;
}

/** Whether two straight pieces cross. */
function cross([a, b]: readonly [Point, Point], [c, d]: readonly [Point, Point]): boolean {
  const side = (p: Point, q: Point, r: Point): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/**
 * Fills the open ground of the ride areas. It comes after everything else stands, and keeps a wide walk to all of it, to every line and to every door, and off the paths.
 * The loose net of the crowd gives way to each group, and a group that would cut anybody off is left out. A worn fair has half as many. The same fair always gets the same.
 */
export function plantMidway(map: GroundsMap, walks: Walks, things: Things, booths: readonly Copy[], worn: boolean): Fill {
  const { walk, line, rooms, groups, tries, order, small, paths: P } = data, next = random(data.seed), { ground } = walks, quiet = new Quiet(walks, map, CROWD.ground.body, false, walk), paths = pathsOf(map);
  const fill: Fill = { tents: [], trees: [], grass: [], poles: [], held: 0, hung: { spans: [], flags: [], dark: new Set() }, paths };
  const stood: Disc[] = [...booths.map((b) => ({ x: b.x, z: b.z, r: MIDWAY.booths.room })), ...(Object.keys(things) as (keyof Things)[]).flatMap((k) => (FURNISH.kinds[k].solid ? things[k].map((t) => ({ x: t.x, z: t.z, r: FURNISH.kinds[k].room })) : []))].filter((d) => map.rideAreas.some((a) => inside([d.x, d.z], a.polygon) || nearestOn([d.x, d.z], closed(a.polygon)).distance < walk * 2));
  const all: Disc[] = [], put = (more: number): void => { for (const d of all) ground.stand([d.x, d.z], d.r + more); };
  let group = 0;
  for (const area of map.rideAreas) {
    const xs = area.polygon.map((p) => p[0]), zs = area.polygon.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), wide = Math.max(...xs) - x0, deep = Math.max(...zs) - z0, ways = map.walkways.filter((w) => w.line.some((p, i) => { const q = w.line[i + 1] ?? p, by = STYLE.widths.path * 2; return Math.max(p[0], q[0]) > x0 - by && Math.min(p[0], q[0]) < x0 + wide + by && Math.max(p[1], q[1]) > z0 - by && Math.min(p[1], q[1]) < z0 + deep + by; }));
    const most = Math.round(((data.areas as Record<string, number>)[area.id] ?? 0) * (worn ? data.worn : 1));
    for (let n = 0, missed = 0; n < most && missed < order.length + small.length; ) {
      const names = missed < order.length ? order : small, g = groups[names[(n + missed) % names.length]! as keyof typeof groups];
      let best: { at: (p: readonly number[]) => Point; discs: Disc[]; turn: number } | null = null, room = walk;
      for (let t = 0; t < tries; t++) {
        const x = x0 + next() * wide, z = z0 + next() * deep, turn = next() * Math.PI * 2;
        if (ground.roomAt(x, z) < walk || !inside([x, z], area.polygon)) continue;
        const c = Math.cos(turn), s = Math.sin(turn), at = ([u, v]: readonly number[]): Point => [x + u! * c + v! * s, z - u! * s + v! * c];
        const discs = [...g.tents.map((p) => [p, rooms.tent] as const), ...g.trees.map((p) => [p, rooms.tree] as const), ...g.grass.map((p) => [p, p[2]!] as const)].map(([p, r]): Disc => { const [u, v] = at(p); return { x: u, z: v, r }; });
        // How wide the narrowest walk round the group would be.
        let least = Infinity;
        for (const d of discs) { least = Math.min(least, ground.roomAt(d.x, d.z) - d.r); for (const q of stood) { const u = q.x - d.x, v = q.z - d.z, near = least + q.r + d.r; if (u * u + v * v < near * near) least = Math.sqrt(u * u + v * v) - q.r - d.r; } if (least <= room) break; }
        if (least <= room || discs.some((d) => !inside([d.x, d.z], area.polygon) || paths.some((p) => nearestOn([d.x, d.z], p).distance < d.r + P.wide / 2 + P.clear) || ways.some((w) => nearestOn([d.x, d.z], w.line).distance < d.r + (w.width ?? STYLE.widths.path) / 2 + P.clear) || !quiet.free([d.x, d.z], d.r + line))) continue;
        room = least; best = { at, discs, turn };
      }
      if (!best || !walks.giveWay(best.discs)) { missed++; continue; }
      const { at, discs, turn } = best, own = { group: group++ };
      n++;
      stood.push(...discs); all.push(...discs);
      discs.forEach((d, i) => { if (i < g.tents.length) fill.tents.push({ x: d.x, z: d.z, turn, ...own }); else if (i < g.tents.length + g.trees.length) fill.trees.push({ x: d.x, z: d.z, turn, ...own }); else fill.grass.push({ ...d, ...own }); });
      fill.poles.push(...g.poles.map(at));
    }
  }
  fill.held = fill.poles.length;
  fill.poles.push(...booths.map((b): Point => [b.x, b.z]));
  // The strings hang close over the groups, and then the crowd is told to leave some room for its elbows.
  put(0);
  fill.hung = hang(map, ground, worn, fill.poles);
  put(data.elbow);
  return fill;
}
