import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { lamps } from './canvas.ts';
import data from './games.json';
import type { Point } from './map.ts';
import { slab } from './pieces.ts';
import { bothSides } from './signs.ts';
import { mixColors } from './ground.ts';
import { ROW } from './stalls.ts';

// What lets a game stall be found from every side, like a food stand: its name over both ends of its roof too, bulbs along its edges, and a large prize on a bare roof.
// The balloon game and the star toss have a ring of boards round their peak, so they need none of it.

/** One design's roof in the stall's own metres: half its length, its height, its back and front edges, the board's colours, and where a large prize sits, which one it is and its size. */
interface Roof { half: number; high: number; back: number; front: number; ink: string; ground: string; edge: string; row?: boolean; prize?: [number, number, number, number, number] }

const { roofs, board: B } = data.fronts as unknown as { roofs: Record<string, Roof>; board: { high: number; peak: number; share: number; lift: number; deep: number; every: number; size: number; in: number } };
const { bulb, metal, prizes } = { ...ROW.row, prizes: ROW.prizes };

/** A large round soft bear of our own that sits and looks along +z, its seat on a height. It is the size of a prize times so much. */
function bear(p: Parts, x: number, y: number, z: number, color: string, s: number): void {
  const m = p.solid, pale = mixColors(color, '#fff8ea', 0.6), ball = (r: number, u: number, v: number, w: number, c: string, fine = false): void => m.ball(r * s, x + u * s, y + v * s, z + w * s, c, { fine });
  ball(0.19, 0, 0.17, 0, color, true); ball(0.12, 0, 0.16, 0.1, pale); ball(0.15, 0, 0.42, 0.02, color, true); ball(0.065, 0, 0.385, 0.14, pale); ball(0.022, 0, 0.41, 0.2, '#2a2326');
  for (const e of [-1, 1]) { ball(0.06, e * 0.12, 0.54, 0, color); ball(0.07, e * 0.18, 0.24, 0.08, color); ball(0.085, e * 0.12, 0.07, 0.19, color); ball(0.05, e * 0.12, 0.08, 0.255, pale); ball(0.02, e * 0.055, 0.46, 0.145, '#2a2326'); }
}

/** Puts the boards, the bulbs and the prize on a stall. The colours are those of its operator, or else the ones of the design. */
export function drawStallFront(p: Parts, kind: string, words: string, look?: { second: string; third: string; pale: string }): void {
  const r = roofs[kind];
  if (!r) return;
  const { half, high, back, front } = r, deep = front - back, wide = deep * B.share, mid = (front + back) / 2, ground = look?.third ?? r.ground, edge = look?.second ?? r.edge, ink = look?.pale ?? r.ink, y = high + B.lift, ring: Point[] = [[-wide / 2, 0], [wide / 2, 0], [wide / 2, B.high], [wide * 0.28, B.high + B.peak * 0.4], [0, B.high + B.peak], [-wide * 0.28, B.high + B.peak * 0.4], [-wide / 2, B.high]], row = (a: [number, number, number], b: [number, number, number]): void => lamps(p, a, b, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / B.every), 0, bulb, metal, B.size);
  for (const s of [-1, 1]) place(p, s * (half - B.in), 0, mid, (s * Math.PI) / 2, () => {
    slab(p.solid, ring.map(([a, b]): Point => [a * 1.05, b + 0.04 - (b === 0 ? 0.1 : 0)]), B.deep, [0, y, 0], edge);
    for (const u of [-0.34, 0.34]) p.solid.box(0.08, B.lift + 0.1, 0.08, u * wide, high - 0.05, 0, metal);
    bothSides(p, words, { wide: wide * 0.98, high: B.high * 0.96, y: y + 0.02, z: 0, off: B.deep / 2 + 0.015, ink, ground, edge: ink, lines: 2 });
    row([-wide / 2, high + 0.08, B.deep / 2 + 0.16], [wide / 2, high + 0.08, B.deep / 2 + 0.16]);
  });
  row([-half, high + 0.08, back - 0.04], [half, high + 0.08, back - 0.04]);
  if (r.row) row([-half, high + 0.02, front + 0.1], [half, high + 0.02, front + 0.1]);
  if (r.prize) { const [x, v, z, k, size] = r.prize; bear(p, x, v, z, prizes[k]!, size); }
}
