import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { mixColors } from './ground.ts';
import type { Point } from './map.ts';
import { foldedRing, heightIn } from './model.ts';
import type { Profile } from './model.ts';
import { grow, inside, outward, random } from './shapes.ts';
import { STYLE } from './style.ts';

// What makes a big roof read as a roof from above: seams in the metal, a cap along every ridge, skylights and vents, and at a fair in poor repair patches of other
// metal and streaks of rust. It is laid over any roof from its outline and its cross section. The sizes and colours are in style.json.

const R = STYLE.roofs;

/** The pieces of a line across an outline that are inside it, as pairs of second coordinates. */
function across(ring: readonly Point[], u: number): [number, number][] {
  const cuts = ring.flatMap(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]!; return a > u !== c > u ? [b + ((u - a) / (c - a)) * (d - b)] : []; }).sort((a, b) => a - b);
  return cuts.flatMap((v, i) => (i % 2 === 0 && i + 1 < cuts.length ? [[v, cuts[i + 1]!] as [number, number]] : []));
}

/** Dresses a roof in its building's own terms, with the ridge along the first coordinate. */
export function dressRoof(p: Parts, ring: readonly Point[], profile: Profile, color: string, worn: boolean, { lights = true, vents = true, every = 1, clear = true } = {}): void {
  const at = heightIn(profile), m = p.solid, us = ring.map((q) => q[0]), u0 = Math.min(...us), u1 = Math.max(...us), long = u1 - u0, next = random(Math.round(long * 31 + ring.length)), seam = mixColors(color, R.seam.ink, R.seam.share), cap = mixColors(color, '#ffffff', 0.22);
  /** A flat piece that follows the slope, a little above it. It is left out where it would hang over the edge or lie across a fold. */
  const piece = (u: number, v: number, wide: number, deep: number, up: number, ink: string, to = m): boolean => {
    const corners: Point[] = [[u - wide / 2, v - deep / 2], [u + wide / 2, v - deep / 2], [u + wide / 2, v + deep / 2], [u - wide / 2, v + deep / 2]];
    if (!corners.every((q) => inside(q, ring)) || profile.some(([f]) => Math.abs(f - v) < deep / 2)) return false;
    to.sheet(corners, (q) => at(q) + up, ink);
    return true;
  };
  const n = Math.max(1, Math.round(long / R.seam.every)), folds = profile.map(([v]) => v);
  for (let i = 1; i < n; i++) {
    const u = u0 + (long * i) / n, w = R.seam.wide / 2;
    for (const [a, b] of across(ring, u)) { const cuts = [a + 0.05, ...folds.filter((f) => f > a + 0.1 && f < b - 0.1), b - 0.05]; for (let k = 0; k + 1 < cuts.length; k++) m.sheet([[u - w, cuts[k]!], [u + w, cuts[k]!], [u + w, cuts[k + 1]!], [u - w, cuts[k + 1]!]], (q) => at(q) + 0.05, seam); }
  }
  const ridges = profile.filter(([, h], i) => h > (profile[i - 1]?.[1] ?? Infinity) && h > (profile[i + 1]?.[1] ?? Infinity)).map(([v]) => v);
  // A little inside the gable ends, so that the cap of an odd outline never hangs in the air.
  const on = (u: number, v: number): boolean => inside([u, v], ring);
  for (const v of ridges) {
    const count = Math.ceil(long / R.cap.piece), step = long / count;
    for (let i = 0; i < count; i++) { const a = u0 + i * step, b = a + step; if (!on(a + 0.02, v) || !on(b - 0.02, v)) continue; for (const s of [-1, 1]) { const o: Point[] = [[a, v], [b, v], [b, v + s * R.cap.wide], [a, v + s * R.cap.wide]]; m.sheet(o, (q) => at(q) + 0.1, cap); } }
    if (vents) for (let u = u0 + R.vent.every / 2; u < u1; u += R.vent.every) if (on(u, v)) { const y = at([u, v]); m.round(0.5, 0.5, 0.9, u, y - 0.15, v, R.vent.color, 8); m.round(0.95, 0.35, 0.5, u, y + 0.7, v, mixColors(R.vent.color, '#ffffff', 0.25), 8); }
  }
  if (lights) for (const v of ridges) for (const s of [-1, 1]) { const near = folds.filter((f) => (f - v) * s > 0.1).sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0] ?? v, deep = Math.min(R.light.deep, Math.abs(near - v) * 0.5), middle = v + (near - v) * 0.5; if (deep > 1.2) for (let u = u0 + (R.light.every * every) / 2; u < u1; u += R.light.every * every) piece(u, middle, R.light.wide, deep, 0.09, clear ? R.light.color : R.light.plain, clear ? p.glass : m); }
  if (!worn) return;
  const reach = Math.max(...ring.map((q) => Math.abs(q[1]))), area = long * reach * 2;
  for (let i = 0; i < area / R.patch.every; i++) piece(u0 + next() * long, (next() * 2 - 1) * reach, 1.8 + next() * 3.6, 1.4 + next() * 2.6, 0.07, mixColors(color, R.patch.colors[i % R.patch.colors.length]!, 0.55 + next() * 0.4));
  for (let i = 0; i < area / R.rust.every; i++) piece(u0 + next() * long, (next() * 2 - 1) * reach, 0.25 + next() * 0.5, 2 + next() * 5, 0.06, mixColors(color, R.rust.color, 0.35 + next() * 0.4));
}

/** A flat hall's roof as a row of long low gables side by side, inside the low wall round its edge. Gives back their cross section and outline. */
export function bays(p: Parts, ring: readonly Point[], width: number, y: number, cap: string, wall: string): { ring: Point[]; profile: Profile } {
  const { count, rise, in: off } = R.bays, inner = grow(ring, -off), wide = width - off * 2, step = wide / count, profile: [number, number][] = Array.from({ length: count * 2 + 1 }, (_, i) => [-wide / 2 + (i * step) / 2, y + (i % 2 ? rise : 0)]), at = heightIn(profile);
  p.solid.roof(inner, profile, cap);
  p.solid.walls(foldedRing(outward(inner), profile), y - 0.1, at, wall);
  return { ring: inner, profile };
}

/** A pair of doors under a roof of their own on brackets, on one side of a building, where the walkways lead to it. Nothing of it stands on the ground. */
export function porch(p: Parts, ring: readonly Point[], side: 0 | 1 | 2 | 3, cap: string): void {
  const flip = (q: readonly Point[]): Point[] => q.map(([a, b]) => [b, a]), cuts = (side % 2 ? across(flip(ring), 0) : across(ring, 0)).flat(), { wide, deep, at, door, high, color, dark } = R.porch;
  if (cuts.length === 0) return;
  const out = side === 0 || side === 1 ? Math.max(...cuts) : -Math.min(...cuts), turn = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]!;
  place(p, Math.sin(turn) * out, 0, Math.cos(turn) * out, turn, () => {
    const s = p.solid, w = wide / 2;
    s.box(door + 0.5, high + 0.25, 0.12, 0, 0, 0.06, color); s.box(door, high, 0.12, 0, 0, 0.1, dark);
    for (const x of [-door / 4, door / 4]) p.glass.box(door * 0.34, high * 0.45, 0.06, x, high * 0.42, 0.18, '#ffd48a');
    s.box(0.08, high, 0.06, 0, 0, 0.19, color);
    s.quad([-w, at, deep], [w, at, deep], [w, at + 1, 0.02], [-w, at + 1, 0.02], cap); s.quad([w, at - 0.05, deep], [-w, at - 0.05, deep], [-w, at + 0.95, 0.02], [w, at + 0.95, 0.02], dark);
    s.box(wide + 0.1, 0.3, 0.12, 0, at - 0.22, deep, color);
    for (const x of [-w + 0.4, w - 0.4]) s.bar([x, at - 1.1, 0.1], [x, at - 0.1, deep - 0.3], 0.16, color);
  });
}

/** A raised strip along the ridges of a wide roof, with a row of panes down both sides, to let in light and air. */
export function monitors(p: Parts, box: { length: number }, profile: Profile, wall: string, cap: string): void {
  const { wide, high, share } = R.monitor, long = box.length * share;
  for (const [v, h] of profile.filter(([, y], i) => y > (profile[i - 1]?.[1] ?? Infinity) && y > (profile[i + 1]?.[1] ?? Infinity))) {
    const w = wide / 2, y = h - 0.5, top = h + high;
    p.solid.box(long, high + 0.5, wide, 0, y, v, wall);
    for (const s of [-1, 1]) { const q = [[-long / 2 - 0.5, top - 0.1, v + s * (w + 0.5)], [long / 2 + 0.5, top - 0.1, v + s * (w + 0.5)], [long / 2 + 0.5, top + 0.75, v], [-long / 2 - 0.5, top + 0.75, v]] as const; if (s > 0) p.solid.quad(q[0], q[1], q[2], q[3], cap); else p.solid.quad(q[1], q[0], q[3], q[2], cap); }
    for (const s of [-1, 1]) { const x = (s * long) / 2, a = [x, top, v - w] as const, b = [x, top, v + w] as const, c = [x, top + 0.7, v] as const; if (s > 0) p.solid.tri(b, a, c, wall); else p.solid.tri(a, b, c, wall); }
    for (const s of [-1, 1]) place(p, 0, 0, v + s * (w + 0.03), s > 0 ? 0 : Math.PI, () => { const n = Math.floor(long / 3.4); for (let i = 0; i < n; i++) { const x = -long / 2 + (long * (i + 0.5)) / n; p.glass.quad([x - 1.2, h + 0.15, 0], [x + 1.2, h + 0.15, 0], [x + 1.2, top - 0.2, 0], [x - 1.2, top - 0.2, 0], ['#ffd48a', '#ffc56e', '#ffe0a6'][i % 3]!); } });
  }
}
