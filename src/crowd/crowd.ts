import { inHour } from '../day/clock.ts';
import { DAY } from '../day/settings.ts';
import { inView } from '../grounds/camera.ts';
import type { Seen } from '../grounds/camera.ts';
import { lengthOf, random } from '../grounds/shapes.ts';
import { ACTS } from './acts.ts';
import type { Act } from './acts.ts';
import type { Maker } from './folk.ts';
import { makeParty } from './looks.ts';
import type { Person } from './looks.ts';
import { actOn, untilEnd } from './performers.ts';
import { KINDS, ZONES } from './numbers.ts';
import type { HourCrowd } from './numbers.ts';
import { runsInto, wayRound } from './round.ts';
import type { Row, Turn } from './round.ts';
import { CROWD } from './settings.ts';
import { arrivalShares, comingIn, wantedAt } from './share.ts';
import type { Wanted } from './share.ts';
import type { Point } from '../grounds/map.ts';
import { floorAt } from './theater.ts';
import type { Door, Place, PlaceKind, Slot, Walks } from './walk.ts';

// What the people on the grounds do. It is a picture of the simulation's numbers and never feeds back into them.
//
// People come in parties, and a party always has one thing it is doing until a second of the fair's clock: walking a straight piece of its way,
// standing in a line, staying somewhere, or being indoors. Where it is in between is worked out from the clock, so whoever is out of sight costs next to nothing.
// How many belong in each zone comes from the simulation. A party that is one too many where it is goes to a zone that has too few. It walks there if anybody
// can see it. Out of sight, or indoors, it takes the short way: it is put where it was going. That is the only way anybody is moved, added or taken away.

const { walk: W, stay: STAY, line: L, want: WANT, time: T } = CROWD, TAU = 2 * Math.PI;
const KINDS_OF_PLACE = ['stand', 'ride', 'game', 'lift', 'hall', 'restroom', 'service', 'stage', 'shade', 'look'] as const;

/** What a party is doing. */
export type Doing = 'walk' | 'line' | 'stay' | 'inside';
/** Why somebody was added, taken away or moved, for whoever wants to know. */
export type Reason = 'gate' | 'inside' | 'unseen' | 'fill';

/** People who are at the fair together. */
export interface Party {
  id: number; kind: number; people: Person[]; folk: number[]; zone: number; doing: Doing;
  /** The straight piece it is on, from one spot to another and from one second to another. */
  x0: number; z0: number; x1: number; z1: number; t0: number; t1: number; turn: number; pace: number;
  /** Which part of the path it keeps to, and half its width. */
  lane: number; half: number;
  knot: number; next: number; goal: number; place: Place | null; door: Door | null; leaving: boolean;
  /** The zone it is on its way to from another one, or -1. */
  bound: number;
  /** The spots it has at a place, one for each. */
  spots: number[];
  /** True while it has a place kept in a line. */
  queued: boolean;
  /** Only going through the building it is on its way to. */
  through: boolean;
  /** Going in through a door, so that it will be out of sight at the end of this piece. Coming is the way out. */
  entering: boolean; coming: boolean;
  /** What it does where it stays, for whoever draws it. */
  busy: Act;
  /** Its figures in the order they stand in a line: in a large party somebody grown up is in the middle. */
  row: number[];
  /** Where it has yet to walk by on this piece of its way, round those who wait in lines, and whether it goes one behind another now. */
  via: Turn[]; file: boolean;
  /** Its place at the end of a line is kept while it walks the last steps. */
  due: boolean;
  /** On its way out of a row of benches. */
  rising: boolean;
  /** Still outside the gates. */
  out: boolean;
  /** Its place in its list, so that it can leave it at once. */
  at: number; cell: number;
}

/** A line at one place. */
interface Queue { place: Place; line: Party[]; coming: number; next: number; most: number; minutes: number; /** How many places are taken, how many were before the last step up and until when they may still be, and the people as a row for that many. */ folk: number; /** How many have their place at the end kept and are a few steps away. */ due: number; was: number; until: number; row: Row; rowOf: number }

type Gaps = Record<'stand' | 'ride' | 'lift' | 'restroom' | 'service' | 'ticket' | 'entry' | 'exit', number>;

/** How the person drawing is told about each figure: where it stands, which way it looks, its step and what its arms do. */
export interface Figures {
  /** For each figure: x, z, turn and step. A step below zero is somebody who stands. */
  pose: Float32Array;
  /** For each figure: how far its feet swing, the turn of its head, what its arms do, and its own number. */
  move: Float32Array;
  /** For each figure: how fast it really goes over the ground, in metres a second, and the pace its party means to go at. */
  speed: Float32Array; pace: Float32Array;
  /** For each figure: what it does, as a place in ACTS, how many are in its party, and how high the seat is that it is on, 0 for none. */
  act: Uint8Array; many: Uint8Array; seat: Float32Array;
  /** For each figure: how high the ground is under it. Only the rows of the theater are raised. */
  floor: Float32Array;
  /** How many are in the picture now. */
  count: number;
}

/** What a party does where it stays, by the kind of place. At a stand or a ride this is after the line. */
const BUSY: Partial<Record<PlaceKind, Act>> = { stand: 'eat', ride: 'board', lift: 'board', game: 'play', stage: 'stage', shade: 'rest', look: 'look' };
const WALKS = ACTS.indexOf('walk'), LINE = ACTS.indexOf('line'), PAUSE = ACTS.indexOf('pause'), GAP = CROWD.places.gap;
const between = ([a, b]: readonly number[], t: number): number => a! + (b! - a!) * t;

/** The people of the fair. */
export class Crowd {
  readonly walks: Walks;
  /** The most people there may be. */
  readonly most: number;
  readonly parties: Party[] = [];
  /** Who each figure is, by its number. Null for a number that nobody has. */
  readonly who: (Person | null)[];
  /** Figures in each zone now, by zone and kind. Those on their way out are not counted. */
  readonly have: number[][] = Array.from({ length: ZONES }, () => Array<number>(KINDS).fill(0));
  /** Figures on their way to each zone from another. */
  readonly bound: number[][] = Array.from({ length: ZONES }, () => Array<number>(KINDS).fill(0));
  /** Figures outside the gates, on their way in, by kind. */
  readonly outside: number[] = Array<number>(KINDS).fill(0);
  /** Figures indoors in each zone. */
  readonly indoors: number[] = Array<number>(ZONES).fill(0);
  /** Parties that came in at each door so far. */
  readonly came: number[];
  /** What the simulation asks for now. */
  wanted: Wanted = wantedAt(undefined, undefined, 0, 1);
  /** How many people the lines of each zone are short of, by kind of place. */
  private readonly gaps: Gaps[] = Array.from({ length: ZONES }, () => ({ stand: 0, ride: 0, lift: 0, restroom: 0, service: 0, ticket: 0, entry: 0, exit: 0 }));
  /** Goes up whenever a figure's number changes hands. */
  looks = 0;
  /** Told whenever somebody is added, taken away or moved without walking. Only the tests listen. */
  watch: ((x: number, z: number, why: Reason, added: boolean) => void) | null = null;
  readonly figures: Figures;
  private readonly start: () => Maker;
  private make: Maker;
  /** Parties of each kind that were made and found no room yet. They come first when there is some, so that nobody who was drawn is dropped. */
  private readonly waiting = new Map<number, Person[]>();
  private readonly seed: number;
  private next: () => number;
  private readonly free: number[] = [];
  private readonly cells: Party[][] = Array.from({ length: ZONES * KINDS }, () => []);
  private readonly spots: Record<PlaceKind, number[]>[];
  private readonly knotsIn: number[][];
  /** The few knots of each zone that people stroll to. The ways to these are kept, so there are not too many. */
  private readonly goalsIn: number[][];
  private readonly indexOf = new Map<Place, number>();
  /** The knots in the gates, where people use the whole width. */
  private readonly gateKnots: Set<number>;
  private readonly queues = new Map<number, Queue>();
  private readonly taken = new Map<number, Uint8Array>();
  private readonly places: readonly Place[];
  /** For each zone the places with an inside, nearest to the zone first. */
  private readonly doorsNear: number[][];
  private readonly due = Array<number>(KINDS).fill(0);
  private serial = 0;
  private now = 0;
  private control = 0;
  private hour: HourCrowd | undefined;
  /** People to let in during this hour, by kind. */
  private inflow: number[] = [];
  private clock = 0;
  private seen: Seen | null = null;
  // Where each figure is drawn, how fast it goes, and the spot it has of its own at a place.
  private readonly x: Float32Array; private readonly z: Float32Array; private readonly h: Float32Array; private readonly step: Float32Array; private readonly swing: Float32Array; private readonly settled: Float32Array;
  private readonly tx: Float32Array; private readonly tz: Float32Array; private readonly th: Float32Array; private readonly ty: Float32Array; private readonly y: Float32Array;
  // In a line: how far each is from its head, in places, the place it goes to, when it may set off, who is ahead, and whether it has come to the line yet (2) or walks up to it (1).
  private readonly spot: Float32Array; private readonly goes: Float32Array; private readonly wake: Float64Array; private readonly ahead: Int32Array; private readonly lined: Uint8Array;
  /** The way round the benches that a figure has yet to walk to its spot, or out from it. */
  private readonly route: (readonly Point[] | null)[]; private readonly turnAt: Uint8Array;
  private readonly own: Uint8Array; private readonly shown: Uint8Array;
  private readonly heads = new Int32Array(4096); private readonly after: Int32Array; private readonly party: Int32Array;
  /** Where each figure of the picture was in the last one, how fast it means to go now, and how fast it went. */
  private readonly old: Float32Array; private readonly going: Float32Array; private readonly went: Float32Array;
  private drawnAt = 0;
  /** The lines that may reach into each square patch of the ground. */
  private nearby: Map<number, number[]> | null = null;

  /** Sets up the people of a network of ways. Maker says who comes, one party after another. Left out, it is the box figures. */
  constructor(walks: Walks, most: number, seed: number, maker: () => Maker = () => (serial, kind) => makeParty(seed, serial, kind)) {
    this.start = maker; this.make = maker();
    this.walks = walks; this.most = most; this.seed = seed; this.next = random(seed * 6151 + 17); this.places = walks.places;
    this.who = Array<Person | null>(most).fill(null);
    this.came = walks.doors.map(() => 0);
    const f = (): Float32Array => new Float32Array(most);
    this.x = f(); this.z = f(); this.h = f(); this.step = f(); this.swing = f(); this.settled = f(); this.tx = f(); this.tz = f(); this.th = f(); this.ty = f(); this.y = f(); this.spot = f(); this.goes = f(); this.wake = new Float64Array(most); this.ahead = new Int32Array(most); this.lined = new Uint8Array(most); this.route = Array<readonly Point[] | null>(most).fill(null); this.turnAt = new Uint8Array(most);
    this.old = new Float32Array(most * 2); this.going = f(); this.went = f();
    this.own = new Uint8Array(most); this.shown = new Uint8Array(most); this.after = new Int32Array(most); this.party = new Int32Array(most);
    this.figures = { pose: new Float32Array(most * 4), move: new Float32Array(most * 4), speed: f(), pace: f(), act: new Uint8Array(most), many: new Uint8Array(most), seat: f(), floor: f(), count: 0 };
    this.spots = Array.from({ length: ZONES }, (_, z) => Object.fromEntries(KINDS_OF_PLACE.map((k) => [k, this.places.flatMap((p, i) => (p.zone === z && p.kind === k ? [i] : []))])) as Record<PlaceKind, number[]>);
    this.gateKnots = new Set(walks.doors.flatMap((d) => (d.kind === 'gate' ? d.knots.slice(1) : [])));
    const outside = new Set(walks.doors.flatMap((d) => (d.kind === 'bus' ? [] : d.knots.slice(0, 2))));
    this.knotsIn = Array.from({ length: ZONES }, (_, z) => walks.knots.flatMap((k, i) => (k.zone === z && !outside.has(i) && walks.links[i]!.some((l) => l.room > W.room) ? [i] : [])));
    this.goalsIn = this.knotsIn.map((list) => { const every = Math.max(1, list.length / W.goals); return Array.from({ length: Math.min(W.goals, list.length) }, (_, i) => list[Math.floor(i * every)]!); });
    this.places.forEach((p, i) => this.indexOf.set(p, i));
    const middle = this.knotsIn.map((list) => { const n = Math.max(1, list.length); return [list.reduce((a, k) => a + walks.knots[k]!.x, 0) / n, list.reduce((a, k) => a + walks.knots[k]!.z, 0) / n] as const; });
    this.doorsNear = middle.map(([mx, mz], z) => this.places.flatMap((p, i) => (p.inside ? [i] : [])).sort((a, b) => { const p = this.places[a]!, q = this.places[b]!; return (p.zone === z ? 0 : Math.hypot(p.at.x - mx, p.at.z - mz)) - (q.zone === z ? 0 : Math.hypot(q.at.x - mx, q.at.z - mz)); }).slice(0, 12));
    this.clear();
  }

  /** Sends everybody away and starts again from the seed. */
  private clear(): void {
    this.nearby ??= this.lineCells();
    this.next = random(this.seed * 6151 + 17); this.make = this.start(); this.waiting.clear();
    this.parties.length = 0; this.free.length = 0; this.serial = 0; this.looks++;
    for (let i = this.most - 1; i >= 0; i--) this.free.push(i);
    this.who.fill(null); this.shown.fill(0); this.came.fill(0); this.due.fill(0); this.indoors.fill(0); this.outside.fill(0);
    for (const row of [...this.have, ...this.bound]) row.fill(0);
    for (const c of this.cells) c.length = 0;
    this.queues.clear(); this.taken.clear();
    this.places.forEach((p, i) => { if (p.line) this.queues.set(i, { place: p, line: [], coming: 0, next: 0, most: 1, minutes: 0, folk: 0, due: 0, was: 0, until: 0, row: [], rowOf: -1 }); else if (!p.inside) this.taken.set(i, new Uint8Array(p.slots.length)); });
  }

  /** The hour of the fair's clock that everybody lives in, counted from opening. */
  get hourNow(): number { return this.clock; }

  /** How many people are on the grounds in all, with those on their way out. */
  get total(): number { return this.most - this.free.length; }

  /**
   * Lets the fair's clock run on to an hour, counted from opening. `crowds` holds the true crowd of every hour played so far. `seen` is what the camera shows, and
   * nobody in it is added, taken away or moved. A clock that has jumped, or gone back, starts with everybody in place.
   */
  advance(hour: number, crowds: readonly HourCrowd[], seen: Seen | null): void {
    const now = hour * DAY.secondsPerHour, last = crowds.length - 1, jump = now < this.now - 1e-9 || now > this.now + T.jump, first = this.hour === undefined && last >= 0;
    this.seen = seen; this.clock = hour;
    if (this.hour !== crowds[last] || !this.inflow.length) this.inflow = comingIn(crowds[last - 1], crowds[last], this.most * T.room);
    this.hour = crowds[last];
    this.wanted = wantedAt(crowds[last - 1], crowds[last], inHour(hour), this.most * T.room);
    if (last < 0) { if (this.parties.length || this.now > 0) this.clear(); this.now = this.control = now; return; }
    if (jump || (first && now > T.jump)) { this.clear(); this.now = this.control = now; this.setLines(); this.fill(); this.settleLines(); return; }
    const dt = now - this.now;
    this.now = now;
    if (dt <= 0) return;
    while (this.control + T.control <= now) { this.control += T.control; this.steer(); }
    this.serve();
    for (let i = this.parties.length - 1; i >= 0; i--) { const p = this.parties[i]!; for (let k = 0; p.t1 <= now && k < 40 && this.parties[i] === p; k++) this.on(p); }
  }

  // ---- What the simulation asks for ----

  /** True when somebody at a spot can be seen, or nearly. */
  private inSight(x: number, z: number): boolean { return this.seen !== null && inView(this.seen, { x, z }, W.edge); }

  private short(z: number, k: number): number { return this.wanted.zones[z]![k]! - this.have[z]![k]! - this.bound[z]![k]!; }

  /** The zone with the most need of a kind, by chance and by how much each lacks. -1 when none does. */
  private lacking(k: number, but = -1): number {
    let all = 0;
    for (let z = 0; z < ZONES; z++) if (z !== but && !this.hour!.closed[z]) all += Math.max(0, this.short(z, k));
    if (all < 0.5) return -1;
    let at = this.next() * all;
    for (let z = 0; z < ZONES; z++) if (z !== but && !this.hour!.closed[z]) { at -= Math.max(0, this.short(z, k)); if (at <= 0) return z; }
    return -1;
  }

  /** Twice a second of the fair's clock: lets people in, sends people home, and evens out the zones among those nobody can see. */
  private steer(): void {
    const sum = (list: number[][], k: number): number => list.reduce((n, row) => n + row[k]!, 0);
    this.setLines();
    for (let k = 0; k < KINDS; k++) {
      const goal = sum(this.wanted.zones, k), here = sum(this.have, k) + this.outside[k]!, gap = goal - here;
      // The simulation's own arrivals, and a few more or fewer if the count has fallen behind.
      this.due[k]! += (this.inflow[k]! * T.control) / DAY.secondsPerHour + Math.max(0, gap - 2) * 0.1;
      while (this.due[k]! >= 1 && this.free.length > 4) { const p = this.arrive(k); if (!p) break; this.due[k]! -= p.folk.length; }
      this.due[k] = Math.min(this.due[k]!, 30);
      let extra = here - goal;
      for (let tries = 0; extra > 1.5 && tries < 24; tries++) { const p = this.fromFullest(k); if (!p) break; if (p.leaving) continue; if (this.goHome(p)) extra -= p.folk.length; }
      // Those out of sight are moved to where they belong.
      for (let tries = 0; tries < 30; tries++) {
        const p = this.fromFullest(k);
        if (!p || p.leaving) break;
        const spare = this.have[p.zone]![k]! - this.wanted.zones[p.zone]![k]!;
        if (spare < Math.max(1.5, p.folk.length * 0.6)) break;
        const to = this.lacking(k, p.zone);
        if (to < 0) break;
        if (p.bound < 0 && this.hidden(p)) this.moveTo(p, to);
      }
    }
  }

  /** Somebody of a kind from the zone that has the most too many of them. */
  private fromFullest(k: number): Party | null {
    let best = -1, most = 0.5;
    for (let z = 0; z < ZONES; z++) { const extra = this.have[z]![k]! - this.wanted.zones[z]![k]!; if (extra > most && this.cells[z * KINDS + k]!.length) { most = extra; best = z; } }
    if (best < 0) return null;
    const list = this.cells[best * KINDS + k]!;
    return list[Math.floor(this.next() * list.length)]!;
  }

  /** Where a party's middle is now. */
  private spotOf(p: Party): readonly [number, number] { const t = p.t1 > p.t0 ? Math.min(1, Math.max(0, (this.now - p.t0) / (p.t1 - p.t0))) : 1; return [p.x0 + (p.x1 - p.x0) * t, p.z0 + (p.z1 - p.z0) * t]; }

  private hidden(p: Party): boolean {
    if (p.doing === 'inside') return true;
    const [x, z] = this.spotOf(p);
    if (this.inSight(x, z)) return false;
    // Those who have not caught up with their party yet count too.
    return !p.folk.some((i) => (this.shown[i] && this.inSight(this.x[i]!, this.z[i]!)) || (this.own[i] && this.inSight(this.tx[i]!, this.tz[i]!)));
  }

  // ---- Coming and going ----

  /** A new party of a kind. Null when there is no room for one. */
  private born(k: number): Party | null {
    const people = this.waiting.get(k) ?? this.make(this.serial++, k);
    if (people.length > this.free.length) { this.waiting.set(k, people); return null; }
    this.waiting.delete(k);
    const folk = people.map((person) => { const i = this.free.pop()!; this.who[i] = person; this.shown[i] = 0; this.own[i] = 0; this.lined[i] = 0; this.route[i] = null; this.step[i] = this.next() * TAU; return i; });
    const slow = people.some((p) => p.thing === 'stroller') ? 0.92 : 1, young = people.some((p) => p.age === 0) ? 1.08 : 9;
    const p: Party = {
      id: this.serial, kind: k, people, folk, zone: -1, doing: 'walk', x0: 0, z0: 0, x1: 0, z1: 0, t0: this.now, t1: this.now, turn: 0, pace: Math.min(young, between(W.pace[k]!, this.next())) * slow, lane: between(W.lane, this.next()), half: Math.max(...people.map((q) => Math.abs(q.right))) + 0.25,
      knot: 0, next: -1, goal: -1, place: null, door: null, leaving: false, bound: -1, spots: [], queued: false, through: false, entering: false, coming: false, busy: 'talk', row: rowOf(folk, people), via: [], file: false, due: false, rising: false, out: false, at: this.parties.length, cell: -1,
    };
    this.parties.push(p);
    this.looks++;
    return p;
  }

  /** Puts a party in a zone's count, or in none. */
  private setZone(p: Party, zone: number): void {
    const n = p.folk.length, cell = p.leaving || zone < 0 ? -1 : zone * KINDS + p.kind;
    if (p.zone >= 0 && p.doing === 'inside' && p.zone !== zone) { this.indoors[p.zone]! -= n; if (zone >= 0) this.indoors[zone]! += n; }
    const wasOut = p.out;
    p.zone = zone; p.out = !p.leaving && zone < 0;
    if (p.out !== wasOut) this.outside[p.kind]! += p.out ? n : -n;
    if (cell === p.cell) return;
    if (p.cell >= 0) { const list = this.cells[p.cell]!, i = list.indexOf(p); list[i] = list.at(-1)!; list.pop(); this.have[Math.floor(p.cell / KINDS)]![p.kind]! -= n; }
    if (cell >= 0) { this.cells[cell]!.push(p); this.have[zone]![p.kind]! += n; }
    p.cell = cell;
  }

  private setBound(p: Party, zone: number): void {
    const n = p.folk.length;
    if (p.bound >= 0) this.bound[p.bound]![p.kind]! -= n;
    p.bound = zone;
    if (zone >= 0) this.bound[zone]![p.kind]! += n;
  }

  private setDoing(p: Party, doing: Doing): void {
    if (p.doing === doing) return;
    if (p.zone >= 0) { if (p.doing === 'inside') this.indoors[p.zone]! -= p.folk.length; if (doing === 'inside') this.indoors[p.zone]! += p.folk.length; }
    p.doing = doing;
    if (doing === 'inside') for (const i of p.folk) { this.shown[i] = 0; this.own[i] = 0; }
  }

  /** Takes a party off the grounds. */
  private gone(p: Party, why: Reason): void {
    if (this.watch) { const [x, z] = this.spotOf(p); this.watch(x, z, why, false); }
    this.letGo(p); this.setBound(p, -1); this.setDoing(p, 'walk'); p.leaving = true; this.setZone(p, -1);
    for (const i of p.folk) { this.who[i] = null; this.shown[i] = 0; this.free.push(i); }
    const last = this.parties.pop()!;
    if (last !== p) { this.parties[p.at] = last; last.at = p.at; }
    this.looks++;
  }

  /** Lets a party in at one of the doors, in the shares the simulation gives, and sends it where people are lacking. */
  private arrive(k: number): Party | null {
    const p = this.born(k);
    if (!p) return null;
    const shares = arrivalShares(this.walks.doors, this.hour!.bus), all = this.came.reduce((a, b) => a + b, 0) + 1;
    let best = 0, most = -Infinity;
    // Whichever door has had the least of its share so far.
    shares.forEach((s, i) => { const behind = s * all - this.came[i]!; if (behind > most) { most = behind; best = i; } });
    const file = this.fileFor(best, 'entry'), door = this.walks.doors[file < 0 ? best : file]!, k0 = door.knots[0]!, at = this.walks.knots[k0]!;
    this.came[file < 0 ? best : file]!++;
    p.knot = k0; const by = this.walks.knots[door.knots[Math.min(1, door.knots.length - 1)]!]!;
    // At opening time some are at the gates already. Later on they come from all over the lots outside, as far to the sides as the ground is clear.
    p.x0 = p.x1 = at.x; p.z0 = p.z1 = at.z;
    if (door.kind !== 'bus') for (let t = 0, wide = door.kind === 'gate' ? W.apart : 14; t < 4; t++, wide *= 0.5) {
      const side = (this.next() - 0.5) * 2 * wide, long = Math.hypot(by.x - at.x, by.z - at.z) || 1, on = this.next() * (this.clock < T.early ? long - (door.file ? 14 : 6) : 12), ux = (by.x - at.x) / long, uz = (by.z - at.z) / long, x = at.x - uz * side + ux * on, z = at.z + ux * side + uz * on;
      if (this.walks.ground.roomAlong([x, z], [by.x, by.z]) > 0.4) { p.x0 = p.x1 = x; p.z0 = p.z1 = z; break; }
    }
    p.t0 = p.t1 = this.now;
    this.watch?.(p.x0, p.z0, door.kind === 'bus' ? 'inside' : 'gate', true);
    // Outside the gates they are in no zone yet, only on their way to one.
    const zone = this.lacking(k), first = this.walks.knots[door.knots.at(-1)!]!.zone, to = zone < 0 ? first : zone;
    this.setZone(p, at.zone);
    // An hour of the fair takes a minute and a half, and a walk across it takes ten. When the ground inside the gates is full of people on their way,
    // whoever comes next and wants to go far starts beyond it, out of sight or out of a building.
    const here = (list: number[][]): number => list[first]!.reduce((a, b) => a + b, 0);
    if (to !== first && here(this.have) > T.crush * here(this.wanted.zones) + 20) { this.moveTo(p, to, door.kind === 'bus' ? 'inside' : 'gate'); return p; }
    // More than the lines at the gate can hold: the rest have come in a little before, and start where nobody sees them.
    if (door.file && file < 0 && this.gateSeen(door)) { this.moveTo(p, to, 'gate'); return p; }
    if (to !== p.zone) this.setBound(p, to);
    if (door.file && file >= 0) {
      const { ticket, entry } = door.file, q = this.queues.get(ticket);
      this.join(p, q && q.coming < L.gate.wayTicket && this.next() < L.gate.buy ? ticket : entry);
    } else if (!this.byDoor(p, to)) this.choose(p, to);
    if (door.kind === 'tractor') { p.next = door.knots[1]!; this.toward(p, by.x, by.z, p.x0, p.z0); }
    // Nobody watches: it is let go on at once.
    if (!this.inSight(p.x0, p.z0)) this.skip(p);
    return p;
  }

  /** How far it is from a knot out through a gate, without the toll that keeps others from cutting through it. */
  private toGate(door: Door, knot: number): number { return Math.max(0, this.walks.farTo(door.knots[0]!)[knot]! - CROWD.ground.toll); }

  /** True when the main gate can be seen at a file of it. Only then does anybody wait there. */
  private gateSeen(door: Door): boolean { const a = this.walks.knots[door.knots.at(-3)!]!; return this.inSight(a.x, a.z); }

  /** The file of the main gate for a party, from a door on: that door, or another if fewer are on their way to it. A file lets so many through in the time it takes to walk up to it, and no more than that are sent to one. Those that people use the other way come later. -1 when the door has no lines, nobody sees them, or all are full. */
  private fileFor(from: number, way: 'entry' | 'exit'): number {
    const { doors } = this.walks, door = doors[from]!;
    if (!door.file || !this.gateSeen(door)) return -1;
    let best = -1, least = Infinity;
    doors.forEach((d, i) => {
      if (!d.file || (d.kind === 'tractor' && i !== from) || (door.kind === 'tractor' && i !== from)) return;
      const mine = this.queues.get(d.file[way])!, other = this.queues.get(d.file[way === 'entry' ? 'exit' : 'entry'])!, cost = mine.coming + other.coming * 1.5 + (i === from ? -3 : 0);
      if (mine.coming < L.gate.way && cost < least) { least = cost; best = i; }
    });
    return best;
  }

  /** Sets off for a line at the main gate. */
  private join(p: Party, i: number): void { const place = this.places[i]!, q = this.queues.get(i)!; p.place = place; p.goal = place.knot; p.through = false; q.coming += p.folk.length; p.queued = true; this.leg(p); }

  /** Sends a party home, out through a gate. One that is indoors or out of sight just goes, unless the gate it would take can be seen: then it is let go from where it comes into view. */
  private goHome(p: Party): boolean {
    if (p.entering || p.coming) return false;
    // Whoever is between the benches gets up in their own time.
    if (p.doing === 'stay' && p.spots.length && p.place?.slots[p.spots[0]!]!.ways && !this.hidden(p)) return false;
    const { doors } = this.walks, hidden = this.hidden(p), out = doors.filter((d) => d.kind === 'gate');
    let at = this.next() * out.reduce((n, d) => n + d.share / (150 + this.toGate(d, p.knot)), 0), door = out[0]!;
    for (const d of out) { at -= d.share / (150 + this.toGate(d, p.knot)); if (at <= 0) { door = d; break; } }
    if (hidden) {
      const from = this.beforeSight(p.doing === 'inside' ? p.place!.knot : p.knot, door.knots[0]!);
      if (from < 0) { this.gone(p, p.doing === 'inside' ? 'inside' : 'unseen'); return true; }
      this.letGo(p); this.setDoing(p, 'walk'); this.put(p, from);
    }
    // From the middle of the fair it is a long way out. If everything is in sight, some go into a hall and are not seen again.
    const far = this.toGate(door, p.knot);
    p.leaving = true; this.setBound(p, -1); this.setZone(p, p.zone);
    if (!hidden && far > W.far) { const near = this.nearDoor(p.knot, far * 0.7); if (near >= 0) { p.door = null; this.head(p, near); return true; } }
    this.letGo(p); this.setDoing(p, 'walk');
    p.door = door; p.place = null; p.goal = door.knots[0]!;
    // Out through the main gate they go by the file with the shortest line.
    const file = door.file ? this.fileFor(this.walks.doors.indexOf(door), 'exit') : -1;
    if (file >= 0) { p.door = this.walks.doors[file]!; this.join(p, p.door.file!.exit); return true; }
    this.leg(p);
    return true;
  }

  /** The nearest way indoors from a knot, if there is one nearer than this. */
  private nearDoor(knot: number, most: number): number {
    let best = -1, least = most;
    const { x, z } = this.walks.knots[knot]!;
    this.places.forEach((p, i) => { if (!p.inside || this.hour!.closed[p.zone] || Math.abs(p.at.x - x) + Math.abs(p.at.z - z) > least * 1.4) return; const d = this.walks.farTo(p.knot)[knot]!; if (d < least) { least = d; best = i; } });
    return best;
  }

  /** The last knot out of sight on the way to a goal that can be seen from there on, or -1 when the whole way is out of sight. */
  private beforeSight(from: number, goal: number): number {
    const next = this.walks.wayTo(goal);
    for (let k = from, n = 0; k !== goal && n < 1500; n++) { const to = next[k]!, a = this.walks.knots[k]!, b = this.walks.knots[to]!; if (this.inSight(a.x, a.z)) return -1; if (this.inSight(b.x, b.z)) return k; k = to; }
    return -1;
  }

  /** Puts a party on a knot, standing. */
  private put(p: Party, knot: number): void { const at = this.walks.knots[knot]!; p.knot = knot; p.next = -1; p.via.length = 0; p.file = false; p.entering = p.coming = false; p.x0 = p.x1 = at.x; p.z0 = p.z1 = at.z; p.t0 = p.t1 = this.now; for (const i of p.folk) { this.shown[i] = 0; this.own[i] = 0; } this.setZone(p, at.zone); }

  /** Moves a party that nobody can see to another zone, where nobody can see it either: in the open there, or inside a building near by. */
  private moveTo(p: Party, zone: number, why: Reason = p.doing === 'inside' ? 'inside' : 'unseen'): void {
    const knots = this.knotsIn[zone]!;
    if (this.next() > (CROWD.inside[zone]! - this.indoors[zone]! / Math.max(1, this.have[zone]!.reduce((a, b) => a + b, 0))) * 1.6) for (let t = 0; t < 8; t++) {
      const k = knots[Math.floor(this.next() * knots.length)]!, at = this.walks.knots[k]!;
      if (this.inSight(at.x, at.z)) continue;
      this.tell(p, why); this.letGo(p); this.setBound(p, -1); this.setDoing(p, 'walk'); this.put(p, k); this.watch?.(at.x, at.z, 'unseen', true);
      this.choose(p, zone);
      return;
    }
    const near = this.doorsNear[zone]!.filter((i) => !this.hour!.closed[this.places[i]!.zone]);
    if (!near.length) return;
    const mine = near.filter((i) => this.places[i]!.zone === zone), list = mine.length ? mine : near.slice(0, 4), i = list[Math.floor(this.next() * list.length)]!, place = this.places[i]!;
    this.tell(p, why); this.letGo(p); this.setBound(p, -1);
    this.setDoing(p, 'walk'); this.put(p, place.knot);
    this.watch?.(place.at.x, place.at.z, 'inside', true);
    p.place = place; p.goal = place.knot; this.setDoing(p, 'inside');
    if (place.zone !== zone) this.setBound(p, zone);
    p.t0 = this.now; p.t1 = this.now + this.next() * 6;
  }

  private tell(p: Party, why: Reason): void { if (this.watch) { const [x, z] = this.spotOf(p); this.watch(x, z, why, false); } }

  /** Puts everybody in place at once: half of them where they were going, and half on their way. */
  private fill(): void {
    for (let z = 0; z < ZONES; z++) for (let k = 0; k < KINDS; k++) {
      let lack = this.wanted.zones[z]![k]!;
      while (lack > 0.5) {
        const p = this.born(k);
        if (!p) return;
        lack -= p.folk.length;
        const list = this.knotsIn[z]!;
        this.put(p, list[Math.floor(this.next() * list.length)]!);
        this.watch?.(p.x0, p.z0, 'fill', true);
        this.choose(p, z);
        if (p.place && this.next() < 0.6) { const place = p.place; this.put(p, place.knot); if (place.line) { const by = this.besideHead(place, [p.x0, p.z0]); p.x0 = p.x1 = by.x; p.z0 = p.z1 = by.z; } this.reach(p); if (this.parties[p.at] === p && p.doing !== 'line' && !p.place?.slots[0]?.ways) { p.t1 = this.now + (p.t1 - this.now) * this.next(); if (p.entering) { this.on(p); p.t1 = this.now + (p.t1 - this.now) * this.next(); } } } else if (p.doing === 'walk') { const t = this.next() * (p.t1 - p.t0); p.t0 -= t; p.t1 -= t; }
      }
    }
  }

  /** After a jump in time the heads of the lines have waited for a while already. */
  private settleLines(): void { for (const q of this.queues.values()) if (q.line[0]) q.next = this.now + this.served(q, q.line[0]) * this.next(); }

  // ---- What to do next ----

  /** True when a place can be visited now. */
  open(place: Place): boolean {
    const { hour } = this;
    if (place.kind === 'entry' || place.kind === 'exit' || place.kind === 'ticket') return true;
    if (!hour || hour.closed[place.zone]) return false;
    if (hour.storm && !place.inside) return false;
    if (place.kind === 'hall' && place.zone !== 5 && this.clock >= T.halls) return false;
    return place.kind !== 'stage' || this.playing(this.indexOf.get(place)!);
  }

  /** How many seconds it is to the end of the act at a place with seats, or of one that begins soon, for which people come early. 0 at any other place. */
  private showEnd(i: number): number { const place = this.places[i]!, { hour } = this; return place.kind === 'stage' && place.slots[0]!.ways && hour && !hour.closed[place.zone] && !hour.storm ? untilEnd(i, this.clock, WANT.show.before) : 0; }

  /** True when an act is on at a stage. */
playing(place: number): boolean { return actOn(place, this.clock) !== null; }

  /** How much a kind of guest wants a kind of place in a zone right now. */
  private pull(kind: PlaceKind, k: number, zone: number): number {
    const hour = this.hour!, base = (WANT as unknown as Record<string, number[]>)[kind]![k]! * (1 + (L.fill * (this.gaps[zone]![kind as keyof Gaps] ?? 0)) / Math.max(1, this.have[zone]!.reduce((a, b) => a + b, 0))), all = Math.max(1, this.have[zone]!.reduce((a, b) => a + b, 0));
    if (kind === 'stand') return base * (0.25 + 0.75 * ((hour.appetite[0]! + 2 * hour.appetite[1]! + hour.appetite[2]!) / 4)) * (1 + Math.max(...hour.waits.food[0]!) * 0.02);
    if (kind === 'ride') return base * (1 + Math.max(...hour.waits.rides) * 0.02);
    if (kind === 'shade') return base + WANT.rest * hour.resting[zone]!;
    if (kind === 'hall' || kind === 'restroom') { const part = this.indoors[zone]! / all, most = CROWD.inside[zone]!; return part >= most ? 0 : base * (zone > 3 && kind === 'hall' ? 4 * (1 - part / most) + 0.4 : 1); }
    return base;
  }

  /** Picks something to do in a zone and sets off for it. */
  private choose(p: Party, zone: number): void {
    const spots = this.spots[zone]!, k = p.kind;
    // Whoever is by the barns' yards, or comes out of the barn beside them, often goes to the fence to look at the animals.
    if (zone === 4 && p.place?.kind !== 'look') {
      const near = spots.look.filter((i) => this.walks.farTo(this.places[i]!.knot)[p.knot]! < WANT.yard.far && this.open(this.places[i]!) && this.roomAt(i, p));
      if (near.length && this.next() < WANT.yard.share) { this.head(p, near[Math.floor(this.next() * near.length)]!); return; }
    }
    // An act draws people of the zone, while there is still room before the stage. Out of sight they take the short way to it, or it would be over before they came.
    if (p.place?.kind !== 'stage') {
      const on = spots.stage.filter((i) => (this.open(this.places[i]!) || this.showEnd(i) > 0) && this.roomAt(i, p));
      if (on.length && this.next() < WANT.show.share) {
        if (p.doing !== 'inside' && this.hidden(p)) { const goal = this.places[on[0]!]!.knot, from = this.beforeSight(p.knot, goal), to = from < 0 ? goal : from; if (to !== p.knot && !this.inSight(this.walks.knots[to]!.x, this.walks.knots[to]!.z)) { this.tell(p, 'unseen'); this.letGo(p); this.put(p, to); this.watch?.(p.x0, p.z0, 'unseen', true); } }
        this.head(p, on[0]!);
        return;
      }
    }
    for (let tries = 0; tries < 6; tries++) {
      let all = WANT.stroll[k]! * (tries < 5 ? 1 : 0);
      const pulls = KINDS_OF_PLACE.map((kind) => { const w = spots[kind].length ? this.pull(kind, k, zone) : 0; all += w; return w; });
      let at = this.next() * all, chosen: PlaceKind | null = null;
      for (let i = 0; i < pulls.length; i++) { at -= pulls[i]!; if (at < 0) { chosen = KINDS_OF_PLACE[i]!; break; } }
      if (!chosen) break;
      const place = this.pickPlace(p, spots[chosen]);
      if (place >= 0) { this.head(p, place); return; }
    }
    this.stroll(p, zone);
  }

  /** One of these places: open, with room, and not further than need be. */
  private pickPlace(p: Party, list: readonly number[]): number {
    let best = -1, least = Infinity;
    for (let t = 0; t < W.look; t++) {
      const i = list[Math.floor(this.next() * list.length)]!, place = this.places[i]!;
      if (!this.open(place) || i === (p.place ? this.indexOf.get(p.place)! : -1) || !this.roomAt(i, p)) continue;
      const line = place.line ? this.queues.get(i)!.line.length : 0, sort = place.kind === 'stand' ? this.hour!.appetite[place.sort]! : place.kind === 'ride' ? 1 + this.hour!.waits.rides[place.sort]! * 0.05 : 1;
      const d = ((this.walks.farTo(place.knot)[p.knot]! + 30) * (0.5 + this.next()) * (1 + line * 0.05)) / Math.max(0.2, sort);
      if (d < least) { least = d; best = i; }
    }
    return best;
  }

  /** True when a party still fits at a place. */
  private roomAt(i: number, p: Party): boolean {
    const q = this.queues.get(i), n = p.folk.length;
    // A long line loses people at its head while others are still on their way to it, so more may set off than fit in it at once.
    if (q) return q.coming + n <= Math.max(q.minutes > 4 ? q.most * L.ahead : q.most, n);
    const used = this.taken.get(i);
    // The theater holds more people than a small crowd can spare.
    return !used || used.reduce((a, b) => a - b, this.places[i]!.slots[0]?.ways ? Math.min(used.length, Math.max(12, WANT.show.most * this.have[this.places[i]!.zone]!.reduce((a, b) => a + b, 0))) : used.length) >= n;
  }

  /** Sets off for a place and keeps its spots there. */
  private head(p: Party, i: number): void {
    const place = this.places[i]!, was = p.doing, q = this.queues.get(i), used = this.taken.get(i), spots = used ? this.together(place, used, p.folk.length) : null;
    if (used && !spots) { this.stroll(p, place.zone); return; }
    this.letGo(p); this.setDoing(p, 'walk');
    p.through = false; p.place = place; p.goal = place.knot;
    if (q) { q.coming += p.folk.length; p.queued = true; } else if (used && spots) for (const at of spots) { used[at] = 1; p.spots.push(at); }
    if (was === 'inside') { this.comeOut(p); return; }
    this.leg(p);
  }

  /** Free spots at a place for a whole party, close to each other. Null when there are none. */
  private together(place: Place, used: Uint8Array, many: number): number[] | null {
    const { slots } = place, free = slots.flatMap((_, s) => (used[s] ? [] : [s])), from = Math.floor(this.next() * (slots[0]?.ways ? Math.min(free.length, WANT.show.front) : free.length));
    if (free.length < many) return null;
    for (let k = 0; k < free.length; k++) {
      const a = slots[free[(from + k) % free.length]!]!, far = (s: number): number => Math.hypot(slots[s]!.x - a.x, slots[s]!.z - a.z), near = free.filter((s) => far(s) <= W.reach);
      // In the order of the place itself, so that whoever comes one after another in the party stands side by side.
      if (near.length >= many) return near.sort((s, t) => far(s) - far(t)).slice(0, many).sort((s, t) => s - t);
    }
    return null;
  }

  /** Walks to a knot somewhere in a zone. */
  private stroll(p: Party, zone: number): void {
    const list = this.goalsIn[zone]!, was = p.doing, out = p.place;
    let best = p.knot, least = Infinity;
    for (let t = 0; t < 4; t++) { const k = list[Math.floor(this.next() * list.length)]!, far = this.walks.farTo(k)[p.knot]!; if (far > 25 && far * (0.6 + this.next()) < least) { least = far; best = k; } }
    this.letGo(p); this.setDoing(p, 'walk');
    p.goal = best;
    if (was === 'inside' && out) { p.place = out; this.comeOut(p); p.place = null; } else { p.place = null; this.leg(p); }
  }

  /** Gives back whatever a party holds at a place: its spots, or its place in a line. */
  private letGo(p: Party): void {
    const { place } = p;
    if (!place) return;
    const i = this.indexOf.get(place)!, q = this.queues.get(i), used = this.taken.get(i);
    if (q && p.due) { p.due = false; q.due -= p.folk.length; }
    if (q && p.queued) { q.coming -= p.folk.length; p.queued = false; const at = q.line.indexOf(p); if (at >= 0) { q.line.splice(at, 1); this.closeUp(q); } }
    if (used) for (const s of p.spots) used[s] = 0;
    p.spots.length = 0; p.place = null;
    for (const f of p.folk) { this.own[f] = 0; this.lined[f] = 0; this.route[f] = null; }
  }

  // ---- Walking ----

  /** Starts on the next straight piece of the way. */
  private leg(p: Party): void {
    const { walks } = this, here = walks.knots[p.knot]!, [x, z] = this.spotOf(p);
    p.entering = p.coming = false;
    if (p.knot === p.goal) { this.go(p, here.x, here.z, x, z); p.next = p.goal; return; }
    let next = walks.wayTo(p.goal)[p.knot]!;
    // To the end of a line, and not to its head, once it is near and the way is clear.
    const q = p.queued && p.place ? this.queues.get(this.indexOf.get(p.place)!) : undefined;
    if (q && (next === p.goal || Math.hypot(q.place.at.x - x, q.place.at.z - z) < W.round) && this.toEnd(p, q, x, z)) return;
    // A knot where people stand in a line now is passed over for the one after it.
    for (let k = 0; k < 4 && next !== p.goal && this.amongLines(walks.knots[next]!.x, walks.knots[next]!.z); k++) { const on = walks.wayTo(p.goal)[next]!, to = walks.knots[on]!; if (walks.ground.roomAlong([x, z], [to.x, to.z]) < 0.3) break; next = on; }
    p.next = next;
    const a = walks.knots[next]!;
    if (next === p.goal) { this.go(p, a.x, a.z, x, z); return; }
    // On the right hand side of the way, as far over as it is clear both on this piece and on the next.
    const after = walks.wayTo(p.goal)[next]!, room = Math.max(0, Math.min(walks.roomOf(p.knot, next), walks.roomOf(next, after)) - p.half * 0.7) * (this.gateKnots.has(next) ? p.lane * 1.8 - 0.85 : p.leaving ? p.lane * 1.25 - 0.3 : p.lane), b = walks.knots[after]!, dx = b.x - here.x, dz = b.z - here.z, long = Math.hypot(dx, dz) || 1;
    this.go(p, a.x - (dz / long) * room, a.z + (dx / long) * room, x, z);
  }

  /** Sends a party to the end of the line it is bound for. False when there is no clear way to it from here. */
  private toEnd(p: Party, q: Queue, x: number, z: number): boolean {
    const { ground } = this.walks, end = (mine: number): Slot => this.placeIn(q.place.slots, q.folk + q.due - mine + (p.half + 0.3) / GAP);
    let tail = end(p.due ? p.folk.length : 0), by: Slot | null = null;
    if (ground.roomAlong([x, z], [tail.x, tail.z]) <= 0.35) {
      // Not in one straight piece: past the side of the head, and along the line to its end.
      by = this.besideHead(q.place, [x, z]);
      if (ground.roomAlong([x, z], [by.x, by.z]) <= 0.1 || ground.roomAlong([by.x, by.z], [tail.x, tail.z]) <= 0.2) return false;
    }
    const far = Math.hypot(tail.x - x, tail.z - z);
    if (by) { this.go(p, by.x, by.z, x, z); p.next = -1; if (far < 1.5) return false; if (Math.hypot(by.x - x, by.z - z) > 0.5) return true; }
    // A few steps before the end it looks again, since others may have come first, and from there its place is kept.
    if (far > W.short * 1.5) { const k = 1 - W.short / far; this.go(p, x + (tail.x - x) * k, z + (tail.z - z) * k, x, z); p.next = -1; return true; }
    if (!p.due) { tail = end(0); p.due = true; q.due += p.folk.length; }
    this.go(p, tail.x, tail.z, x, z); p.next = p.goal;
    return true;
  }

  /** True when people stand in a line at a spot or right beside it. */
  private amongLines(x: number, z: number): boolean {
    for (const i of this.nearby!.get(Math.floor(x / W.round) * 1000 + Math.floor(z / W.round)) ?? []) { const q = this.queues.get(i)!; if (q.folk > 1 && Math.abs(q.place.at.x - x) + Math.abs(q.place.at.z - z) < q.folk * 1.6 + 2) for (const g of this.rowAt(q)) for (const o of g) if (Math.hypot(o[0] - x, o[1] - z) < 0.9) return true; }
    return false;
  }

  /** The lines by the patch of ground that each may reach into. */
  private lineCells(): Map<number, number[]> {
    const cells = new Map<number, number[]>(), c = W.round;
    this.places.forEach((p, i) => { if (p.line) for (const key of new Set(p.slots.map((s) => Math.floor(s.x / c) * 1000 + Math.floor(s.z / c)))) { const list = cells.get(key); if (list) list.push(i); else cells.set(key, [i]); } });
    return cells;
  }

  /** The people in a line as a row with its gaps, for whoever walks round it. Those who have just moved up may still be where they were. */
  private rowAt(q: Queue): Row {
    const n = Math.max(q.folk, this.now < q.until ? q.was : 0) + (q.coming > q.folk ? 1 : 0);
    if (n === q.rowOf) return q.row;
    const { slots } = q.place, groups: Point[][] = [];
    for (let i = 0; i < n; i++) { const { x, z } = i < slots.length ? slots[i]! : this.placeIn(slots, i), last = groups.at(-1)?.at(-1); if (last && Math.hypot(x - last[0], z - last[1]) < GAP * 1.6) groups.at(-1)!.push([x, z]); else groups.push([[x, z]]); }
    q.rowOf = n;
    return q.row = groups;
  }

  /** Sets off on a straight piece, or on a few round those who wait in lines. Out of sight nobody bothers. */
  private go(p: Party, x: number, z: number, fromX: number, fromZ: number): void {
    p.via.length = 0; p.file = false;
    if (this.inSight(fromX, fromZ) || this.inSight(x, z)) {
      const c = W.round, rows: Row[] = [], reach = p.half + 2.5, a0 = Math.floor((Math.min(x, fromX) - reach) / c), a1 = Math.floor((Math.max(x, fromX) + reach) / c), b0 = Math.floor((Math.min(z, fromZ) - reach) / c), b1 = Math.floor((Math.max(z, fromZ) + reach) / c);
      let seen: Set<number> | null = null;
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const i of this.nearby!.get(a * 1000 + b) ?? []) {
        if (seen?.has(i)) continue;
        (seen ??= new Set()).add(i);
        const q = this.queues.get(i)!, row = q.folk > 1 ? this.rowAt(q) : null, h = q.place.at;
        // Too far off to matter: a line reaches no further from its head than it is long.
        if (row && Math.abs(h.x - (x + fromX) / 2) < Math.abs(x - fromX) / 2 + q.rowOf * 1.1 + reach && Math.abs(h.z - (z + fromZ) / 2) < Math.abs(z - fromZ) / 2 + q.rowOf * 1.1 + reach) rows.push(row);
      }
      if (rows.length) { const { ground } = this.walks; p.via = wayRound([fromX, fromZ], [x, z], rows, { half: p.half, long: (p.folk.length - 1) * W.behind }, (a, b) => ground.roomAlong(a, b) > 0.1); if (p.via.length > 1) { const first = p.via.shift()!; p.file = first.file; this.toward(p, first.at[0], first.at[1], fromX, fromZ); return; } p.via.length = 0; }
    }
    this.toward(p, x, z, fromX, fromZ);
  }

  /** A spot beside the head of a line, on the side of somebody who comes from there or on the other if that is not free. */
  private besideHead(place: Place, from: Point): Slot {
    const h = place.at, c = Math.cos(h.turn), s = Math.sin(h.turn), side = (from[0] - h.x) * c - (from[1] - h.z) * s >= 0 ? 1 : -1;
    for (const k of [side, -side]) { const x = h.x + c * k * W.beside, z = h.z - s * k * W.beside; if (this.walks.ground.roomAt(x, z) > 0.3) return { x, z, turn: h.turn }; }
    return h;
  }

  private toward(p: Party, x: number, z: number, fromX: number, fromZ: number): void {
    const long = Math.hypot(x - fromX, z - fromZ);
    p.x0 = fromX; p.z0 = fromZ; p.x1 = x; p.z1 = z; p.t0 = Math.max(p.t1 < this.now - 5 ? this.now : p.t1, this.now - 5);
    if (p.t0 > this.now) p.t0 = this.now;
    p.t1 = p.t0 + Math.max(0.05, long / p.pace);
    if (long > 0.2) p.turn = Math.atan2(x - fromX, z - fromZ);
  }

  /** Goes on to whatever comes after what a party has just finished. */
  private on(p: Party): void {
    if (p.doing === 'inside') { this.leave(p); return; }
    if (p.doing === 'stay') { if (this.rise(p)) return; this.finish(p); return; }
    if (p.doing === 'line') { p.t1 = this.now + 1e6; return; }
    if (p.entering) { p.entering = false; if (p.leaving) { this.gone(p, 'inside'); return; } this.setDoing(p, 'inside'); this.hold(p, between((STAY as Record<string, number[]>)[p.place!.kind]!, this.next()) * (p.through ? 0.04 : p.zone > 3 ? 1.3 : 1)); return; }
    if (p.via.length) { const { at: [x, z], file } = p.via.shift()!; p.file = file; this.toward(p, x, z, p.x1, p.z1); return; }
    p.file = false;
    if (p.coming) { p.coming = false; this.leg(p); return; }
    p.knot = p.next < 0 ? p.knot : p.next;
    const at = this.walks.knots[p.knot]!;
    if (at.zone !== p.zone) this.setZone(p, at.zone);
    if (p.bound >= 0 && p.zone === p.bound) this.setBound(p, -1);
    if (p.knot === p.goal) { this.reach(p); return; }
    if (!this.skip(p)) this.leg(p);
  }

  /** Between zones, and on the way in and out, nobody out of sight wastes time on the road: they are put where they would come into view, or where they are going. True when that was done and the party has been seen to. */
  private skip(p: Party): boolean {
    const at = this.walks.knots[p.knot]!;
    if ((p.bound < 0 && !p.leaving) || this.inSight(at.x, at.z)) return false;
    if (p.through && p.bound >= 0) { const to = p.bound; p.through = false; this.setBound(p, -1); this.moveTo(p, to); return true; }
    const from = this.beforeSight(p.knot, p.goal), end = this.walks.knots[p.goal]!;
    if (from < 0 && p.leaving) { this.gone(p, 'unseen'); return true; }
    const to = from >= 0 ? from : this.inSight(end.x, end.z) ? p.knot : this.unseenIn(p.bound, p.goal);
    if (to === p.knot) return false;
    this.tell(p, 'unseen'); this.put(p, to); this.watch?.(p.x0, p.z0, 'unseen', true);
    if (p.bound >= 0 && p.zone === p.bound) this.setBound(p, -1);
    if (p.knot === p.goal) this.reach(p); else this.leg(p);
    return true;
  }

  /** A knot in a zone that nobody can see, to go on from, or the goal itself. */
  private unseenIn(zone: number, goal: number): number {
    const list = this.knotsIn[zone];
    if (list) for (let t = 0; t < 5; t++) { const k = list[Math.floor(this.next() * list.length)]!, at = this.walks.knots[k]!; if (!this.inSight(at.x, at.z) && this.walks.farTo(goal)[k]! < 120) return k; }
    return goal;
  }

  /** Has come to where it was going. */
  private reach(p: Party): void {
    const { place } = p;
    if (p.leaving && !place) { this.gone(p, 'gate'); return; }
    if (!place) { this.talk(p); return; }
    const i = this.indexOf.get(place)!;
    if (!this.open(place) && !p.leaving && !this.showEnd(i)) { this.finish(p); return; }
    const q = this.queues.get(i);
    const gate = place.kind === 'exit' || place.kind === 'entry' || place.kind === 'ticket';
    if (q && !gate && !p.leaving && q.line.reduce((n, o) => n + o.folk.length, p.folk.length) > place.slots.length) { this.finish(p); return; }
    if (q && (gate || !p.leaving)) { this.setDoing(p, 'line'); if (p.due) { p.due = false; q.due -= p.folk.length; } q.line.push(p); for (const f of p.folk) this.lined[f] = 1; this.hold(p, 1e6); this.closeUp(q); if (q.line.length === 1) q.next = this.now + this.served(q, p); return; }
    if (place.inside) { this.goIn(p); return; }
    this.setDoing(p, 'stay'); p.busy = BUSY[place.kind] ?? 'talk';
    // A party goes in round one end of a row, all together.
    const way = p.spots.reduce((n, s) => n + (place.slots[s]!.ways ? lengthOf(place.slots[s]!.ways![0]) - lengthOf(place.slots[s]!.ways![1]) : 0), 0) > 0 ? 1 : 0;
    let far = 0;
    p.folk.forEach((f, n) => { const s = place.slots[p.spots[n] ?? 0]!; this.stand(f, s); if (s.ways) { this.route[f] = s.ways[way]!; this.turnAt[f] = 0; far = Math.max(far, lengthOf(s.ways[way]!) + Math.hypot(s.ways[way]![0]![0] - p.x1, s.ways[way]![0]![1] - p.z1)); } });
    // Whoever has a seat before an act stays to its end, and gets up some time after.
    const end = this.showEnd(i);
    if (end) { this.hold(p, Math.max(far / p.pace + 12, end) + between(STAY.after, this.next())); return; }
    this.hold(p, far / p.pace + between((STAY as Record<string, number[]>)[place.kind === 'look' && place.zone === 4 ? 'yard' : place.kind]!, this.next()));
  }

  /** Gets up from between the benches and goes out round the end of the row. False when there is nothing to go round, or nobody to see it. */
  private rise(p: Party): boolean {
    const { place } = p, ways = place && p.spots.length ? place.slots[p.spots[0]!]!.ways : undefined;
    if (p.rising) {
      // From the end of the row it goes back to the way it came by, and on from there.
      p.rising = false;
      const [x, z] = this.route[p.folk[0]!]?.at(-1) ?? [p.x1, p.z1], back = place!;
      this.letGo(p); this.setDoing(p, 'walk'); p.knot = p.next = p.goal = back.knot;
      this.toward(p, this.walks.knots[back.knot]!.x, this.walks.knots[back.knot]!.z, x, z);
      return true;
    }
    if (!ways || this.hidden(p)) return false;
    let far = 0;
    const way = p.spots.reduce((n, s) => n + lengthOf(place!.slots[s]!.ways![0]) - lengthOf(place!.slots[s]!.ways![1]), 0) > 0 ? 1 : 0;
    p.folk.forEach((f, n) => { const out = [...place!.slots[p.spots[n] ?? 0]!.ways![way]!].reverse(), [x, z] = out.at(-1)!; this.route[f] = out; this.turnAt[f] = 0; this.stand(f, { x, z, turn: this.th[f]! }); far = Math.max(far, lengthOf(out)); });
    p.rising = true; p.busy = 'pause';
    this.hold(p, far / p.pace + 0.8);
    return true;
  }

  /** Walks in through a door, and is out of sight once it is through. */
  private goIn(p: Party): void {
    const s = p.place!.at, [x, z] = this.spotOf(p);
    p.t1 = this.now;
    for (const f of p.folk) this.own[f] = 0;
    this.setDoing(p, 'walk'); p.via.length = 0; p.file = false;
    this.toward(p, s.x + Math.sin(s.turn) * 2.6, s.z + Math.cos(s.turn) * 2.6, x, z);
    p.entering = true;
  }

  /** Comes out through the door of the place a party is in. */
  private comeOut(p: Party): void {
    const place = p.place!.inside ? p.place! : this.places[this.nearest(p.knot)]!, s = place.at;
    p.knot = place.knot; p.next = place.knot;
    p.x0 = p.x1 = s.x + Math.sin(s.turn) * 2.6; p.z0 = p.z1 = s.z + Math.cos(s.turn) * 2.6; p.t0 = p.t1 = this.now;
    this.toward(p, s.x, s.z, p.x0, p.z0);
    p.coming = true; p.entering = false;
  }

  private nearest(knot: number): number { return this.places.findIndex((p) => p.inside && p.knot === knot); }

  /** Has been indoors long enough. */
  private leave(p: Party): void {
    if (this.wanted.zones[p.zone]!.every((n) => n < 0.5) && this.lacking(p.kind) < 0) { this.gone(p, 'inside'); return; }
    this.finish(p);
  }

  /** Stands about for a while: a rest at the side of the way, or a chat, everybody turned to each other. */
  private talk(p: Party): void {
    this.setDoing(p, 'stay'); p.busy = 'talk';
    const at = this.walks.knots[p.knot]!, room = Math.max(0, Math.min(1.1, this.walks.links[p.knot]!.reduce((n, l) => Math.max(n, l.room), 0))) * 0.6, side = this.next() * TAU;
    this.ring(p, at.x + Math.sin(side) * room, at.z + Math.cos(side) * room);
    this.hold(p, between(STAY.talk, this.next()));
  }

  /** A long way to another zone in plain sight goes through a building: in at a door near by, and out again near where the party is wanted. True when it set off for one. */
  private byDoor(p: Party, to: number): boolean {
    const [x, z] = this.spotOf(p);
    if (to === p.zone || !this.inSight(x, z)) return false;
    const far = this.farFrom(p.knot, to), near = far > W.far ? this.nearDoor(p.knot, far * 0.6) : -1;
    if (near < 0) return false;
    this.head(p, near);
    p.through = true;
    return true;
  }

  /** About how far it is from a knot to a zone. */
  private farFrom(knot: number, zone: number): number { const list = this.goalsIn[zone]!; return list.length ? this.walks.farTo(list[Math.floor(this.next() * list.length)]!)[knot]! : Infinity; }

  /** Stays where it is for some seconds. */
  private hold(p: Party, seconds: number): void { p.x0 = p.x1; p.z0 = p.z1; p.t0 = this.now; p.t1 = this.now + seconds; }

  private stand(f: number, s: Slot): void { this.own[f] = 1; this.lined[f] = 0; this.tx[f] = s.x; this.tz[f] = s.z; this.th[f] = s.turn; this.ty[f] = s.seat ?? 0; }

  /** Has finished here. Goes on in this zone, or to one that has more need of it. */
  private finish(p: Party): void {
    const k = p.kind, extra = this.have[p.zone]![k]! - this.wanted.zones[p.zone]![k]!, closed = this.hour!.closed[p.zone];
    let to = p.bound >= 0 ? p.bound : p.zone;
    if (p.bound < 0 && (closed || (extra > 1 && this.next() < Math.min(1, (3 * extra) / this.have[p.zone]![k]!)))) { const z = this.lacking(k, p.zone); if (z >= 0) to = z; else if (closed) { this.goHome(p); return; } }
    if (to !== p.zone && p.bound < 0) this.setBound(p, to);
    p.t1 = Math.min(p.t1, this.now);
    // A long way in plain sight goes through a building: in at a door near by, and out again near where it is wanted.
    if (p.doing !== 'inside' && this.byDoor(p, to)) return;
    // Indoors, and still far from there: it comes out of another door.
    if (to !== p.zone && p.doing === 'inside' && this.farFrom(p.knot, to) > W.far * 0.6) { this.setBound(p, -1); this.moveTo(p, to); return; }
    this.choose(p, to);
  }

  // ---- Lines ----

  /** How long the line at each place should be, from the simulation's waits. */
  private setLines(): void {
    const { waits } = this.hour!, per = L.perMinute as Record<string, number>, usual = L.usual as Record<string, number>;
    this.gaps.forEach((g) => { g.stand = g.ride = g.lift = g.restroom = g.service = 0; });
    for (const q of this.queues.values()) { const { kind, sort, zone } = q.place, minutes = q.minutes = kind === 'stand' ? waits.food[0]![sort]! : kind === 'ride' ? waits.rides[sort]! : kind === 'lift' ? waits.lift : kind === 'restroom' ? waits.restrooms[zone]! : 0; q.most = Math.min(q.place.slots.length, usual[kind]! * (kind === 'stand' ? Math.min(2.4, Math.max(0.7, this.hour!.appetite[sort]!)) : 1) + minutes * (per[kind] ?? 0)); if (minutes > 4 && this.open(q.place)) this.gaps[zone]![kind as keyof Gaps] += Math.max(0, q.most * L.ahead - q.coming); }
  }

  /** How long the head of a line takes, so that somebody who joins its end waits as long as the simulation says. */
  private served(q: Queue, p: Party): number { if (q.place.kind === 'entry' || q.place.kind === 'exit' || q.place.kind === 'ticket') return p.folk.length * (q.place.kind === 'ticket' ? L.gate.ticket : L.gate.pass) * (0.9 + 0.2 * this.next()); return p.folk.length * (q.minutes > 4 ? (q.minutes * L.minute) / Math.max(5, q.line.reduce((n, o) => n + o.folk.length, 0)) : L.slow) * (0.7 + 0.6 * this.next()); }

  /** A spot along a line, counted in places from its head. Beyond the end it goes on straight. */
  private placeIn(slots: readonly Slot[], at: number): Slot {
    const i = Math.min(slots.length - 1, Math.max(0, Math.floor(at))), a = slots[i]!, t = at - i;
    if (t < 1e-6) return a;
    const b = slots[i + 1], c = slots[Math.max(0, i - 1)]!, dx = b ? b.x - a.x : a.x - c.x, dz = b ? b.z - a.z : a.z - c.z;
    return { x: a.x + dx * t, z: a.z + dz * t, turn: b ? b.turn : a.turn };
  }

  /** How far it is from the place in a line that somebody comes to next to the one they leave. Over a gap it is further. */
  private apartAt(slots: readonly Slot[], at: number): number { const i = Math.min(slots.length - 1, Math.max(1, Math.ceil(at - 1e-6))), a = slots[i], b = slots[i - 1]; return a && b && at <= slots.length - 1 ? Math.max(GAP * 0.5, Math.hypot(a.x - b.x, a.z - b.z)) : GAP; }

  /** Everybody in a line moves up, one after another: each sets off a little after whoever is ahead. */
  private closeUp(q: Queue): void {
    const { wait } = this.stepOf(q.place), folk = q.line.reduce((n, p) => n + p.folk.length, 0);
    // Until the last of them has moved up, the line is as long as it was.
    if (folk < q.folk) { q.was = Math.max(folk + 1, Math.min(q.folk, this.now < q.until ? q.was : q.folk)); q.until = this.now + folk * wait[1]! + 3; }
    q.folk = folk;
    let n = 0, last = -1, wake = this.now;
    for (const p of q.line) for (const f of p.row) {
      this.ahead[f] = last; last = f;
      const goes = Math.min(n++, q.place.slots.length - 1), s = q.place.slots[goes]!, moved = this.own[f] === 1 && this.lined[f] === 2 && goes < this.goes[f]!, stands = this.spot[f]! <= this.goes[f]! + 1e-4;
      if (moved) { wake += between(wait, this.next()); if (stands) this.wake[f] = wake; }
      const lined = this.lined[f]!;
      this.stand(f, s); this.lined[f] = lined; this.goes[f] = goes;
    }
  }

  /** How people step up in a line at a kind of place. */
  private stepOf(place: Place): { pace: number; wait: number[] } { return place.kind === 'entry' || place.kind === 'exit' ? L.gate : L.step; }

  /** Lets the heads of the lines go: onto the ride, in through the door, or away with their food. */
  private serve(): void {
    for (const q of this.queues.values()) {
      const p = q.line[0];
      if (!p || (q.next > this.now && this.open(q.place))) continue;
      const { place } = q;
      q.line.shift(); q.coming -= p.folk.length; p.queued = false;
      this.closeUp(q);
      if (q.line[0]) q.next = this.now + this.served(q, q.line[0]);
      p.t0 = p.t1 = this.now;
      for (const f of p.folk) this.lined[f] = 0;
      if (!this.open(place)) { p.place = null; for (const f of p.folk) this.own[f] = 0; this.finish(p); continue; }
      if (place.kind === 'entry' || place.kind === 'exit' || place.kind === 'ticket') { this.passGate(p, place); continue; }
      if (place.inside) { this.goIn(p); continue; }
      p.place = null; this.setDoing(p, 'stay'); p.busy = BUSY[place.kind] ?? 'talk';
      const s = place.slots[0]!, at = this.walks.knots[place.knot]!;
      const over = (this.next() - 0.5) * 7;
      if (place.kind === 'ride' || place.kind === 'lift') p.folk.forEach((f, i) => {
        // Riders wait on the ride's own ground, a party together.
        const side = over + i * 0.7, deep = 0.9 + this.next() * 0.7;
        this.stand(f, { x: s.x + Math.sin(s.turn) * deep + Math.cos(s.turn) * side, z: s.z + Math.cos(s.turn) * deep - Math.sin(s.turn) * side, turn: s.turn + (this.next() - 0.5) });
      }); else this.aside(p, s);
      // From where they stand now, and not from the head of the line, they go on.
      const by = place.kind === 'ride' || place.kind === 'lift' ? this.besideHead(place, [s.x + Math.cos(s.turn) * over, s.z - Math.sin(s.turn) * over]) : p.folk.length ? { x: p.folk.reduce((n, f) => n + this.tx[f]!, 0) / p.folk.length, z: p.folk.reduce((n, f) => n + this.tz[f]!, 0) / p.folk.length } : at;
      p.x1 = by.x; p.z1 = by.z;
      this.hold(p, between((STAY as Record<string, number[]>)[place.kind]!, this.next()));
    }
  }

  /** Goes on from the head of a line at the main gate: from the ticket window to the line of the opening beside it, and from there through the gate. */
  private passGate(p: Party, place: Place): void {
    const at = this.walks.knots[place.knot]!, i = this.indexOf.get(place)!, to = p.bound >= 0 ? p.bound : 0;
    for (const f of p.folk) this.own[f] = 0;
    this.setDoing(p, 'walk'); p.place = null;
    p.knot = place.knot; p.next = -1; p.x0 = p.x1 = at.x; p.z0 = p.z1 = at.z; p.t0 = p.t1 = this.now;
    if (place.kind === 'ticket') { this.join(p, this.walks.doors.find((d) => d.file?.ticket === i)!.file!.entry); return; }
    if (place.kind === 'exit') { p.goal = p.door!.knots[0]!; this.leg(p); return; }
    this.choose(p, to);
  }

  /** Steps aside with what was bought, to a clear spot near by, and stands there in a ring. */
  private aside(p: Party, s: Slot): void {
    let x = s.x, z = s.z;
    for (let t = 0; t < 8; t++) { const side = (this.next() < 0.5 ? -1 : 1) * between(W.aside, this.next()), back = between(W.aside, this.next()) * 0.9, a = s.x + Math.cos(s.turn) * side - Math.sin(s.turn) * back, b = s.z - Math.sin(s.turn) * side - Math.cos(s.turn) * back; if (this.walks.ground.roomAt(a, b) > 0.9 && !this.inLine(p, a, b, s)) { x = a; z = b; break; } }
    this.ring(p, x, z);
  }

  /** True when a party cannot step aside to a spot because people wait there in a line, or on the way to it. */
  private inLine(p: Party, x: number, z: number, from: Slot): boolean {
    const near = this.nearby!.get(Math.floor(x / W.round) * 1000 + Math.floor(z / W.round)) ?? [], room = 0.7 + p.folk.length * 0.05;
    return near.some((i) => { const q = this.queues.get(i)!; return q.folk > 1 && Math.abs(q.place.at.x - x) + Math.abs(q.place.at.z - z) < 30 && runsInto([from.x + Math.sin(from.turn) * 0.1, from.z + Math.cos(from.turn) * 0.1], [x, z], this.rowAt(q), 0) || q.folk > 1 && runsInto([x, z], [x, z], this.rowAt(q), room) || q.folk > 1 && this.rowAt(q).some((g) => g.some((o) => Math.hypot(o[0] - x, o[1] - z) < room)); });
  }

  /** Everybody in a ring round a spot, turned to each other. */
  private ring(p: Party, x: number, z: number): void {
    const n = p.folk.length, side = this.next() * TAU, r = n > 1 ? 0.42 + n * 0.05 : 0;
    p.folk.forEach((f, i) => { const a = side + (i / n) * TAU; this.stand(f, { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, turn: n > 1 ? a + Math.PI : side }); });
  }

  // ---- What is drawn ----

  /** Works out where every figure in the picture is, and writes it down for whoever draws them. `near` is false from far off, where nobody can see people step round each other. */
  show(seen: Seen, still = false): Figures {
    const { figures: out, now } = this, dt = Math.min(1.5, Math.max(0, now - this.drawnAt)), near = seen.height < W.avoid && !still, { pose, move } = out, first = this.drawnAt === 0;
    this.drawnAt = now;
    let n = 0;
    for (const p of this.parties) {
      if (p.doing === 'inside') continue;
      const [cx, cz] = this.spotOf(p);
      const apart = p.doing !== 'walk';
      if (!inView(seen, { x: cx, z: cz }, apart ? W.edge + 22 : W.edge)) { for (const f of p.folk) this.shown[f] = 0; continue; }
      const walking = p.doing === 'walk', s = Math.sin(p.turn), c = Math.cos(p.turn), room = walking && p.half > 0.3 && p.next >= 0 && p.knot !== p.next ? Math.min(1, (this.walks.roomOf(p.knot, p.next) + 0.45) / p.half) : 1, line = p.doing === 'line' && p.place ? this.stepOf(p.place) : null, slots = line ? p.place!.slots : null, bowl = p.doing === 'stay' && p.place?.deck && p.place.slots[0]!.ways ? p.place.deck : null;
      // Where the way is too tight to walk side by side they go one behind another.
      const file = room < W.abreast || p.file, tight = file ? 0 : room, act = p.doing === 'line' ? LINE : p.doing === 'stay' ? ACTS.indexOf(p.busy === 'stage' && !this.playing(this.indexOf.get(p.place!) ?? -1) ? 'interval' : p.busy) : PAUSE;
      for (let m = 0; m < p.folk.length; m++) {
        const f = p.folk[m]!, who = p.people[m]!, own = this.own[f] === 1;
        const back = file ? -m * W.behind : who.ahead, way = own ? this.route[f]! : null;
        let gx = own ? this.tx[f]! : cx - c * who.right * tight + s * back, gz = own ? this.tz[f]! : cz + s * who.right * tight + c * back;
        if (apart && !inView(seen, { x: gx, z: gz }, W.edge)) { this.shown[f] = 0; continue; }
        let x = this.x[f]!, z = this.z[f]!, h = this.h[f]!, y = this.y[f]!, speed = 0;
        const fresh = !this.shown[f] || first || still;
        let lined = 0, turnTo = this.th[f]!;
        if (line && slots && this.lined[f]) {
          // In a line everybody keeps behind whoever is ahead, and goes no further than their own place.
          const a = this.ahead[f]!, goes = a < 0 ? this.goes[f]! : Math.max(this.goes[f]!, (this.shown[a] && this.lined[a] && !fresh ? this.spot[a]! : this.goes[a]!) + 1);
          // Whoever still walks up takes the place in mind that will be theirs, for those behind.
          if (this.lined[f] === 1) this.spot[f] = goes;
          if (fresh) { this.spot[f] = goes; this.lined[f] = 2; this.wake[f] = 0; } else if (this.lined[f] === 2 && this.spot[f]! > goes && now >= this.wake[f]!) this.spot[f] = Math.max(goes, this.spot[f]! - (Math.min(line.pace, p.pace) * dt) / this.apartAt(slots, this.spot[f]!));
          const at = this.placeIn(slots, this.lined[f] === 2 ? this.spot[f]! : goes);
          gx = at.x; gz = at.z; turnTo = at.turn; lined = this.lined[f]!;
          if (lined === 1 && dt > 0 && Math.hypot(gx - x, gz - z) < 0.04) { this.lined[f] = 2; this.spot[f] = goes; }
        } else if (way && !fresh) { while (this.turnAt[f]! < way.length && Math.hypot(way[this.turnAt[f]!]![0] - x, way[this.turnAt[f]!]![1] - z) < W.turnAt) this.turnAt[f]!++; const next = way[this.turnAt[f]!]; if (next) { gx = next[0]; gz = next[1]; } }
        this.old[n * 2] = fresh ? NaN : x; this.old[n * 2 + 1] = z;
        if (fresh) {
          // Just come into view: it is where it should be, in the middle of whatever it does.
          x = gx; z = gz; h = own ? turnTo : p.turn; if (way) this.turnAt[f] = way.length; y = own ? this.ty[f]! : 0; this.shown[f] = 1; this.settled[f] = own ? 0.98 : 0;
          speed = walking && !own ? p.pace : 0;
          this.swing[f] = speed > 0 ? strideOf(speed, who) : 0;
        } else if (dt > 0) {
          const dx = gx - x, dz = gz - z, d = Math.hypot(dx, dz), step = d < 1e-4 ? 0 : lined === 2 ? d : Math.min(d, p.pace * (lined || way ? 1 : W.catch) * dt);
          if (d > 1e-4) { x += (dx / d) * step; z += (dz / d) * step; }
          speed = step / dt;
          if (speed < 0.06) speed = 0;
          let turn = (speed > 0 && d > (lined === 2 ? 1e9 : 0.02) ? Math.atan2(dx, dz) : own ? turnTo : p.turn) - h;
          turn -= TAU * Math.round(turn / TAU);
          h += turn * Math.min(1, W.ease * dt);
          // Nobody sits down before they are at the seat.
          y += ((own && d < 0.1 && !(way && this.turnAt[f]! < way.length) && !p.rising ? this.ty[f]! : 0) - y) * Math.min(1, W.sit * dt);
          if (y < 0.01) y = 0;
        }
        this.y[f] = y; out.seat[n] = y; out.floor[n] = bowl ? floorAt((x - bowl.x) * Math.cos(bowl.turn) - (z - bowl.z) * Math.sin(bowl.turn), (x - bowl.x) * Math.sin(bowl.turn) + (z - bowl.z) * Math.cos(bowl.turn)) : 0; out.pace[n] = lined === 2 ? Math.min(line!.pace, p.pace) : p.pace; out.many[n] = p.folk.length; if (dt > 0 || fresh) this.going[f] = speed;
        out.act[n] = this.going[f]! > 0 ? WALKS : act;
        this.x[f] = x; this.z[f] = z; this.h[f] = h; this.party[f] = p.id;
        const k = n * 4;
        pose[k] = x; pose[k + 1] = z; pose[k + 2] = h; pose[k + 3] = f; move[k] = speed; move[k + 3] = f;
        n++;
      }
    }
    if (near && n > 1) this.stepRound(n, dt);
    // How fast each really went, with every step aside.
    if (dt > 0 || still) for (let i = 0; i < n; i++) { const f = pose[i * 4 + 3]!, x = this.old[i * 2]!; if (!Number.isNaN(x)) this.went[f] = Math.hypot(this.x[f]! - x, this.z[f]! - this.old[i * 2 + 1]!) / dt; else this.went[f] = move[i * 4]!; }
    for (let i = 0; i < n; i++) out.speed[i] = this.going[pose[i * 4 + 3]!]! > 0 ? this.went[pose[i * 4 + 3]!]! : 0;
    this.stride(n, dt, still);
    out.count = n;
    return out;
  }

  /** People who come too close make room for each other. Whoever stands is left alone, and those who walk go round, to the right. */
  private stepRound(n: number, dt: number): void {
    const { heads, after, x, z, h } = this, { pose, move } = this.figures, size = 1.1, bin = (a: number, b: number): number => ((Math.imul(a, 73) ^ Math.imul(b, 151)) & 4095);
    heads.fill(-1);
    for (let i = 0; i < n; i++) { const f = pose[i * 4 + 3]!, k = bin(Math.floor(x[f]! / size), Math.floor(z[f]! / size)); after[i] = heads[k]!; heads[k] = i; }
    const most = W.push * dt;
    for (let i = 0; i < n; i++) {
      if (move[i * 4]! <= 0) continue;
      const f = pose[i * 4 + 3]!;
      // Those in a line and those between benches keep to their way.
      if (this.lined[f] === 2 || (this.own[f] && this.route[f])) continue;
      const px = x[f]!, pz = z[f]!, s = Math.sin(h[f]!), c = Math.cos(h[f]!);
      let ax = 0, az = 0;
      const a = Math.floor(px / size), b = Math.floor(pz / size);
      for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) for (let j = heads[bin(u, v)]!; j >= 0; j = after[j]!) {
        if (j === i) continue;
        const g = pose[j * 4 + 3]!, dx = px - x[g]!, dz = pz - z[g]!, d = Math.hypot(dx, dz);
        if (d < W.near && d > 1e-4 && this.party[g] !== this.party[f]) { const w = (W.near - d) / W.near / d; ax += dx * w; az += dz * w; }
        // Somebody straight ahead: a step to the right in good time.
        if (d < W.near + W.ahead && this.party[g] !== this.party[f]) { const on = -(dx * s + dz * c), off = -(dx * -c + dz * s); if (on > 0.1 && Math.abs(off) < 0.42) { const w = (0.8 * (1 - on / (W.near + W.ahead))) * (off > 0.12 ? -1 : 1); ax += -c * w; az += s * w; } }
      }
      const d = Math.hypot(ax, az);
      if (d > 0) { const k = Math.min(1, d) * most / d; x[f] = px + ax * k; z[f] = pz + az * k; }
    }
  }

  /** Works out everybody's step from how fast they go, so that feet do not slide, and lets whoever stops settle. */
  private stride(n: number, dt: number, still: boolean): void {
    const { pose, move } = this.figures;
    for (let i = 0; i < n; i++) {
      const k = i * 4, f = pose[k + 3]!, who = this.who[f]!, v = move[k]!;
      let swing = this.swing[f]!, settled = this.settled[f]!;
      if (v > 0) {
        const stride = strideOf(v, who);
        settled = settled > 0 && !still ? Math.max(0, settled - dt * 8) : 0;
        swing += (stride - swing) * Math.min(1, still ? 1 : dt * 10);
        this.step[f] = (this.step[f]! + (still ? 0 : (v * dt * 0.3 * TAU) / (stride * who.tall))) % TAU;
      } else { swing *= Math.max(0, 1 - dt * 10); if (swing < 0.02) { swing = 0; settled = still ? 0.98 : Math.min(0.98, settled + dt * 1.4); } }
      this.swing[f] = swing; this.settled[f] = settled;
      pose[k] = this.x[f]!; pose[k + 1] = this.z[f]!; pose[k + 2] = this.h[f]!; pose[k + 3] = settled > 0 ? -(1 + ((f * 7919) % 997) + settled) : this.step[f]!;
      move[k] = swing; move[k + 1] = 0; move[k + 2] = who.arms * 4096 + (this.own[f] ? 0 : who.hand > 0 ? 15 : who.hand < 0 ? 240 : 0);
    }
  }
}

/** The order of a party in a line. */
function rowOf(folk: readonly number[], people: readonly Person[]): number[] {
  const row = [...folk], adult = people.findIndex((p) => p.age > 0);
  if (row.length > 4 && adult >= 0) row.splice(Math.floor((row.length - 1) / 2), 0, ...row.splice(adult, 1));
  return row;
}

/** How far the feet of somebody swing at a speed. Small children and older people take shorter steps. */
function strideOf(v: number, who: Person): number { return 1.285 * 0.3 * (who.age === 3 ? 0.86 : who.age === 0 ? 0.92 : 1) * Math.sqrt(v * 0.87); }
