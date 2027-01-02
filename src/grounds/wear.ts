import { EFFECTS } from './effects.ts';
import { mixColors, SURFACE } from './ground.ts';
import type { Layer } from './ground.ts';
import { furnitureOf, standsOf } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { Model } from './model.ts';
import { closed, grow, inside, nearestOn, pointAlong, lengthOf, random } from './shapes.ts';
import type { GradeOf } from './stands.ts';
import { STANDS, STYLE } from './style.ts';
import data from './wear.json';

// How the ground is worn: where it is paved, where feet have made it bare, what is spilled and what is dry, as a picture the ground's shader reads. Then the
// patches in the paving and its potholes. A fair in poor repair has the worn amounts of wear.json and today's fair the tidy ones. Nothing here needs a browser.

/** The amounts, sizes and colours of worn ground. They live in wear.json. */
export const WEAR = data;

/** A place for a stand, and whether anything stands on it. */
export interface WornLot { x: number; z: number; turn: number; scale?: number; empty: boolean }
/** What wears the ground besides the map itself. */
export interface Trodden { worn: boolean; lots: readonly WornLot[]; trees: readonly { x: number; z: number; scale?: number }[] }

/** Every outdoor food lot of a fair, and whether it stands empty. */
export const lotsWorn = (map: GroundsMap, gradeOf: GradeOf): WornLot[] => map.foodLots.flatMap((r) => standsOf(r, map)).map((s, i) => ({ ...s, empty: gradeOf(i) === null }));

/** The straight pieces of people's ways that cross bare lawn, each once. */
export function tracksOf({ knots, links, own, ground }: { knots: readonly { x: number; z: number; zone: number }[]; links: readonly (readonly { to: number; long: number }[])[]; own: number; ground: { isPaved(x: number, z: number): boolean } }): [Point, Point][] {
  return knots.slice(0, own).flatMap((a, i) => links[i]!.flatMap(({ to, long }): [Point, Point][] => { const b = knots[to]!; return to > i && to < own && a.zone >= 0 && b.zone >= 0 && long < data.track.most && !ground.isPaved((a.x + b.x) / 2, (a.z + b.z) / 2) ? [[[a.x, a.z], [b.x, b.z]]] : []; }));
}

/** The worn amount of something at a fair in poor repair, or the tidy one. */
const amount = (of: { worn: number; tidy: number }, worn: boolean): number => (worn ? of.worn : of.tidy);

/** A sheet of square metres to paint on. What is painted twice keeps the stronger. */
export class Sheet {
  readonly columns: number;
  readonly rows: number;
  cells: Float32Array;
  constructor({ width, height }: { width: number; height: number }) { this.columns = Math.ceil(width); this.rows = Math.ceil(height); this.cells = new Float32Array(this.columns * this.rows); }

  private put(row: number, from: number, to: number, power: number): void { for (let i = Math.max(0, from), end = Math.min(this.columns - 1, to); i <= end; i++) { const k = row * this.columns + i; if (this.cells[k]! < power) this.cells[k] = power; } }

  /** Fills an outline, a row of cells at a time. */
  area(ring: readonly Point[], power = 1): void {
    const u = ring.map((p) => p[0] + this.columns / 2 - 0.5), v = ring.map((p) => p[1] + this.rows / 2 - 0.5);
    for (let row = Math.max(0, Math.ceil(Math.min(...v))); row <= Math.min(this.rows - 1, Math.max(...v)); row++) {
      const cuts: number[] = [];
      for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; if (v[i]! > row !== v[j]! > row) cuts.push(u[i]! + ((row - v[i]!) / (v[j]! - v[i]!)) * (u[j]! - u[i]!)); }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) this.put(row, Math.ceil(cuts[i]!), Math.floor(cuts[i + 1]!), power);
    }
  }

  /** A round spot that fades toward its edge. */
  spot([x, z]: Point, reach: number, power: number): void {
    const u = x + this.columns / 2 - 0.5, v = z + this.rows / 2 - 0.5;
    for (let row = Math.max(0, Math.ceil(v - reach)); row <= Math.min(this.rows - 1, v + reach); row++) for (let i = Math.ceil(u - reach); i <= u + reach; i++) this.put(row, i, i, power * Math.min(1, 1.6 * (1 - Math.hypot(i - u, row - v) / reach)));
  }

  /** A strip along a line. */
  line([a, b]: readonly [Point, Point], wide: number, power: number): void {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.4));
    for (let i = 0; i <= n; i++) this.spot([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], wide, power);
  }

  /** Softens every edge by a number of cells. */
  blur(by: number): void {
    // Along the rows, and then down the columns with a whole row of sums at a time, so the cells are read in the order they lie in.
    const { columns: w, rows: h } = this, share = 1 / (by * 2 + 1);
    for (let twice = 0; twice < 2; twice++) {
      const from = this.cells, over = new Float32Array(from.length), to = new Float32Array(from.length), sums = new Float32Array(w);
      for (let row = 0; row < h; row++) { const at = row * w, end = at + w - 1; let sum = 0; for (let i = -by; i <= by; i++) sum += from[at + Math.min(w - 1, Math.max(0, i))]!; for (let k = at; k <= end; k++) { over[k] = sum * share; sum += from[k + by + 1 > end ? end : k + by + 1]! - from[k - by < at ? at : k - by]!; } }
      for (let i = -by; i <= by; i++) { const at = Math.min(h - 1, Math.max(0, i)) * w; for (let k = 0; k < w; k++) sums[k]! += over[at + k]!; }
      for (let row = 0; row < h; row++) { const at = row * w, next = Math.min(h - 1, row + by + 1) * w, gone = Math.max(0, row - by) * w; for (let k = 0; k < w; k++) { to[at + k] = sums[k]! * share; sums[k]! += over[next + k]! - over[gone + k]!; } }
      this.cells = to;
    }
  }
}

/** A patch before a stand or on its lot: across, and from one depth to another, on the ground of the fair. */
function before({ x, z, turn }: WornLot, wide: number, near: number, far: number): Point[] {
  const c = Math.cos(turn), s = Math.sin(turn);
  return ([[-wide / 2, near], [wide / 2, near], [wide / 2, far], [-wide / 2, far]] as const).map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
}

/** The ground's wear, a cell for each metre, four bytes a cell: paved, bare, spilled on, and dry. */
export function wearField(map: GroundsMap, layers: readonly Layer[], { worn, lots, trees }: Trodden): { columns: number; rows: number; bytes: Uint8Array } {
  const { frame, site, gatedGrounds } = map.bounds, sheets = Array.from({ length: 4 }, () => new Sheet(frame)), [paved, bare, spilled, dry] = sheets as [Sheet, Sheet, Sheet, Sheet], next = random(data.seed);
  for (const { surface, model } of layers) if (surface !== SURFACE.grass && surface !== SURFACE.water) for (let i = 0; i < model.points.length; i += 9) paved.area([0, 3, 6].map((k): Point => [model.points[i + k]!, model.points[i + k + 2]!]));
  for (const t of trees) bare.spot([t.x, t.z], data.tree.reach * (t.scale ?? 1), data.tree.power);
  const { apron, stain, lot } = data;
  for (const l of lots) {
    const k = l.scale ?? 1, wide = STANDS.empty.wide * k, deep = STANDS.empty.deep * k;
    // Feet have spread it a little past the line.
    if (l.empty) { bare.area(before(l, wide + lot.more, -(deep + lot.more) / 2, (deep + lot.more) / 2), amount(lot, worn)); continue; }
    bare.area(before(l, wide + apron.more, apron.out - apron.deep / 2, apron.out + apron.deep / 2 + deep / 4), amount(apron, worn));
    for (let i = 0; i < stain.each; i++) { const [at] = before(l, (next() - 0.5) * 2 * stain.wide * 2, stain.near + next() * (stain.far - stain.near), 0); spilled.spot(at!, stain.least + next() * (stain.most - stain.least) + 0.6, amount(stain, worn) * (0.5 + next() * 0.5)); }
  }
  for (const p of map.parcels) if (p.polygon) dry.area(p.polygon, data.dry.parcel);
  // Nobody waters the land outside the fence.
  const outside = new Sheet(frame);
  outside.area(site.polygon); const held = new Sheet(frame); for (const g of gatedGrounds) held.area(g.polygon);
  outside.cells.forEach((v, i) => { if (v && !held.cells[i]) dry.cells[i] = Math.max(dry.cells[i]!, data.dry.outside); });
  for (const s of sheets) s.blur(data.blur);
  const bytes = new Uint8Array(paved.cells.length * 4);
  sheets.forEach((s, k) => s.cells.forEach((v, i) => { bytes[i * 4 + k] = Math.round(v * 255); }));
  return { columns: paved.columns, rows: paved.rows, bytes };
}

/** What stands on the ground, as the crowd knows it: outlines, round things and thin lines, each with what it is. */
export interface Standing { rings: readonly { ring: readonly Point[]; what: string }[]; rounds: readonly { at: Point; r: number; what: string }[]; lines: readonly { line: readonly Point[]; what: string }[] }

/** The soft shade right round the foot of all that stands on the ground, where less of the sky gets to, a byte for each metre. Open ground inside a pen or under a ride has none. */
export function contactField(frame: { width: number; height: number }, { rings, rounds, lines }: Standing): { columns: number; rows: number; bytes: Uint8Array } {
  const sheet = new Sheet(frame), { blur, kinds, round, line } = EFFECTS.contact, much = (what: string): number => (kinds as Record<string, number>)[what] ?? 0;
  for (const { ring, what } of rings) if (much(what)) sheet.area(ring, much(what));
  for (const { line: l, what } of lines) if (much(what)) for (let i = 0; i + 1 < l.length; i++) sheet.line([l[i]!, l[i + 1]!], line, much(what));
  sheet.blur(blur);
  for (const { at, r, what } of rounds) if (much(what)) sheet.spot(at, r + round, much(what));
  return { columns: sheet.columns, rows: sheet.rows, bytes: Uint8Array.from(sheet.cells, (v) => Math.round(v * 255)) };
}

/** Adds the shade under round things that come later, such as the tables and benches. */
export function contactUnder(frame: { width: number; height: number }, bytes: Uint8Array, things: readonly { at: Point; r: number }[]): void {
  const sheet = new Sheet(frame), { others, round } = EFFECTS.contact;
  for (const { at, r } of things) sheet.spot(at, r * 0.8 + round, others);
  sheet.cells.forEach((v, i) => { if (v) bytes[i] = Math.max(bytes[i]!, Math.round(v * 255)); });
}

/** Treads the ways of people that cross the lawns into the ground's wear. They come later than the rest, once the network is laid. */
export function tread(map: GroundsMap, bytes: Uint8Array, tracks: readonly (readonly [Point, Point])[], worn: boolean): void {
  const bare = new Sheet(map.bounds.frame);
  for (const line of tracks) bare.line(line, data.track.wide, amount(data.track, worn));
  bare.blur(data.blur);
  bare.cells.forEach((v, i) => { const k = i * 4 + 1; bytes[k] = Math.max(bytes[k]!, Math.round(v * 255)); });
}

/** The ways of people over the grass that lies open on the paving, some of them each once: where feet cut a corner often enough to wear it. */
export function cutsOf({ knots, links, own }: { knots: readonly { x: number; z: number }[]; links: readonly (readonly { to: number; long: number }[])[]; own: number }, lawns: readonly { x: number; z: number; r: number }[]): [Point, Point][] {
  const { every, deep } = data.lawn;
  return knots.slice(0, own).flatMap((a, i) => links[i]!.flatMap(({ to, long }): [Point, Point][] => { const b = knots[to]!, way: [Point, Point] = [[a.x, a.z], [b.x, b.z]]; return to > i && to < own && (i + to) % every === 0 && long < data.track.most && lawns.some((l) => nearestOn([l.x, l.z], way).distance < l.r * deep) ? [way] : []; }));
}

/** Sows the lawns into the ground's wear: where they are the paving gives way to the grass below it, with the soft edge that all paving has, and the cuts are trodden bare. Lawns with a kerb keep a little inside it. */
export function sow(map: GroundsMap, bytes: Uint8Array, { open, grass }: { open: readonly { x: number; z: number; r: number }[]; grass: readonly { x: number; z: number; r: number }[] }, cuts: readonly (readonly [Point, Point])[], worn: boolean): void {
  const { lawn } = data, green = new Sheet(map.bounds.frame), bare = new Sheet(map.bounds.frame), dry = lawn.dry[worn ? 'worn' : 'tidy'];
  for (const [list, more] of [[open, lawn.more], [grass, -lawn.kerb]] as const) for (const { x, z, r } of list) green.area(Array.from({ length: 20 }, (_, k): Point => [x + Math.sin((k * Math.PI) / 10) * (r + more), z + Math.cos((k * Math.PI) / 10) * (r + more)]));
  for (const cut of cuts) bare.line(cut, lawn.wide, amount(lawn, worn));
  green.blur(data.blur); bare.blur(data.blur);
  green.cells.forEach((v, i) => { if (!v) return; const k = i * 4; bytes[k] = Math.min(bytes[k]!, Math.round((1 - v) * 255)); bytes[k + 1] = Math.max(bytes[k + 1]!, Math.round(bare.cells[i]! * v * 255)); bytes[k + 3] = Math.max(bytes[k + 3]!, Math.round(dry * v * 255)); });
}

/** One patch or pothole: where it is, its outline and its colour. */
export interface Flaw { at: Point; ring: Point[]; color: string }

/** A spot somewhere on the paving guests use: on a way, on the food street or in a ride area, and whether the last is asphalt. */
function pavedSpot(map: GroundsMap, next: () => number): { at: Point; asphalt: boolean } {
  const fields = [map.foodSpine.polygon, ...map.rideAreas.map((r) => r.polygon)], pick = next();
  if (pick < 0.45) { const w = map.walkways[Math.floor(next() * map.walkways.length)]!, { at, along } = pointAlong(w.line, next() * lengthOf(w.line)), off = (next() - 0.5) * (w.width ?? STYLE.widths.path) * 0.8; return { at: [at[0] - along[1] * off, at[1] + along[0] * off], asphalt: false }; }
  const k = pick < 0.66 ? 0 : 1 + Math.floor(next() * map.rideAreas.length), ring = fields[k]!, xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs);
  for (;;) { const at: Point = [x0 + next() * (Math.max(...xs) - x0), z0 + next() * (Math.max(...zs) - z0)]; if (inside(at, ring) && nearestOn(at, closed(ring)).distance > 1.5) return { at, asphalt: k > 0 }; }
}

/** The mended patches in the paving and its potholes. They keep off the brick of the food street and out of the buildings. */
export function flawsOf(map: GroundsMap, worn: boolean): { patches: Flaw[]; potholes: Flaw[] } {
  const next = random(data.seed + 1), { patches: P, potholes: H } = data, spine = map.foodSpine.line, built = map.buildings.map((b) => grow(b.polygon, 2));
  const some = (count: number, make: (at: Point, asphalt: boolean) => Flaw): Flaw[] => { const list: Flaw[] = []; for (let tries = 0; list.length < count && tries < count * 20; tries++) { const { at, asphalt } = pavedSpot(map, next); if (nearestOn(at, spine).distance > STYLE.widths.brick / 2 + P.most && !built.some((b) => inside(at, b))) list.push(make(at, asphalt)); } return list; };
  const size = (least: number, most: number): number => least + next() * (most - least);
  return {
    patches: some(amount(P, worn), (at, asphalt) => { const w = size(P.least, P.most) / 2, d = size(P.least, P.most) / 2, a = (next() - 0.5) * 2 * P.turn, c = Math.cos(a), s = Math.sin(a), colors = asphalt ? P.onAsphalt : P.colors; return { at, color: colors[Math.floor(next() * colors.length)]!, ring: ([[-w, -d], [w, -d], [w, d], [-w, d]] as const).map(([u, v]) => [at[0] + u * c + v * s, at[1] - u * s + v * c]) }; }),
    potholes: some(amount(H, worn), (at) => { const r = size(H.least, H.most); return { at, color: H.color, ring: Array.from({ length: H.corners }, (_, i) => { const a = (i / H.corners) * 2 * Math.PI, far = r * (1 - next() * H.rough); return [at[0] + Math.sin(a) * far * 1.25, at[1] + Math.cos(a) * far]; }) }; }),
  };
}

/** The round of pale paving that each ride stands on, with a broken line near its edge. It sets the rides apart from the asphalt between them. */
export function padsOf(map: GroundsMap): { at: Point; r: number }[] {
  return furnitureOf(map).rides.map(({ kind, at }) => ({ at, r: (STYLE.rideRoom as Record<string, number>)[kind]! * data.pads.share }));
}

/** The layers of the ground with the patches and the potholes laid in, right over the paths and under the brick. */
export function withFlaws(layers: readonly Layer[], { patches, potholes }: ReturnType<typeof flawsOf>, pads: ReturnType<typeof padsOf> = [], worn = false): Layer[] {
  const over = layers.findIndex((l) => l.surface === SURFACE.paved) + 1, model = new Model(), { rim, rimColor } = data.potholes;
  const { corners: n, line, in: off, dash, ink, faint } = data.pads, turn = (at: Point, r: number, k: number): Point => [at[0] + Math.sin((k / n) * 2 * Math.PI) * r, at[1] + Math.cos((k / n) * 2 * Math.PI) * r];
  for (const { at, r } of pads) model.sheet(Array.from({ length: n }, (_, k) => turn(at, r, k)), 0, worn ? data.pads.worn : data.pads.tidy);
  for (const { at, r } of pads) for (let k = 0; k < n; k += dash) model.sheet([turn(at, r - off, k), turn(at, r - off, k + 1), turn(at, r - off - line, k + 1), turn(at, r - off - line, k)], 0, worn ? faint : ink);
  for (const { ring, color } of patches) model.sheet(ring, 0, color);
  for (const { at, ring, color } of potholes) { model.sheet(ring.map(([x, z]): Point => [at[0] + (x - at[0]) * rim, at[1] + (z - at[1]) * rim]), 0, rimColor); model.sheet(ring, 0, color); model.sheet(ring.map(([x, z]): Point => [at[0] + (x - at[0]) * 0.6, at[1] + (z - at[1]) * 0.6 - 0.05]), 0, mixColors(color, '#000000', 0.25)); }
  return [...layers.slice(0, over), ...(model.triangles ? [{ surface: SURFACE.paved, model }] : []), ...layers.slice(over)];
}

/** A picture of cracks that repeats without a seam, one byte a cell. */
export function crackPicture(): Uint8Array {
  const { size: n, count, step, least, most, wide, wider, bend, branch } = data.cracks, cells = new Uint8Array(n * n), next = random(data.seed + 2);
  const dot = (x: number, y: number, r: number, power: number): void => { for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++) for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) { const k = (((j % n) + n) % n) * n + (((i % n) + n) % n), v = 255 * power * Math.min(1, Math.max(0, r + 0.5 - Math.hypot(i - x, j - y))); if (cells[k]! < v) cells[k] = v; } };
  const crack = (x: number, y: number, a: number, long: number, w: number): void => { for (let i = 0; i < long; i++) { a += (next() - 0.5) * 2 * bend; for (let k = 0; k < step; k++) { x += Math.cos(a); y += Math.sin(a); dot(x, y, w / 2, Math.min(1, 0.5 + w * 0.25)); } if (w > 1 && next() < branch) crack(x, y, a + (next() < 0.5 ? 1 : -1) * (0.6 + next() * 0.8), Math.floor(long * 0.45), w * 0.7); } };
  for (let i = 0; i < count; i++) crack(next() * n, next() * n, next() * 6.3, Math.round(least + next() * (most - least)), wide + next() * wider);
  return cells;
}
