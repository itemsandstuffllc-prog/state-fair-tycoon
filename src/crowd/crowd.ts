import { TUNABLES } from '@sim/tunables.ts';
import { inHour } from '../day/clock.ts';
import { DAY } from '../day/settings.ts';
import { CROWD as SET } from '../people/settings.ts';
import { inView } from '../grounds/camera.ts';
import type { Seen } from '../grounds/camera.ts';
import { boarding, leaving, middleOf, railsOf } from '../grounds/midway.ts';
import type { Rail } from '../grounds/midway.ts';
import { lengthOf, nearestOn, random } from '../grounds/shapes.ts';
import { STYLE } from '../grounds/style.ts';
import { ACTS } from './acts.ts';
import type { Act } from './acts.ts';
import { brollyFor } from './brolly.ts';
import type { Maker } from './folk.ts';
import { childShare } from './kids.ts';
import { makeParty } from './looks.ts';
import type { Person } from './looks.ts';
import { PARADE, kerbsBy, onStreet } from './parade.ts';
import type { Passing } from './parade.ts';
import { actAt, actOn, endOf, nextAct, untilEnd } from './performers.ts';
import { KINDS, ZONES } from './numbers.ts';
import type { HourCrowd } from './numbers.ts';
import { keepOut, runsInto, wayRound } from './round.ts';
import type { Row, Turn } from './round.ts';
import { CROWD } from './settings.ts';
import { arrivalShares, comingIn, wantedAt } from './share.ts';
import type { Wanted } from './share.ts';
import { LOOK, easeFor } from './spacing.ts';
import type { Ease, Mover } from './spacing.ts';
import type { Point } from '../grounds/map.ts';
import { floorAt } from './theater.ts';
import type { Deck, Door, Place, PlaceKind, Slot, Walks } from './walk.ts';

// What the people on the grounds do. It is a picture of the simulation's numbers and never feeds back into them.
//
// People come in parties, and a party always has one thing it is doing until a second of the fair's clock: walking a straight piece of its way,
// standing in a line, staying somewhere, or being indoors. Where it is in between is worked out from the clock, so whoever is out of sight costs next to nothing.
// How many belong in each zone comes from the simulation. A party that is one too many where it is goes to a zone that has too few. It walks there if anybody
// can see it. Out of sight, or indoors, it takes the short way: it is put where it was going. That is the only way anybody is moved, added or taken away.

const { walk: W, stay: STAY, cover: COVER, line: L, want: WANT, time: T } = CROWD, TAU = 2 * Math.PI;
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
  /** Whether this piece of its way goes by the fence of a ride or by scenery. */
  fenced: boolean;
  /** How far it has stepped to the right of its straight piece to keep clear of others, in metres. For how long it has been held up by them, or has waited for its own. */
  side: number; held: number; stayed: number;
  /** How fast it steps to the right now, in metres a second, and the part of its pace that others leave it. */
  drift: number; keep: number;
  /** Its place at the end of a line is kept while it walks the last steps. */
  due: boolean;
  /** On its way out of a row of benches, or off a ride. */
  rising: boolean;
  /** The fence of the ride that it is on, for as long as it is inside. */
  rail: Rail | null;
  /** It has come for the places made for children. That is drawn before anybody in it is, and never asks who they are. */
  young: boolean; children: number;
  /** On its way out after an act, so that it goes on without a chat where everybody comes out. */
  done: boolean;
  /** The number of the act that it goes to a stage for, and how many it has seen from the same seats before that. */
  show: number; seen: number;
  /** It keeps its seats through the break and sees the next act too. */
  again: boolean;
  /** Still outside the gates. */
  out: boolean;
  /** On its way under cover with what it bought in its hands. */
  fed: boolean;
  /** Whether it makes way for the parade: 0 for no, 1 on its way to the edge of the brick, 2 while it stands there and watches, and which way it looks from there. */
  aside: number; view: number;
  /** Its place in its list, so that it can leave it at once. */
  at: number; cell: number;
}

/** A building whose roof is off: whether a place is a door of it, and where a party that is in it is now. */
export interface Within { has(door: Place): boolean; at(p: Party, now: number): { x: number; z: number; turn: number; walks: boolean } }

/** A line at one place. */
interface Queue { place: Place; /** At a ride where people gather: it is loaded a few at a time, so that its usual line really stands there. */ lively: boolean; line: Party[]; coming: number; next: number; most: number; minutes: number; /** How many places are taken, how many were before the last step up and until when they may still be, and the people as a row for that many. */ folk: number; /** How many have their place at the end kept and are a few steps away. */ due: number; was: number; until: number; row: Row; rowOf: number }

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
  /** For each figure: the umbrella it holds up now, 0 for none, or the place of its colour in the list, from 1. */
  brolly: Uint8Array;
  /** How many are in the picture now. */
  count: number;
}

/** What a party does where it stays, by the kind of place. At a stand or a ride this is after the line. */
const BUSY: Partial<Record<PlaceKind, Act>> = { stand: 'eat', ride: 'board', lift: 'board', game: 'play', stage: 'stage', shade: 'rest', look: 'look', cover: 'rest' };
const WALKS = ACTS.indexOf('walk'), LINE = ACTS.indexOf('line'), PAUSE = ACTS.indexOf('pause'), WATCH = ACTS.indexOf('parade'), LOOKS = ACTS.indexOf('look'), COME = DAY.zones.map((id) => (WANT.lively.come as Record<string, number>)[id] ?? 0), RIDES = DAY.zones.map((id) => WANT.lively.zones.includes(id)), GAP = CROWD.places.gap, INSIDE = CROWD.places.inside, G_ROOM = CROWD.ground.most;
/** The size of a square patch of ground that the covers are listed by, in metres. */
const PATCH = 30, patchOf = (x: number, z: number): number => Math.floor(x / PATCH) * 1000 + Math.floor(z / PATCH);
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
  /** People sent to each line to come in by at the main gate so far, by its place. */
  private readonly sent = new Map<number, number>();
  /** What the simulation asks for now. */
  wanted: Wanted = wantedAt(undefined, undefined, 0, 1);
  /** How many people the lines of each zone are short of, by kind of place. */
  private readonly gaps: Gaps[] = Array.from({ length: ZONES }, () => ({ stand: 0, ride: 0, lift: 0, restroom: 0, service: 0, ticket: 0, entry: 0, exit: 0 }));
  /** Children and everybody, among those who came for other things and among those who came for the children's places, and how many of these are in each zone, with the children among them. */
  private readonly ages = [[0, 0], [0, 0]]; private readonly youngIn: number[] = Array<number>(ZONES).fill(0); private readonly kidsIn: number[] = Array<number>(ZONES).fill(0);
  /** Goes up whenever a figure's number changes hands. */
  looks = 0;
  /** Told whenever somebody is added, taken away or moved without walking. Only the tests listen. */
  watch: ((x: number, z: number, why: Reason, added: boolean) => void) | null = null;
  /** The parade on the food street now, or null. The page sets it before it lets the clock run on. Without one nobody does anything else than before. */
  parade: Passing | null = null;
  /** The building that can be seen into now, or null. Whoever is in it is drawn there, and is not taken away or sent elsewhere under the eyes of the player. Somebody put in there starts at its door. */
  within: Within | null = null;
  /** The stage of the concert hall and the number of tonight's act, while it is on and can be seen into, or null. */
  band: { deck: Deck; number: number } | null = null;
  readonly figures: Figures;
  private readonly start: () => Maker;
  private make: Maker;
  /** Parties of each kind that were made and found no room yet. They come first when there is some, so that nobody who was drawn is dropped. */
  private readonly waiting = new Map<number, { people: Person[]; young: boolean }>();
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
  /** The middles of the rides with a fence and of the scenery between them. */
  private readonly fences: readonly Point[];
  private readonly stages: number[];
  /** The places with seats that are not before a stage. */
  private readonly tables: number[];
  /** The seats between the rides. */
  private readonly seats: number[];
  /** About how far it is from where people come to a stage to their spot there, in metres, by its place. */
  private readonly toSeat: Map<number, number>;
  /** The fullest audience of the act that is on at each stage, set as it began. */
  private readonly full = new Map<number, { act: number; most: number }>();
  /** For each zone the places with an inside, nearest to the zone first. */
  private readonly doorsNear: number[][];
  /** In the rain, how many are on their way to each place with an inside. */
  private readonly toDoor = new Map<number, number>();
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
  /** The umbrella each figure has along, up or not. */
  private readonly brolly: Uint8Array;
  /** How many more people of each zone are to rest in the shade now, by the simulation's own share. */
  private readonly shadeRoom: number[] = Array<number>(ZONES).fill(0);
  /** For each place under a tree that has more than one, all the places under it. */
  private readonly shadeOf = new Map<number, number[]>();
  /** The places to wait out of the weather, by square patches of the ground. */
  private readonly covers = new Map<number, number[]>();
  private readonly heads = new Int32Array(4096); private readonly after: Int32Array; private readonly party: Int32Array;
  /** Where each figure of the picture was in the last one, how fast it means to go now, and how fast it went. */
  private readonly old: Float32Array; private readonly going: Float32Array; private readonly went: Float32Array;
  private drawnAt = 0;
  private looked = 0;
  /** Whether anybody makes way for a parade. */
  private watching = false;
  /** The party of each figure in the picture, and whether anybody stands in a line there. */
  private readonly partyOf: (Party | null)[]; private lining = false;
  /** The way round a line that a figure walks on its own, when one has come between it and its party, and until when it does not look for another. */
  private readonly round: (Turn[] | null)[]; private readonly tried: Float64Array;
  /** When the last party set off from each knot that people are put on out of sight. */
  private readonly offAt = new Map<number, number>();
  /** The parties that others keep clear of, and which come first in each square patch. */
  private readonly movers: (Mover & { party: Party })[] = []; private readonly patches = new Map<number, number[]>();
  /** The pairs of neighbours in lines near a figure. */
  private readonly pairs = new Float64Array(512); private readonly beside = new Int32Array(128);
  /** Seconds since the parties last looked at each other. */
  private spaced = 0;
  /** The lines that may reach into each square patch of the ground. */
  private nearby: Map<number, number[]> | null = null;

  /** Sets up the people of a network of ways. Maker says who comes, one party after another. Left out, it is the box figures. */
  constructor(walks: Walks, most: number, seed: number, maker: () => Maker = () => (serial, kind) => makeParty(seed, serial, kind)) {
    this.start = maker; this.make = maker();
    this.walks = walks; this.most = most; this.seed = seed; this.next = random(seed * 6151 + 17); this.places = walks.places; this.fences = [...railsOf(walks).map(middleOf), ...walks.stood]; this.stages = walks.places.flatMap((p, i) => (p.kind === 'stage' ? [i] : [])); this.tables = walks.places.flatMap((p, i) => (p.kind !== 'stage' && p.slots[0]?.ways && !p.late ? [i] : [])); this.seats = walks.places.flatMap((p, i) => (p.late ? [i] : []));
    this.toSeat = new Map(this.stages.map((i) => { const { slots, at } = this.places[i]!; return [i, slots.reduce((n, s) => n + (s.ways ? Math.min(...s.ways.map(lengthOf)) : Math.hypot(s.x - at.x, s.z - at.z)), 0) / slots.length]; }));
    this.who = Array<Person | null>(most).fill(null);
    this.came = walks.doors.map(() => 0);
    const f = (): Float32Array => new Float32Array(most);
    this.x = f(); this.z = f(); this.h = f(); this.step = f(); this.swing = f(); this.settled = f(); this.tx = f(); this.tz = f(); this.th = f(); this.ty = f(); this.y = f(); this.spot = f(); this.goes = f(); this.wake = new Float64Array(most); this.ahead = new Int32Array(most); this.lined = new Uint8Array(most); this.route = Array<readonly Point[] | null>(most).fill(null); this.turnAt = new Uint8Array(most);
    this.round = Array<Turn[] | null>(most).fill(null); this.tried = new Float64Array(most); this.partyOf = Array<Party | null>(most).fill(null);
    this.old = new Float32Array(most * 2); this.going = f(); this.went = f();
    this.own = new Uint8Array(most); this.brolly = new Uint8Array(most); this.shown = new Uint8Array(most); this.after = new Int32Array(most); this.party = new Int32Array(most);
    this.figures = { pose: new Float32Array(most * 4), move: new Float32Array(most * 4), speed: f(), pace: f(), act: new Uint8Array(most), many: new Uint8Array(most), seat: f(), floor: f(), brolly: new Uint8Array(most), count: 0 };
    this.spots = Array.from({ length: ZONES }, (_, z) => Object.fromEntries(KINDS_OF_PLACE.map((k) => [k, this.places.flatMap((p, i) => (p.zone === z && p.kind === k ? [i] : []))])) as Record<PlaceKind, number[]>);
    this.gateKnots = new Set(walks.doors.flatMap((d) => (d.kind === 'gate' ? d.knots.slice(1) : [])));
    const outside = new Set(walks.doors.flatMap((d) => (d.kind === 'bus' ? [] : d.knots.slice(0, 2))));
    this.knotsIn = Array.from({ length: ZONES }, (_, z) => walks.knots.flatMap((k, i) => (k.zone === z && walks.through(i) && !outside.has(i) && walks.links[i]!.some((l) => walks.through(l.to) && l.room > W.room) ? [i] : [])));
    this.goalsIn = this.knotsIn.map((list) => { const every = Math.max(1, list.length / W.goals); return Array.from({ length: Math.min(W.goals, list.length) }, (_, i) => list[Math.floor(i * every)]!); });
    this.places.forEach((p, i) => this.indexOf.set(p, i));
    // The benches round the lawns stand in the sun, so nobody goes there for shade.
    this.places.forEach((p, i) => { if ((p.kind !== 'cover' && p.kind !== 'shade') || p.late === 1) return; const key = patchOf(p.at.x, p.at.z), list = this.covers.get(key); if (list) list.push(i); else this.covers.set(key, [i]); });
    const trees = new Map<string, number[]>();
    this.places.forEach((p, i) => { const tree = /^tree-(?:shade-)?(\d+)$/.exec(p.id)?.[1]; if (!tree) return; const list = trees.get(tree); if (list) list.push(i); else trees.set(tree, [i]); });
    for (const list of trees.values()) if (list.length > 1) for (const i of list) this.shadeOf.set(i, list);
    const middle = this.knotsIn.map((list) => { const n = Math.max(1, list.length); return [list.reduce((a, k) => a + walks.knots[k]!.x, 0) / n, list.reduce((a, k) => a + walks.knots[k]!.z, 0) / n] as const; });
    this.doorsNear = middle.map(([mx, mz], z) => this.places.flatMap((p, i) => (p.inside ? [i] : [])).sort((a, b) => { const p = this.places[a]!, q = this.places[b]!; return (p.zone === z ? 0 : Math.hypot(p.at.x - mx, p.at.z - mz)) - (q.zone === z ? 0 : Math.hypot(q.at.x - mx, q.at.z - mz)); }).slice(0, 12));
    this.clear();
  }

  /** Sends everybody away and starts again from the seed. */
  private clear(): void {
    this.nearby ??= this.lineCells();
    this.next = random(this.seed * 6151 + 17); this.make = this.start(); this.waiting.clear();
    // The next picture is the first of a new crowd.
    this.drawnAt = 0;
    this.parties.length = 0; this.free.length = 0; this.serial = 0; this.looks++;
    for (let i = this.most - 1; i >= 0; i--) this.free.push(i);
    this.who.fill(null); this.shown.fill(0); this.came.fill(0); this.due.fill(0); this.indoors.fill(0); this.outside.fill(0);
    for (const row of [...this.have, ...this.bound]) row.fill(0);
    for (const c of this.cells) c.length = 0;
    this.queues.clear(); this.taken.clear(); this.offAt.clear(); this.sent.clear(); this.full.clear();
    this.places.forEach((p, i) => { if (p.line) this.queues.set(i, { place: p, lively: p.kind === 'ride' && (RIDES[p.zone]! || p.kids === true), line: [], coming: 0, next: 0, most: 1, minutes: 0, folk: 0, due: 0, was: 0, until: 0, row: [], rowOf: -1 }); else if (!p.inside) this.taken.set(i, new Uint8Array(p.slots.length)); });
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
    if (jump || (first && now > T.jump)) { this.clear(); this.now = this.control = now; this.setLines(); this.fill(); for (const i of this.stages) this.seat(i); this.full.clear(); this.settleLines(); for (let k = 0; k < COVER.passes; k++) this.shelter(true, k > 0); this.makeWay(true); return; }
    const dt = now - this.now;
    this.now = now;
    if (dt <= 0) return;
    const before = this.control;
    while (this.control + T.control <= now) { this.control += T.control; this.steer(); this.lookAgain(); this.makeWay(); }
    this.serve();
    for (let i = this.parties.length - 1; i >= 0; i--) { const p = this.parties[i]!; for (let k = 0; p.t1 <= now && k < 40 && this.parties[i] === p; k++) this.on(p); }
    if (this.control > before) this.shelter();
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
    this.setLines(); this.countAges(); this.countDoors();
    for (const i of this.stages) { this.audience(i); this.gather(i); }
    // In the rain those whom nobody sees go home first, so that the streets are not full of people on the long way out.
    const wet = this.hour!.sky === 'rain';
    for (let k = 0; k < KINDS; k++) {
      const goal = sum(this.wanted.zones, k), here = sum(this.have, k) + this.outside[k]!, gap = goal - here;
      // The simulation's own arrivals, and a few more or fewer if the count has fallen behind.
      this.due[k]! += (this.inflow[k]! * T.control) / DAY.secondsPerHour + Math.max(0, gap - 2) * 0.1;
      while (this.due[k]! >= 1 && this.free.length > 4) { const p = this.arrive(k); if (!p) break; this.due[k]! -= p.folk.length; }
      this.due[k] = Math.min(this.due[k]!, 30);
      let extra = here - goal;
      for (let tries = 0; extra > 1.5 && tries < SET.young.tries; tries++) { const p = (tries % 3 === 1 ? this.byKids(k) : null) ?? this.fromFullest(k); if (!p) break; if (p.leaving || p.place?.kind === 'stage' || (tries < SET.young.tries * 0.75 && (p.doing === 'line' || this.waits(p) || (wet && !this.hidden(p))))) continue; if (this.goHome(p)) extra -= p.folk.length; }
      // Those out of sight are moved to where they belong.
      for (let tries = 0; tries < 30; tries++) {
        const p = this.fromFullest(k);
        if (!p || p.leaving) break;
        const spare = this.have[p.zone]![k]! - this.wanted.zones[p.zone]![k]!;
        if (spare < Math.max(1.5, p.folk.length * 0.6)) break;
        const to = this.lacking(k, p.zone);
        if (to < 0) break;
        if (p.bound < 0 && p.place?.kind !== 'stage' && this.fits(p, to) && this.hidden(p)) this.moveTo(p, to);
      }
    }
  }

  /** The share of children among those who came for the children's places, or among the others. The first are also seen elsewhere, and a few of the others at those places, so the two lie a little further apart than what is to be seen there. */
  private shareFor(young: boolean): number { return childShare(this.clock, young, this.hour?.kidsDay) * SET.young.mix[young ? 1 : 0]!; }

  /** True when there are more children than the hour asks for among those who came for the children's places, or among the others. */
  private over(young: boolean): boolean { const [kids, all] = this.ages[young ? 1 : 0]!; return kids! > SET.young.home * all! * this.shareFor(young) + 1; }

  /** True when a party should not be the next to go home, because there are too many children on the grounds and it has none, or it is of those who are not too many. */
  private waits(p: Party): boolean {
    // In a zone with places for children, those who came for them are counted there and not all over the fair.
    const at = p.young && COME[p.zone] ? this.kidsIn[p.zone]! > SET.young.spare * this.youngIn[p.zone]! * this.shareFor(true) : this.over(p.young);
    return (at || this.over(!p.young)) && !(at && p.children);
  }

  /** Somebody of a kind from a zone where there are too many children among those who came for its children's places. */
  private byKids(k: number): Party | null {
    const zone = COME.findIndex((share, z) => share > 0 && this.kidsIn[z]! > SET.young.spare * this.youngIn[z]! * this.shareFor(true) + 1), list = zone < 0 ? [] : this.cells[zone * KINDS + k]!;
    return list[Math.floor(this.next() * list.length)] ?? null;
  }

  /** Somebody of a kind from the zone that has the most too many of them. */
  private fromFullest(k: number): Party | null {
    let best = -1, most = 0.5;
    for (let z = 0; z < ZONES; z++) { const extra = this.have[z]![k]! - this.wanted.zones[z]![k]!; if (extra > most && this.cells[z * KINDS + k]!.length) { most = extra; best = z; } }
    if (best < 0) return null;
    const list = this.cells[best * KINDS + k]!;
    return list[Math.floor(this.next() * list.length)]!;
  }

  /** True when a party may be moved from its zone to another without leaving too few or too many there who came for the children's places. */
  private fits(p: Party, to: number): boolean {
    const over = (z: number): number => this.youngIn[z]! - (COME[z] ?? 0) * this.have[z]!.reduce((a, b) => a + b, 0), ok = p.young ? over(p.zone) > 0 || over(to) < -4 : over(p.zone) <= 4 || !COME[p.zone] || this.next() < 0.3;
    if (ok && p.young) { this.youngIn[p.zone]! -= p.folk.length; this.youngIn[to]! += p.folk.length; }
    return ok;
  }

  /** True for a party in the building that can be seen into. */
  private inOpen(p: Party): boolean { return this.within !== null && p.doing === 'inside' && p.place !== null && this.within.has(p.place); }

  /** Where a party's middle is now. */
  private spotOf(p: Party): readonly [number, number] { if (this.inOpen(p)) { const { x, z } = this.within!.at(p, this.now); return [x, z]; } const t = p.t1 > p.t0 ? Math.min(1, Math.max(0, (this.now - p.t0) / (p.t1 - p.t0))) : 1; return p.side ? [p.x0 + (p.x1 - p.x0) * t - Math.cos(p.turn) * p.side, p.z0 + (p.z1 - p.z0) * t + Math.sin(p.turn) * p.side] : [p.x0 + (p.x1 - p.x0) * t, p.z0 + (p.z1 - p.z0) * t]; }

  private hidden(p: Party): boolean {
    if (p.doing === 'inside') return !this.inOpen(p);
    const [x, z] = this.spotOf(p);
    if (this.inSight(x, z)) return false;
    // Those who have not caught up with their party yet count too.
    return !p.folk.some((i) => (this.shown[i] && this.inSight(this.x[i]!, this.z[i]!)) || (this.own[i] && this.inSight(this.tx[i]!, this.tz[i]!)));
  }

  // ---- Out of the weather ----

  /** True when a party only waits: it talks, eats, rests or looks at something, and is not in a line, at a game, on a ride or before a stage. */
  waitsAbout(p: Party): boolean { return p.doing === 'stay' && !p.leaving && !p.rising && COVER.busy.includes(p.busy) && p.place?.kind !== 'stage'; }

  /** True when a party stands where the weather of this hour does not reach it: under a roof in the rain, and in any shade in the heat. */
  sheltered(p: Party): boolean { return p.doing === 'inside' || (p.doing === 'stay' && !!p.place && (this.hour?.sky === 'rain' ? p.place.dry === true : p.place.kind === 'cover' || p.place.kind === 'shade')); }

  /** How many people have a spot in the shade that a place is part of. Many a tree has two places: to rest right round its trunk, and to stand in its shade. */
  private under(i: number): number { let n = 0; for (const k of this.shadeOf.get(i) ?? [i]) for (const u of this.taken.get(k)!) n += u; return n; }

  /** True when a party is a few steps from a place that keeps the rain off, whether it has room or not. */
  private besideCover(p: Party): boolean {
    const [x, z] = this.spotOf(p), key = patchOf(x, z);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of this.covers.get(key + a * 1000 + b) ?? []) { const q = this.places[i]!; if (q.dry && q.slots.some((s) => Math.hypot(s.x - x, s.z - z) < COVER.beside)) return true; }
    return false;
  }

  /** The nearest place out of the weather that is open, has room for a party and is not too far on foot. -1 when there is none. A shade that somebody has already counts as further off, by so much for each of them, so that people spread over all the shade there is. It asks how many they are and never who. */
  coverFor(p: Party): number {
    const [x, z] = this.spotOf(p), near: [number, number][] = [], reach = COVER.reach, n = Math.ceil(reach / PATCH), key = patchOf(x, z), hot = this.hour?.sky === 'heat';
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const i of this.covers.get(key + a * 1000 + b) ?? []) { const { at } = this.places[i]!, d = Math.hypot(at.x - x, at.z - z); if (d <= reach && this.places[i] !== p.place) near.push([d + (hot ? this.under(i) * COVER.crowd : 0), i]); }
    near.sort((u, v) => u[0] - v[0]);
    for (const [, i] of near) { const place = this.places[i]!; if (this.open(place) && this.roomAt(i, p) && this.together(place, this.taken.get(i)!, p.folk.length, 0) && this.walks.farTo(place.knot)[p.knot]! <= COVER.way) return i; }
    return -1;
  }

  /**
   * In the rain everybody who only waits goes under the nearest roof, awning or umbrella that has room. In the heat of the day people go to the shade until as many
   * rest there as the simulation says. `now` puts them there at once, for a clock that has jumped, `again` once more, with a part of those who stroll, who would have gone there by then.
   */
  private shelter(now = false, again = false): void {
    const sky = this.hour?.sky;
    // Once more after a jump in time only fills the shade up to what the simulation counts there.
    if (again && (sky !== 'heat' || !this.hour!.resting.some((n) => n > 0))) return;
    this.shadeRoom.fill(0);
    if (!sky) return;
    // How many more of each zone's people are to rest in the shade.
    // A fair whose shade the simulation does not work out takes the share that it says looks for shade in a hot hour.
    const known = this.hour!.resting.some((n) => n > 0), room = this.have.map((row, z) => (sky === 'rain' ? Infinity : (known ? this.hour!.resting[z]! : z < 4 ? TUNABLES.shade.seek : 0) * row.reduce((a, b) => a + b, 0)));
    if (sky === 'heat') for (const p of this.parties) if (p.zone >= 0 && p.place && (p.place.kind === 'cover' || p.place.kind === 'shade') && !p.leaving) room[p.zone]! -= p.folk.length;
    // Some who only stroll turn off to the shade too, a few at a time, while it has fewer people than the simulation counts there.
    const strolls = now || (sky === 'heat' && known);
    for (const p of [...this.parties]) {
      if (p.zone < 0 || !(this.waitsAbout(p) || (strolls && p.doing === 'walk' && !p.place && !p.leaving && p.bound < 0 && room[p.zone]! >= p.folk.length && this.next() < (now ? COVER.start : COVER.turn))) || this.sheltered(p) || room[p.zone]! < p.folk.length * 0.5) continue;
      const i = this.coverFor(p);
      // In the rain nobody stands about in the open beside a cover that is full: whoever finds no room goes on with their day.
      if (i < 0) { if (sky === 'rain' && !now && this.besideCover(p)) this.finish(p); continue; }
      const fed = p.doing === 'stay' && p.busy === 'eat';
      room[p.zone]! -= p.folk.length;
      this.head(p, i);
      p.fed = fed;
      if (now && p.place === this.places[i]) { this.put(p, p.place!.knot); this.reach(p); }
    }
    // Those who are done with something go there too, for as long as there are fewer than the simulation counts.
    if (sky === 'heat' && known) room.forEach((n, z) => { this.shadeRoom[z] = n; });
  }

  // ---- Coming and going ----

  /** A new party of a kind. Null when there is no room for one. */
  private born(k: number, zone: number): Party | null {
    const { people, young: forKids } = this.waiting.get(k) ?? this.madeFor(k, zone);
    if (people.length > this.free.length) { this.waiting.set(k, { people, young: forKids }); return null; }
    this.waiting.delete(k);
    const folk = people.map((person, m) => { const i = this.free.pop()!; this.brolly[i] = brollyFor(this.seed, this.serial, m); this.who[i] = person; this.shown[i] = 0; this.own[i] = 0; this.lined[i] = 0; this.route[i] = null; this.round[i] = null; this.tried[i] = 0; this.step[i] = this.next() * TAU; return i; });
    const slow = people.some((p) => p.thing === 'stroller') ? 0.92 : 1, young = people.some((p) => p.age === 0) ? 1.08 : 9;
    const p: Party = {
      id: this.serial, kind: k, people, folk, zone: -1, doing: 'walk', x0: 0, z0: 0, x1: 0, z1: 0, t0: this.now, t1: this.now, turn: 0, pace: Math.min(young, between(W.pace[k]!, this.next())) * slow, lane: between(W.lane, this.next()), half: Math.max(...people.map((q) => Math.abs(q.right))) + 0.25,
      knot: 0, next: -1, goal: -1, place: null, door: null, leaving: false, bound: -1, spots: [], queued: false, through: false, entering: false, coming: false, busy: 'talk', row: rowOf(folk, people), via: [], file: false, fenced: false, side: 0, held: 0, stayed: 0, drift: 0, keep: 1, due: false, rising: false, rail: null, young: forKids, children: people.reduce((n, q) => n + (q.age === 0 ? 1 : 0), 0), show: -1, seen: 0, again: false, done: false, out: false, fed: false, aside: 0, view: 0, at: this.parties.length, cell: -1,
    };
    this.parties.push(p);
    this.looks++;
    return p;
  }

  /** Makes a party that heads for a zone. Whether it has come for the children's places there is a draw of its own, and how many of its people are children follows the hour and that. */
  private madeFor(k: number, zone: number): { people: Person[]; young: boolean } {
    const forKids = this.next() < this.comeFor(zone), all = this.ages[forKids ? 1 : 0]!, want = this.shareFor(forKids);
    // Those who came earlier in the day are still here, so the ones who come now make up for it.
    const now = all[1]! > 0 ? all[0]! / all[1]! : want, people = this.make(this.serial++, k, Math.min(SET.young.most * SET.young.mix[1]!, Math.max(0, want + SET.young.steer * (want - now))));
    all[0]! += people.filter((p) => p.age === 0).length; all[1]! += people.length; this.youngIn[zone]! += forKids ? people.length : 0;
    return { people, young: forKids };
  }

  /** How likely a party that heads for a zone is to come for the children's places there: less when there are more of those already than the zone's share. */
  private comeFor(zone: number): number {
    const share = COME[zone] ?? 0;
    if (!share) return 0;
    const all = Math.max(20, this.wanted.zones[zone]!.reduce((a, b) => a + b, 0));
    return Math.min(1, Math.max(0, share + 4 * (share - this.youngIn[zone]! / all)));
  }

  /** Counts the children and everybody among those who came for the children's places and among the others, and how many of the first are in each zone. */
  private countAges(): void {
    const { ages, youngIn, kidsIn } = this;
    for (const a of ages) a[0] = a[1] = 0;
    youngIn.fill(0); kidsIn.fill(0);
    for (const p of this.parties) { if (p.leaving) continue; const a = ages[p.young ? 1 : 0]!; a[0]! += p.children; a[1]! += p.folk.length; const z = p.bound >= 0 ? p.bound : p.zone; if (p.young && z >= 0) { youngIn[z]! += p.folk.length; kidsIn[z]! += p.children; } }
  }

  /** Counts who is on the way to each door in the rain, so that not everybody who goes through a building does so by the same one. */
  private countDoors(): void {
    this.toDoor.clear();
    if (this.hour?.sky !== 'rain') return;
    for (const p of this.parties) if (p.doing === 'walk' && p.place?.inside) { const i = this.indexOf.get(p.place)!; this.toDoor.set(i, (this.toDoor.get(i) ?? 0) + p.folk.length); }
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
    // Outside the gates they are in no zone yet, only on their way to one.
    const zone = this.lacking(k), p = this.born(k, Math.max(0, zone));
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
    const first = this.walks.knots[door.knots.at(-1)!]!.zone, to = zone < 0 ? first : zone;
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
      this.sent.set(entry, (this.sent.get(entry) ?? 0) + p.folk.length);
      this.join(p, q && q.coming < L.gate.wayTicket && this.next() < L.gate.buy ? ticket : entry);
    } else if (!this.byDoor(p, to)) this.choose(p, to);
    if (door.kind === 'tractor') { p.next = door.knots[1]!; this.toward(p, by.x, by.z, p.x0, p.z0); }
    // Nobody watches: it is let go on at once.
    if (file < 0 && !this.inSight(p.x0, p.z0)) this.skip(p);
    return p;
  }

  /** How far it is from a knot out through a gate, without the toll that keeps others from cutting through it. */
  private toGate(door: Door, knot: number): number { return Math.max(0, this.walks.farTo(door.knots[0]!)[knot]! - CROWD.ground.toll); }

  /** True when the main gate can be seen at a file of it. Only then does anybody wait there. */
  private gateSeen(door: Door): boolean { const a = this.walks.knots[door.knots.at(-3)!]!; return this.inSight(a.x, a.z); }

  /** The file of the main gate for a party, from a door on: for those who come in the one that the fewest have been sent to so far, and for those who go home that door, or another if fewer are on their way to it. A file lets so many through in the time it takes to walk up to it, and no more than that are sent to one. Those that people use the other way come later. -1 when the door has no lines, nobody sees them, or all are full. */
  private fileFor(from: number, way: 'entry' | 'exit'): number {
    const { doors } = this.walks, door = doors[from]!;
    if (!door.file || !this.gateSeen(door)) return -1;
    let best = -1, least = Infinity;
    doors.forEach((d, i) => {
      if (!d.file || (d.kind === 'tractor' && i !== from) || (door.kind === 'tractor' && i !== from)) return;
      const mine = this.queues.get(d.file[way])!, other = this.queues.get(d.file[way === 'entry' ? 'exit' : 'entry'])!, cost = way === 'entry' ? (this.sent.get(d.file[way]) ?? 0) + mine.coming * L.gate.even : mine.coming + other.coming * 1.5 + (i === from ? -3 : 0);
      // Whoever buys a ticket first goes on to the same file.
      if (mine.coming + (way === 'entry' ? this.queues.get(d.file.ticket)?.coming ?? 0 : 0) < L.gate.way && cost < least) { least = cost; best = i; }
    });
    return best;
  }

  /** Sets off for a line at the main gate. */
  private join(p: Party, i: number): void { const place = this.places[i]!, q = this.queues.get(i)!; p.place = place; p.goal = place.knot; p.through = false; q.coming += p.folk.length; p.queued = true; this.leg(p); }

  /** Sends a party home, out through a gate. One that is indoors or out of sight just goes, unless the gate it would take can be seen: then it is let go from where it comes into view. */
  private goHome(p: Party): boolean {
    if (p.entering || p.coming) return false;
    // Whoever is between the benches gets up in their own time, and whoever is on a ride stays to its end.
    if (p.doing === 'stay' && (p.rail || (p.spots.length && p.place?.slots[p.spots[0]!]!.ways)) && !this.hidden(p)) return false;
    const { doors } = this.walks, hidden = this.hidden(p), out = doors.filter((d) => d.kind === 'gate');
    let at = this.next() * out.reduce((n, d) => n + d.share / (150 + this.toGate(d, p.knot)), 0), door = out[0]!;
    for (const d of out) { at -= d.share / (150 + this.toGate(d, p.knot)); if (at <= 0) { door = d; break; } }
    if (hidden) {
      const from = this.beforeSight(p.doing === 'inside' ? p.place!.knot : p.knot, door.knots[0]!);
      if (from < 0 || this.byAnotherWay()) { this.gone(p, p.doing === 'inside' ? 'inside' : 'unseen'); return true; }
      this.letGo(p); this.setDoing(p, 'walk'); this.put(p, from);
    }
    // From the middle of the fair it is a long way out. If everything is in sight, some go into a hall and are not seen again.
    const far = this.toGate(door, p.knot);
    p.leaving = true; this.setBound(p, -1); this.setZone(p, p.zone);
    if (!hidden && far > W.far) { const near = this.nearDoor(p.knot, far * 0.7); if (near >= 0 && !this.soonGone(p.knot, door.knots[0]!, this.places[near]!.knot)) { p.door = null; this.head(p, near); return true; } }
    const from = this.inOpen(p) ? p.place : null;
    this.letGo(p); this.setDoing(p, 'walk');
    p.door = door; p.place = null; p.goal = door.knots[0]!;
    // Out through the main gate they go by the file with the shortest line.
    const file = door.file ? this.fileFor(this.walks.doors.indexOf(door), 'exit') : -1;
    if (file >= 0) { p.door = this.walks.doors[file]!; this.join(p, p.door.file!.exit); return true; }
    if (from) { this.comeOut(p, from); return true; }
    this.leg(p);
    return true;
  }

  /** A way indoors near a knot, if there is one nearer than this. The nearest is the likeliest, but they do not all go to the same one. */
  private nearDoor(knot: number, most: number): number {
    let best = -1, least = most;
    const { x, z } = this.walks.knots[knot]!;
    this.places.forEach((p, i) => { if (!p.inside || this.within?.has(p) || this.hour!.closed[p.zone] || Math.abs(p.at.x - x) + Math.abs(p.at.z - z) > most * 1.4) return; const d = this.walks.farTo(p.knot)[knot]!, seems = d * (0.5 + this.next()) * (1 + (this.toDoor.get(i) ?? 0) / COVER.spread.door); if (d < most && seems < least) { least = seems; best = i; } });
    return best;
  }

  /** The last knot out of sight on the way to a goal that can be seen from there on, or -1 when the whole way is out of sight. */
  private beforeSight(from: number, goal: number): number {
    const next = this.walks.wayTo(goal);
    for (let k = from, n = 0; k !== goal && n < 1500; n++) { const to = next[k]!, a = this.walks.knots[k]!, b = this.walks.knots[to]!; if (this.inSight(a.x, a.z)) return -1; if (this.inSight(b.x, b.z)) return k; k = to; }
    return -1;
  }

  /** Puts a party on a knot, standing. */
  private put(p: Party, knot: number): void { const at = this.walks.knots[knot]!; p.knot = knot; p.next = -1; p.side = p.aside = 0; p.via.length = 0; p.file = false; p.entering = p.coming = false; p.x0 = p.x1 = at.x; p.z0 = p.z1 = at.z; p.t0 = p.t1 = this.now; for (const i of p.folk) { this.shown[i] = 0; this.own[i] = 0; } this.setZone(p, at.zone); }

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
        const p = this.born(k, z);
        if (!p) return;
        lack -= p.folk.length;
        const list = this.knotsIn[z]!;
        this.put(p, list[Math.floor(this.next() * list.length)]!);
        this.watch?.(p.x0, p.z0, 'fill', true);
        this.choose(p, z);
        if (p.place && this.next() < 0.6) { const place = p.place; this.put(p, place.knot); if (place.line) { const by = this.besideHead(place, [p.x0, p.z0]); p.x0 = p.x1 = by.x; p.z0 = p.z1 = by.z; } this.reach(p); if (this.parties[p.at] === p && p.doing !== 'line' && !p.place?.slots[0]?.ways) { p.t1 = this.now + (p.t1 - this.now) * this.next(); if (p.entering) { this.on(p); const all = p.t1 - this.now; p.t1 = this.now + all * this.next(); p.t0 = p.t1 - all; } } } else if (p.doing === 'walk') { const t = this.next() * (p.t1 - p.t0); p.t0 -= t; p.t1 -= t; }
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
    // A cover is only looked for in the weather that it keeps off, and in the rain nobody stops under a tree or at a fence.
    if (place.kind === 'cover') return hour.sky === 'rain' ? place.dry === true : hour.sky === 'heat';
    if (hour.sky === 'rain' && (place.kind === 'shade' || place.kind === 'look')) return place.dry === true;
    if (hour.storm && !place.inside) return false;
    if (place.kind === 'hall' && place.zone !== 5 && this.clock >= T.halls) return false;
    return place.kind !== 'stage' || this.playing(this.indexOf.get(place)!);
  }

  /** How many seconds it is to the end of the act at a stage, or of one that begins soon, for which people come early. 0 at any other place. */
  private showEnd(i: number): number { const place = this.places[i]!, { hour } = this; return place.kind === 'stage' && hour && !hour.closed[place.zone] && !hour.storm ? untilEnd(i, this.clock, WANT.show.before) : 0; }

  /** True when an act is on at a stage. */
  playing(place: number): boolean { return actOn(place, this.clock) !== null; }

  /** How much a kind of guest wants a kind of place in a zone right now. */
  private pull(kind: PlaceKind, k: number, zone: number): number {
    const hour = this.hour!, base = (WANT as unknown as Record<string, number[]>)[kind]![k]! * (1 + (L.fill * (this.gaps[zone]![kind as keyof Gaps] ?? 0)) / Math.max(1, this.have[zone]!.reduce((a, b) => a + b, 0))), all = Math.max(1, this.have[zone]!.reduce((a, b) => a + b, 0));
    if (kind === 'stand') return base * (0.25 + 0.75 * ((hour.appetite[0]! + 2 * hour.appetite[1]! + hour.appetite[2]!) / 4)) * (1 + Math.max(...hour.waits.food[0]!) * 0.02);
    if (kind === 'ride') return base * (1 + Math.max(...hour.waits.rides) * 0.02);
    // In a hot hour whose shade the simulation knows, people are sent to the shade near them instead.
    if (kind === 'shade') return hour.sky === 'heat' && hour.resting[zone]! > 0 ? 0 : base + WANT.rest * hour.resting[zone]!;
    if (kind === 'hall' || kind === 'restroom') { const part = this.indoors[zone]! / all, most = CROWD.inside[zone]!; return part >= most ? 0 : base * (zone > 3 && kind === 'hall' ? 4 * (1 - part / most) + 0.4 : 1); }
    return base;
  }

  /** Picks something to do in a zone and sets off for it. */
  private choose(p: Party, zone: number): void {
    const spots = this.spots[zone]!, k = p.kind, more: Partial<Record<PlaceKind | 'stroll', number>> | null = this.hour!.sky === 'rain' ? null : p.young && COME[zone] ? WANT.lively.young : RIDES[zone] && Math.max(...this.hour!.waits.rides) <= 4 ? WANT.lively.rides : null;
    // Among the rides people want the rides and the games most, for as long as the simulation has no long lines there. Those bring people of their own.
    // Whoever is by the barns' yards, or comes out of the barn beside them, often goes to the fence to look at the animals.
    if (zone === 4 && p.place?.kind !== 'look') {
      const near = spots.look.filter((i) => this.walks.farTo(this.places[i]!.knot)[p.knot]! < WANT.yard.far && this.open(this.places[i]!) && this.roomAt(i, p));
      if (near.length && this.next() < WANT.yard.share) { this.head(p, near[Math.floor(this.next() * near.length)]!); return; }
    }
    // Whoever comes by the picnic tables sits down at them now and then.
    const table = p.place?.slots[0]?.ways ? undefined : this.tables.find((i) => this.places[i]!.zone === zone && this.walks.farTo(this.places[i]!.knot)[p.knot]! < WANT.tables.far && this.open(this.places[i]!) && this.roomAt(i, p));
    if (table !== undefined && this.next() < WANT.tables.share) { this.head(p, table); return; }
    // Between the rides some of those who walk by a free bench or table rest there for a while.
    if (this.seats.length && !p.place?.late && this.next() < WANT.seats.share) {
      const [x, z] = this.spotOf(p), near = this.seats.filter((i) => { const q = this.places[i]!; return q.zone === zone && Math.hypot(q.at.x - x, q.at.z - z) < WANT.seats.far && this.open(q) && this.roomAt(i, p); });
      // Of a few they take the one they like best, so that the tables are as busy as the many benches.
      const picks = Array.from({ length: near.length && WANT.seats.look }, () => near[Math.floor(this.next() * near.length)]!);
      if (picks.length) { this.head(p, picks.reduce((a, b) => (this.places[a]!.late! < this.places[b]!.late! ? b : a))); return; }
    }
    // An act draws people of the zone, while there is still room before the stage. Out of sight they take the short way to it, or it would be over before they came.
    if (p.place?.kind !== 'stage') {
      const on = spots.stage.filter((i) => (this.open(this.places[i]!) || this.showEnd(i) > 0) && p.show !== actAt(i, this.clock) - 1 && this.roomAt(i, p));
      if (on.length && this.next() < WANT.show.share) {
        const to = p.doing !== 'inside' && this.hidden(p) ? this.unseenBy(p, this.places[on[0]!]!.knot) : -1;
        if (to >= 0 && to !== p.knot) { this.tell(p, 'unseen'); this.letGo(p); this.put(p, to); this.watch?.(p.x0, p.z0, 'unseen', true); }
        this.head(p, on[0]!);
        if (to >= 0) this.follow(p, to, WANT.show.headway);
        return;
      }
    }
    // In the heat of the day somebody has to rest before they go on, if the simulation has more people in the shade than are there.
    if (this.shadeRoom[zone]! >= p.folk.length && p.place?.kind !== 'cover' && p.place?.kind !== 'shade' && p.doing !== 'inside') {
      const i = this.coverFor(p);
      if (i >= 0) { this.shadeRoom[zone]! -= p.folk.length; this.head(p, i); return; }
    }
    for (let tries = 0; tries < 6; tries++) {
      let all = WANT.stroll[k]! * (tries < 5 ? 1 : 0) * (more?.stroll ?? 1);
      const pulls = KINDS_OF_PLACE.map((kind) => { const w = spots[kind].length ? this.pull(kind, k, zone) * (more?.[kind] ?? 1) : 0; all += w; return w; });
      let at = this.next() * all, chosen: PlaceKind | null = null;
      for (let i = 0; i < pulls.length; i++) { at -= pulls[i]!; if (at < 0) { chosen = KINDS_OF_PLACE[i]!; break; } }
      if (!chosen) break;
      // On a hot day whoever wants to rest looks for the shade near them that has the fewest people.
      const place = chosen === 'shade' && this.hour!.sky === 'heat' ? this.coverFor(p) : this.pickPlace(p, this.forWhom(p, spots[chosen]), more !== null);
      if (place >= 0) { const from = more ? this.shortWay(p, this.places[place]!.knot) : -1; this.head(p, place); if (from >= 0) this.follow(p, from, WANT.lively.every); return; }
    }
    this.stroll(p, zone, more !== null);
  }

  /** Among the rides and at the children's places, whoever is out of sight is put where they come into view of where they are going, as an audience is, so that these places do not wait for people who walk where nobody sees them. The knot, or -1 when they walk all the way. */
  private shortWay(p: Party, goal: number): number {
    if (p.doing === 'inside' || p.leaving || p.bound >= 0 || !this.hidden(p)) return -1;
    const to = this.unseenBy(p, goal);
    // Nobody is put in another zone on the way, and only so many come by one way that they are no crowd there. The rest walk.
    if (to < 0 || to === p.knot || this.walks.knots[to]!.zone !== p.zone || (this.offAt.get(to) ?? -Infinity) > this.now) return -1;
    this.tell(p, 'unseen'); this.letGo(p); this.put(p, to); this.watch?.(p.x0, p.z0, 'unseen', true);
    return to;
  }

  /** The places of a list that a party picks from. One that came for the children's places goes to those where there are any, and only a few of the others do. */
  private forWhom(p: Party, list: readonly number[]): readonly number[] {
    if (!list.some((i) => this.places[i]!.kids)) return list;
    const kids = p.young || this.next() < SET.young.others, own = list.filter((i) => (this.places[i]!.kids === true) === kids);
    return own.length ? own : list;
  }

  /** One of these places: open, with room, and not further than need be. `near` looks at more of them and keeps closer, so that people go from ride to ride and not across the whole midway. */
  private pickPlace(p: Party, list: readonly number[], near = false): number {
    let best = -1, least = Infinity;
    for (let t = 0; t < (near ? WANT.lively.look : W.look); t++) {
      const i = list[Math.floor(this.next() * list.length)]!, place = this.places[i]!;
      if (!this.open(place) || i === (p.place ? this.indexOf.get(p.place)! : -1) || !this.roomAt(i, p)) continue;
      const far = this.walks.farTo(place.knot)[p.knot]!, line = place.line ? this.queues.get(i)!.line.length : 0, sort = place.kind === 'stand' ? this.hour!.appetite[place.sort]! : place.kind === 'ride' ? 1 + this.hour!.waits.rides[place.sort]! * 0.05 : 1;
      if (near && far > WANT.lively.far && !this.hidden(p)) continue;
      const d = ((far + (near ? 8 : 30)) * (0.5 + this.next()) * (1 + line * 0.05)) / Math.max(0.2, sort);
      if (d < least) { least = d; best = i; }
    }
    return best;
  }

  /** True when a party still fits at a place. */
  private roomAt(i: number, p: Party): boolean {
    const q = this.queues.get(i), n = p.folk.length;
    // A long line loses people at its head while others are still on their way to it, so more may set off than fit in it at once.
    // A ride where people gather has more on their way to it than its usual line, and never more in the line. Those out of sight leave the most of it to people near by, who are there sooner.
    if (q?.lively && q.minutes <= 4) return q.folk + n <= Math.max(q.most, n) && q.coming + n <= Math.max(q.most * WANT.lively.ahead * (this.seen && this.hidden(p) ? WANT.lively.unseen : 1), n);
    if (q) return q.coming + n <= Math.max(q.minutes > 4 ? q.most * L.ahead : q.most, n);
    const used = this.taken.get(i);
    return !used || used.reduce((a, b) => a - (b ? 1 : 0), this.places[i]!.kind === 'stage' ? this.audience(i) : used.length) >= n;
  }

  /** The fullest audience of a stage. The theater holds more people than a small crowd can spare. Once an act has begun it is what it was then and a few more, however many have come to the fair since. */
  private audience(i: number): number {
    const act = actOn(i, this.clock), set = this.full.get(i);
    if (act && set?.act === act.number) return set.most;
    let most = this.crowdFor(i);
    if (act) {
      // A few more come while it is on, and no crowd of them.
      const place = this.places[i]!, here = this.parties.reduce((n, p) => n + (p.place === place && p.show === act.number ? p.folk.length : 0), 0);
      if (here) most = Math.min(most, Math.ceil(here * WANT.show.more));
      this.full.set(i, { act: act.number, most });
    }
    return most;
  }

  /** How many would come to a stage now, for an act that is yet to begin. */
  private crowdFor(i: number): number {
    const { slots, zone, fill = 1 } = this.places[i]!, most = fill * slots.length;
    return slots[0]?.ways ? Math.min(most, Math.max(12, WANT.show.most * this.have[zone]!.reduce((a, b) => a + b, 0))) : most;
  }

  /** Before an act begins, its audience sets out in time to be in place by then: people of the zone, and first those whom nobody sees. */
  private gather(i: number): void {
    const S = WANT.show, next = nextAct(i, this.clock), wait = next?.wait ?? Infinity, early = S.early * DAY.secondsPerHour, place = this.places[i]!, hour = this.hour!;
    if (wait <= 0 || wait > early || hour.closed[place.zone] || hour.storm) return;
    if (place.slots[0]?.ways) { this.gatherSeats(i, next!.number, wait); return; }
    const act = next!.number, goal = this.crowdFor(i) * Math.min(1, (early - wait) / (S.ramp * DAY.secondsPerHour)), used = this.taken.get(i)!, freeFrom = new Float64Array(used.length), here = this.have[place.zone]!, far = this.walks.farTo(place.knot);
    let booked = 0;
    for (const p of this.parties) {
      if (p.place !== place || p.rising) continue;
      if (p.show === act) booked += p.folk.length;
      // A spot that will be empty by the time somebody has come to it can be had.
      for (const s of p.spots) freeFrom[s] = Math.max(freeFrom[s]!, p.show === act || p.doing !== 'stay' ? Infinity : p.t1 + S.rise);
    }
    const all = here.reduce((n, h, k) => n + h * WANT.stage[k]!, 0);
    for (let tries = 0; booked + 1 <= goal && tries < S.tries; tries++) {
      let at = this.next() * all, k = 0;
      while (k < KINDS - 1 && (at -= here[k]! * WANT.stage[k]!) > 0) k++;
      const list = this.cells[place.zone * KINDS + k]!, p = list[Math.floor(this.next() * list.length)];
      if (!p || p.leaving || p.bound >= 0 || p.entering || p.coming || p.doing === 'line' || p.queued || p.place?.kind === 'stage' || p.show === act - 1 || booked + p.folk.length > goal + 1) continue;
      const hidden = this.hidden(p);
      if (!hidden && (tries < S.tries / 2 || p.doing !== 'walk')) continue;
      const from = hidden ? this.unseenBy(p, place.knot) : p.knot;
      if (from < 0) continue;
      // Those out of sight wait there until it is time to go. Whoever is in sight does not set out long before, and whoever cannot be there by the start is left where they are.
      const way = (far[from]! + this.toSeat.get(i)!) / p.pace + S.seat, rest = hidden ? Math.max(0, wait - way - between(S.ahead, this.next())) : 0;
      if (way > wait + (hidden ? S.late : 0) || (!hidden && way < wait - S.ahead[1]!)) continue;
      const come = this.now + rest + way, spots = this.together(place, used.map((_, s) => (freeFrom[s]! > come ? 1 : 0)), p.folk.length);
      if (!spots) continue;
      if (hidden) { this.tell(p, p.doing === 'inside' ? 'inside' : 'unseen'); this.letGo(p); this.setDoing(p, 'walk'); this.put(p, from); this.watch?.(p.x0, p.z0, 'unseen', true); }
      this.head(p, i, spots); p.show = act;
      if (hidden) this.follow(p, from, S.headway, rest);
      for (const s of spots) freeFrom[s] = Infinity;
      booked += p.folk.length;
    }
  }

  /**
   * The same for the theater, where every seat has a way round the benches and the whole audience would have to change in the short break. Everybody has a time of
   * their own to be in their seat, spread from well before the end of the act before to just before the start. Whoever comes while that act is on takes a free seat and waits there.
   * A few more are asked than would come now, since the fair fills up until the act begins.
   */
  private gatherSeats(i: number, act: number, wait: number): void {
    const S = WANT.show, Q = S.seats, h = DAY.secondsPerHour, place = this.places[i]!, used = this.taken.get(i)!, freeFrom = new Float64Array(used.length), here = this.have[place.zone]!, goal = Math.min(place.slots.length * (place.fill ?? 1), this.crowdFor(i) * S.more) * Math.min(1, (S.early * h - wait) / (Q.ramp * h));
    let booked = 0;
    for (const p of this.parties) {
      if (p.place !== place || p.rising) continue;
      const mine = p.show === act || (p.again && p.show === act - 1);
      if (mine) booked += p.folk.length;
      for (const s of p.spots) freeFrom[s] = Math.max(freeFrom[s]!, mine || p.doing !== 'stay' ? Infinity : p.t1 + S.rise);
    }
    const all = here.reduce((n, m, k) => n + m * WANT.stage[k]!, 0);
    for (let tries = 0; booked + 1 <= goal && tries < S.tries; tries++) {
      let at = this.next() * all, k = 0;
      while (k < KINDS - 1 && (at -= here[k]! * WANT.stage[k]!) > 0) k++;
      const list = this.cells[place.zone * KINDS + k]!, p = list[Math.floor(this.next() * list.length)];
      if (!p || p.leaving || p.bound >= 0 || p.entering || p.coming || p.doing === 'line' || p.queued || p.place?.kind === 'stage' || p.show === act - 1 || booked + p.folk.length > goal + 1) continue;
      const hidden = this.hidden(p);
      // Those who stroll near by are asked first: they can be there early. Whoever is in sight is called away from nothing.
      if (hidden ? tries < Q.nearby : p.doing !== 'walk' || p.place) continue;
      const from = hidden ? this.unseenBy(p, place.knot) : p.knot;
      if (from < 0) continue;
      const way = this.metresTo(from, place.knot), least = (way + this.toSeat.get(i)!) / p.pace + Q.slack;
      if (least > wait - Q.last || (!hidden && way > Q.near)) continue;
      let come = hidden ? between([Math.max(least, wait - Q.first * h), wait - Q.last], this.next()) : least, spots: number[] | null = null;
      // Whoever is in sight comes at once and takes a seat that is free now. Whoever comes late leaves the seats that are free now to those who come early. When no seat is free by then it comes later, if it is still out of sight.
      for (let t = 0; t < (hidden ? Q.looks : 1) && !spots && come <= wait - Q.last * 0.5; t++) { const by = hidden ? this.now + come : 0, late = hidden && come > wait - Q.first * h * 0.5; spots = (late && this.together(place, used.map((n, s) => (n && freeFrom[s]! <= by ? 0 : 1)), p.folk.length)) || this.together(place, used.map((_, s) => (freeFrom[s]! > by ? 1 : 0)), p.folk.length); if (!spots) come += (wait - Q.last * 0.5 - come) * (t < Q.looks - 2 ? this.next() : 1) + 0.01; }
      if (!spots || come > wait) continue;
      const rest = hidden ? come - least : 0;
      if (hidden) { this.tell(p, p.doing === 'inside' ? 'inside' : 'unseen'); this.letGo(p); this.setDoing(p, 'walk'); this.put(p, from); this.watch?.(p.x0, p.z0, 'unseen', true); }
      this.head(p, i, spots); p.show = act;
      if (hidden) this.follow(p, from, S.headway, rest);
      for (const s of spots) freeFrom[s] = Infinity;
      booked += p.folk.length;
    }
  }

  /** How many metres it is on foot from a knot to a goal. Unlike farTo it does not count grass and tight ways as longer. */
  private metresTo(from: number, goal: number): number {
    const way = this.walks.wayTo(goal), { knots } = this.walks;
    let long = 0;
    for (let k = from, n = 0; k !== goal && n < 1500; n++) { const to = way[k]!; if (to < 0) break; long += Math.hypot(knots[to]!.x - knots[k]!.x, knots[to]!.z - knots[k]!.z); k = to; }
    return long;
  }

  /** After a jump in time the audience of an act that is on is in place already, and some of that of one that begins soon. */
  private seat(i: number): void {
    const S = WANT.show, on = actOn(i, this.clock), next = nextAct(i, this.clock), wait = on ? 0 : next?.wait ?? Infinity, place = this.places[i]!, hour = this.hour!;
    if (hour.closed[place.zone] || hour.storm) return;
    // Whoever is on the way there already has come by now.
    for (const p of [...this.parties]) if (p.place === place && p.doing === 'walk' && !p.leaving && !p.entering && !p.coming && (on || wait <= S.soon)) { this.put(p, place.knot); this.reach(p); }
    if (slotsHaveWays(place)) {
      // At the theater those of the act that is on are there, and as many of those for the next one as would have come by now or have stayed for it.
      const Q = S.seats, h = DAY.secondsPerHour, to = next?.wait ?? Infinity, come = Math.min(1, Math.max(0, (Q.first * h - to) / (Q.first * h - Q.last))), all = Math.min(place.slots.length * (place.fill ?? 1), this.crowdFor(i) * S.more);
      if (on) this.seatFor(i, on.number, all);
      if (next && to < Q.first * h) this.seatFor(i, next.number, all * (1 - Q.again) * come + (on ? 0 : all * Q.again));
      return;
    }
    if (wait <= S.soon) this.seatFor(i, on ? on.number : next!.number, this.crowdFor(i) * (1 - wait / S.soon));
  }

  /** Puts people of a stage's zone in its audience at once, until so many are there for an act. */
  private seatFor(i: number, act: number, goal: number): void {
    const S = WANT.show, place = this.places[i]!, used = this.taken.get(i)!;
    let here = this.parties.reduce((n, p) => n + (p.place === place && p.show === act ? p.folk.length : 0), 0);
    for (let tries = 0; here + 1 <= goal && tries < S.tries * 8; tries++) {
      const list = this.cells[place.zone * KINDS + (tries % KINDS)]!, p = list[Math.floor(this.next() * list.length)];
      if (!p || p.doing === 'inside' || p.entering || p.coming || p.queued || p.place?.kind === 'stage' || here + p.folk.length > goal + 1) continue;
      const spots = this.together(place, used, p.folk.length);
      if (!spots) continue;
      this.letGo(p); this.setDoing(p, 'walk'); this.put(p, place.knot);
      this.head(p, i, spots); p.show = act; this.put(p, place.knot); this.reach(p);
      here += p.folk.length;
    }
  }

  /** The knot that somebody whom nobody sees may be put on to go on to a goal: where they come into view, or the goal itself when the whole way is out of sight. -1 when there is none. */
  private unseenBy(p: Party, goal: number): number {
    const at = p.doing === 'inside' ? p.place!.knot : p.knot, from = this.beforeSight(at, goal), to = from < 0 ? goal : from, { x, z } = this.walks.knots[to]!;
    return this.inSight(x, z) ? -1 : to;
  }

  /** Sets off for a place and keeps its spots there. */
  private head(p: Party, i: number, seats?: number[]): void {
    const place = this.places[i]!, was = p.doing, from = this.inOpen(p) ? p.place! : undefined, q = this.queues.get(i), used = this.taken.get(i), spots = seats ?? (used ? this.together(place, used, p.folk.length) : null);
    if (used && !spots) { this.stroll(p, place.zone); return; }
    this.letGo(p); this.setDoing(p, 'walk');
    p.through = false; p.place = place; p.goal = place.knot;
    if (q) { q.coming += p.folk.length; p.queued = true; } else if (used && spots) { for (const at of nearAdults(place.slots, spots, p.people)) { used[at]!++; p.spots.push(at); } if (place.kind === 'stage') { p.show = this.actFor(i); p.seen = 0; p.again = false; } }
    if (was === 'inside') { this.comeOut(p, from); return; }
    this.leg(p);
  }

  /** The number of the act that somebody comes for who sets off for a stage now. Whoever turns up at the theater well into an act takes a seat and waits there for the next one. */
  private actFor(i: number): number {
    const on = this.places[i]!.slots[0]?.ways ? actOn(i, this.clock) : null, after = on && on.since > WANT.show.seats.join * DAY.secondsPerHour ? nextAct(i, this.clock) : null;
    return after ? after.number : actAt(i, this.clock);
  }

  /** Free spots at a place for a whole party, close to each other. Null when there are none. */
  private together(place: Place, used: Uint8Array, many: number, start = this.next()): number[] | null {
    const { slots } = place, free = slots.flatMap((_, s) => (used[s] ? [] : [s])), from = Math.floor(start * (slots[0]?.ways ? Math.min(free.length, WANT.show.front) : free.length));
    if (free.length < many) return null;
    for (let k = 0; k < free.length; k++) {
      const a = slots[free[(from + k) % free.length]!]!, far = (s: number): number => Math.hypot(slots[s]!.x - a.x, slots[s]!.z - a.z), near = free.filter((s) => far(s) <= W.reach);
      // In the order of the place itself, so that whoever comes one after another in the party stands side by side.
      if (near.length >= many) return near.sort((s, t) => far(s) - far(t)).slice(0, many).sort((s, t) => s - t);
    }
    return null;
  }

  /** Walks to a knot somewhere in a zone. */
  private stroll(p: Party, zone: number, short = false): void {
    const all = this.goalsIn[zone]!, own = COME[zone] ? all.filter((k) => this.walks.kidKnots.has(k) === p.young) : all, list = own.length ? own : all, was = p.doing, out = p.place;
    let best = p.knot, least = Infinity;
    for (let t = 0; t < 4; t++) { const k = list[Math.floor(this.next() * list.length)]!, far = this.walks.farTo(k)[p.knot]!; if (far > 25 && far * (0.6 + this.next()) < least) { least = far; best = k; } }
    const at = this.walks.knots[best]!, from = short && this.inSight(at.x, at.z) ? this.shortWay(p, best) : -1;
    this.letGo(p); this.setDoing(p, 'walk');
    p.goal = best;
    if (was === 'inside' && out) { p.place = out; this.comeOut(p); p.place = null; } else { p.place = null; this.leg(p); if (from >= 0) this.follow(p, from, WANT.lively.every); }
  }

  /** Gives back whatever a party holds at a place: its spots, or its place in a line. */
  private letGo(p: Party): void {
    const { place } = p;
    if (p.rail) { p.rail = null; p.rising = false; }
    // Whoever stood and talked has no place, but a spot in the ring that they leave now.
    if (!place) { for (const f of p.folk) { this.own[f] = 0; this.route[f] = null; } return; }
    const i = this.indexOf.get(place)!, q = this.queues.get(i), used = this.taken.get(i);
    if (q && p.due) { p.due = false; q.due -= p.folk.length; }
    if (q && p.queued) { q.coming -= p.folk.length; p.queued = false; const at = q.line.indexOf(p); if (at >= 0) { q.line.splice(at, 1); this.closeUp(q); } }
    if (used && !p.rising) for (const s of p.spots) used[s]!--;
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
    next = this.anotherWay(p, next);
    const a = walks.knots[next]!;
    // From a spot off the way, such as a seat, straight on may lead through something that stands there. Then it is back to the way first.
    if (Math.hypot(here.x - x, here.z - z) > 2 && walks.ground.roomAlong([x, z], [a.x, a.z]) < CROWD.ground.body) { p.next = p.knot; this.go(p, here.x, here.z, x, z); return; }
    p.next = next;
    if (next === p.goal) { this.go(p, a.x, a.z, x, z); return; }
    // On the right hand side of the way, as far over as it is clear both on this piece and on the next.
    const after = walks.wayTo(p.goal)[next]!, room = Math.max(0, Math.min(walks.roomOf(p.knot, next), walks.roomOf(next, after)) - p.half * 0.7) * (this.gateKnots.has(next) ? p.lane * 1.8 - 0.85 : p.leaving ? p.lane * 1.25 - 0.3 : p.lane), b = walks.knots[after]!, dx = b.x - here.x, dz = b.z - here.z, long = Math.hypot(dx, dz) || 1;
    this.go(p, a.x - (dz / long) * room, a.z + (dx / long) * room, x, z);
  }

  /** A crowd that all takes the one shortest way looks like a heap: in the rain with its umbrellas up, and on any day where a whole street goes in between the same two stands. So each keeps to a side of its own, by its number, among the ways on from here that are hardly longer. */
  private anotherWay(p: Party, next: number): number {
    const { walks } = this, at = walks.knots[p.knot]!, to = walks.knots[next]!, far = walks.farTo(p.goal), here = far[p.knot]! + COVER.spread.detour, ways = walks.links[p.knot]!.filter((l) => l.to === next || (walks.through(l.to) && l.room > W.room && walks.knots[l.to]!.zone >= 0 && far[l.to]! < far[p.knot]! - COVER.spread.on && l.cost + far[l.to]! < here && !this.amongLines(walks.knots[l.to]!.x, walks.knots[l.to]!.z)));
    if (ways.length < 2) return next;
    // From the left of the straight way to the right of it.
    const long = Math.hypot(to.x - at.x, to.z - at.z) || 1, off = (k: number): number => ((walks.knots[k]!.z - at.z) * (to.x - at.x) - (walks.knots[k]!.x - at.x) * (to.z - at.z)) / long / (Math.hypot(walks.knots[k]!.x - at.x, walks.knots[k]!.z - at.z) || 1);
    return ways.sort((a, b) => off(a.to) - off(b.to) || a.to - b.to)[Math.floor(((p.id * 0.618034) % 1) * ways.length)]!.to;
  }

  /** Sends a party to the end of the line it is bound for. False when there is no clear way to it from here. */
  private toEnd(p: Party, q: Queue, x: number, z: number): boolean {
    const { ground } = this.walks, end = (mine: number): Slot => this.placeIn(q.place.slots, q.folk + q.due - mine + (p.half + 0.3) / GAP);
    let tail = end(p.due ? p.folk.length : 0), by: Slot | null = null;
    if (ground.roomAlong([x, z], [tail.x, tail.z]) <= Math.max(0.35, p.half)) {
      // Not in one straight piece: past the side of the head, and along the line to its end.
      by = this.besideHead(q.place, [x, z]);
      if (ground.roomAlong([x, z], [by.x, by.z]) <= 0.1 || ground.roomAlong([by.x, by.z], [tail.x, tail.z]) <= 0.2) return false;
    }
    const far = Math.hypot(tail.x - x, tail.z - z);
    // Between the line and a fence there is room for one at a time.
    if (by) { this.go(p, by.x, by.z, x, z); if (!p.via.length) p.file = ground.roomAlong([x, z], [by.x, by.z]) < p.half; p.next = -1; if (far < 1.5) return false; if (Math.hypot(by.x - x, by.z - z) > 0.5) return true; }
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
      const rows = this.rowsBy(fromX, fromZ, x, z, p.half + 2.5);
      if (rows.length) { const { ground } = this.walks; p.via = wayRound([fromX, fromZ], [x, z], rows, { half: p.half, long: (p.folk.length - 1) * W.behind }, (a, b) => ground.roomAlong(a, b) > 0.1); if (p.via.length > 1) { const first = p.via.shift()!; p.file = first.file; this.toward(p, first.at[0], first.at[1], fromX, fromZ); return; } p.via.length = 0; }
    }
    this.toward(p, x, z, fromX, fromZ);
  }

  /** The lines that may be in the way from one spot to another, with so much room to either side. */
  private rowsBy(fromX: number, fromZ: number, x: number, z: number, reach: number): Row[] {
    const c = W.round, rows: Row[] = [], a0 = Math.floor((Math.min(x, fromX) - reach) / c), a1 = Math.floor((Math.max(x, fromX) + reach) / c), b0 = Math.floor((Math.min(z, fromZ) - reach) / c), b1 = Math.floor((Math.max(z, fromZ) + reach) / c);
    let seen: Set<number> | null = null;
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const i of this.nearby!.get(a * 1000 + b) ?? []) {
      if (seen?.has(i)) continue;
      (seen ??= new Set()).add(i);
      const q = this.queues.get(i)!, row = q.folk > 1 ? this.rowAt(q) : null, h = q.place.at;
      // Too far off to matter: a line reaches no further from its head than it is long.
      if (row && Math.abs(h.x - (x + fromX) / 2) < Math.abs(x - fromX) / 2 + q.rowOf * 1.1 + reach && Math.abs(h.z - (z + fromZ) / 2) < Math.abs(z - fromZ) / 2 + q.rowOf * 1.1 + reach) rows.push(row);
    }
    return rows;
  }

  /** Lines grow and move up while people walk. Whoever has one in the way by now looks for another way round. */
  private lookAgain(): void {
    this.looked = (this.looked + 1) % 4;
    for (const p of this.parties) {
      if (p.doing !== 'walk' || p.aside || p.entering || p.coming || p.id % 4 !== this.looked || p.t1 <= this.now) continue;
      const [x, z] = this.spotOf(p);
      if (!this.inSight(x, z)) continue;
      const ends: Point[] = [[p.x1, p.z1], ...p.via.map((t) => t.at)], to = ends.at(-1)!, rows = this.rowsBy(x, z, to[0], to[1], p.half + 2.5);
      if (rows.length && ends.some((e, i) => rows.some((r) => runsInto(i ? ends[i - 1]! : [x, z], e, r, W.clear)))) this.go(p, to[0], to[1], x, z);
    }
  }

  /** A spot beside the head of a line, on the side of somebody who comes from there or on the other if that is not free. */
  private besideHead(place: Place, from: Point): Slot {
    const h = place.at, c = Math.cos(h.turn), s = Math.sin(h.turn), side = (from[0] - h.x) * c - (from[1] - h.z) * s >= 0 ? 1 : -1;
    for (const k of [side, -side]) { const x = h.x + c * k * W.beside, z = h.z - s * k * W.beside; if (this.walks.ground.roomAt(x, z) > 0.3) return { x, z, turn: h.turn }; }
    return h;
  }

  private toward(p: Party, x: number, z: number, fromX: number, fromZ: number): void {
    const long = Math.hypot(x - fromX, z - fromZ);
    p.side = p.drift = p.aside = 0; p.x0 = fromX; p.z0 = fromZ; p.x1 = x; p.z1 = z; p.t0 = Math.max(p.t1 < this.now - 5 ? this.now : p.t1, this.now - 5);
    if (p.t0 > this.now) p.t0 = this.now;
    p.t1 = p.t0 + Math.max(0.05, long / p.pace);
    if (long > 0.2) p.turn = Math.atan2(x - fromX, z - fromZ);
    p.fenced = this.inSight(fromX, fromZ) && this.fences.some((at) => nearestOn(at, [[fromX, fromZ], [x, z]]).distance < STYLE.rideReach / 2);
    // From the far side of a wide way into a narrow one they pass close by whatever stands at the corner, one behind another.
    p.file ||= p.fenced && this.walks.ground.roomAlong([fromX, fromZ], [x, z]) < 0.1;
  }

  /** Goes on to whatever comes after what a party has just finished. */
  private on(p: Party): void {
    if (p.doing === 'inside') { this.leave(p); return; }
    if (p.doing === 'stay') { if (this.staysOn(p) || this.rise(p)) return; this.finish(p); return; }
    if (p.doing === 'line') { p.t1 = this.now + 1e6; return; }
    if (p.entering) { p.entering = false; if (p.leaving) { this.gone(p, 'inside'); return; } this.setDoing(p, 'inside'); this.hold(p, between((STAY as Record<string, number[]>)[p.place!.kind]!, this.next()) * (p.through ? 0.04 : p.zone > 3 ? 1.3 : 1)); return; }
    if (p.via.length) { const { at: [x, z], file } = p.via.shift()!; const [fromX, fromZ] = this.spotOf(p); p.file = file; this.toward(p, x, z, fromX, fromZ); return; }
    p.file = false;
    if (p.aside) { this.watchFrom(p); return; }
    if (p.coming) { p.coming = false; this.leg(p); return; }
    p.knot = p.next < 0 ? p.knot : p.next;
    const at = this.walks.knots[p.knot]!;
    if (at.zone !== p.zone) this.setZone(p, at.zone);
    if (p.bound >= 0 && p.zone === p.bound) this.setBound(p, -1);
    // Whoever has stepped aside goes on where it is now, and not back to where it was.
    if (p.side) p.lane = Math.min(W.space.lane[1]!, Math.max(W.space.lane[0]!, p.lane + p.side / G_ROOM));
    if (p.knot === p.goal) { this.reach(p); return; }
    if (!this.skip(p)) this.leg(p);
  }

  /** Between zones, and on the way in and out, nobody out of sight wastes time on the road: they are put where they would come into view, or where they are going. True when that was done and the party has been seen to. */
  private skip(p: Party): boolean {
    const at = this.walks.knots[p.knot]!;
    // On a wide way somebody may be in sight with the middle of it out of sight.
    if ((p.bound < 0 && !p.leaving) || this.inSight(at.x, at.z) || this.inSight(...this.spotOf(p))) return false;
    if (p.through && p.bound >= 0) { const to = p.bound; p.through = false; this.setBound(p, -1); this.moveTo(p, to); return true; }
    const across = this.beforeSight(p.knot, p.goal), end = this.walks.knots[p.goal]!, from = across >= 0 && !this.inSight(end.x, end.z) && this.byAnotherWay() ? -1 : across;
    if (from < 0 && p.leaving) { this.gone(p, 'unseen'); return true; }
    const to = from >= 0 ? from : this.inSight(end.x, end.z) ? p.knot : this.unseenIn(p.bound, p.goal);
    if (to === p.knot) return false;
    this.tell(p, 'unseen'); this.put(p, to); this.watch?.(p.x0, p.z0, 'unseen', true);
    if (p.bound >= 0 && p.zone === p.bound) this.setBound(p, -1);
    if (p.knot === p.goal) this.reach(p); else { this.leg(p); this.follow(p, to); }
    return true;
  }

  /** Whoever is put on a knot out of sight sets off a little after the one before, so that they do not come into view in a heap. */
  private follow(p: Party, knot: number, every: number = W.follow, rest = 0): void {
    // On a busy way they come in a stream, and nobody waits long. Those who rest first come in an order of their own.
    let at = Math.max(this.now, (this.offAt.get(knot) ?? -Infinity) + every);
    if (at > this.now + W.stream) at = this.now + this.next() * W.stream; else if (!rest) this.offAt.set(knot, at);
    const wait = Math.max(rest, at - this.now);
    if (p.doing === 'walk' && wait > 0) { p.t0 += wait; p.t1 += wait; }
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
    if (!place) { if (p.done) { p.done = false; this.finish(p); } else this.talk(p); return; }
    const i = this.indexOf.get(place)!;
    if (!this.open(place) && !p.leaving && !this.showEnd(i)) { this.finish(p); return; }
    const q = this.queues.get(i);
    const gate = place.kind === 'exit' || place.kind === 'entry' || place.kind === 'ticket';
    if (q && !gate && !p.leaving && q.line.reduce((n, o) => n + o.folk.length, p.folk.length) > place.slots.length) { this.finish(p); return; }
    if (q && (gate || !p.leaving)) { this.setDoing(p, 'line'); if (p.due) { p.due = false; q.due -= p.folk.length; } q.line.push(p); for (const f of p.folk) this.lined[f] = 1; this.hold(p, 1e6); this.closeUp(q); if (q.line.length === 1) q.next = this.now + this.served(q, p); return; }
    if (place.inside) { this.goIn(p); return; }
    // Whoever has the seat of somebody who is still in it, and will be when they come to it, waits outside until it is free.
    if (place.kind === 'stage' && p.spots.some((s) => this.taken.get(i)![s]! > 1) && (this.hidden(p) || !this.freeInTime(p, place))) { this.hold(p, WANT.show.wait); return; }
    this.setDoing(p, 'stay'); p.busy = p.fed && place.kind === 'cover' ? 'eat' : BUSY[place.kind] ?? 'talk'; p.fed = false;
    // A party goes in round one end of a row, all together.
    const way = p.spots.reduce((n, s) => n + (place.slots[s]!.ways ? lengthOf(place.slots[s]!.ways![0]) - lengthOf(place.slots[s]!.ways![1]) : 0), 0) > 0 ? 1 : 0;
    let far = 0;
    p.folk.forEach((f, n) => { const s = place.slots[p.spots[n] ?? 0]!; this.stand(f, s); if (s.ways) { this.route[f] = s.ways[way]!; this.turnAt[f] = 0; far = Math.max(far, lengthOf(s.ways[way]!) + Math.hypot(s.ways[way]![0]![0] - p.x1, s.ways[way]![0]![1] - p.z1)); } });
    // Whoever is in place before an act stays to its end, and leaves some time after.
    const end = this.showEnd(i) && Math.max(this.showEnd(i), (endOf(i, p.show) - this.clock) * DAY.secondsPerHour);
    const stay = far / p.pace + between((STAY as Record<string, number[]>)[place.kind === 'look' && place.zone === 4 ? 'yard' : place.kind]!, this.next());
    if (end && place.slots[0]!.ways) { this.hold(p, this.seatedFor(p, i, end, far / p.pace)); return; }
    if (end) { const last = Math.max(far / p.pace + 12, end) + between(STAY.after, this.next()); this.hold(p, !this.playing(i) || p.show !== actAt(i, this.clock) ? last : Math.min(last, stay)); return; }
    this.hold(p, stay);
  }

  /** How long a party keeps its seats at the theater, with the walk to them: some stay on for the next act, a few leave before the end, and the rest go little by little after it. */
  private seatedFor(p: Party, i: number, end: number, walk: number): number {
    const S = WANT.show.seats, least = walk + S.least, part = this.next(), after = nextAct(i, endOf(i, p.show) - 1e-6);
    // Nobody sits through more than two acts.
    p.again = p.seen < 1 && after !== null && after.number === p.show + 1 && part < S.again;
    return Math.max(least, part >= S.again && part < S.again + S.leave ? end - this.next() * S.out * DAY.secondsPerHour : end + between(S.after, this.next()));
  }

  /** Keeps its seats for the next act when the one it came for is over. False when it does not. */
  private staysOn(p: Party): boolean {
    const { place } = p;
    if (!p.again || !place) return false;
    const i = this.indexOf.get(place)!, next = p.show + 1, end = (endOf(i, next) - this.clock) * DAY.secondsPerHour;
    p.again = false;
    if (this.hour!.closed[place.zone] || this.hour!.storm || end <= 0) return false;
    p.show = next; p.seen++;
    this.hold(p, this.seatedFor(p, i, end, 0));
    return true;
  }

  /** True when those who sit in a party's seats now will have left them before it can be there. */
  private freeInTime(p: Party, place: Place): boolean {
    return p.spots.every((s) => { const come = this.now + Math.min(...(place.slots[s]!.ways ?? [[]]).map(lengthOf)) / p.pace - WANT.show.seats.room; return this.parties.every((o) => o === p || o.place !== place || o.rising || !o.spots.includes(s) || (o.doing === 'stay' && !o.again && o.t1 < come)); });
  }

  /** Gets up from between the benches and goes out round the end of the row, or leaves a ride by the way out of its fence. False when there is nothing to go round, or nobody to see it. */
  private rise(p: Party): boolean {
    const { place, rail } = p, ring = rail?.ring, ways = place && p.spots.length ? place.slots[p.spots[0]!]!.ways : undefined;
    if (p.rising) {
      // From the end of the row, or from outside the fence, it goes back to the way it came by, and on from there.
      const [x, z] = this.route[p.folk[0]!]?.at(-1) ?? [p.x1, p.z1], back = rail ? rail.knot : place!.knot;
      this.letGo(p); p.rising = false; this.setDoing(p, 'walk'); p.knot = p.next = p.goal = back; p.done = true;
      this.toward(p, this.walks.knots[back]!.x, this.walks.knots[back]!.z, x, z);
      return true;
    }
    if (!(ways || ring) || this.hidden(p)) return false;
    let far = 0;
    const way = p.spots.reduce((n, s) => n + lengthOf(place!.slots[s]!.ways![0]) - lengthOf(place!.slots[s]!.ways![1]), 0) > 0 ? 1 : 0;
    p.folk.forEach((f, n) => { const out = ring ? leaving(ring, [this.tx[f]!, this.tz[f]!], n, p.folk.length) : [...place!.slots[p.spots[n] ?? 0]!.ways![way]!].reverse(), [x, z] = out.at(-1)!; this.route[f] = out; this.turnAt[f] = 0; this.stand(f, { x, z, turn: this.th[f]! }); far = Math.max(far, lengthOf(out)); });
    // Their seats are free as soon as they are up.
    const used = this.taken.get(this.indexOf.get(place!)!)!;
    for (const s of p.spots) used[s]!--;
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
    this.toward(p, s.x + Math.sin(s.turn) * INSIDE, s.z + Math.cos(s.turn) * INSIDE, x, z);
    p.entering = true;
  }

  /** Comes out through the door of the place a party is in, or of the one that it is told. */
  private comeOut(p: Party, out?: Place): void {
    const place = out ? out : p.place!.inside ? p.place! : this.places[this.nearest(p.knot)]!, s = place.rail?.out ?? place.at;
    p.knot = p.next = place.rail?.knot ?? place.knot;
    p.x0 = p.x1 = s.x + Math.sin(s.turn) * INSIDE; p.z0 = p.z1 = s.z + Math.cos(s.turn) * INSIDE; p.t0 = p.t1 = this.now;
    this.toward(p, s.x, s.z, p.x0, p.z0);
    p.coming = true; p.entering = false;
  }

  private nearest(knot: number): number { return this.places.findIndex((p) => p.inside && p.knot === knot); }

  /** Has been indoors long enough. */
  private leave(p: Party): void {
    if (this.wanted.zones[p.zone]!.every((n) => n < 0.5) && this.lacking(p.kind) < 0) { if (!this.inOpen(p) || !this.goHome(p)) this.gone(p, 'inside'); return; }
    this.finish(p);
  }

  /** Stands about for a while: a rest at the side of the way, or a chat, everybody turned to each other. */
  private talk(p: Party): void {
    // In the rain nobody stops to do that beside a cover: they go under it, or on when it is full.
    if (this.hour?.sky === 'rain') { const i = this.coverFor(p); if (i >= 0) { this.head(p, i); return; } const was = p.goal; if (this.besideCover(p)) { this.stroll(p, p.zone); if (p.goal !== was) return; } }
    this.setDoing(p, 'stay'); p.busy = 'talk';
    const at = this.walks.knots[p.knot]!, room = Math.max(0, Math.min(1.1, this.walks.links[p.knot]!.reduce((n, l) => (this.walks.through(l.to) ? Math.max(n, l.room) : n), 0))) * 0.6, side = this.next() * TAU;
    this.ring(p, at.x + Math.sin(side) * room, at.z + Math.cos(side) * room);
    this.hold(p, between(STAY.talk, this.next()));
  }

  /** A long way to another zone in plain sight goes through a building: in at a door near by, and out again near where the party is wanted. True when it set off for one. */
  private byDoor(p: Party, to: number): boolean {
    const [x, z] = this.spotOf(p);
    if (to === p.zone || !this.inSight(x, z)) return false;
    const far = this.farFrom(p.knot, to), near = far > W.far ? this.nearDoor(p.knot, far * 0.6) : -1;
    if (near < 0 || this.soonGone(p.knot, this.goalsIn[to]![0] ?? p.knot, this.places[near]!.knot)) return false;
    this.head(p, near);
    p.through = true;
    return true;
  }

  /** True in the rain for most of those whom nobody sees and whose way leads through the picture: they take another way round it. Or the street that the camera is on would be full of people who only cross it. */
  private byAnotherWay(): boolean { return this.hour?.sky === 'rain' && this.next() >= COVER.spread.through; }

  /** True in the rain when somebody on the way to a goal is out of sight sooner than they would be at a door. Then they need no door, and do not all press toward the one that is nearest. */
  private soonGone(from: number, goal: number, door: number): boolean {
    if (this.hour?.sky !== 'rain') return false;
    const way = this.walks.wayTo(goal), { knots } = this.walks, most = this.metresTo(from, door);
    let long = 0;
    for (let k = from; k !== goal && long < most; ) { const to = way[k]!; if (to < 0) return false; long += Math.hypot(knots[to]!.x - knots[k]!.x, knots[to]!.z - knots[k]!.z); k = to; if (!this.inSight(knots[k]!.x, knots[k]!.z)) return true; }
    return false;
  }

  /** About how far it is from a knot to a zone. */
  private farFrom(knot: number, zone: number): number { const list = this.goalsIn[zone]!; return list.length ? this.walks.farTo(list[Math.floor(this.next() * list.length)]!)[knot]! : Infinity; }

  /** Stays where it is for some seconds. */
  private hold(p: Party, seconds: number): void { if (p.side) { [p.x1, p.z1] = this.spotOf({ ...p, t0: 0, t1: 0 }); p.side = 0; } p.x0 = p.x1; p.z0 = p.z1; p.t0 = this.now; p.t1 = this.now + seconds; }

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
    if (to !== p.zone && p.doing === 'inside' && !this.inOpen(p) && this.farFrom(p.knot, to) > W.far * 0.6) { this.setBound(p, -1); this.moveTo(p, to); return; }
    this.choose(p, to);
  }

  // ---- Lines ----

  /** How long the line at each place should be, from the simulation's waits. */
  private setLines(): void {
    const { waits } = this.hour!, per = L.perMinute as Record<string, number>, usual = L.usual as Record<string, number>;
    this.gaps.forEach((g) => { g.stand = g.ride = g.lift = g.restroom = g.service = 0; });
    for (const q of this.queues.values()) { const { kind, sort, zone } = q.place, minutes = q.minutes = kind === 'stand' ? waits.food[0]![sort]! : kind === 'ride' ? waits.rides[sort]! : kind === 'lift' ? waits.lift : kind === 'restroom' ? waits.restrooms[zone]! : 0; q.most = Math.min(q.place.slots.length, usual[kind]! * this.moodFor(kind, sort) * (kind === 'stand' ? Math.min(2.4, Math.max(0.7, this.hour!.appetite[sort]!)) : 1) + minutes * (per[kind] ?? 0)); if (minutes > 4 && this.open(q.place)) this.gaps[zone]![kind as keyof Gaps] += Math.max(0, q.most * L.ahead - q.coming); }
  }

  /** How much shorter or longer the weather makes a usual line outdoors: by as much as the simulation says people want what is at its head. */
  private moodFor(kind: PlaceKind, sort: number): number { const { sky, mood } = this.hour!; return !sky || !mood ? 1 : kind === 'stand' ? mood.food[sort]! : kind === 'ride' || kind === 'lift' ? mood.ride : 1; }

  /** How long the head of a line takes, so that somebody who joins its end waits as long as the simulation says. */
  private served(q: Queue, p: Party): number { if (q.place.kind === 'entry' || q.place.kind === 'exit' || q.place.kind === 'ticket') return p.folk.length * (q.place.kind === 'ticket' ? L.gate.ticket : L.gate.pass) * (0.9 + 0.2 * this.next()); return p.folk.length * (q.minutes > 4 ? (q.minutes * L.minute) / Math.max(5, q.line.reduce((n, o) => n + o.folk.length, 0)) : q.lively ? L.slow * Math.min(WANT.lively.load, Math.max(1, q.most / Math.max(1, q.line.reduce((n, o) => n + o.folk.length, 0)))) : L.slow) * (0.7 + 0.6 * this.next()); }

  /** A spot along a line, counted in places from its head. Beyond the end it goes on straight. */
  private placeIn(slots: readonly Slot[], at: number): Slot {
    const i = Math.min(slots.length - 1, Math.max(0, Math.floor(at))), a = slots[i]!, t = at - i;
    if (t < 1e-6) return a;
    const b = slots[i + 1], c = slots[Math.max(0, i - 1)]!, dx = b ? b.x - a.x : a.x - c.x, dz = b ? b.z - a.z : a.z - c.z;
    return { x: a.x + dx * t, z: a.z + dz * t, turn: b ? b.turn : a.turn };
  }

  /** How far it is from the place in a line that somebody comes to next to the one they leave. Over a gap it is further. */
  private apartAt(slots: readonly Slot[], at: number): number { const i = Math.min(slots.length - 1, Math.max(1, Math.ceil(at - 1e-6))), a = slots[i], b = slots[i - 1]; return a && b && at <= slots.length - 1 ? Math.max(GAP * 0.5, Math.hypot(a.x - b.x, a.z - b.z)) : GAP; }

  /**
   * The place in a line that somebody can take now: their own, or right behind whoever is ahead for as long as those have not moved up. Whoever is out of view
   * counts as moved up as far as those ahead of them let them. For a still picture (`moved`) everybody has moved up.
   */
  private behind(f: number, moved = false): number { const a = this.ahead[f]!; return a < 0 ? this.goes[f]! : Math.max(this.goes[f]!, (!moved && this.shown[a] && this.lined[a] ? this.spot[a]! : this.behind(a, moved)) + 1); }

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
      p.t0 = p.t1 = this.now; p.side = 0;
      for (const f of p.folk) this.lined[f] = 0;
      if (!this.open(place)) { p.place = null; for (const f of p.folk) this.own[f] = 0; this.finish(p); continue; }
      if (place.kind === 'entry' || place.kind === 'exit' || place.kind === 'ticket') { this.passGate(p, place); continue; }
      if (place.inside) { this.goIn(p); continue; }
      p.place = null; this.setDoing(p, 'stay'); p.busy = BUSY[place.kind] ?? 'talk';
      const s = place.slots[0]!, at = this.walks.knots[place.knot]!;
      const over = (this.next() - 0.5) * 7, ring = place.rail?.ring;
      if (ring) p.folk.forEach((f, i) => {
        // Riders go in by the one opening of the fence, stand together inside it, and go out by the other.
        const { at: spot, way } = boarding(ring, [s.x, s.z], over / 7 + 0.5, i, p.folk.length, this.next());
        this.stand(f, { ...spot, turn: spot.turn + (this.next() - 0.5) }); this.route[f] = way; this.turnAt[f] = 0;
      }); else if (place.kind === 'ride' || place.kind === 'lift') p.folk.forEach((f, i) => {
        // Riders wait on the ride's own ground, a party together.
        const side = over + i * 0.7, deep = 0.9 + this.next() * 0.7;
        this.stand(f, { x: s.x + Math.sin(s.turn) * deep + Math.cos(s.turn) * side, z: s.z + Math.cos(s.turn) * deep - Math.sin(s.turn) * side, turn: s.turn + (this.next() - 0.5) });
      }); else this.aside(p, s);
      // From where they stand now, and not from the head of the line, they go on.
      const by = ring ? place.rail!.out : place.kind === 'ride' || place.kind === 'lift' ? this.besideHead(place, [s.x + Math.cos(s.turn) * over, s.z - Math.sin(s.turn) * over]) : p.folk.length ? { x: p.folk.reduce((n, f) => n + this.tx[f]!, 0) / p.folk.length, z: p.folk.reduce((n, f) => n + this.tz[f]!, 0) / p.folk.length } : at;
      p.x1 = by.x; p.z1 = by.z;
      if (ring) { p.rail = place.rail!; p.knot = p.rail.knot; }
      this.hold(p, between((STAY as Record<string, number[]>)[place.kind]!, this.next()));
    }
  }

  /** Goes on from the head of a line at the main gate: from the ticket window to the line of the opening beside it, and from there through the gate. */
  private passGate(p: Party, place: Place): void {
    const at = this.walks.knots[place.knot]!, i = this.indexOf.get(place)!, to = p.bound >= 0 ? p.bound : 0;
    for (const f of p.folk) this.own[f] = 0;
    this.setDoing(p, 'walk'); p.place = null;
    p.knot = place.knot; p.next = -1; p.side = 0; p.x0 = p.x1 = at.x; p.z0 = p.z1 = at.z; p.t0 = p.t1 = this.now;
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

  // ---- The parade ----

  /**
   * Keeps the brick clear for the parade. Whoever is on it, or about to cross it, where the parade is or soon will be goes to the nearest free spot at its edge and watches,
   * and so do some of those who stroll near by. They go on to where they were going once it is past, so no line and no zone has anybody more or less for it. `now` puts them there at once, for a clock that has jumped.
   */
  private makeWay(now = false): void {
    const { parade } = this, G = PARADE.guests, { ground } = this.walks;
    if (!parade && !this.watching) return;
    const watchers: { at: number; side: number; half: number }[] = [], ask: { p: Party; at: number; side: number }[] = [];
    this.watching = false;
    for (const p of this.parties) {
      if (p.doing === 'inside' || p.entering || p.coming || p.rising) continue;
      // Out of its way again, a few at a time.
      if (!parade) { if (p.aside) this.goOn(p); continue; }
      const [x, z] = this.spotOf(p), { at, side } = onStreet(parade.street, x, z), tail = parade.head - parade.long - G.behind, late = ((p.id * 0.618034) % 1) * G.late;
      if (p.aside) { if (p.aside > 1 && at < tail - late) this.goOn(p); else { this.watching = true; const to = onStreet(parade.street, p.x1, p.z1); watchers.push({ ...to, half: p.half }); } continue; }
      if (at < Math.max(-G.behind, tail) || at > Math.min(parade.street.long + G.behind, parade.head + G.ahead) || Math.abs(side) > G.near) continue;
      // Whoever has a spot of their own away from the brick keeps it, and whoever walks is asked where they will be in a moment.
      const walks = p.doing === 'walk', on = walks && p.t0 <= this.now ? p.pace * G.look : 0, ahead = side + on * (Math.sin(p.turn) * parade.street.along[1] - Math.cos(p.turn) * parade.street.along[0]), clear = G.clear + p.half;
      const blocks = Math.abs(side) < clear || Math.abs(ahead) < clear || side * ahead < 0;
      if (blocks ? walks || (p.doing === 'stay' && !p.place) : (walks || p.busy === 'talk') && p.doing !== 'line' && !p.place && !p.leaving && p.bound < 0 && (p.id * 0.754877) % 1 < G.share) ask.push({ p, at, side });
    }
    for (const { p, at, side } of ask) {
      const [x, z] = this.spotOf(p), must = Math.abs(side) < G.clear + p.half, c = parade!.street.along, spots = kerbsBy(parade!.street, at, side || p.half);
      // First a spot with room for all of them, over the brick only for whoever is on it and is across long before the parade. Where the edge is full, whoever is on the brick stands closer to others, and if need be wherever there is ground.
      const good = (k: (typeof spots)[number], squeeze: number): boolean => (k.side * side > 0 || (must && at - parade!.head > (k.far / p.pace) * parade!.pace + G.behind)) && !watchers.some((w) => Math.abs(w.side - k.side) < G.deep - squeeze * 0.3 && Math.abs(w.at - k.at) < (w.half + p.half) * (1 - squeeze * 0.5) + G.gap)
        && !(squeeze ? [0] : [-1, 0, 1]).some((e) => ground.roomAt(k.x + c[0] * e * p.half * 0.8, k.z + c[1] * e * p.half * 0.8) < G.room) && !this.amongLines(k.x, k.z) && (now || ground.roomAlong([x, z], [k.x, k.z]) > 0.05);
      const spot = spots.find((k) => good(k, 0)) ?? (must ? spots.find((k) => good(k, 1)) ?? spots.find((k) => ground.roomAt(k.x, k.z) > 0.1 && k.side * side >= 0) : undefined);
      if (!spot) continue;
      if (p.doing === 'stay') { this.letGo(p); this.setDoing(p, 'walk'); }
      p.t1 = Math.min(p.t1, this.now);
      if (now) { p.via.length = 0; p.x0 = p.x1 = spot.x; p.z0 = p.z1 = spot.z; p.side = 0; } else this.go(p, spot.x, spot.z, x, z);
      p.view = spot.turn; p.aside = 1; this.watching = true;
      if (now) this.watchFrom(p);
      watchers.push({ ...spot, half: p.half });
    }
  }

  /** Stands at the edge of the brick, looking over it, until the parade is past. */
  private watchFrom(p: Party): void { this.hold(p, 1e6); p.turn = p.view; p.aside = 2; }

  /** Goes on from the edge of the brick to where it was going before. */
  private goOn(p: Party): void { p.aside = 0; p.t1 = this.now; this.leg(p); }

  // ---- What is drawn ----

  /** Works out where every figure in the picture is, and writes it down for whoever draws them. `near` is false from far off, where nobody can see people step round each other. */
  show(seen: Seen, still = false): Figures {
    const { figures: out, now } = this, dt = Math.min(1.5, Math.max(0, now - this.drawnAt)), near = seen.height < W.avoid && !still, { pose, move } = out, first = this.drawnAt === 0, raining = this.hour?.sky === 'rain';
    this.drawnAt = now;
    let n = 0;
    this.lining = false;
    if (near && dt > 0) { this.spaced += dt; if (this.spaced >= W.space.every || first) { this.keepApart(seen, this.spaced); this.spaced = 0; } }
    for (const p of this.parties) {
      const hall = this.inOpen(p) ? this.within!.at(p, now) : null;
      if (hall) p.turn = hall.turn; else if (p.doing === 'inside') { for (const f of p.folk) this.shown[f] = 0; continue; }
      if (near && p.doing === 'walk') {
        p.side += p.drift * dt;
        const wait = Math.min((1 - p.keep) * dt, now - p.t0);
        if (wait > 0) { p.t0 += wait; p.t1 += wait; }
      }
      const t = p.t1 > p.t0 ? Math.min(1, Math.max(0, (now - p.t0) / (p.t1 - p.t0))) : 1, cx = hall?.x ?? p.x0 + (p.x1 - p.x0) * t - (p.side && Math.cos(p.turn) * p.side), cz = hall?.z ?? p.z0 + (p.z1 - p.z0) * t + (p.side && Math.sin(p.turn) * p.side);
      const apart = p.doing !== 'walk';
      if (!inView(seen, { x: cx, z: cz }, apart ? W.edge + 22 : W.edge)) { for (const f of p.folk) this.shown[f] = 0; continue; }
      const walking = p.doing === 'walk' && p.aside < 2, s = Math.sin(p.turn), c = Math.cos(p.turn), room = walking && p.half > 0.3 && p.next >= 0 && p.knot !== p.next ? Math.min(1, (this.walks.roomOf(p.knot, p.next) + 0.45) / p.half) : 1, line = p.doing === 'line' && p.place ? this.stepOf(p.place) : null, slots = line ? p.place!.slots : null, bowl = p.doing === 'stay' && p.place?.deck && p.place.slots[0]!.ways ? p.place.deck : null;
      // Where the way is too tight to walk side by side they go one behind another.
      const file = room < W.abreast || p.file, tight = file ? 0 : room, act = p.doing === 'line' ? LINE : p.doing === 'stay' ? ACTS.indexOf(p.busy === 'stage' && !this.playing(this.indexOf.get(p.place!) ?? -1) ? 'interval' : p.busy) : p.aside > 1 ? WATCH : hall ? LOOKS : PAUSE;
      let behind = 0;
      for (let m = 0; m < p.folk.length; m++) {
        const f = p.folk[m]!, who = p.people[m]!, own = this.own[f] === 1;
        const back = file ? -m * W.behind : who.ahead, way = own ? this.route[f]! : null;
        let gx = own ? this.tx[f]! : cx - c * who.right * tight + s * back, gz = own ? this.tz[f]! : cz + s * who.right * tight + c * back;
        // Whoever is behind at the start of a piece waits at the corner when straight back from it is the fence of a ride.
        if (walking && p.fenced && !own && back < 0 && -back > Math.hypot(cx - p.x0, cz - p.z0) && this.walks.ground.roomAt(gx, gz) < CROWD.ground.body) { gx = p.x0; gz = p.z0; }
        if (apart && !inView(seen, { x: gx, z: gz }, W.edge)) { this.shown[f] = 0; continue; }
        let x = this.x[f]!, z = this.z[f]!, h = this.h[f]!, y = this.y[f]!, speed = 0;
        const fresh = !this.shown[f] || first || still;
        let lined = 0, turnTo = this.th[f]!;
        if (line && slots && this.lined[f]) {
          // In a line everybody keeps behind whoever is ahead, and goes no further than their own place.
          const goes = this.behind(f, still);
          // Whoever still walks up takes the place in mind that will be theirs, for those behind.
          if (this.lined[f] === 1) this.spot[f] = goes;
          if (fresh) { this.spot[f] = goes; this.lined[f] = 2; this.wake[f] = 0; } else if (this.lined[f] === 2 && this.spot[f]! > goes && now >= this.wake[f]!) this.spot[f] = Math.max(goes, this.spot[f]! - (Math.min(line.pace, p.pace) * dt) / this.apartAt(slots, this.spot[f]!));
          const at = this.placeIn(slots, this.lined[f] === 2 ? this.spot[f]! : goes);
          gx = at.x; gz = at.z; turnTo = at.turn; lined = this.lined[f]!;
          if (lined === 1 && dt > 0 && Math.hypot(gx - x, gz - z) < 0.04) { this.lined[f] = 2; this.spot[f] = goes; }
        } else if (way && !fresh) { while (this.turnAt[f]! < way.length && Math.hypot(way[this.turnAt[f]!]![0] - x, way[this.turnAt[f]!]![1] - z) < W.turnAt) this.turnAt[f]!++; const next = way[this.turnAt[f]!]; if (next) { gx = next[0]; gz = next[1]; } }
        const round = near && !fresh && !(own && way) ? this.round[f] : null;
        if (round) { while (round.length && Math.hypot(round[0]!.at[0] - x, round[0]!.at[1] - z) < W.turnAt) round.shift(); if (round.length) { gx = round[0]!.at[0]; gz = round[0]!.at[1]; behind = W.stay + 1; } else this.round[f] = null; }
        this.old[n * 2] = fresh ? NaN : x; this.old[n * 2 + 1] = z;
        if (fresh) {
          // Just come into view: it is where it should be, in the middle of whatever it does.
          this.round[f] = null; x = gx; z = gz; h = own ? turnTo : p.turn; if (way) this.turnAt[f] = way.length; y = own ? this.ty[f]! : 0; this.shown[f] = 1; this.settled[f] = own ? 0.98 : 0;
          speed = (walking || hall?.walks) && !own ? p.pace : 0;
          this.swing[f] = speed > 0 ? strideOf(speed, who) : 0;
        } else if (dt > 0) {
          const dx = gx - x, dz = gz - z, d = Math.sqrt(dx * dx + dz * dz); if (!round && walking && !own) behind = Math.max(behind, d); const step = d < 1e-4 ? 0 : lined === 2 ? d : Math.min(d, p.pace * (lined || way ? 1 : W.catch) * dt);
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
        this.y[f] = y; out.seat[n] = y; out.floor[n] = bowl ? floorAt((x - bowl.x) * Math.cos(bowl.turn) - (z - bowl.z) * Math.sin(bowl.turn), (x - bowl.x) * Math.sin(bowl.turn) + (z - bowl.z) * Math.cos(bowl.turn)) : 0; out.brolly[n] = raining && !(p.doing === 'stay' && p.place?.dry) ? this.brolly[f]! : 0; out.pace[n] = lined === 2 ? Math.min(line!.pace, p.pace) : p.pace; out.many[n] = p.folk.length; if (dt > 0 || fresh) this.going[f] = speed;
        out.act[n] = this.going[f]! > 0 ? WALKS : act;
        this.x[f] = x; this.z[f] = z; this.h[f] = h; this.party[f] = p.id; this.partyOf[f] = p; if (lined === 2) this.lining = true;
        const k = n * 4;
        pose[k] = x; pose[k + 1] = z; pose[k + 2] = h; pose[k + 3] = f; move[k] = speed; move[k + 3] = f;
        n++;
      }
      // A party waits for those of its own who have fallen behind, though not for ever.
      if (walking && near && dt > 0) { if (behind > W.stay && p.t1 > now && p.stayed >= 0) { const wait = Math.min(dt, now - p.t0); if (wait > 0) { p.t0 += wait; p.t1 += wait; } p.stayed += dt; if (p.stayed > W.patience) p.stayed = -W.patience; } else p.stayed = p.stayed < 0 ? Math.min(0, p.stayed + dt) : Math.max(0, p.stayed - dt); }
    }
    if (near && n > 1) this.stepRound(n, first ? Math.min(dt, W.fresh) : dt);
    // How fast each really went, with every step aside.
    if (dt > 0 || still) for (let i = 0; i < n; i++) { const f = pose[i * 4 + 3]!, x = this.old[i * 2]!, dx = this.x[f]! - x, dz = this.z[f]! - this.old[i * 2 + 1]!; this.went[f] = Number.isNaN(x) ? move[i * 4]! : Math.sqrt(dx * dx + dz * dz) / dt; }
    for (let i = 0; i < n; i++) out.speed[i] = this.going[pose[i * 4 + 3]!]! > 0 ? this.went[pose[i * 4 + 3]!]! : 0;
    this.stride(n, dt, still);
    out.count = n;
    return out;
  }

  /** People who come too close make room for each other. Whoever stands is left alone, and those who walk go round, to the right. */
  private stepRound(n: number, dt: number): void {
    const { heads, after, x, z, h, lined, party, beside } = this, { pose, move } = this.figures, size = 1.1, near = W.near, far = near + W.ahead, bin = (a: number, b: number): number => ((Math.imul(a, 73) ^ Math.imul(b, 151)) & 4095);
    heads.fill(-1);
    for (let i = 0; i < n; i++) { const f = pose[i * 4 + 3]!, k = bin(Math.floor(x[f]! / size), Math.floor(z[f]! / size)); after[i] = heads[k]!; heads[k] = i; }
    const most = W.push * dt;
    for (let i = 0; i < n; i++) {
      if (move[i * 4]! <= 0) continue;
      const f = pose[i * 4 + 3]!;
      // Those in a line and those between benches keep to their way.
      if (lined[f] === 2 || (this.own[f] && this.route[f])) continue;
      const px = x[f]!, pz = z[f]!, s = Math.sin(h[f]!), c = Math.cos(h[f]!), mine = party[f]!;
      let ax = 0, az = 0, by = 0;
      const a = Math.floor(px / size), b = Math.floor(pz / size);
      for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) for (let j = heads[bin(u, v)]!; j >= 0; j = after[j]!) {
        if (j === i) continue;
        const g = pose[j * 4 + 3]!, dx = px - x[g]!, dz = pz - z[g]!, q = dx * dx + dz * dz;
        if (q > 2.9) continue;
        if (lined[g] === 2 && by < beside.length) beside[by++] = g;
        if (q >= far * far || party[g] === mine) continue;
        const d = Math.sqrt(q);
        if (d < near && d > 1e-4) { const w = (near - d) / near / d; ax += dx * w; az += dz * w; }
        // Somebody straight ahead: a step to the right in good time.
        const on = -(dx * s + dz * c), off = -(dx * -c + dz * s);
        if (on > 0.1 && off < 0.42 && off > -0.42) { const w = (0.8 * (1 - on / far)) * (off > 0.12 ? -1 : 1); ax += -c * w; az += s * w; }
      }
      const d = Math.sqrt(ax * ax + az * az);
      // On a tight way by a fence or a kerb nobody is pushed over it.
      if (d > 0) { const k = Math.min(1, d) * most / d, u = px + ax * k, v = pz + az * k; if (!this.partyOf[f]!.fenced || this.walks.ground.roomAt(u, v) > 0) { x[f] = u; z[f] = v; } }
      if (by || (this.lining && dt > 0.4)) this.keepOff(f, i, by, dt > 0.4 ? bin : null);
    }
  }

  /** Nobody steps between two people who stand next to each other in a line. Whoever is stopped by one that has come between them and where they go walks round it. By is how many who stand in lines were found near, and after a long step bin helps to find those on the way. */
  private keepOff(f: number, i: number, by: number, bin: ((a: number, b: number) => number) | null): void {
    const { heads, after, x, z, old, lined, ahead, pairs, beside } = this, { pose } = this.figures, size = 1.1, fromX = old[i * 2]!, fromZ = old[i * 2 + 1]!, me = this.party[f]!;
    if (Number.isNaN(fromX)) return;
    if (bin) {
      const dx = x[f]! - fromX, dz = z[f]! - fromZ, parts = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / size));
      by = 0;
      for (let k = 0; k <= parts; k++) { const a = Math.floor((fromX + (dx * k) / parts) / size), b = Math.floor((fromZ + (dz * k) / parts) / size); for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) for (let j: number = heads[bin(u, v)]!; j >= 0; j = after[j]!) { const g = pose[j * 4 + 3]!; if (lined[g] === 2 && by < beside.length) beside[by++] = g; } }
    }
    let many = 0;
    for (let k = 0; k < by; k++) {
      const g = beside[k]!, o = ahead[g]!;
      // Its own party is no line to it.
      if (o < 0 || lined[o] !== 2 || (this.party[g] === me && this.party[o] === me)) continue;
      const dx = x[g]! - x[o]!, dz = z[g]! - z[o]!;
      if (dx * dx + dz * dz > GAP * GAP * 2.56) continue;
      pairs[many * 4] = x[g]!; pairs[many * 4 + 1] = z[g]!; pairs[many * 4 + 2] = x[o]!; pairs[many * 4 + 3] = z[o]!; many++;
    }
    if (!many) return;
    const kept = keepOut([fromX, fromZ], [x[f]!, z[f]!], pairs, many, lined[f] === 1 ? W.clear * 0.6 : W.clear);
    if (!kept) return;
    x[f] = kept[0]; z[f] = kept[1];
    if (this.now < this.tried[f]!) return;
    // Which way it means to go is where it stands or its party is.
    this.tried[f] = this.now + W.again;
    const p = this.partyOf[f]!, own = this.own[f] === 1, [cx, cz] = own ? [this.tx[f]!, this.tz[f]!] : this.spotOf(p), rows = this.rowsBy(fromX, fromZ, cx, cz, 1.5), { ground } = this.walks;
    if (!rows.some((r) => runsInto(kept, [cx, cz], r, 0.05))) return;
    const way = wayRound(kept, [cx, cz], rows, { half: 0, long: 0 }, (a, b) => ground.roomAlong(a, b) > 0.05);
    if (way.length > 1) { way.pop(); this.round[f] = way; }
  }

  /** Has parties that walk in sight see to their distance, a few times a second: which way each steps aside for the others, and how much it slows down behind somebody. */
  private keepApart(seen: Seen, dt: number): void {
    const { movers, patches } = this, S = W.space, ease: Ease = { side: 0, keep: 1 }, { ground } = this.walks;
    let many = 0;
    for (const list of patches.values()) list.length = 0;
    for (const p of this.parties) {
      p.drift = 0; p.keep = 1;
      if ((p.doing !== 'walk' && p.doing !== 'stay') || p.entering || p.coming || p.t0 > this.now || (p.doing === 'stay' && p.busy !== 'talk' && p.busy !== 'eat')) continue;
      const [x, z] = this.spotOf(p);
      if (!inView(seen, { x, z }, W.edge)) continue;
      const k = Math.floor(x / LOOK) * 4096 + Math.floor(z / LOOK), list = patches.get(k), m = (movers[many] ??= { x: 0, z: 0, s: 0, c: 0, pace: 0, half: 0, back: 0, id: 0, party: p });
      if (list) list.push(many); else patches.set(k, [many]);
      many++;
      m.x = x; m.z = z; m.s = Math.sin(p.turn); m.c = Math.cos(p.turn); m.pace = p.doing === 'walk' && p.aside < 2 ? p.pace : 0; m.half = p.file ? 0.3 : p.half; m.back = p.file ? (p.folk.length - 1) * W.behind : p.folk.length > 3 ? CROWD.party.behind : 0; m.id = p.id; m.party = p;
    }
    if (patches.size > 4000) patches.clear();
    for (let i = 0; i < many; i++) {
      const m = movers[i]!, p = m.party;
      if (m.pace <= 0) continue;
      ease.side = 0; ease.keep = 1;
      const a = Math.floor(m.x / LOOK), b = Math.floor(m.z / LOOK);
      for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) { const list = patches.get(u * 4096 + v); if (list) for (let j = 0; j < list.length; j++) if (list[j] !== i) easeFor(m, movers[list[j]!]!, ease); }
      // Through a gap in a line, and round its end, they keep to the way they found.
      if (ease.side && !p.via.length && !p.file) {
        const drift = Math.min(1, Math.max(-1, ease.side)) * S.over, on = drift * S.every, x = m.x - m.c * on, z = m.z + m.s * on, least = p.half * 0.7 + 0.2, room = ground.roomAt(x, z);
        if (Math.abs(p.side + on) < S.most && (room > least || room > ground.roomAt(m.x, m.z)) && !this.amongLines(x, z)) p.drift = drift;
      }
      // Whoever has stepped aside comes back before that leads them into a ride, a group of tents or a row of benches.
      if (p.side) { const back = -Math.sign(p.side), near = (side: number): number => Math.min(...[0, S.ahead / 2, S.ahead].map((on) => ground.roomAt(m.x + m.s * on - m.c * side, m.z + m.c * on + m.s * side))), room = near(0); if (room < p.half + S.gap && near(back * S.gap) >= room) p.drift = back * S.back; }
      if (ease.keep < 1 && p.held >= 0) { p.keep = ease.keep; p.held += dt; if (p.held > S.patience) p.held = -S.patience * 0.5; } else p.held = p.held < 0 ? Math.min(0, p.held + dt) : Math.max(0, p.held - dt);
    }
    // Nobody is kept alive by a list that is not used any more.
    movers.length = many;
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

/** True for a place whose seats have a way to them round the benches. */
const slotsHaveWays = (p: Place): boolean => p.slots[0]?.ways !== undefined;

/** Which spot of a place each of a party takes, so that every child is as near to somebody grown up as these spots allow. Round a tree or in a corner, spots that follow each other in the list may lie far apart. */
export function nearAdults(slots: readonly Slot[], spots: readonly number[], people: readonly Person[]): number[] {
  const n = people.length, grown = people.flatMap((p, i) => (p.age > 0 ? [i] : [])), young = people.flatMap((p, i) => (p.age > 0 ? [] : [i]));
  if (!grown.length || !young.length || spots.length !== n || n > 12) return [...spots];
  const far = spots.map((a) => spots.map((b) => Math.hypot(slots[a]!.x - slots[b]!.x, slots[a]!.z - slots[b]!.z)));
  // The spots as the party would take them one after another come first, and others only when they are nearer.
  let best = grown, least = Infinity;
  const weigh = (adults: readonly number[]): void => { let worst = 0; for (let i = 0; i < n; i++) if (!adults.includes(i)) worst = Math.max(worst, Math.min(...adults.map((a) => far[i]![a]!))); if (worst < least - 0.05) { least = worst; best = [...adults]; } };
  weigh(grown);
  const each = (from: number, taken: number[]): void => { if (taken.length === grown.length) { weigh(taken); return; } for (let i = from; i < n; i++) each(i + 1, [...taken, i]); };
  each(0, []);
  const out: number[] = [], rest = spots.flatMap((_, i) => (best.includes(i) ? [] : [i]));
  grown.forEach((who, k) => { out[who] = spots[best[k]!]!; }); young.forEach((who, k) => { out[who] = spots[rest[k]!]!; });
  return out;
}

/** The order of a party in a line. */
function rowOf(folk: readonly number[], people: readonly Person[]): number[] {
  const row = [...folk], adult = people.findIndex((p) => p.age > 0);
  if (row.length > 4 && adult >= 0) row.splice(Math.floor((row.length - 1) / 2), 0, ...row.splice(adult, 1));
  return row;
}

/** How far the feet of somebody swing at a speed. Small children and older people take shorter steps. */
function strideOf(v: number, who: Person): number { return 1.285 * 0.3 * (who.age === 3 ? 0.86 : who.age === 0 ? 0.92 : 1) * Math.sqrt(v * 0.87); }
