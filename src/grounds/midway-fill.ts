import { zoneIndex } from '../crowd/walk.ts';
import type { Slot, Walks } from '../crowd/walk.ts';
import { CROWD } from '../crowd/settings.ts';
import { FURNISH, Quiet, hang } from './furnish.ts';
import type { Hung, Things } from './furnish.ts';
import { furnitureOf, gatePlaza } from './layout.ts';
import type { Copy } from './layout.ts';
import { hallWays } from './map.ts';
import type { GroundsMap, Point } from './map.ts';
import data from './midway-fill.json';
import { MIDWAY, emptyLots } from './midway.ts';
import { closed, inside, nearestOn, random, turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

// The scenery that fills the open ground between the rides and along the middle of the food street and inside the main gate: groups of game tents, trees in planters, beds of grass, strings of bulbs over the walks and paved paths from
// ride to ride. Nobody can visit any of it, so the crowd only walks round it. How it looks is in midway-fill-draw.ts.

/** Counts, sizes and colours of the scenery. They live in midway-fill.json. */
export const FILL = data;

/** A round piece of ground that the crowd walks round. */
export interface Disc { x: number; z: number; r: number }
/** A spot for a cooling station: the simulation's zone it is in, and its place among the spots of that zone. */
export interface CoolSpot { x: number; z: number; turn: number; zone: number; nth: number }
/** What fills the midway. */
export interface Fill {
  /** The tents, the trees in planters and the grass beds, each with the group it stands in. A low tree is under the chairlift, and stays under its chairs. */
  tents: (Copy & { group: number })[]; trees: (Copy & { group: number; low: boolean })[]; grass: (Disc & { group: number; low: boolean })[];
  /** Grass without a kerb, which people may walk over: under the picnic tables, and where a kerb would stand in somebody's only way. */
  open: (Disc & { group: number })[];
  /** The picnic tables in their groups, and the benches beside the lawns and at the cooling spots. */
  tables: (Copy & { group: number })[]; benches: Copy[];
  /** The spots for cooling stations. The first of a zone has the first station. */
  cool: (CoolSpot & { group: number })[];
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

/** The ground that gets scenery: the ride areas, the middle of the food street, and the brick plaza inside the main gate as far as the gate's own lines. */
export function filledAreas(map: GroundsMap): { id: string; zone?: string | null; polygon: Point[] }[] {
  const { half, spot } = gatePlaza(map), [near, far] = data.street.gate as [number, number];
  return [...map.rideAreas, map.foodSpine, { id: 'main-gate', polygon: [spot(-half, -far), spot(half, -far), spot(half, -near), spot(-half, -near)] }];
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
  const { walk, line, rooms, groups, again, paths: P } = data, { ground } = walks, areas = filledAreas(map), quiet = new Quiet(walks, map, CROWD.ground.body, false, data.street.most + line), paths = pathsOf(map);
  const fill: Fill = { tents: [], trees: [], grass: [], open: [], tables: [], benches: [], cool: [], poles: [], held: 0, hung: { spans: [], flags: [], dark: new Set() }, paths };
  // The brick of the food street, which is the parade's way, the paved paths and the walkways of the map stay clear too. Those need less room than a line, so what a line has beside it is taken off.
  for (const { way, half } of [...paths.map((way) => ({ way, half: P.wide / 2 })), ...[...map.walkways, ...hallWays(map)].map((w) => ({ way: w.line, half: (w.width ?? STYLE.widths.path) / 2 })), { way: map.foodSpine.line, half: STYLE.widths.brick / 2 + STYLE.widths.band }]) for (let i = 0; i + 1 < way.length; i++) quiet.keep(...way[i]!, ...way[i + 1]!, half + P.clear - line - FURNISH.gap);
  // An empty lot stays empty.
  const stood: Disc[] = [...emptyLots(map, walks), ...booths.map((b) => ({ x: b.x, z: b.z, r: MIDWAY.booths.room })), ...(Object.keys(things) as (keyof Things)[]).flatMap((k) => (FURNISH.kinds[k].solid ? things[k].map((t) => ({ x: t.x, z: t.z, r: FURNISH.kinds[k].room })) : []))].filter((d) => areas.some((a) => inside([d.x, d.z], a.polygon) || nearestOn([d.x, d.z], closed(a.polygon)).distance < walk * 2));
  const all: Disc[] = [], put = (more: number, most = Infinity): void => { for (const d of all) ground.stand([d.x, d.z], Math.min(d.r, most) + more); };
  // Each zone has as many cooling spots as a plan can have stations there, shared out over its ride areas.
  const zoneOf = zoneIndex(map), wants = map.rideAreas.map((a, i) => { const mine = map.rideAreas.filter((b) => zoneOf(b.zone) === zoneOf(a.zone)), at = mine.indexOf(map.rideAreas[i]!); return Array.from({ length: data.cool.spots }, (_, n) => n).filter((n) => n % mine.length === at); });
  const shapes = new Map(Object.entries(groups).map(([name, part]) => {
    const g = { tables: [] as number[][], cool: [] as number[][], ...part } as Record<'tents' | 'trees' | 'tables' | 'cool' | 'poles', number[][]>;
    return [name, { ...g, rounds: [...g.tents.map(([u, v]) => [u!, v!, rooms.tent]), ...g.trees.map(([u, v]) => [u!, v!, rooms.tree]), ...g.tables.map(([u, v]) => [u!, v!, rooms.table]), ...g.cool.map(([u, v]) => [u!, v!, rooms.cool])] }] as const;
  }));
  const { long, lap, over, pole, bend, near: close, large } = data.lawn;
  walks.pave(paths);
  const lifts = map.landmarks.flatMap((l) => (l.line ? [l.line] : [])), low = ({ x, z }: { x: number; z: number }): boolean => lifts.some((l) => nearestOn([x, z], l).distance < data.tree.lift.side);
  let group = 0;
  for (const [index, area] of areas.entries()) {
    // The food street and the plaza have no game tents, and a pole on every lawn, since the lamps of the walkways stand at the stands.
    const street = !map.rideAreas.some((a) => a.id === area.id), { seed, worn: kept, order, small, tries, least, most: wides, rounds, step, stay } = street ? data.street : { ...data, ...data.lawn }, spots = wants[index] ?? [], lit = street ? data.street.pole : pole, next = random(seed + index);
    const xs = area.polygon.map((p) => p[0]), zs = area.polygon.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), wide = Math.max(...xs) - x0, deep = Math.max(...zs) - z0;
    const count = (data.areas as Record<string, number>)[area.id] ?? 0, most = Math.round(count * (worn ? kept : 1));
    /** The spots that are free for a round of grass, each with how big it may be and how far everything solid is. */
    const free = (gap: number, least: number, step: number): (Disc & { solid: number })[] => {
      const out: (Disc & { solid: number })[] = [], near = stood.filter((q) => q.x > x0 - wides && q.x < x0 + wide + wides && q.z > z0 - wides && q.z < z0 + deep + wides);
      for (let x = x0; x <= x0 + wide; x += step) for (let z = z0, on = step; z <= z0 + deep; z += on) {
        let solid = ground.roomAt(x, z);
        // A spot with too little room has others round it that have too little as well.
        on = Math.max(step, least + gap - solid);
        if (solid < least + gap || !inside([x, z], area.polygon)) continue;
        for (const q of near) { const u = x - q.x, v = z - q.z, far = solid + q.r; if (u * u + v * v < far * far) solid = Math.sqrt(u * u + v * v) - q.r; }
        const r = solid < least + gap ? 0 : quiet.roomAt([x, z], least + line, Math.min(wides, solid - gap) + line) - line;
        if (r >= least) out.push({ x, z, r, solid });
      }
      return out;
    };
    /** Lays lawns on free spots, each from the widest one left, round by round as far as the ways allow. Those with a kerb keep a walk all round. */
    const lay = (kerb: boolean, free: readonly (Disc & { solid: number })[], least: number, since: number, many: number): void => {
      const gap = kerb ? walk : close, lawns = fill.grass.filter((d) => d.group >= since);
      let spots = free.flatMap(({ x, z, r, solid }): Disc[] => { let room = Math.min(r, solid - gap); for (const q of lawns) { if (room < least) break; room = Math.min(room, Math.hypot(x - q.x, z - q.z) - q.r - gap); } return room < least ? [] : [{ x, z, r: room }]; }).sort((p, q) => q.r - p.r);
      for (let n = 0; spots.length && n < many; n++) {
        const first = spots[0]!, lawn = [first], own = { group: group++ }, near = spots.filter((s) => Math.hypot(s.x - first.x, s.z - first.z) < long);
        while (lawn.length < rounds) {
          const more = near.find((s) => { let on = false; for (const q of lawn) { const d = Math.hypot(s.x - q.x, s.z - q.z); if (d < q.r * over) return false; on ||= d < q.r + s.r * lap; } return on; });
          if (!more) break;
          lawn.push(more);
        }
        // At a worn fair only one lawn in a few has stayed. A lawn in somebody's only way gets shorter until it is not.
        const gone = worn && n % stay > 0, held = lawn.map((d) => ({ ...d, r: d.r + bend }));
        while (kerb && !gone && lawn.length && !walks.giveWay(held)) { lawn.splice(-2); held.splice(-2); }
        if (!lawn.length) { spots = spots.filter((s) => Math.hypot(s.x - first.x, s.z - first.z) > step * 2.5); continue; }
        spots = spots.flatMap((s) => { if (Math.hypot(s.x - first.x, s.z - first.z) > long + wides * 2 + gap) return [s]; let r = s.r; for (const q of lawn) r = Math.min(r, Math.hypot(s.x - q.x, s.z - q.z) - q.r - gap); return r < least ? [] : [r === s.r ? s : { ...s, r }]; }).sort((p, q) => q.r - p.r);
        if (gone) continue;
        if (!kerb) { fill.open.push(...lawn.map((d) => ({ ...d, ...own }))); continue; }
        stood.push(...lawn); all.push(...lawn);
        fill.grass.push(...lawn.map((d) => ({ ...d, ...own, low: low(d) })));
        if (first.r > lit) fill.poles.push([first.x, first.z]);
      }
    };
    // On the street a few large lawns go down first, while there is room for them. Between the rides the game tents do, and the lawns are small patches round them.
    if (street) lay(true, free(walk, large.least, large.step), large.least, group, Math.round(count * large.share));
    for (let n = -spots.length, missed = 0; n < most && missed < order.length + small.length; ) {
      const names = missed < order.length && (street || !worn) ? order : small, g = shapes.get(n < 0 ? 'cool' : names[(n + missed) % names.length]!)!;
      let best: { at: (p: readonly number[]) => Point; discs: Disc[]; turn: number } | null = null, room = walk;
      for (let t = 0; t < tries; t++) {
        const x = x0 + next() * wide, z = z0 + next() * deep, turn = street ? turnTo(nearestOn([x, z], map.foodSpine.line).along) + Math.PI / 2 : next() * Math.PI * 2;
        if (ground.roomAt(x, z) < walk || !inside([x, z], area.polygon)) continue;
        const c = Math.cos(turn), s = Math.sin(turn), at = ([u, v]: readonly number[]): Point => [x + u! * c + v! * s, z - u! * s + v! * c];
        // How wide the narrowest walk round the group would be.
        let least = Infinity;
        for (const d of g.rounds) { const r = d[2]!, a = x + d[0]! * c + d[1]! * s, b = z - d[0]! * s + d[1]! * c; least = Math.min(least, ground.roomAt(a, b) - r); for (const q of stood) { if (least <= room) break; const u = q.x - a, v = q.z - b, near = least + q.r + r; if (u * u + v * v < near * near) least = Math.sqrt(u * u + v * v) - q.r - r; } if (least <= room) break; }
        if (least <= room) continue;
        const discs = g.rounds.map((d): Disc => { const [u, v] = at(d); return { x: u, z: v, r: d[2]! }; });
        if (discs.some((d) => !inside([d.x, d.z], area.polygon) || (n < 0 && fill.cool.some((q) => Math.hypot(q.x - d.x, q.z - d.z) < data.cool.apart)) || !quiet.free([d.x, d.z], d.r + line))) continue;
        room = least; best = { at, discs, turn };
      }
      if (!best || !walks.giveWay(best.discs)) { missed++; continue; }
      const { at, discs, turn } = best, own = { group: group++ };
      const nth = spots[spots.length + n++];
      missed = Math.max(0, missed - again);
      stood.push(...discs); all.push(...discs);
      discs.forEach(({ x, z }, i) => { const t = g.tents.length, here = { x, z, turn, ...own }; if (i < t) fill.tents.push(here); else if (i < t + g.trees.length) fill.trees.push({ ...here, low: low(here) }); else if (g.cool.length) fill.cool.push({ ...here, zone: zoneOf(area.zone), nth: nth! }); else fill.tables.push({ ...here, turn: turn + (i % 2) * (Math.PI / 2) }); });
      if (g.tables.length) { const [x, z] = at([0, 0]); for (const [p, most] of [[[x, z], data.picnic], ...discs.map((d) => [[d.x, d.z], data.picnic / 2])] as [Point, number][]) fill.open.push({ x: p[0], z: p[1], r: quiet.roomAt(p, 0, most + line) - line, ...own }); }
      fill.poles.push(...g.poles.map(at));
    }
    // The other lawns take what is left. Where a kerb would stand in somebody's only way there is grass to walk over, which may come closer.
    const since = group, left = free(close, least, step);
    lay(true, left, least, since, Infinity); lay(false, left, least, since, Infinity);
  }
  fill.held = fill.poles.length;
  fill.poles.push(...booths.map((b): Point => [b.x, b.z]));
  // The strings hang close over the groups and over the lawns, and no nearer to the trees than their edges. Then the crowd is told to leave some room for its elbows.
  put(0, data.crown);
  fill.hung = hang(map, ground, worn, fill.poles);
  put(0);
  walks.rejoin();
  seat(walks, fill);
  put(data.elbow);
  return fill;
}

/** The two ways round a round thing, either way about, from the side where people come to it to a seat in it. `out` is the spot on the edge straight before the seat. */
function waysTo(d: Disc, from: number, seat: Point, out: Point): [Point[], Point[]] {
  const S = data.seat, r = d.r + S.round, at = (a: number): Point => [d.x + Math.sin(a) * r, d.z + Math.cos(a) * r], on = Math.atan2(Math.sin(turnTo([out[0] - d.x, out[1] - d.z]) - from), Math.cos(turnTo([out[0] - d.x, out[1] - d.z]) - from));
  const way = (long: number): Point[] => { const n = Math.max(1, Math.ceil(Math.abs(long) / S.turn)); return [...Array.from({ length: n + 1 }, (_, k) => at(from + (long * k) / n)), [(out[0] * 2 + seat[0]) / 3, (out[1] * 2 + seat[1]) / 3]]; };
  return [way(on), way(on - Math.sign(on || 1) * 2 * Math.PI)];
}

/** Lets guests sit at the picnic tables, at the cooling spots and on benches beside the lawns. A bench that nobody could reach is not put up. */
function seat(walks: Walks, fill: Fill): void {
  const S = data.seat, { rooms } = data, sides = [-S.apart, S.apart], on = ({ x, z, turn }: Copy, u: number, v: number): Point => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)];
  // Two sit on each side of a table and look at it.
  for (const g of new Set(fill.tables.map((t) => t.group))) {
    const own = fill.tables.filter((t) => t.group === g), [only] = own;
    // A table of its own has them come to it from any side.
    if (own.length === 1) {
      for (let k = 0; k < 8; k++) {
        const from = only!.turn + (k * Math.PI) / 4, out = rooms.table + S.front, at: Slot = { x: only!.x + Math.sin(from) * out, z: only!.z + Math.cos(from) * out, turn: from + Math.PI };
        if (walks.sit(`picnic-${g}`, at, [-1, 1].flatMap((k) => sides.map((u): Slot => { const [x, z] = on(only!, u, k * S.table); return { x, z, turn: only!.turn + (k > 0 ? Math.PI : 0), seat: S.high, ways: waysTo({ ...only!, r: rooms.table }, from, [x, z], on(only!, u, k * (rooms.table + S.round))) }; })), 2)) break;
      }
      continue;
    }
    const x = own.reduce((n, t) => n + t.x, 0) / own.length, z = own.reduce((n, t) => n + t.z, 0) / own.length;
    const slots = own.flatMap((t) => [-1, 1].flatMap((k) => sides.map((u): Slot => { const at = on(t, u, k * S.table); return { x: at[0], z: at[1], turn: t.turn + (k > 0 ? Math.PI : 0), seat: S.high, ways: waysTo({ ...t, r: rooms.table }, turnTo([x - t.x, z - t.z]), at, on(t, u, k * (rooms.table + S.round))) }; })));
    // They meet in the middle of the tables, or come in between two of them where the middle is not in sight of any way.
    if (walks.sit(`picnic-${g}`, { x, z, turn: 0 }, slots, 2)) continue;
    const middle: Point = [x, z], through = slots.map((s): Slot => ({ ...s, ways: [[middle, ...s.ways![0]], [middle, ...s.ways![1]]] })), t = own[0]!.turn;
    for (let k = 0; k < 8; k++) {
      const turn = t + (k * Math.PI) / 4 + Math.PI, at: Slot = { x: x - Math.sin(turn) * S.outside, z: z - Math.cos(turn) * S.outside, turn };
      if (own.every((q) => nearestOn([q.x, q.z], [middle, [at.x, at.z]]).distance > rooms.table) && walks.sit(`picnic-${g}`, at, through, 2)) break;
    }
  }
  // Four benches look out from under the tent, or from round the flowers where there is none.
  for (const c of fill.cool) {
    const benches = [0, 1, 2, 3].map((k): Copy => { const turn = c.turn + (k * Math.PI) / 2; return { x: c.x + Math.sin(turn) * S.cool, z: c.z + Math.cos(turn) * S.cool, turn }; });
    fill.benches.push(...benches);
    for (let k = 0; k < 8; k++) {
      const from = c.turn + (k * Math.PI) / 4, out = rooms.cool + S.front, at: Slot = { x: c.x + Math.sin(from) * out, z: c.z + Math.cos(from) * out, turn: from + Math.PI };
      if (walks.sit(`cool-${c.zone}-${c.nth}`, at, benches.flatMap((b) => sides.map((u): Slot => { const [x, z] = on(b, u, 0); return { x, z, turn: b.turn, seat: S.high, ways: waysTo({ ...c, r: rooms.cool }, from, [x, z], on(b, u, rooms.cool + S.round - S.cool)) }; })), 2)) break;
    }
  }
  // A few benches side by side on the edge of each lawn, where there is room before them.
  const solid = [...fill.tents.map((t) => ({ ...t, r: rooms.tent })), ...fill.trees.map((t) => ({ ...t, r: rooms.tree })), ...fill.tables.map((t) => ({ ...t, r: rooms.table })), ...fill.cool.map((t) => ({ ...t, r: rooms.cool })), ...fill.grass];
  const done = new Set<number>();
  for (const [i, d] of fill.grass.entries()) {
    const g = d.group;
    if (done.has(g)) continue;
    const r = d.r + S.lawn, step = S.gap / r, near = solid.filter((q) => (q.x !== d.x || q.z !== d.z) && Math.hypot(q.x - d.x, q.z - d.z) < q.r + d.r + S.open * 2);
    const spot = (a: number, out: number): Point => [d.x + Math.sin(a) * out, d.z + Math.cos(a) * out], first = (i * 2.4) % (2 * Math.PI);
    for (let k = 0; k < 12; k++) {
      const mid = first + (k * Math.PI) / 6, turns = Array.from({ length: S.benches }, (_, i) => mid + (i - (S.benches - 1) / 2) * step);
      if (turns.some((a) => { const p = spot(a, r + S.front); return walks.ground.roomAt(...p) < S.front || near.some((q) => Math.hypot(p[0] - q.x, p[1] - q.z) < q.r + S.front); })) continue;
      const benches = turns.map((turn): Copy => { const [x, z] = spot(turn, r); return { x, z, turn }; }), from = spot(mid, r + S.front);
      const slots = benches.flatMap((b) => sides.map((u): Slot => { const [x, z] = on(b, u, 0), a = turnTo([x - d.x, z - d.z]), n = Math.max(1, Math.ceil(Math.abs(a - mid) / (1 / r))), way = Array.from({ length: n }, (_, i): Point => spot(mid + (Math.atan2(Math.sin(a - mid), Math.cos(a - mid)) * (i + 1)) / n, r + S.round + 0.3)); return { x, z, turn: b.turn, seat: S.high, ways: [way, way] }; }));
      if (!walks.sit(`lawn-${g}`, { x: from[0], z: from[1], turn: mid + Math.PI }, slots, 1)) continue;
      fill.benches.push(...benches);
      done.add(g);
      break;
    }
  }
}
