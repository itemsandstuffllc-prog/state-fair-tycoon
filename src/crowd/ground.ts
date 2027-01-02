import { parkedCarts } from '../grounds/carts.ts';
import { stallGround } from '../grounds/games.ts';
import { dairyOutside } from '../grounds/dairy-plan.ts';
import { glasshousesOf } from '../grounds/glasshouse-plan.ts';
import { boothsOf, furnitureOf, servicesOf, slideOf, stallsOf, standsOf, wayOut, yardsOf } from '../grounds/layout.ts';
import type { Copy } from '../grounds/layout.ts';
import { hallWays, mainWays } from '../grounds/map.ts';
import type { GroundsMap, Point } from '../grounds/map.ts';
import { cornersOf } from '../grounds/pens.ts';
import { LANDMARK_CAROUSEL } from '../grounds/rides.ts';
import { plainBricksOf, showcasesOf } from '../grounds/showcase-plan.ts';
import { closed, grow, inside, nearestOn, pointAlong, lengthOf, turnTo } from '../grounds/shapes.ts';
import { boardOn, plainGrade, standGround, standLook } from '../grounds/stands.ts';
import type { Grade, GradeOf } from '../grounds/stands.ts';
import { STANDS, STYLE } from '../grounds/style.ts';
import { CROWD } from './settings.ts';
import { blocksOf, edgeOf } from './theater.ts';

// Where a guest may stand and walk, as a picture of the ground in square cells. It knows everything that stands on the grounds and nothing about drawing.

const G = CROWD.ground, B = CROWD.blocks;

/** A stand with where its counter is. */
export interface Stand { x: number; z: number; turn: number; scale: number; row: string; zone: string; wide: number; back: number; front: number; index: number; grade: Grade }

/** Every outdoor food stand, by its lot's place in the count, with the ground its body covers. A long truck covers more than a hut, so what is solid follows the body that the page draws for the stand's grade. */
export function standsIn(map: GroundsMap, gradeOf: GradeOf = plainGrade): Stand[] {
  let index = 0;
  return map.foodLots.flatMap((row) => standsOf(row, map).flatMap((s): Stand[] => {
    const at = index++, grade = gradeOf(at);
    // Guests may walk over an empty lot, but not through its board.
    if (grade === null) return [];
    const k = s.scale ?? 1, { wide, back, front } = standGround(standLook(at, grade).type);
    return [{ x: s.x, z: s.z, turn: s.turn, scale: STANDS.scale * k, row: row.id, zone: row.zone ?? '', wide: wide * k, back: back * k, front: front * k, index: at, grade }];
  }));
}

/** A patch on a thing's own ground: across from one side to the other, and from its back to its front. */
const patch = (x: number, z: number, turn: number, wide: number, back: number, front: number): Point[] => { const m = (back + front) / 2; return cornersOf({ x: x + Math.sin(turn) * m, z: z + Math.cos(turn) * m, turn, wide, deep: front - back }); };

/** Everything solid on the grounds: outlines, round things and thin lines, with how much room each needs. */
export interface Solids { rings: { ring: readonly Point[]; what: string; gap: number }[]; rounds: { at: Point; r: number; what: string }[]; lines: { line: readonly Point[]; r: number; what: string }[] }

/** A spot of the bowl before the big outdoor stage, on the ground of the fair. The deck is its middle and turn the way to the audience. */
const inBowl = (deck: Point, turn: number, [x, z]: Point): Point => { const c = Math.cos(turn), s = Math.sin(turn); return [deck[0] + x * c + z * s, deck[1] - x * s + z * c]; };

/** The outlines of the benches before the big outdoor stage as they are drawn, by row from the front, with how high the ground and the bench on it are. */
export const benchesOf = (deck: Point, turn: number): { row: number; ring: Point[]; ground: number; high: number }[] => blocksOf().filter((b) => b.kind === 'bench').map((b) => ({ row: b.row, ground: b.y, high: b.high, ring: patch(b.x, b.z, b.turn, b.wide, -b.deep / 2, b.deep / 2).map((p) => inBowl(deck, turn, p)) }));

/** Lists everything that a guest may not walk through. */
export function solidsOf(map: GroundsMap, gradeOf: GradeOf = plainGrade): Solids {
  const { rides, lamps, trees, fences } = furnitureOf(map), s: Solids = { rings: [], rounds: [], lines: [] };
  const ring = (points: readonly Point[], what: string, gap = 0): void => { s.rings.push({ ring: points, what, gap }); }, round = (at: Point, r: number, what: string): void => { s.rounds.push({ at, r, what }); };
  for (const b of map.buildings) ring(b.polygon, b.kind === 'stage' ? 'stage' : 'building', 0.2);
  for (const w of map.water) ring(w.polygon, 'water', B.water);
  for (const t of standsIn(map, gradeOf)) ring(patch(t.x, t.z, t.turn, t.wide, t.back, t.front), 'stand');
  let lot = 0;
  for (const row of map.foodLots) for (const t of standsOf(row, map)) if (gradeOf(lot++) === null) s.lines.push({ line: boardOn(t), r: B.board, what: 'board' });
  for (const row of map.merchandise) for (const b of boothsOf(row, map)) ring(patch(b.x, b.z, b.turn, B.booth, -B.booth / 2, B.booth / 2), 'booth');
  for (const t of stallsOf(map)) { const { wide, back, front } = stallGround(t.kind); ring(patch(t.x, t.z, t.turn, wide, back, front), 'stall'); }
  for (const h of servicesOf(map)) if (!h.indoors) ring(h.kind === 'restroom' ? patch(h.at[0], h.at[1], h.turn, B.restroom.wide, B.restroom.back, B.restroom.front) : patch(h.at[0], h.at[1], h.turn, B.hut, -B.hut / 2, B.hut / 2), 'hut');
  for (const y of yardsOf(map)) ring(cornersOf(y), 'pen', B.pen);
  // A funhouse is a building with a door. Every other ride needs the round of ground it moves over.
  for (const r of rides) if (r.kind === 'funhouse') ring(patch(r.at[0], r.at[1], r.turn, 15.2, -4.2, 2.8), 'building'); else round(r.at, (STYLE.rideRoom as Record<string, number>)[r.kind]! * B.ride, 'ride');
  const spots = B.spots as Record<string, number>, faces = (at: Point): number => { const way = mainWays(map).map((w) => nearestOn(at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at; return turnTo([way[0] - at[0], way[1] - at[1]]); };
  for (const f of [...map.landmarks, ...map.stages, ...map.attractions]) {
    if (!f.at || ('building' in f && f.building)) continue;
    const look = f.look ?? '', at = f.at, turn = faces(at);
    if (spots[look]) round(at, look === 'carousel' ? (spots[look] * LANDMARK_CAROUSEL) / 9 : spots[look], look);
    if (look === 'amphitheater') { ring(patch(at[0], at[1], turn, 17, -15, -5), 'stage'); ring(edgeOf().map((p) => inBowl([at[0] - Math.sin(turn) * 10, at[1] - Math.cos(turn) * 10], turn, p)), 'bowl'); }
    if (look === 'timber-stage') round(at, 8.6, 'stage');
    if (look === 'mesh-house') ring(patch(at[0], at[1], turn, 16.6, -5.4, 5.4), 'building');
    if (look === 'timber-arch') for (const x of [-5, 5]) round([at[0] + Math.cos(turn) * x, at[1] - Math.sin(turn) * x], 1.9, 'gate');
  }
  // The tables and bins before the dairy building.
  for (const { at, r } of dairyOutside(map)) round(at, r, 'table');
  // What the showcase hall and the gallery put on the ground before them. The terrace of the hall is as high as a person, and its steps go with it.
  for (const h of showcasesOf(map)) { ring(h.terrace, 'terrace', 0.1); ring(h.steps, 'terrace', 0.1); }
  for (const h of [...showcasesOf(map), ...plainBricksOf(map)]) for (const { kind, at, r } of h.standing) round(at, r, kind);
  for (const g of glasshousesOf(map)) ring(g.house, 'building', 0.3);
  const slide = slideOf(map);
  if (slide) ring(patch(slide.x, slide.z, slide.turn, STYLE.slide.width + 7, -STYLE.slide.length / 2 - 0.5, STYLE.slide.length / 2 + 4), 'ride');
  for (const l of map.landmarks) if (l.line) {
    const long = lengthOf(l.line), n = Math.round(long / STYLE.lift.towerEvery);
    for (let i = 1; i < n; i++) round(pointAlong(l.line, (long * i) / n).at, B.tower, 'tower');
    // The pens of the stations, which are open on one side.
    [0, long].forEach((d, i) => { const { at, along } = pointAlong(l.line!, d); ring(patch(at[0], at[1], turnTo(i ? along : [-along[0], -along[1]]), 18, -12, 7), 'lift'); });
  }
  for (const g of map.gates) {
    const out = wayOut(g, map), turn = turnTo(out), at = (x: number, z: number): Point => [g.at[0] + Math.cos(turn) * x + Math.sin(turn) * z, g.at[1] - Math.sin(turn) * x + Math.cos(turn) * z];
    if (g.main) {
      const { inner, ends, booths } = STYLE.gate;
      for (const side of [-1, 1]) { for (const x of [...inner, ...ends]) { const p = at(x * side, 0); ring(patch(p[0], p[1], turn, 3.6, -1.8, 1.8), 'gate'); } for (const x of booths) { const p = at(x * side, 0); ring(patch(p[0], p[1], turn, 7.4, -2.3, 2.1), 'gate'); } }
    } else {
      for (const x of [-7, 7]) round(at(x, 0), 1, 'gate');
      const hut = at(4.6, -2.4);
      ring(patch(hut[0], hut[1], turn, 2.8, -1.4, 1.4), 'gate');
    }
  }
  const panel = (f: Copy): readonly Point[] => { const half = (STYLE.fence.every * (f.scale ?? 1)) / 2, c = Math.cos(f.turn) * half, k = Math.sin(f.turn) * half; return [[f.x - c, f.z + k], [f.x + c, f.z - k]]; };
  for (const f of [...fences.fair, ...fences.plots]) s.lines.push({ line: panel(f), r: B.fence, what: 'fence' });
  for (const t of [...trees.oaks, ...trees.pines]) round([t.x, t.z], B.tree, 'tree');
  for (const l of lamps) round(l, B.lamp, 'lamp');
  for (const c of parkedCarts(map)) round([c.x, c.z], B.cart, 'cart');
  return s;
}

/** The ground in cells: how far the middle of each is from anything solid, and what it is paved with. */
export class Ground {
  /** Cells across and down. */
  readonly wide: number;
  readonly deep: number;
  /** Metres from the middle of each cell to the nearest solid thing, below zero inside one. */
  readonly room: Float32Array;
  /** 1 where the ground is made for walking: walkways, the food street, the ride areas, plazas and forecourts. */
  readonly paved: Uint8Array;
  private readonly left: number;
  private readonly top: number;

  constructor(map: GroundsMap, solids: Solids = solidsOf(map)) {
    const { width, height } = map.bounds.frame, c = G.cell;
    this.wide = Math.ceil(width / c); this.deep = Math.ceil(height / c); this.left = -width / 2; this.top = -height / 2;
    const n = this.wide * this.deep, room = this.room = new Float32Array(n).fill(1e3);
    this.paved = new Uint8Array(n);
    for (const { ring, gap } of solids.rings) this.fill(ring, gap + 1.5, (p, d) => { const i = this.cellOf(p[0], p[1]); room[i] = Math.min(room[i]!, inside(p, ring) ? Math.max(-1, -d - gap) : d - gap); }, ring);
    for (const { at, r } of solids.rounds) this.near([at], r + 1.5, (p, i) => { room[i] = Math.min(room[i]!, Math.max(-1, Math.hypot(p[0] - at[0], p[1] - at[1]) - r)); });
    for (const { line, r } of solids.lines) this.near(line, r + 1.5, (p, i) => { room[i] = Math.min(room[i]!, nearestOn(p, line).distance - r); });
    // Nobody walks off the edge of the map.
    for (let i = 0; i < n; i++) { const a = i % this.wide, b = Math.floor(i / this.wide); if (a < 3 || b < 3 || a >= this.wide - 3 || b >= this.deep - 3) room[i] = -1; }
    this.spread();
    this.pave(map);
  }

  /** The cell a spot is in, or -1 off the map. */
  cellOf(x: number, z: number): number { const i = Math.floor((x - this.left) / G.cell), j = Math.floor((z - this.top) / G.cell); return i < 0 || j < 0 || i >= this.wide || j >= this.deep ? -1 : j * this.wide + i; }

  /** The middle of a cell. */
  middle(cell: number): Point { return [this.left + ((cell % this.wide) + 0.5) * G.cell, this.top + (Math.floor(cell / this.wide) + 0.5) * G.cell]; }

  /** How far a spot is from anything solid, in metres, read between the middles of the four cells round it. A little is taken off, so that it says less rather than more. */
  roomAt(x: number, z: number): number {
    const u = (x - this.left) / G.cell - 0.5, v = (z - this.top) / G.cell - 0.5, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i + 1 >= this.wide || j + 1 >= this.deep) return 0;
    const { room } = this, k = j * this.wide + i, a = u - i, b = v - j;
    return Math.max(0, (room[k]! * (1 - a) + room[k + 1]! * a) * (1 - b) + (room[k + this.wide]! * (1 - a) + room[k + this.wide + 1]! * a) * b - G.unsure);
  }

  /** The least room along a straight line. */
  roomAlong(a: Point, b: Point): number {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5) || 1;
    let least = Infinity;
    for (let i = 0; i <= n && least > 0; i++) least = Math.min(least, this.roomAt(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n));
    return least;
  }

  /** Puts something round on the ground after the network is laid. The ways stay as they are, so it has to be clear of them, and whoever cuts across open ground walks round it. */
  stand(at: Point, r: number): void { this.near([at], r + 4, (p, i) => { this.room[i] = Math.min(this.room[i]!, Math.max(-1, Math.hypot(p[0] - at[0], p[1] - at[1]) - r)); }); }

  /** True when a spot is made for walking. */
  isPaved(x: number, z: number): boolean { const i = this.cellOf(x, z); return i >= 0 && this.paved[i] === 1; }

  /** True when a straight line is over paving all the way. */
  pavedAlong(a: Point, b: Point): boolean { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1; for (let i = 0; i <= n; i++) if (!this.isPaved(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; }

  private near(points: readonly Point[], margin: number, hit: (p: Point, cell: number) => void): void {
    const c = G.cell, xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
    const a = Math.max(0, Math.floor((Math.min(...xs) - margin - this.left) / c)), b = Math.min(this.wide - 1, Math.floor((Math.max(...xs) + margin - this.left) / c)), d = Math.max(0, Math.floor((Math.min(...zs) - margin - this.top) / c)), e = Math.min(this.deep - 1, Math.floor((Math.max(...zs) + margin - this.top) / c));
    for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) hit([this.left + (i + 0.5) * c, this.top + (j + 0.5) * c], j * this.wide + i);
  }

  private fill(ring: readonly Point[], margin: number, hit: (p: Point, d: number) => void, edge: readonly Point[]): void { const line = closed(edge); this.near(ring, margin, (p) => hit(p, nearestOn(p, line).distance)); }

  /** Carries the distances outward over the whole ground in two sweeps. The steps are a little short, so a distance is never too long. */
  private spread(): void {
    const { room, wide, deep } = this, one = 0.95 * G.cell, slant = 1.34 * G.cell;
    for (let j = 0; j < deep; j++) for (let i = 0, k = j * wide; i < wide; i++, k++) {
      let v = room[k]!;
      if (i > 0) v = Math.min(v, room[k - 1]! + one);
      if (j > 0) { v = Math.min(v, room[k - wide]! + one); if (i > 0) v = Math.min(v, room[k - wide - 1]! + slant); if (i < wide - 1) v = Math.min(v, room[k - wide + 1]! + slant); }
      room[k] = v;
    }
    for (let j = deep - 1; j >= 0; j--) for (let i = wide - 1, k = j * wide + i; i >= 0; i--, k--) {
      let v = room[k]!;
      if (i < wide - 1) v = Math.min(v, room[k + 1]! + one);
      if (j < deep - 1) { v = Math.min(v, room[k + wide]! + one); if (i > 0) v = Math.min(v, room[k + wide - 1]! + slant); if (i < wide - 1) v = Math.min(v, room[k + wide + 1]! + slant); }
      room[k] = v;
    }
  }

  private pave(map: GroundsMap): void {
    const { paved } = this, area = (ring: readonly Point[]): void => this.near(ring, 0, (p, i) => { if (!paved[i] && inside(p, ring)) paved[i] = 1; });
    for (const w of [...map.walkways, ...hallWays(map), map.foodSpine]) for (let i = 0; i + 1 < w.line.length; i++) { const part = [w.line[i]!, w.line[i + 1]!], half = (w.width ?? STYLE.widths.path) / 2; this.near(part, half, (p, k) => { if (nearestOn(p, part).distance < half) paved[k] = 1; }); }
    area(map.foodSpine.polygon);
    for (const r of map.rideAreas) area(r.polygon);
    for (const b of map.buildings) if (b.public !== false && b.zone) area(grow(b.polygon, STYLE.widths.apron));
    for (const g of glasshousesOf(map)) area(g.yard);
    for (const h of showcasesOf(map)) { area(h.plaza); area(h.path); }
    const gate = map.gates.find((g) => g.main)!, out = wayOut(gate, map), half = STYLE.gate.span / 2 + 6;
    area([[-half, -34], [half, -34], [half, 16], [-half, 16]].map(([a, b]): Point => [gate.at[0] - out[1] * a! + out[0] * b!, gate.at[1] + out[0] * a! + out[1] * b!]));
    for (const row of [...map.foodLots, ...map.merchandise]) if (row.line) for (let i = 0; i + 1 < row.line.length; i++) { const part = [row.line[i]!, row.line[i + 1]!]; this.near(part, 5.5, (p, k) => { if (nearestOn(p, part).distance < 5.5) paved[k] = 1; }); }
  }
}
