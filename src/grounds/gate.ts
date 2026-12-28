import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import typeface from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Point } from './map.ts';
import type { Model, Vec } from './model.ts';
import { turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

const font = new FontLoader().parse(typeface as never);

/** Solid letters standing on y, centred on x, facing +z, with their backs at z. Faces and sides can go into different models. The width is squeezed to fit when a limit is given. Gives back how wide they came out. */
export function letters(m: { faces: Model; sides: Model }, text: string, size: number, y: number, z: number, [face, side]: readonly [string, string], most = Infinity): number {
  const g = new TextGeometry(text, { font, size, depth: size * 0.22, curveSegments: 2 }), p = g.getAttribute('position');
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!, k = Math.min(1, most / (max.x - min.x)), v = (i: number): Vec => [(p.getX(i) - (min.x + max.x) / 2) * k, y + p.getY(i), z + p.getZ(i)];
  for (let i = 0; i < p.count; i += 3) {
    const deep = [0, 1, 2].map((n) => p.getZ(i + n));
    // The backs are against a board and never seen.
    if (Math.max(...deep) < 1e-6) continue;
    if (Math.min(...deep) > max.z - 1e-6) m.faces.tri(v(i), v(i + 1), v(i + 2), face); else m.sides.tri(v(i), v(i + 1), v(i + 2), side);
  }
  return (max.x - min.x) * k;
}

/** An open lattice tower on a stone pier. */
function tower(p: Parts, x: number, high: number, wide: number): void {
  const { dark, stone, cap } = STYLE.gate, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a! * wide) / 2, (b! * wide) / 2] as const), n = Math.round((high - 2.8) / 2.8), step = (high - 2.8) / n;
  p.solid.box(wide + 1, 2.6, wide + 1, x, 0, 0, stone);
  p.solid.box(wide + 1.3, 0.3, wide + 1.3, x, 2.5, 0, cap);
  c.forEach(([a, b], k) => {
    const [d, e] = c[(k + 1) % 4]!;
    p.solid.box(0.34, high - 2.8, 0.34, x + a, 2.8, b, dark);
    for (let i = 0; i < n; i++) {
      const low = 2.8 + i * step, top = low + step;
      p.solid.bar([x + a, low, b], [x + d, top, e], 0.15, dark);
      p.solid.bar([x + d, low, e], [x + a, top, b], 0.15, dark);
      p.solid.bar([x + a, top, b], [x + d, top, e], 0.24, dark);
    }
  });
}

/** A ticket booth: stone walls, a flat pale roof, and a row of windows in the front, which looks out of the fair. The door is at the back. */
function ticketBooth(p: Parts, x: number): void {
  const { stone, cap, dark, light } = STYLE.gate, w = 6.4;
  p.solid.box(w, 1.3, 3.4, x, 0, 0, stone);
  p.solid.box(w, 1.7, 3.1, x, 1.3, -0.1, stone);
  p.solid.box(w + 1, 0.35, 4, x, 3, -0.2, cap, '#f3eee0');
  p.solid.box(w + 0.1, 0.12, 0.7, x, 1.25, 1.8, '#f3eee0');
  for (const u of [-2, 0, 2]) { p.solid.box(1.75, 1.45, 0.1, x + u, 1.4, 1.48, dark); p.glass.box(1.5, 1.2, 0.1, x + u, 1.52, 1.54, '#ffd48a'); }
  p.glow.box(w - 0.6, 0.12, 0.12, x, 2.88, 1.72, light);
  p.solid.box(1.2, 2.2, 0.1, x + 1.6, 0, -1.74, dark);
}

/** The arched top that joins the two legs of an end tower: an open cage of flat facets. */
function cage(p: Parts, x: number, half: number, high: number): void {
  const { dark, light } = STYLE.gate, n = 6, at = (r: number, k: number, e: number): Vec => [x + Math.cos((Math.PI * k) / n) * r, high + Math.sin((Math.PI * k) / n) * r * 1.2, e * 1.1], outer = half + 1.1, inner = half - 1.1;
  for (let k = 0; k <= n; k++) {
    for (const r of [inner, outer]) p.solid.bar(at(r, k, -1), at(r, k, 1), 0.2, dark);
    for (const e of [-1, 1]) {
      p.solid.bar(at(outer, k, e), at(inner, k, e), 0.2, dark);
      if (k < n) { p.solid.bar(at(outer, k, e), at(outer, k + 1, e), 0.3, dark); p.solid.bar(at(inner, k, e), at(inner, k + 1, e), 0.26, dark); p.solid.bar(at(outer, k, e), at(inner, k + 1, e), 0.13, dark); }
    }
  }
  p.glow.box(0.7, 0.7, 0.7, x, high + outer * 1.2 + 0.1, 0, light);
}

/** The main gate: dark lattice towers through a pale slatted canopy, ticket booths between them, and the fair's name on both edges, so that it reads from outside and from inside. */
export function drawMainGate(p: Parts, name: string, at: Point, out: Point): void {
  const { inner, ends, booths, high, endHigh, canopy, deep, letter, span, pale, light, face, side } = STYLE.gate, both = [-1, 1] as const, long = span + 4;
  place(p, at[0], 0, at[1], turnTo(out), () => {
    for (const s of both) {
      for (const x of inner) { tower(p, x * s, high, 2.2); p.glow.box(0.8, 0.8, 0.8, x * s, high + 0.05, 0, light); }
      for (const x of ends) tower(p, x * s, endHigh, 2.2);
      cage(p, ((ends[0]! + ends[1]!) / 2) * s, (ends[1]! - ends[0]!) / 2, endHigh);
      for (const x of booths) ticketBooth(p, x * s);
    }
    // Long beams, with slats laid across them that let the light through.
    for (const z of [-deep / 2, -deep / 6, deep / 6, deep / 2]) p.solid.box(long, 0.5, 0.25, 0, canopy, z, pale);
    for (let x = -long / 2; x <= long / 2 + 0.01; x += long / Math.round(long / 1.05)) p.solid.box(0.3, 0.22, deep + 1, x, canopy + 0.5, 0, pale);
    for (const z of [-1.4, 1.4]) p.glow.box(long - 2, 0.12, 0.2, 0, canopy - 0.14, z, light);
    // The name stands on each long edge against a dark board of its own, so neither row shows through from behind.
    for (const turn of [0, Math.PI]) place(p, 0, 0, 0, turn, () => {
      const z = deep / 2 - 0.2, low = canopy + 0.72, wide = letters({ faces: p.glow, sides: p.solid }, name.toUpperCase(), letter, low + 0.4, z + 0.12, [face, side], long * 0.8) + 2;
      p.solid.box(wide, letter + 0.8, 0.2, 0, low, z, side);
      // From behind the board looks like the canopy: pale slats.
      for (let y = low; y < low + letter + 0.7; y += 0.62) p.solid.box(wide, 0.46, 0.12, 0, y, z - 0.14, pale);
    });
  });
}
