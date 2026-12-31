import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { lamps } from './canvas.ts';
import data from './games.json';
import { mixColors } from './ground.ts';
import { drawNumber } from './lots.ts';
import type { Point } from './map.ts';
import type { Model, Vec } from './model.ts';
import { flat, lean, oval, rod, slab, starRing } from './pieces.ts';
import { signFace } from './signs.ts';
import { ROW, column, counter, flip, hung, mats, nameBoard, ponyBoard, spread, tentTop, toy, wallOfToys } from './stalls.ts';

// The four games that the fair had first: the pony race, the duck pond, the star toss and the patch of prizes. They are built from the same parts as the four in stalls.ts and drawn to the same scale.
// The ponies on their board and the ducks on their water move, so play.ts draws them where stalls.ts tells (see playSpots).
// Each has a look of its own in games.json, and a second one for when the same game stands in another ride area.

/** The colours of one operator. Set picks the prizes. */
interface Paint { main: string; second: string; third: string; pale: string; set: number[] }

const C = data.colors, BLACK = '#000000', prize = (l: Paint, k: number): string => ROW.prizes[l.set[k % l.set.length]!]!;

/** A box round its own middle, without an underside. */
const box = (p: Parts, w: number, h: number, d: number, x: number, y: number, z: number, color: string, top = color): void => p.solid.box(w, h, d, x, y - h / 2, z, color, top);

/** A running pony cut from board, looking to +x, about one long. */
const PONY: Point[] = [[-0.36, 0.02], [-0.5, -0.3], [-0.42, -0.32], [-0.24, -0.06], [0.14, -0.07], [0.34, -0.3], [0.42, -0.26], [0.27, 0], [0.33, 0.14], [0.5, 0.2], [0.52, 0.29], [0.38, 0.4], [0.31, 0.47], [0.29, 0.39], [0.14, 0.2], [-0.24, 0.2], [-0.4, 0.15], [-0.56, 0.02], [-0.52, -0.02]];

/** A pony of our own on a wall that looks along +z, with a mane and a cloth on its back. */
export function pony(m: Model, x: number, y: number, z: number, size: number, color: string, cloth: string, back = false, mane = mixColors(color, '#fff4dc', 0.55)): void {
  const s = back ? -1 : 1, turned = (ring: readonly Point[]): Point[] => ring.map(([a, b]): Point => [a * s, b]);
  flat(m, turned(PONY), [x, y, z], color, size);
  flat(m, turned([[0.12, 0.2], [0.27, 0.42], [0.2, 0.42], [0.04, 0.24]]), [x, y, z + 0.006], mane, size);
  flat(m, turned([[-0.14, 0.06], [0.07, 0.06], [0.06, 0.215], [-0.13, 0.215]]), [x, y, z + 0.01], cloth, size);
}

/** The shade of a pony on the board behind it: its body and neck in a few corners, a little lower and to the side. */
export function ponyShade(m: Model, y: number, size: number): void { const [x, down, back] = P.shade.at as [number, number, number]; flat(m, P.shade.ring as unknown as Point[], [x, y + down, back], C.turfShade, size); }

/** The shade of a duck, flat on the water. It shows round the body, and is turned away from sight while the duck is tipped over. */
export function duckShade(m: Model): void { const { wide, long, sides, y } = D.shade; m.sheet(oval(0, 0.02, wide, long, sides), y, C.waterShade); }

/** A yellow duck that looks along +z: a boat of a body with its tail up, wings, a round head and a flat bill. One that can be lifted off the water has a pale mark, two feet and a flat bill on its underside, so that it reads as a duck from below too. */
export function duck(m: Model, size: number, body: string = C.duck, lifted = false): void {
  const s = size, from = m.colors.length;
  m.ball(0.2 * s, 0, 0.09 * s, 0, body, { tall: 0.72 });
  if (lifted) {
    // The mark is the lowest two faces of the body. The feet lie against its lower flanks, since that is what the camera sees of a duck on its side.
    const low = (i: number): number => m.points[i * 3 + 1]! + m.points[i * 3 + 4]! + m.points[i * 3 + 7]!, faces = Array.from({ length: (m.colors.length - from) / 3 }, (_, k) => from + k * 3), least = Math.min(...faces.map(low));
    for (const i of faces) if (low(i) < least + 0.02 * s) m.colors.fill(C.belly, i, i + 3);
    for (const e of [-1, 1]) { const a: Vec = [e * 0.14 * s, -0.035 * s, 0.04 * s], b: Vec = [e * 0.174 * s, 0.014 * s, -0.09 * s], c: Vec = [e * 0.09 * s, -0.065 * s, -0.12 * s]; if (e > 0) m.tri(a, c, b, C.beak); else m.tri(a, b, c, C.beak); }
  }
  m.tri([-0.1 * s, 0.12 * s, -0.12 * s], [0.1 * s, 0.12 * s, -0.12 * s], [0, 0.27 * s, -0.27 * s], body); m.tri([0.1 * s, 0.12 * s, -0.12 * s], [-0.1 * s, 0.12 * s, -0.12 * s], [0, 0.27 * s, -0.27 * s], body);
  m.ball(0.12 * s, 0, 0.31 * s, 0.11 * s, body);
  if (lifted) { const z = 0.2 * s, end = 0.335 * s, w = 0.065 * s, y = 0.3 * s, t = 0.03 * s; m.quad([-w, y + t, z], [-w * 0.6, y, end], [w * 0.6, y, end], [w, y + t, z], C.beak); m.quad([-w, y - t, z], [w, y - t, z], [w * 0.6, y, end], [-w * 0.6, y, end], C.beak); }
  else m.box(0.11 * s, 0.035 * s, 0.12 * s, 0, 0.28 * s, 0.26 * s, C.beak);
  if (lifted) for (const e of [-1, 1]) m.quad([(e * 0.07 - 0.02) * s, 0.335 * s, (0.232 - e * 0.012) * s], [(e * 0.07 + 0.02) * s, 0.335 * s, (0.232 + e * -0.012) * s], [(e * 0.07 + 0.02) * s, 0.38 * s, 0.205 * s], [(e * 0.07 - 0.02) * s, 0.38 * s, 0.205 * s], C.dark);
  else for (const e of [-1, 1]) m.box(0.025 * s, 0.035 * s, 0.025 * s, e * 0.07 * s, 0.34 * s, 0.205 * s, C.dark);
}

/** A hand net round the middle of its hoop, which lies flat: a rim, a dark bag under it that a yellow duck and its pale underside both stand out from, and a pole that rises toward +z. It is only ever seen from above, so the rim has no underside. */
export function net(m: Model, rim: string): void {
  const { r, deep, pole, steep } = D.net, n = 6, at = (i: number, k: number, y: number): Vec => [Math.sin(((i + 0.5) / n) * 2 * Math.PI) * k, y, Math.cos(((i + 0.5) / n) * 2 * Math.PI) * k];
  for (let i = 0; i < n; i++) {
    m.quad(at(i, r + 0.035, 0), at(i + 1, r + 0.035, 0), at(i + 1, r - 0.045, 0.03), at(i, r - 0.045, 0.03), rim);
    m.tri(at(i, r, 0), [0, -deep, 0], at(i + 1, r, 0), C.net); m.tri(at(i + 1, r, 0), [0, -deep, 0], at(i, r, 0), C.net);
  }
  m.bar([0, 0, r], [0, Math.sin(steep) * pole, r + Math.cos(steep) * pole], 0.06, rim);
}

/** The shell of a trailer that is open along its front: back, sides and a roof in stripes that hangs over a little, with the name on its back. The sides can be low from some way back on, up to where the counter stands, so that the game shows from beside it. */
function shell(p: Parts, l: Paint, words: string, half: number, front: number, back: number, high: number, low?: { from: number; to: number; high: number }): void {
  const w = half * 2, d = front + back, n = Math.round(w / 0.8), m = p.solid;
  box(p, w, high, 0.08, 0, high / 2, -back + 0.04, mixColors(l.main, BLACK, 0.15));
  for (const s of [-1, 1]) {
    for (const [z0, z1, y, n] of low ? [[-back, low.from, high, 3], [low.from, low.to, low.high, 2]] as const : [[-back, front, high, 4]] as const) {
      const d = z1 - z0;
      box(p, 0.09, y, d, s * (half - 0.045), y / 2, (z0 + z1) / 2, l.main);
      m.at(s * (half + 0.001), 0, (z0 + z1) / 2, (s * Math.PI) / 2, () => { for (let k = 0; k < n; k++) flat(m, [[-d / 2 + (d * k) / n, 0.06], [-d / 2 + (d * (k + 0.5)) / n, 0.06], [-d / 2 + (d * (k + 0.5)) / n, y - 0.05], [-d / 2 + (d * k) / n, y - 0.05]], [0, 0, 0.004], l.second); if (y === high) flat(m, starRing(0.5), [0, high * 0.55, 0.012], l.pale); });
    }
  }
  m.box(w + 0.06, 0.1, d + 0.08, 0, high - 0.02, (front - back) / 2, l.second, l.pale);
  for (let k = 0; k < n; k++) m.sheet([[-half + (w * k) / n, -back], [-half + (w * (k + 0.5)) / n, -back], [-half + (w * (k + 0.5)) / n, front], [-half + (w * k) / n, front]], high + 0.09, l.main);
  place(p, 0, 0, -back - 0.004, Math.PI, () => { for (const y of [0.35, high - 0.3]) flat(m, [[-half, y], [half, y], [half, y + 0.16], [-half, y + 0.16]], [0, 0, 0.004], l.second); signFace(p, words, { wide: Math.min(4, w * 0.7), high: 0.9, y: 1.4, z: 0.01, ink: l.pale, ground: mixColors(l.main, BLACK, 0.3), edge: l.second, lines: 1 }); });
}

/** Pennants on poles along the edge of a roof. */
function flags(p: Parts, l: Paint, xs: readonly number[], y: number, z: number): void {
  xs.forEach((x, k) => { p.solid.bar([x, y, z], [x, y + 0.95, z], 0.04, '#e6e2d6'); for (const [a, b] of [[0.95, 0.55], [0.55, 0.95]] as const) p.solid.tri([x, y + a, z], [x, y + b, z], [x + 0.55, y + 0.75, z], [l.third, l.second, l.pale][k % 3]!); });
}

const { pony: P, duck: D, star: S, patch: G } = data;

const DRAW: Record<string, (p: Parts, words: string, l: Paint) => void> = {
  // A long trailer. Players on stools roll balls up a ramp, and seven ponies run along a sloping board of turf just behind the counter.
  'pony-dash': (p, words, l) => {
    const { half: h, front: f, back: b, roof: y, lanes } = P, [z, low] = P.board as [number, number, number], m = p.solid, w = h * 2, inner = w - 0.5, { left: x0, right: x1, lane, at } = ponyBoard(), O = P.open, e = f - O.roof;
    // The roof ends over the board and the sides are low beside it, so that all lanes show from above and from the side.
    shell(p, l, words, h, e, b, y, { from: O.from, to: f - 0.1, high: O.side });
    // The board stands nearly upright, on a base of its own.
    box(p, inner, low, 0.5, 0, low / 2, z + 0.1, l.main); { const [bx, by, bz] = at(0, (lanes * lane) / 2, -0.035); lean(m, [inner + 0.1, lanes * lane + 0.08, 0.06], [bx, by, bz], l.second, { back: -P.lean }); }
    m.at(0, 0, 0, 0, () => {
      const sheet = (x0: number, x1: number, v0: number, v1: number, lift: number, color: string): void => m.quad(at(x0, v0, lift), at(x1, v0, lift), at(x1, v1, lift), at(x0, v1, lift), color);
      for (let k = 0; k < lanes; k++) sheet(x0, x1, k * lane, (k + 1) * lane, 0, k % 2 ? C.turf : C.turfDark);
      for (let k = 0; k <= lanes; k++) sheet(x0, x1, k * lane - 0.012, k * lane + 0.012, 0.02, '#fbf7ea');
      for (let k = 0; k < lanes * 2; k++) for (const c of [0, 1]) sheet(x1 - 0.62 + c * 0.09, x1 - 0.53 + c * 0.09, (k * lane) / 2, ((k + 1) * lane) / 2, 0.024, (k + c) % 2 ? C.dark : '#fbf7ea');
      // The number of each lane at its start.
      for (let k = 0; k < lanes; k++) { const [nx, nv, nq] = at(x0 + 0.2, (k + 0.5) * lane, 0.06); drawNumber(p, k + 1, nx, nv, nq, 0.24, 0.15); }
    });
    // Prizes behind the board, and lamps under the roof.
    wallOfToys(p, -h + 0.2, h - 0.2, y - 1.3, 2, z - 0.62, l.set, 1.05, 2); box(p, inner, 1.1, 0.04, 0, y - 0.9, z - 0.68, mixColors(l.main, BLACK, 0.4));
    counter(p, -h, h, f, 'stripes', [l.third, l.pale, l.main], 0.42, l.second);
    spread(-h + 0.2, h - 0.75, lanes).forEach((x, k) => {
      lean(m, [0.5, 0.05, 0.46], [x, 1.07, f - 0.3], l.pale, { back: 0.16 });
      for (const [u, v] of [[-0.12, 0], [0.12, 0], [0, 0.1]] as const) flat(m, oval(0, 0, 0.05, 0.05, 6), [x + u, 1.13 + v * 0.3, f - 0.22 - v * 0.9], C.dark);
      m.ball(0.06, x + 0.18, 1.1, f - 0.08, prize(l, k)); drawNumber(p, k + 1, x, 0.58, f + 0.02, 0.34, 0.25);
      m.round(0.16, 0.05, 0.05, x, 0, f + 0.72, C.steel, 7); m.round(0.045, 0.045, 0.46, x, 0.03, f + 0.72, C.steel, 5); m.round(0.19, 0.19, 0.09, x, 0.48, f + 0.72, l.third, 9); m.round(0.2, 0.2, 0.03, x, 0.5, f + 0.72, l.second, 9);
    });
    mats(p, -h + 0.05, h - 0.05, f + 0.1, f + 1.12);
    // The awning is short and lifted steeply, for the same reason.
    flip(p, -h, h, y - 0.05, e + 0.04, O.out, O.rise, l.third, l.pale, true);
    for (let k = 0; k < 14; k += 2) { const a = -h + (w * k) / 14; m.quad([a, y - 0.045 + O.rise, e + 0.04 + O.out], [a + w / 14, y - 0.045 + O.rise, e + 0.04 + O.out], [a + w / 14, y - 0.044, e + 0.04], [a, y - 0.044, e + 0.04], l.pale); }
    // Prizes sit on the edge of the roof and sit in pairs at both ends of the counter, where they hide nothing of the race.
    for (const s of [-1, 1]) spread(s < 0 ? -h + 0.1 : h - 1.8, s < 0 ? -h + 1.8 : h - 0.1, 4).forEach((x, k) => toy(p, x, y + 0.32, e - 0.12, k + 1, prize(l, s > 0 ? k : k + 2), 1.08));
    for (const s of [-1, 1]) {
      // The post stands behind the end of the board, where the high side wall stops, and an arm from it holds the front edge of the roof. Nothing then stands between the ponies and a camera at the side.
      box(p, 0.1, y, 0.1, s * (h - 0.05), y / 2, O.from + 0.02, l.second); m.bar([s * (h - 0.05), y - 0.62, O.from + 0.05], [s * (h - 0.05), y - 0.05, e], 0.07, l.second); column(p, s * (h - 0.12), 1.25, f - 0.1, 2, s > 0 ? 0 : 3, l.set); }
    // The sign, with a pony running at either end of it.
    nameBoard(p, words, 4.6, 1.05, 0, y + 0.32, e - 0.14, l.main, l.second, l.third);
    for (const s of [-1, 1]) { p.solid.bar([s * 1.7, y + 0.4, e - 0.2], [s * 1.7, y + 0.1, e - 0.94], 0.07, C.metal); box(p, 0.08, 0.5, 0.08, s * 3.3, y + 0.3, e - 0.18, C.metal); slab(m, oval(0, 0, 0.98, 0.62, 14), 0.05, [s * 3.3, y + 0.95, e - 0.14], l.second); slab(m, oval(0, 0, 0.9, 0.54, 14), 0.07, [s * 3.3, y + 0.95, e - 0.14], l.pale); for (const e of [1, -1]) place(p, s * 3.3, y + 0.95, e - 0.14 + e * 0.04, e > 0 ? 0 : Math.PI, () => pony(m, 0, -0.05, 0.01, 1.3, C.ponies[s > 0 ? 1 : 0]!, l.third, s * e > 0)); }
    flags(p, l, [-h + 0.2, -2.45, 2.35, h - 0.75], y + 0.08, e - 0.44);
    p.glow.box(w - 0.8, 0.05, 0.1, 0, y - 0.14, 0.1, C.light);
  },
  // A trailer round a long tank. Ducks float in it, nets on poles lean against its side, and prizes fill the wall behind.
  'duck-pond': (p, words, l) => {
    const { half: h, front: f, back: b, roof: y } = D, [t0, t1, wl] = D.tank as [number, number, number], m = p.solid, w = h * 2;
    shell(p, l, words, h, f - 0.25, b, y);
    // The tank: blue sides, water with paler streaks, and a round rail along the rim.
    box(p, w - 0.1, wl - 0.02, t1 - t0, 0, wl / 2 - 0.01, (t0 + t1) / 2, l.main, C.water);
    for (let k = 0; k < 12; k++) { const x = -h + 0.35 + ((k * 2.61) % (w - 1.2)), z = t0 + 0.16 + ((k * 0.37) % (t1 - t0 - 0.3)); m.sheet([[x, z], [x + 0.22, z - 0.03], [x + 0.6, z], [x + 0.24, z + 0.035]], wl - 0.01, C.waterLight); }
    for (const z of [t0, t1]) rod(m, [-h + 0.02, wl + 0.02, z], [h - 0.02, wl + 0.02, z], 0.075, l.second, { sides: 6 });
    counter(p, -h, h, t1 + 0.1, 'drops', [l.second, l.pale, l.third, C.waterLight], 0.44, l.main);
    // Nets stand on the counter at one end, clear of the water.
    for (let k = 0; k < 4; k++) { const x = h - 0.5 - k * 0.34; m.bar([x, 1.02, t1 + 0.1], [x - 0.1, 2.1, t1 - 0.14], 0.035, C.wood); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI, c = ((i + 1) / 6) * 2 * Math.PI, q = (r: number): Vec => [x - 0.11 + Math.cos(r) * 0.14, 2.23 + Math.sin(r) * 0.14, t1 - 0.16]; m.bar(q(a), q(c), 0.03, l.third); } }
    // The wall of prizes just behind the tank, on two steps.
    box(p, w - 0.2, y - 0.9, 0.05, 0, 0.9 + (y - 0.9) / 2, -0.5, mixColors(l.main, BLACK, 0.35));
    box(p, w - 0.2, 0.16, 0.5, 0, wl + 0.12, t0 - 0.32, l.third, l.pale); wallOfToys(p, -h + 0.2, h - 0.2, 1.42, 4, -0.44, l.set, 1.1, 2);
    for (const s of [-1, 1]) { box(p, 0.14, y, 0.14, s * (h - 0.07), y / 2, f - 0.3, l.second); column(p, s * (h - 0.12), 1.35, f - 0.1, 4, s > 0 ? 1 : 4, l.set); }
    flip(p, -h, h, y - 0.05, f - 0.28, 0.5, 0.24, l.second, l.pale, true);
    for (let k = 0; k < 12; k += 2) { const a = -h + (w * k) / 12; m.quad([a, y + 0.195, f + 0.22], [a + w / 12, y + 0.195, f + 0.22], [a + w / 12, y - 0.044, f - 0.28], [a, y - 0.044, f - 0.28], l.main); }
    hung(p, -h + 0.3, h - 0.3, 10, y - 0.42, f - 0.02, l.set, 1.08);
    // Waves along the foot of the sign, and a large duck sitting on the roof at each end.
    nameBoard(p, words, 4.2, 1, 0, y + 0.36, f - 0.5, l.third, l.pale, l.second);
    for (let k = 0; k < 11; k++) slab(m, oval(0, 0, 0.27, 0.2, 9), 0.06, [-2.1 + k * 0.42, y + 0.2, f - 0.38 + (k % 2) * 0.03], k % 2 ? C.water : C.waterLight);
    for (const s of [-1, 1]) { p.solid.bar([s * 1.6, y + 0.4, f - 0.56], [s * 1.6, y + 0.1, f - 1.3], 0.07, C.metal); m.round(0.5, 0.44, 0.16, s * 2.9, y + 0.08, f - 0.75, l.third, 10); m.at(s * 2.9, y + 0.3, f - 0.75, s * -0.35, () => duck(m, 2.5)); }
    p.glow.box(w - 0.6, 0.05, 0.1, 0, y - 0.24, 0.1, C.light);
  },
  // A square stall open on all four sides under a peak in stripes. Stars and dishes stand on a stepped table in the middle.
  'star-toss': (p, words, l) => {
    const { half: h, eave: y, peak, dishes } = S, m = p.solid, w = h * 2;
    for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) { box(p, 0.13, y, 0.13, x * (h - 0.07), y / 2, z * (h - 0.07), l.pale); for (let k = 0; k < 4; k++) box(p, 0.15, 0.16, 0.15, x * (h - 0.07), 1.25 + k * 0.4, z * (h - 0.07), l.second); }
    // The table in the middle: three steps, dishes with coins of light in them, and a star on a pole.
    for (const [r, v, c] of [[1.22, 0.7, l.main], [0.86, 0.95, l.second], [0.5, 1.2, l.third]] as const) { m.round(r, r, v, 0, 0, 0, c, 10); m.round(r + 0.05, r + 0.05, 0.05, 0, v, 0, l.pale, 10); }
    for (let k = 0; k < dishes; k++) { const a = (k / dishes) * 2 * Math.PI, r = 1.03, x = Math.sin(a) * r, z = Math.cos(a) * r; m.round(0.07, 0.16, 0.07, x, 0.75, z, C.glass, 7); if (k % 2) m.at(Math.sin(a) * 0.7, 1, Math.cos(a) * 0.7, a, () => slab(m, starRing(0.17), 0.06, [0, 0.17, 0], prize(l, k))); }
    m.bar([0, 1.25, 0], [0, 1.7, 0], 0.05, C.steel); for (const a of [0, Math.PI / 2]) m.at(0, 0, 0, a, () => slab(m, starRing(0.34), 0.07, [0, 1.95, 0], l.second));
    // A ring of boards round the foot of the peak, with the name on all four.
    tentTop(p, w + 0.1, w + 0.1, y + 0.86, peak, [l.main, l.second], 6, 0, 0, l.third);
    for (let s = 0; s < 4; s++) place(p, 0, 0, 0, (s * Math.PI) / 2, () => {
      const z = h + 0.02;
      counter(p, -h, h, h, s % 2 ? 'blocks' : 'stripes', [l.main, l.second, l.pale], s % 2 ? w / 6 : 0.36, l.second);
      for (const [x, v] of [[-1.35, 0.44], [0, 0.5], [1.35, 0.44]] as const) flat(m, starRing(0.24), [x, v, h + 0.012], l.pale);
      box(p, w + 0.1, 0.78, 0.07, 0, y + 0.46, z, s % 2 ? l.third : l.main); for (const v of [0.08, 0.86]) box(p, w + 0.14, 0.07, 0.11, 0, y + v, z, l.second);
      signFace(p, words, { wide: w - 1.1, high: 0.66, y: y + 0.13, z: z + 0.045, ink: s % 2 ? l.pale : l.second, ground: s % 2 ? l.third : l.main, lines: 1 });
      for (const e of [-1, 1]) flat(m, starRing(0.24), [e * (h - 0.3), y + 0.46, z + 0.05], l.pale);
      // A star lies on each slope of the tent, and bulbs run over each opening.
      m.at(0, y + 1.7, h * 0.72 - 0.16, 0, () => { const at = ([a, c]: Point): Vec => [a, c * 0.72 + 0.03, -c * 0.62 + 0.03], ring = starRing(0.34); ring.forEach((q, i) => m.tri([0, 0.03, 0.03], at(ring[(i + 1) % 10]!), at(q), l.pale)); });
      for (let k = 0; k <= 10; k++) p.glow.box(0.07, 0.07, 0.07, -h + (w * k) / 10, y + 0.94, z + 0.03, C.bulb);
      hung(p, -h + 0.25, h - 0.25, 6, y - 0.34, h - 0.05, l.set.map((_, i) => l.set[(i + s) % l.set.length]!), 1.1);
      for (const x of [-1.5, 1.45]) { box(p, 0.3, 0.1, 0.22, x, 1.07, h - 0.16, l.third); for (let k = 0; k < 3; k++) m.ball(0.06, x - 0.08 + k * 0.08, 1.15, h - 0.16, l.pale); }
    });
    lamps(p, [-h, y - 0.05, -h], [h, y - 0.05, h], 7, 0.18, C.bulb, C.dark); lamps(p, [h, y - 0.05, -h], [-h, y - 0.05, h], 7, 0.18, C.bulb, C.dark);
  },
  // A stall that is filled with prizes from the ground to the roof. Players pull a peg from the board along the counter, and its colour tells what they win.
  'prize-patch': (p, words, l) => {
    const { half: h, front: f, back: b, roof: y, steps, pegs } = G, m = p.solid, w = h * 2;
    shell(p, l, words, h, f - 0.05, b, y);
    for (let r = 0; r < steps; r++) {
      const v = 0.95 + r * 0.52, z = 0.62 - r * 0.46;
      box(p, w - 0.2, v, 0.46, 0, v / 2, z, r % 2 ? l.main : C.wood, C.woodDark); box(p, w - 0.2, 0.09, 0.03, 0, v - 0.03, z + 0.24, l.second);
      spread(-h + 0.15, h - 0.15, 8 - r).forEach((x, k) => toy(p, x, v + 0.24, z, k + r, prize(l, k + r * 2), 1.18));
    }
    wallOfToys(p, -h + 0.2, h - 0.2, 2.45, 2, -0.62, l.set, 1.05, 2);
    // The board of pegs, like rows of plants in a bed.
    counter(p, -h, h, f, 'blocks', [l.main, l.second, l.third], 0.5, l.second);
    lean(m, [w - 0.4, 0.05, 0.5], [0, 1.07, f - 0.2], C.woodDark, { back: 0.3 });
    for (let k = 0; k < pegs * 2; k++) { const x = -h + 0.35 + ((w - 0.7) * ((k % pegs) + (k < pegs ? 0.25 : 0.7))) / pegs, up = k < pegs ? 0 : 1, v = 1.05 + up * 0.075, z = f - 0.08 - up * 0.23; m.bar([x, v, z], [x, v + 0.17, z], 0.025, '#fbf7ea'); box(p, 0.075, 0.075, 0.075, x, v + 0.19, z, [C.turf, C.turf, l.third, l.main, C.turf][k % 5]!); }
    for (const s of [-1, 1]) { box(p, 0.15, y, 0.15, s * (h - 0.08), y / 2, f - 0.02, l.pale); column(p, s * (h - 0.1), 1.35, f + 0.14, 4, s > 0 ? 2 : 0, l.set); }
    flip(p, -h, h, y - 0.05, f - 0.06, 0.55, 0.24, l.main, l.pale, true);
    for (let k = 0; k < 10; k += 2) { const a = -h + (w * k) / 10; m.quad([a, y + 0.195, f + 0.49], [a + w / 10, y + 0.195, f + 0.49], [a + w / 10, y - 0.044, f - 0.06], [a, y - 0.044, f - 0.06], l.second); }
    hung(p, -h + 0.25, h - 0.25, 8, y - 0.42, f + 0.2, l.set, 1.12);
    // Two crates with the largest prizes stand before it.
    for (const x of [-1.75, 0.3]) { box(p, 0.86, 0.34, 0.5, x, 0.17, f + 0.42, C.wood, C.woodDark); for (const v of [0.08, 0.25]) box(p, 0.9, 0.05, 0.53, x, v, f + 0.42, C.woodDark); for (const e of [-0.2, 0.22]) toy(p, x + e, 0.58, f + 0.42, e > 0 ? 1 : 0, prize(l, x > 0 ? 2 + Math.round(e * 5) : 4), 1.5); }
    nameBoard(p, words, 3.6, 1.05, 0, y + 0.3, f - 0.3, l.main, l.second, l.third);
    for (const s of [-1, 1]) { p.solid.bar([s * 1.3, y + 0.4, f - 0.36], [s * 1.3, y + 0.1, f - 1.1], 0.07, C.metal); m.at(s * 2.22, y + 0.12, f - 0.42, 0, () => { m.bar([0, 0, 0], [0, 0.7, 0], 0.07, C.turf); for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * Math.PI; slab(m, oval(Math.cos(a) * 0.2, 0.86 + Math.sin(a) * 0.2, 0.15, 0.15, 7), 0.07, [0, 0, 0], k % 2 ? l.pale : l.second); } slab(m, oval(0, 0.86, 0.13, 0.13, 8), 0.12, [0, 0, 0], l.third); }); }
    p.glow.box(w - 0.6, 0.05, 0.1, 0, y - 0.24, 0.5, C.light);
  },
};

/** The colours of the ponies of a stall, body and cloth, by how many of its kind stand before it in the fair. */
export function ponyColors(many: number): [string, string][] { const looks = data.looks['pony-dash'], l = looks[many % looks.length]!; return P.runs.map((_, k) => [C.ponies[k % C.ponies.length]!, prize(l, k)]); }

/** The four games, each drawn to the scale of the others. They take the name to write on them and how many of their kind stand before them in the fair, which picks their colours. */
export const FIRST_GAMES: Readonly<Record<string, (p: Parts, words: string, many?: number) => void>> = Object.fromEntries(Object.entries(DRAW).map(([kind, draw]) => [kind, (p: Parts, words: string, many = 0): void => { const looks = (data.looks as Record<string, Paint[]>)[kind]!; place(p, 0, 0, 0, 0, () => draw(p, words, looks[many % looks.length]!), ROW.scale); }]));
