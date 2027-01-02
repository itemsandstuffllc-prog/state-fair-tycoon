import type { Parts } from './buildings.ts';
import type { Point } from './map.ts';
import type { Model, Vec } from './model.ts';
import { flat, lean, oval, rod, starRing } from './pieces.ts';
import data from './ride-looks.json';

// What the rides are put together from: lattice beams, round tubes, decks, painted panels, scallops, lamps, horses and seats. Each ride has a plain form for Low and for far off, and a fine one for close up.

/** The themes, names and colours of the rides, and from what height their fine forms show. They live in ride-looks.json. */
export const LOOKS = data;

const C = data.colors, TURN = 2 * Math.PI;

/** The paints of one ride and the name on its signs. */
export interface RideLook { main: string; second: string; accent: string; name: string }

/** All that a ride is drawn with: its paints, whether this is the fine form, whether the fair is in poor repair, and luck that is the same every time. */
export interface Brush extends RideLook { p: Parts; fine: boolean; worn: boolean; next: () => number }

/** Runs some drawing at even spaces round a circle, each with its front to the outside. */
export function round(b: Pick<Brush, 'p'>, n: number, r: number, y: number, draw: (k: number) => void, start = 0): void {
  for (let k = 0; k < n; k++) { const a = ((k + start) / n) * TURN, x = Math.sin(a) * r, z = Math.cos(a) * r; b.p.solid.at(x, y, z, a, () => b.p.glow.at(x, y, z, a, () => b.p.signs.at(x, y, z, a, () => draw(k)))); }
}

/** A spot on a circle that lies flat. */
export const spot = (a: number, r: number, y: number): Vec => [Math.sin(a) * r, y, Math.cos(a) * r];

/** The paint of a panel, or another that it was mended with at a run-down fair. */
export const mended = ({ worn, next }: Pick<Brush, 'worn' | 'next'>, color: string): string => (worn && next() * 10 < data.patch ? C.patch : color);

/** A tube bent into a ring: upright and facing along z, or lying flat. The colours take turns round it. */
export function tube(m: Model, r: number, [x, y, z]: Vec, thick: number, color: string | readonly string[], parts = 40, { sides = 6, lying = false } = {}): void {
  const list = typeof color === 'string' ? [color] : color, at = (i: number, j: number): Vec => { const a = (i / parts) * TURN, q = (j / sides) * TURN, out = r + Math.cos(q) * thick, u = Math.cos(a) * out, v = Math.sin(a) * out, w = Math.sin(q) * thick; return lying ? [x + u, y + w, z - v] : [x + u, y + v, z + w]; };
  for (let i = 0; i < parts; i++) for (let j = 0; j < sides; j++) m.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), list[i % list.length]!);
}

/** A lattice beam: four long bars with a zigzag of braces on each side. */
export function truss(m: Model, a: Vec, b: Vec, wide: number, bays: number, long: string, brace: string, thick = 0.11): void {
  const d: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), lying = Math.hypot(d[0], d[2]) / l, u: Vec = lying > 0.01 ? [-d[2] / (l * lying), 0, d[0] / (l * lying)] : [1, 0, 0], v: Vec = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l], h = wide / 2;
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const, at = (k: number, t: number): Vec => { const [i, j] = corners[k % 4]!; return [0, 1, 2].map((n) => a[n]! + d[n]! * t + (u[n]! * i + v[n]! * j) * h) as unknown as Vec; };
  for (let k = 0; k < 4; k++) { m.bar(at(k, 0), at(k, 1), thick, long); for (let i = 0; i < bays; i++) m.bar(at(k + (i % 2), i / bays), at(k + 1 - (i % 2), (i + 1) / bays), thick * 0.6, brace); }
}

/** A body drawn along z through ovals, each told by its middle, half its width and half its height, with both ends closed. */
export function loft(m: Model, rings: readonly (readonly [y: number, z: number, w: number, h: number, x?: number])[], color: string, sides = 6): void {
  const at = (i: number, j: number): Vec => { const [y, z, w, h, x = 0] = rings[i]!, a = ((j + 0.5) / sides) * TURN; return [x + Math.cos(a) * w, y + Math.sin(a) * h, z]; }, last = rings.length - 1, mid = (i: number): Vec => [rings[i]![4] ?? 0, rings[i]![0], rings[i]![1]];
  for (let i = 0; i < last; i++) for (let j = 0; j < sides; j++) m.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), color);
  for (let j = 0; j < sides; j++) { m.tri(mid(0), at(0, j + 1), at(0, j), color); m.tri(mid(last), at(last, j), at(last, j + 1), color); }
}

/** A turned shape round the upright axis, from how wide it is at each height. The colours take turns round it. */
export function turned(m: Model, outline: readonly Point[], color: string | readonly string[], sides = 12, [x, y, z]: Vec = [0, 0, 0]): void {
  const list = typeof color === 'string' ? [color] : color, at = (i: number, k: number): Vec => { const [r, h] = outline[i]!, a = (k / sides) * TURN; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r]; };
  for (let i = 0; i + 1 < outline.length; i++) for (let k = 0; k < sides; k++) { const c = list[k % list.length]!; if (outline[i]![0] > 0) m.tri(at(i, k), at(i, k + 1), at(i + 1, k + 1), c); if (outline[i + 1]![0] > 0) m.tri(at(i, k), at(i + 1, k + 1), at(i + 1, k), c); }
}

/** One of the painted signs of a ride, flat on a wall that looks along +z. */
export function emblem(m: Model, kind: string, [x, y, z]: Vec, size: number, color: string, back: string): void {
  if (kind === 'star') flat(m, starRing(size), [x, y, z], color);
  else if (kind === 'diamond') { flat(m, [[-size * 0.72, 0], [0, -size], [size * 0.72, 0], [0, size]], [x, y, z], color); flat(m, [[-size * 0.34, 0], [0, -size * 0.5], [size * 0.34, 0], [0, size * 0.5]], [x, y, z + 0.012], back); }
  else if (kind === 'sun') { flat(m, starRing(size, 9, 0.62), [x, y, z], color); flat(m, oval(0, 0, size * 0.45, size * 0.45, 8), [x, y, z + 0.012], back); }
  else flat(m, ([[0.22, 1], [-0.52, -0.12], [-0.08, -0.12], [-0.3, -1], [0.52, 0.2], [0.06, 0.2]] as Point[]).map(([u, v]): Point => [u * size, v * size]), [x, y, z], color);
}

/** A lamp: two small points set back to back. Some are out at a run-down fair. */
export function lampAt({ p, worn, next }: Pick<Brush, 'p' | 'worn' | 'next'>, [x, y, z]: Vec, r = 0.13): void {
  const out = worn && next() * 10 < data.out, m = out ? p.solid : p.glow, c = out ? C.dead : C.bulb, ring = [[0, r], [r, 0], [0, -r], [-r, 0]] as const;
  ring.forEach(([a, b], i) => { const [d, e] = ring[(i + 1) % 4]!; m.tri([x + a, y, z + b], [x + d, y, z + e], [x, y + r, z], c); m.tri([x + d, y, z + e], [x + a, y, z + b], [x, y - r, z], c); });
}

/** Cloth tabs that hang round a rim, seen from both sides. */
export function scallops(m: Model, r: number, y: number, drop: number, n: number, colors: readonly string[]): void {
  for (let k = 0; k < n; k++) { const a = (k / n) * TURN, b = ((k + 1) / n) * TURN, c = colors[k % colors.length]!, [p, q, s, t, low] = [spot(a, r, y), spot(b, r, y), spot(a + (b - a) * 0.14, r, y - drop * 0.62), spot(b - (b - a) * 0.14, r, y - drop * 0.62), spot((a + b) / 2, r, y - drop)]; for (const [f, g, h] of [[p, s, q], [q, s, t], [t, s, low]] as const) { m.tri(f, g, h, c); m.tri(h, g, f, c); } }
}

/** A round deck on a skirt of painted panels: boards on top in two tones, a bright edge, and a step all round its foot. Plain, it is a round block. */
export function deck(b: Brush, r: number, high: number, { top = [C.deck, C.deckLight], step = 0, sides = 24, badge = '' }: { top?: readonly string[]; step?: number; sides?: number; badge?: string } = {}): void {
  const m = b.p.solid, { fine, main, second, accent } = b;
  if (!fine) { m.round(r, r, high, 0, 0, 0, main, sides); m.round(r - 0.12, 0, 0.02, 0, high, 0, top[0]!, sides); return; }
  turned(m, [[r, high - 0.1], [r + 0.06, high - 0.1], [r + 0.06, high + 0.03], [r - 0.3, high + 0.03], [r - 0.3, high]], accent, sides);
  const wide = 2 * r * Math.sin(Math.PI / sides), flatly = r * Math.cos(Math.PI / sides);
  round(b, sides, flatly, 0, (k) => { const c = mended(b, k % 2 ? second : main); m.quad([-wide / 2, 0, 0], [wide / 2, 0, 0], [wide / 2, high - 0.1, 0], [-wide / 2, high - 0.1, 0], c); if (badge && high > 0.45) emblem(m, badge, [0, (high - 0.1) / 2, 0.015], (high - 0.1) * 0.36, k % 2 ? main : second, accent); }, 0.5);
  // The boards: rings cut into pieces that take turns, so that the deck has a grain that turns with it.
  const rings = Math.max(2, Math.round(r / 1.6));
  for (let i = 0; i < rings; i++) { const r0 = ((r - 0.3) * i) / rings, r1 = ((r - 0.3) * (i + 1)) / rings; for (let k = 0; k < sides; k++) { const a = (k / sides) * TURN, e = ((k + 1) / sides) * TURN, c = top[(k + i) % top.length]!; m.tri(spot(a, r1, high), spot(e, r1, high), spot(e, r0, high), c); if (i) m.tri(spot(a, r1, high), spot(e, r0, high), spot(a, r0, high), c); } }
  if (step) turned(m, [[r + step, 0], [r + step, high * 0.45], [r, high * 0.45]], C.iron, sides);
}

/** A ring of painted boards round the edge of a roof or a tower, each in a bright frame with a mirror or a sign in its middle, and a point on top. */
export function boards(b: Brush, n: number, r: number, y: number, high: number, paints: readonly string[], frame: string, badge: string, { crest = 0.35, lamps = true, tilt = 0 } = {}): void {
  const m = b.p.solid, wide = 2 * r * Math.tan(Math.PI / n), w = wide / 2;
  round(b, n, r, y, (k) => {
    const c = mended(b, paints[k % paints.length]!), other = paints[(k + 1) % paints.length]!;
    if (!b.fine) { m.quad([-w, 0, 0], [w, 0, 0], [w, high, tilt], [-w, high, tilt], c); return; }
    m.quad([-w, 0, 0], [w, 0, 0], [w, high, tilt], [-w, high, tilt], frame); const i = 0.09; m.quad([-w + i, i, 0.02], [w - i, i, 0.02], [w - i, high - i, tilt + 0.02], [-w + i, high - i, tilt + 0.02], c);
    if (badge === 'mirror') { flat(m, oval(0, 0, Math.min(w * 0.5, high * 0.52), high * 0.33, 8), [0, high / 2, tilt + 0.04], frame); flat(m, oval(0, 0, Math.min(w * 0.38, high * 0.42), high * 0.24, 8), [0, high / 2, tilt + 0.055], C.mirror); } else emblem(m, badge, [0, high / 2, tilt + 0.04], high * 0.34, other, frame);
    if (crest) { const ring: Point[] = [[-w * 0.86, 0], [w * 0.86, 0], [w * 0.5, crest * 0.5], [0, crest], [-w * 0.5, crest * 0.5]]; flat(m, ring, [0, high, tilt + 0.01], k % 2 ? frame : other); m.at(0, 0, 0, Math.PI, () => flat(m, ring, [0, high, -tilt + 0.01], k % 2 ? frame : other)); }
    if (lamps) for (const u of [-w, 0]) lampAt(b, [u, high * (u ? 0.94 : 0.06), tilt + 0.1], 0.1);
  }, 0.5);
}

/** The bend in a cloth roof: how far out and how high a few spots on it are, as shares of its reach and its rise. */
export const BEND: readonly Point[] = [[1, 0], [0.66, 0.27], [0.34, 0.58], [0.1, 0.94], [0, 1]];

/** A cloth roof in strips with a soft bend in it, a rib over every seam, and a small lantern with a ball and a flag on top. */
export function bigTop(b: Brush, r: number, y: number, rise: number, strips: number, paints: readonly string[], trim: string): void {
  const m = b.p.solid;
  if (!b.fine) { m.round(r, 0, rise, 0, y, 0, paints, strips); m.ball(0.45, 0, y + rise + 0.25, 0, trim); return; }
  const line = BEND.map(([out, up]): Point => [out * r, up * rise]);
  turned(m, line, paints, strips, [0, y, 0]);
  for (let k = 0; k < strips; k++) { const a = (k / strips) * TURN; for (let i = 0; i < 3; i++) m.bar(spot(a, line[i]![0], y + line[i]![1]), spot(a, line[i + 1]![0], y + line[i + 1]![1]), 0.07, trim); }
  // The lantern.
  turned(m, [[r * 0.13, 0], [r * 0.13, 0.5], [r * 0.17, 0.55], [0, 1.15]], [paints[0]!, trim], 8, [0, y + rise * 0.9, 0]);
  const t = y + rise * 0.9 + 1.1; m.ball(0.24, 0, t, 0, trim); m.bar([0, t, 0], [0, t + 1.5, 0], 0.06, C.steel); pennant(m, [0, t + 1.5, 0], 1.1, 0.55, paints[0]!);
}

/** A small flag that runs to a point, seen from both sides. */
export function pennant(m: Model, [x, y, z]: Vec, long: number, high: number, color: string): void { const a: Vec = [x, y, z], b: Vec = [x, y - high, z], c: Vec = [x + long, y - high / 2, z]; m.tri(a, b, c, color); m.tri(c, b, a, color); }

/** A wooden horse on its pole, in full gallop toward +z. The origin is the middle of its body. */
export function horse(m: Model, coat: string, saddle: string, mane: string, trim: string, pole: readonly [number, number]): void {
  loft(m, [[0.02, -0.62, 0.1, 0.13], [0.05, -0.5, 0.21, 0.25], [0, -0.1, 0.2, 0.24], [0.03, 0.32, 0.22, 0.27], [0.12, 0.5, 0.13, 0.19]], coat, 7);
  loft(m, [[0.2, 0.34, 0.13, 0.24], [0.5, 0.56, 0.1, 0.2], [0.72, 0.7, 0.085, 0.14]], coat, 6); loft(m, [[0.78, 0.6, 0.09, 0.13], [0.7, 0.82, 0.085, 0.11], [0.58, 1.02, 0.055, 0.07]], coat, 6);
  for (const s of [-1, 1]) { lean(m, [0.04, 0.14, 0.05], [s * 0.06, 0.94, 0.62], coat); rod(m, [s * 0.13, -0.08, 0.36], [s * 0.13, -0.28, 0.66], 0.07, coat, { end: 0.05, sides: 5 }); rod(m, [s * 0.13, -0.28, 0.66], [s * 0.13, -0.56, 0.5], 0.05, coat, { end: 0.045, sides: 5, cap: C.dark }); rod(m, [s * 0.13, -0.05, -0.46], [s * 0.13, -0.34, -0.6], 0.09, coat, { end: 0.05, sides: 5 }); rod(m, [s * 0.13, -0.34, -0.6], [s * 0.13, -0.62, -0.84], 0.05, coat, { end: 0.045, sides: 5, cap: C.dark }); }
  lean(m, [0.06, 0.62, 0.16], [0, 0.66, 0.46], mane, { back: 0.5 }); loft(m, [[-0.34, -0.98, 0.03, 0.05], [-0.1, -0.84, 0.07, 0.12], [0.12, -0.6, 0.05, 0.07]], mane, 5);
  loft(m, [[0.06, -0.26, 0.235, 0.28], [0.06, 0.12, 0.235, 0.27]], saddle, 7); lean(m, [0.3, 0.1, 0.08], [0, 0.36, -0.24], trim); lean(m, [0.2, 0.14, 0.06], [0, 0.35, 0.12], trim); loft(m, [[0.05, 0.37, 0.235, 0.29], [0.07, 0.43, 0.21, 0.27]], trim, 7);
  rod(m, [0, pole[0], -0.04], [0, pole[1], -0.04], 0.035, trim, { sides: 6 });
}

/** A moulded seat that looks along +z, with arms and a bar over the lap. The origin is the middle of its pan. */
export function chair(m: Model, paint: string, trim: string, bar = true): void {
  lean(m, [0.62, 0.09, 0.5], [0, 0, 0], paint); lean(m, [0.62, 0.78, 0.09], [0, 0.38, -0.27], paint, { back: -0.14 }); lean(m, [0.34, 0.2, 0.1], [0, 0.82, -0.33], trim, { back: -0.14 });
  for (const s of [-1, 1]) lean(m, [0.08, 0.3, 0.5], [s * 0.31, 0.14, 0], trim);
  if (bar) { m.bar([-0.3, 0.34, 0.2], [0.3, 0.34, 0.2], 0.05, C.gold); m.bar([0, 0.34, 0.2], [0, 0.04, 0.26], 0.05, C.gold); }
}
