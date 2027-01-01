import type { Parts } from './buildings.ts';
import { thin } from './model.ts';
import type { Model, Vec } from './model.ts';
import { random } from './shapes.ts';

// Cloth roofs, their hems, boards side by side and strings of lamps: what the older food stands and the market booths are put together from.

/** A roof of cloth over a square of ground, round its own middle: half its width and depth at the edge, how high the edge is, how much higher the top, and half the length of its ridge. No ridge is a peak, and one as long as the roof is wide is a gable. */
export interface Canopy { wide: number; deep: number; eave: number; rise: number; ridge: number; stripes: number; droop?: number }

/** How high the edge of a cloth roof is at a spot. One of its back corners may hang lower. */
const edgeAt = ({ wide, deep, eave, droop = 0 }: Canopy, x: number, z: number): number => eave - droop * Math.max(0, -x / wide) * Math.max(0, -z / deep);

/** Draws a cloth roof in strips. Ink gives the colour of each strip, counted right round. */
export function canopy(m: Model, c: Canopy, ink: (strip: number) => string): void {
  const { wide: w, deep: d, eave, rise, ridge: r, stripes: n } = c, top = eave + rise, ends = Math.max(2, Math.round((n * d) / w / 2) * 2 - (r === w ? 2 : 0)), at = (x: number, z: number): Vec => [x, edgeAt(c, x, z), z];
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    // The back is the front turned round.
    const a = s * w * ((2 * i) / n - 1), b = s * w * ((2 * i + 2) / n - 1), p: Vec = [(a * r) / w, top, 0], q: Vec = [(b * r) / w, top, 0], color = thin(ink(i + (s < 0 ? n : 0)));
    m.tri(at(a, s * d), at(b, s * d), q, color);
    if (r > 0) m.tri(at(a, s * d), q, p, color);
  }
  for (const s of [1, -1]) for (let i = 0; i < ends; i++) m.tri(at(s * w, s * d * (1 - (2 * i) / ends)), at(s * w, s * d * (1 - (2 * i + 2) / ends)), [s * r, top, 0], thin(ink(i + 1)));
}

/** The hem that hangs from the edge of a cloth roof, all round or along the front only, straight or cut in scallops. An old one is torn in places. */
export function hem(m: Model, c: Canopy, { high, pieces, scallops, torn = 0, front = false, next }: { high: number; pieces: number; scallops: boolean; torn?: number; front?: boolean; next: () => number }, ink: (piece: number) => string): void {
  const { wide: w, deep: d } = c, corners = [[-w, d], [w, d], [w, -d], [-w, -d]] as const;
  let k = 0;
  for (let side = 0; side < (front ? 1 : 4); side++) {
    const [a, b] = corners[side]!, [e, f] = corners[(side + 1) % 4]!, n = side % 2 ? Math.max(2, Math.round((pieces * d) / w)) : pieces;
    for (let i = 0; i < n; i++, k++) {
      const at = (t: number, down: number): Vec => { const x = a + (e - a) * t, z = b + (f - b) * t; return [x, edgeAt(c, x, z) - down, z]; }, color = thin(ink(k)), s = i / n, t = (i + 1) / n, low = high * (torn ? 0.75 + next() * 0.35 : 1);
      if (torn && next() < torn) continue;
      m.quad(at(s, low), at(t, low), at(t, 0), at(s, 0), color);
      if (scallops) m.tri(at((s + t) / 2, low + high * 0.42), at(t, low), at(s, low), color);
    }
  }
}

/** A patch sewn on the front slope of a cloth roof: how far across, and how far up as a share of the slope. */
export function patch(m: Model, { wide: w, deep: d, eave, rise, ridge }: Canopy, across: number, up: number, size: number, color: string, seam: string): void {
  const l = Math.hypot(d, rise), x = across * (w + (ridge - w) * up) * 0.7;
  for (const [k, lift, c] of [[1, 0.012, seam], [0.82, 0.022, color]] as const) {
    const h = (size * k) / 2, on = (u: number, v: number): Vec => { const s = up + v / l; return [x + u, eave + rise * s + (lift * d) / l, d * (1 - s) + (lift * rise) / l]; };
    m.quad(on(-h, -h * 0.8), on(h, -h), on(h * 0.9, h * 0.8), on(-h, h), c);
  }
}

/** One small lamp: a double cone of eight faces. */
function lamp(m: Model, [x, y, z]: Vec, r: number, color: string): void {
  const ring = [[0, r], [r, 0], [0, -r], [-r, 0]] as const;
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % 4]!, p: Vec = [x + a, y, z + b], q: Vec = [x + c, y, z + d]; m.tri(p, q, [x, y + r, z], color); m.tri(q, p, [x, y - r * 1.4, z], color); });
}

/** A string of small lamps that hangs in a bow between two points. It glows at night. The wire is a thin band that is seen from the front. */
export function lamps(p: Pick<Parts, 'solid' | 'glow'>, a: Vec, b: Vec, count: number, sag: number, color: string, wire: string, size = 0.07): void {
  const at = (t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < count; i++) { const [x, y, z] = at((i + 0.5) / count); lamp(p.glow, [x, y - size, z], size, color); }
  if (sag > 0) for (let i = 0; i < 4; i++) { const [q, r] = [at(i / 4), at((i + 1) / 4)], down = ([x, y, z]: Vec): Vec => [x, y - 0.02, z]; p.solid.quad(down(q), down(r), r, q, wire); }
}

/** Boards side by side on a wall that looks along +z, upright or lying. Ink gives the colour of each. */
export function boards(m: Model, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], z: number, count: number, upright: boolean, ink: (board: number) => string): void {
  const wide = x1 - x0, high = y1 - y0, gap = 0.012;
  for (let i = 0; i < count; i++) {
    const [a, b, c, d] = upright ? [x0 + (wide * i) / count + gap, x0 + (wide * (i + 1)) / count - gap, y0, y1] : [x0, x1, y0 + (high * i) / count + gap, y0 + (high * (i + 1)) / count - gap];
    m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], ink(i));
  }
}

/** Picks one of a list by the share each has. */
export function pickBy(mix: Readonly<Record<string, number>>, at: number): string {
  const list = Object.entries(mix);
  let left = at * list.reduce((sum, [, share]) => sum + share, 0);
  return (list.find(([, share]) => (left -= share) < 0) ?? list.at(-1)!)[0];
}

/** The luck of one thing in a row: numbers that follow from a seed and its place alone. */
export function luckOf(seed: number, index: number): () => number { const next = random(seed * 7919 + index * 131); next(); return next; }

/** What a thing has out of a list of shares by grade. */
export const shareOut = (shares: Readonly<Record<string, readonly number[]>>, grade: number, next: () => number): Set<string> => new Set(Object.entries(shares).flatMap(([name, by]) => (next() < by[grade - 1]! ? [name] : [])));
