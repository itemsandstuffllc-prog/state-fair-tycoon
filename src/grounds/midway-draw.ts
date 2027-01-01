import { TICKETS } from '../labels.ts';
import type { Parts } from './buildings.ts';
import { FURNISH } from './furnish.ts';
import { mixColors } from './ground.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import { MIDWAY } from './midway.ts';
import type { Rail } from './midway.ts';
import type { Model, Vec } from './model.ts';
import { STRIPES } from './rides.ts';
import { random } from './shapes.ts';
import { signFace } from './signs.ts';

// How the low fences round the rides and the ticket booths look. Where they stand is worked out in midway.ts.

const C = MIDWAY.colors, F = MIDWAY.fence, W = MIDWAY.worn;
/** A colour as it is at this fair. */
const toned = (worn: boolean) => (c: string): string => (worn ? mixColors(c, FURNISH.colors.faded, W.fade) : c);

/** Draws the fences: posts with two rails, the upper one in the colour of the ride, and a taller pair of posts at each opening. At a worn fair the posts lean and some of the lower rails hang by one end. */
export function drawRails(m: Model, rails: readonly Rail[], worn: boolean): void {
  const tone = toned(worn), next = random(MIDWAY.seed + 1);
  for (const { ride, panels, entry, exit, out, ring } of rails) {
    const own = tone(STRIPES[ride % STRIPES.length]![0]), rail = tone(C.rail), post = tone(C.post), gates = new Set([...entry, ...exit]);
    // Two panels that share a post lean with it. Those at an opening stand.
    const tops = new Map<string, Vec>(), top = (p: Point): Vec => { const key = `${p[0].toFixed(2)},${p[1].toFixed(2)}`, by = worn && ![...gates].some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < 0.01) ? W.lean : 0, known = tops.get(key) ?? [p[0] + (next() - 0.5) * 2 * by, F.high, p[1] + (next() - 0.5) * 2 * by]; tops.set(key, known); return known; };
    for (const [a, b] of panels) {
      const u = top(a), v = top(b), low = worn && next() * W.slack < 1 ? 0.08 : 0.5;
      m.bar([a[0], 0, a[1]], u, F.post, post);
      m.bar(u, v, F.rail, own);
      m.bar([a[0], F.high * 0.5, a[1]], [b[0], F.high * low, b[1]], F.rail * 0.7, rail);
    }
    for (const [gate, color] of [[entry, C.in], [exit, C.out]] as const) for (const [x, z] of gate) { m.box(F.post * 2, F.gate, F.post * 2, x, 0, z, tone(color)); m.box(F.post * 2.8, F.post, F.post * 2.8, x, F.gate, z, rail); }
    if (ring) continue;
    // A building gets a dark way out in its wall behind the opening.
    const { wide, high, off } = MIDWAY.funhouse.exit;
    m.at((exit[0][0] + exit[1][0]) / 2, 0, (exit[0][1] + exit[1][1]) / 2, out.turn + Math.PI, () => m.quad([-wide / 2, 0, -off], [wide / 2, 0, -off], [wide / 2, high, -off], [-wide / 2, high, -off], C.dark));
  }
}

/** Draws the ticket booths: a small open box with a counter and a word on each of its four sides, and a roof. At a worn fair the paint is faded and some of the bulbs are out. */
export function drawTicketBooths(p: Parts, booths: readonly Copy[], worn: boolean): void {
  const tone = toned(worn), next = random(MIDWAY.seed + 2), m = p.solid, body = tone(C.body), yellow = tone(C.sign), pale = tone(C.pale);
  for (const { x, z, turn } of booths) for (const q of [p.solid, p.glow, p.signs]) q.at(x, 0, z, turn, () => {
    if (q === p.solid) { m.box(1.3, 0.75, 1.3, 0, 0, 0, C.dark); m.box(2.24, 0.12, 2.24, 0, 3.47, 0, pale); m.box(2.1, 0.86, 2.1, 0, 3.59, 0, yellow); m.at(0, 4.45, 0, Math.PI / 4, () => m.round(1.63, 0, 0.55, 0, 0, 0, body, 4)); m.box(0.2, 0.24, 0.2, 0, 4.92, 0, yellow); }
    // The lamp under the roof, seen over the counter.
    if (q === p.glow) q.box(1.2, 0.3, 1.2, 0, 2.9, 0, C.bulb);
    for (let side = 0; side < 4; side++) q.at(0, 0, 0, side * (Math.PI / 2), () => {
      if (q === p.signs) { signFace(p, TICKETS, { wide: 1.95, high: 0.74, y: 3.65, z: 1.06, ink: yellow, ground: tone(C.ground), edge: yellow, lines: 1 }); return; }
      if (q === p.glow) { for (const u of [-0.95, 0.95]) for (const y of [3.58, 4.34]) if (!worn || next() > FURNISH.strings.dead.worn) q.box(0.15, 0.15, 0.15, u, y, 1.1, C.bulb); return; }
      m.box(1.6, 1.15, 0.1, 0, 0, 0.75, body); m.box(1.72, 0.1, 0.34, 0, 1.15, 0.84, yellow); m.box(0.16, 3.47, 0.16, 0.76, 0, 0.76, body); m.box(1.6, 0.55, 0.1, 0, 2.92, 0.75, body);
    });
  }, MIDWAY.booths.size);
}
