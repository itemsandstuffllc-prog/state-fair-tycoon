import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import typeface from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { slideOf, wayOut } from './layout.ts';
import type { Copy, Ride } from './layout.ts';
import type { GroundsMap, Landmark, Point, Spot } from './map.ts';
import { Model } from './model.ts';
import type { Vec } from './model.ts';
import { centroid, inside, lengthOf, nearestOn, pointAlong, turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

const font = new FontLoader().parse(typeface as never);

/** Solid letters standing on y, centred on x, facing +z. The width is squeezed to fit when a limit is given. */
export function letters(m: Model, text: string, size: number, y: number, z: number, color: string, most = Infinity): void {
  const g = new TextGeometry(text, { font, size, depth: size * 0.22, curveSegments: 2 }), p = g.getAttribute('position');
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!, k = Math.min(1, most / (max.x - min.x)), v = (i: number): Vec => [(p.getX(i) - (min.x + max.x) / 2) * k, y + p.getY(i), z + p.getZ(i)];
  for (let i = 0; i < p.count; i += 3) m.tri(v(i), v(i + 1), v(i + 2), color);
}

/** The main gate: dark lattice towers through a pale canopy, the fair's name in letters, and booths between the towers. */
export function drawMainGate(p: Parts, name: string, at: Point, out: Point): void {
  const { towers, span, high, canopy, deep, letter } = STYLE.gate, dark = '#2b2e34', pale = '#ece4d0', stone = '#b9a888', gap = span / (towers - 1);
  place(p, at[0], 0, at[1], turnTo(out), () => {
    for (let i = 0; i < towers; i++) {
      const x = -span / 2 + gap * i, end = i === 0 || i === towers - 1, w = end ? 4.6 : 3, h = end ? high + 2 : high;
      const c = [[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]] as const;
      p.solid.box(w + 1, 1.6, w + 1, x, 0, 0, stone);
      c.forEach(([a, b], k) => {
        const [d, e] = c[(k + 1) % 4]!;
        p.solid.box(0.42, h, 0.42, x + a, 0, b, dark);
        for (let y = 1.6, up = 0; y < h - 1; y += 3, up++) { p.solid.bar([x + a, y, b], [x + d, Math.min(h, y + 3), e], 0.2, dark); p.solid.bar([x + a, Math.min(h, y + 3), b], [x + d, Math.min(h, y + 3), e], 0.24, dark); }
      });
      p.solid.round(w * 0.72, w * (end ? 0.95 : 0.72), end ? 2 : 0.8, x, h, 0, dark, 8);
      if (end) p.solid.round(w * 0.95, 0.4, 1.8, x, h + 2, 0, dark, 8);
      p.glow.box(w * 0.5, 1, w * 0.5, x, h - 1.6, 0, '#ffe2a0');
    }
    // Slats, so light falls through the canopy.
    const slats = 13;
    for (let k = 0; k < slats; k++) p.solid.box(span + 8, 0.35, (deep / slats) * 0.66, 0, canopy, -deep / 2 + (deep * (k + 0.5)) / slats, pale);
    for (const z of [-deep / 2, deep / 2]) p.solid.box(span + 9, 1, 0.5, 0, canopy - 0.4, z, pale);
    letters(p.glow, name.toUpperCase(), letter, canopy + 0.6, deep / 2 + 0.1, '#c2352b', span - 2);
    for (let i = 0; i < 40; i++) p.glow.box(0.28, 0.28, 0.28, -span / 2 + (span * (i + 0.5)) / 40, canopy - 0.75, deep / 2 + 0.3, '#ffe2a0');
    for (let i = 0; i < towers - 1; i++) {
      const x = -span / 2 + gap * (i + 0.5);
      p.solid.box(4.6, 3, 3.4, x, 0, 0, '#cbb994', '#efe9da');
      p.solid.box(5.4, 0.35, 4.4, x, 3, 0, '#f3eee0');
      for (const z of [-1.76, 1.76]) for (const w of [-1.3, 0, 1.3]) p.glass.box(0.95, 1, 0.08, x + w, 1.3, z, '#ffd48a');
    }
  });
}

/** A plain gate: two posts, a beam and a hut, or a swing barrier for cars. */
function drawGate(p: Parts, at: Point, out: Point, walking: boolean): void {
  place(p, at[0], 0, at[1], turnTo(out), () => {
    for (const x of [-7, 7]) { p.solid.box(1.2, walking ? 6 : 1.6, 1.2, x, 0, 0, '#8e4a3a', '#cfc4ae'); }
    if (walking) { p.solid.box(15.4, 1.3, 0.8, 0, 5, 0, '#ece4d0'); p.glow.box(13, 0.25, 0.25, 0, 4.8, 0.5, '#ffe2a0'); } else p.solid.box(12, 0.2, 0.2, 0.6, 1.2, 0, '#e8e2d2');
    p.solid.box(2.6, 2.6, 2.6, 4.6, 0, -2.4, '#cbb994', '#efe9da');
    p.glass.box(1.6, 0.9, 0.1, 4.6, 1.2, -1.06, '#ffd48a');
  });
}

/** Draws every gate, with the fair's name on the main one. */
export function drawGates(p: Parts, map: GroundsMap): void {
  for (const g of map.gates) if (g.main) drawMainGate(p, map.fair, g.at, wayOut(g, map)); else drawGate(p, g.at, wayOut(g, map), g.type !== 'vehicle');
}

/** How high the chairlift's cable hangs some way along the line. It climbs out of each station and drops into the next. */
export function cableHeight(distance: number, length: number): number {
  const { height, low, slope, towerEvery } = STYLE.lift, end = Math.min(distance, length - distance), t = Math.min(1, Math.max(0, (end - 6) / slope)), span = length / Math.round(length / towerEvery);
  return low + (height - low) * t * t * (3 - 2 * t) - (t < 1 ? 0 : Math.sin(((distance % span) / span) * Math.PI) * 0.7);
}

/** The chairlift: a pen, a mast and a red wheel at each end, blue towers with red arms, and the cable. Gives back where the chairs hang. */
export function drawLift(p: Parts, lift: Landmark): Copy[] {
  const line = lift.line!, length = lengthOf(line), { apart, towerEvery, chairEvery, canopies } = STYLE.lift, n = Math.round(length / towerEvery), side = (d: number, k: number): Vec => { const { at, along } = pointAlong(line, d); return [at[0] - along[1] * k * apart, cableHeight(d, length), at[1] + along[0] * k * apart]; };
  for (const k of [-1, 1]) for (let d = 0; d < length; d += 6) p.solid.bar(side(d, k), side(Math.min(length, d + 6), k), 0.14, '#2b2d32');
  for (let i = 1; i < n; i++) {
    const d = (length * i) / n, { at, along } = pointAlong(line, d), y = cableHeight(d, length);
    place(p, at[0], 0, at[1], turnTo(along), () => {
      p.solid.round(0.6, 0.6, 0.5, 0, 0, 0, '#a9a08e', 6);
      p.solid.round(0.42, 0.3, y + 0.5, 0, 0, 0, '#2f66a3', 7);
      p.solid.box(apart * 2 + 0.8, 0.45, 0.5, 0, y + 0.25, 0, '#c2352b');
      for (const x of [-apart, apart]) p.solid.box(0.3, 0.4, 2.4, x, y, 0, '#c2352b');
    });
  }
  [0, length].forEach((d, i) => {
    const { at, along } = pointAlong(line, d), y = cableHeight(d, length), out: Point = i ? along : [-along[0], -along[1]];
    place(p, at[0], 0, at[1], turnTo(out), () => {
      p.solid.sheet([[-9, -12], [9, -12], [9, 7], [-9, 7]], 0.05, '#8d8980');
      p.solid.round(0.5, 0.4, y + 1, 0, 0, 0, '#2f66a3', 8);
      p.solid.bar([0, 0.2, 4.5], [0, y, 0.4], 0.45, '#2f66a3');
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, b = a + Math.PI / 4; p.solid.bar([0, y, 0], [Math.cos(a) * apart, y, Math.sin(a) * apart], 0.16, '#c2352b'); p.solid.bar([Math.cos(a) * apart, y, Math.sin(a) * apart], [Math.cos(b) * apart, y, Math.sin(b) * apart], 0.3, '#c2352b'); }
      if (i) p.solid.box(1.6, 1.2, 1.6, 0, y + 0.8, 0, '#2f66a3');
      // The pen, open on one side.
      for (const [a, b] of [[[-9, 7], [9, 7]], [[9, 7], [9, -12]], [[-9, 7], [-9, -5]]] as const) { for (const h of [0.25, 1.25]) p.solid.bar([a[0], h, a[1]], [b[0], h, b[1]], 0.1, '#23262b'); const c = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let k = 0; k <= c; k++) p.solid.box(0.12, 1.3, 0.12, a[0] + ((b[0] - a[0]) * k) / c, 0, a[1] + ((b[1] - a[1]) * k) / c, '#23262b'); }
      p.solid.box(8, 1, 0.1, 0, 0.3, 7.1, '#2f66a3');
      for (const x of [-9, 9]) { p.solid.box(0.2, 6, 0.2, x, 0, 7, '#3a4048'); p.glow.box(1, 0.5, 0.4, x, 6, 7, '#fff0c8'); }
    });
  });
  return Array.from({ length: Math.floor((length - 16) / chairEvery) * 2 }, (_, i) => {
    const k = i % 2 ? 1 : -1, [x, y, z] = side(8 + Math.floor(i / 2) * chairEvery + (k > 0 ? chairEvery / 2 : 0), k), { along } = pointAlong(line, 0);
    return { x, y, z, turn: turnTo(k > 0 ? along : [-along[0], -along[1]]), color: canopies[(i * 3 + (i >> 2)) % canopies.length]! };
  });
}

/** The giant slide, with the bottom of the run toward +z. Riders go in at ground level under the top, so there are no outside stairs. */
export function drawSlide(p: Parts, at: Copy): void {
  const { length, width, high, lanes } = STYLE.slide, steps = 22;
  const y = (t: number): number => (t > 0.94 ? 0.3 : 0.3 + (high - 0.3) * (1 - t / 0.94) + Math.sin((t / 0.94) * Math.PI * 6) * 0.55 * Math.sin((t / 0.94) * Math.PI)), z = (t: number): number => -length / 2 + 4 + (length - 4) * t;
  place(p, at.x, 0, at.z, at.turn, () => {
    for (let i = 0; i < steps; i++) {
      const a = i / steps, b = (i + 1) / steps;
      for (let l = 0; l < lanes; l++) { const x = -width / 2 + (width * l) / lanes, w = width / lanes; p.solid.quad([x, y(b), z(b)], [x + w, y(b), z(b)], [x + w, y(a), z(a)], [x, y(a), z(a)], l % 2 ? '#f0c02c' : '#f7d350'); }
      for (const s of [-1, 1]) {
        const x = (s * width) / 2, quad = (x0: number, lo: (t: number) => number, hi: (t: number) => number, color: string): void => { const q: [Vec, Vec, Vec, Vec] = [[x0, lo(a), z(a)], [x0, lo(b), z(b)], [x0, hi(b), z(b)], [x0, hi(a), z(a)]]; if (s < 0) p.solid.quad(...q, color); else p.solid.quad(q[1], q[0], q[3], q[2], color); };
        quad(x, () => 0, (t) => y(t) + 0.3, '#3f8a55');
        quad(x + s * 0.05, (t) => y(t) + 0.1, (t) => y(t) + 0.7, '#e56aa0');
        quad(x - s * 0.1, (t) => y(t), (t) => y(t) + 0.7, '#e56aa0');
        p.solid.box(0.3, 0.12, z(b) - z(a), x, y((a + b) / 2) + 0.62, (z(a) + z(b)) / 2, '#e56aa0');
        if (i % 3 === 0) { p.solid.box(0.12, 2.6, 0.12, x, y(a), z(a), '#f4f1e8'); p.solid.tri([x, y(a) + 2.6, z(a)], [x, y(a) + 1.7, z(a)], [x, y(a) + 2.15, z(a) + 1.4], '#e56aa0'); p.solid.tri([x, y(a) + 1.7, z(a)], [x, y(a) + 2.6, z(a)], [x, y(a) + 2.15, z(a) + 1.4], '#e56aa0'); }
        p.glow.box(0.3, 0.3, 0.3, x, y(a) + 0.8, z(a), i % 2 ? '#ffe08a' : '#ff9cc8');
      }
    }
    const back = -length / 2 + 2;
    p.solid.box(width, high, 4, 0, 0, back, '#3f8a55', '#d9d4c7');
    p.solid.box(3, 2.8, 0.2, 0, 0, back - 2.05, '#23262b');
    for (const x of [-width / 2 + 0.3, width / 2 - 0.3]) for (const q of [-1.7, 1.7]) p.solid.box(0.35, 4.4, 0.35, x, high, back + q, '#e56aa0');
    p.solid.box(width + 0.4, 1.6, 4.2, 0, high + 3, back, '#e56aa0');
    p.solid.box(width + 1, 0.2, 5, 0, 0.02, length / 2 + 2, '#c8503a');
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.solid.box(1, 0.5 + k * 0.45, 9, s * (width / 2 + 2 + k), 0, length / 2 - 3, '#b9bec1');
  });
}

const STRIPES = [['#c8402f', '#f6efdd'], ['#2f7f86', '#f6efdd'], ['#e0a92e', '#c8402f'], ['#3a72a8', '#f4d35e'], ['#7b5aa0', '#f2c1d3']] as const;

/** A round striped top on a drum, with posts and a row of lights along its rim. */
function top(p: Parts, r: number, high: number, stripes: readonly string[], sides = 16): void {
  p.solid.round(r + 0.4, r + 0.4, 0.5, 0, 0, 0, '#8c7355', sides);
  p.solid.round(r * 0.22, r * 0.22, high, 0, 0, 0, stripes[0]!, 8);
  for (let i = 0; i < sides / 2; i++) { const a = (i / (sides / 2)) * 2 * Math.PI; p.solid.box(0.22, high, 0.22, Math.sin(a) * r * 0.92, 0, Math.cos(a) * r * 0.92, '#e9b84a'); }
  p.solid.round(r, r, 1.1, 0, high, 0, stripes, sides);
  p.solid.round(r + 0.3, 0, r * 0.42, 0, high + 1.1, 0, stripes, sides);
  p.solid.ball(0.5, 0, high + 1.4 + r * 0.42, 0, '#e9b84a');
  for (let i = 0; i < sides; i++) { const a = (i / sides) * 2 * Math.PI; p.glow.box(0.35, 0.35, 0.35, Math.sin(a) * (r + 0.35), high + 0.8, Math.cos(a) * (r + 0.35), i % 2 ? '#ffe08a' : '#ffb36b'); }
}

/** The carousel: a round top over a ring of horses. */
function carousel(p: Parts, r: number, stripes: readonly string[]): void {
  top(p, r, 4.6, stripes);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI, q = i % 2 ? 0.76 : 0.55, c = ['#f7f2e6', '#c98a55', '#4a4540'][i % 3]!; place(p, Math.sin(a) * r * q, 1.2 + (i % 3) * 0.3, Math.cos(a) * r * q, a + Math.PI / 2, () => { p.solid.box(0.5, 0.7, 1.5, 0, 0, 0, c); p.solid.box(0.35, 0.9, 0.45, 0, 0.5, 0.75, c); }); }
}

const RIDES: Record<string, (p: Parts, i: number) => void> = {
  wheel: (p) => {
    const r = 15, y = 18;
    for (const z of [-1.6, 1.6]) { p.solid.hoop(r, 0, y, z, 0.4, '#c8492f', 28); p.solid.hoop(r * 0.6, 0, y, z, 0.24, '#e2ad3a', 20); for (const x of [-7, 7]) p.solid.bar([x, 0, z * 2], [0, y, z], 0.7, '#f4efe2'); }
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      for (const z of [-1.6, 1.6]) { p.solid.bar([0, y, z], [c * r, y + s * r, z], 0.18, '#efe9da'); for (const q of [0.3, 0.5, 0.7, 0.9]) p.glow.box(0.34, 0.34, 0.34, c * r * q, y + s * r * q, z * 1.15, k % 2 ? '#ffe08a' : '#8fd0ff'); p.glow.box(0.5, 0.5, 0.5, c * r, y + s * r, z * 1.2, '#ff9c6b'); }
      p.solid.box(2.2, 1.9, 2.2, c * r, y + s * r - 2.4, 0, ['#c8402f', '#e0a92e', '#2f7f86', '#7b5aa0', '#3f8a55'][k % 5]!, '#f4efe2');
    }
    p.solid.box(16, 0.8, 9, 0, 0, 0, '#6f6a62');
  },
  tower: (p) => {
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.solid.box(0.35, 36, 0.35, x, 0, z, '#d9dee1');
    for (let y = 0; y < 35; y += 3) { p.solid.bar([-1, y, 1], [1, y + 3, 1], 0.2, '#b8c0c5'); p.solid.bar([1, y, -1], [-1, y + 3, -1], 0.2, '#b8c0c5'); p.glow.box(0.4, 1.8, 0.4, 1.3, y + 0.6, 1.3, y % 2 ? '#ff7f6b' : '#8fd0ff'); p.glow.box(0.4, 1.8, 0.4, -1.3, y + 0.6, -1.3, y % 2 ? '#8fd0ff' : '#ff7f6b'); }
    p.solid.round(3.4, 3.4, 1.5, 0, 24, 0, ['#c8402f', '#e0a92e'], 12);
    p.solid.round(1.8, 0, 3, 0, 36, 0, '#c8402f', 8);
    p.solid.round(6, 6, 0.7, 0, 0, 0, '#6f6a62', 12);
  },
  carousel: (p, i) => carousel(p, 8, STRIPES[i % 5]!),
  swing: (p, i) => {
    const [a, b] = STRIPES[i % 5]!;
    p.solid.round(5, 5, 0.6, 0, 0, 0, '#6f6a62', 12); p.solid.round(1.2, 0.8, 11, 0, 0.6, 0, a, 8); p.solid.round(3, 6.4, 1.4, 0, 11, 0, [a, b], 14); p.solid.round(6.4, 0, 2, 0, 12.4, 0, [b, a], 14);
    for (let k = 0; k < 14; k++) { const t = (k / 14) * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t); p.solid.bar([s * 6, 11.8, c * 6], [s * 9, 5, c * 9], 0.1, '#4a4f55'); p.solid.box(0.8, 0.9, 0.8, s * 9, 4.2, c * 9, k % 2 ? a : '#f4efe2'); p.glow.box(0.4, 0.4, 0.4, s * 6.5, 12.1, c * 6.5, k % 2 ? '#ffe08a' : '#ff9cc8'); }
  },
  spinner: (p, i) => {
    const [a, b] = STRIPES[i % 5]!;
    p.solid.round(9, 9, 0.7, 0, 0, 0, '#6f6a62', 14); p.solid.round(1.4, 1, 4.4, 0, 0.7, 0, b, 8); p.solid.ball(1.3, 0, 5.4, 0, a);
    for (let k = 0; k < 8; k++) { const t = (k / 8) * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t), y = k % 2 ? 3.4 : 2.2; p.solid.bar([0, 3.6, 0], [s * 7, y, c * 7], 0.4, a); p.solid.round(1.4, 1.7, 1.1, s * 7, y - 0.8, c * 7, k % 2 ? a : b, 8); for (const q of [2.5, 4.5]) p.glow.box(0.35, 0.35, 0.35, s * q, 3.9 + ((y - 3.6) * q) / 7, c * q, k % 2 ? '#ffe08a' : '#8fd0ff'); }
  },
  loop: (p) => {
    p.solid.box(16, 0.8, 8, 0, 0, 0, '#6f6a62');
    for (const z of [-0.9, 0.9]) p.solid.hoop(9, 0, 10.4, z, 0.6, '#33363d', 28);
    for (let k = 0; k < 28; k++) { const t = (k / 28) * 2 * Math.PI; p.glow.box(0.4, 0.4, 0.4, Math.cos(t) * 9.3, 10.4 + Math.sin(t) * 9.3, 1.3, k % 2 ? '#b98cff' : '#6be0d0'); }
    for (const x of [-8, 8]) p.solid.bar([x, 0, 0], [x * 0.75, 6, 0], 0.8, '#c8402f');
    for (let k = -2; k <= 2; k++) p.solid.box(1.5, 1.2, 1.6, Math.sin(k * 0.2) * 8.2, 10.4 - Math.cos(k * 0.2) * 8.2, 0, '#c8402f', '#f4efe2');
  },
  funhouse: (p) => {
    p.solid.box(14, 6, 6, 0, 0, -1, '#7b5aa0', '#a9a3b5'); p.solid.box(15, 3, 0.6, 0, 5, 2.3, '#e0a92e'); p.solid.box(4, 3.4, 0.3, -3, 0, 2.1, '#23262b');
    for (let k = 0; k < 5; k++) p.solid.box(1.8, 1.8, 0.2, -5.6 + k * 2.8, 5.6, 2.7, STRIPES[k]![0]);
    for (let k = 0; k < 14; k++) p.glow.box(0.35, 0.35, 0.35, -7 + (k * 14) / 13, 8.1, 2.4, k % 2 ? '#ffe08a' : '#ff9cc8');
  },
  // Three game tents side by side.
  tents: (p, i) => { [-6.6, 0, 6.6].forEach((x, k) => { const s = STRIPES[(i + k) % 5]!; p.solid.box(5.4, 1.2, 5.4, x, 0, 0, s[0]); for (const a of [-2.5, 2.5]) for (const b of [-2.5, 2.5]) p.solid.box(0.18, 3, 0.18, x + a, 0, b, '#f4efe2'); p.solid.at(x, 0, 0, Math.PI / 4, () => p.solid.round(4.2, 0, 2.6, 0, 3, 0, s, 8)); p.glow.box(4.6, 0.25, 0.25, x, 2.8, 2.7, '#ffe08a'); }); },
  small: (p, i) => { top(p, 4.4, 2.8, STRIPES[i % 5]!, 12); for (let k = 0; k < 6; k++) { const t = (k / 6) * 2 * Math.PI; p.solid.box(1.1, 0.9, 1.6, Math.sin(t) * 3, 0.5, Math.cos(t) * 3, STRIPES[k % 5]![0]); } },
};

/** Draws the placeholder rides. */
export function drawRides(p: Parts, rides: readonly Ride[]): void {
  rides.forEach((r, i) => place(p, r.at[0], 0, r.at[1], r.turn, () => RIDES[r.kind]!(p, i)));
}

const SPOTS: Record<string, (p: Parts, i: number) => void> = {
  carousel: (p) => carousel(p, 9, ['#c8402f', '#e9b84a', '#3a72a8']),
  'giant-corn': (p) => {
    p.solid.round(3.4, 3, 1.4, 0, 0, 0, '#b9a888', 8);
    for (let i = 0; i < 9; i++) { const r = [2, 2.3, 2.4, 2.4, 2.3, 2.1, 1.8, 1.4, 0.9][i]!; p.solid.round(r, r * 0.96, 1.15, 0, 1.4 + i * 1.3, 0, i % 2 ? ['#f2c230', '#f7d350'] : ['#f7d350', '#e8b325'], 10); }
    for (let k = 0; k < 5; k++) p.solid.at(0, 1.2, 0, (k / 5) * 2 * Math.PI, () => { for (const f of [0, 1]) { const q: [Vec, Vec, Vec, Vec] = [[-1.5, 0, 2], [1.5, 0, 2], [0.9, 4.5, 3.2], [-0.9, 4.5, 3.2]]; if (f) p.solid.quad(q[1], q[0], q[3], q[2], '#4f8a3c'); else p.solid.quad(...q, '#5f9a46'); p.solid.tri(...(f ? [q[2], q[3]] as const : [q[3], q[2]] as const), [0, 7.4, 3.9], '#6fae52'); } });
  },
  // A bird of our own: round red body, crest, dark mask and orange beak, on a stone block.
  'red-bird': (p) => {
    p.solid.box(3, 1.6, 3, 0, 0, 0, '#b3a588'); p.solid.round(1, 0.8, 1.2, 0, 1.6, 0, '#7a5a40', 7);
    p.solid.ball(1.5, 0, 4.4, 0, '#c8281e', { tall: 1.25, fine: true }); p.solid.ball(0.95, 0, 6.3, 0.5, '#d2301f', { fine: true }); p.solid.round(0.6, 0, 1.4, 0, 6.8, 0.2, '#c8281e', 5);
    p.solid.box(0.9, 0.7, 0.5, 0, 5.8, 1.15, '#23201f'); p.solid.at(0, 6.1, 1.4, 0, () => { p.solid.tri([-0.3, -0.2, 0], [0.3, -0.2, 0], [0, 0, 0.9], '#ee8a2c'); p.solid.tri([0.3, -0.2, 0], [0, 0.35, 0], [0, 0, 0.9], '#f39a3c'); p.solid.tri([0, 0.35, 0], [-0.3, -0.2, 0], [0, 0, 0.9], '#f39a3c'); });
    p.solid.bar([0, 3.8, -1], [0, 1.9, -2.6], 0.9, '#a81f17'); for (const s of [-1, 1]) p.solid.ball(0.9, s * 1.15, 4.4, -0.2, '#a81f17', { tall: 1.5 });
  },
  'timber-arch': (p) => { for (const x of [-5, 5]) { p.solid.box(2.2, 5, 2.2, x, 0, 0, '#a89a7c', '#c2b596'); p.solid.box(3.6, 0.6, 3.6, x, 0, 0, '#5f7a3c'); } p.solid.box(13, 0.8, 0.9, 0, 5, 0, '#7a5638'); for (let i = 0; i < 8; i++) { const a = -5 + i * 1.25, h = (x: number): number => 6 + 1.6 * (1 - (x / 5) ** 2); p.solid.bar([a, h(a), 0], [a + 1.25, h(a + 1.25), 0], 0.3, '#33363d'); } p.solid.box(7, 1, 0.2, 0, 5.8, 0, '#8c2f2a'); },
  // Timber frame with a pale mesh roof.
  'mesh-house': (p, i) => {
    const wood = '#c9a878', mesh = i % 2 ? '#9fc3b2' : '#b9c7a0';
    for (let x = -8; x <= 8; x += 4) { for (const z of [-5, 0, 5]) p.solid.box(0.35, 4, 0.35, x, 0, z, wood); p.solid.bar([x, 4, -5], [x, 5.4, 0], 0.25, wood); p.solid.bar([x, 5.4, 0], [x, 4, 5], 0.25, wood); }
    for (let x = -8; x < 8; x += 1) for (const s of [-1, 1]) p.solid.bar([x + 0.5, 4, s * 5], [x + 0.5, 5.4, 0], 0.1, mesh);
    for (const y of [1, 2.4, 4]) for (const z of [-5, 5]) p.solid.bar([-8, y, z], [8, y, z], 0.14, y > 3 ? wood : mesh);
    p.solid.bar([-8, 5.4, 0], [8, 5.4, 0], 0.3, wood);
    for (let k = 0; k < 9; k++) p.solid.ball(0.8 + (k % 3) * 0.3, -6.5 + k * 1.6, 0.6, (k % 4) * 2 - 3, ['#5d8a3c', '#4c7331', '#d86a8a'][k % 3]!, { rough: 0.2 });
    p.solid.box(3, 1, 0.2, 0, 3, 5.2, i % 2 ? '#7b5aa0' : '#2f66a3');
  },
  gazebo: (p) => { p.solid.round(5, 5, 0.9, 0, 0, 0, '#d9d0bd', 8); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; p.solid.box(0.35, 4, 0.35, Math.sin(a) * 4.4, 0.9, Math.cos(a) * 4.4, '#f4f1e8'); if (k) p.solid.bar([Math.sin(a) * 4.4, 1.8, Math.cos(a) * 4.4], [Math.sin(a + 0.785) * 4.4, 1.8, Math.cos(a + 0.785) * 4.4], 0.16, '#f4f1e8'); } p.solid.round(5.6, 1, 2.2, 0, 4.9, 0, '#8c2f2a', 8); p.solid.round(1, 0, 1.4, 0, 7.1, 0, '#8c2f2a', 8); p.glow.ball(0.4, 0, 4.4, 0, '#ffe2a0'); },
  amphitheater: (p) => {
    p.solid.box(14, 1.1, 8, 0, 0, -10, '#5a4a3c', '#a5825c'); for (const x of [-7, 7]) for (const z of [-13.4, -6.6]) p.solid.box(0.6, 7, 0.6, x, 0, z, '#4a5058'); p.solid.quad([-8, 8.2, -5.6], [8, 8.2, -5.6], [8, 6.8, -14.4], [-8, 6.8, -14.4], '#2f7f86'); p.solid.box(16, 0.8, 0.4, 0, 7.5, -5.7, '#e9b84a');
    for (let r = 0; r < 5; r++) for (let k = -4; k <= 4; k++) { const a = k * 0.17, q = 9 + r * 2.4; p.solid.at(Math.sin(a) * q, 0, Math.cos(a) * q - 10, a, () => p.solid.box(q * 0.15, 0.5 + r * 0.35, 0.8, 0, 0, 0, '#b9a888')); }
    for (let k = 0; k < 5; k++) p.glow.box(0.6, 0.5, 0.5, -5 + k * 2.5, 6.9, -6, k % 2 ? '#8fd0ff' : '#ffe08a');
  },
  'timber-stage': (p) => {
    p.solid.box(14, 0.8, 9, 0, 0, 0, '#6d4f36', '#a07a52'); for (const x of [-5, 5]) for (const z of [-3, 3]) p.solid.box(0.7, 5, 0.7, x, 0.8, z, '#6d4f36');
    p.solid.quad([-6, 5.6, 4], [0, 8.4, 4], [0, 8.4, -4], [-6, 5.6, -4], '#7d5a3c'); p.solid.quad([6, 5.6, -4], [0, 8.4, -4], [0, 8.4, 4], [6, 5.6, 4], '#7d5a3c'); p.solid.bar([-6, 5.7, 3.9], [6, 5.7, 3.9], 0.5, '#5a402b'); p.glow.box(3, 0.4, 0.4, 0, 5.2, 3.6, '#ffe2a0');
  },
  helipad: (p) => {
    p.solid.round(9, 9, 0.12, 0, 0, 0, '#77736b', 20); p.solid.at(0, 0.14, 0, 0, () => { p.solid.sheet([[-2.6, -3], [-1.6, -3], [-1.6, 3], [-2.6, 3]], 0, '#f4f1e8'); p.solid.sheet([[1.6, -3], [2.6, -3], [2.6, 3], [1.6, 3]], 0, '#f4f1e8'); p.solid.sheet([[-1.6, -0.5], [1.6, -0.5], [1.6, 0.5], [-1.6, 0.5]], 0, '#f4f1e8'); });
    p.solid.ball(1.7, 0, 2.1, 0.6, '#c8402f', { fine: true, tall: 0.9 }); p.solid.bar([0, 2.4, -1], [0, 2.7, -6.4], 0.45, '#c8402f'); p.solid.box(0.15, 1.6, 0.9, 0, 2.4, -6.5, '#f4efe2'); p.solid.box(9.6, 0.1, 0.35, 0, 4.1, 0.4, '#33363d'); p.solid.box(0.35, 0.1, 9.6, 0, 4.1, 0.4, '#33363d'); p.solid.box(0.25, 0.6, 0.25, 0, 3.5, 0.4, '#33363d'); for (const x of [-1.2, 1.2]) p.solid.box(0.18, 0.18, 4.4, x, 0.4, 0.4, '#33363d');
  },
};

/** Draws the landmarks, stages and attractions that have a shape of their own. Each looks toward the nearest walkway. */
export function drawSpots(p: Parts, map: GroundsMap): void {
  const spots: Spot[] = [...map.landmarks.filter((l): l is Landmark & Spot => l.at !== undefined), ...map.stages, ...map.attractions];
  spots.forEach((s, i) => {
    const draw = SPOTS[s.look ?? ''];
    if (!draw || s.building) return;
    const near = map.walkways.map((w) => nearestOn(s.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)), pond = map.water.map((w) => centroid(w.polygon)).sort((a, b) => Math.hypot(a[0] - s.at[0], a[1] - s.at[1]) - Math.hypot(b[0] - s.at[0], b[1] - s.at[1]))[0];
    const to = s.look === 'timber-stage' && pond ? pond : near.at;
    place(p, s.at[0], 0, s.at[1], turnTo([to[0] - s.at[0], to[1] - s.at[1]]), () => draw(p, i));
  });
  const slide = slideOf(map);
  if (slide) drawSlide(p, slide);
}

/** A for-sale sign on every plot, near the side that faces the fair. */
export function drawPlots(p: Parts, map: GroundsMap): void {
  for (const plot of map.parcels) {
    if (!plot.polygon) continue;
    let at = centroid(plot.polygon);
    const blocked = (q: Point): boolean => map.buildings.some((b) => inside(q, b.polygon) || nearestOn(q, [...b.polygon, b.polygon[0]!]).distance < 8) || !inside(q, plot.polygon!);
    for (let i = 0; blocked(at) && i < 60; i++) { const [x, z] = centroid(plot.polygon), a = i * 2.4, r = i * 2; at = [x + Math.cos(a) * r, z + Math.sin(a) * r]; }
    place(p, at[0], 0, at[1], 0.5, () => {
      for (const x of [-4.6, 4.6]) p.solid.box(0.5, 7, 0.5, x, 0, 0, '#7a5638');
      p.solid.box(11, 4, 0.4, 0, 2.6, 0, '#f6f0df');
      for (const f of [0, Math.PI]) p.solid.at(0, 0, 0, f, () => { letters(p.solid, 'FOR SALE', 1.35, 4.4, 0.2, '#b8412f', 9.6); letters(p.solid, `PLOT ${plot.number}`, 0.9, 3, 0.2, '#23262b', 9); });
    });
  }
}

/** One of each repeated thing, drawn once and copied. White parts take the copy's own colour. */
export const COPIES = {
  /** The stand's own body. */
  standBody(): Model { const m = new Model(); m.box(6.4, 2.6, 3, 0, 0.4, 0, '#f3eee0', '#d5d2c8'); m.box(6.2, 0.5, 2.8, 0, 0, 0, '#3a3c42'); m.box(4.6, 1.1, 0.1, 0, 1.5, 1.5, '#3b2f28'); m.box(1.4, 0.5, 1, 1.6, 3, -0.4, '#a8adb0'); m.box(5, 0.12, 0.6, 0, 1.4, 1.8, '#b98a58'); for (const x of [-1.8, 1.8]) m.box(0.16, 1.2, 0.16, x, 3, 0.9, '#4a4f55'); return m; },
  /** The stand's sign, awning and skirt, in its colour. */
  standTrim(): Model { const m = new Model(), w = '#ffffff', c = '#fbe9c0'; m.box(5.4, 1.6, 0.3, 0, 3.7, 0.95, w); m.box(4.6, 0.8, 0.06, 0, 4.1, 1.12, c); for (let i = 0; i < 8; i++) { const x = -2.8 + i * 0.7; m.quad([x, 2.4, 3.1], [x + 0.7, 2.4, 3.1], [x + 0.7, 3, 1.5], [x, 3, 1.5], i % 2 ? c : w); } m.box(6.5, 0.7, 0.06, 0, 0.35, 1.52, w); return m; },
  booth(): Model { const m = new Model(); for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) m.box(0.12, 2.3, 0.12, x, 0, z, '#d9dee1'); m.box(2.8, 0.85, 0.8, 0, 0, 0.9, '#efe6d0'); m.at(0, 0, 0, Math.PI / 4, () => m.round(2.25, 0, 1.2, 0, 2.3, 0, '#ffffff', 4)); m.box(3.2, 0.3, 3.2, 0, 2.1, 0, '#ffffff'); return m; },
  oak(): Model { const m = new Model(); m.round(0.45, 0.24, 3, 0, 0, 0, '#6d5442', 5); ([[0, 4.6, 0, 2.3], [1.5, 3.9, 0.7, 1.6], [-1.4, 4, 0.2, 1.7], [0.1, 3.9, -1.5, 1.5]] as const).forEach(([x, y, z, r], i) => m.ball(r, x, y, z, ['#5d8a3c', '#447030', '#4c7331', '#416729'][i]!, { tall: 0.86, rough: 0.14 })); return m; },
  pine(): Model { const m = new Model(); m.round(0.3, 0.2, 1.4, 0, 0, 0, '#5a4434', 5); ['#2f5a3c', '#376843', '#42774d', '#4a8054'].forEach((c, k) => m.round(2.2 - k * 0.45, 0.1, 2.6, 0, 1.2 + k * 1.5, 0, c, 8)); return m; },
  lamp(): Model { const m = new Model(), h = STYLE.lamps.high; m.round(0.26, 0.2, 0.6, 0, 0, 0, '#23252b', 6); m.round(0.1, 0.08, h, 0, 0, 0, '#23252b', 5); m.round(0.45, 0.1, 0.35, 0, h + 0.55, 0, '#e9b84a', 6); return m; },
  lampLight(): Model { const m = new Model(); m.round(0.2, 0.32, 0.55, 0, STYLE.lamps.high, 0, '#ffe6b0', 6); return m; },
  chair(): Model { const m = new Model(); m.bar([0, 0, 0], [0.5, -0.9, -0.2], 0.09, '#33363d'); m.bar([0.5, -0.9, -0.2], [0.1, -2, -0.2], 0.09, '#33363d'); m.box(1.5, 0.12, 0.6, 0, -2.2, 0.1, '#4a4f55'); m.box(1.5, 0.7, 0.1, 0, -2.1, -0.25, '#d9dee1'); m.box(1.8, 0.14, 1.2, 0, -1, 0, '#ffffff'); return m; },
  fence(): Model { const m = new Model(), { every, high, color } = STYLE.fence; m.box(0.16, high, 0.16, -every / 2, 0, 0, color); for (const y of [0.4, high - 0.2]) m.box(every, 0.1, 0.07, 0, y, 0, color); return m; },
  rail(): Model { const m = new Model(), { every } = STYLE.fence; m.box(0.24, 1.4, 0.24, -every / 2, 0, 0, '#8a6a4a'); for (const y of [0.45, 1]) m.box(every, 0.2, 0.1, 0, y, 0, '#a5835c'); return m; },
  marker(): Model { const m = new Model(); m.round(0, 1.3, 2.1, 0, 0, 0, '#e9b84a', 6); m.ball(1.35, 0, 2.5, 0, '#e9b84a'); return m; },
};
