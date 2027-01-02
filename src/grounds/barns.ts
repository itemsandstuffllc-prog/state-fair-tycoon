import { cupola, place, roofProfile } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Building, Point } from './map.ts';
import { foldedRing, heightIn } from './model.ts';
import { FARM, doorsOf, edgesOf, pensUnder } from './pens.ts';
import type { Fit, Pen } from './pens.ts';
import { grow, intoBox, outward, random, turnTo } from './shapes.ts';
import type { Box } from './shapes.ts';
import { signFace } from './signs.ts';
import { STYLE } from './style.ts';
import type { Mass } from './style.ts';

const LOOK = STYLE.barns.colors, WATER = '#7fa7b5';

/** A rail fence from one point to another, on posts. */
function rails(p: Parts, a: Point, b: Point, high: number, color: string): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.6));
  for (const h of [0.35, 0.68, 1]) p.solid.bar([a[0], high * h - 0.06, a[1]], [b[0], high * h - 0.06, b[1]], 0.11, color);
  for (let i = 0; i <= n; i++) p.solid.box(0.16, high + 0.1, 0.16, a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, color);
}

/** A low board fence from one point to another, for small animals. */
function boards(p: Parts, a: Point, b: Point): void {
  const { high, thick, board } = FARM.small, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.2));
  p.solid.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, turnTo([b[0] - a[0], b[1] - a[1]]), () => { p.solid.box(thick, high, l, 0, 0, 0, board, LOOK.trim); for (let i = 0; i <= n; i++) p.solid.box(0.16, high + 0.12, 0.16, 0, 0, (i / n - 0.5) * l, LOOK.trim); });
}

/** Draws what stands on a pen's floor, with a little loose feed or straw at its foot. */
function drawFit(p: Parts, f: Fit): void {
  if (f.round > 0) {
    const tub = f.kind === 'tub';
    p.solid.round(f.round, f.round * (tub ? 1 : 0.8), f.high, f.u, 0, f.v, tub ? LOOK.trough : LOOK.strawLight, tub ? 12 : 7);
    if (tub) p.solid.sheet(Array.from({ length: 12 }, (_, k): Point => [f.u + Math.sin((k / 6) * Math.PI) * (f.round - 0.12), f.v + Math.cos((k / 6) * Math.PI) * (f.round - 0.12)]), f.high + 0.01, WATER);
    else p.solid.sheet(Array.from({ length: 9 }, (_, k): Point => [f.u + Math.sin((k / 4.5) * Math.PI) * f.round * (1.5 + (k % 2) * 0.3), f.v + Math.cos((k / 4.5) * Math.PI) * f.round * (1.5 + (k % 3) * 0.12)]), 0.1, LOOK.straw);
    return;
  }
  if (f.kind === 'hutch') {
    // A wooden box with a doorway toward the pen and a roof that slopes both ways.
    const w = f.wide / 2 + 0.15, d = f.deep / 2 + 0.15, y = f.high, top = y + 0.5;
    p.solid.box(f.wide, f.high, f.deep, f.u, 0, f.v, FARM.small.board);
    p.solid.box(0.62, 0.6, 0.06, f.u, 0.03, f.v - f.deep / 2 - 0.02, LOOK.dark);
    for (const s of [-1, 1]) p.solid.box(0.12, 0.7, 0.08, f.u + s * 0.37, 0, f.v - f.deep / 2 - 0.02, LOOK.trim);
    const at = (x: number, h: number, z: number): readonly [number, number, number] => [f.u + x, h, f.v + z];
    p.solid.quad(at(-w, y, d), at(w, y, d), at(w, top, 0), at(-w, top, 0), LOOK.door);
    p.solid.quad(at(w, y, -d), at(-w, y, -d), at(-w, top, 0), at(w, top, 0), LOOK.door);
    p.solid.tri(at(w, y, d), at(w, y, -d), at(w, top, 0), LOOK.trim);
    p.solid.tri(at(-w, y, -d), at(-w, y, d), at(-w, top, 0), LOOK.trim);
    return;
  }
  p.solid.box(f.wide, f.high, f.deep, f.u, 0.05, f.v, f.kind === 'bale' ? LOOK.strawLight : LOOK.trough, f.kind === 'bale' ? LOOK.strawLight : f.kind === 'dish' ? LOOK.strawDark : WATER);
  // Hay on the ground along the side that faces into the pen.
  if (f.kind === 'trough') p.solid.sheet([[f.u - f.wide * 0.55, f.v + f.deep / 2], [f.u - f.wide * 0.45, f.v + f.deep / 2 + 0.75], [f.u + f.wide * 0.1, f.v + f.deep / 2 + 0.55], [f.u + f.wide * 0.5, f.v + f.deep / 2 + 0.8], [f.u + f.wide * 0.55, f.v + f.deep / 2]], 0.17, LOOK.strawLight);
}

/** Loose straw and a bale or two on a pen's floor. */
function straw(p: Parts, wide: number, deep: number, next: () => number): void {
  p.solid.sheet([[-wide / 2, -deep / 2], [wide / 2, -deep / 2], [wide / 2, deep / 2], [-wide / 2, deep / 2]], 0.1, LOOK.straw);
  for (let i = 0; i < 4; i++) { const x = (next() - 0.5) * wide * 0.6, z = (next() - 0.5) * deep * 0.5, r = 0.5 + next() * 0.7; p.solid.sheet(Array.from({ length: 6 }, (_, k): Point => [x + Math.sin(k * 1.05) * r, z + Math.cos(k * 1.05) * r * 0.7]), 0.13 + i * 0.01, i % 2 ? LOOK.strawLight : LOOK.strawDark); }
}

/** Draws the pens under a roof: straw, rails between them or low boards for small animals, and what stands on their floors. A building without walls of its own needs a fence along the front as well. */
export function drawPens(p: Parts, ring: readonly Point[], barn: string, next: () => number, front: boolean): void { for (const pen of pensUnder(ring, barn)) drawPen(p, pen, next, front); }

/** Draws one pen under a roof. */
export function drawPen(p: Parts, pen: Pen, next: () => number, front: boolean): void {
  place(p, pen.x, 0, pen.z, pen.turn, () => {
    const w = pen.wide / 2, d = pen.deep / 2, sides: [Point, Point][] = [[[-w, -d], [w, -d]], [[-w, -d], [-w, d]]];
    if (front) sides.push([[-w, d], [w, d]], [[w, -d], [w, d]]);
    straw(p, pen.wide, pen.deep, next);
    for (const [a, b] of sides) if (pen.small) boards(p, a, b); else rails(p, a, b, 1.2, LOOK.rail);
    for (const f of pen.fits) drawFit(p, f);
  });
}

/** Draws an open barn in its box's own terms: a two-pitch roof on posts, a low board wall, straw pens along the sides and an aisle out through both ends. */
export function drawOpenBarn(p: Parts, b: Building, box: Box, m: Mass): void {
  const ring = b.polygon.map((q) => intoBox(q, box)), profile = roofProfile(m.roof, box.width, m.height, m.rise), at = heightIn(profile), eaves = grow(ring, m.over), next = random(b.id.length * 7), { gap, wide } = STYLE.barns.pen, doors = doorsOf(ring);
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
  drawPens(p, ring, b.id, next, false);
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

/** Draws the yards beside the barns: raked dirt, white rails, and what the animals eat and drink from. Small animals get a low board along the rails, so they stay in. */
export function drawYards(p: Parts, yards: readonly Pen[]): void {
  yards.forEach((y) => place(p, y.x, 0, y.z, y.turn, () => {
    const w = y.wide / 2, d = y.deep / 2, c: Point[] = [[-w, -d], [w, -d], [w, d], [-w, d]];
    p.solid.sheet(c, 0.05, LOOK.dirt);
    c.forEach((q, k) => { rails(p, q, c[(k + 1) % 4]!, 1.35, LOOK.trim); if (y.small) boards(p, q, c[(k + 1) % 4]!); });
    for (const f of y.fits) drawFit(p, f);
  }));
}
