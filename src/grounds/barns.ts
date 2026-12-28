import { cupola, place, roofProfile } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Building, Point } from './map.ts';
import { foldedRing, heightIn } from './model.ts';
import { doorsOf, edgesOf, pensUnder } from './pens.ts';
import type { Pen } from './pens.ts';
import { grow, intoBox, outward, random, turnTo } from './shapes.ts';
import type { Box } from './shapes.ts';
import { signFace } from './signs.ts';
import { STYLE } from './style.ts';
import type { Mass } from './style.ts';

const LOOK = STYLE.barns.colors;

/** A rail fence from one point to another, on posts. */
function rails(p: Parts, a: Point, b: Point, high: number, color: string): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.6));
  for (const h of [0.35, 0.68, 1]) p.solid.bar([a[0], high * h - 0.06, a[1]], [b[0], high * h - 0.06, b[1]], 0.11, color);
  for (let i = 0; i <= n; i++) p.solid.box(0.16, high + 0.1, 0.16, a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, color);
}

/** Loose straw and a bale or two on a pen's floor. */
function straw(p: Parts, wide: number, deep: number, next: () => number): void {
  p.solid.sheet([[-wide / 2, -deep / 2], [wide / 2, -deep / 2], [wide / 2, deep / 2], [-wide / 2, deep / 2]], 0.1, LOOK.straw);
  for (let i = 0; i < 4; i++) { const x = (next() - 0.5) * wide * 0.6, z = (next() - 0.5) * deep * 0.5, r = 0.5 + next() * 0.7; p.solid.sheet(Array.from({ length: 6 }, (_, k): Point => [x + Math.sin(k * 1.05) * r, z + Math.cos(k * 1.05) * r * 0.7]), 0.13 + i * 0.01, i % 2 ? LOOK.strawLight : LOOK.strawDark); }
}

/** Draws an open barn in its box's own terms: a two-pitch roof on posts, a low board wall, straw pens along the sides and an aisle out through both ends. */
export function drawOpenBarn(p: Parts, b: Building, box: Box, m: Mass): void {
  const ring = b.polygon.map((q) => intoBox(q, box)), profile = roofProfile(m.roof, box.width, m.height, m.rise), at = heightIn(profile), eaves = grow(ring, m.over), next = random(b.id.length * 7), { gap, wide, deep } = STYLE.barns.pen, doors = doorsOf(ring);
  p.solid.sheet(ring, 0.05, LOOK.dirt);
  // The aisle runs under the ridge, and out a little at both ends.
  p.solid.sheet([[-box.length / 2 - 3, -gap + 1], [box.length / 2 + 3, -gap + 1], [box.length / 2 + 3, gap - 1], [-box.length / 2 - 3, gap - 1]], 0.07, LOOK.aisle);
  // Roof, eaves boards and gables. The gables stop well above the ground, so the ends are open.
  p.solid.roof(eaves, profile, m.cap);
  p.solid.walls(foldedRing(outward(eaves), profile), (q) => at(q) - 0.4, at, LOOK.trim);
  p.solid.walls(foldedRing(outward(ring), profile), m.height - 0.6, at, m.wall);
  for (let x = -box.length / 2 + 9; x < box.length / 2 - 4; x += 18) cupola(p, x, m.height + m.rise - 0.7, 0, 2.4, LOOK.trim, m.cap);
  // A low board wall with posts, open at the doors.
  for (const { a, along, out, long } of edgesOf(ring)) {
    const n = Math.max(1, Math.round(long / wide));
    for (let i = 0; i <= n; i++) {
      const s = (long * i) / n, q: Point = [a[0] + along[0] * s, a[1] + along[1] * s];
      if (!doors.some((d) => Math.hypot(d.at[0] - q[0], d.at[1] - q[1]) < gap - 0.5)) p.solid.box(0.32, m.height - 0.45, 0.32, q[0], 0, q[1], LOOK.trim);
      if (i === n) continue;
      const w = long / n, mid: Point = [q[0] + (along[0] * w) / 2, q[1] + (along[1] * w) / 2];
      if (doors.some((d) => Math.hypot(d.at[0] - mid[0], d.at[1] - mid[1]) < gap + w / 2 - 0.5)) continue;
      place(p, mid[0], 0, mid[1], turnTo(out), () => { p.solid.box(w, 0.85, 0.14, 0, 0, 0, m.wall, LOOK.trim); if (i % 2) p.glow.box(1.2, 0.16, 0.3, 0, m.height - 0.75, -0.5, '#ffdf9e'); });
    }
  }
  for (const pen of pensUnder(ring)) place(p, pen.x, 0, pen.z, pen.turn, () => {
    straw(p, pen.wide, deep, next);
    rails(p, [-pen.wide / 2, -deep / 2], [pen.wide / 2, -deep / 2], 1.2, LOOK.rail);
    rails(p, [-pen.wide / 2, -deep / 2], [-pen.wide / 2, deep / 2], 1.2, LOOK.rail);
    p.solid.box(1.4, 0.45, 0.5, pen.wide * 0.25, 0.1, -deep / 2 + 0.6, LOOK.trough, '#7fa7b5');
    if (next() < 0.3) p.solid.box(1.1, 0.6, 0.6, -pen.wide * 0.25, 0.1, -deep / 2 + 0.7, LOOK.strawLight);
  });
  // At each door: two sliding doors pushed to the sides, with pale crosses, and the barn's name on a painted board.
  for (const { at: q, out } of doors) place(p, q[0], 0, q[1], turnTo(out), () => {
    const high = m.height - 0.9, w = 2.8;
    for (const s of [-1, 1]) {
      const x = s * (gap - 1.2 + w / 2), z = 0.3;
      p.solid.box(w, high, 0.16, x, 0.1, z, LOOK.door);
      for (const [c, d] of [[[-1, 0], [1, 1]], [[1, 0], [-1, 1]], [[-1, 0], [1, 0]], [[-1, 1], [1, 1]], [[-1, 0], [-1, 1]], [[1, 0], [1, 1]]] as const) p.solid.bar([x + (c[0] * w) / 2.1, 0.2 + c[1] * (high - 0.2), z + 0.12], [x + (d[0] * w) / 2.1, 0.2 + d[1] * (high - 0.2), z + 0.12], 0.17, LOOK.trim);
    }
    p.solid.box(gap * 4, 0.2, 0.3, 0, high + 0.2, 0.3, LOOK.dark);
    const long = 13, tall = 2, y = m.height + 0.2;
    p.solid.box(long, tall, 0.14, 0, y, 0.1, LOOK.trim);
    signFace(p, b.name, { wide: long - 0.3, high: tall - 0.3, y: y + 0.15, z: 0.2, ink: LOOK.trim, ground: LOOK.door, edge: LOOK.trim, lines: 2 });
  });
}

/** Draws the yards beside the barns: raked dirt, white rails, a trough and a little hay. */
export function drawYards(p: Parts, yards: readonly Pen[]): void {
  yards.forEach((y, i) => place(p, y.x, 0, y.z, y.turn, () => {
    const w = y.wide / 2, d = y.deep / 2, c: Point[] = [[-w, -d], [w, -d], [w, d], [-w, d]];
    p.solid.sheet(c, 0.05, LOOK.dirt);
    c.forEach((q, k) => rails(p, q, c[(k + 1) % 4]!, 1.35, LOOK.trim));
    p.solid.box(2.4, 0.5, 0.7, w - 2, 0, -d + 1, LOOK.trough, '#7fa7b5');
    p.solid.round(1, 0.8, 0.5, -w + 1.8, 0, d - 1.8 + (i % 2) * 0.3, LOOK.strawLight, 7);
  }));
}
