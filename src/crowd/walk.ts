import { DAY } from '../day/settings.ts';
import { doorSide, sideFacing } from '../grounds/buildings.ts';
import { dairyDoor } from '../grounds/dairy-plan.ts';
import { stallGround } from '../grounds/games.ts';
import { dropOffOf, furnitureOf, servicesOf, slideOf, smallPaths, spotTurn, stallsOf, standsOf, trolleyStop, wayOut, yardsOf } from '../grounds/layout.ts';
import { mainWays } from '../grounds/map.ts';
import type { GroundsMap, Point } from '../grounds/map.ts';
import { doorsOf, isOpenBarn } from '../grounds/pens.ts';
import { LANDMARK_CAROUSEL } from '../grounds/rides.ts';
import { boxOf, centroid, closed, inside, intoBox, lengthOf, nearestOn, pointAlong, random, turnTo } from '../grounds/shapes.ts';
import { glasshousesOf } from '../grounds/glasshouse-plan.ts';
import { plainGrade } from '../grounds/stands.ts';
import type { GradeOf } from '../grounds/stands.ts';
import { fenceRides } from '../grounds/midway.ts';
import type { Rail } from '../grounds/midway.ts';
import { SHOWCASE, inFront, plainBricksOf, showcasesOf } from '../grounds/showcase-plan.ts';
import type { Standing } from '../grounds/showcase-plan.ts';
import { STYLE } from '../grounds/style.ts';
import { Ground, solidsOf, standsIn } from './ground.ts';
import { coversOf } from './cover.ts';
import { kidGround, onKidGround } from './kids.ts';
import type { KidGround } from './kids.ts';
import { CROWD } from './settings.ts';
import { seatsOf } from './theater.ts';

// The walking network: knots joined by straight ways that are clear on both sides, and a place to stand at everything a guest can visit.
// It is worked out once from the map. Nothing here draws, and nothing here moves.

const G = CROWD.ground, P = CROWD.places;

/** What a place is. Halls and restrooms have an inside where nobody is seen. A ticket window, an entry and an exit are the lines at the main gate: nobody picks them, they are on the way. A cover is a place to wait out of the weather: only rain, a storm or the heat of the day sends anybody there. */
export type PlaceKind = 'ticket' | 'entry' | 'exit' | 'stand' | 'ride' | 'game' | 'lift' | 'hall' | 'restroom' | 'service' | 'stage' | 'shade' | 'look' | 'cover';
/** A spot to stand on and which way to look, or to sit on when it has a seat, which is how high it is in metres. */
export interface Slot { x: number; z: number; turn: number; seat?: number; /** Where a straight way would cross a bench: the way to it from outside, round the left end of the row and round the right. */ ways?: readonly [readonly Point[], readonly Point[]] }
/** The deck of a stage: its middle, the way to its audience, how high it is and how far it reaches. */
export interface Deck { x: number; z: number; turn: number; high: number; wide: number; deep: number }
/** Somewhere to go: its zone in the simulation's order, the knot of the network it hangs on, the first spot, and a spot for everybody else. A line's spots run from its head. */
export interface Place { kind: PlaceKind; id: string; zone: number; knot: number; at: Slot; slots: Slot[]; line: boolean; inside: boolean; /** Food: 0 drinks, 1 meals, 2 snacks. Rides: 0 thrill, 1 family, 2 small. */ sort: number; /** Of a stage: where its performers stand. */ deck?: Deck; /** Of a stage: the part of its spots that its fullest audience takes. */ fill?: number; /** Made for children, by the map. */ kids?: boolean; /** Seats that were put down after the net was laid. People take them as they take any shade, or when they come by. The higher the number, the better they like them. */ late?: number; /** Keeps the rain off: a roof, an awning or the big umbrella. A tree only gives shade. */ dry?: boolean; /** Of a ride with a fence round it: the fence, and the way in and out of it. */ rail?: Rail }
/** A knot: a spot with its zone, or -1 outside the gates. */
export interface Knot { x: number; z: number; zone: number }
/** A way from one knot to another, with how far to either side it is clear. */
export interface Link { to: number; long: number; cost: number; room: number }
/** Where people come in and go out: a gate, the bus stop or the tractor's stop. The first knot is out of sight and the last one is inside. */
export interface Door { id: string; kind: 'gate' | 'bus' | 'tractor'; knots: number[]; share: number; /** The lines of a file of the main gate: the one to come in by, the one to go out by, and the ticket window beside it, as places in the list of all places. */ file?: { entry: number; exit: number; ticket: number } }

const slotsOf = (list: readonly Point[], look: Point): Slot[] => list.map(([x, z]) => ({ x, z, turn: turnTo([look[0] - x, look[1] - z]) }));

/** The simulation's zone for each zone of the map, by the same list that the panel of changes uses. A zone the simulation does not have is counted with a neighbour. */
export function zoneIndex(map: GroundsMap): (id: string | null | undefined) => number {
  const extra = CROWD.zones as Record<string, number>, known = new Set(map.zones.map((z) => z.id));
  return (id) => { const i = DAY.zones.indexOf(id ?? ''); return i >= 0 ? i : id && known.has(id) ? extra[id] ?? -1 : -1; };
}

/** Everything about where people walk. */
export class Walks {
  readonly knots: Knot[] = [];
  readonly links: Link[][] = [];
  readonly places: Place[] = [];
  readonly doors: Door[] = [];
  readonly ground: Ground;
  /** The ground that the map gives to children, and the knots on it. */
  readonly young: KidGround;
  readonly kidKnots = new Set<number>();
  /** The middles of what the net gave way to. */
  readonly stood: Point[] = [];
  /** How many knots there are without those that only lead to a cover, which come last. Nobody strolls to these. */
  readonly own: number;
  /** The first of the knots on paths that were paved later, and the one after the last of them. People walk over these as over the first ones. */
  private later: [number, number] = [0, 0];
  private readonly map: GroundsMap;
  /** What stands on each lot, or null for an empty one. */
  readonly gradeOf: GradeOf;
  /** Whether the stand on a lot sells drinks, meals or snacks: 0, 1 or 2. */
  private readonly foodOn: (index: number) => number;
  private readonly zoneOf: (id: string | null | undefined) => number;
  private readonly bins = new Map<number, number[]>();
  private readonly near: Int32Array;
  /** The search's own sheets: which search last touched a cell, what it cost to get there, and where from. */
  private readonly mark: Int32Array;
  private readonly spent: Float64Array;
  private readonly came: Int32Array;
  private searches = 0;
  /** The knots that lost a way to what was put down. */
  private readonly parted = new Set<number>();
  /** The longest way from each knot, once it has been asked for. */
  private longest: number[] = [];
  /** The knots that must keep a way: those of the places and the doors, for so many places. */
  private held: { places: number; knots: ReadonlySet<number> } | null = null;
  /** For each knot that is a goal, the next knot from everywhere. Worked out when first asked for, and then shared by everybody. */
  private readonly ways = new Map<number, Int16Array>();
  private readonly far = new Map<number, Float32Array>();

  /** Lays the network over a map with the stands of a fair on their lots. `foodOn` is what each sells, so that the line before it is as long as the fair's lines for that kind. A page that has asked the ground before can hand it in. */
  constructor(map: GroundsMap, gradeOf: GradeOf = plainGrade, foodOn: (index: number) => number = (i) => CROWD.food[i % CROWD.food.length]!, ground = new Ground(map, solidsOf(map, gradeOf))) {
    this.map = map;
    this.gradeOf = gradeOf;
    this.foodOn = foodOn;
    this.zoneOf = zoneIndex(map);
    this.ground = ground;
    const cells = this.ground.room.length;
    this.near = new Int32Array(cells).fill(-1); this.mark = new Int32Array(cells); this.spent = new Float64Array(cells); this.came = new Int32Array(cells);
    this.layWays();
    this.layPlazas();
    this.layGates();
    this.join();
    this.layGateLines();
    this.layPlaces();
    this.own = this.knots.length;
    this.layCovers();
    fenceRides(map, this);
    this.young = kidGround(map);
    this.knots.forEach((k, i) => { if (i < this.own && k.zone >= 0 && onKidGround(this.young, [k.x, k.z])) this.kidKnots.add(i); });
    for (const p of this.places) if (onKidGround(this.young, [p.at.x, p.at.z])) p.kids = true;
  }

  /** The simulation's zone at a spot: the one it is in, or the nearest. */
  zoneAt(x: number, z: number): number {
    let best = 0, least = Infinity;
    for (const zone of this.map.zones) for (const ring of zone.polygons) {
      const d = inside([x, z], ring) ? 0 : nearestOn([x, z], closed(ring)).distance;
      if (d < least) { least = d; best = this.zoneOf(zone.id); }
      if (d === 0) return best;
    }
    return best;
  }

  /** Adds a knot. */
  private knot([x, z]: Point, zone = this.zoneAt(x, z)): number {
    const i = this.knots.push({ x, z, zone }) - 1, key = this.bin(x, z);
    this.links.push([]);
    const bin = this.bins.get(key);
    if (bin) bin.push(i); else this.bins.set(key, [i]);
    // The cells round it know it, so that a search over the ground sees at once when it has come to the network.
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const cell = this.ground.cellOf(x + a, z + b); if (cell >= 0 && Math.hypot(a, b) < 2.3) this.near[cell] = i; }
    return i;
  }

  private bin(x: number, z: number): number { return Math.floor(x / 30) * 1000 + Math.floor(z / 30); }

  /** The knots within a distance of a spot, nearest first. */
  private about(x: number, z: number, reach: number): number[] {
    const out: [number, number][] = [], n = Math.ceil(reach / 30);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const k of this.bins.get(this.bin(x + i * 30, z + j * 30)) ?? []) { const d = Math.hypot(this.knots[k]!.x - x, this.knots[k]!.z - z); if (d <= reach) out.push([k, d]); }
    return out.sort((a, b) => a[1] - b[1]).map(([k]) => k);
  }

  /** Joins two knots if the straight way between them is clear. Tells whether they are joined. */
  private link(a: number, b: number, most: number = G.most, least: number = G.least): boolean {
    if (a === b || this.links[a]!.some((l) => l.to === b)) return a !== b;
    const p = this.knots[a]!, q = this.knots[b]!, from: Point = [p.x, p.z], to: Point = [q.x, q.z], free = Math.min(most, this.ground.roomAlong(from, to) - G.body - G.margin), room = Math.max(0, free);
    if (free < least) return false;
    const long = Math.hypot(q.x - p.x, q.z - p.z);
    let rough = 0;
    for (let i = 1; i < 5; i++) if (!this.ground.isPaved(p.x + ((q.x - p.x) * i) / 5, p.z + ((q.z - p.z) * i) / 5)) rough++;
    // Open grass is slower going than a path, and a tight way slower than a wide one.
    const cost = long * (1 + ((G.rough - 1) * rough) / 4) * (room < 1 ? 1.25 : 1);
    this.links[a]!.push({ to: b, long, cost, room }); this.links[b]!.push({ to: a, long, cost, room });
    return true;
  }

  /** Knots along every walkway and the food street, and a loose net over the street and the ride areas. */
  private layWays(): void {
    const { map, ground } = this;
    for (const w of [...map.walkways, map.foodSpine]) {
      const most = Math.max(0.6, (w.width ?? STYLE.widths.path) / 2 - 0.5);
      let last = -1;
      for (let i = 0; i + 1 < w.line.length; i++) {
        const part = [w.line[i]!, w.line[i + 1]!], long = lengthOf(part), n = Math.max(1, Math.round(long / G.step));
        for (let k = i ? 1 : 0; k <= n; k++) {
          const { at } = pointAlong(part, (long * k) / n);
          if (ground.roomAt(at[0], at[1]) < G.body + G.margin + G.least) { last = -1; continue; }
          const near = this.about(at[0], at[1], 1.5)[0], me = near ?? this.knot(at);
          if (last >= 0) this.link(last, me, most);
          last = me;
        }
      }
    }
    const next = random(4), ways = this.knots.length;
    for (const ring of [map.foodSpine.polygon, ...map.rideAreas.map((r) => r.polygon)]) {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      for (let x = Math.min(...xs) + G.mesh / 2; x < Math.max(...xs); x += G.mesh) for (let z = Math.min(...zs) + G.mesh / 2; z < Math.max(...zs); z += G.mesh) {
        // The spot with the most room near the middle of each patch.
        let best: Point | null = null, most = 1.4;
        for (let t = 0; t < 7; t++) { const p: Point = [x + (next() - 0.5) * G.mesh * 0.7, z + (next() - 0.5) * G.mesh * 0.7], room = Math.min(5, ground.roomAt(p[0], p[1])); if (room > most && inside(p, ring)) { most = room; best = p; } }
        if (best && !this.about(best[0], best[1], 5.5).length) this.knot(best);
      }
    }
    for (let i = ways; i < this.knots.length; i++) for (const k of this.about(this.knots[i]!.x, this.knots[i]!.z, G.link)) this.link(i, k);
    // Ways that run side by side or cross each other are joined where the ground between them is clear.
    for (let i = 0; i < ways; i++) { const p = this.knots[i]!; let done = 0; for (const k of this.about(p.x, p.z, G.cross)) if (k !== i && done < 3 && this.hops(i, k, 4) > 4 && this.link(i, k)) done++; }
    // A way through every gap between two stands that has a way on either side, so that a whole street does not squeeze through two or three of them.
    for (const row of map.foodLots) standsOf(row, map).forEach((b, i, all) => {
      const a = all[i - 1], at: Point = a ? [(a.x + b.x) / 2, (a.z + b.z) / 2] : [0, 0];
      if (!a || ground.roomAt(at[0], at[1]) < G.body + G.margin + G.least) return;
      const clear = this.about(at[0], at[1], G.link).filter((k) => ground.roomAlong(at, [this.knots[k]!.x, this.knots[k]!.z]) >= G.body + G.margin + G.least), side = (k: number): number => Math.sign((this.knots[k]!.x - at[0]) * (b.z - a.z) - (this.knots[k]!.z - at[1]) * (b.x - a.x)), ends = [1, -1].map((s) => clear.find((k) => side(k) === s));
      if (ends[0] === undefined || ends[1] === undefined || this.about(at[0], at[1], 1.5).length) return;
      const me = this.knot(at); for (const k of ends) this.link(me, k!);
    });
  }

  /** A way over the plaza of every showcase hall, from the walkway to its front door, and a loose net over the rest of it. It is laid after the others, so that it moves none of them. */
  private layPlazas(): void {
    for (const h of showcasesOf(this.map)) {
      const { frame, path, plaza } = h, mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ends = [mid(path[2]!, path[3]!), mid(path[0]!, path[1]!), inFront(frame, 0, P.door + 1)], first = this.knots.length;
      let last = this.about(ends[0]![0], ends[0]![1], G.link)[0] ?? -1;
      for (let i = 0; i < 2; i++) { const part = [ends[i]!, ends[i + 1]!], long = lengthOf(part), n = Math.max(1, Math.round(long / G.step)); for (let k = i ? 1 : 0; k <= n; k++) { const { at } = pointAlong(part, (long * k) / n), me = this.knot(at); if (last >= 0) this.link(last, me); last = me; } }
      const xs = plaza.map((p) => p[0]), zs = plaza.map((p) => p[1]);
      for (let x = Math.min(...xs) + G.mesh / 2; x < Math.max(...xs); x += G.mesh) for (let z = Math.min(...zs) + G.mesh / 2; z < Math.max(...zs); z += G.mesh) if (inside([x, z], plaza) && this.ground.roomAt(x, z) > 1.4 && !this.about(x, z, 5.5).length) this.knot([x, z]);
      for (let i = first; i < this.knots.length; i++) for (const k of this.about(this.knots[i]!.x, this.knots[i]!.z, G.link)) this.link(i, k);
    }
  }

  /** How many links apart two knots are, up to a limit. */
  private hops(a: number, b: number, most: number): number {
    let edge = [a];
    const seen = new Set(edge);
    for (let n = 1; n <= most; n++) { const next: number[] = []; for (const k of edge) for (const l of this.links[k]!) if (!seen.has(l.to)) { if (l.to === b) return n; seen.add(l.to); next.push(l.to); } edge = next; }
    return most + 1;
  }

  /** The way in through each gate, from out of sight to inside, the bus stop, and the tractor's stop. */
  private layGates(): void {
    const shares = CROWD.gates as Record<string, number>, main = this.map.gates.find((g) => g.main)!;
    for (const g of this.map.gates) {
      const out = wayOut(g, this.map), at = (d: number, side = 0): Point => [g.at[0] + out[0] * d - out[1] * side, g.at[1] + out[1] * d + out[0] * side];
      // People go through the main gate in files, one or more in each opening between its towers and booths. The hut of a small gate stands to one side.
      const lanes = g.main ? gateFiles() : [-1];
      lanes.forEach((side) => {
        // Straight out where that is clear, or along the street outside where the way out leads to another fence.
        const near = g.main ? P.gate.off : G.gate, start = at(near, side), { frame } = this.map.bounds, fenced = (p: Point): boolean => Math.abs(p[0]) > frame.width / 2 - 8 || Math.abs(p[1]) > frame.height / 2 - 8 || this.map.bounds.gatedGrounds.some((f) => inside(p, f.polygon));
        const away = G.beyond.flatMap((end) => [at(end, side * 0.8), at(G.gate + 4, side + end), at(G.gate + 4, side - end)]).find((p) => !fenced(p) && this.ground.roomAlong(start, p) > G.body + G.margin + G.least);
        if (!away) throw new Error(`no way out of ${g.id}`);
        const line = [away, start, at(-near, side), ...(g.main ? [at(-P.gate.in, side)] : [])].map((p, k) => (k < 2 ? this.knot(p, -1) : this.knot(p)));
        if (!this.link(line[0]!, line[1]!, 4) || !this.link(line[1]!, line[2]!, 4, g.main ? G.tight : G.slim) || (g.main && !this.link(line[2]!, line[3]!, 4, G.slim))) throw new Error(`no way through ${g.id}`);
        // Nobody goes out of one gate and in at the next to save a few steps.
        for (const [a, b] of [[line[1]!, line[2]!], [line[2]!, line[1]!]] as const) this.links[a]!.find((l) => l.to === b)!.cost += G.toll;
        this.doors.push({ id: g.id, kind: 'gate', knots: line, share: (shares[g.id] ?? 0) / lanes.length });
      });
    }
    // Inside, every file of the main gate has a way of its own to the walkways.
    const mains = this.doors.filter((d) => d.id === main.id), own = new Set(this.doors.flatMap((d) => d.knots));
    for (const d of mains) { const last = d.knots.at(-1)!, { x, z } = this.knots[last]!; let done = 0; for (const k of this.about(x, z, 60)) if (done < 2 && !own.has(k) && this.knots[k]!.zone >= 0 && this.link(last, k)) done++; if (!done) throw new Error('a file of the main gate leads nowhere'); }
    const stop = trolleyStop(this.map), bus = dropOffOf(this.map);
    if (stop) {
      // From the lots behind it to the tractor's stop, and in through the middle of the gate.
      const out = wayOut(main, this.map), files = this.doors.filter((d) => d.id === main.id), mine = files.find((d) => { const k = this.knots[d.knots[1]!]!; return this.ground.roomAlong([stop[0] + out[0] * 4, stop[1] + out[1] * 4], [k.x, k.z]) > G.body + G.margin + 0.1; }) ?? files[0]!, by = this.knot([stop[0] + out[0] * 4, stop[1] + out[1] * 4], -1), end = this.knots[mine.knots[0]!]!, far = this.knot([end.x + out[1] * 22, end.z - out[0] * 22], -1);
      if (!this.link(by, mine.knots[1]!, 2, 0.1) || !this.link(far, by, 2)) throw new Error('no way from the tractor to the gate');
      this.doors.push({ id: 'tractor', kind: 'tractor', knots: [far, by, ...mine.knots.slice(1)], share: 0, ...(mine.file ? { file: mine.file } : {}) });
    }
    if (bus) { const k = this.knot(bus.at); this.doors.push({ id: 'bus', kind: 'bus', knots: [k], share: 0 }); }
  }

  /** The lines at the main gate: one to come in and one to go out at each file, and one at the ticket window next to an opening. They run straight, since the ground before the gate is clear, and those of the wide opening spread like a fan. */
  private layGateLines(): void {
    const g = this.map.gates.find((q) => q.main)!, out = wayOut(g, this.map), S = P.gate, turn = turnTo(out), at = (d: number, side: number): Point => [g.at[0] + out[0] * d - out[1] * side, g.at[1] + out[1] * d + out[0] * side];
    const row = (from: number, side: number, way: 1 | -1, most: number): Slot[] => { const slots: Slot[] = [], lean = Math.abs(side) < S.fanTo ? side * S.fan : 0; for (let i = 0; i < most; i++) { const [x, z] = at(from + way * i * P.gap * Math.cos(lean), side + i * P.gap * Math.sin(lean)); if (this.ground.roomAt(x, z) < G.body) break; slots.push({ x, z, turn: slots.length ? turnTo([slots.at(-1)!.x - x, slots.at(-1)!.z - z]) : turn + (way > 0 ? Math.PI : 0) }); } return slots; };
    const put = (kind: PlaceKind, id: string, knot: number, slots: Slot[]): number => this.places.push({ kind, id, zone: 0, knot, at: slots[0]!, slots, line: true, inside: false, sort: 0 }) - 1;
    // The window of each booth that is nearest to an opening.
    const files = this.doors.filter((d) => d.id === g.id), sides = gateFiles(), windows = STYLE.gate.booths.flatMap((b) => [-1, 1].map((s) => { const near = sides.reduce((a, q) => (Math.abs(q - b * s) < Math.abs(a - b * s) ? q : a)); return { side: b * s + Math.sign(near - b * s) * S.window, near }; }));
    files.forEach((d, i) => {
      const side = sides[i]!, w = windows.find((q) => q.near === side), entry = put('entry', `${g.id}-in-${i + 1}`, d.knots[1]!, row(S.off, side, 1, S.files)), exit = put('exit', `${g.id}-out-${i + 1}`, d.knots[2]!, row(-S.off, side, -1, S.files));
      let ticket = -1;
      if (w) { const spot = at(S.front, w.side), knot = this.knot(spot, -1); if (!this.link(d.knots[0]!, knot, 1, G.tight) || !this.link(knot, d.knots[1]!, 1, G.tight)) throw new Error('no way to a ticket window'); ticket = put('ticket', `${g.id}-tickets-${i + 1}`, knot, row(S.front, w.side, 1, S.windows)); }
      d.file = { entry, exit, ticket };
    });
    for (const d of this.doors) if (d.kind === 'tractor') { const f = files.find((q) => q.knots[1] === d.knots[2]); if (f?.file) d.file = f.file; }
  }

  /** Joins every loose piece of the network to the rest, straight if it can and round what is in the way if it must. */
  private join(): void {
    for (let guard = 0; guard < 60; guard++) {
      const part = this.reachable(0), loose = this.knots.findIndex((_, i) => !part[i]);
      if (loose < 0) return;
      const mine = this.reachable(loose);
      let best: [number, number] | null = null, least = Infinity;
      this.knots.forEach((p, i) => { if (mine[i]) for (const k of this.about(p.x, p.z, 45)) if (!mine[k]) { const d = Math.hypot(this.knots[k]!.x - p.x, this.knots[k]!.z - p.z); if (d < least && this.ground.roomAlong([p.x, p.z], [this.knots[k]!.x, this.knots[k]!.z]) > G.body + G.margin + G.least) { least = d; best = [i, k]; } } });
      if (best) { this.link(best[0], best[1]); continue; }
      const { x, z } = this.knots[loose]!, path = this.trace([x, z], (k) => !mine[k]);
      if (!path) throw new Error(`a piece of the walking network cannot be reached, near ${x.toFixed(0)}, ${z.toFixed(0)}`);
      this.lay(path, loose);
    }
    throw new Error('the walking network is in too many pieces');
  }

  /** Lays knots along a path and joins its end to the knot it came to. Gives the knots. */
  private lay(path: readonly Point[], from?: number): number[] {
    const made: number[] = [];
    path.forEach((p, i) => {
      const last = made.at(-1) ?? from, near = i === path.length - 1 || (i === 0 && from !== undefined) ? this.about(p[0], p[1], 0.01)[0] : undefined, me = near ?? this.knot(p);
      if (last !== undefined && last !== me && !this.link(last, me, 2.2, i < 2 ? G.tight : G.slim)) throw new Error(`a way is too tight near ${p[0].toFixed(0)}, ${p[1].toFixed(0)}`);
      made.push(me);
    });
    return made;
  }

  private reachable(from: number): Uint8Array { const seen = new Uint8Array(this.knots.length), stack = [from]; seen[from] = 1; while (stack.length) for (const l of this.links[stack.pop()!]!) if (!seen[l.to]) { seen[l.to] = 1; stack.push(l.to); } return seen; }

  /** The shortest clear path over the ground from a spot to a knot that will do, in as few straight pieces as it takes. Null when there is none. Need is how much room there must be to either side. */
  private trace(from: Point, good: (knot: number) => boolean, need = G.body + G.margin + 0.15): Point[] | null {
    const { ground } = this, start = ground.cellOf(from[0], from[1]), { mark, spent, came, near } = this, me = ++this.searches, w = ground.wide;
    mark[start] = me; spent[start] = 0; came[start] = -1;
    const steps = [[1, 1], [-1, 1], [w, 1], [-w, 1], [w + 1, 1.41], [w - 1, 1.41], [1 - w, 1.41], [-w - 1, 1.41]] as const, queue: number[][] = [[start]];
    for (let d = 0; d < queue.length; d++) for (const cell of queue[d] ?? []) {
      const here = spent[cell]!;
      if (Math.floor(here * 2) !== d) continue;
      const k = near[cell]!, end = cell === start || k < 0 ? undefined : (good(k) && ground.roomAlong(ground.middle(cell), [this.knots[k]!.x, this.knots[k]!.z]) >= G.body + G.margin + G.slim) ? k : undefined;
      if (end !== undefined) {
        const cells: Point[] = [];
        for (let c = cell; c !== -1; c = came[c]!) cells.push(ground.middle(c));
        cells.reverse(); cells[0] = from;
        const out = [from];
        for (let i = 0; i < cells.length - 1;) { let j = Math.min(cells.length - 1, i + 34); while (j > i + 1 && ground.roomAlong(cells[i]!, cells[j]!) < need) j--; out.push(cells[j]!); i = j; }
        return [...out, [this.knots[end]!.x, this.knots[end]!.z]];
      }
      for (const [step, long] of steps) {
        const to = cell + step;
        if (to < 0 || to >= ground.room.length) continue;
        // It keeps to the middle where there is room, and to the paving where there is any.
        const room = ground.room[to]!;
        if (room < need) continue;
        const c = here + long * (ground.paved[to] ? 1 : G.rough) * (room < 2 ? 1.5 : 1);
        if (c > G.far * G.rough || (mark[to] === me && c >= spent[to]!)) continue;
        mark[to] = me; spent[to] = c; came[to] = cell;
        const slot = Math.floor(c * 2);
        while (queue.length <= slot) queue.push([]);
        queue[slot]!.push(to);
      }
    }
    return null;
  }

  /** Hangs a place on the network inside the gates: straight from a knot near by, or along a new way round what is between. Gives the knot. */
  private hang(at: Point): number | null {
    const here = this.about(at[0], at[1], 0.8)[0];
    if (here !== undefined && this.links[here]!.length) return here;
    if (this.ground.roomAt(at[0], at[1]) < G.body) return null;
    const near = this.about(at[0], at[1], G.direct).filter((k) => this.links[k]!.length > 0 && this.knots[k]!.zone >= 0);
    for (const k of near) if (this.ground.roomAlong([this.knots[k]!.x, this.knots[k]!.z], at) >= G.body + G.margin) { const me = this.knot(at); this.link(k, me, 1.2, G.slim); return me; }
    // Stepping out to where there is room first helps a place in a corner.
    const path = this.trace(at, (k) => this.links[k]!.length > 0 && this.knots[k]!.zone >= 0);
    return path ? this.lay(path)[0]! : null;
  }

  /** Adds a place if it can be reached and stood at. */
  private add(kind: PlaceKind, id: string, zone: number, at: Slot, slots: Slot[], extra: Partial<Pick<Place, 'line' | 'inside' | 'sort' | 'deck' | 'fill'>> = {}): boolean {
    if (zone < 0) return false;
    const knot = this.hang([at.x, at.z]);
    if (knot === null) return false;
    this.places.push({ kind, id, zone, knot, at, slots, line: false, inside: false, sort: 0, ...extra });
    return true;
  }

  /** The spots of a line from its head: straight out for a little, then round to the side that has room, with gaps to walk through. It keeps off the middle of the walkways and out of other lines. */
  private lineFrom(head: Slot, count: number, taken: Point[]): Slot[] {
    const { gap, off } = P, out: Point = [-Math.sin(head.turn), -Math.cos(head.turn)], spots: Point[] = [[head.x, head.z]], ways = [...this.map.walkways];
    const good = (p: Point): boolean => this.ground.roomAt(p[0], p[1]) >= G.body + 0.1 && !taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < gap * 0.95) && !spots.slice(0, -1).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < gap * 0.95) && !ways.some((w) => nearestOn(p, w.line).distance < ((w.width ?? STYLE.widths.path) / 2) * off);
    let along = out;
    while (spots.length < count) {
      const last = spots.at(-1)!, base = Math.atan2(along[0], along[1]);
      let found: Point | null = null;
      for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75]) { const a = base + turn, p: Point = [last[0] + Math.sin(a) * gap, last[1] + Math.cos(a) * gap]; if (good(p)) { found = p; along = [Math.sin(a), Math.cos(a)]; break; } }
      if (!found) break;
      // A long line leaves a gap here and there, so that it never shuts a way.
      const { every, least, gap: wide } = P.row, over: Point = [last[0] + along[0] * wide, last[1] + along[1] * wide];
      if (spots.length % every === 0 && count - spots.length >= least && [0.25, 0.5, 0.75, 1].every((t) => good([last[0] + along[0] * wide * t, last[1] + along[1] * wide * t]))) found = over;
      spots.push(found);
    }
    taken.push(...spots);
    // Everybody looks at whoever is in front.
    return spots.map(([x, z], i): Slot => ({ x, z, turn: i === 0 ? head.turn : turnTo([spots[i - 1]![0] - x, spots[i - 1]![1] - z]) }));
  }

  /** Spots in rows before a stage, looking at it. */
  private audience(at: Point, turn: number, near: number, count: number, wide: number, seats = false): Slot[] {
    const next = random(Math.round(at[0] * 7 + at[1])), list: Point[] = [];
    for (let row = 0; list.length < count && row < 16; row++) { const r = near + row * 1.25, n = Math.floor((r * wide) / 0.95); for (let i = 0; i < n && list.length < count; i++) { const a = turn + ((i + 0.5) / n - 0.5) * wide + (next() - 0.5) * 0.02, p: Point = [at[0] + Math.sin(a) * (r + (next() - 0.5) * 0.4), at[1] + Math.cos(a) * (r + (next() - 0.5) * 0.4)]; if (seats || (this.ground.roomAt(p[0], p[1]) > G.body + 0.1 && !this.map.walkways.some((w) => nearestOn(p, w.line).distance < (w.width ?? STYLE.widths.path) / 2 * 0.7))) list.push(p); } }
    return slotsOf(list, at);
  }

  /** Joins a place to a second part of the network when a walkway is close by but far round on foot, as behind a row of stands. */
  private shorten(at: Point): void {
    const knot = this.about(at[0], at[1], 0.8)[0], { near, times } = P.shorten;
    if (knot === undefined) return;
    this.search(knot);
    const far = this.far.get(knot)!, path = this.trace(at, (k) => { const p = this.knots[k]!, d = Math.hypot(p.x - at[0], p.z - at[1]); return p.zone >= 0 && d < near && this.links[k]!.length > 0 && far[k]! > d * times; }, P.shorten.need);
    this.far.clear();
    if (path) this.lay(path, knot);
  }

  /** From which side people come to the bowl before the big outdoor stage, as an angle from its middle: where the network is nearest with nothing in between. */
  private wayIn(deck: Point, turn: number): number {
    let best = 0, least = Infinity;
    for (const side of P.benches.aisle.in) {
      const x = deck[0] + Math.sin(turn + side) * (P.benches.aisle.out + 0.6), z = deck[1] + Math.cos(turn + side) * (P.benches.aisle.out + 0.6);
      for (const k of this.about(x, z, G.direct)) { const p = this.knots[k]!, d = Math.hypot(p.x - x, p.z - z); if (d < least && this.links[k]!.length && this.ground.roomAlong([p.x, p.z], [x, z]) >= G.body + G.margin) { least = d; best = side; } }
    }
    return best;
  }

  /** The seats before the big outdoor stage, front row first, each with a way to it round either end of its row. */
  private seating(deck: Point, turn: number, count: number, from: number): Slot[] {
    const c = Math.cos(turn), s = Math.sin(turn), on = ([x, z]: Point): Point => [deck[0] + x * c + z * s, deck[1] - x * s + z * c];
    return seatsOf(from).slice(0, count).map((q): Slot => { const [x, z] = on([q.x, q.z]); return { x, z, turn: turnTo([deck[0] - x, deck[1] - z]), seat: q.high, ways: [q.ways[0].map(on), q.ways[1].map(on)] }; });
  }

  private layPlaces(): void {
    const { map, zoneOf } = this, taken: Point[] = [], drawn = new Map([...showcasesOf(map), ...plainBricksOf(map)].map((h) => [h.id, h.frame])), ahead = (x: number, z: number, turn: number, d: number): Slot => ({ x: x + Math.sin(turn) * d, z: z + Math.cos(turn) * d, turn: turn + Math.PI });
    const nearest = (p: Point): Point => { const k = this.knots[this.about(p[0], p[1], 90)[0] ?? 0]!; return [k.x, k.z]; }, stand = G.body + 0.3;
    // Heads of lines are set before any line is laid, so that no line stands in another's way.
    const lines: (() => void)[] = [], line = (kind: PlaceKind, id: string, zone: number, head: Slot, count: number, sort = 0, inside = false): void => { if (zone < 0) return; taken.push([head.x, head.z]); lines.push(() => { taken.splice(taken.findIndex((q) => q[0] === head.x && q[1] === head.z), 1); this.add(kind, id, zone, head, this.lineFrom(head, count, taken), { line: true, sort, inside }); }); };
    for (const s of standsIn(map, this.gradeOf)) line('stand', `${s.row}-${s.index + 1}`, zoneOf(s.zone), ahead(s.x, s.z, s.turn, s.front + stand), P.stand, this.foodOn(s.index));
    const rides = furnitureOf(map).rides, room = STYLE.rideRoom as Record<string, number>, sorts = CROWD.rides as Record<string, number>;
    const toRide = (kind: string, id: string, at: Point, r: number, zone: number): void => { const to = nearest(at), turn = turnTo([to[0] - at[0], to[1] - at[1]]), spot = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3].map((a) => ahead(at[0], at[1], turn + a, r + stand)).find((p) => this.ground.roomAt(p.x, p.z) >= G.body); if (spot) line('ride', id, zone, spot, P.ride, sorts[kind] ?? 1); };
    rides.forEach((r, i) => {
      const zone = zoneOf(map.rideAreas.find((a) => inside(r.at, a.polygon))?.zone), reach = room[r.kind]! * CROWD.blocks.ride;
      if (r.kind === 'funhouse') { const c = Math.cos(r.turn), s = Math.sin(r.turn), door = ahead(r.at[0] - 3 * c, r.at[1] + 3 * s, r.turn, 2.8 + stand); if (this.ground.roomAt(door.x, door.z) >= G.body) line('ride', `funhouse-${i}`, zone, door, P.stand, sorts.funhouse!, true); }
      else if (r.kind === 'tents') { const to = nearest(r.at), a = ahead(r.at[0], r.at[1], turnTo([to[0] - r.at[0], to[1] - r.at[1]]), reach + stand); this.add('game', `tents-${i}`, zone, a, this.audience(r.at, a.turn + Math.PI, reach + stand, P.game, 0.9)); } else toRide(r.kind, `${r.kind}-${i}`, r.at, reach, zone);
    });
    for (const l of map.landmarks) if (l.look === 'carousel' && l.at) toRide('carousel', l.id, l.at, (CROWD.blocks.spots.carousel * LANDMARK_CAROUSEL) / 9, zoneOf(l.zone));
    const slide = slideOf(map);
    if (slide) line('ride', 'giant-slide', zoneOf('painted-pony-district'), ahead(slide.x, slide.z, slide.turn + Math.PI, STYLE.slide.length / 2 + 0.5 + stand), P.ride, sorts.slide!);
    for (const l of map.landmarks) if (l.line && l.stations) [0, lengthOf(l.line)].forEach((d, i) => { const { at, along } = pointAlong(l.line!, d), out: Point = i ? along : [-along[0], -along[1]], side = turnTo([-out[1], out[0]]), turn = turnTo(out); for (const [a, b] of [[side, -8], [side + Math.PI, -8]] as const) { const x = at[0] + Math.sin(turn) * b, z = at[1] + Math.cos(turn) * b, spot = ahead(x, z, a, 9.4 + stand); if (this.ground.roomAt(spot.x, spot.z) >= G.body + 0.2) { line('lift', `${l.id}-${i + 1}`, zoneOf(l.stations![i]?.zone ?? (i ? 'clocktower-square-district' : 'gate-plaza')), spot, P.lift); break; } } });
    for (const h of servicesOf(map)) if (!h.indoors) {
      const front = h.kind === 'restroom' ? CROWD.blocks.restroom.front : CROWD.blocks.hut / 2, spot = ahead(h.at[0], h.at[1], h.turn, front + stand);
      if (h.kind === 'restroom') line('restroom', h.id, zoneOf(h.zone), spot, P.restroom, 0, true); else line('service', h.id, zoneOf(h.zone), spot, P.service);
    }
    for (const s of stallsOf(map)) { const { front } = stallGround(s.kind), spot = ahead(s.x, s.z, s.turn, front + stand); this.add('game', `${s.area}-${s.kind}`, zoneOf(map.rideAreas.find((r) => r.id === s.area)?.zone), spot, this.audience([s.x - Math.sin(s.turn) * 2, s.z - Math.cos(s.turn) * 2], s.turn, front + 2 + stand, P.game, 0.9)); }
    for (const b of map.buildings) {
      if (b.public === false || !b.zone || b.kind === 'stage' || (b.kind === 'service' && b.look !== 'restroom-block')) continue;
      const box = boxOf(b.polygon), c = Math.cos(box.turn), s = Math.sin(box.turn), from = (u: number, v: number): Point => [box.x + u * c + v * s, box.z + v * c - u * s], doors: Slot[] = [];
      const door = dairyDoor(b, map);
      // The showcase hall and the gallery are drawn with one front door, in the middle of the wall that looks at the way.
      const face = drawn.get(b.id);
      if (face) { const [x, z] = inFront(face, 0, P.door); doors.push({ x, z, turn: face.turn + Math.PI }); }
      // The dairy building's doors are at one corner of its front.
      else if (door) doors.push({ x: door.at[0] + Math.sin(door.turn) * P.door, z: door.at[1] + Math.cos(door.turn) * P.door, turn: door.turn + Math.PI });
      else if (isOpenBarn(b)) for (const d of doorsOf(b.polygon.map((q) => intoBox(q, box)))) { const at = from(d.at[0] + d.out[0] * P.door, d.at[1] + d.out[1] * P.door); doors.push({ x: at[0], z: at[1], turn: turnTo(from(d.at[0] - d.out[0], d.at[1] - d.out[1]).map((v, i) => v - at[i]!) as unknown as Point) }); }
      else {
        // The front door, and one on each other side of a big hall that has room.
        const front = sideFacing(box, doorSide(b, map)), big = box.length > 45;
        for (const side of big ? [front, (front + 2) % 4, (front + 1) % 4, (front + 3) % 4] : [front]) { const [u, v] = [[0, 1], [1, 0], [0, -1], [-1, 0]][side]!, a = from(u! * (box.length / 2 + 60), v! * (box.width / 2 + 60)), hit = edgeAt(b.polygon, from(0, 0), a); if (hit) { const d: Point = [(a[0] - box.x), (a[1] - box.z)], l = Math.hypot(...d); doors.push({ x: hit[0] + (d[0] / l) * P.door, z: hit[1] + (d[1] / l) * P.door, turn: turnTo([-d[0], -d[1]]) }); } }
      }
      doors.forEach((d, i) => { if (this.ground.roomAt(d.x, d.z) >= G.body) this.add(b.look === 'restroom-block' ? 'restroom' : 'hall', `${b.id}-${i + 1}`, zoneOf(b.zone), d, [d], { inside: true }); });
    }
    for (const g of glasshousesOf(map)) { const spot = ahead(g.at[0], g.at[1], g.turn, 12.8); this.add('hall', g.id, zoneOf('painted-pony-district'), spot, [spot], { inside: true }); }
    const birds = map.attractions.find((a) => a.look === 'mesh-house');
    if (birds) { const way = mainWays(map).map((w) => nearestOn(birds.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at, spot = ahead(birds.at[0], birds.at[1], turnTo([way[0] - birds.at[0], way[1] - birds.at[1]]), 5.4 + stand + 0.4); this.add('hall', birds.id, zoneOf(birds.zone), spot, [spot], { inside: true }); }
    for (const s of map.stages) {
      const size = P.stages, turn = spotTurn(map, s);
      if (s.look === 'amphitheater') { const way = mainWays(map).map((w) => nearestOn(s.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at, look = turnTo([way[0] - s.at[0], way[1] - s.at[1]]), deck: Point = [s.at[0] - Math.sin(look) * 10, s.at[1] - Math.cos(look) * 10], side = this.wayIn(deck, look), back = ahead(deck[0], deck[1], look + side, P.benches.aisle.out + 0.6); this.add('stage', s.id, zoneOf(s.zone), back, this.seating(deck, look, size.amphitheater, side), { fill: P.audience.amphitheater, deck: { x: deck[0], z: deck[1], turn: look, high: 1.1, wide: 14, deep: 8 } }); this.shorten([back.x, back.z]); }
      else if (s.look === 'timber-stage' || s.look === 'gazebo') { const r = s.look === 'gazebo' ? 6.5 : 10, spots = this.audience(s.at, turn, r, size[s.look], s.look === 'gazebo' ? 2.6 : 5), first = spots[0]; if (first) this.add('stage', s.id, zoneOf(s.zone), first, spots, { fill: P.audience[s.look], deck: s.look === 'gazebo' ? { x: s.at[0], z: s.at[1], turn, high: 0.9, wide: 7, deep: 6 } : { x: s.at[0], z: s.at[1], turn, high: 0.8, wide: 6, deep: 6 } }); }
      else if (s.building && map.buildings.find((b) => b.id === s.building)?.kind === 'stage') { const b = map.buildings.find((q) => q.id === s.building)!, box = boxOf(b.polygon), side = sideFacing(box, doorSide(b, map)), [long, deep] = side % 2 ? [box.width, box.length] : [box.length, box.width], face = box.turn + [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]!, spots = this.audience(centroid(b.polygon), face, (side % 2 ? box.length : box.width) / 2 + 3, size.stage, 1.5), first = spots[0]; if (first) this.add('stage', s.id, zoneOf(s.zone), first, spots, { fill: P.audience.stage, deck: { x: box.x, z: box.z, turn: face, high: 1.3, wide: long * 0.8, deep: deep * 0.8 } }); }
    }
    for (const run of lines) run();
    this.shade(taken);
    for (const h of showcasesOf(map)) for (const s of h.standing) if (s.kind === 'umbrella') this.tables(h.id, zoneOf(map.buildings.find((b) => b.id === h.id)!.zone), s, h.frame.turn);
    // The fence of every yard that a small path runs along, to stand at and look at the animals.
    const { off, gap, side, near } = P.fence;
    yardsOf(map).forEach((y, i) => {
      const s = Math.sin(y.turn), c = Math.cos(y.turn), out = y.deep / 2 + off, middle: Point = [y.x + s * out, y.z + c * out], n = Math.floor((y.wide - side * 2) / gap) + 1;
      if (!smallPaths(map).some((w) => nearestOn(middle, w.line).distance < near)) return;
      const spots = Array.from({ length: n }, (_, k): Slot => { const u = (k - (n - 1) / 2) * gap; return { x: middle[0] + c * u, z: middle[1] - s * u, turn: y.turn + Math.PI }; });
      this.add('look', `${y.barn}-yard-${i + 1}`, zoneOf(map.buildings.find((b) => b.id === y.barn)?.zone), spots[Math.floor(n / 2)]!, spots);
    });
    // Statues and landmarks that people stop to look at.
    for (const f of map.landmarks) if (f.look === 'giant-corn' || f.look === 'red-bird') { const spots = this.audience(f.at!, turnTo([nearest(f.at!)[0] - f.at![0], nearest(f.at!)[1] - f.at![1]]), 5.6, 9, 2.2), first = spots[0]; if (first) this.add('look', f.id, zoneOf(f.zone), first, spots); }
  }

  /** The picnic tables under a big umbrella, to sit at: the outer bench of each table, with the way to it round the umbrella on either side. */
  private tables(id: string, zone: number, umbrella: Standing, turn: number): void {
    const { tables: many, off } = SHOWCASE.umbrella, { bench, seat, apart, round, turn: step } = P.tables, around = umbrella.r + round, at = (a: number, r: number, side = 0): Point => [umbrella.at[0] + Math.sin(a) * r + Math.cos(a) * side, umbrella.at[1] + Math.cos(a) * r - Math.sin(a) * side];
    // People come to it on the side that looks at the way.
    const spots = Array.from({ length: many * 2 }, (_, i): Slot => {
      const a = turn + (Math.floor(i / 2) + 0.5) * ((2 * Math.PI) / many), [x, z] = at(a, off + bench, (i % 2 ? 0.5 : -0.5) * apart), on = a - turn;
      const way = (long: number): Point[] => { const n = Math.max(1, Math.ceil(Math.abs(long) / step)); return [...Array.from({ length: n + 1 }, (_, k) => at(turn + (long * k) / n, around)), at(a, off + bench + 0.35, (i % 2 ? 0.5 : -0.5) * apart)]; };
      return { x, z, turn: a + Math.PI, seat, ways: [way(on), way(on - 2 * Math.PI)] };
    }), [x, z] = at(turn, around);
    this.add('shade', `${id}-tables`, zone, { x, z, turn: turn + Math.PI }, spots);
  }

  /** Places to rest: under trees that stand near a path, spread over the outdoor zones. */
  private shade(taken: readonly Point[]): void {
    const trees = furnitureOf(this.map).trees.oaks, zones = this.map.zones, count = new Map<number, number>(), most = P.shadeSpots / 4;
    trees.forEach((t, i) => {
      if (i % 2 || !zones.some((z) => z.polygons.some((r) => inside([t.x, t.z], r))) || this.about(t.x, t.z, P.shadeNear).length === 0) return;
      const zone = this.zoneAt(t.x, t.z);
      if (zone > 3 || (count.get(zone) ?? 0) >= most * (zone === 3 ? 2 : 1)) return;
      const spots = Array.from({ length: P.shade }, (_, k): Point => { const a = i + (k * 2 * Math.PI) / P.shade; return [t.x + Math.sin(a) * 1.6, t.z + Math.cos(a) * 1.6]; }).filter((p) => this.ground.roomAt(p[0], p[1]) >= G.body && !taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1));
      if (spots.length < 2) return;
      const slots = spots.map(([x, z]): Slot => ({ x, z, turn: turnTo([x - t.x, z - t.z]) }));
      if (this.add('shade', `tree-${i}`, zone, slots[0]!, slots)) count.set(zone, (count.get(zone) ?? 0) + 1);
    });
  }

  /** Places to wait out of the weather. Each hangs on the network by a straight way of its own, so that no way that people take on a dry day changes. */
  private layCovers(): void {
    const taken = this.places.flatMap((p) => p.slots), doors = this.places.filter((p) => p.inside), { door } = CROWD.cover.eave, room = new Map<string, Slot[]>();
    for (const t of taken) { const key = `${Math.floor(t.x / 4)},${Math.floor(t.z / 4)}`; room.set(key, [...(room.get(key) ?? []), t]); }
    const near = (s: Slot): boolean => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of room.get(`${Math.floor(s.x / 4) + a},${Math.floor(s.z / 4) + b}`) ?? []) if (Math.hypot(t.x - s.x, t.z - s.z) < P.gap * 0.95) return true; return false; };
    for (const c of coversOf(this.map, this.gradeOf)) {
      if (c.kind === 'umbrella') { for (const p of this.places) if (p.kind === 'shade' && c.dry && p.slots.every((s) => inside([s.x, s.z], c.dry!))) p.dry = true; continue; }
      const slots = c.spots.filter((s) => (c.by || this.ground.roomAt(s.x, s.z) >= G.body) && !near(s) && !doors.some((d) => Math.hypot(d.at.x - s.x, d.at.z - s.z) < door)), middle = c.by ?? slots[Math.floor(slots.length / 2)];
      if (slots.length < 2 || !middle || this.ground.roomAt(middle.x, middle.z) < G.body) continue;
      const zone = this.zoneAt(middle.x, middle.z), at = this.about(middle.x, middle.z, G.direct).find((k) => k < this.own && this.links[k]!.length > 0 && this.knots[k]!.zone === zone && this.ground.roomAlong([this.knots[k]!.x, this.knots[k]!.z], [middle.x, middle.z]) >= G.body + G.margin + G.slim);
      if (at === undefined) continue;
      const knot = this.knot([middle.x, middle.z], zone);
      if (!this.link(at, knot, 1.2, G.slim)) continue;
      this.places.push({ kind: 'cover', id: c.id, zone, knot, at: middle, slots, line: false, inside: false, sort: 0, dry: c.kind !== 'tree' });
    }
  }

  /**
   * Lets the loose net give way to round things that are about to be put down after it was laid: a way beside them gets narrower, and one that runs through them is taken out. Nothing
   * moves. It changes nothing and gives false when a door or a place would lose a way, or when somebody would be cut off.
   */
  giveWay(discs: readonly { x: number; z: number; r: number }[]): boolean {
    if (this.held?.places !== this.places.length) this.held = { places: this.places.length, knots: new Set([...this.places.flatMap((p) => (p.rail ? [p.knot, p.rail.knot] : [p.knot])), ...this.doors.flatMap((d) => d.knots)]) };
    const held = this.held.knots, old = new Map<number, Link[]>();
    const undo = (): false => { for (const [i, list] of old) this.links[i] = list; return false; };
    if (this.longest.length !== this.knots.length) this.longest = this.links.map((list) => list.reduce((n, l) => Math.max(n, l.long), 0));
    const { x, z } = discs[0]!, wide = Math.max(...discs.map((d) => Math.hypot(d.x - x, d.z - z) + d.r)) + G.most + 1;
    for (let i = 0; i < this.knots.length; i++) {
      const a = this.knots[i]!, list = this.links[i]!;
      // Most ways are too short to come near.
      if (!list.length || Math.abs(a.x - x) > wide + this.longest[i]! || Math.abs(a.z - z) > wide + this.longest[i]!) continue;
      let reach = Infinity;
      for (const d of discs) { const u = a.x - d.x, v = a.z - d.z; reach = Math.min(reach, Math.sqrt(u * u + v * v) - d.r - G.most - G.body - G.margin); }
      if (list.every((l) => l.long <= reach)) continue;
      const left = list.flatMap((l): Link[] => {
        const b = this.knots[l.to]!, room = Math.min(...discs.map((d) => nearestOn([d.x, d.z], [[a.x, a.z], [b.x, b.z]]).distance - d.r)) - G.body - G.margin;
        return room >= l.room ? [l] : room < G.beside ? [] : [{ ...l, room }];
      });
      if (left.every((l, k) => l === list[k]) && left.length === list.length) continue;
      old.set(i, list); this.links[i] = left;
    }
    // A place or a door keeps two of its ways, or the one it has.
    for (const [i, list] of old) if (held.has(i) && this.links[i]!.length < Math.min(G.keep, list.length)) return undo();
    // Whoever lost a way must still come to all the others who did by a short way round, or people would have to walk far about it.
    const lost = new Set([...old].filter(([i, list]) => this.links[i]!.length && this.links[i]!.length < list.length).map(([i]) => i)), all = [...lost], round = new Map([...lost].slice(0, 1).map((k) => [k, 0])), walk = [...round.keys()];
    for (let n = 0; n < walk.length; n++) { const d = round.get(walk[n]!)!; for (const l of this.links[walk[n]!]!) { const on = d + l.long; if (on < G.about && on < (round.get(l.to) ?? Infinity)) { round.set(l.to, on); walk.push(l.to); } } }
    for (const k of round.keys()) lost.delete(k);
    // Whoever did not is shut in with a few others. They are left without a way, unless there is a door, a place or a way out among them.
    for (const k of lost) {
      if (!this.links[k]!.length) continue;
      const shut = new Set([k]);
      for (const i of shut) { if (held.has(i) || shut.size > G.pocket) return undo(); for (const l of this.links[i]!) shut.add(l.to); }
      for (const i of shut) { if (!old.has(i)) old.set(i, this.links[i]!); this.links[i] = []; }
    }
    return this.stands(discs, all);
  }

  /** Notes what the net gave way to. */
  private stands(discs: readonly { x: number; z: number }[], lost: Iterable<number>): true {
    for (const k of lost) this.parted.add(k);
    this.ways.clear(); this.far.clear();
    this.stood.push(...discs.map(({ x, z }): Point => [x, z]));
    return true;
  }

  /** Adds seats that guests may take, after the net is laid. Like a cover it hangs on the network by one straight way, so nobody's way leads through it. False when nobody could get there. */
  sit(id: string, at: Slot, slots: Slot[], liked: number): boolean {
    const zone = this.zoneAt(at.x, at.z), near = this.about(at.x, at.z, G.direct).filter((k) => this.through(k) && this.links[k]!.length > 0 && this.knots[k]!.zone === zone);
    // A wide way if there is one, and else one that a party walks one behind the other.
    const from = [0, G.slim].map((less) => near.find((k) => this.ground.roomAlong([this.knots[k]!.x, this.knots[k]!.z], [at.x, at.z]) >= G.body + G.margin + less)).find((k) => k !== undefined);
    if (from === undefined) return false;
    const knot = this.knot([at.x, at.z], zone);
    this.link(from, knot, 1.2, G.slim);
    this.places.push({ kind: 'shade', id, zone, knot, at, slots, line: false, inside: false, sort: 0, late: liked });
    return true;
  }

  /** Whether ways lead on through a knot. None do through one that only leads to a cover or to a seat. */
  through(knot: number): boolean { return knot < this.own || (knot >= this.later[0] && knot < this.later[1]); }

  /** Adds ways along paths that are paved after the net is laid, and joins them to it. It is done once, before the net gives way to anything. */
  pave(paths: readonly (readonly Point[])[]): void {
    const first = this.knots.length, most = STYLE.widths.path / 2;
    for (const path of paths) {
      const long = lengthOf(path), n = Math.max(1, Math.round(long / G.step));
      for (let k = 0, last = -1; k <= n; k++) {
        const { at } = pointAlong(path, (long * k) / n);
        if (this.ground.roomAt(at[0], at[1]) < G.body + G.margin + G.least) { last = -1; continue; }
        const me = this.knot(at);
        if (last >= 0) this.link(last, me, most);
        last = me;
      }
    }
    this.later = [first, this.knots.length];
    for (let i = first; i < this.knots.length; i++) for (const k of this.about(this.knots[i]!.x, this.knots[i]!.z, G.link)) if (this.through(k)) this.link(i, k);
    this.ways.clear(); this.far.clear();
  }

  /** Joins knots that lost a way to others near them that are far about now, where the ground between them is clear. It is done once, when all that was put down stands on the ground. */
  rejoin(): void {
    for (const i of this.parted) { const p = this.knots[i]!; if (this.links[i]!.length) for (const k of this.about(p.x, p.z, G.cross)) if (k !== i && this.through(k) && this.links[k]!.length && this.hops(i, k, 3) > 3) this.link(i, k); }
    this.ways.clear(); this.far.clear();
  }

  /** The next knot on the way to a goal, from every knot. The first time it is asked for it is worked out from the goal outward. */
  wayTo(goal: number): Int16Array {
    let way = this.ways.get(goal);
    if (!way) { way = this.search(goal); this.ways.set(goal, way); }
    return way;
  }

  /** How far it is to a goal from every knot, by the way people take, in metres of easy walking. */
  farTo(goal: number): Float32Array { if (!this.far.has(goal)) this.wayTo(goal); return this.far.get(goal)!; }

  private search(goal: number): Int16Array {
    const n = this.knots.length, own = this.own ?? n, [from, to] = this.later ?? [0, 0], next = new Int16Array(n).fill(-1), far = new Float64Array(n).fill(Infinity), heap: number[] = [], costs: number[] = [];
    const push = (k: number, c: number): void => { let i = heap.push(k) - 1; costs.push(c); while (i > 0) { const up = (i - 1) >> 1; if (costs[up]! <= c) break; heap[i] = heap[up]!; costs[i] = costs[up]!; i = up; } heap[i] = k; costs[i] = c; };
    const pop = (): [number, number] => { const k = heap[0]!, c = costs[0]!, last = heap.pop()!, end = costs.pop()!, m = heap.length; if (m) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= m) break; if (j + 1 < m && costs[j + 1]! < costs[j]!) j++; if (costs[j]! >= end) break; heap[i] = heap[j]!; costs[i] = costs[j]!; i = j; } heap[i] = last; costs[i] = end; } return [k, c]; };
    far[goal] = 0; push(goal, 0);
    while (heap.length) { const [k, c] = pop(); if (c > far[k]!) continue; for (const l of this.links[k]!) { const d = c + l.cost; if ((l.to < own || (l.to >= from && l.to < to)) && d < far[l.to]!) { far[l.to] = d; next[l.to] = k; push(l.to, d); } } }
    // Each cover hangs on one knot and leads nowhere, so it is added at the end, and what is found before is the same as without it.
    for (let i = own; i < n; i++) if (i !== goal && !(i >= from && i < to)) { const l = this.links[i]![0]!; far[i] = far[l.to]! + l.cost; next[i] = l.to; }
    this.far.set(goal, Float32Array.from(far));
    return next;
  }

  /** The room beside the straight way between two joined knots. */
  roomOf(a: number, b: number): number { for (const l of this.links[a]!) if (l.to === b) return l.room; return 0; }
}

/** Where the files of the main gate run, in metres to the side of its middle: as many as fit in each opening that its towers and booths leave. It is worked out from the gate as gate.ts builds it. */
export function gateFiles(): number[] {
  const { inner, ends, booths } = STYLE.gate, { tower, booth, edge, pitch, least } = P.gate, solid = [-1, 1].flatMap((s) => [...[...inner, ...ends].map((x) => [x * s - tower, x * s + tower] as const), ...booths.map((x) => [x * s - booth, x * s + booth] as const)]).sort((a, b) => a[0] - b[0]), files: number[] = [];
  let to = solid[0]![1];
  for (const [from, end] of solid) {
    const wide = from - to, middle = (from + to) / 2, n = 1 + Math.max(0, Math.floor((wide - edge * 2) / pitch));
    if (wide > least) for (let i = 0; i < n; i++) files.push(middle + (n > 1 ? (i / (n - 1) - 0.5) * (wide - edge * 2) : 0));
    to = Math.max(to, end);
  }
  return files;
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

