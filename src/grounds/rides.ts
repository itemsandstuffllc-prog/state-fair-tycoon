import { newParts, place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { GroundsMap, Point } from './map.ts';
import type { Ride } from './layout.ts';
import { inkOn } from './market-names.ts';
import type { Model, Vec } from './model.ts';
import { flat, lean, oval, rod, starRing } from './pieces.ts';
import { LOOKS, bigTop, boards, chair, deck, emblem, horse, lampAt, loft, mended, pennant, round, scallops, spot, truss, tube, turned } from './ride-parts.ts';
import type { Brush, RideLook } from './ride-parts.ts';
import { random } from './shapes.ts';
import { bothSides, signFace, signQuad } from './signs.ts';
import { STYLE } from './style.ts';

/** Two colours that take turns on a game tent. */
export const STRIPES = [['#c8402f', '#f6efdd'], ['#2f7f86', '#f6efdd'], ['#e0a92e', '#c8402f'], ['#3a72a8', '#f4d35e'], ['#7b5aa0', '#f2c1d3']] as const;

/** In a moving part these two words stand for the copy's own colours, so that one shape serves every ride of its kind. With a grey behind it, such as main#b0b0b0, it is a darker shade of the same. */
export const MAIN = 'main', SECOND = 'second';

/** The radius of the carousel by the food street. The one on the midway is 8. */
export const LANDMARK_CAROUSEL = 9;

const C = LOOKS.colors, TURN = 2 * Math.PI, DEEP = '#b4b4b4';

/** A game tent: a counter all the way round, four posts and a striped top. */
export function gameTent(m: Model, x: number, [main, second]: readonly [string, string], post = '#f4efe2'): void {
  m.box(5.4, 1.2, 5.4, x, 0, 0, main);
  for (const a of [-2.5, 2.5]) for (const b of [-2.5, 2.5]) m.box(0.18, 3, 0.18, x + a, 0, b, post);
  m.at(x, 0, 0, Math.PI / 4, () => m.round(4.2, 0, 2.6, 0, 3, 0, [main, second], 8));
}

/** The name of a game tent and how it is shown, by its number: printed on four of the slopes of its roof, on a board along each side, both or, for a few, not at all. The words, which are signs, come from nameTent, and what only shows close up from dressTent. */
export function tentLook(i: number, worn = false): { name: string; print: boolean; board: boolean } { const next = random(i * 41 + 7), { print, board, worn: kept } = LOOKS.tents; next(); const some = !worn || next() < kept; return { name: LOOKS.games[(i * 5) % LOOKS.games.length]!, print: next() < print && some, board: next() < board && some }; }

/** The words on a game tent, round its own middle. The boards hang from the corners of its roof, over everybody's head. */
export function nameTent(p: Parts, i: number, [main, second]: readonly [string, string], worn = false): void {
  const { name, print, board } = tentLook(i, worn), apothem = 4.2 * Math.cos(Math.PI / 8), slope = Math.hypot(apothem, 2.6);
  for (let k = 0; k < 4; k++) {
    // The pale slopes take the name in the paint of the others. The roof has eight, and every other one is pale.
    if (print) place(p, 0, 0, 0, ((k * 2 + 1) * Math.PI) / 4 + Math.PI / 4 + Math.PI / 8, () => { const at = (u: number, up: number): Vec => [u, 3 + 2.6 * up + 0.03, apothem * (1 - up) + 0.03], w = 0.98, low = 0.05, high = 0.4; signQuad(p.signs, at(-w, low), at(w, low), at(w, high), at(-w, high), { text: name, ink: inkOn(second) === '#fdf6e3' ? '#fdf6e3' : main, ground: null, aspect: (2 * w) / ((high - low) * slope), lines: 2 }); });
    if (board) place(p, 0, 0, 0, (k * Math.PI) / 2, () => { p.solid.box(3.6, 0.84, 0.1, 0, 2.5, 4.2, second); signFace(p, name, { wide: 3.4, high: 0.7, y: 2.57, z: 4.26, ink: inkOn(main), ground: main, edge: second, lines: 1 }); });
  }
}

/** What only shows close up on a game tent: ribs and a cap on its roof, a scalloped edge, painted panels round its counter, prizes that hang in its openings, and a flag. */
export function dressTent(b: Pick<Brush, 'p' | 'worn' | 'next'>, [main, second]: readonly [string, string], post = '#f4efe2'): void {
  const m = b.p.solid;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TURN + Math.PI / 4; m.bar(spot(a, 4.22, 3.02), spot(a, 0.5, 5.33), 0.08, post); }
  scallops(m, 4.2, 3.04, 0.42, 40, [second, main]); turned(m, [[0.75, 0], [0.55, 0.5], [0, 0.95]], [second, main], 8, [0, 5.16, 0]); m.ball(0.15, 0, 6.12, 0, LOOKS.colors.gold);
  for (let q = 0; q < 4; q++) m.at(0, 0, 0, (q * Math.PI) / 2, () => {
    for (let k = 0; k < 5; k++) { const x = -2.1 + k * 1.05; flat(m, [[x - 0.46, 0.14], [x + 0.46, 0.14], [x + 0.46, 1.06], [x - 0.46, 1.06]], [0, 0, 2.71], mended(b, k % 2 ? main : second)); emblem(m, k % 2 ? 'star' : 'diamond', [x, 0.6, 2.725], 0.3, k % 2 ? second : main, k % 2 ? main : second); }
    m.box(5.6, 0.1, 0.34, 0, 1.18, 2.62, post);
    for (let k = 0; k < (b.worn ? 2 : 5); k++) { const x = -1.8 + k * 0.9, c = LOOKS.saddles[(k + q) % 4]!; m.ball(0.24, x, 1.98, 2.3, c); m.ball(0.17, x, 2.3, 2.34, c); m.box(0.4, 0.1, 0.06, x, 2.4, 2.32, c); }
  });
}

/** The funhouse: how wide it is, where its walls stand in front and behind, how high they and the ridge of its roof are, and how far the roof reaches over them, in metres. */
export const FUNHOUSE = { wide: 14, front: 2, back: -4, wall: 6, ridge: 8.6, over: 0.5 } as const;

/** How high the middle of an upright ride is. It turns round this. */
export const HUB = { wheel: 18, loop: 10.4 } as const;

/** How far the big wheel's cabins are from its middle, and how many there are. */
export const CABINS = { reach: 15, count: 14 } as const;

/** What one ride looks like: its paints and name, the form it has where a kind has more than one, and its place among those of its kind. */
export interface Look extends RideLook { form: string; nth: number }

/** The looks of all the rides. Rides of one form get paints and names of their own, and so do any two that stand near each other. A row of game tents has none. */
export function looksOf(rides: readonly Ride[], worn = false): Look[] {
  const looks: Look[] = [], themes: number[] = [], forms = LOOKS.forms as Record<string, string[]>, names = LOOKS.names as Record<string, { today: string[]; rundown: string[] }>, seen = new Map<string, number>(), count = (k: string): number => { const n = seen.get(k) ?? 0; seen.set(k, n + 1); return n; };
  rides.forEach((ride, i) => {
    const of = count(ride.kind), list = forms[ride.kind], form = list ? list[of % list.length]! : ride.kind, nth = list ? count(`form ${form}`) : of, called = names[form]?.[worn ? 'rundown' : 'today'] ?? [''];
    const clash = LOOKS.themes.map((_, t) => looks.reduce((sum, l, j) => { const far = Math.hypot(rides[j]!.at[0] - ride.at[0], rides[j]!.at[1] - ride.at[1]); return themes[j] !== t || l.name === '' ? sum : sum + 0.4 + (l.form === form ? 2 : 0) + Math.max(0, 3 - (3 * far) / LOOKS.apart); }, 0)), t = form === 'tents' ? i % LOOKS.themes.length : clash.indexOf(Math.min(...clash)), [main, second, accent] = LOOKS.themes[t] as [string, string, string];
    themes.push(t); looks.push({ main, second, accent, name: called[nth % called.length]!, form, nth });
  });
  return looks;
}

type Draw = (b: Brush, still: { nth: number; turn: number }) => void;

/** A deck with corners on a painted skirt, with steps up to it in front and behind. */
function stage(b: Brush, wide: number, deep: number, high: number): void {
  const m = b.p.solid, { fine, main, second, accent } = b;
  m.box(wide, high, deep, 0, 0, 0, main, C.deck);
  for (const s of [-1, 1]) { m.box(5, high * 0.5, 0.7, 0, 0, s * (deep / 2 + 0.35), C.iron, C.deckLight); }
  if (!fine) return;
  const n = Math.round(wide), sides = [[0, deep / 2, 0, wide], [0, -deep / 2, Math.PI, wide], [wide / 2, 0, Math.PI / 2, deep], [-wide / 2, 0, -Math.PI / 2, deep]] as const;
  for (let k = 0; k < n; k += 2) { const x = -wide / 2 + (k * wide) / n; m.quad([x, high + 0.01, deep / 2], [x + wide / n, high + 0.01, deep / 2], [x + wide / n, high + 0.01, -deep / 2], [x, high + 0.01, -deep / 2], C.deckLight); }
  for (const [x, z, turn, long] of sides) m.at(x, 0, z, turn, () => { const parts = Math.round(long / 1.4) | 1, u = long / parts; for (let k = 0; k < parts; k++) { const a = -long / 2 + k * u; flat(m, [[a + 0.06, 0.04], [a + u - 0.06, 0.04], [a + u - 0.06, high - 0.1], [a + 0.06, high - 0.1]], [0, 0, 0.012], mended(b, k % 2 ? second : main)); } m.box(long + 0.1, 0.1, 0.1, 0, high - 0.06, 0.02, accent); });
}

/** The name of a ride on a board on two posts, the same from both sides. */
function nameBoard(b: Brush, wide: number, high: number, y: number, z: number): void {
  const { p, main, accent, name, fine } = b, m = p.solid;
  for (const s of [-1, 1]) { m.box(0.2, y + high + 0.2, 0.2, s * (wide / 2 - 0.3), 0, z, C.steel); if (fine) { m.ball(0.2, s * (wide / 2 - 0.3), y + high + 0.38, z, accent); m.bar([s * (wide / 2 - 0.3), 0.4, z], [s * (wide / 2 - 1.2), y, z], 0.1, C.steel); } }
  m.box(wide, high, 0.22, 0, y, z, accent);
  bothSides(p, name, { wide: wide - 0.24, high: high - 0.24, y: y + 0.12, z, off: 0.13, ink: C.cream, ground: main, edge: accent, lines: 1 });
  if (!fine) return;
  // A low crown of rays over its middle.
  const rays = Array.from({ length: 9 }, (_, k): Point => { const a = (k / 8) * Math.PI, r = k % 2 ? high * 0.42 : high * 0.72; return [Math.cos(a) * r * 1.5, Math.sin(a) * r]; });
  for (const t of [0, Math.PI]) m.at(0, y + high, z, t, () => { flat(m, rays, [0, 0, 0.02], accent); flat(m, oval(0, 0, high * 0.34, high * 0.3, 8).map(([u, v]): Point => [u, Math.max(0, v)]), [0, 0, 0.035], main); });
}

/** The part of each ride that stands still, round the ride's own middle. */
const BASES: Record<string, Draw> = {
  wheel: (b) => {
    const m = b.p.solid, H = HUB.wheel, { fine, main, second, accent } = b;
    stage(b, 17, 9.6, 0.42); nameBoard(b, 7.4, 1.5, 2.9, 5.6); nameBoard(b, 7.4, 1.5, 2.9, -5.6);
    for (const z of [-1, 1]) {
      for (const x of [-1, 1]) { const foot: Vec = [x * 7.5, 0.42, z * 3.5], top: Vec = [x * 0.25, H, z * 2.5]; if (fine) { truss(m, foot, top, 0.62, 11, C.steel, second, 0.15); m.box(1.3, 0.24, 1.3, foot[0], 0.42, foot[2], accent); } else m.bar(foot, top, 0.55, C.steel); }
      const at = (y: number): number => 7.5 * (1 - (y - 0.42) / (H - 0.42)) + 0.25, zAt = (y: number): number => z * (3.5 - (y - 0.42) / (H - 0.42));
      if (fine) for (const y of [5.6, 10.6]) truss(m, [-at(y), y, zAt(y)], [at(y), y, zAt(y)], 0.42, Math.round(at(y) * 1.6), C.steel, second, 0.1); else m.bar([-at(6), 6, zAt(6)], [at(6), 6, zAt(6)], 0.3, C.steel);
      if (!fine) continue;
      // A motor house by one leg, and a big painted star on the end of the axle.
      m.at(0, H, z * 2.95, z < 0 ? Math.PI : 0, () => { flat(m, oval(0, 0, 1.25, 1.25, 16), [0, 0, 0.02], accent); flat(m, oval(0, 0, 1.08, 1.08, 16), [0, 0, 0.04], main); emblem(m, 'star', [0, 0, 0.06], 0.95, b.second, accent); });
    }
    rod(m, [0, H, -2.95], [0, H, 2.95], 0.55, main, { sides: fine ? 14 : 8 });
    if (fine) { m.box(1.9, 1.2, 1.4, 6.2, 0.42, 0, second, accent); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) lampAt(b, [-7.6 + k * 1.9, 0.62, s * 4.72], 0.12); }
  },
  tower: (b, { nth, turn }) => {
    const m = b.p.solid, { fine, main, second, accent } = b, H = 36, w = 1, n = 14, s = H / n;
    deck(b, 6, 0.42, { sides: 20, badge: 'star' });
    for (const x of [-w, w]) for (const z of [-w, w]) m.box(0.28, H, 0.28, x, 0, z, C.steel);
    for (let k = 0; k < n; k++) for (let q = 0; q < 4; q++) m.at(0, 0, 0, (q * Math.PI) / 2, () => { const y = k * s, o = (k + q) % 2 ? 1 : -1; m.bar([-o * w, y, w], [o * w, y + s, w], 0.14, main); if (!fine) return; m.bar([o * w, y, w], [-o * w, y + s, w], 0.1, main); m.box(w * 2, 0.13, 0.13, 0, y + s - 0.07, w, C.steel); });
    // The motor house under the sign, and a hat over the cables.
    m.box(3, 1, 3, 0, H - 0.6, 0, main, accent);
    if (!fine) { m.round(1.9, 1.9, 0.9, 0, 0.42, 0, second, 12); } else {
      round(b, 12, 2, 0.42, (k) => m.quad([-0.53, 0, 0], [0.53, 0, 0], [0.53, 0.95, -0.16], [-0.53, 0.95, -0.16], mended(b, k % 2 ? main : second)), 0.5); m.round(1.85, 1.85, 0.02, 0, 1.36, 0, accent, 12);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TURN + 0.785, foot = spot(a, 4.9, 0.42), high = spot(a, 1.45, 9.4); truss(m, foot, high, 0.34, 7, C.steel, accent, 0.08); m.box(0.8, 0.2, 0.8, foot[0], 0.42, foot[2], accent); }
      for (let q = 0; q < 4; q++) m.at(0, 0, 0, (q * Math.PI) / 2, () => { for (let k = 0; k < 11; k++) lampAt(b, [w + 0.2, 2.6 + k * 3.1, w + 0.2], 0.13); });
      m.bar([0, H, 0], [0, H + 7.6, 0], 0.14, C.steel); tube(m, 0.95, [0, H + 6, 0], 0.07, accent, 18, { sides: 4, lying: true }); tube(m, 0.55, [0, H + 6.8, 0], 0.06, second, 14, { sides: 4, lying: true }); m.ball(0.34, 0, H + 7.8, 0, accent);
    }
    // The first tower has its marquee. Any other has painted boards that look at the camera at each of its four turns.
    if (nth) for (let q = 0; q < 4; q++) place(b.p, 0, 0, 0, (STYLE.camera.heading * Math.PI) / 180 - turn + (q * Math.PI) / 2, () => { m.quad([-2.6, H + 0.4, 2.6], [2.6, H + 0.4, 2.6], [2.6, H + 3.6, 2.6], [-2.6, H + 3.6, 2.6], accent); signFace(b.p, b.name, { wide: 4.9, high: 2.9, y: H + 0.55, z: 2.62, ink: C.cream, ground: main, edge: accent, lines: 2 }); m.tri([-2.6, H + 3.6, 2.6], [2.6, H + 3.6, 2.6], [0, H + 5.2, 0], second); });
  },
  carousel: (b) => deck(b, 8.3, 0.46, { sides: 32, badge: 'diamond', top: [C.wood, C.woodLight], step: 0.3 }),
  swing: (b) => {
    const m = b.p.solid, { fine, main, second, accent } = b;
    deck(b, 5, 0.5, { sides: 20, badge: 'sun', step: 0.5 });
    if (!fine) { m.round(1.7, 1.5, 1.6, 0, 0.5, 0, second, 8); m.round(1.1, 0.8, 9.5, 0, 2, 0, main, 8); return; }
    // The mast: a panelled foot, a column with rings round it, and a lattice up to the crown.
    boards(b, 10, 1.9, 0.5, 2.1, [main, second], accent, 'mirror', { crest: 0.4, lamps: false }); turned(m, [[1.9, 0], [1.2, 0.5]], accent, 10, [0, 2.6, 0]);
    turned(m, [[1.2, 0], [1.05, 0.2], [0.95, 2.6], [1.15, 2.8], [1.15, 3.1], [0.9, 3.3], [0.82, 5.8], [1.1, 6.1], [1.1, 6.4], [0.8, 6.6], [0.75, 8]], [main, second], 12, [0, 3.1, 0]);
    for (const y of [5.9, 9.2]) round(b, 6, 1.17, y, (k) => emblem(m, k % 2 ? 'star' : 'diamond', [0, 0.15, 0.03], 0.3, accent, main));
  },
  spinner: (b) => {
    const m = b.p.solid, { fine, main, second, accent } = b;
    deck(b, 8.5, 0.55, { sides: 24, badge: 'bolt' });
    if (!fine) { m.round(1.6, 1.1, 2.6, 0, 0.55, 0, second, 8); return; }
    boards(b, 8, 1.75, 0.55, 1.5, [second, main], accent, 'star', { crest: 0, lamps: false }); turned(m, [[1.9, 0], [1.9, 0.2], [1.1, 0.5], [1.1, 1.3]], [main, accent], 12, [0, 2.05, 0]);
    // A painted ring on the deck under the cars.
    for (let k = 0; k < 24; k++) { const a = (k / 24) * TURN, e = ((k + 0.5) / 24) * TURN; m.quad(spot(a, 7.6, 0.57), spot(e, 7.6, 0.57), spot(e, 6.6, 0.57), spot(a, 6.6, 0.57), k % 2 ? accent : second); }
  },
  cups: (b) => deck(b, 8.5, 0.4, { sides: 28, badge: 'diamond' }),
  loop: (b) => {
    const m = b.p.solid, { fine, main, second, accent } = b, H = HUB.loop, r = 9, z = 0.9;
    stage(b, 15.6, 7.4, 0.42); nameBoard(b, 6.6, 1.4, 2.7, 4.6); nameBoard(b, 6.6, 1.4, 2.7, -4.6);
    for (const s of [-1, 1]) for (const q of [-1, 1]) { const foot: Vec = [s * 7.3, 0.42, q * 3], top: Vec = [s * 8.95, H + 1.5, q * 1.1]; if (fine) { truss(m, foot, top, 0.5, 8, C.steel, second, 0.13); m.box(1, 0.22, 1, foot[0], 0.42, foot[2], accent); } else m.bar(foot, top, 0.5, C.steel); }
    if (!fine) { for (const q of [-z, z]) m.hoop(r, 0, H, q, 0.42, main, 28); m.hoop(r + 0.7, 0, H, 0, 0.4, second, 28); return; }
    for (const q of [-z, z]) tube(m, r, [0, H, q], 0.16, main, 60); tube(m, r + 0.75, [0, H, 0], 0.26, second, 60);
    for (let k = 0; k < 44; k++) { const a = (k / 44) * TURN, c = Math.cos(a), s = Math.sin(a), at = (d: number, q: number): Vec => [c * d, H + s * d, q]; m.bar(at(r, -z), at(r, z), 0.1, C.steel); for (const q of [-z, z]) m.bar(at(r, q), at(r + 0.75, 0), 0.09, C.steel); if (k % 2) for (const q of [-1, 1]) lampAt(b, at(r + 0.1, q * (z + 0.3)), 0.14); }
    // Rays or flames stand out from the ring, but for its foot.
    for (let k = 0; k < 40; k++) { const a = ((k + 0.5) / 40) * TURN, s = Math.sin(a); if (s < -0.72) continue; const u = 0.075, long = k % 2 ? 1.5 : 0.95, at = (t: number, d: number): Point => [Math.cos(t) * d, Math.sin(t) * d]; for (const [turn, flip] of [[0, 1], [Math.PI, -1]] as const) m.at(0, H, 0, turn, () => { const p = (l: number, wide: number): Point[] => [at(a - wide, r + 0.9), at(a + wide, r + 0.9), at(a + 0.03, r + 0.95 + l)].map(([x, y]): Point => [x! * flip, y!]); flat(m, p(long, u), [0, 0, 0.1], k % 2 ? C.ember : accent); flat(m, p(long * 0.55, u * 0.55), [0, 0, 0.13], C.flame); }); }
  },
  funhouse: (b) => {
    const m = b.p.solid, H = FUNHOUSE, half = H.wide / 2, { fine, main: body, second: pale, accent: roof } = b, parts = 14, trim = '#e0a92e';
    m.box(H.wide, H.wall, H.front - H.back, 0, 0, (H.front + H.back) / 2, body);
    // A striped roof with its ridge along the front, and gables under both its ends.
    const mid = (H.front + H.back) / 2, edge = half + H.over, foot = H.wall - 0.25, high = H.ridge + 0.1, a = H.back - H.over, e = H.front;
    for (let k = 0; k < parts; k++) { const u = -edge + (2 * edge * k) / parts, v = u + (2 * edge) / parts, c = k % 2 ? roof : pale; m.quad([u, foot, e], [v, foot, e], [v, high, mid], [u, high, mid], c); m.quad([v, foot, a], [u, foot, a], [u, high, mid], [v, high, mid], c); }
    for (const s of [-1, 1]) { const x = s * half, [q, r] = s > 0 ? [H.front, H.back] : [H.back, H.front]; m.tri([x, H.wall, q], [x, H.wall, r], [x, H.ridge, mid], trim); }
    // A small round tower with a pointed hat at each corner behind, inside the ground that the crowd keeps off.
    for (const s of [-1, 1]) { const x = s * (half - 0.45), z = H.back + 0.8; m.round(0.95, 0.95, 7.4, x, 0, z, [pale, roof], 8); m.round(1.35, 0, 2.2, x, 7.4, z, trim, 8); m.ball(0.3, x, 9.7, z, '#c8402f'); if (fine) { scallops(m, 1.36, 7.42, 0.4, 12, [pale, body]); for (const q of [2.2, 5]) m.at(x, 0, z, 0, () => round(b, 4, 0.96, q, () => { flat(m, [[-0.24, 0], [0.24, 0], [0.24, 0.7], [0, 0.95], [-0.24, 0.7]], [0, 0, 0], C.dark); flat(m, [[-0.16, 0.08], [0.16, 0.08], [0.16, 0.66], [0, 0.82], [-0.16, 0.66]], [0, 0, 0.012], '#f4d27a'); }, 0.5)); m.bar([x, 9.8, z], [x, 11.4, z], 0.06, C.steel); pennant(m, [x, 11.4, z], 1.1, 0.55, '#c8402f'); } }
    // Diamonds all over the walls that have no door, and a sun on the one behind.
    const diamonds = (wide: number): void => { const n = Math.floor(wide / 1.9); for (let k = 0; k < n; k++) for (let row = 0; row < 3; row++) { const x = (k - (n - 1) / 2) * 1.9, y = 1.25 + row * 1.75; m.quad([x - 0.8, y, 0], [x, y - 0.8, 0], [x + 0.8, y, 0], [x, y + 0.8, 0], mended(b, STRIPES[(k + row * 2) % 5]![(k + row) % 2]!)); if (fine) flat(m, oval(0, 0, 0.26, 0.26, 6), [x, y, 0.012], row % 2 ? trim : body); } };
    m.at(0, 0, H.back - 0.06, Math.PI, () => { diamonds(H.wide - 2); for (let k = 0; k < 24; k++) { const t = (k / 24) * TURN, u = ((k + 1) / 24) * TURN, r = k % 2 ? 2.5 : 2.1; m.tri([0, 3.1, 0.06], [Math.cos(t) * r, 3.1 + Math.sin(t) * r, 0.06], [Math.cos(u) * r, 3.1 + Math.sin(u) * r, 0.06], k % 4 < 2 ? trim : '#c8402f'); } if (fine) swirl(m, [0, 3.1, 0.08], 1.35, [pale, body]); });
    for (const s of [-1, 1]) m.at(s * (half + 0.06), 0, mid, (s * Math.PI) / 2, () => diamonds(H.front - H.back - 1));
    // The front: a tall painted board with the name, a door and, close up, crooked windows, a turning disc and a door like an arch.
    m.box(15, 3, 0.6, 0, 5, 2.3, trim); m.box(4, 3.4, 0.3, -3, 0, 2.1, '#23262b');
    signFace(b.p, b.name, { wide: 10.6, high: 2.2, y: 5.4, z: 2.64, ink: C.cream, ground: body, edge: roof, lines: 1 });
    for (const s of [-1, 1]) { m.box(1.7, 2.2, 0.06, s * 6.35, 5.4, 2.6, STRIPES[s > 0 ? 1 : 0]![0]); emblem(m, s > 0 ? 'star' : 'sun', [s * 6.35, 6.5, 2.65], 0.72, trim, body); }
    // A second board stands on the ridge and can be read from behind too.
    for (const s of [-1, 1]) m.bar([s * 3.6, H.ridge, mid], [s * 3.6, H.ridge + 2.9, mid], 0.18, C.steel);
    m.box(9, 1.9, 0.2, 0, H.ridge + 0.75, mid, trim); bothSides(b.p, b.name, { wide: 8.7, high: 1.6, y: H.ridge + 0.9, z: mid, off: 0.12, ink: trim, ground: '#33263f', edge: pale, lines: 1 });
    for (const [x, tip] of [[0.55, 0.16], [5.9, -0.14]] as const) { lean(m, [1.2, 1.9, 0.14], [x, 2.7, 2.06], trim, { tip }); lean(m, [0.94, 1.62, 0.16], [x, 2.7, 2.07], '#f4d27a', { tip }); }
    swirl(m, [3.2, 2.5, 2.05], 1.5, [pale, '#33263f']);
    if (!fine) return;
    for (let k = 0; k < 11; k++) { const t = (k / 10) * Math.PI, c = k % 2 ? pale : '#c8402f'; m.at(-3, 0, 2.3, 0, () => lean(m, [0.72, 0.62, 0.22], [Math.cos(t) * 2.25, 1.55 + Math.sin(t) * 2.3, 0], c, { tip: t })); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.box(0.62, 0.5, 0.22, -3 + s * 2.25, k * 0.52, 2.3, k % 2 ? pale : '#c8402f');
    tube(m, 1.55, [3.2, 2.5, 2.06], 0.1, trim, 24, { sides: 5 });
    for (const [x, tip] of [[0.55, 0.16], [5.9, -0.14]] as const) { lean(m, [0.07, 1.62, 0.18], [x, 2.7, 2.07], trim, { tip }); lean(m, [0.94, 0.07, 0.18], [x, 2.7, 2.07], trim, { tip }); lean(m, [1.5, 0.16, 0.3], [x, 1.68, 2.15], body, { tip }); }
    for (let k = 0; k <= 15; k++) { lampAt(b, [-7.3 + (14.6 * k) / 15, 8.1, 2.5], 0.14); lampAt(b, [-7.3 + (14.6 * k) / 15, 4.95, 2.68], 0.12); }
    // A row of points on the board, and crooked little gables in the roof.
    for (let k = 0; k < 15; k++) for (const t of [0, Math.PI]) m.at(0, 8, 2.3, t, () => flat(m, [[-0.46, 0], [0.46, 0], [0, k % 2 ? 0.95 : 0.6]].map(([u, v]): Point => [u! + (k - 7) * (t ? -1 : 1), v!]), [0, 0, 0.1], k % 2 ? roof : body));
    for (const [x, s] of [[-3.6, -1], [3.6, -1], [0, -1]] as const) m.at(x, 7.1, mid + s * 1.75, Math.PI, () => { m.box(1.5, 0.9, 1.2, 0, -0.55, 0, pale); m.quad([-0.5, -0.3, 0.62], [0.5, -0.3, 0.62], [0.5, 0.3, 0.62], [-0.5, 0.3, 0.62], '#f4d27a'); for (const q of [-1, 1]) lean(m, [1.15, 0.1, 1.7], [q * 0.46, 0.68, 0.05], roof, { tip: q * -0.62 }); });
  },
  // Three game tents side by side.
  tents: (b, { turn }) => { const i = Math.round(turn * 100); [-6.6, 0, 6.6].forEach((x, k) => { const paints = STRIPES[(i + k) % 5]!; gameTent(b.p.solid, x, paints); place(b.p, x, 0, 0, 0, () => { nameTent(b.p, i + k, paints, b.worn); if (b.fine) dressTent(b, paints); }); b.p.glow.box(4.6, 0.25, 0.25, x, 2.8, 2.7, '#ffe08a'); }); },
  // The children's rides: a low round stage, with water or a road on it, and a post with a small roof in its middle that stands still.
  ducks: (b) => { const m = b.p.solid; deck(b, 4.6, 0.62, { sides: 20, badge: 'sun', step: 0.35 }); turned(m, [[4.25, 0.64], [2, 0.66], [0, 0.66]], [C.water, '#6fc2d4'], 20); if (b.fine) for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 2.3 + (k % 4) * 0.5; m.tri(spot(a, r, 0.69), spot(a + 0.16, r + 0.05, 0.69), spot(a + 0.08, r + 0.2, 0.69), '#dff3f6'); } middlePost(b); },
  planes: (b) => { deck(b, 4.6, 0.5, { sides: 20, badge: 'star', step: 0.35 }); middlePost(b); },
  trucks: (b) => { const m = b.p.solid; deck(b, 4.6, 0.45, { sides: 20, badge: 'bolt', step: 0.35 }); turned(m, [[4.15, 0.48], [2.7, 0.48]], '#5b5f64', 24); if (b.fine) for (let k = 0; k < 16; k++) { const a = (k / 16) * TURN; m.quad(spot(a, 3.5, 0.5), spot(a + 0.2, 3.5, 0.5), spot(a + 0.2, 3.36, 0.5), spot(a, 3.36, 0.5), '#f4e7b0'); } middlePost(b); },
};

/** A bench bent round three quarters of the inside of a tub, open toward +z. */
function sofa(m: Model, out: number, inn: number, y: number, high: number, color: string): void { const n = 10, at = (k: number): number => 0.9 + ((TURN - 1.8) * k) / n; for (let k = 0; k < n; k++) { const [a, e] = [at(k), at(k + 1)]; m.quad(spot(a, out, y + high), spot(e, out, y + high), spot(e, inn, y + high), spot(a, inn, y + high), color); m.quad(spot(e, inn, y), spot(a, inn, y), spot(a, inn, y + high), spot(e, inn, y + high), color); } }

/** A painted disc of bent rays, which seem to turn. */
function swirl(m: Model, at: Vec, r: number, paints: readonly string[]): void { for (let k = 0; k < 10; k++) for (let i = 0; i < 3; i++) { const t = (q: number, d: number): Point => { const a = ((k + q) / 10) * TURN + d * 1.5; return [Math.cos(a) * r * d, Math.sin(a) * r * d]; }, d = i / 3, e = (i + 1) / 3; flat(m, [t(0, d), t(0, e), t(1, e), t(1, d)], at, paints[k % paints.length]!); } }

/** The striped post and the small scalloped roof in the middle of a children's ride. */
function middlePost(b: Brush): void {
  const m = b.p.solid, { fine, main, second, accent } = b;
  m.round(0.55, 0.45, 3.1, 0, 0.5, 0, [main, second], fine ? 10 : 8); m.round(2.1, 0, 1.15, 0, 3.6, 0, [main, second], 12);
  if (!fine) return;
  scallops(m, 2.1, 3.62, 0.36, 24, [second, main]); round(b, 12, 2.06, 3.55, () => lampAt(b, [0, 0.1, 0.08], 0.11)); m.ball(0.26, 0, 4.9, 0, accent); m.bar([0, 4.9, 0], [0, 6, 0], 0.05, C.steel); pennant(m, [0, 6, 0], 0.8, 0.45, main);
  turned(m, [[1, 0], [1, 0.35], [0.6, 0.5]], accent, 10, [0, 0.5, 0]); round(b, 5, 0.52, 2.2, (k) => emblem(m, k % 2 ? 'star' : 'sun', [0, 0, 0.03], 0.3, accent, main));
}

/** The parts that move, each round its own middle. A wheel and a loop turn about the axis that looks along +z, the rest about the upright one. */
const TURNERS: Record<string, (b: Brush) => void> = {
  wheel: (b) => {
    const m = b.p.solid, r = CABINS.reach, n = CABINS.count, { fine, accent } = b, at = (a: number, d: number, z: number): Vec => [Math.cos(a) * d, Math.sin(a) * d, z];
    if (!fine) { for (const z of [-1.6, 1.6]) { m.hoop(r, 0, 0, z, 0.36, MAIN, 28); m.hoop(r * 0.6, 0, 0, z, 0.24, accent, 20); for (let k = 0; k < n; k++) m.bar(at((k / n) * TURN, 0, z), at((k / n) * TURN, r, z), 0.16, C.steel); } return; }
    for (const z of [-1.6, 1.6]) {
      const s = Math.sign(z);
      tube(m, r, [0, 0, z], 0.17, MAIN, 56); tube(m, r * 0.9, [0, 0, z], 0.07, C.steel, 42, { sides: 4 }); tube(m, r * 0.6, [0, 0, z], 0.11, accent, 42, { sides: 5 });
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TURN, half = TURN / n / 2;
        m.bar(at(a, 0.8, z * 1.1), at(a, r, z), 0.13, C.steel);
        // Thin ties cross between the two inner rings, so that the wheel reads as lace.
        for (const q of [-half, half]) { m.bar(at(a, r * 0.6, z), at(a + q, r * 0.9, z), 0.07, C.steel); m.bar(at(a + half, r * 0.9, z), at(a + half + q, r, z), 0.07, C.steel); }
        for (const q of [0.25, 0.4, 0.75]) lampAt(b, at(a, r * q, z * 1.12), 0.14);
        for (let j = 0; j < 4; j++) lampAt(b, at(a + (j * half) / 2, r, z + s * 0.24), 0.13);
      }
      // A sunflower over the axle.
      m.at(0, 0, s * 1.85, s < 0 ? Math.PI : 0, () => { for (const [count, long, c, lift] of [[14, 3.3, MAIN, 0], [14, 2.6, accent, 0.03]] as const) for (let k = 0; k < count; k++) { const a = ((k + lift * 16) / count) * TURN, p = (t: number, d: number): Point => [Math.cos(t) * d, Math.sin(t) * d]; flat(m, [p(a - 0.2, 0.9), p(a - 0.17, long * 0.72), p(a, long), p(a + 0.17, long * 0.72), p(a + 0.2, 0.9)], [0, 0, lift], c); } flat(m, oval(0, 0, 1.15, 1.15, 16), [0, 0, 0.06], C.dark); flat(m, oval(0, 0, 0.85, 0.85, 14), [0, 0, 0.08], '#8a5a2c'); });
    }
    // Ties from one rim to the other.
    for (let k = 0; k < n; k++) { const a = (k / n) * TURN, e = ((k + 0.5) / n) * TURN; m.bar(at(e, r, -1.6), at(e, r, 1.6), 0.12, C.steel); m.bar(at(a, r * 0.6, -1.6), at(a, r * 0.6, 1.6), 0.1, accent); m.bar(at(e, r * 0.9, -1.6), at(a + TURN / n, r * 0.9, 1.6), 0.07, C.steel); }
    rod(m, [0, 0, -1.85], [0, 0, 1.85], 0.9, MAIN, { sides: 12 });
  },
  // A round tub under a scalloped sunshade, hung from a bar between the two rims.
  cabin: (b) => {
    const m = b.p.solid, { fine } = b, sides = fine ? 12 : 8;
    turned(m, [[0.55, -2.38], [0.85, -2.26], [1.05, -1.45]], [MAIN, `${MAIN}#dcdcdc`], sides); m.round(1.1, 1.1, 0.1, 0, -1.47, 0, C.cream, sides); m.round(1.25, 0.1, 0.6, 0, -0.5, 0, [MAIN, C.cream], sides); m.bar([0, 0, -1.6], [0, 0, 1.6], 0.14, C.iron);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TURN + 0.785; m.bar(spot(a, 0.95, -1.4), spot(a, 0.95, -0.46), 0.07, C.steel); }
    if (!fine) return;
    scallops(m, 1.25, -0.5, 0.2, 12, [C.cream, MAIN]); round(b, 6, 0.99, -1.86, () => emblem(m, 'star', [0, 0, 0], 0.22, C.gold, MAIN)); m.round(0.92, 0.92, 0.02, 0, -1.72, 0, C.dark, 12);
    for (const s of [-1, 1]) m.box(0.42, 0.14, 1.3, s * 0.6, -1.62, 0, C.wood); m.round(0.06, 0.06, 0.5, 0, -1.7, 0, C.gold, 6); m.round(0.28, 0.28, 0.05, 0, -1.24, 0, C.gold, 10); m.bar([0, 0, 0], [0, 0.12, 0], 0.3, C.gold);
  },
  // A ring of twelve seats round the mast that look outward.
  tower: (b) => {
    const m = b.p.solid, { fine, accent } = b;
    if (!fine) { m.round(2.5, 2.5, 0.7, 0, 0.3, 0, [MAIN, SECOND], 12); round(b, 12, 2.85, 0, (k) => m.box(0.62, 1.5, 0.5, 0, 0, 0, k % 2 ? MAIN : SECOND), 0.5); b.p.glow.round(2.7, 2.7, 0.15, 0, -0.1, 0, C.bulb, 12); return; }
    for (let q = 0; q < 4; q++) m.at(0, 0, 0, (q * Math.PI) / 2, () => { m.box(3.9, 0.5, 0.34, 0, 0.3, 1.72, MAIN); m.box(3.4, 0.18, 0.22, 0, 1.5, 1.5, C.steel); for (const s of [-1, 1]) { m.box(0.14, 1.3, 0.14, s * 1.5, 0.5, 1.5, C.steel); rod(m, [s * 1.1, 0.95, 1.36], [s * 0.9, 0.95, 1.36], 0.2, C.dark, { sides: 8 }); } });
    tube(m, 2.3, [0, 1.62, 0], 0.1, SECOND, 28, { lying: true }); tube(m, 2.3, [0, 0.1, 0], 0.1, C.steel, 28, { lying: true }); m.round(2.55, 2.55, 0.08, 0, -0.14, 0, MAIN, 24);
    round(b, 12, 2.72, 0, (k) => { const c = k % 2 ? MAIN : SECOND; m.box(0.6, 0.1, 0.56, 0, 0.04, 0.02, c); m.box(0.6, 1.3, 0.13, 0, 0.1, -0.28, c); m.box(0.32, 0.36, 0.14, 0, 1.3, -0.22, accent); for (const s of [-1, 1]) { m.bar([s * 0.2, 1.36, -0.14], [s * 0.2, 0.98, 0.14], 0.08, accent); m.bar([s * 0.2, 0.98, 0.14], [s * 0.17, 0.42, 0.2], 0.08, accent); m.box(0.06, 0.1, 0.44, s * 0.32, 0.3, 0, C.steel); m.bar([s * 0.16, 0.06, 0.26], [s * 0.16, -0.3, 0.36], 0.07, C.steel); } m.bar([-0.2, 0.42, 0.2], [0.2, 0.42, 0.2], 0.08, accent); }, 0.5);
    round(b, 24, 2.62, -0.16, () => lampAt(b, [0, 0, 0], 0.1));
  },
  // Everything over the floor of the carousel turns: roof, poles and horses.
  carousel: (b) => {
    const m = b.p.solid, { fine, accent } = b, r = 8, high = 4.6, sides = 16;
    bigTop(b, r, high + 1.15, 3.4, fine ? 32 : sides, [MAIN, SECOND], accent);
    boards(b, sides, r + 0.2, high - 0.1, 1.25, [MAIN, SECOND], accent, 'mirror', { crest: 0.45, tilt: -0.2 });
    if (!fine) {
      m.round(r * 0.22, r * 0.22, high - 0.5, 0, 0.5, 0, [MAIN, SECOND], 8); for (let i = 0; i < 8; i++) { const [x, , z] = spot((i / 8) * TURN, r * 0.92, 0); m.box(0.18, high - 0.5, 0.18, x, 0.5, z, accent); }
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TURN, q = i % 3 === 2 ? 0.5 : 0.76, c = LOOKS.horses[i % 5]!; m.at(Math.sin(a) * r * q, 1.35 + (i % 2) * 0.35, Math.cos(a) * r * q, a + Math.PI / 2, () => { m.box(0.42, 0.5, 1.2, 0, -0.25, 0, c); m.box(0.26, 0.7, 0.32, 0, 0.2, 0.6, c); }); }
      return;
    }
    scallops(m, r + 0.2, high - 0.07, 0.4, 48, [SECOND, MAIN, accent]);
    turned(m, [[r - 0.1, 0], [r - 0.1, 0.14], [0, 0.14]], [C.wood, C.woodLight], 32, [0, 0.46, 0]); tube(m, r - 0.08, [0, 0.56, 0], 0.09, accent, 40, { sides: 5, lying: true });
    // The middle: a drum of mirrors between painted panels, with a cornice over it.
    boards(b, 10, 1.7, 0.6, 3, [MAIN, SECOND], accent, 'mirror', { crest: 0, lamps: false }); turned(m, [[1.75, 0], [2.3, 0.5], [2.3, 0.7]], [SECOND, MAIN], 20, [0, 3.6, 0]);
    for (let i = 0; i < 16; i++) { const [x, , z] = spot(((i + 0.5) / 16) * TURN, r * 0.94, 0); rod(m, [x, 0.6, z], [x, high + 0.1, z], 0.06, accent, { sides: 6 }); }
    for (let i = 0; i < 18; i++) { const inner = i % 3 === 2, a = (i / 18) * TURN, q = inner ? r * 0.5 : r * 0.83, y = 1.5 + (i % 2) * 0.4; m.at(Math.sin(a) * q, y, Math.cos(a) * q, a + Math.PI / 2, () => horse(m, LOOKS.horses[(i * 2) % 5]!, [MAIN, LOOKS.saddles[1]!, LOOKS.saddles[2]!, LOOKS.saddles[3]!][i % 4]!, i % 2 ? '#3b2a22' : '#efe4cc', accent, [(0.6 - y) / (inner ? 1 : 1.25), (high - y) / (inner ? 1 : 1.25)]), inner ? 1 : 1.25); }
    round(b, 32, r + 0.02, high + 1.22, () => lampAt(b, [0, 0, 0.06], 0.13), 0.5);
  },
  swing: (b) => {
    const m = b.p.solid, { fine, accent } = b, n = 14;
    m.round(2.6, 6.4, 1.3, 0, 10.7, 0, [MAIN, SECOND], fine ? 28 : 14); bigTop(b, 6.25, 12.9, 2.3, fine ? 28 : 14, [SECOND, MAIN], accent);
    boards(b, n, 6.5, 11.8, 1.1, [MAIN, SECOND], accent, 'sun', { crest: 0.5, tilt: -0.18 });
    if (fine) { scallops(m, 6.5, 11.95, 0.42, 42, [accent, MAIN, SECOND]); turned(m, [[1, 0], [1.5, 0.3], [2.6, 0.5]], accent, 14, [0, 10.25, 0]); }
    /** One seat on its chains, from a spot on the crown out to where the turning carries it. */
    const seat = (a: number, top: number, out: number, y: number, c: string): void => {
      const from = spot(a, top, 11.8), to = spot(a, out, y);
      if (!fine) { m.bar(from, [to[0], to[1] + 0.8, to[2]], 0.09, C.iron); m.at(to[0], to[1], to[2], a + Math.PI / 2, () => { m.box(0.65, 0.12, 0.55, 0, 0, 0, c); m.box(0.65, 0.75, 0.12, 0, 0, -0.28, c); }); return; }
      const side: Point = [Math.sin(a), Math.cos(a)]; for (const s of [-1, 1]) { const q: Vec = [to[0] + side[0] * s * 0.3, to[1] + 1.1, to[2] + side[1] * s * 0.3]; m.bar([from[0] + side[0] * s * 0.18, from[1], from[2] + side[1] * s * 0.18], q, 0.045, C.iron); for (const f of [-0.22, 0.24]) m.bar(q, [q[0] + side[1] * f, to[1] + 0.28, q[2] - side[0] * f], 0.04, C.iron); }
      m.at(to[0], to[1], to[2], a + Math.PI / 2, () => chair(m, c, C.cream));
    };
    for (let k = 0; k < n; k++) { const a = (k / n) * TURN; seat(a, 6, 9, 4.2, k % 2 ? MAIN : SECOND); if (fine) seat(a + TURN / n / 2, 4.3, 6.6, 4.4, k % 2 ? SECOND : accent); }
  },
  // Eight arms of lattice with a round car on each, every other one raised.
  spinner: (b) => {
    const m = b.p.solid, { fine, accent } = b;
    if (fine) { turned(m, [[1.5, 0], [1.6, 0.3], [1.6, 1.1], [1.1, 1.4], [0.8, 2.2], [0, 2.3]], [MAIN, SECOND], 16, [0, 3.1, 0]); tube(m, 1.62, [0, 3.8, 0], 0.09, accent, 24, { sides: 5, lying: true }); m.ball(0.85, 0, 6.1, 0, accent, { fine: true }); round(b, 10, 0.5, 6.1, (k) => { m.tri([-0.24, 0.1, 0.25], [0.24, 0.1, 0.25], [0, k % 2 ? 1.5 : 1, 0.75], k % 2 ? MAIN : SECOND); m.tri([0.24, 0.1, 0.25], [-0.24, 0.1, 0.25], [0, k % 2 ? 1.5 : 1, 0.75], k % 2 ? MAIN : SECOND); }); } else { m.round(1.3, 1, 2, 0, 3.3, 0, SECOND, 8); m.ball(1, 0, 6, 0, accent); }
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * TURN, [x, , z] = spot(t, 7, 0), y = k % 2 ? 3.4 : 2.2, c = k % 2 ? MAIN : SECOND, o = k % 2 ? SECOND : MAIN, from = spot(t, 1.2, 3.7), to: Vec = [x * 0.86, y + 0.15, z * 0.86];
      if (fine) { truss(m, from, to, 0.4, 7, MAIN, accent, 0.11); m.bar(spot(t, 0.8, 5.1), spot(t, 4.4, (3.7 * 1 + y) / 2 + 0.45), 0.08, C.steel); for (const q of [2.6, 4.1, 5.6]) lampAt(b, [Math.sin(t) * q, 4.02 + ((y - 3.7) * (q - 1.2)) / 4.9, Math.cos(t) * q], 0.12); } else m.bar(from, to, 0.34, MAIN);
      m.at(x, y - 0.8, z, t, () => {
        // A tub with a high back, a seat round its inside and a wheel to turn it by.
        turned(m, [[0.8, 0], [1.25, 0.15], [1.45, 0.85], [1.5, 1.05]], fine ? [c, c, `${c}${DEEP}`] : c, fine ? 15 : 8); m.round(1.36, 0, 0.01, 0, 0.72, 0, fine ? C.wood : o, fine ? 15 : 8);
        if (!fine) return;
        tube(m, 1.48, [0, 1.05, 0], 0.08, accent, 20, { sides: 5, lying: true }); for (let q = -3; q <= 3; q++) { const a = Math.PI + q * 0.32, e = a + 0.32; for (const s of [1, -1]) { const u = spot(a, 1.46, 1.05), v = spot(e, 1.46, 1.05), h = (d: number): number => 1.05 + 0.85 * Math.cos(d * 0.42), g: Vec = [u[0] * 1.06, h(q), u[2] * 1.06], f: Vec = [v[0] * 1.06, h(q + 1), v[2] * 1.06]; if (s > 0) m.quad(u, v, f, g, c); else m.quad(v, u, g, f, `${c}${DEEP}`); } }
        sofa(m, 1.3, 0.62, 0.72, 0.24, `${o}#e8e8e8`); m.round(0.07, 0.07, 0.4, 0, 0.72, 0, C.steel, 6); m.round(0.36, 0.36, 0.06, 0, 1.1, 0, accent, 10); round(b, 5, 1.4, 0.48, () => emblem(m, 'star', [0, 0, 0.03], 0.24, accent, c));
      });
    }
  },
  // Eight cups on a floor that turns, round a large pot.
  cups: (b) => {
    const m = b.p.solid, { fine, accent } = b, n = fine ? 32 : 16;
    turned(m, [[8.2, 0], [8.2, 0.16], [0, 0.16]], MAIN, n, [0, 0.4, 0]); tube(m, 8.2, [0, 0.52, 0], 0.1, accent, fine ? 40 : 20, { sides: 4, lying: true });
    // Bent rays over the floor.
    for (let k = 0; k < 16; k += 2) for (let i = 0; i < 4; i++) { const t = (q: number, d: number): Vec => spot(((k + q) / 16) * TURN + d * 0.9, 1.6 + d * 6.4, 0.58), d = i / 4, e = (i + 1) / 4; m.quad(t(0, e), t(1, e), t(1, d), t(0, d), SECOND); }
    turned(m, [[1.9, 0], [1.7, 0.5], [1.1, 0.6]], accent, 12, [0, 0.56, 0]);
    turned(m, [[0.8, 0], [1.55, 0.55], [1.6, 1.15], [1, 1.75], [0.7, 1.85]], [SECOND, SECOND, MAIN], fine ? 15 : 9, [0, 1.15, 0]); turned(m, [[0.95, 0], [0.6, 0.35], [0, 0.5]], MAIN, 12, [0, 3, 0]); m.ball(0.22, 0, 3.66, 0, accent);
    if (fine) { rod(m, [1.3, 1.9, 0], [2.35, 2.75, 0], 0.3, SECOND, { end: 0.16, sides: 8, cap: C.dark }); m.at(-1.75, 2.2, 0, 0, () => tube(m, 0.55, [0, 0, 0], 0.11, MAIN, 14, { sides: 5 })); round(b, 7, 1.63, 2.1, (k) => emblem(m, k % 2 ? 'sun' : 'star', [0, 0, 0.02], 0.3, accent, MAIN)); }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TURN, [x, , z] = spot(a, k % 2 ? 6.3 : 5.3, 0), c = k % 2 ? MAIN : SECOND, o = k % 2 ? SECOND : MAIN, sides = fine ? 16 : 9;
      m.at(x, 0.56, z, a + k, () => {
        turned(m, [[1.45, 0.02], [1.5, 0.1], [0.8, 0.14]], accent, sides); turned(m, [[0.62, 0.12], [1, 0.3], [1.22, 0.75], [1.28, 1.15]], c, sides); m.round(1.18, 0, 0.01, 0, 0.72, 0, C.woodLight, sides);
        if (!fine) { m.round(1.3, 1.3, 0.07, 0, 1.13, 0, o, sides); return; }
        tube(m, 1.28, [0, 1.15, 0], 0.07, o, 20, { sides: 5, lying: true }); m.at(1.42, 0.72, 0, 0, () => tube(m, 0.34, [0, 0, 0], 0.08, c, 12, { sides: 5 })); round(b, 8, 1.215, 0.72, (q) => emblem(m, q % 2 ? 'diamond' : 'star', [0, 0, 0.02], 0.2, o, accent));
        sofa(m, 1.14, 0.56, 0.72, 0.24, `${o}#e8e8e8`); m.round(0.06, 0.06, 0.4, 0, 0.88, 0, C.steel, 6); m.round(0.34, 0.34, 0.06, 0, 1.26, 0, accent, 10);
      });
    }
    if (fine) round(b, 24, 8.3, 0.52, () => lampAt(b, [0, 0, 0], 0.11));
  },
  loop: (b) => {
    const m = b.p.solid, { fine, accent } = b, r = 8.2;
    for (let k = -2; k <= 2; k++) {
      const a = k * 0.2, s = Math.sin(a), c = Math.cos(a), paint = k % 2 ? MAIN : SECOND, at = (x: number, y: number, z: number): Vec => [s * r + x * c - y * s, -c * r + x * s + y * c, z];
      lean(m, [1.5, 0.62, 1.5], at(0, 0, 0), paint, { tip: a });
      for (const q of [-0.42, 0.34]) { lean(m, [0.16, 0.85, 1.3], at(q, 0.62, 0), C.dark, { tip: a + 0.12 }); if (!fine) continue; for (const z of [-0.34, 0.34]) { lean(m, [0.18, 0.3, 0.34], at(q + 0.04, 1.16, z), accent, { tip: a + 0.12 }); lean(m, [0.5, 0.08, 0.5], at(q + 0.3, 0.34, z), C.cream, { tip: a }); m.bar(at(q + 0.05, 1.05, z), at(q + 0.45, 0.5, z), 0.09, accent); } }
      if (!fine) continue;
      for (const z of [-1, 1]) { lean(m, [1.3, 0.1, 0.06], at(0, 0.1, z * 0.78), accent, { tip: a }); for (const q of [-0.5, 0.5]) { const p = at(q, -0.42, z * 0.72); rod(m, p, [p[0], p[1], p[2] + z * 0.2], 0.2, C.dark, { sides: 8, cap: C.steel }); } }
      if (Math.abs(k) === 2) { const e = Math.sign(k); loft3(m, [at(e * 0.75, 0, 0), at(e * 1.5, -0.12, 0)], 0.62, 0.3, MAIN); }
    }
  },
  // Ducks that swim round, little planes on arms, and trucks with real wheels.
  ducks: (b) => {
    const m = b.p.solid, { fine, accent } = b, yellow = '#f2c53d';
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TURN, [x, , z] = spot(a, 3.25, 0), c = [yellow, MAIN, '#f7f2e6', SECOND][k % 4]!; m.at(x, 0.62, z, a + Math.PI / 2, () => {
      loft(m, [[0.42, -0.86, 0.05, 0.05], [0.3, -0.62, 0.34, 0.24], [0.24, -0.1, 0.5, 0.3], [0.26, 0.4, 0.4, 0.28], [0.3, 0.62, 0.16, 0.16]], c, fine ? 8 : 6); loft(m, [[0.4, 0.34, 0.17, 0.2], [0.75, 0.5, 0.14, 0.18]], c, 6); m.ball(0.25, 0, 0.98, 0.56, c, { fine }); lean(m, [0.2, 0.07, 0.26], [0, 0.94, 0.86], '#e8862e');
      m.round(0.33, 0.33, 0.02, 0, 0.53, -0.12, C.dark, 8); if (!fine) return;
      for (const s of [-1, 1]) { m.ball(0.045, s * 0.17, 1.05, 0.72, C.dark); lean(m, [0.07, 0.24, 0.56], [s * 0.5, 0.36, -0.15], `${c}${c.startsWith('#') ? '' : DEEP}`, { back: -0.15 }); } lean(m, [0.5, 0.36, 0.08], [0, 0.68, -0.46], accent); m.round(0.16, 0.16, 0.04, 0, 0.74, 0.16, accent, 8); m.bar([0, 0.5, 0.2], [0, 0.75, 0.16], 0.04, C.steel); tube(m, 0.34, [0, 0.55, -0.12], 0.05, accent, 12, { sides: 4, lying: true }); }); }
    for (let k = 0; k < 4; k++) m.bar(spot((k / 4) * TURN, 0.6, 0.95), spot((k / 4) * TURN, 3.2, 0.85), 0.08, C.steel);
  },
  planes: (b) => {
    const m = b.p.solid, { fine, accent } = b;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TURN, y = 1.55 + (k % 2) * 0.55, [x, , z] = spot(a, 3.3, 0), c = k % 2 ? MAIN : SECOND, o = k % 2 ? SECOND : MAIN; m.bar(spot(a, 0.5, 1.5), spot(a, 2.9, y), 0.13, C.steel); if (fine) m.bar(spot(a, 0.5, 2.5), spot(a, 2.6, y + 0.1), 0.05, C.steel); m.at(x, y, z, a + Math.PI / 2, () => {
      loft(m, [[0.08, -0.95, 0.04, 0.06], [0.04, -0.5, 0.17, 0.18], [0, 0.1, 0.28, 0.27], [0, 0.6, 0.25, 0.25], [0, 0.72, 0.14, 0.14]], c, fine ? 8 : 6); m.box(2, 0.06, 0.46, 0, -0.12, 0.25, o); m.box(0.8, 0.05, 0.26, 0, 0.08, -0.85, o); m.box(0.05, 0.42, 0.3, 0, 0.08, -0.85, o);
      if (!fine) return;
      m.box(2, 0.06, 0.42, 0, 0.62, 0.3, o); for (const s of [-1, 1]) for (const q of [0.15, 0.45]) m.bar([s * 0.78, -0.1, q], [s * 0.78, 0.64, q], 0.04, C.steel); m.round(0.24, 0.24, 0.02, 0, 0.26, -0.08, C.dark, 8); lean(m, [0.3, 0.16, 0.02], [0, 0.33, 0.18], C.mirror, { back: 0.4 }); rod(m, [0, 0, 0.72], [0, 0, 0.84], 0.07, accent); lean(m, [0.95, 0.09, 0.03], [0, 0, 0.82], C.wood, { tip: 0.6 + k }); for (const s of [-1, 1]) { rod(m, [s * 0.26, -0.42, 0.34], [s * 0.34, -0.42, 0.34], 0.13, C.dark, { sides: 8 }); m.bar([s * 0.12, -0.18, 0.34], [s * 0.28, -0.42, 0.34], 0.04, C.steel); m.at(s * 0.72, -0.05, 0.25, 0, () => m.sheet(starRing(0.16).map(([p, q]): Point => [p, q]), 0.0, accent)); m.at(s * 0.72, 0.69, 0.3, 0, () => m.sheet(starRing(0.17).map(([p, q]): Point => [p, q]), 0.0, accent)); }
    }); }
  },
  trucks: (b) => {
    const m = b.p.solid, { fine, accent } = b;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TURN, [x, , z] = spot(a, 3.42, 0), c = [MAIN, accent, SECOND, '#3f8a55'][k % 4]!; m.at(x, 0.5, z, a + Math.PI / 2, () => {
      m.box(0.72, 0.34, 1.5, 0, 0.22, 0, c); m.box(0.66, 0.24, 0.55, 0, 0.56, 0.44, c); m.box(0.72, 0.3, 0.1, 0, 0.56, -0.7, c); m.box(0.78, 0.12, 0.1, 0, 0.24, 0.78, C.steel);
      for (const s of [-1, 1]) for (const q of [-0.45, 0.45]) { rod(m, [s * 0.3, 0.2, q], [s * 0.46, 0.2, q], 0.23, C.dark, { sides: fine ? 10 : 6, cap: C.steel }); if (fine) lean(m, [0.2, 0.06, 0.56], [s * 0.42, 0.47, q], accent); }
      if (!fine) return;
      m.box(0.56, 0.02, 0.7, 0, 0.57, -0.2, C.dark); m.box(0.5, 0.12, 0.3, 0, 0.56, -0.38, C.cream); m.box(0.5, 0.34, 0.08, 0, 0.62, -0.58, C.cream); lean(m, [0.6, 0.26, 0.03], [0, 0.92, 0.2], C.mirror, { back: -0.35 }); m.round(0.13, 0.13, 0.03, 0, 0.84, 0.04, C.dark, 8); for (let q = 0; q < 4; q++) m.box(0.46, 0.03, 0.02, 0, 0.58 + q * 0.055, 0.72, C.steel); for (const s of [-1, 1]) { rod(m, [s * 0.24, 0.48, 0.74], [s * 0.24, 0.48, 0.8], 0.07, C.steel, { cap: C.bulb }); m.at(s * 0.365, 0.4, -0.05, (s * Math.PI) / 2, () => emblem(m, 'star', [0, 0, 0.01], 0.15, accent === c ? C.cream : accent, c)); } rod(m, [0.28, 0.7, 0.2], [0.28, 1.2, 0.16], 0.035, C.steel, { sides: 6 });
    }); }
  },
};

/** A blunt nose from one spot to another. */
function loft3(m: Model, [a, b]: readonly [Vec, Vec], wide: number, high: number, color: string): void { const q = (i: number, j: number): Vec => [a[0], a[1] + i * high, a[2] + j * wide]; for (const [s, t, u, v] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]] as const) { m.tri(q(s, t), q(u, v), b, color); m.tri(q(u, v), q(s, t), b, color); } }

/** Draws the part of a ride that stands still, plain or fine. Without a look of its own it takes the first paints. */
export function drawRideBase(p: Parts, kind: string, scale = 1, look?: Partial<Look>, { fine = false, worn = false, turn = 0 } = {}): void {
  const [main, second, accent] = LOOKS.themes[0] as [string, string, string], nth = look?.nth ?? 0;
  place(p, 0, 0, 0, 0, () => BASES[look?.form ?? kind]!({ p, main, second, accent, name: '', fine, worn, next: random(nth * 97 + 5), ...look }, { nth, turn }), scale);
}

/** Draws the still parts of all the rides in one of their two forms. The words on their signs come with the plain one only, since signs are a mesh of their own. */
export function drawRides(p: Parts, rides: readonly Ride[], worn = false, fine = false): void {
  const looks = looksOf(rides, worn), into = fine ? { ...p, signs: newParts().signs } : p;
  rides.forEach((r, i) => place(into, r.at[0], 0, r.at[1], r.turn, () => drawRideBase(into, r.kind, 1, looks[i], { fine, worn, turn: r.turn })));
}

/** The shape of a moving part, plain or fine. */
export function turner(kind: string, { fine = false, worn = false } = {}): Parts {
  const p = newParts();
  TURNERS[kind]!({ p, main: MAIN, second: SECOND, accent: C.gold, name: '', fine, worn, next: random(11) });
  return p;
}

/** One moving copy: what turns, where, its colours, and how far into its turn it starts, so that no two rides keep step. */
export interface Turner { kind: string; at: Point; turn: number; scale: number; share: number; main: string; second: string }

/** Every ride that moves, with the carousel by the food street among them. */
export function turnersOf(map: GroundsMap, rides: readonly Ride[]): Turner[] {
  const looks = looksOf(rides), moving = rides.flatMap((r, i): Turner[] => { const { form, main, second } = looks[i]!; return TURNERS[form] ? [{ kind: form, at: r.at, turn: r.turn, scale: 1, share: (i * 0.37) % 1, main, second }] : []; });
  const spots = [...map.landmarks, ...map.attractions].flatMap((s): Turner[] => (s.look === 'carousel' && s.at && !s.building ? [{ kind: 'carousel', at: s.at, turn: 0, scale: LANDMARK_CAROUSEL / 8, share: 0, main: '#c8402f', second: '#f6efdd' }] : []));
  return [...moving, ...spots];
}
