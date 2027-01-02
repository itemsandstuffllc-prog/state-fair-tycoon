import { closed, inside, nearestOn } from '../../src/grounds/shapes.ts';
import type { GroundsMap, Point } from '../../src/grounds/map.ts';

/** How close the game's map stands to the source map. The numbers are in closer.json. */
export interface Closer {
  /** From a source metre on, the share that a distance shrinks to, going east and going north. */
  east: readonly (readonly number[])[]; north: readonly (readonly number[])[];
  /** A row of food stands or a hut that is this near to a walkway keeps its distance from it. */
  beside: number;
  /** Rows of food stands that are put right by hand, by their id: how much longer each end gets, or shorter, and how much further back the row stands, in metres on the closer map. */
  rows: Readonly<Record<string, readonly number[]>>;
  /** Spots that step aside by hand, in metres east and north on the closer map, by where they are on the source map. Everything that has a corner or an end there goes along. */
  move: Readonly<Record<string, readonly number[]>>;
  /** The most and the least of its source size that a building may have. One that is no longer than `small` keeps its size, and `own` names the exceptions. Then how far it may step aside for more, and the room it leaves. */
  buildings: { most: number; small: number; own: Readonly<Record<string, number>>; least: number; step: number; move: number; every: number; room: { way: number; stand: number; building: number; spot: number; street: number; route: number; area: number; fence: number } };
}

/** Something that a building keeps clear of, before and after. Its room is the least gap, unless it was closer before. */
interface Thing { was: readonly Point[]; now: readonly Point[]; ring: boolean; room: number }

const isPoint = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number');
const tenth = (v: number): number => Math.round(v * 10) / 10;

/** Where a source metre comes to lie. The order of any two stays as it was, so nothing changes sides. */
export function shrink(metre: number, bands: Closer['east']): number {
  return bands.reduce((sum, [from, share], i) => sum + Math.max(0, Math.min(metre, bands[i + 1]?.[0] ?? Infinity) - from!) * share!, 0);
}

/** The gap between an outline and a line, an outline or a spot. Zero when they touch or one is in the other. */
function gap(ring: readonly Point[], other: readonly Point[], otherRing: boolean): number {
  const a = closed(ring), b = otherRing ? closed(other) : other, side = (p: Point, q: Point, r: Point): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (inside(other[0]!, ring) || (otherRing && inside(ring[0]!, other))) return 0;
  for (let i = 0; i + 1 < a.length; i++) for (let j = 0; j + 1 < b.length; j++) if (side(a[i]!, a[i + 1]!, b[j]!) * side(a[i]!, a[i + 1]!, b[j + 1]!) < 0 && side(b[j]!, b[j + 1]!, a[i]!) * side(b[j]!, b[j + 1]!, a[i + 1]!) < 0) return 0;
  return Math.min(...other.map((p) => nearestOn(p, a).distance), ...(b.length > 1 ? ring.map((p) => nearestOn(p, b).distance) : []));
}

/**
 * Pulls the whole map together. Every spot moves by the shares in the settings. Food rows and huts keep their distance from the walkway they stand at.
 * Buildings are then made as large as they fit, in turns, so that no one of them takes all the room. What is in a building moves and shrinks with it.
 */
export function pullCloser(map: GroundsMap, by: Closer): GroundsMap {
  const { most, small, own: owns, least, step, move, every, room } = by.buildings, at = ([x, y]: Point): Point => { const [u = 0, v = 0] = by.move[`${x},${y}`] ?? []; return [shrink(x, by.east) + u, shrink(y, by.north) + v]; };
  /** A spot that moves with the nearest piece of walkway, if it stands at one: as far along it as before, on the same side and as far off. A row goes by the walkway that runs its own way, not by one that it ends at. */
  const pieces = map.walkways.flatMap((w) => w.line.slice(1).map((q, i) => [w.line[i]!, q] as const)), beside = (p: Point, row?: readonly Point[], back = 0): Point => {
    const along = row && nearestOn(p, row).along, own = pieces.filter(([a, b]) => !along || Math.abs((b[0] - a[0]) * along[0] + (b[1] - a[1]) * along[1]) > 0.7 * Math.hypot(b[0] - a[0], b[1] - a[1]));
    const [piece, near] = own.map((s) => [s, nearestOn(p, s)] as const).reduce((a, b) => (b[1].distance < a[1].distance ? b : a));
    if (near.distance > by.beside) return at(p);
    const [a, b] = piece, c = at(a), d = at(b), long = Math.hypot(b[0] - a[0], b[1] - a[1]), share = Math.hypot(near.at[0] - a[0], near.at[1] - a[1]) / long, turn = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]), u = p[0] - near.at[0], v = p[1] - near.at[1];
    const [e = 0, n = 0] = by.move[`${p[0]},${p[1]}`] ?? [];
    let q: Point = [e + c[0] + (d[0] - c[0]) * share + u * Math.cos(turn) - v * Math.sin(turn), n + c[1] + (d[1] - c[1]) * share + u * Math.sin(turn) + v * Math.cos(turn)];
    // At a bend the next piece may be closer now. It is stepped away from until no piece is.
    for (let i = 0; i < 50; i++) { const k = own.map((s) => nearestOn(q, s.map(at))).reduce((m, n) => (n.distance < m.distance ? n : m)), more = near.distance + back + 0.1 - k.distance; if (more <= 0) break; q = [q[0] + ((q[0] - k.at[0]) * more) / k.distance, q[1] + ((q[1] - k.at[1]) * more) / k.distance]; }
    return q;
  };
  /** The line of a row of food stands, which keeps its distance from its walkway. */
  const rowLine = ({ id, line }: { id: string; line?: readonly Point[] }): Point[] => {
    const [start = 0, end = 0, back = 0] = by.rows[id] ?? [], out = line!.map((p) => beside(p, line, back)), longer = ([x, y]: Point, [u, v]: Point, more: number): Point => { const l = Math.hypot(x - u, y - v); return [x + ((x - u) * more) / l, y + ((y - v) * more) / l]; };
    return [longer(out[0]!, out[1]!, start), ...out.slice(1, -1), longer(out.at(-1)!, out.at(-2)!, end)];
  };
  const thing = (was: readonly Point[], need: number, ring = false, now = was.map(at)): Thing => ({ was, now, ring, room: need });
  const things: Thing[] = [
    ...[...map.walkways, map.foodSpine].map((w) => thing(w.line, room.way)), ...map.bounds.streets.map((s) => thing(s.line, room.street)), thing(map.foodSpine.polygon, room.area, true),
    ...map.foodLots.flatMap((r) => (r.line ? [thing(r.line, room.stand, false, rowLine(r))] : [])), ...map.merchandise.flatMap((r) => (r.line ? [thing(r.line, room.stand)] : [])),
    ...[...map.landmarks, ...map.stages, ...map.attractions].flatMap((f) => (f.at && !f.building ? [thing([f.at], room.spot)] : [])), ...map.guestServices.flatMap((s) => (s.building ? [] : [thing([s.at], room.spot, false, [beside(s.at)])])),
    ...[...map.rideAreas, ...map.water].map((a) => thing(a.polygon, room.area, true)), ...map.parcels.flatMap((p) => (p.polygon ? [thing(p.polygon, room.area, true)] : [])), ...map.parking.flatMap((p) => p.polygons.map((r) => thing(r, room.area, true))),
    ...[...(map.transport?.shuttles ?? []), ...(map.transport?.trolley ? [map.transport.trolley] : [])].map((l) => thing(l.loop ? closed(l.line) : l.line, room.route)), ...map.bounds.gatedGrounds.map((g) => thing(closed(g.polygon), room.fence)),
  ];
  const steps = Array.from({ length: Math.floor(move / every) * 2 + 1 }, (_, i) => (i - Math.floor(move / every)) * every), moves = steps.flatMap((x) => steps.map((y): Point => [x, y])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const built = map.buildings.map((b) => {
    const xs = b.polygon.map((p) => p[0]), ys = b.polygon.map((p) => p[1]), middle: Point = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], to = at(middle);
    const near = things.map((t) => ({ ...t, room: Math.min(t.room, gap(b.polygon, t.was, t.ring)) })).filter((t) => t.room > 0), zones = map.zones.find((z) => z.id === b.zone)?.polygons.map((r) => r.map(at)) ?? null;
    return { b, near, zones, put: (size: number, [u, v]: Point) => ([x, y]: Point): Point => [to[0] + u + (x - middle[0]) * size, to[1] + v + (y - middle[1]) * size], most: owns[b.id] ?? (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) <= small ? 1 : most), size: 0, by: [0, 0] as Point, now: [] as Point[], done: false };
  });
  for (let size = least; size <= 1 + 1e-9; size += step) for (const own of built) {
    if (own.done || size > own.most + 1e-9) continue;
    const spot = [own.by, ...moves].find((by) => {
      const ring = own.b.polygon.map(own.put(size, by));
      return (!own.zones || own.zones.some((z) => ring.every((p) => inside(p, z) || nearestOn(p, closed(z)).distance < 0.5))) && own.near.every((t) => gap(ring, t.now, t.ring) >= t.room)
        && built.every((o) => o === own || !o.now.length || gap(ring, o.now, true) >= Math.min(room.building, gap(own.b.polygon, o.b.polygon, true)));
    });
    if (spot) { own.size = size; own.by = spot; own.now = own.b.polygon.map(own.put(size, spot)); continue; }
    if (!own.now.length) throw new Error(`no room for ${own.b.id} on the closer map`);
    own.done = true;
  }
  const inHall = new Map(built.map((o) => [o.b.id, o.put(o.size, o.by)]));
  const copy = (value: unknown, to: (p: Point) => Point): unknown => {
    if (isPoint(value)) { const [x, y] = to(value); return [tenth(x), tenth(y)]; }
    if (Array.isArray(value)) return value.map((v) => copy(v, to));
    if (value === null || typeof value !== 'object') return value;
    const { building } = value as { building?: unknown }, own = typeof building === 'string' ? inHall.get(building) ?? to : to;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v, own)]));
  };
  const { width, height } = map.bounds.frame, all = copy(map, at) as GroundsMap;
  return {
    ...all, bounds: { ...all.bounds, frame: { ...map.bounds.frame, width: Math.ceil(shrink(width, by.east)), height: Math.ceil(shrink(height, by.north)) } },
    buildings: map.buildings.map((b) => copy(b, inHall.get(b.id)!) as GroundsMap['buildings'][number]),
    foodLots: map.foodLots.map((r, i) => (r.line ? { ...all.foodLots[i]!, line: rowLine(r).map(([x, y]): Point => [tenth(x), tenth(y)]) } : all.foodLots[i]!)),
    guestServices: map.guestServices.map((s) => copy(s, s.building ? at : (p) => beside(p)) as GroundsMap['guestServices'][number]),
  };
}
