import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Vec } from './model.ts';
import { bothSides } from './signs.ts';
import { STYLE } from './style.ts';

/** How big a restroom building is, in metres: along its front, front to back, and to its eaves. */
export interface RestroomSize { wide: number; deep: number; high: number }

/**
 * Draws a restroom building round its own middle, with its two doorways toward +z. It has block walls on a brick base, a green gable
 * roof with vents, and a screen wall in front of each doorway. The words are for the two door signs. They never depend on who comes.
 */
export function drawRestroom(p: Parts, { wide, deep, high }: RestroomSize, words: readonly string[]): void {
  const { brick, block, line, roof, seam, trim, frame, dark, sign, ink, vent, base, rise, over, door, screen } = STYLE.restroom, w = wide / 2, d = deep / 2, e = high, top = high + rise * deep, ew = w + over, ed = d + over, low = high - (over * rise * deep) / d;
  p.solid.box(wide + 1.4, 0.08, deep + 4, 0, 0, 0.9, '#b7ad99');
  p.solid.box(wide, base, deep, 0, 0, 0, brick);
  p.solid.box(wide - 0.08, high - base, deep - 0.08, 0, base, 0, block);
  // Courses of block, on all four sides.
  for (let y = base + 0.45; y < high - 0.1; y += 0.45) p.solid.box(wide - 0.05, 0.04, deep - 0.05, 0, y, 0, line);
  // Gable ends, then the two slopes with their seams.
  for (const s of [-1, 1]) { const a: Vec = [s * w, e, d], b: Vec = [s * w, e, -d], c: Vec = [s * w, top, 0]; if (s > 0) p.solid.tri(a, b, c, block); else p.solid.tri(b, a, c, block); }
  for (const s of [-1, 1]) {
    const a: Vec = [-s * ew, low, s * ed], b: Vec = [s * ew, low, s * ed], c: Vec = [s * ew, top, 0], f: Vec = [-s * ew, top, 0];
    p.solid.quad(a, b, c, f, roof);
    p.solid.quad(b, a, f, c, trim);
    p.solid.quad([a[0], low - 0.2, a[2]], [b[0], low - 0.2, b[2]], b, a, trim);
    for (let x = -ew + 0.7; x < ew; x += 0.9) p.solid.bar([x, low + 0.03, s * ed], [x, top + 0.03, 0], 0.07, seam);
    for (const x of [-ew, ew]) p.solid.bar([x, low - 0.08, s * ed], [x, top - 0.08, 0], 0.2, trim);
  }
  p.solid.bar([-ew, top + 0.05, 0], [ew, top + 0.05, 0], 0.22, seam);
  for (const k of [-0.3, 0, 0.3]) { const y = top - (deep * 0.17 * (top - low)) / ed; p.solid.round(0.2, 0.2, 0.45, wide * k, y - 0.1, -deep * 0.17, vent, 8); p.solid.round(0.36, 0.12, 0.2, wide * k, y + 0.35, -deep * 0.17, vent, 8); }
  // High windows round the sides that have no door.
  const glass = (across: number, n: number): void => { for (let i = 0; i < n; i++) { const x = (across * (i + 0.5)) / n - across / 2; p.glass.box(0.9, 0.4, 0.06, x, high - 0.75, 0, '#ffe0a6'); } };
  place(p, 0, 0, -d - 0.01, Math.PI, () => glass(wide * 0.9, Math.round(wide / 2)));
  for (const s of [-1, 1]) place(p, s * (w + 0.01), 0, 0, (s * Math.PI) / 2, () => glass(deep * 0.8, Math.max(2, Math.round(deep / 2.4))));
  // Two doorways, alike but for their words.
  [-1, 1].forEach((s, i) => {
    const x = s * wide * 0.25, open = 1.3;
    p.solid.box(open + 0.4, door + 0.15, 0.1, x, 0, d, frame);
    p.solid.box(open, door, 0.14, x, 0, d + 0.01, dark);
    p.glow.box(open * 0.8, 0.1, 0.16, x, door - 0.14, d + 0.03, '#ffe6b0');
    const front = d + screen.out, sw = Math.min(screen.wide, wide * 0.36);
    p.solid.box(sw, 0.62, 0.24, x, 0, front, brick);
    p.solid.box(sw - 0.04, screen.high - 0.62, 0.2, x, 0.62, front, block);
    p.solid.box(sw + 0.1, 0.1, 0.32, x, screen.high, front, trim);
    // The sign stands on the edge of the roof, where it reads from above.
    const long = Math.min(wide * 0.42, 3.3), tall = 0.85, y = low + 0.05, z = ed + 0.12;
    p.solid.box(long, tall, 0.1, x, y, z - 0.06, sign);
    bothSides(p, words[i] ?? '', { wide: long, high: tall, x, y, z: z - 0.06, off: 0.07, ink, ground: sign, edge: ink, lines: 2 });
  });
}
