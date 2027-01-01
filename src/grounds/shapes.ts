import type { Point } from './map.ts';

/** A rectangle laid along a shape's longest side. Turn is the angle about the up axis, as three.js counts it. */
export interface Box { x: number; z: number; turn: number; length: number; width: number }

/** A numbers source that always gives the same run for the same seed. */
export function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The area of an outline, with a sign that tells which way round it runs. */
export function signedArea(ring: readonly Point[]): number {
  return ring.reduce((sum, [x, z], i) => { const [u, w] = ring[(i + 1) % ring.length]!; return sum + x * w - u * z; }, 0) / 2;
}

/** The outline running the way that makes its walls face out. */
export function outward(ring: readonly Point[]): Point[] {
  return signedArea(ring) > 0 ? [...ring].reverse() : [...ring];
}

/** The middle of an outline by area. */
export function centroid(ring: readonly Point[]): Point {
  const area = signedArea(ring);
  let x = 0, z = 0;
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]!; const k = a * d - c * b; x += (a + c) * k; z += (b + d) * k; });
  return [x / (6 * area), z / (6 * area)];
}

/** True when a point is inside an outline. */
export function inside([x, z]: Point, ring: readonly Point[]): boolean {
  let within = false;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i]!, q = ring[i + 1 < n ? i + 1 : 0]!, b = p[1], d = q[1];
    if (b > z !== d > z && x < ((q[0] - p[0]) * (z - b)) / (d - b) + p[0]) within = !within;
  }
  return within;
}

/** The nearest point to p on a line, with its distance and the direction of the line there. */
export function nearestOn([x, z]: Point, line: readonly Point[]): { at: Point; distance: number; along: Point } {
  let best = { at: line[0]!, distance: Infinity, along: [1, 0] as Point };
  for (let i = 0; i + 1 < line.length; i++) {
    const p = line[i]!, q = line[i + 1]!, a = p[0], b = p[1], c = q[0], d = q[1];
    // The box round a piece of line is never further off than the piece, so most pieces need no more than this. The opening of the page asks some hundred thousand times.
    const ex = Math.max(Math.min(a, c) - x, x - Math.max(a, c), 0), ez = Math.max(Math.min(b, d) - z, z - Math.max(b, d), 0);
    if (ex * ex + ez * ez > best.distance * best.distance * 1.000001) continue;
    const dx = c - a, dz = d - b, length = Math.hypot(dx, dz) || 1;
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / length ** 2));
    const at: Point = [a + dx * t, b + dz * t], distance = Math.hypot(at[0] - x, at[1] - z);
    if (distance < best.distance) best = { at, distance, along: [dx / length, dz / length] };
  }
  return best;
}

/** The outline as a closed line. */
export const closed = (ring: readonly Point[]): Point[] => [...ring, ring[0]!];

/** The length of a line. */
export function lengthOf(line: readonly Point[]): number {
  return line.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - line[i]![0], z - line[i]![1]), 0);
}

/** The point some way along a line, with the direction there. */
export function pointAlong(line: readonly Point[], distance: number): { at: Point; along: Point } {
  let left = distance;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = line[i]!, [c, d] = line[i + 1]!, length = Math.hypot(c - a, d - b);
    if (length > 0 && (left <= length || i + 2 === line.length)) return { at: [a + ((c - a) * left) / length, b + ((d - b) * left) / length], along: [(c - a) / length, (d - b) / length] };
    left -= length;
  }
  return { at: line[0]!, along: [1, 0] };
}

/** How far along a line the nearest point to p is. */
export function distanceTo(p: Point, line: readonly Point[]): number {
  let gone = 0, best = { distance: Infinity, along: 0 };
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, near = nearestOn(p, [a, b]);
    if (near.distance < best.distance) best = { distance: near.distance, along: gone + Math.hypot(near.at[0] - a[0], near.at[1] - a[1]) };
    gone += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return best.along;
}

/** This many points spread evenly along a line, each in the middle of its own share. */
export function spread(line: readonly Point[], count: number): { at: Point; along: Point }[] {
  const share = lengthOf(line) / count;
  return Array.from({ length: count }, (_, i) => pointAlong(line, (i + 0.5) * share));
}

/** The turn that points a model's front, which looks along +z, in a direction. */
export const turnTo = ([x, z]: Point): number => Math.atan2(x, z);

/** The rectangle around an outline, laid along its longest side. */
export function boxOf(ring: readonly Point[]): Box {
  let long: Point = [1, 0], best = 0;
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]!, l = Math.hypot(c - a, d - b); if (l > best) { best = l; long = [(c - a) / l, (d - b) / l]; } });
  if (long[0] < -1e-9 || (Math.abs(long[0]) < 1e-9 && long[1] < 0)) long = [-long[0], -long[1]];
  const size = (axis: Point): [number, number] => { const v = ring.map(([x, z]) => x * axis[0] + z * axis[1]); return [Math.min(...v), Math.max(...v)]; };
  const cross: Point = [-long[1], long[0]], [u0, u1] = size(long), [v0, v1] = size(cross);
  const flip = v1 - v0 > u1 - u0, u = (u0 + u1) / 2, v = (v0 + v1) / 2, turn = Math.atan2(-long[1], long[0]);
  return {
    x: u * long[0] + v * cross[0], z: u * long[1] + v * cross[1],
    turn: flip ? turn - Math.PI / 2 : turn, length: flip ? v1 - v0 : u1 - u0, width: flip ? u1 - u0 : v1 - v0,
  };
}

/** A point in a box's own terms: along its length, then across. */
export function intoBox([x, z]: Point, box: Box): Point {
  const c = Math.cos(box.turn), s = Math.sin(box.turn), dx = x - box.x, dz = z - box.z;
  return [dx * c - dz * s, dx * s + dz * c];
}

/** The part of an outline that lies between two values of its second coordinate. */
export function slice(ring: readonly Point[], low: number, high: number): Point[] {
  const cut = (points: readonly Point[], keep: (p: Point) => boolean, edge: number): Point[] => points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length]!, out: Point[] = keep(p) ? [p] : [];
    if (keep(p) !== keep(q)) out.push([p[0] + ((q[0] - p[0]) * (edge - p[1])) / (q[1] - p[1]), edge]);
    return out;
  });
  return cut(cut(ring, (p) => p[1] >= low, low), (p) => p[1] <= high, high);
}

/** The outline grown by a distance on every side, with square corners. */
export function grow(ring: readonly Point[], by: number): Point[] {
  const r = outward(ring);
  return r.map((p, i) => {
    const a = r[(i + r.length - 1) % r.length]!, b = r[(i + 1) % r.length]!;
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1: Point = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2: Point = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2];
    const k = by / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}

/** Marks where the ground is taken, on a grid of two metre cells, so trees and lamps can keep clear. */
export class Taken {
  private readonly columns: number;
  private readonly rows: number;
  private readonly cells: Uint8Array;
  private readonly size: { width: number; height: number };
  constructor(size: { width: number; height: number }) {
    this.size = size;
    this.columns = Math.ceil(size.width / 2);
    this.rows = Math.ceil(size.height / 2);
    this.cells = new Uint8Array(this.columns * this.rows);
  }
  private cell(x: number, z: number): Point { return [Math.floor((x + this.size.width / 2) / 2), Math.floor((z + this.size.height / 2) / 2)]; }
  private mark(points: readonly Point[], margin: number, hit: (p: Point) => boolean): void {
    const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
    const [a, b] = this.cell(Math.min(...xs) - margin, Math.min(...zs) - margin), [c, d] = this.cell(Math.max(...xs) + margin, Math.max(...zs) + margin);
    for (let row = Math.max(0, b); row <= Math.min(this.rows - 1, d); row++) for (let column = Math.max(0, a); column <= Math.min(this.columns - 1, c); column++) {
      if (hit([column * 2 + 1 - this.size.width / 2, row * 2 + 1 - this.size.height / 2])) this.cells[row * this.columns + column] = 1;
    }
  }
  /** Takes an outline and the ground within a margin of it. */
  area(ring: readonly Point[], margin = 0): void { const edge = closed(ring); this.mark(ring, margin, (p) => inside(p, ring) || (margin > 0 && nearestOn(p, edge).distance < margin)); }
  /** Takes the ground within a distance of a line. */
  line(line: readonly Point[], margin: number): void { for (let i = 0; i + 1 < line.length; i++) { const part = [line[i]!, line[i + 1]!]; this.mark(part, margin, (p) => nearestOn(p, part).distance < margin); } }
  /** Takes a round spot. */
  spot(at: Point, radius: number): void { this.mark([at], radius, (p) => Math.hypot(p[0] - at[0], p[1] - at[1]) < radius); }
  /** True when a point is on the map and nothing has taken it. */
  free([x, z]: Point): boolean {
    const [column, row] = this.cell(x, z);
    return column >= 0 && row >= 0 && column < this.columns && row < this.rows && this.cells[row * this.columns + column] === 0;
  }
}
