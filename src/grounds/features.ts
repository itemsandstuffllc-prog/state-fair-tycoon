import { blocksOf } from '../crowd/theater.ts';
import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { drawMainGate, letters } from './gate.ts';
import { drawGlasshouse } from './glasshouse.ts';
import { slideOf, wayOut } from './layout.ts';
import type { Copy } from './layout.ts';
import { mainWays } from './map.ts';
import type { GroundsMap, Landmark, Point, Spot } from './map.ts';
import { Model } from './model.ts';
import type { Vec } from './model.ts';
import { cableHeight } from './motion.ts';
import { LANDMARK_CAROUSEL, drawRideBase } from './rides.ts';
import { LIT } from './roofs.ts';
import { centroid, inside, lengthOf, nearestOn, pointAlong, turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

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

/** The chairlift: a pen and a mast at each end, blue towers with red arms, and the cable. The wheels and the chairs move, so they are in movers.ts. */
export function drawLift(p: Parts, lift: Landmark): void {
  const line = lift.line!, length = lengthOf(line), { apart, towerEvery } = STYLE.lift, n = Math.round(length / towerEvery), side = (d: number, k: number): Vec => { const { at, along } = pointAlong(line, d); return [at[0] - along[1] * k * apart, cableHeight(d, length), at[1] + along[0] * k * apart]; };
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
      if (i) p.solid.box(1.6, 1.2, 1.6, 0, y + 0.8, 0, '#2f66a3');
      // The pen, open on one side.
      for (const [a, b] of [[[-9, 7], [9, 7]], [[9, 7], [9, -12]], [[-9, 7], [-9, -5]]] as const) { for (const h of [0.25, 1.25]) p.solid.bar([a[0], h, a[1]], [b[0], h, b[1]], 0.1, '#23262b'); const c = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let k = 0; k <= c; k++) p.solid.box(0.12, 1.3, 0.12, a[0] + ((b[0] - a[0]) * k) / c, 0, a[1] + ((b[1] - a[1]) * k) / c, '#23262b'); }
      p.solid.box(8, 1, 0.1, 0, 0.3, 7.1, '#2f66a3');
      for (const x of [-9, 9]) { p.solid.box(0.2, 6, 0.2, x, 0, 7, '#3a4048'); p.glow.box(1, 0.5, 0.4, x, 6, 7, '#fff0c8'); }
    });
  });
}

/** How high the giant slide is at a share of the way down, with its humps. */
export function slideHeight(t: number): number { const { high } = STYLE.slide, u = t / 0.94; return t > 0.94 ? 0.3 : 0.3 + (high - 0.3) * (1 - u) + Math.sin(u * Math.PI * 6) * 0.55 * Math.sin(u * Math.PI); }

/** How far along its own length the giant slide is at a share of the way down, from its middle. */
export function slideAlong(t: number): number { const { length } = STYLE.slide; return -length / 2 + 4 + (length - 4) * t; }

/** The giant slide, with the bottom of the run toward +z. Riders go in at ground level under the top, so there are no outside stairs. */
export function drawSlide(p: Parts, at: Copy): void {
  const { length, width, high, lanes } = STYLE.slide, steps = 22;
  const y = slideHeight, z = slideAlong;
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

const SPOTS: Record<string, (p: Parts, i: number, s: Spot) => void> = {
  carousel: (p) => drawRideBase(p, 'carousel', LANDMARK_CAROUSEL / 8),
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
  'glass-house': (p, _i, s) => drawGlasshouse(p, s.name),
  gazebo: (p) => { p.solid.round(5, 5, 0.9, 0, 0, 0, '#d9d0bd', 8); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; p.solid.box(0.35, 4, 0.35, Math.sin(a) * 4.4, 0.9, Math.cos(a) * 4.4, '#f4f1e8'); if (k) p.solid.bar([Math.sin(a) * 4.4, 1.8, Math.cos(a) * 4.4], [Math.sin(a + 0.785) * 4.4, 1.8, Math.cos(a + 0.785) * 4.4], 0.16, '#f4f1e8'); } p.cover.round(5.6, 1, 2.2, 0, 4.9, 0, '#8c2f2a', 8); p.cover.round(1, 0, 1.4, 0, 7.1, 0, '#8c2f2a', 8); p.glow.ball(0.4, 0, 4.4, 0, '#ffe2a0');
    // Festoon bulbs under the eaves, hanging a little between the posts.
    for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * Math.PI, y = 4.62 - 0.3 * Math.abs(Math.sin(k * (Math.PI / 3))) ** 2; p.cover.ball(0.13, Math.sin(a) * 4.75, y, Math.cos(a) * 4.75, `#ffd68a${LIT}`); } },
  amphitheater: (p) => {
    p.solid.box(14, 1.1, 8, 0, 0, -10, '#5a4a3c', '#a5825c'); for (const x of [-7, 7]) for (const z of [-13.4, -6.6]) p.solid.box(0.6, 7, 0.6, x, 0, z, '#4a5058'); p.cover.quad([-8, 8.2, -5.6], [8, 8.2, -5.6], [8, 6.8, -14.4], [-8, 6.8, -14.4], '#2f7f86'); p.cover.box(16, 0.8, 0.4, 0, 7.5, -5.7, '#e9b84a');
    for (const b of blocksOf()) p.solid.at(b.x, b.y, b.z - 10, b.turn, () => p.solid.box(b.wide, b.high, b.deep, 0, 0, 0, b.kind === 'bench' ? '#a5825c' : '#b9a888'));
    for (let k = 0; k < 5; k++) p.glow.box(0.6, 0.5, 0.5, -5 + k * 2.5, 6.9, -6, k % 2 ? '#8fd0ff' : '#ffe08a');
    // A bar of stage lights between the front posts, and two more on each post.
    p.solid.bar([-6.8, 7.2, -6.5], [6.8, 7.2, -6.5], 0.14, '#23262b');
    const can = (x: number, y: number, z: number): void => { p.solid.box(0.5, 0.22, 0.5, x, y + 0.34, z, '#23262b'); p.cover.box(0.42, 0.34, 0.42, x, y, z, `#ffd68a${LIT}`); };
    for (const x of [-3.75, -1.25, 1.25, 3.75]) can(x, 6.62, -6.5);
    for (const x of [-6.5, 6.5]) for (const y of [4.2, 5.3]) can(x, y, -6.1);
  },
  'timber-stage': (p) => {
    p.solid.box(14, 0.8, 9, 0, 0, 0, '#6d4f36', '#a07a52'); for (const x of [-5, 5]) for (const z of [-3, 3]) p.solid.box(0.7, 5, 0.7, x, 0.8, z, '#6d4f36');
    p.cover.quad([-6, 5.6, 4], [0, 8.4, 4], [0, 8.4, -4], [-6, 5.6, -4], '#7d5a3c'); p.cover.quad([6, 5.6, -4], [0, 8.4, -4], [0, 8.4, 4], [6, 5.6, 4], '#7d5a3c'); p.cover.bar([-6, 5.7, 3.9], [6, 5.7, 3.9], 0.5, '#5a402b'); p.glow.box(3, 0.4, 0.4, 0, 5.2, 3.6, '#ffe2a0');
    // A timber rail round three sides at the top of the posts, with lanterns hanging from it.
    const wood = '#5a402b', lantern = (x: number, z: number): void => { p.solid.box(0.44, 0.12, 0.44, x, 5.02, z, '#23262b'); p.cover.box(0.32, 0.42, 0.32, x, 4.6, z, `#ffd68a${LIT}`); };
    p.solid.bar([-5, 5.25, 3.45], [5, 5.25, 3.45], 0.2, wood); for (const x of [-5, 5]) { p.solid.bar([x, 5.25, -3], [x, 5.25, 3], 0.2, wood); for (const z of [-1.4, 1.4]) lantern(x, z); }
    for (let k = 0; k < 5; k++) lantern(-4 + k * 2, 3.45);
  },
  helipad: (p) => {
    p.solid.round(9, 9, 0.12, 0, 0, 0, '#77736b', 20); p.solid.at(0, 0.14, 0, 0, () => { p.solid.sheet([[-2.6, -3], [-1.6, -3], [-1.6, 3], [-2.6, 3]], 0, '#f4f1e8'); p.solid.sheet([[1.6, -3], [2.6, -3], [2.6, 3], [1.6, 3]], 0, '#f4f1e8'); p.solid.sheet([[-1.6, -0.5], [1.6, -0.5], [1.6, 0.5], [-1.6, 0.5]], 0, '#f4f1e8'); });
    p.solid.ball(1.7, 0, 2.1, 0.6, '#c8402f', { fine: true, tall: 0.9 }); p.solid.bar([0, 2.4, -1], [0, 2.7, -6.4], 0.45, '#c8402f'); p.solid.box(0.15, 1.6, 0.9, 0, 2.4, -6.5, '#f4efe2'); p.solid.box(9.6, 0.1, 0.35, 0, 4.1, 0.4, '#33363d'); p.solid.box(0.35, 0.1, 9.6, 0, 4.1, 0.4, '#33363d'); p.solid.box(0.25, 0.6, 0.25, 0, 3.5, 0.4, '#33363d'); for (const x of [-1.2, 1.2]) p.solid.box(0.18, 0.18, 4.4, x, 0.4, 0.4, '#33363d');
  },
};

/** Which way a landmark, a stage or an attraction looks: toward the nearest main way. The timber stage has the pond at its back, and its audience before it. */
export function spotTurn(map: GroundsMap, s: Spot): number {
  const near = mainWays(map).map((w) => nearestOn(s.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)), pond = map.water.map((w) => centroid(w.polygon)).sort((a, b) => Math.hypot(a[0] - s.at[0], a[1] - s.at[1]) - Math.hypot(b[0] - s.at[0], b[1] - s.at[1]))[0];
  return s.look === 'timber-stage' && pond ? turnTo([s.at[0] - pond[0], s.at[1] - pond[1]]) : turnTo([near.at[0] - s.at[0], near.at[1] - s.at[1]]);
}

/** Draws the landmarks, stages and attractions that have a shape of their own. */
export function drawSpots(p: Parts, map: GroundsMap): void {
  const spots: Spot[] = [...map.landmarks.filter((l): l is Landmark & Spot => l.at !== undefined), ...map.stages, ...map.attractions];
  spots.forEach((s, i) => {
    const draw = SPOTS[s.look ?? ''];
    if (!draw || s.building) return;
    place(p, s.at[0], 0, s.at[1], spotTurn(map, s), () => draw(p, i, s));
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
      for (const f of [0, Math.PI]) p.solid.at(0, 0, 0, f, () => { const ink = { faces: p.solid, sides: p.solid }; letters(ink, 'FOR SALE', 1.35, 4.4, 0.2, ['#b8412f', '#b8412f'], 9.6); letters(ink, `PLOT ${plot.number}`, 0.9, 3, 0.2, ['#23262b', '#23262b'], 9); });
    });
  }
}

/** The lobes of a leaf tree's crown: the middle and the size of each, and its colour. */
export const OAK: readonly (readonly [readonly [number, number, number, number], string])[] = [[[0, 4.6, 0, 2.3], '#5d8a3c'], [[1.5, 3.9, 0.7, 1.6], '#447030'], [[-1.4, 4, 0.2, 1.7], '#4c7331'], [[0.1, 3.9, -1.5, 1.5], '#416729']];

/** One of each repeated thing, drawn once and copied. White parts take the copy's own colour. */
export const COPIES = {
  booth(): Model { const m = new Model(); for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) m.box(0.12, 2.3, 0.12, x, 0, z, '#d9dee1'); m.box(2.8, 0.85, 0.8, 0, 0, 0.9, '#efe6d0'); m.at(0, 0, 0, Math.PI / 4, () => m.round(2.25, 0, 1.2, 0, 2.3, 0, '#ffffff', 4)); m.box(3.2, 0.3, 3.2, 0, 2.1, 0, '#ffffff'); return m; },
  oak(): Model { const m = new Model(); m.round(0.45, 0.24, 3, 0, 0, 0, '#6d5442', 5); for (const [[x, y, z, r], color] of OAK) m.ball(r, x, y, z, color, { tall: 0.86, rough: 0.14 }); return m; },
  // More lobes for the same crown, lighter toward the top. Only the high settings show them.
  oakLobes(): Model { const m = new Model(); ([[-0.6, 5.5, 0.9, 1.35, '#6e9a47'], [0.9, 5.3, -0.7, 1.3, '#628f40'], [0.3, 3.5, 1.7, 1.25, '#55813a']] as const).forEach(([x, y, z, r, c]) => m.ball(r, x, y, z, c, { tall: 0.84, rough: 0.16 })); return m; },
  pine(): Model { const m = new Model(); m.round(0.3, 0.2, 1.4, 0, 0, 0, '#5a4434', 5); ['#2f5a3c', '#376843', '#42774d', '#4a8054'].forEach((c, k) => m.round(2.2 - k * 0.45, 0.1, 2.6, 0, 1.2 + k * 1.5, 0, c, 8)); return m; },
  lamp(): Model { const m = new Model(), h = STYLE.lamps.high; m.round(0.26, 0.2, 0.6, 0, 0, 0, '#23252b', 6); m.round(0.1, 0.08, h, 0, 0, 0, '#23252b', 5); m.round(0.45, 0.1, 0.35, 0, h + 0.55, 0, '#e9b84a', 6); return m; },
  lampLight(): Model { const m = new Model(); m.round(0.2, 0.32, 0.55, 0, STYLE.lamps.high, 0, '#ffe6b0', 6); return m; },
  fence(): Model { const m = new Model(), { every, high, color } = STYLE.fence; m.box(0.16, high, 0.16, -every / 2, 0, 0, color); for (const y of [0.4, high - 0.2]) m.box(every, 0.1, 0.07, 0, y, 0, color); return m; },
  rail(): Model { const m = new Model(), { every } = STYLE.fence; m.box(0.24, 1.4, 0.24, -every / 2, 0, 0, '#8a6a4a'); for (const y of [0.45, 1]) m.box(every, 0.2, 0.1, 0, y, 0, '#a5835c'); return m; },
  marker(): Model { const m = new Model(); m.round(0, 1.3, 2.1, 0, 0, 0, '#ffffff', 6); m.ball(1.35, 0, 2.5, 0, '#ffffff'); return m; },
};
