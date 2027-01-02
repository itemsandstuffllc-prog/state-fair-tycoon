import { TICKETS, WAY_OUT } from '../labels.ts';
import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { FURNISH } from './furnish.ts';
import { mixColors } from './ground.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import { MIDWAY } from './midway.ts';
import type { Rail } from './midway.ts';
import type { Model, Vec } from './model.ts';
import { flat, lean, oval } from './pieces.ts';
import { LOOKS, emblem, lampAt, pennant } from './ride-parts.ts';
import { STRIPES } from './rides.ts';
import type { Look } from './rides.ts';
import { random, turnTo } from './shapes.ts';
import { bothSides, signFace } from './signs.ts';

// How the low fences round the rides and the ticket booths look. Where they stand is worked out in midway.ts.

const C = MIDWAY.colors, F = MIDWAY.fence, W = MIDWAY.worn;
/** A colour as it is at this fair. */
const toned = (worn: boolean) => (c: string): string => (worn ? mixColors(c, FURNISH.colors.faded, W.fade) : c);

/** Draws the fences: posts with two rails, the upper one in the colour of the ride, and a taller pair of posts at each opening. At a worn fair the posts lean and some of the lower rails hang by one end. */
export function drawRails(m: Model, rails: readonly Rail[], worn: boolean, looks: readonly Look[] = []): void {
  const tone = toned(worn), next = random(MIDWAY.seed + 1);
  for (const { ride, panels, entry, exit, out, ring } of rails) {
    const own = tone(looks[ride]?.main ?? STRIPES[ride % STRIPES.length]![0]), rail = tone(C.rail), post = tone(C.post), gates = new Set([...entry, ...exit]);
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

/** Draws what stands at the openings of the fences: an arch with the ride's name over the way in, a small board over the way out, and the hut of whoever runs the ride, which stands inside the fence on the side where no rider walks. All that hangs over a way is well above everybody's head. The words come with the plain form only. */
export function drawEntrances(p: Parts, rails: readonly Rail[], looks: readonly Look[], worn: boolean, fine: boolean): void {
  const tone = toned(worn), E = LOOKS.entrance, m = p.solid, K = LOOKS.colors;
  for (const { ride, entry, exit, out, ring, panels } of rails) {
    const look = looks[ride]!, [main, second, accent] = [look.main, look.second, look.accent].map(tone) as [string, string, string], next = random(ride * 31 + 3), badge = LOOKS.emblems[ride % LOOKS.emblems.length]!, lamp = (at: Vec): void => lampAt({ p, worn, next }, at, 0.12);
    const gate = ([a, b]: Rail['entry'], turn: number, draw: (half: number) => void): void => place(p, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, turn, () => draw(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2));
    // A round fence looks out from its middle, a straight one the way its riders leave.
    const wayOf = ([a, b]: Rail['entry']): number => (ring ? turnTo([(a[0] + b[0]) / 2 - ring.at[0], (a[1] + b[1]) / 2 - ring.at[1]]) : out.turn + Math.PI);
    // A building has its name on its front.
    if (ring) gate(entry, wayOf(entry), (half) => {
      const { wide, high } = E.sign, y = E.high, top = y + high;
      for (const s of [-1, 1]) { m.box(E.post, top + 0.1, E.post, s * half, 0, 0, tone(K.steel)); m.box(E.post * 1.9, 0.5, E.post * 1.9, s * half, 0, 0, main); if (fine) { for (let k = 0; k < 5; k++) m.box(E.post + 0.03, 0.22, E.post + 0.03, s * half, 0.66 + k * 0.44, 0, k % 2 ? second : main); m.ball(0.2, s * half, top + 0.26, 0, accent); m.bar([s * half, y - 0.5, 0], [s * (half - 0.5), y, 0], 0.09, tone(K.steel)); } }
      // Short rails that lead the line in. shortcut: no longer than this, as people join a short line from its side; longer ones need the crowd to come round their end.
      for (const s of [-1, 1]) { const x = s * half; m.box(0.12, 1.15, 0.12, x, 0, E.lead, tone(K.steel)); if (fine) m.ball(0.1, x, 1.2, E.lead, accent); for (const v of [1.05, 0.55]) m.bar([x, v, 0], [x, v, E.lead], v > 1 ? 0.09 : 0.06, v > 1 ? main : second); }
      m.box(wide, high, 0.2, 0, y, 0, accent);
      if (!fine) bothSides(p, look.name, { wide: wide - 0.2, high: high - 0.2, y: y + 0.1, z: 0, off: 0.12, ink: tone(K.cream), ground: main, edge: accent, lines: 2 });
      else for (const t of [0, Math.PI]) place(p, 0, 0, 0, t, () => {
        // A curved crown with a painted sign in it, and lamps along its edge.
        const arc = oval(0, 0, wide * 0.42, 0.85, 20).filter(([, v]) => v > -0.01); flat(m, arc, [0, top, 0.03], second); flat(m, arc.map(([u, v]): Point => [u * 0.86, v * 0.82]), [0, top, 0.05], main); emblem(m, badge, [0, top + 0.36, 0.07], 0.32, accent, main);
        arc.forEach(([u, v]) => lamp([u, top + v, 0.1])); for (let k = 0; k < 8; k++) lamp([-wide / 2 + (wide * (k + 0.5)) / 8, y - 0.03, 0.12]);
      });
      if (fine) for (const s of [-1, 1]) { m.bar([s * (wide / 2 - 0.06), top, 0], [s * (wide / 2 - 0.06), top + 1, 0], 0.05, tone(K.steel)); pennant(m, [s * (wide / 2 - 0.06), top + 1, 0], 0.7, 0.4, s > 0 ? main : second); }
    });
    gate(exit, wayOf(exit), (half) => {
      const { high, wide, sign } = E.exit;
      for (const s of [-1, 1]) m.box(E.post * 0.7, high + sign, E.post * 0.7, s * half, 0, 0, tone(C.out)); m.box(wide, sign, 0.14, 0, high, 0, tone(K.cream));
      if (!fine) bothSides(p, WAY_OUT, { wide: wide - 0.1, high: sign - 0.08, y: high + 0.04, z: 0, off: 0.09, ink: tone(C.out), ground: tone(K.cream), lines: 1 });
    });
    if (!ring) continue;
    const a = ring.from - Math.sign(ring.to) * (E.hut.along / ring.r), d = ring.r - E.hut.in, w = E.hut.wide, h = E.hut.high;
    if (panels.length) m.at(ring.at[0] + Math.sin(a) * d, 0, ring.at[1] + Math.cos(a) * d, a, () => {
      m.box(w, 1.05, w, 0, 0, 0, main, tone(K.dark)); m.at(0, h + 0.15, 0, Math.PI / 4, () => m.round(w * 0.92, 0, 0.62, 0, 0, 0, [second, main], 4)); for (const s of [-1, 1]) for (const q of [-1, 1]) m.box(0.1, h - 1, 0.1, s * (w / 2 - 0.05), 1, q * (w / 2 - 0.05), tone(K.steel)); m.box(w + 0.14, 0.16, w + 0.14, 0, h, 0, accent);
      if (!fine) return;
      p.glass.at(ring.at[0] + Math.sin(a) * d, 0, ring.at[1] + Math.cos(a) * d, a, () => { for (const q of [-1, 1]) p.glass.at(0, 0, 0, (q * Math.PI) / 2, () => p.glass.quad([-w / 2 + 0.1, 1.08, w / 2 - 0.04], [w / 2 - 0.1, 1.08, w / 2 - 0.04], [w / 2 - 0.1, h, w / 2 - 0.04], [-w / 2 + 0.1, h, w / 2 - 0.04], '#ffd48a')); });
      // The desk with its levers looks at the ride.
      lean(m, [w - 0.16, 0.06, 0.42], [0, 1.12, -w / 2 + 0.12], tone(K.steel), { back: -0.35 }); for (const [u, c] of [[-0.28, '#3f8a55'], [0, '#e0a92e'], [0.28, '#c8402f']] as const) m.ball(0.06, u, 1.22, -w / 2 + 0.1, c);
      for (let q = 0; q < 4; q++) m.at(0, 0, 0, (q * Math.PI) / 2, () => { flat(m, [[-w / 2 + 0.1, 0.12], [w / 2 - 0.1, 0.12], [w / 2 - 0.1, 0.92], [-w / 2 + 0.1, 0.92]], [0, 0, w / 2 + 0.01], second); emblem(m, badge, [0, 0.52, w / 2 + 0.025], 0.28, main, accent); });
      m.ball(0.12, 0, h + 0.84, 0, accent);
    });
  }
}

/** Draws the ticket booths: a small open box with a counter and a word on each of its four sides, and a roof. At a worn fair the paint is faded and some of the bulbs are out. */
export function drawTicketBooths(p: Parts, booths: readonly Copy[], worn: boolean): void {
  const tone = toned(worn), next = random(MIDWAY.seed + 2), m = p.solid, body = tone(C.body), yellow = tone(C.sign), pale = tone(C.pale);
  for (const { x, z, turn } of booths) for (const q of [p.solid, p.glow, p.signs]) q.at(x, 0, z, turn, () => {
    if (q === p.solid) { m.box(1.3, 0.75, 1.3, 0, 0, 0, C.dark); m.box(2.24, 0.12, 2.24, 0, 3.47, 0, pale); m.box(2.1, 0.86, 2.1, 0, 3.59, 0, yellow); m.at(0, 4.45, 0, Math.PI / 4, () => m.round(1.63, 0, 0.55, 0, 0, 0, body, 4)); m.box(0.2, 0.24, 0.2, 0, 4.92, 0, yellow); }
    // The lit inside, seen over the counter.
    if (q === p.glow) q.box(1.15, 1.55, 1.15, 0, 1.37, 0, C.bulb);
    for (let side = 0; side < 4; side++) q.at(0, 0, 0, side * (Math.PI / 2), () => {
      if (q === p.signs) { signFace(p, TICKETS, { wide: 1.95, high: 0.74, y: 3.65, z: 1.06, ink: yellow, ground: tone(C.ground), edge: yellow, lines: 1 }); return; }
      if (q === p.glow) { for (const u of [-0.95, 0.95]) for (const y of [3.58, 4.34]) if (!worn || next() > FURNISH.strings.dead.worn) q.box(0.15, 0.15, 0.15, u, y, 1.1, C.bulb); return; }
      m.box(1.6, 1.15, 0.1, 0, 0, 0.75, body); m.box(1.72, 0.1, 0.34, 0, 1.15, 0.84, yellow); m.box(0.16, 3.47, 0.16, 0.76, 0, 0.76, body); m.box(1.6, 0.55, 0.1, 0, 2.92, 0.75, body);
    });
  }, MIDWAY.booths.size);
}
