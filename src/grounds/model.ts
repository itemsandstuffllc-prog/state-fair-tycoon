import { ShapeUtils, Vector2 } from 'three';
import type { Point } from './map.ts';
import { outward, slice } from './shapes.ts';

/** The colour of something thin that light comes through, such as cloth. The shaders know it by a last step short of solid, which nobody can see. A mark that stands for a copy's own colour stays as it is. */
export const thin = (color: string): string => (/^#[0-9a-f]{6}$/i.test(color) ? `${color}fb` : color);

export type Vec = readonly [number, number, number];

/** A cross section of a roof: how high it stands at each distance from the ridge line. */
export type Profile = readonly Point[];

/**
 * A flat-shaded shape made of coloured triangles. Every shape on the grounds is written into a few of these,
 * so that the whole fair takes a few draw calls. Nothing here needs a browser.
 */
export class Model {
  /** Three numbers for each corner. */
  readonly points: number[] = [];
  /** One colour for each corner, as #rrggbb. Glass can also take #rrggbbaa, which can be seen through. */
  readonly colors: string[] = [];
  private place = { x: 0, y: 0, z: 0, cos: 1, sin: 0, scale: 1 };

  get triangles(): number { return this.colors.length / 3; }

  /** Runs some drawing with its origin moved, turned about the up axis and scaled. Calls can be nested. */
  at(x: number, y: number, z: number, turn: number, draw: () => void, scale = 1): void {
    const old = this.place, cos = Math.cos(turn), sin = Math.sin(turn), [px, py, pz] = this.move([x, y, z]);
    this.place = { x: px, y: py, z: pz, cos: old.cos * cos - old.sin * sin, sin: old.sin * cos + old.cos * sin, scale: old.scale * scale };
    draw();
    this.place = old;
  }

  private move([x, y, z]: Vec): Vec {
    const p = this.place;
    return [p.x + (x * p.cos + z * p.sin) * p.scale, p.y + y * p.scale, p.z + (z * p.cos - x * p.sin) * p.scale];
  }

  tri(a: Vec, b: Vec, c: Vec, color: string): void {
    for (const v of [a, b, c]) { this.points.push(...this.move(v)); this.colors.push(color); }
  }

  /** Four corners, counted against the clock when seen from the front. */
  quad(a: Vec, b: Vec, c: Vec, d: Vec, color: string): void { this.tri(a, b, c, color); this.tri(a, c, d, color); }

  /** A box standing on y, centred on x and z. It has no underside. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, top = color): void {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h;
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], color);
    this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], color);
    this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], color);
    this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], color);
    this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], top);
  }

  /** An upright round shape. Different radii at the bottom and top make a cone. The colours take turns around it. */
  round(bottom: number, top: number, h: number, x: number, y: number, z: number, color: string | readonly string[], sides = 8): void {
    const colors = typeof color === 'string' ? [color] : color;
    const at = (r: number, i: number, level: number): Vec => [x + r * Math.sin((i / sides) * 2 * Math.PI), level, z + r * Math.cos((i / sides) * 2 * Math.PI)];
    for (let i = 0; i < sides; i++) {
      const c = colors[i % colors.length]!;
      if (bottom > 0) this.tri(at(bottom, i, y), at(bottom, i + 1, y), at(top, i + 1, y + h), c);
      if (top > 0) {
        this.tri(at(bottom, i, y), at(top, i + 1, y + h), at(top, i, y + h), c);
        this.tri([x, y + h, z], at(top, i, y + h), at(top, i + 1, y + h), c);
      }
    }
  }

  /** A wheel standing on its rim, with its axle along x and a hub in another colour. */
  wheel(r: number, wide: number, x: number, y: number, z: number, color: string, hub: string, sides = 12): void {
    const at = (radius: number, i: number, side: number): Vec => [x + (side * wide) / 2, y + radius * Math.cos((i / sides) * 2 * Math.PI), z + radius * Math.sin((i / sides) * 2 * Math.PI)];
    for (let i = 0; i < sides; i++) {
      this.quad(at(r, i, -1), at(r, i, 1), at(r, i + 1, 1), at(r, i + 1, -1), color);
      for (const [radius, side, c] of [[r, 1, color], [r, -1, color], [r * 0.55, 1.15, hub], [r * 0.55, -1.15, hub]] as const) {
        const middle: Vec = [x + (side * wide) / 2, y, z], a = at(radius, i, side), b = at(radius, i + 1, side);
        if (side > 0) this.tri(middle, a, b, c); else this.tri(middle, b, a, c);
      }
    }
  }

  /** A lumpy ball with 20 faces, or 80 when fine. */
  ball(r: number, x: number, y: number, z: number, color: string, { tall = 1, fine = false, rough = 0 } = {}): void {
    const g = (1 + Math.sqrt(5)) / 2;
    const corners: Vec[] = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
    const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const put = (v: Vec): Vec => {
      const l = Math.hypot(...v), n = v.map((q) => q / l) as unknown as Vec, k = r * (1 + rough * Math.sin(n[0] * 7 + n[1] * 5 + n[2] * 9));
      return [x + n[0] * k, y + n[1] * k * tall, z + n[2] * k];
    };
    const mid = (a: Vec, b: Vec): Vec => { const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as const, l = Math.hypot(...m) / Math.hypot(...a); return [m[0] / l, m[1] / l, m[2] / l]; };
    for (const face of faces) {
      const [a, b, c] = face.map((i) => corners[i]!) as [Vec, Vec, Vec];
      if (!fine) { this.tri(put(a), put(b), put(c), color); continue; }
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      for (const [p, q, s] of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as const) this.tri(put(p), put(q), put(s), color);
    }
  }

  /** A square bar from one point to another. */
  bar(a: Vec, b: Vec, thick: number, color: string): void {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[2]) / l;
    const u: Vec = flat > 0.01 ? [-d[2] / (l * flat), 0, d[0] / (l * flat)] : [1, 0, 0];
    const v: Vec = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l], h = thick / 2;
    const at = (p: Vec, i: number, j: number): Vec => [p[0] + (u[0] * i + v[0] * j) * h, p[1] + (u[1] * i + v[1] * j) * h, p[2] + (u[2] * i + v[2] * j) * h];
    const around = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;
    around.forEach(([i, j], k) => { const [m, n] = around[(k + 1) % 4]!; this.quad(at(a, i, j), at(a, m, n), at(b, m, n), at(b, i, j), color); });
  }

  /** A hoop of bars standing upright, facing along z. */
  hoop(r: number, x: number, y: number, z: number, thick: number, color: string, parts = 24): void {
    const at = (i: number): Vec => [x + r * Math.cos((i / parts) * 2 * Math.PI), y + r * Math.sin((i / parts) * 2 * Math.PI), z];
    for (let i = 0; i < parts; i++) this.bar(at(i), at(i + 1), thick, color);
  }

  /** Fills an outline, facing up. Height can change from corner to corner. */
  sheet(ring: readonly Point[], y: number | ((p: Point) => number), color: string): void {
    const flat = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
    if (flat.length < 3) return;
    const level = typeof y === 'number' ? (): number => y : y;
    const vec = (p: Point): Vec => [p[0], level(p), p[1]];
    for (const [i, j, k] of ShapeUtils.triangulateShape(flat.map(([x, z]) => new Vector2(x, z)), []) as [number, number, number][]) {
      const a = flat[i]!, b = flat[j]!, c = flat[k]!, up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (up >= 0) this.tri(vec(a), vec(b), vec(c), color); else this.tri(vec(a), vec(c), vec(b), color);
    }
  }

  /** Upright walls around an outline, from one height to another. */
  walls(ring: readonly Point[], from: number | ((p: Point) => number), to: number | ((p: Point) => number), color: string): void {
    const low = typeof from === 'number' ? (): number => from : from, high = typeof to === 'number' ? (): number => to : to, r = outward(ring);
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]!; this.quad([p[0], low(p), p[1]], [q[0], low(q), q[1]], [q[0], high(q), q[1]], [p[0], high(p), p[1]], color); });
  }

  /** A roof of any cross section over any outline. The ridge runs along the first coordinate. */
  roof(ring: readonly Point[], profile: Profile, color: string): void {
    const height = heightIn(profile), reach = Math.max(...ring.map((p) => Math.abs(p[1]))) + 1;
    profile.slice(1).forEach(([high], i) => {
      const low = i === 0 ? -reach : profile[i]![0], top = i === profile.length - 2 ? reach : high;
      this.sheet(slice(ring, low, top), height, color);
    });
  }
}

/** Reads a roof's height at a point. Past the edges the slope carries on. */
export function heightIn(profile: Profile): (p: Point) => number {
  return ([, v]) => {
    let i = 0;
    while (i < profile.length - 2 && v > profile[i + 1]![0]) i++;
    const [a, h] = profile[i]!, [b, k] = profile[i + 1]!;
    return h + ((k - h) * (v - a)) / (b - a);
  };
}

/** The outline with a corner added wherever it crosses a fold in the roof, so walls can follow the roof. */
export function foldedRing(ring: readonly Point[], profile: Profile): Point[] {
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length]!, between = profile.slice(1, -1).map(([v]) => v).filter((v) => (v - p[1]) * (v - q[1]) < 0);
    const ts = between.map((v) => (v - p[1]) / (q[1] - p[1])).sort((a, b) => a - b);
    return [p, ...ts.map((t): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])];
  });
}
