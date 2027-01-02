import type { Ground } from '../crowd/ground.ts';
import type { Walks } from '../crowd/walk.ts';
import data from './furnish.json';
import { furnitureOf, trolleyRoute } from './layout.ts';
import type { Copy } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { closed, inside, lengthOf, nearestOn, outward, pointAlong, random, turnTo } from './shapes.ts';
import { MOTION, STYLE } from './style.ts';
import type { WornLot } from './wear.ts';

// What stands and lies about between the stands, the rides and the halls: where each thing goes, and nothing about how it looks (see props.ts). A thing only goes where
// nobody walks. The walking network of the crowd knows every way with its width and every spot where somebody may stand, so that is what is asked.

/** How many of each thing there are, how much room each needs, and its colours. They live in furnish.json. */
export const FURNISH = data;
/** The things, by name. */
export type Prop = keyof typeof data.kinds;
/** A string between two lamps, by their places in the list of lamps: bulbs, or cloth pennants. */
export interface Span { from: number; to: number; cloth: boolean }
/** What hangs on the lamps. Flags are lamps by their place in the list, and so are the lamps that are out. */
export interface Hung { spans: Span[]; flags: number[]; dark: ReadonlySet<number> }
/** Everything that stands on the ground, by kind. */
export type Things = Record<Prop, Copy[]>;

const BIN = 12;

/** Knows where nobody walks. Every straight way of the network is taken as wide as people spread on it, and so is every spot of a line, an audience or a door, with the way to it, which a party walks side by side. Without the net it knows only the spots and the ways to them. */
export class Quiet {
  private readonly bins = new Map<number, [number, number, number, number, number][]>();
  private readonly walks: Walks;
  private readonly lane: readonly Point[] | null;
  /** The most room that anything asked about needs. */
  private readonly most: number;
  constructor(walks: Walks, map: GroundsMap, body: number, net = true, most = 2) {
    this.walks = walks;
    this.most = most;
    this.lane = trolleyRoute(map)?.line ?? null;
    if (net) walks.links.forEach((list, i) => { const a = walks.knots[i]!; for (const l of list) if (l.to > i) { const b = walks.knots[l.to]!; this.keep(a.x, a.z, b.x, b.z, l.room + body); } });
    for (const p of walks.places) { const k = walks.knots[p.knot]!; p.slots.forEach((s, i) => { const from = p.line && i ? p.slots[i - 1]! : p.line ? k : p.at; this.keep(from.x, from.z, s.x, s.z, data.slot); this.keep(k.x, k.z, s.x, s.z, data.party); }); this.keep(k.x, k.z, p.at.x, p.at.z, data.party); if (p.rail) { const { out, knot } = p.rail, to = walks.knots[knot]!; this.keep(out.x, out.z, to.x, to.z, data.party); } }
  }

  /** Keeps a strip along a straight piece clear, so wide to either side. */
  keep(x: number, z: number, u: number, w: number, wide: number): void {
    const strip: [number, number, number, number, number] = [x, z, u, w, wide], f = (v: number): number => Math.floor(v / BIN);
    for (let i = f(Math.min(x, u) - wide - this.most); i <= f(Math.max(x, u) + wide + this.most); i++) for (let j = f(Math.min(z, w) - wide - this.most); j <= f(Math.max(z, w) + wide + this.most); j++) { const key = i * 4096 + j, bin = this.bins.get(key); if (bin) bin.push(strip); else this.bins.set(key, [strip]); }
  }

  /** True when a round thing may stand at a spot: clear of everything solid, of the tractor's lane and of everybody's way. */
  free(at: Point, room: number): boolean { return this.walks.ground.roomAt(at[0], at[1]) >= room && this.roomAt(at, room) >= room; }

  /** How big a round thing may be at a spot for it to stand clear of the tractor's lane and of everybody's way, up to the most that is asked for. Less than `least` is not worked out further. */
  roomAt([x, z]: Point, least = 0, most = this.most): number {
    let room = most;
    // Read by number, for the opening of the page asks some million times.
    const bin = this.bins.get(Math.floor(x / BIN) * 4096 + Math.floor(z / BIN)) ?? [];
    for (let i = 0; i < bin.length; i++) {
      const s = bin[i]!, a = s[0], b = s[1], wide = s[4], u = s[2] - a, v = s[3] - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))), p = x - a - u * t, q = z - b - v * t, near = room + wide + data.gap;
      if (p * p + q * q < near * near) { room = Math.sqrt(p * p + q * q) - wide - data.gap; if (room < least) return room; }
    }
    return this.lane ? Math.min(room, nearestOn([x, z], this.lane).distance - MOTION.trolley.lane / 2 - data.drive) : room;
  }
}

/** Tells the crowd of everything that is too big to step over, with room for the elbows of a party that walks side by side. Weeds and planks are not. */
export function standIn(ground: Ground, things: Things): void {
  for (const kind of Object.keys(things) as Prop[]) if (data.kinds[kind].solid) for (const t of things[kind]) ground.stand([t.x, t.z], data.kinds[kind].room + data.elbow);
}

/** Strings bulbs and pennants from lamp to lamp, over people's heads, wherever nothing tall is in between, puts up the flags and picks the lamps that are out. It asks the ground only, so it can be done before the network is laid. */
export function hang(map: GroundsMap, ground: Ground, worn: boolean, lamps: readonly Point[]): Hung {
  const { strings: S, flags } = data, next = random(data.seed + 1), state = worn ? 'worn' : 'tidy';
  // A lamp holds three at most.
  const held = lamps.map(() => 0), spans: Span[] = [], zones = map.zones.filter((z) => S.zones.includes(z.id)), lit = lamps.map((l) => zones.some((z) => z.polygons.some((r) => inside(l, r))));
  const pairs = lamps.flatMap((a, i) => lamps.flatMap((b, j) => { const far = Math.hypot(a[0] - b[0], a[1] - b[1]); return j > i && lit[i] && lit[j] && far > S.least && far < S.most ? [{ i, j, far }] : []; })).sort((a, b) => a.far - b.far || a.i - b.i || a.j - b.j);
  for (const { i, j, far } of pairs) {
    if (held[i]! >= S.each || held[j]! >= S.each) continue;
    const a = lamps[i]!, b = lamps[j]!, t = S.ends / far, at = (k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    if (ground.roomAlong(at(t), at(1 - t)) < S.room) continue;
    held[i]!++; held[j]!++;
    if (next() < S[state]) spans.push({ from: i, to: j, cloth: next() < S.pennants }); else next();
  }
  const { dead, at } = data.lamps, every = dead[state];
  return { spans, flags: lamps.flatMap((_, i) => (next() < flags[state] ? [i] : [])), dark: new Set(every ? lamps.flatMap((_, i) => (i % every === at ? [i] : [])) : []) };
}

/** Places everything that stands on the ground. The same fair always gives the same things. */
export function furnish(map: GroundsMap, walks: Walks, body: number, worn: boolean, lots: readonly WornLot[]): Things {
  const quiet = new Quiet(walks, map, body), { fields: F, kinds } = data, next = random(data.seed), things = {} as Things, state = worn ? 'worn' : 'tidy';
  const between = ([a, b]: readonly number[]): number => a! + next() * (b! - a!), one = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!, side = (): number => (next() < 0.5 ? -1 : 1);
  const ways = [...map.walkways, map.foodSpine], long = ways.map((w) => lengthOf(w.line)), walls = map.buildings.filter((b) => b.zone).map((b) => closed(outward(b.polygon))), within = (at: Point): boolean => map.bounds.gatedGrounds.some((g) => inside(at, g.polygon));
  /** A spot beside a way, so far from its edge, and the turn that looks at it. */
  const byWay = (off: readonly number[]): Copy => { const i = Math.floor(next() * ways.length), w = ways[next() * Math.max(...long) < long[i]! ? i : Math.floor(next() * ways.length)]!, { at, along } = pointAlong(w.line, next() * lengthOf(w.line)), k = side(), far = ((w.width ?? STYLE.widths.path) / 2 + between(off)) * k; return { x: at[0] - along[1] * far, z: at[1] + along[0] * far, turn: turnTo([along[1] * k, -along[0] * k]) }; };
  /** A spot at the foot of a wall. */
  const byWall = (off: readonly number[]): Copy => { const line = one(walls), { at, along } = pointAlong(line, next() * lengthOf(line)), far = between(off); return { x: at[0] - along[1] * far, z: at[1] + along[0] * far, turn: turnTo([-along[1], along[0]]) }; };
  /** A spot round a lot, in the lot's own terms. */
  const byLot = (wide: readonly number[], deep: readonly number[]): Copy => { const l = one(lots), k = l.scale ?? 1, u = between(wide) * side() * k, v = between(deep) * k, c = Math.cos(l.turn), s = Math.sin(l.turn); return { x: l.x + u * c + v * s, z: l.z - u * s + v * c, turn: l.turn }; };
  const street = map.foodSpine.polygon, xs = street.map((p) => p[0]), zs = street.map((p) => p[1]);
  const onStreet = (): Copy => ({ x: between([Math.min(...xs), Math.max(...xs)]), z: between([Math.min(...zs), Math.max(...zs)]), turn: next() * 6.28 });
  /** A spot on the asphalt between the rides, which looks at the nearest ride. */
  const rides = furnitureOf(map).rides;
  const byRide = (off: readonly number[]): Copy => { const r = one(rides), a = next() * 6.28, far = (STYLE.rideRoom as Record<string, number>)[r.kind]! + between(off); return { x: r.at[0] + Math.sin(a) * far, z: r.at[1] + Math.cos(a) * far, turn: a + Math.PI }; };
  const barns = map.buildings.filter((b) => b.kind === 'barn').map((b) => closed(outward(b.polygon)));
  const from: Record<Prop, () => Copy> = {
    table: () => { const k = next(); return k < 0.4 ? onStreet() : k < 0.58 ? byLot([5.8, 9], [-4, 2]) : k < 0.8 ? byRide(F.ride) : byWay(F.lawn); },
    bench: () => { const k = next(); if (k > 0.2) return k < 0.45 ? byRide(F.ride) : k < 0.9 ? byWay(F.side) : byWall([1, 1.6]); const s = onStreet(), { at } = nearestOn([s.x, s.z], map.foodSpine.line); return { ...s, turn: turnTo([at[0] - s.x, at[1] - s.z]) }; },
    bin: () => { const k = next(); return k < 0.3 ? byLot([5.2, 6.4], [0, 4]) : k < 0.5 ? byRide(F.ride) : byWay(F.side); },
    planter: () => { const k = next(); return k < 0.25 ? byWall([1, 1.8]) : k < 0.7 ? byRide(F.ride) : byWay(F.side); },
    crates: () => byLot([0, 4], [-5.6, -4]),
    bales: () => { const line = one(barns), { at, along } = pointAlong(line, next() * lengthOf(line)), far = between([1, 2]); return { x: at[0] - along[1] * far, z: at[1] + along[0] * far, turn: next() * 3 }; },
    pallet: () => (next() < 0.5 ? byWall([1.2, 3]) : byLot([0, 6.5], [-6, -3.6])),
    plank: () => (next() < 0.4 ? byLot([0, 7], [-6, 5]) : next() < 0.6 ? byWall([0.8, 3]) : byWay([0.6, 6])),
    weeds: () => { const k = next(); return k < 0.42 ? byWay(F.edge) : k < 0.66 ? byWall(F.wall) : k < 0.86 ? byLot([0, 5.4], [-4.4, 4]) : byWay([1, 16]); },
  };
  const open = lots.filter((l) => l.empty);
  /** Whether a spot is right before the counter of a stand, where its mat lies. */
  const atCounter = ([x, z]: Point): boolean => lots.some((l) => { const c = Math.cos(l.turn), s = Math.sin(l.turn), k = l.scale ?? 1, u = (x - l.x) * c - (z - l.z) * s, v = (x - l.x) * s + (z - l.z) * c; return !l.empty && Math.abs(u) < (data.front.wide * k) / 2 && v > 0 && v < data.front.deep * k; });
  const put = new Map<number, [number, number, number][]>(), key = (x: number, z: number): number => Math.floor(x / BIN) * 4096 + Math.floor(z / BIN);
  const apart = (x: number, z: number, room: number): boolean => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [u, w, r] of put.get(key(x + i * BIN, z + j * BIN)) ?? []) if (Math.hypot(u - x, w - z) < room + r) return false; return true; };
  for (const kind of Object.keys(kinds) as Prop[]) {
    const { room, apart: gap } = kinds[kind], count = kinds[kind][state], list: Copy[] = things[kind] = [], own = new Map<number, Copy[]>(), cell = (v: number): number => Math.floor(v / gap);
    for (let tries = 0; list.length < count && tries < F.tries; tries++) {
      const at = from[kind](), p: Point = [at.x, at.z], a = cell(at.x), b = cell(at.z);
      let good = within(p);
      for (let i = -1; i <= 1 && good; i++) for (let j = -1; j <= 1 && good; j++) for (const q of own.get((a + i) * 65536 + b + j) ?? []) if (Math.hypot(q.x - at.x, q.z - at.z) < gap) good = false;
      // An empty lot stays empty, but for its weeds.
      if (!good || (kind !== 'weeds' && open.some((l) => Math.hypot(l.x - at.x, l.z - at.z) < data.offLot * (l.scale ?? 1))) || !apart(at.x, at.z, room) || atCounter(p) || !quiet.free(p, room)) continue;
      const copy = { ...at, turn: at.turn + (next() - 0.5) * 0.2, scale: 0.92 + next() * 0.16 };
      list.push(copy);
      own.set(a * 65536 + b, [...(own.get(a * 65536 + b) ?? []), copy]);
      const k = key(at.x, at.z); put.set(k, [...(put.get(k) ?? []), [at.x, at.z, room]]);
    }
  }
  return things;
}
