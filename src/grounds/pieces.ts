import { ShapeUtils, Vector2 } from 'three';
import type { Point } from './map.ts';
import type { Model, Vec } from './model.ts';
import { signedArea } from './shapes.ts';

// Shapes that the plain model does not have: boxes that lean, round bars that lie down, and flat painted pieces.

/** A box round its own middle, leaned about the axis that runs along x, then turned about the upright one, then tipped about the one that runs along z. It has all six sides. */
export function lean(m: Model, [w, h, d]: Vec, [x, y, z]: Vec, color: string, { back = 0, turn = 0, tip = 0 } = {}): void {
  const [cb, sb, ct, st, cp, sp] = [Math.cos(back), Math.sin(back), Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip)];
  const at = (i: number, j: number, k: number): Vec => {
    const a = (i * w) / 2, b = (j * h) / 2, c = (k * d) / 2, u = a * cp - b * sp, v = a * sp + b * cp, p = u * ct + c * st, q = c * ct - u * st;
    return [x + p, y + v * cb - q * sb, z + v * sb + q * cb];
  };
  m.quad(at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1), color);
  m.quad(at(1, -1, -1), at(-1, -1, -1), at(-1, 1, -1), at(1, 1, -1), color);
  m.quad(at(1, -1, 1), at(1, -1, -1), at(1, 1, -1), at(1, 1, 1), color);
  m.quad(at(-1, -1, -1), at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1), color);
  m.quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), color);
  m.quad(at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1), color);
}

/** A round bar from one point to another, as thick as it is told at each end, with both ends closed. */
export function rod(m: Model, a: Vec, b: Vec, r: number, color: string, { end = r, sides = 8, cap = color } = {}): void {
  const d: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n: Vec = [d[0] / l, d[1] / l, d[2] / l], flat = Math.hypot(n[0], n[2]);
  // Two directions across the bar, so that going round them runs against the clock when looking back along it.
  const u: Vec = flat > 0.01 ? [n[2] / flat, 0, -n[0] / flat] : [1, 0, 0], v: Vec = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const at = (p: Vec, k: number, i: number): Vec => { const t = (i / sides) * 2 * Math.PI, c = Math.cos(t) * k, s = Math.sin(t) * k; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; };
  for (let i = 0; i < sides; i++) {
    if (r > 0) { m.tri(at(a, r, i), at(a, r, i + 1), at(b, end, i + 1), color); m.tri(a, at(a, r, i + 1), at(a, r, i), cap); }
    if (end > 0) { m.tri(at(a, r, i), at(b, end, i + 1), at(b, end, i), color); m.tri(b, at(b, end, i), at(b, end, i + 1), cap); }
  }
}

/** The outline running against the clock, seen with y up. */
const forward = (ring: readonly Point[]): Point[] => (signedArea(ring) < 0 ? [...ring].reverse() : [...ring]);

/** A flat piece in the upright plane that looks along +z. Its points are across and up from its spot. */
export function flat(m: Model, ring: readonly Point[], [x, y, z]: Vec, color: string, size = 1): void {
  const r = forward(ring), at = ([a, b]: Point): Vec => [x + a * size, y + b * size, z];
  if (r.length === 4 || r.length === 3) { m.tri(at(r[0]!), at(r[1]!), at(r[2]!), color); if (r.length === 4) m.tri(at(r[0]!), at(r[2]!), at(r[3]!), color); return; }
  for (const [i, j, k] of ShapeUtils.triangulateShape(r.map(([a, b]) => new Vector2(a, b)), []) as [number, number, number][]) m.tri(at(r[i]!), at(r[j]!), at(r[k]!), color);
}

/** The points of an oval. */
export const oval = (x: number, y: number, a: number, b = a, sides = 10): Point[] => Array.from({ length: sides }, (_, i): Point => [x + Math.cos((i / sides) * 2 * Math.PI) * a, y + Math.sin((i / sides) * 2 * Math.PI) * b]);

/** The points of a star, with its first point up. */
export const starRing = (r: number, points = 5, inner = 0.42): Point[] => Array.from({ length: points * 2 }, (_, i): Point => { const a = (i / points) * Math.PI, k = i % 2 ? r * inner : r; return [Math.sin(a) * k, Math.cos(a) * k]; });

/** An upright outline drawn out along z, round its own middle, with both faces. */
export function slab(m: Model, ring: readonly Point[], deep: number, [x, y, z]: Vec, color: string, side = color): void {
  const r = forward(ring), h = deep / 2;
  m.at(x, y, z, 0, () => {
    flat(m, r, [0, 0, h], color);
    r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]!; m.quad([a, b, h], [a, b, -h], [c, d, -h], [c, d, h], side); });
    m.at(0, 0, 0, Math.PI, () => flat(m, r.map(([a, b]): Point => [-a, b]), [0, 0, h], color));
  });
}

/** An outline across a body drawn out along x, from one end to the other. Its points are how far toward the front, and how high. */
export function hull(m: Model, ring: readonly Point[], from: number, to: number, color: string): void {
  m.at(0, 0, 0, Math.PI / 2, () => slab(m, ring.map(([a, b]): Point => [-a, b]), to - from, [0, 0, (from + to) / 2], color));
}
