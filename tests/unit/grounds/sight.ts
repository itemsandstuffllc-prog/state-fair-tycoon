import { headingOf } from '../../../src/grounds/camera.ts';
import type { Vec } from '../../../src/grounds/model.ts';
import { STYLE } from '../../../src/grounds/style.ts';

/** The four ways the game's camera stands, by quarter turn, in radians. */
export const HEADINGS = [0, 1, 2, 3].map((turn) => headingOf({ x: 0, z: 0, height: 0, turn }, STYLE.camera));

/** How steeply the camera looks down, in radians. */
export const PITCH = (STYLE.camera.pitch * Math.PI) / 180;

/** The way from anything in the scene to the camera at a heading. */
export const toCamera = (heading: number): Vec => [Math.sin(heading) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(heading) * Math.cos(PITCH)];

/** The points where the line from a spot to the camera meets a triangle, out of a list of triangles with nine numbers each. */
export function hits(points: readonly number[], from: Vec, to: Vec): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < points.length; i += 9) {
    const ax = points[i]!, ay = points[i + 1]!, az = points[i + 2]!, e = [points[i + 3]! - ax, points[i + 4]! - ay, points[i + 5]! - az] as const, f = [points[i + 6]! - ax, points[i + 7]! - ay, points[i + 8]! - az] as const;
    const p = [to[1] * f[2] - to[2] * f[1], to[2] * f[0] - to[0] * f[2], to[0] * f[1] - to[1] * f[0]] as const, det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2];
    if (Math.abs(det) < 1e-9) continue;
    const s = [from[0] - ax, from[1] - ay, from[2] - az] as const, u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det, q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]] as const, v = (to[0] * q[0] + to[1] * q[1] + to[2] * q[2]) / det, t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0.03) out.push([from[0] + to[0] * t, from[1] + to[1] * t, from[2] + to[2] * t]);
  }
  return out;
}

/** The triangles that come within a distance of a spot on the ground. */
export function near(points: readonly number[], [x, z]: readonly [number, number], reach: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 9) if ([0, 3, 6].some((k) => Math.hypot(points[i + k]! - x, points[i + k + 2]! - z) < reach)) out.push(...points.slice(i, i + 9));
  return out;
}
