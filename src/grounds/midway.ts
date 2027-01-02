import { standsIn } from '../crowd/ground.ts';
import { CROWD } from '../crowd/settings.ts';
import type { Place, Slot, Walks } from '../crowd/walk.ts';
import { FURNISH, Quiet, standIn } from './furnish.ts';
import type { Things } from './furnish.ts';
import { furnitureOf } from './layout.ts';
import type { Copy, Ride } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import data from './midway.json';
import { inside, nearestOn, random, turnTo } from './shapes.ts';
import { STANDS, STYLE } from './style.ts';

// The low fences round the rides and the ticket booths between them: where they stand, and the way of the riders through the openings. How they look is in midway-draw.ts.
// A fence stands on the edge of the ground that a ride has always kept for itself, so the crowd's ways and the rides' lines stay where they were.

/** Sizes, counts and colours of the fences and the booths. They live in midway.json. */
export const MIDWAY = data;

/** An opening in a fence, by the posts on its two sides. */
export type Opening = readonly [Point, Point];
/** A round fence: its middle and size, the angle of the way in, and how far round from there the way out is. */
export interface Ring { at: Point; r: number; from: number; to: number }
/** The fence round a ride, and how riders go in and out. */
export interface Rail {
  /** The ride's place in the list of rides, which gives its colour. */
  ride: number;
  /** The panels, each from one post to the next. */
  panels: (readonly [Point, Point])[];
  /** Where the line goes in, and where riders come out. */
  entry: Opening; exit: Opening;
  /** The spot right outside the opening that riders leave by, and the knot of the network they go on from. */
  out: Slot; knot: number;
  /** The round of the fence. That of a building is straight, and its riders are out of sight. */
  ring: Ring | null;
}

const { fence: F, ride: R, exits: E } = data;
/** A spot so far from a middle, at an angle. */
const round = (at: Point, r: number, a: number): Point => [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r];

/** Panels of even length from one end of a stretch of fence to the other. */
function panelsOf(long: number, at: (share: number) => Point): [Point, Point][] { const n = Math.max(1, Math.round(long / F.panel)); return Array.from({ length: n }, (_, k) => [at(k / n), at((k + 1) / n)]); }

/** The knot that riders go on from outside a way out: the nearest that is no place's own and has a clear way to it, past everybody's spot if it can be. */
function onward(out: Point, zone: number, walks: Walks, own: ReadonlySet<number>, slots: readonly Point[], strict: boolean): number {
  let best = -1, least = R.far;
  walks.knots.forEach((k, i) => {
    const far = Math.hypot(k.x - out[0], k.z - out[1]);
    if (i >= walks.own || k.zone !== zone || far >= least || own.has(i) || !walks.links[i]!.length || walks.ground.roomAlong(out, [k.x, k.z]) < R.body || (strict && slots.some((s) => nearestOn(s, [out, [k.x, k.z]]).distance < R.way))) return;
    best = i; least = far;
  });
  return best;
}

/** Puts a fence round a ride whose line is laid. The way in is where the line has its head, and the way out a little further round, clear of every line. */
function railFor(index: number, { kind, at, turn }: Ride, place: Place, walks: Walks, own: ReadonlySet<number>, all: readonly Point[]): Rail {
  const near = all.filter((s) => Math.hypot(s[0] - at[0], s[1] - at[1]) < STYLE.rideReach);
  /** The first of some ways out that is clear, and where it leads. */
  const pick = <T extends { gate: Point; out: Point }>(ways: readonly T[]): T & { knot: number } => {
    for (const strict of [true, false]) for (const w of ways) {
      if (walks.ground.roomAt(w.out[0], w.out[1]) < R.body || near.some((s) => nearestOn(s, [w.gate, w.out]).distance < R.clear)) continue;
      const knot = onward(w.out, place.zone, walks, own, near, strict);
      if (knot >= 0) return { ...w, knot };
    }
    throw new Error(`no way out of ${place.id}`);
  };
  if (kind === 'funhouse') {
    const { wide, back, front, door, opening } = data.funhouse, c = Math.cos(turn), s = Math.sin(turn), on = (u: number, v: number): Point => [at[0] + u * c + v * s, at[1] - u * s + v * c], w = wide / 2 - F.in, z = front - F.in, b = back + F.in;
    const way = pick(E.front.map((u) => ({ u, gate: on(u, z), out: on(u, z + R.out) })));
    const gates = [door, way.u].map((u): Opening => [on(u - opening / 2, z), on(u + opening / 2, z)]) as [Opening, Opening];
    return { ride: index, panels: [[on(-w, z), gates[0][0]], [gates[0][1], gates[1][0]], [gates[1][1], on(w, z)], [on(w, z), on(w, b)], [on(w, b), on(-w, b)], [on(-w, b), on(-w, z)]].flatMap(([a, q]) => panelsOf(Math.hypot(q![0] - a![0], q![1] - a![1]), (t) => [a![0] + (q![0] - a![0]) * t, a![1] + (q![1] - a![1]) * t])), entry: gates[0], exit: gates[1], out: { x: way.out[0], z: way.out[1], turn: turn + Math.PI }, knot: way.knot, ring: null };
  }
  const r = (STYLE.rideRoom as Record<string, number>)[kind]! * CROWD.blocks.ride - F.in, from = turnTo([place.at.x - at[0], place.at.z - at[1]]);
  const way = pick(E.round.flatMap((far) => [far, -far]).filter((far) => Math.abs(far) / r < Math.PI).map((far) => ({ to: far / r, gate: round(at, r, from + far / r), out: round(at, r + R.out, from + far / r) })));
  const gap = Math.asin(F.opening / 2 / r), opening = (a: number): Opening => [round(at, r, a - gap), round(at, r, a + gap)], [low, high] = way.to > 0 ? [from, from + way.to] : [from + way.to, from];
  const arc = (a: number, b: number): [Point, Point][] => panelsOf((b - a) * r, (t) => round(at, r, a + (b - a) * t));
  return { ride: index, panels: [...arc(low + gap, high - gap), ...arc(high + gap, low + 2 * Math.PI - gap)], entry: opening(from), exit: opening(from + way.to), out: { x: way.out[0], z: way.out[1], turn: from + way.to + Math.PI }, knot: way.knot, ring: { at, r, from, to: way.to } };
}

/** Fences every ride of the ride areas whose line is laid, and tells its place the way in and out. A row of game tents is no ride, and keeps its counters open. */
export function fenceRides(map: GroundsMap, walks: Walks): void {
  const own = new Set(walks.places.map((p) => p.knot)), slots = walks.places.flatMap((p) => p.slots.map((s): Point => [s.x, s.z]));
  furnitureOf(map).rides.forEach((ride, i) => { const place = walks.places.find((p) => p.kind === 'ride' && p.id === `${ride.kind}-${i}`); if (place) place.rail = railFor(i, ride, place, walks, own, slots); });
}

/** The lots with no stand on them yet, with the ground that stays free there. */
export const emptyLots = (map: GroundsMap, walks: Walks): { x: number; z: number; r: number }[] => standsIn(map).flatMap((s) => (walks.gradeOf(s.index) === null ? [{ x: s.x, z: s.z, r: FURNISH.offLot * (s.scale / STANDS.scale) }] : []));

/** Every fence round a ride. */
export const railsOf = (walks: Walks): Rail[] => walks.places.flatMap((p) => (p.rail ? [p.rail] : []));

/** The middle of a fence. */
export const middleOf = ({ ring, panels }: Rail): Point => ring?.at ?? [panels.reduce((n, [a]) => n + a[0], 0) / panels.length, panels.reduce((n, [a]) => n + a[1], 0) / panels.length];

/** The way along the inside of a round fence, from one angle to another, in short straight steps. */
function lane({ at, r }: Ring, a: number, b: number): Point[] { const n = Math.max(1, Math.ceil(Math.abs(b - a) / R.step)); return Array.from({ length: n + 1 }, (_, k) => round(at, r - R.lane, a + ((b - a) * k) / n)); }

/** Where a rider of a party of so many stands inside a round fence, between the way in and the way out, and the way there from the head of the line. Share is how far along the party stands, from 0 to 1, and deep how far in. */
export function boarding(ring: Ring, head: Point, share: number, mine: number, many: number, deep: number): { at: Slot; way: Point[] } {
  const { at, r, from, to } = ring, first = F.opening / 2 + R.beside, room = Math.max(0, Math.abs(to) * r - first * 2 - (many - 1) * R.apart), a = from + (Math.sign(to) * (first + share * room + mine * R.apart)) / r, [x, z] = round(at, r - R.stand - deep * R.deep, a);
  return { at: { x, z, turn: a + Math.PI }, way: [head, ...lane(ring, from, a)] };
}

/** The way of a rider from where they stand out through the other opening, to where a party stands side by side. */
export function leaving(ring: Ring, [x, z]: Point, mine: number, many: number): Point[] {
  const { at, r, from, to } = ring, end = from + to, here = turnTo([x - at[0], z - at[1]]), a = here + 2 * Math.PI * Math.round((end - here) / (2 * Math.PI)), [u, v] = round(at, r + R.out, end), side = (mine - (many - 1) / 2) * R.abreast;
  return [[x, z], ...lane(ring, a, end), round(at, r, end), [u + Math.cos(end) * side, v - Math.sin(end) * side]];
}

/** Places the ticket booths and tells the crowd of them: in the open between the rides, near where a line goes in, and never where anybody walks or waits. The same fair always gives the same places. */
function ticketBooths(map: GroundsMap, walks: Walks): Copy[] {
  const { areas, room, apart, off, side, tries } = data.booths, quiet = new Quiet(walks, map, CROWD.ground.body), next = random(data.seed), rails = railsOf(walks), empty = emptyLots(map, walks), booths: Copy[] = [], between = ([a, b]: readonly number[]): number => a! + next() * (b! - a!);
  for (const area of map.rideAreas) {
    const rides = rails.flatMap((q) => (q.ring && inside(q.ring.at, area.polygon) ? [q.ring] : [])), most = booths.length + ((areas as Record<string, number>)[area.id] ?? 0);
    for (let t = 0; rides.length && booths.length < most && t < tries; t++) {
      const { at, r, from, to } = rides[t % rides.length]!, p = round(at, r + between(off), from - Math.sign(to) * between(side));
      if (inside(p, area.polygon) && quiet.free(p, room) && !empty.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < q.r + room) && !booths.some((b) => Math.hypot(b.x - p[0], b.z - p[1]) < apart)) booths.push({ x: p[0], z: p[1], turn: 0 });
    }
  }
  for (const b of booths) walks.ground.stand([b.x, b.z], room);
  return booths;
}

/** Adds more of the benches, tables, flower boxes and bins, close round each fence, so that the ground by the rides is no bare asphalt. A seat looks at its ride. They keep to where nobody walks, like the rest of the furniture, and at a worn fair every other ride has them. */
function rideCorners(map: GroundsMap, walks: Walks, booths: readonly Copy[], things: Things, worn: boolean): void {
  const { off, tries, gap, ...many } = data.corners, quiet = new Quiet(walks, map, CROWD.ground.body), next = random(data.seed + 3), all: { x: number; z: number; r: number }[] = [...emptyLots(map, walks), ...booths.map((b) => ({ ...b, r: data.booths.room }))];
  for (const [i, { ring }] of railsOf(walks).entries()) if (ring && !(worn && i % 2)) for (const kind of Object.keys(many) as (keyof typeof many)[]) {
    const { room } = FURNISH.kinds[kind];
    for (let n = 0, t = 0; n < many[kind] && t < tries; t++) {
      const a = next() * 2 * Math.PI, [x, z] = round(ring.at, ring.r + off[0]! + room + next() * (off[1]! - off[0]!), a);
      if (!quiet.free([x, z], room) || all.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + room + gap)) continue;
      things[kind].push({ x, z, turn: a + Math.PI }); all.push({ x, z, r: room }); n++;
    }
  }
}

/** Puts the booths and the corners by the rides where the furniture of the whole fair, which the crowd knows already, has left room. Gives the booths. */
export function fillMidway(map: GroundsMap, walks: Walks, things: Things, worn: boolean): Copy[] {
  const booths = ticketBooths(map, walks);
  rideCorners(map, walks, booths, things, worn);
  standIn(walks.ground, things);
  return booths;
}
