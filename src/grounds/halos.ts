import { BufferAttribute, BufferGeometry, Color, SRGBColorSpace } from 'three';
import { EFFECTS } from './effects.ts';
import type { Model } from './model.ts';
import type { SignPaint } from './signs.ts';

// Where the soft glows hang: one at each lamp, and above Medium one at each bulb or small group of bulbs and round each sign. They are found in the finished
// models, so whatever is lit has its glow, and a bulb that is out has none. All of them are one draw call.

const G = EFFECTS.glow, ink = new Color();

/** One glow: its place, its colour as it is added to the picture, how wide it is, and how far behind its place it lies, in metres. */
export interface Glow { at: readonly [number, number, number]; tint: readonly [number, number, number]; wide: number; behind: number }

/** The colour of a #rrggbb as it is written, from 0 to 1. */
const raw = (hex: string): [number, number, number] => { ink.set(hex.slice(0, 7)).getRGB(ink, SRGBColorSpace); return [ink.r, ink.g, ink.b]; };

/** The glows of the lamps, which every level has. */
export const lampGlows = (spots: readonly (readonly [number, number, number])[]): Glow[] => spots.map((at) => ({ at, tint: G.lamp.color.map((c) => c * G.lamp.power) as [number, number, number], wide: G.lamp.size, behind: 0 }));

/** The glows of lit things: the triangles that lie close together share one, in the mean of their colours. What light only comes through, such as butter, has none. */
export function bulbGlows({ points, colors }: Pick<Model, 'points' | 'colors'>): Glow[] {
  const { size, power, near } = G.bulb, cells = new Map<string, { n: number; x: number; y: number; z: number; color: string }>();
  for (let i = 0; i < colors.length; i += 3) {
    if (colors[i]!.length !== 7) continue;
    const mid = (k: number): number => (points[i * 3 + k]! + points[i * 3 + 3 + k]! + points[i * 3 + 6 + k]!) / 3, x = mid(0), y = mid(1), z = mid(2), key = `${Math.round(x / G.cell)},${Math.round(y / G.cell)},${Math.round(z / G.cell)}`, old = cells.get(key);
    if (old) { old.n++; old.x += x; old.y += y; old.z += z; } else cells.set(key, { n: 1, x, y, z, color: colors[i]! });
  }
  return [...cells.values()].map(({ n, x, y, z, color }): Glow => ({ at: [x / n, y / n, z / n], tint: raw(color).map((c) => c * power) as [number, number, number], wide: size, behind: -near }));
}

/** The glows of lettered signs, in a row along each. They lie behind the board, so that only what comes past its edge is seen. */
export function signGlows({ points, colors }: Pick<Model, 'points' | 'colors'>): Glow[] {
  const { size, power, behind } = G.sign, seen = new Set<string>(), list: Glow[] = [];
  // A sign is two triangles: its first three corners run along its foot and up one side.
  for (let i = 0; i + 5 < colors.length; i += 6) {
    const paint = JSON.parse(colors[i]!.slice(0, colors[i]!.lastIndexOf('#'))) as SignPaint;
    if (!paint.text.trim()) continue;
    const p = (k: number): number[] => points.slice((i + k) * 3, (i + k) * 3 + 3), a = p(0), b = p(1), c = p(2), high = Math.hypot(c[0]! - b[0]!, c[1]! - b[1]!, c[2]! - b[2]!), long = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!), n = Math.max(1, Math.round(long / Math.max(high, 1)));
    const tint = raw(paint.ground ?? paint.ink).map((v) => (0.45 + 0.55 * v) * power) as [number, number, number];
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, at = [0, 1, 2].map((q) => a[q]! + (b[q]! - a[q]!) * t + (c[q]! - b[q]!) / 2) as [number, number, number], key = at.map(Math.round).join();
      // The two sides of one board share their glows.
      if (!seen.has(key)) { seen.add(key); list.push({ at, tint, wide: high * size, behind }); }
    }
  }
  return list;
}

/** Glows as points for the graphics card. */
export function glowGeometry(glows: readonly Glow[]): BufferGeometry {
  const g = new BufferGeometry(), put = (name: string, size: number, of: (q: Glow) => readonly number[]): void => { const list = new Float32Array(glows.length * size); glows.forEach((q, i) => list.set(of(q), i * size)); g.setAttribute(name, new BufferAttribute(list, size)); };
  put('position', 3, (q) => q.at); put('tint', 3, (q) => q.tint); put('size', 2, (q) => [q.wide, q.behind]);
  return g;
}
