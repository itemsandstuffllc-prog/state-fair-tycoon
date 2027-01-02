import { PARADE } from '../crowd/parade.ts';
import type { Design, Member, Parade } from '../crowd/parade.ts';
import { tallOf } from '../people/library.ts';
import { cow } from './animals.ts';
import { newParts } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Model, Vec } from './model.ts';
import { flat, lean, oval, rod, slab, starRing } from './pieces.ts';
import { tractor } from './vehicles.ts';

// The floats of the parade, what its people carry, and plain figures for a page that has no realistic people. Everything is drawn round the middle of a float's
// bed, with its front toward +z, or round somebody's feet. At a fair in poor repair a float has a plain skirt, half its bulbs and fewer flowers.

const F = PARADE.float, WIDE = 3.4, LONG = 6.6, GOLD = '#f0c64a', CREAM = '#f4efe2', DARK = '#2b2d33', WOOD = '#a5835c', BULBS = ['#ffe08a', '#ff9c6b', '#8fd0ff', '#ffb3d1'];

/** The bed: a deck, a skirt in stripes with a gold edge, and bulbs along the rim. */
function bed({ solid: m, glow }: Parts, main: string, second: string, deck: string, worn: boolean): void {
  const w = WIDE / 2, l = LONG / 2, y = F.deck, out = 0.12;
  m.box(WIDE, 0.16, LONG, 0, y - 0.16, 0, main, deck);
  for (const turn of [0, 1, 2, 3]) {
    const along = turn % 2 ? LONG : WIDE, off = turn % 2 ? w : l, n = Math.round(along / 0.47);
    m.at(0, 0, 0, (turn * Math.PI) / 2, () => {
      for (let i = 0; i < n; i++) {
        const a = -along / 2 + (along * i) / n, b = a + along / n, c = !worn && i % 2 ? second : main;
        m.quad([a, 0.14, off + out], [b, 0.14, off + out], [b, y - 0.1, off], [a, y - 0.1, off], c);
        // A swag of cloth hangs from the edge over every other stripe.
        if (!worn) m.tri([a, y - 0.1, off + 0.05], [(a + b) / 2, y - 0.42, off + 0.1], [b, y - 0.1, off + 0.05], i % 2 ? main : GOLD);
        if (!worn || i % 4 === 0) glow.box(0.15, 0.15, 0.13, (a + b) / 2, y - 0.06, off + 0.09, BULBS[worn ? 0 : i % BULBS.length]!);
      }
      m.box(along + 0.16, 0.1, 0.1, 0, y - 0.08, off + 0.02, worn ? CREAM : GOLD);
    });
  }
  if (!worn) for (const x of [-w + 0.24, w - 0.24]) for (const z of [-l + 0.24, l - 0.24]) flowers(m, x, y, z, 0.27, [second, GOLD, CREAM], worn);
  for (const x of [-w + 0.35, w - 0.35]) for (const z of [-1.9, 1.7]) m.wheel(0.42, 0.26, x, 0.42, z, DARK, CREAM, 10);
  m.bar([0, 0.55, l], [0, 0.65, l + 1], 0.14, DARK);
}

/** Flowers in a heap: a green mound with heads in a few colours. */
function flowers(m: Model, x: number, y: number, z: number, size: number, colors: readonly string[], worn: boolean): void {
  m.ball(size, x, y, z, worn ? '#7a8a4a' : '#4c8a3a', { tall: 0.55 });
  const n = worn ? 3 : 7;
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = size * 0.85 * Math.sqrt((i + 0.4) / n); m.ball(size * 0.24, x + Math.sin(a) * r, y + size * (0.56 - (r / size) ** 2 * 0.34), z + Math.cos(a) * r, colors[i % colors.length]!); }
}

/** Bulbs along a line of spots. */
const bulbs = (glow: Model, spots: readonly Vec[], worn: boolean, size = 0.16): void => spots.forEach(([x, y, z], i) => { if (!worn || i % 2) glow.box(size, size, size, x, y - size / 2, z, BULBS[i % BULBS.length]!); });

/** What stands on each bed. */
const SHOWS: Record<Design, (p: Parts, worn: boolean) => void> = {
  // A giant ear of corn in its husk, between bales of hay.
  corn: ({ solid: m, glow }, worn) => {
    const y = F.deck, rows = 9, kernels = ['#f2c230', '#f7d350', '#eab22c'];
    for (let i = 0; i < rows; i++) { const at = (k: number): number => 0.95 * Math.sqrt(Math.max(0.02, 1 - (Math.max(0, k - 2) / 7.2) ** 2)); m.round(at(i), at(i + 1), 0.45, 0, y + 0.5 + i * 0.45, 0, [0, 1, 2, 3].map((k) => kernels[(k + i) % 3]!), 12); }
    for (let k = 0; k < 6; k++) m.at(0, y, 0, (k / 6) * 2 * Math.PI, () => {
      const q: [Vec, Vec, Vec, Vec] = [[-0.64, 0, 1.06], [0.64, 0, 1.06], [0.72, 1.7, 1.2], [-0.72, 1.7, 1.2]], tip: Vec = [0, k % 2 ? 3.1 : 2.6, 1.75];
      m.quad(...q, k % 2 ? '#5f9a46' : '#4f8a3c'); m.quad(q[1], q[0], q[3], q[2], '#3f7433'); m.tri(q[3], q[2], tip, '#6fae52'); m.tri(q[2], q[3], tip, '#4a8038');
    });
    for (const [x, z, turn] of [[-0.85, 1.75, 0.2], [0.85, -1.85, 0.3], [0.8, 1.7, -0.2], [-0.8, -1.8, -0.1]] as const) m.at(x, y, z, turn, () => { m.box(1, 0.5, 0.62, 0, 0, 0, '#d9b95f', '#e8cf7f'); for (const s of [-0.26, 0.26]) m.box(0.05, 0.52, 0.64, s, 0, 0, '#a5532f'); });
    bulbs(glow, Array.from({ length: 10 }, (_, k): Vec => { const a = (k / 10) * 2 * Math.PI; return [Math.sin(a) * 1.35, y + 0.14, Math.cos(a) * 1.35]; }), worn);
  },
  // A cow as tall as a stand in a small meadow, with a wreath of flowers round her neck.
  cow: ({ solid: m, glow }, worn) => {
    const y = F.deck, body = cow(), red = ['#c5372b', CREAM, GOLD];
    m.box(WIDE - 0.3, 0.1, LONG - 0.3, 0, y, 0, '#5b8c3a');
    m.at(0, y + 0.1, -0.4, 0, () => { body.points.forEach((_, i) => { if (i % 9 === 0) { const v = (k: number): Vec => body.points.slice(i + k * 3, i + k * 3 + 3) as unknown as Vec; m.tri(v(0), v(1), v(2), body.colors[i / 3]!); } }); }, 2.05);
    const neck: Vec = [0, y + 3.15, 2.05];
    for (let k = 0; k < (worn ? 7 : 12); k++) { const a = (k / (worn ? 7 : 12)) * 2 * Math.PI; m.ball(0.2, Math.sin(a) * 0.72, neck[1] + Math.cos(a) * 0.68, neck[2] - Math.cos(a) * 0.3, red[k % 3]!); }
    m.round(0.24, 0.13, 0.32, 0, y + 1.98, 2.42, GOLD, 8);
    for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) m.box(0.1, 0.62, 0.05, s * 1.5, y + 0.1, -2.4 + k * 0.36, CREAM); for (const h of [0.28, 0.52]) m.box(0.06, 0.08, 2.5, s * 1.5, y + h, -1.35, CREAM); m.round(0.2, 0.2, 0.5, s * 1.25, y + 0.1, 2.55, '#c9ced2', 8); m.round(0.2, 0.1, 0.2, s * 1.25, y + 0.6, 2.55, '#c9ced2', 8); }
    flowers(m, 0, y + 0.1, 2.9, 0.42, red, worn); flowers(m, 0, y + 0.1, -2.9, 0.42, red, worn);
    bulbs(glow, [-1, 1].flatMap((s) => Array.from({ length: 4 }, (_, k): Vec => [s * 1.5, y + 0.82, -2.4 + k * 0.72])), worn);
  },
  // A cherry pie with a lattice on top, a slice out of it and a fork beside it.
  pie: ({ solid: m, glow }, worn) => {
    const y = F.deck, r = 1.55, n = 18, crust = '#d59c4c', fill = '#a8202a';
    m.at(0, y, 0, 0, () => {
      m.round(0.5, 0.5, 0.5, 0, 0, 0, '#c9ced2', 10);
      // The pie lies tipped on a stand, so that its top is seen from the ground.
      const tip = 0.42, on = (a: number, q: number, h: number): Vec => { const x = Math.sin(a) * q, z = Math.cos(a) * q; return [x, 1.75 + h * Math.cos(tip) - z * Math.sin(tip), z * Math.cos(tip) + h * Math.sin(tip)]; }, angle = (i: number): number => ((i + 2.5) / n) * 2 * Math.PI;
      for (let i = 0; i < n - 3; i++) {
        const a = angle(i), b = angle(i + 1);
        m.quad(on(a, r * 0.78, -0.55), on(b, r * 0.78, -0.55), on(b, r, 0.1), on(a, r, 0.1), i % 2 ? '#c9ced2' : '#b3babf'); m.quad(on(a, r + 0.12, 0), on(b, r + 0.12, 0), on(b, r, 0.28), on(a, r, 0.28), i % 2 ? crust : '#c4873c');
        m.quad(on(a, r, 0.28), on(b, r, 0.28), on(b, r * 0.84, 0.16), on(a, r * 0.84, 0.16), '#e0ab5c'); m.tri(on(0, 0, 0.14), on(a, r * 0.86, 0.14), on(b, r * 0.86, 0.14), fill); m.tri(on(0, 0, -0.55), on(b, r * 0.78, -0.55), on(a, r * 0.78, -0.55), '#8f969b');
      }
      for (const a of [angle(0), angle(n - 3)]) for (const s of [0, 1]) { const q: [Vec, Vec, Vec, Vec] = [on(0, 0, -0.5), on(a, r * 0.8, -0.5), on(a, r, 0.14), on(0, 0, 0.14)]; if (s) m.quad(...q, '#c5372b'); else m.quad(q[1], q[0], q[3], q[2], '#c5372b'); }
      for (const way of [0, 1]) for (let k = -2; k <= 2; k++) { const s = k * 0.48, long = Math.sqrt((r * 0.86) ** 2 - s * s), at = (x: number, z: number): Vec => on(Math.atan2(x, z), Math.hypot(x, z), 0.2); if (way) m.bar(at(s, -long), at(s, Math.abs(s) < 0.5 ? 0 : long), 0.16, crust); else m.bar(at(-long, s), at(long, s), 0.16, crust); }
      for (let k = 0; k < 5; k++) m.ball(0.17, Math.sin(k * 1.26) * 0.42, 2.02 - Math.cos(k * 1.26) * 0.18, Math.cos(k * 1.26) * 0.42 + 0.12, '#d8323a');
    });
    // The fork stands up behind it.
    m.at(0, y, -1.95, 0, () => { m.bar([0, 0, 0], [0, 2.9, -0.1], 0.16, '#c9ced2'); m.box(0.72, 0.16, 0.12, 0, 2.85, -0.1, '#c9ced2'); for (const x of [-0.3, -0.1, 0.1, 0.3]) m.box(0.09, 0.85, 0.09, x, 3, -0.1, '#c9ced2'); });
    // It stands on a checked cloth.
    for (let i = 0; i < 7; i++) for (let k = 0; k < 9; k++) m.quad([-1.4 + i * 0.4, y + 0.02, -1.4 + k * 0.4], [-1 + i * 0.4, y + 0.02, -1.4 + k * 0.4], [-1 + i * 0.4, y + 0.02, -1.8 + k * 0.4], [-1.4 + i * 0.4, y + 0.02, -1.8 + k * 0.4], (i + k) % 2 ? CREAM : '#c5372b');
    for (const z of [-2.7, 2.4]) flowers(m, 0, y, z, 0.46, [CREAM, '#d8323a', GOLD], worn);
    bulbs(glow, Array.from({ length: 9 }, (_, k): Vec => { const a = (k / 9) * 2 * Math.PI; return [Math.sin(a) * 1.5, y + 0.14, Math.cos(a) * 1.7]; }), worn);
  },
  // A hay ride with a string band on it: bales to sit by, a barn front behind them and a lantern on each corner.
  hay: ({ solid: m, glow }, worn) => {
    const y = F.deck, red = worn ? '#8f5a44' : '#a53a2c';
    for (const [x, z, turn] of [[-1.05, 2.75, 0], [1.05, 2.75, 0], [0, 2.8, 0], [-1.3, 1, 1.57], [1.3, 1.1, 1.57], [-1.3, -0.9, 1.57], [1.3, -0.8, 1.57]] as const) m.at(x, y, z, turn, () => { m.box(1, 0.48, 0.6, 0, 0, 0, '#d9b95f', '#e8cf7f'); for (const s of [-0.26, 0.26]) m.box(0.05, 0.5, 0.62, s, 0, 0, '#8a6a4a'); });
    // The barn front is as wide as the bed, with a big door, a loft door and a roof.
    const ring = [[-1.5, 0], [1.5, 0], [1.5, 2.1], [0.95, 3], [0, 3.5], [-0.95, 3], [-1.5, 2.1]] as const;
    slab(m, ring, 0.5, [0, y, -2.5], red, red);
    for (const s of [0, Math.PI]) m.at(0, y, -2.5, s, () => { flat(m, [[-0.7, 0], [0.7, 0], [0.7, 1.5], [-0.7, 1.5]], [0, 0, 0.27], '#7d2a20'); for (const [a, b] of [[[-0.7, 0], [0.7, 1.5]], [[0.7, 0], [-0.7, 1.5]], [[-0.7, 1.5], [0.7, 1.5]], [[-0.7, 0], [-0.7, 1.5]], [[0.7, 0], [0.7, 1.5]]] as const) m.bar([a[0], a[1], 0.29], [b[0], b[1], 0.29], 0.09, CREAM); flat(m, [[-0.35, 1.95], [0.35, 1.95], [0.35, 2.6], [-0.35, 2.6]], [0, 0, 0.27], CREAM); flat(m, [[-0.27, 2], [0.27, 2], [0.27, 2.54], [-0.27, 2.54]], [0, 0, 0.28], DARK); });
    for (const [a, b] of [[ring[2], ring[3]], [ring[3], ring[4]], [ring[4], ring[5]], [ring[5], ring[6]]] as const) { const dx = b[0] - a[0], dy = b[1] - a[1]; lean(m, [Math.hypot(dx, dy) + 0.12, 0.12, 1], [(a[0] + b[0]) / 2, y + (a[1] + b[1]) / 2 + 0.04, -2.5], '#6b7075', { tip: Math.atan2(dy, dx) }); }
    for (const x of [-1.5, 1.5]) { m.box(0.12, 2.3, 0.12, x, y, 3.05, WOOD); m.bar([x, y + 2.25, 3.05], [x * 0.97, y + 2.15, -2.2], 0.05, DARK); glow.box(0.24, 0.34, 0.24, x, y + 2.3, 3.05, '#ffd489'); bulbs(glow, Array.from({ length: 7 }, (_, k): Vec => [x, y + 2.12 - Math.sin(((k + 0.5) / 7) * Math.PI) * 0.12, 2.6 - k * 0.72]), worn, 0.14); }
  },
  // The stand of a big wheel. The wheel itself turns, so it is a shape of its own.
  wheel: ({ solid: m, glow }, worn) => {
    const y = F.deck;
    for (const x of [-0.62, 0.62]) { for (const z of [-1.15, 1.15]) m.bar([x * 1.35, y, z], [x, y + WHEEL.hub, 0], 0.16, '#7b5aa0'); m.bar([x * 1.3, y + 0.5, -0.95], [x * 1.3, y + 0.5, 0.95], 0.1, CREAM); m.ball(0.2, x * 1.1, y + WHEEL.hub, 0, GOLD); }
    m.box(1.1, 1.15, 0.9, 0, y, -2.45, CREAM, '#7b5aa0'); m.round(0.95, 0.06, 0.6, 0, y + 1.15, -2.45, ['#7b5aa0', '#f2c1d3'], 8); m.ball(0.12, 0, y + 1.8, -2.45, GOLD);
    for (const s of [-1, 1]) m.box(0.05, 0.5, 0.5, s * 0.55, y + 0.5, -2.45, DARK);
    flowers(m, 0, y, 2.55, 0.5, ['#e77fa4', CREAM, '#8d6fc9'], worn);
    bulbs(glow, [-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, k): Vec => [s * 1.1, y + 0.12, -1.6 + k * 0.62])), worn);
  },
  // Flowers under a butterfly. Its wings beat, so they are a shape of their own.
  butterfly: ({ solid: m, glow }, worn) => {
    const y = F.deck, colors = ['#e77fa4', GOLD, '#8d6fc9', CREAM];
    for (const [x, z, r] of [[-0.75, 1.5, 0.62], [0.75, 1.5, 0.62], [-0.8, -1.5, 0.62], [0.8, -1.5, 0.62], [0, 2.4, 0.5], [0, -2.4, 0.5], [-1, 0, 0.5], [1, 0, 0.5]] as const) flowers(m, x, y, z, r, colors, worn);
    m.round(0.13, 0.09, 1.7, 0, y, 0, '#4c8a3a', 6);
    rod(m, [0, y + 1.75, -1.35], [0, y + 2.1, 0.9], 0.13, '#3d2f3f', { end: 0.25 }); m.ball(0.34, 0, y + 2.28, 1.2, '#3d2f3f', { fine: true });
    for (const s of [-1, 1]) { m.bar([s * 0.12, y + 2.5, 1.3], [s * 0.5, y + 3.3, 1.8], 0.05, '#3d2f3f'); glow.box(0.16, 0.16, 0.16, s * 0.5, y + 3.28, 1.8, '#ffe08a'); m.ball(0.09, s * 0.17, y + 2.36, 1.48, CREAM); }
  },
};

/** The small big wheel: how high its middle is over the deck, how far it reaches and how many cars it has. */
export const WHEEL = { hub: 2.55, reach: 2.05, cars: 8 } as const;

/** What turns on the wheel float, round its own middle, and turns about the axis that runs across the float. */
export function floatWheel(worn: boolean): Parts {
  const p = newParts(), { reach: r, cars } = WHEEL, colors = ['#c5372b', GOLD, '#2f7f86', '#e77fa4'];
  p.solid.at(0, 0, 0, Math.PI / 2, () => p.glow.at(0, 0, 0, Math.PI / 2, () => {
    for (const z of [-0.45, 0.45]) { p.solid.hoop(r, 0, 0, z, 0.11, CREAM, 20); p.solid.hoop(r * 0.5, 0, 0, z, 0.07, GOLD, 12); }
    for (let k = 0; k < cars; k++) {
      const a = (k / cars) * 2 * Math.PI, c = Math.cos(a) * r, s = Math.sin(a) * r;
      for (const z of [-0.45, 0.45]) { p.solid.bar([0, 0, z], [c, s, z], 0.07, CREAM); if (!worn || k % 2) for (const q of [0.5, 1]) p.glow.box(0.17, 0.17, 0.12, c * q, s * q - 0.08, z * 1.2, BULBS[(k + Math.round(q)) % BULBS.length]!); }
      // A car is the same from all sides, so that it looks right at every turn of the wheel.
      p.solid.ball(0.36, c, s, 0, colors[k % colors.length]!); p.solid.bar([c, s, -0.45], [c, s, 0.45], 0.06, DARK);
    }
  }));
  return p;
}

/** The wings of the butterfly, spread from its middle. Seen from both sides they have the same marks. */
export function floatWings(worn: boolean): Parts {
  const p = newParts(), m = p.solid, far = [[0.05, 0.1], [0.5, 1.5], [1.35, 2.3], [2.05, 2], [2.1, 1.05], [1.35, 0.1], [0.2, -0.1]] as const, near = [[0.05, -0.1], [1.2, -0.1], [1.8, -0.8], [1.65, -1.75], [0.95, -2], [0.3, -1.2]] as const, high = (x: number): number => x * 0.62;
  for (const s of [-1, 1]) {
    const sheet = (ring: readonly (readonly [number, number])[], lift: number, color: string): void => { const list = ring.map(([x, z]): Vec => [s * x, high(x) + lift, z]), mid: Vec = [0, 1, 2].map((k) => list.reduce((n, v) => n + v[k]!, 0) / list.length) as unknown as Vec; list.forEach((a, i) => { const b = list[(i + 1) % list.length]!, up = (a[2] - mid[2]) * (b[0] - mid[0]) - (a[0] - mid[0]) * (b[2] - mid[2]) > 0; if (up === lift > 0) m.tri(mid, a, b, color); else m.tri(mid, b, a, color); }); };
    for (const lift of [0.02, -0.02]) {
      const at = Math.sign(lift), small = (ring: readonly (readonly [number, number])[], k: number): [number, number][] => { const x = ring.reduce((n, q) => n + q[0], 0) / ring.length, z = ring.reduce((n, q) => n + q[1], 0) / ring.length; return ring.map((q) => [x + (q[0] - x) * k, z + (q[1] - z) * k]); };
      sheet(far, lift, '#3d2f3f'); sheet(small(far, 0.86), lift + at * 0.02, '#e8862e'); sheet(small(far, 0.5), lift + at * 0.04, '#f6b94a');
      sheet(near, lift, '#3d2f3f'); sheet(small(near, 0.84), lift + at * 0.02, '#d8567e'); sheet(small(near, 0.46), lift + at * 0.04, '#f2b6c8');
      for (const [x, z] of [[1.75, 1.95], [1.9, 1.35], [1.5, -1.6], [1.62, -1]] as const) sheet(oval(x, z, 0.11, 0.11, 6) as [number, number][], lift + at * 0.06, CREAM);
    }
    far.slice(1, 6).concat(near.slice(1, 5) as never).forEach(([x, z], i) => { if (!worn || i % 2) p.glow.box(0.15, 0.15, 0.15, s * x, high(x) + 0.02, z, BULBS[i % BULBS.length]!); });
  }
  return p;
}

/** A pickup truck that pulls a float, round the same spot as the tractor does: between its rear wheels. */
function truck(m: Model, glow: Model, main: string, second: string): void {
  m.box(1.75, 0.55, 3.9, 0, 0.5, 0.95, main); m.box(1.62, 0.1, 1.5, 0, 1.05, -0.2, '#3a3e45');
  for (const x of [-0.82, 0.82]) m.box(0.1, 0.32, 1.6, x, 1.05, -0.2, main);
  m.box(1.62, 0.32, 0.1, 0, 1.05, -0.95, main); m.box(1.7, 0.3, 1.1, 0, 1.05, 2.3, main);
  m.box(1.55, 0.62, 1.15, 0, 1.05, 1.15, '#31424d'); m.box(1.6, 0.14, 1.2, 0, 1.67, 1.15, second);
  for (const x of [-0.76, 0.76]) for (const z of [0.62, 1.68]) m.box(0.1, 0.66, 0.1, x, 1.05, z, main);
  m.box(1.8, 0.16, 0.14, 0, 0.5, 2.94, '#c9ced2'); m.box(1, 0.26, 0.06, 0, 0.72, 2.92, '#c9ced2');
  for (const x of [-0.68, 0.68]) glow.box(0.26, 0.2, 0.06, x, 0.82, 2.92, '#fff0c8');
  for (const x of [-0.84, 0.84]) for (const z of [0, 2.15]) m.wheel(0.42, 0.26, x, 0.42, z, DARK, second, 12);
  m.bar([0, 0.5, -0.95], [0, 0.55, -1.5], 0.12, DARK);
}

/** Draws one float with what pulls it, round the middle of its bed. */
export function drawFloat(p: Parts, design: Design, worn: boolean): void {
  const { main, second, tow } = PARADE.designs[design], pulled = LONG / 2 + 1.9;
  bed(p, main, second, design === 'butterfly' ? '#5b8c3a' : WOOD, worn);
  SHOWS[design](p, worn);
  p.solid.at(0, 0, pulled, 0, () => p.glow.at(0, 0, pulled, 0, () => {
    if (tow === 'truck') { truck(p.solid, p.glow, main, second); return; }
    // The fair's own tractor, in the colours of the float.
    const t = tractor();
    for (const [to, from] of [[p.solid, t.solid], [p.glow, t.glow]] as const) for (let i = 0; i < from.colors.length; i += 3) { const v = (k: number): Vec => from.points.slice((i + k) * 3, (i + k) * 3 + 3) as unknown as Vec, c = from.colors[i]!; to.tri(v(0), v(1), v(2), c === '#2f7f86' ? main : c === '#e0a92e' ? second : c); }
  }), 0.86);
}

const BRASS = '#e2b23c', SILVER = '#d3d8dc';

/** What each has with them, round their feet and for somebody this tall. Hands come to about half way up, and a chest to three quarters. */
const GEAR: Record<string, (m: Model, tall: number, color: string) => void> = {
  trumpet: (m, t) => { rod(m, [0.06, t * 0.84, 0.2], [0.06, t * 0.84, 0.66], 0.025, BRASS, { sides: 5 }); rod(m, [0.06, t * 0.84, 0.6], [0.06, t * 0.84, 0.82], 0.03, BRASS, { end: 0.12, cap: '#8a6a1c' }); m.box(0.07, 0.16, 0.2, 0.06, t * 0.84 - 0.1, 0.4, BRASS); },
  trombone: (m, t) => { for (const x of [0.02, 0.14]) rod(m, [x, t * 0.82, 0.1], [x, t * 0.76, 1], 0.022, BRASS, { sides: 5 }); m.bar([0.02, t * 0.76, 1], [0.14, t * 0.76, 1], 0.04, BRASS); rod(m, [0.14, t * 0.86, 0.3], [0.14, t * 0.87, 0.74], 0.03, BRASS, { end: 0.16, cap: '#8a6a1c' }); },
  clarinet: (m, t) => { rod(m, [0, t * 0.84, 0.18], [0, t * 0.56, 0.5], 0.03, '#23252a', { end: 0.055, sides: 6 }); m.bar([0, t * 0.7, 0.35], [0, t * 0.68, 0.39], 0.08, SILVER); },
  // The big bell looks forward over the head, and the coil goes round the body.
  tuba: (m, t) => { m.at(0, t * 0.66, 0.02, 0.5, () => lean(m, [0.1, 0.1, 0.1], [0.4, 0, 0], BRASS)); for (let k = 0; k < 12; k++) { const at = (i: number): Vec => { const a = (i / 12) * 2 * Math.PI; return [Math.sin(a) * 0.38, t * 0.66 + Math.sin(a) * 0.3, Math.cos(a) * 0.34]; }; m.bar(at(k), at(k + 1), 0.11, '#f4efe2'); } m.bar([0.36, t * 0.84, -0.05], [0.24, t * 1.16, -0.1], 0.12, '#f4efe2'); rod(m, [0.24, t * 1.15, -0.14], [0.2, t * 1.18, 0.34], 0.07, '#f4efe2', { end: 0.36, sides: 10, cap: BRASS }); },
  drum: (m, t) => { m.round(0.2, 0.2, 0.2, 0, t * 0.5, 0.36, '#c5372b', 10); for (const y of [0, 0.18]) m.round(0.215, 0.215, 0.035, 0, t * 0.5 + y, 0.36, y ? CREAM : SILVER, 10); for (const s of [-1, 1]) m.bar([s * 0.22, t * 0.62, 0.3], [s * 0.05, t * 0.5 + 0.24, 0.46], 0.025, WOOD); },
  bass: (m, t) => { m.wheel(0.4, 0.34, 0, t * 0.62, 0.45, '#2f66a3', CREAM, 14); for (const s of [-1, 1]) m.wheel(0.42, 0.04, s * 0.16, t * 0.62, 0.45, SILVER, CREAM, 14); },
  staff: (m, t) => { m.bar([0.34, t * 0.45, 0.25], [0.42, t * 1.2, 0.5], 0.045, SILVER); m.ball(0.1, 0.43, t * 1.24, 0.52, GOLD); },
  flag: (m, t, c) => { m.bar([0.2, t * 0.42, 0.22], [0.2, 3.5, 0.5], 0.05, SILVER); m.ball(0.07, 0.2, 3.55, 0.5, GOLD); const ring: [number, number, number][] = [[0, 2.2, 0.38], [0, 3.42, 0.49], [-0.16, 3.36, -1.15], [0.1, 2.14, -1.2]]; for (const s of [0, 1]) { const q = ring.map(([x, y, z]): Vec => [0.2 + x + (s ? 0.01 : -0.01), y, z]) as [Vec, Vec, Vec, Vec]; if (s) m.quad(...q, c); else m.quad(q[1], q[0], q[3], q[2], c); } m.at(0.19, 2.78, -0.35, 0, () => { for (const s of [1, -1]) m.at(s * 0.06, 0, 0, (s * Math.PI) / 2, () => flat(m, starRing(0.34), [0, 0, 0], CREAM)); }); },
  pennant: (m, t, c) => { m.bar([0.3, t * 0.46, 0.12], [0.36, t * 1.45, 0.2], 0.035, WOOD); for (const s of [0, 1]) { const q: [Vec, Vec, Vec] = [[0.34 + s * 0.02, t * 1.16, 0.17], [0.36 + s * 0.02, t * 1.43, 0.2], [0.36 + s * 0.02, t * 1.3, -0.75]]; if (s) m.tri(...q, c); else m.tri(q[1], q[0], q[2], c); } },
  balloons: (m, t, c) => { for (const [x, y, z, k] of [[0.3, 2.5, 0.1, 0], [0.56, 2.75, -0.15, 1], [0.1, 2.85, -0.2, 2], [0.36, 3.05, 0.05, 3]] as const) { m.bar([0.3, t * 0.5, 0.15], [x, y - 0.2, z], 0.012, '#e9e4d8'); m.ball(0.2, x, y, z, [c, CREAM, GOLD, '#e77fa4'][k]!, { tall: 1.15 }); } },
  hoop: (m, t, c) => { m.hoop(0.5, 0, t * 1.35, 0.1, 0.06, c, 14); for (const s of [-1, 1]) m.bar([s * 0.25, t * 0.8, 0.05], [s * 0.42, t * 1.2, 0.1], 0.05, CREAM); },
  // Guitars and a fiddle for the band on the hay.
  strings: (m, t) => { m.at(0, t * 0.6, 0.24, 0, () => { slab(m, oval(-0.12, 0, 0.24, 0.17, 10), 0.09, [0, 0, 0], '#b5682c', '#7a4320'); m.bar([0.08, 0.04, 0.03], [0.62, 0.22, 0.03], 0.05, '#5b3a22'); flat(m, oval(-0.1, 0, 0.06, 0.06, 8), [0, 0, 0.05], DARK); }); },
};

/** A tall hat with a plume, for the band, and a cap with a brim for those who carry flags. */
function hat(m: Model, tall: number, role: Member['role'], color: string, trim: string): void {
  const y = tall - 0.13;
  if (role === 'band' || role === 'lead') { m.round(0.125, 0.14, 0.27, 0, y, 0, color, 9); m.round(0.15, 0.15, 0.035, 0, y, 0.01, trim, 9); m.box(0.2, 0.02, 0.1, 0, y, 0.15, DARK); m.round(0.03, 0.055, role === 'lead' ? 0.38 : 0.2, 0, y + 0.26, 0.06, role === 'lead' ? CREAM : trim, 5); } else { m.round(0.14, 0.13, 0.11, 0, y + 0.02, 0, color, 9); m.box(0.2, 0.02, 0.12, 0, y + 0.03, 0.16, trim); }
}

/** How tall somebody in the parade is, in metres. */
export const tallness = ({ guest }: Pick<Member, 'guest'>): number => tallOf(guest.who) * guest.size;

const SKINS = ['#eec4a2', '#cf9468', '#9c623d', '#643a24', '#e0ac84'], PLAIN = ['#c5372b', '#2f66a3', '#3f8a55', '#f0c64a', '#8d6fc9'];

/** Somebody built in code, standing or sitting, for a page that shows no realistic people. Their looks follow their number and nothing else. */
function figure(m: Model, { number, role, color }: Member, tall: number, coat: string): void {
  const sits = role === 'drive', k = tall / 1.75, top = role === 'walk' || role === 'ride' || sits ? PLAIN[number % PLAIN.length]! : coat, legs = '#26334d', skin = SKINS[(number * 7) % SKINS.length]!, low = sits ? 0 : 0.84;
  m.at(0, 0, 0, 0, () => {
    for (const s of [-1, 1]) { if (sits) m.box(0.16, 0.16, 0.5, s * 0.1, 0, 0.2, legs); else m.bar([s * 0.1, 0, role === 'ride' ? 0 : s * 0.16], [s * 0.09, 0.86, 0], 0.16, legs); }
    m.box(0.42, 0.58, 0.24, 0, low, 0, top);
    const up = role === 'ride' && number % 2 ? 1 : -1;
    for (const s of [-1, 1]) m.bar([s * 0.25, low + 0.52, 0], s > 0 && role === 'ride' ? [s * 0.42, low + 0.52 + up * 0.42, 0.1] : [s * 0.2, low + 0.2, 0.28], 0.11, s > 0 && role === 'ride' && up > 0 ? skin : top);
    m.ball(0.135, 0, low + 0.75, 0, skin, { tall: 1.15, fine: true }); m.ball(0.14, 0, low + 0.8, -0.025, color ? '#3a2618' : '#553621', { tall: 1 });
  }, k);
}

/** Draws the banner at the head of the parade, between the two who hold it: stripes, a row of stars and a gold edge. It carries no words. */
function banner(m: Model, glow: Model, { hat: color, trim }: Parade['uniform'], worn: boolean): void {
  const w = PARADE.banner.side - 0.12;
  for (const [turn, off] of [[0, 0.03], [Math.PI, 0.03]] as const) m.at(0, 0.5, 0, turn, () => {
    flat(m, [[-w, 0], [w, 0], [w, 0.95], [-w, 0.95]], [0, 0, off], color); flat(m, [[-w, 0], [w, 0], [w, 0.13], [-w, 0.13]], [0, 0, off + 0.01], trim); flat(m, [[-w, 0.82], [w, 0.82], [w, 0.95], [-w, 0.95]], [0, 0, off + 0.01], trim);
    for (let k = -2; k <= 2; k++) if (!worn || k) m.at(k * 0.62, 0.47, off + 0.015, 0, () => flat(m, starRing(k ? 0.19 : 0.28), [0, 0, 0], k % 2 ? trim : CREAM));
  });
  for (const x of [-w, w]) m.box(0.06, 1.25, 0.06, x, 0.4, 0, WOOD);
  for (let k = 0; k < (worn ? 4 : 8); k++) glow.box(0.1, 0.1, 0.08, -w + ((k + 0.5) * 2 * w) / (worn ? 4 : 8), 1.46, 0, BULBS[k % BULBS.length]!);
}

/** Draws all of a parade but its people, its head at 0 and the rest behind it. With `bodies` its people are drawn too, built in code. */
export function drawParade(p: Parts, { floats, members, uniform }: Parade, worn: boolean, bodies: boolean): void {
  const on = (x: number, y: number, z: number, turn: number, draw: () => void): void => p.solid.at(x, y, z, turn, () => p.glow.at(x, y, z, turn, draw));
  for (const { design, back } of floats) on(0, 0, -back, 0, () => drawFloat(p, design, worn));
  const first = members.find((q) => q.role === 'banner');
  if (first) on(0, 0, 0.1 - first.back, 0, () => banner(p.solid, p.glow, uniform, worn));
  for (const q of members) on(q.side, q.high, -q.back, q.turn, () => {
    const tall = tallness(q);
    if (bodies) figure(p.solid, q, tall, uniform.hat);
    if (q.role === 'band' || q.role === 'lead' || q.role === 'flag' || q.role === 'banner') hat(p.solid, tall, q.role, uniform.hat, uniform.trim);
    GEAR[q.thing]?.(p.solid, tall, q.color);
  });
}
