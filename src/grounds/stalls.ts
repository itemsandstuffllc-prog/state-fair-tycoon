import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import first from './games.json';
import { mixColors } from './ground.ts';
import type { Point } from './map.ts';
import { thin } from './model.ts';
import type { Vec } from './model.ts';
import { drawNumber } from './lots.ts';
import { flat, lean, oval, rod, slab, starRing } from './pieces.ts';
import { random } from './shapes.ts';
import { bothSides, signFace } from './signs.ts';
import data from './stalls.json';

// The four game stalls of one operator, in one set of colours: the balloon game, the bottle game, the water gun race and the trailer of three games.
// They are drawn a little larger than life by one scale, round their own middle with the counter toward +z. What moves on them is only told here (see playSpots) and drawn in play.ts.

/** The measures, colours and times of the four new game stalls. They live in stalls.json. */
export const ROW = data;

const C = data.row, SET = [C.pink, C.yellow, C.blue, C.orange, C.cream];

/** A box round its own middle, without an underside. */
const box = (p: Parts, w: number, h: number, d: number, x: number, y: number, z: number, color: string): void => p.solid.box(w, h, d, x, y - h / 2, z, color);

/** Where a stall's moving parts are when nothing happens, in the stall's own metres before its scale. */
export interface PlaySpots {
  /** Balloons that burst and are blown up again, with the way they look. */
  balloons: { at: Vec; turn: number; color: number }[];
  /** Stacks of five bottles: the middle of each one's foot. */
  stacks: Vec[];
  /** Pegs that rings land on. */
  pegs: Vec[];
  /** The lanes of a water race: where the marker starts, and the gun and the target of its jet. */
  lanes: { marker: Vec; gun: Vec; target: Vec }[];
  /** The lanes of a pony race: where each pony starts, where the winner's race ends, where it rests while motion is off, and the number of its player's place on the front of the counter. */
  ponies: { start: Vec; finish: Vec; rest: Vec; place: Vec }[];
  /** Ducks on the water as they rest while motion is off. A few are pale. */
  ducks: { at: Vec; turn: number; pale: boolean }[];
  /** Where whoever plays each game stands: balloons, bottles, rings. Things are thrown from there. */
  from: { balloons: Vec[]; bottles: Vec[]; rings: Vec[] };
}

/** One board of balloons: its left end, how wide it is, its depth, and a turn about the stall's middle for a board that looks to the side. */
interface Board { x: number; wide: number; z: number; turn: number; about: Vec }

/** Every balloon of a board. The loose ones burst during play, the others stay where they are. */
function boardSpots(b: Board, seed: number): { at: Vec; turn: number; color: number; loose: boolean }[] {
  const { step, rows, low, loose, colors } = data.balloon, n = Math.floor((b.wide - 0.12) / step), next = random(seed), c = Math.cos(b.turn), s = Math.sin(b.turn);
  return Array.from({ length: rows * n }, (_, i) => {
    const row = Math.floor(i / n), x = b.x + b.wide / 2 + ((i % n) - (n - 1) / 2) * step + (row % 2 ? 0.05 : -0.05), y = low + step * 0.88 * (row + 0.5), z = b.z + 0.06;
    return { at: [b.about[0] + x * c + z * s, y, b.about[2] - x * s + z * c] as Vec, turn: b.turn, color: Math.floor(next() * colors.length), loose: (i * 5 + row) % (loose * 2) === 3 };
  });
}

const BALLOONS = data.balloons, BOTTLES = data.bottles, WATER = data.water, THREE = data.three;

/** The boards of a stall. */
function boardsOf(kind: string): Board[] {
  if (kind === 'balloons') { const { half: h, deep: d } = BALLOONS, x = h - d; return [{ x: -h + 0.12, wide: x + h - 0.16, z: x + 0.02, turn: 0, about: [0, 0, 0] }, { x: -x + 0.04, wide: h + x - 0.16, z: 0.02, turn: Math.PI / 2, about: [x, 0, 0] }]; }
  if (kind === 'three-games') { const [a, b] = bay(0); return [{ x: a + 0.12, wide: b - a - 0.24, z: THREE.wall + 0.02, turn: 0, about: [0, 0, 0] }]; }
  return [];
}

/** The left and right ends of one of the three bays of the long trailer. */
function bay(k: number): [number, number] { const { half: h, end } = THREE, x = -h + end + 0.06, w = (h * 2 - end - 0.12) / 3; return [x + w * k, x + w * (k + 1)]; }

/** The middles of a row of so many between two ends. */
export const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);

/** The sloping board that the ponies run on: its left and right ends, how far apart its lanes are, and the point some way along it, up its slope and out from it. */
export function ponyBoard(): { left: number; right: number; lane: number; at: (u: number, v: number, lift: number) => Vec } {
  const { half, lanes, lean: tip } = first.pony, [z, low, high] = first.pony.board as [number, number, number], right = half - 0.25;
  return { left: -right, right, lane: ((high - low) * 1.25) / lanes, at: (u, v, lift) => [u, low + v * Math.cos(tip) + lift * Math.sin(tip), z + 0.3 - v * Math.sin(tip) + lift * Math.cos(tip)] };
}

/** What the pony race is seen under: the front edge of the roof, and the outer edge of the awning lifted from it. Each is how far out it is, and how high its underside. */
export function ponyAwning(): { edge: readonly [number, number]; tip: readonly [number, number] } { const { front, roof, open: { roof: back, out, rise } } = first.pony, z = front - back; return { edge: [z + 0.04, roof - 0.1], tip: [z + 0.04 + out + 0.03, roof - 0.05 + rise - 0.09] }; }

/** The open water of the duck pond: half its length, and where it ends at the back and at the front. The rails and the shelf of the counter reach over the rest of the tank. */
export function trough(): { half: number; back: number; front: number } { const [t0, t1] = first.duck.tank as [number, number, number]; return { half: first.duck.half - 0.09, back: t0 + 0.075, front: t1 - 0.23 }; }

/** Where a stall's moving parts rest. A stall of a kind without any gets empty lists. */
export function playSpots(kind: string): PlaySpots {
  const spots: PlaySpots = { balloons: boardsOf(kind).flatMap((b, i) => boardSpots(b, 71 + i).filter((q) => q.loose)), stacks: [], pegs: [], lanes: [], ponies: [], ducks: [], from: { balloons: [], bottles: [], rings: [] } };
  if (kind === 'balloons') { const { half: h } = BALLOONS; spots.from.balloons = [[-0.9, 1.35, h + 0.3], [0.7, 1.35, h + 0.3], [h + 0.3, 1.35, 0.4]]; }
  if (kind === 'bottles') { const { half: h, front, shelf, stacks } = BOTTLES; spots.stacks = spread(-h + 0.2, h - 0.2, stacks).map((x): Vec => [x, 0.61, shelf]); spots.from.bottles = [-1.8, -0.4, 1.5].map((x): Vec => [x, 1.4, front + 0.3]); }
  if (kind === 'water-race') {
    const { half: h, front: f, lanes, target: t, low } = WATER;
    spots.lanes = spread(-h + 0.35, h - 0.35, lanes).map((x) => ({ marker: [x, low, t - 0.1] as Vec, gun: [x, 1.18, f - 0.42] as Vec, target: [x, 0.88, t + 0.03] as Vec }));
  }
  if (kind === 'pony-dash') {
    const { left, right, lane, at } = ponyBoard(), { runs, ends, half, front } = first.pony, [a, b] = ends as [number, number], places = spread(-half + 0.2, half - 0.75, runs.length);
    spots.ponies = runs.map((run, k) => { const on = (share: number): Vec => at(left + a + (right - left - a - b) * share, (k + 0.45) * lane, 0.05); return { start: on(0), finish: on(1), rest: on(run), place: [places[k]!, 0.58, front + 0.013] }; });
  }
  if (kind === 'duck-pond') {
    const { half: h, ducks, tank, rest } = first.duck, [z, step, over] = rest as [number, number, number];
    spots.ducks = spread(-h + 0.45, h - 0.45, ducks).map((x, i) => ({ at: [x, tank[2]! - 0.02, z + ((i * step) % over)], turn: 1.57 + ((i % 5) - 2) * 0.35, pale: i % 6 === 4 }));
  }
  if (kind === 'three-games') {
    const { wall, front, stacks, pegs } = THREE, mid = (k: number): number => { const [a, b] = bay(k); return (a + b) / 2; };
    spots.stacks = spread(bay(1)[0] + 0.1, bay(1)[1] - 0.1, stacks).map((x): Vec => [x, 0.61, wall - 0.02]);
    spots.pegs = Array.from({ length: pegs }, (_, k): Vec => { const a = (k * Math.PI) / 3 + 0.5, u = k ? Math.cos(a) * 0.72 : 0, v = k ? Math.sin(a) * 0.34 : 0; return [mid(2) + u, 0.75 - v * 0.45, wall - 0.02 + v]; });
    spots.from = { balloons: [[mid(0), 1.35, front + 0.3]], bottles: [[mid(1), 1.4, front + 0.3]], rings: [[mid(2) - 0.4, 1.3, front + 0.3], [mid(2) + 0.5, 1.3, front + 0.3]] };
  }
  return spots;
}

/** A plain round soft toy: a ball with a paler belly and two ears of one of three kinds. No known character. It looks along +z. */
export function toy(p: Parts, x: number, y: number, z: number, k: number, color: string, size = 1): void {
  const m = p.solid, s = size, pale = mixColors(color, '#fff8ea', 0.6);
  m.ball(0.19 * s, x, y, z, color);
  for (const e of [-1, 1]) flat(m, k % 3 === 0 ? oval(0, 0, 0.07 * s, 0.07 * s, 5) : k % 3 === 1 ? [[-0.035 * s, -0.05 * s], [0.035 * s, -0.05 * s], [0.03 * s, 0.17 * s], [-0.03 * s, 0.17 * s]] : [[-0.07 * s, -0.04 * s], [0.07 * s, -0.04 * s], [e * 0.03 * s, 0.13 * s]], [x + e * 0.11 * s, y + 0.18 * s, z + 0.04 * s], k % 3 === 1 ? pale : color);
  flat(m, oval(0, 0, 0.09 * s, 0.08 * s, 5), [x, y - 0.05 * s, z + 0.19 * s], pale);
  for (const e of [-1, 1]) flat(m, [[-0.02 * s, -0.025 * s], [0.02 * s, -0.025 * s], [0.02 * s, 0.025 * s], [-0.02 * s, 0.025 * s]], [x + e * 0.065 * s, y + 0.06 * s, z + 0.185 * s], '#2a2326');
}

/** Toys hung on a wire grid in upright blocks of one colour each. */
export function wallOfToys(p: Parts, x0: number, x1: number, y0: number, rows: number, z: number, set: readonly number[], size = 1.05, block = 2): void {
  const n = Math.max(1, Math.floor((x1 - x0) / (0.4 * size))), step = (x1 - x0) / n, high = rows * 0.42 * size;
  for (let r = 0; r <= rows; r++) box(p, x1 - x0, 0.025, 0.025, (x0 + x1) / 2, y0 - 0.2 * size + (high * r) / rows, z, C.grid);
  for (let c = 0; c < n; c++) for (let r = 0; r < rows; r++) { const b = Math.floor(c / block); toy(p, x0 + step * (c + 0.5), y0 + r * 0.42 * size, z + 0.16, b, data.prizes[set[b % set.length]!]!, size); }
}

/** Toys in a column down a post. */
export function column(p: Parts, x: number, y: number, z: number, n: number, first: number, set: readonly number[], size = 1.1): void { for (let k = 0; k < n; k++) toy(p, x, y + k * 0.4 * size, z, first + (k >> 1), data.prizes[set[(first + (k >> 1)) % set.length]!]!, size); }

/** Toys in a row that hang from an edge. */
export function hung(p: Parts, x0: number, x1: number, n: number, y: number, z: number, set: readonly number[], size = 1.08): void { spread(x0, x1, n).forEach((x, k) => { box(p, 0.03, 0.16, 0.03, x, y + 0.3 * size, z - 0.03, C.metal); toy(p, x, y, z, k + (k >> 2), data.prizes[set[(k >> 1) % set.length]!]!, size); }); }

/** A tent top in stripes from the edge of a roof up to a point. It hangs in a curve, and a plain band runs round its edge. */
export function tentTop(p: Parts, w: number, d: number, low: number, high: number, colors: readonly string[], n: number, x: number, z: number, band: string): void {
  const m = p.solid, mid = low + (high - low) * 0.33, corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const, peak: Vec = [x, high, z];
  let k = 0;
  corners.forEach(([a, b], side) => {
    const [c, e] = corners[(side + 1) % 4]!, parts = side % 2 ? Math.max(2, Math.round((n * d) / w)) : n, at = (t: number, r: number, y: number): Vec => [x + ((a + (c - a) * t) * w * r) / 2, y, z + ((b + (e - b) * t) * d * r) / 2];
    for (let i = 0; i < parts; i++, k++) { const s = i / parts, t = (i + 1) / parts, color = thin(colors[k % colors.length]!); m.quad(at(s, 1, low), at(t, 1, low), at(t, 0.52, mid), at(s, 0.52, mid), color); m.tri(at(s, 0.52, mid), at(t, 0.52, mid), peak, color); }
  });
  for (const s of [-1, 1]) { box(p, w + 0.04, 0.26, 0.05, x, low - 0.11, z + (s * d) / 2, band); box(p, 0.05, 0.26, d + 0.04, x + (s * w) / 2, low - 0.11, z, band); }
  // A small pennant at the top.
  m.bar([x, high - 0.05, z], [x, high + 0.75, z], 0.04, '#e6e2d6');
  for (const [i, j] of [[0, 1], [1, 0]] as const) { const q: Vec[] = [[x, high + 0.75, z], [x, high + 0.4, z]]; m.tri(q[i]!, q[j]!, [x + 0.55, high + 0.58, z], band); }
}

/** A side of the stall lifted up as an awning, with rows of small lamps on its underside if it has any. */
export function flip(p: Parts, x0: number, x1: number, y: number, z: number, out: number, rise: number, top: string, under: string, lamps: boolean): void {
  const w = x1 - x0, m = (x0 + x1) / 2;
  p.solid.quad([x0, y + rise, z + out], [x1, y + rise, z + out], [x1, y, z], [x0, y, z], top);
  p.solid.quad([x0, y - 0.05, z], [x1, y - 0.05, z], [x1, y + rise - 0.05, z + out], [x0, y + rise - 0.05, z + out], under);
  box(p, w + 0.04, 0.14, 0.05, m, y + rise - 0.02, z + out, '#e9e4d6');
  for (const s of [-1, 1]) p.solid.bar([m + s * (w / 2 - 0.05), y - 0.5, z], [m + s * (w / 2 - 0.05), y + rise * 0.75, z + out * 0.75], 0.04, C.metal);
  if (lamps) { const n = Math.round(w / 0.36); for (let k = 0; k <= n; k++) p.glow.box(0.07, 0.07, 0.05, x0 + (w * k) / n, y + rise - 0.05, z + out + 0.04, C.bulb); } else p.glow.box(w - 0.3, 0.04, 0.06, m, y + rise * 0.6 - 0.1, z + out * 0.6, C.light);
}

/** The waist-high counter with a printed cloth round its foot and a scalloped edge. */
export function counter(p: Parts, x0: number, x1: number, z: number, kind: 'blocks' | 'stripes' | 'spots' | 'drops', colors: readonly string[], step: number, top: string): void {
  const w = x1 - x0, m = (x0 + x1) / 2, n = Math.max(1, Math.round(w / step)), u = w / n, [a, b, c, d] = colors as [string, string, string, string];
  box(p, w, 0.94, 0.24, m, 0.47, z - 0.13, b);
  for (let k = 0; k < n; k++) {
    const x = x0 + u * (k + 0.5);
    if (kind === 'blocks' || kind === 'stripes') flat(p.solid, [[-u / 2, 0.04], [u / 2, 0.04], [u / 2, 0.92], [-u / 2, 0.92]], [x, 0, z + 0.005], [a, b, c][k % 3]!);
    else if (kind === 'spots') flat(p.solid, oval(0, 0, 0.17, 0.18, 9), [x, 0.45 + (k % 2 ? 0.1 : -0.1), z + 0.008], [a, c, d][k % 3]!);
    else flat(p.solid, [[0, 0.36], [-0.12, 0.05], [-0.16, -0.08], [-0.1, -0.2], [0, -0.24], [0.1, -0.2], [0.16, -0.08], [0.12, 0.05]], [x, 0.45, z + 0.008], k % 2 ? a : c);
  }
  // The scallops along its top.
  const s = Math.round(w / 0.36), q = w / s;
  box(p, w, 0.07, 0.03, m, 0.9, z + 0.008, a);
  for (let k = 0; k < s; k++) flat(p.solid, [[-q / 2, 0], [-q * 0.32, -0.1], [0, -0.14], [q * 0.32, -0.1], [q / 2, 0]], [x0 + q * (k + 0.5), 0.88, z + 0.026], a);
  box(p, w + 0.06, 0.08, 0.42, m, 0.98, z - 0.12, top);
}

/** A board of balloons in tight rows, without the ones that burst. */
function balloonBoard(p: Parts, b: Board, seed: number, frame: string): void {
  const { rows, step, low, size, colors } = data.balloon, high = rows * step * 0.88;
  place(p, b.about[0], 0, b.about[2], b.turn, () => {
    const m = b.x + b.wide / 2;
    box(p, b.wide, high + 0.14, 0.05, m, low + high / 2, b.z, C.board);
    for (const s of [-1, 1]) { box(p, b.wide + 0.08, 0.07, 0.1, m, low + high / 2 + s * (high / 2 + 0.09), b.z, frame); box(p, 0.07, high + 0.24, 0.1, m + s * (b.wide / 2 + 0.02), low + high / 2, b.z, frame); }
    // Cards along the foot that mark the prize sizes.
    spread(b.x + 0.1, b.x + b.wide - 0.1, Math.round(b.wide / 0.45)).forEach((x, k) => flat(p.solid, [[0, -0.09], [0.09, 0], [0, 0.09], [-0.09, 0]], [x, low - 0.19, b.z + 0.02], k % 2 ? C.yellow : C.cream));
  });
  for (const q of boardSpots(b, seed)) if (!q.loose) p.solid.ball(size, q.at[0], q.at[1], q.at[2], colors[q.color]!, { tall: 1.1 });
}

/** The shelf of the bottle game: small stands on it, a shiny ribbed wall behind and a coloured band along its front. The bottles move, so play.ts draws them. */
function bottleShelf(p: Parts, x0: number, x1: number, z: number, n: number): void {
  const w = x1 - x0, m = (x0 + x1) / 2;
  box(p, w, 0.44, 0.62, m, 0.22, z - 0.05, C.wood);
  box(p, w + 0.04, 0.06, 0.7, m, 0.45, z - 0.04, '#a9703f');
  box(p, w, 0.28, 0.03, m, 0.26, z + 0.28, C.yellow);
  for (let k = 0; k < Math.round(w / 0.55); k++) flat(p.solid, starRing(0.1), [x0 + (w * (k + 0.5)) / Math.round(w / 0.55), 0.26, z + 0.3], k % 2 ? C.pink : C.orange);
  for (let k = 0; k < 9; k++) lean(p.solid, [w, 0.124, 0.01], [m, 0.54 + k * 0.12, z - 0.36], k % 2 ? '#f2f6f8' : '#a9b6be', { back: k % 2 ? -0.25 : 0.25 });
  spread(x0, x1, n).forEach((x, k) => box(p, 0.5, 0.14, 0.26, x, 0.54, z, k % 2 ? C.blue : C.orange));
}

/** The name of a stall in a panel with a shaped top, the same on both faces. */
export function nameBoard(p: Parts, words: string, wide: number, high: number, x: number, y: number, z: number, ground: string, ink: string, edge: string): void {
  slab(p.solid, [[-wide / 2 - 0.07, -0.07], [wide / 2 + 0.07, -0.07], [wide / 2 + 0.07, high], [wide * 0.3, high + 0.1], [0, high + 0.24], [-wide * 0.3, high + 0.1], [-wide / 2 - 0.07, high]], 0.1, [x, y, z], edge);
  bothSides(p, words, { wide, high, x, y, z, off: 0.07, ink, ground, edge, lines: 1 });
}

/** Rubber mats in two colours along the front. */
export function mats(p: Parts, x0: number, x1: number, z0: number, z1: number): void { const n = Math.round((x1 - x0) / 0.8), u = (x1 - x0) / n; for (let k = 0; k < n; k++) p.solid.sheet([[x0 + u * k + 0.01, z0], [x0 + u * (k + 1) - 0.01, z0], [x0 + u * (k + 1) - 0.01, z1], [x0 + u * k + 0.01, z1]] as Point[], 0.04, k % 2 ? C.orange : C.yellow); }

/** One function for each of the four stalls. Each takes the name to write on it. */
const DRAW: Record<string, (p: Parts, words: string) => void> = {
  // A square stall open on two sides under a striped peak. A board of balloons stands close behind each counter.
  balloons: (p, words) => {
    const { half: h, deep: d, eave: y, peak } = BALLOONS, x = h - d, dark = mixColors(C.pink, '#000000', 0.45), [first, second] = boardsOf('balloons') as [Board, Board], whole = h * 2;
    box(p, x + h - 0.04, 3.1, x + h - 0.04, (x - h) / 2, 1.55, (x - h) / 2, dark);
    balloonBoard(p, first, 71, C.yellow); balloonBoard(p, second, 72, C.yellow);
    wallOfToys(p, -h + 0.1, x - 0.05, 2.25, 2, x + 0.02, [0, 2, 1, 4]);
    place(p, x, 0, 0, Math.PI / 2, () => wallOfToys(p, -x + 0.05, h - 0.1, 2.25, 2, 0.02, [2, 4, 0, 1]));
    counter(p, -h, h, h, 'spots', [C.pink, C.cream, C.blue, C.orange], 0.46, C.blue);
    place(p, h, 0, 0, Math.PI / 2, () => counter(p, -h, h, 0, 'spots', [C.pink, C.cream, C.blue, C.orange], 0.46, C.blue));
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1]] as const) box(p, 0.12, y, 0.12, a * (h - 0.06), y / 2, b * (h - 0.06), C.cream);
    // The two closed sides in wide stripes.
    for (const turn of [Math.PI, -Math.PI / 2]) place(p, 0, 0, 0, turn, () => { for (let k = 0; k < 6; k++) flat(p.solid, [[0, 0.05], [whole / 6, 0.05], [whole / 6, 3.2], [0, 3.2]], [-h + (whole * k) / 6, 0, h + 0.01], k % 2 ? C.yellow : C.pink); });
    // A ring of boards round the foot of the peak, with the name on all four, and a row of bulbs over the open sides.
    tentTop(p, whole + 0.1, whole + 0.1, y + 0.98, peak, [C.pink, C.blue, C.cream], 6, 0, 0, C.pink);
    for (let s = 0; s < 4; s++) place(p, 0, 0, 0, (s * Math.PI) / 2, () => {
      const z = h + 0.03;
      box(p, whole + 0.12, 0.86, 0.08, 0, y + 0.52, z, s % 2 ? C.yellow : C.pink);
      for (const v of [0.1, 0.94]) box(p, whole + 0.18, 0.08, 0.13, 0, y + v, z, s % 2 ? C.pink : C.yellow);
      signFace(p, words, { wide: whole - 0.3, high: 0.74, y: y + 0.15, z: z + 0.05, ink: s % 2 ? C.edge : C.cream, ground: s % 2 ? C.yellow : C.pink, lines: 1 });
      if (s < 2) for (let k = 0; k <= 12; k++) p.glow.box(0.08, 0.08, 0.08, -h + (whole * k) / 12, y + 1.02, z + 0.04, C.bulb);
    });
    flip(p, -h, h + 0.3, y - 0.08, h, 0.44, 0.28, C.pink, C.cream, true);
    place(p, 0, 0, 0, Math.PI / 2, () => flip(p, -h - 0.3, h, y - 0.08, h, 0.44, 0.28, C.blue, C.cream, true));
    for (const [turn, set] of [[0, [0, 1, 2, 4]], [Math.PI / 2, [2, 0, 4, 1]]] as const) place(p, 0, 0, 0, turn, () => { hung(p, -h + 0.05, h - 0.05, 8, y - 0.2, h + 0.4, set, 1.15); });
    column(p, h + 0.06, 1.35, h + 0.1, 4, 1, [0, 4, 2]); column(p, -h + 0.02, 1.35, h + 0.12, 4, 2, [1, 0, 2]);
    place(p, 0, 0, 0, Math.PI / 2, () => column(p, h - 0.02, 1.35, h + 0.12, 4, 3, [2, 1, 4]));
  },
  // A wide, deep stall under two peaks, open across its whole front. The bottles stand on a shelf well back from the counter.
  bottles: (p, words) => {
    const { half: h, front: f, back: b, eave: y, peak, shelf, stacks } = BOTTLES, deep = f + b, mid = (f - b) / 2, set = [C.orange, C.yellow, C.blue];
    for (const s of [-1, 1]) tentTop(p, h + 0.12, deep + 0.1, y, peak, [C.orange, C.yellow, C.blue, C.yellow], 6, (s * h) / 2, mid, C.orange);
    for (const x of [-h, 0, h]) for (const z of [f, -b]) p.solid.round(0.05, 0.05, y, x, 0, z, C.steel, 6);
    box(p, h * 2, 2.96, 0.06, 0, 1.48, -b, C.blue);
    place(p, 0, 0, -b - 0.035, Math.PI, () => { for (let k = 0; k < 6; k++) flat(p.solid, [[0, 0.02], [h / 3, 0.02], [h / 3, 2.96], [0, 2.96]], [-h + (h * k) / 3, 0, 0.005], set[k % 3]!); signFace(p, words, { wide: 4, high: 0.85, y: 1.6, z: 0.02, ink: C.cream, ground: C.navy, edge: C.cream, lines: 1 }); });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const last = k === 3; box(p, 0.06, last ? 1 : 2.96, deep / 4, s * h, last ? 0.5 : 1.48, -b + (deep * (k + 0.5)) / 4, set[k % 3]!); }
    bottleShelf(p, -h + 0.2, h - 0.2, shelf, stacks);
    box(p, h * 2 - 0.12, 1.75, 0.06, 0, 2.4, shelf - 0.42, mixColors(C.pink, '#000000', 0.4));
    wallOfToys(p, -h + 0.2, h - 0.2, 1.9, 4, shelf - 0.38, [1, 2, 0, 3, 5], 1.08, 3);
    counter(p, -h, h, f, 'blocks', [C.orange, C.yellow, C.blue], h / 3, C.orange);
    hung(p, -h + 0.2, h - 0.2, 11, y - 0.46, f + 0.1, [1, 2, 0, 4]);
    for (const s of [-1, 1]) column(p, s * (h + 0.02), 1.35, f + 0.12, 4, s > 0 ? 1 : 4, [0, 1, 2]);
    for (const s of [-1, 1]) box(p, 0.08, 0.9, 0.08, s * 1.3, y + 0.3, f + 0.05, C.metal);
    nameBoard(p, words, 3.8, 0.8, 0, y + 0.2, f + 0.14, C.yellow, '#c23328', C.pink);
    p.solid.round(0.16, 0.22, 0.24, 1.05, 1.02, f - 0.16, C.pink, 8);
    for (let k = 0; k < 4; k++) p.solid.ball(0.085, 1.05 + Math.cos(k * 1.6) * 0.1, 1.28 + (k % 2) * 0.05, f - 0.16 + Math.sin(k * 1.6) * 0.1, '#fbf7ea');
    p.glow.box(h * 2 - 0.5, 0.05, 0.1, 0, 3.2, 0.8, C.light);
  },
  // A wide trailer with ten numbered places in a row: a stool, a gun on a swivel, a target and a pole that a marker climbs.
  'water-race': (p, words) => {
    const { half: h, front: f, back: b, roof: y, target: t, pole } = WATER, w = h * 2 - 0.2, { lanes } = playSpots('water-race');
    box(p, w, y, 0.1, 0, y / 2, -b + 0.05, C.blue);
    for (const s of [-1, 1]) box(p, 0.1, y, f + b, s * (w / 2 - 0.05), y / 2, 0, C.blue);
    p.solid.box(w + 0.1, 0.1, f + b + 0.1, 0, y - 0.02, 0, C.cream, C.cream);
    for (let k = 0; k < 11; k++) p.solid.sheet([[-w / 2 + (w * k) / 11, -b], [-w / 2 + (w * (k + 0.5)) / 11, -b], [-w / 2 + (w * (k + 0.5)) / 11, f - 0.3], [-w / 2 + (w * k) / 11, f - 0.3]] as Point[], y + 0.09, C.blue);
    place(p, 0, 0, -b - 0.01, Math.PI, () => signFace(p, words, { wide: 4.4, high: 1, y: 1.6, z: 0, ink: C.cream, ground: C.navy, edge: C.yellow, lines: 1 }));
    // Targets on a low wall just behind the counter, with a pole over each.
    box(p, w - 0.3, 1.44, 0.2, 0, 0.72, t - 0.1, C.yellow);
    box(p, w - 0.24, 0.07, 0.34, 0, 1.47, t - 0.12, C.blue);
    lanes.forEach(({ marker: [x] }, k) => {
      flat(p.solid, starRing(0.27, 9, 0.72), [x, 0.88, t + 0.006], k % 2 ? C.navy : '#2f86c8'); flat(p.solid, oval(0, 0, 0.14, 0.14, 10), [x, 0.88, t + 0.012], '#fdfcf7'); flat(p.solid, oval(0, 0, 0.065, 0.065, 8), [x, 0.88, t + 0.018], '#e8332f');
      drawNumber(p, k + 1, x, 1.29, t + 0.012, 0.3, 0.22);
      box(p, 0.05, pole, 0.05, x, 1.5 + pole / 2, t - 0.12, C.cream); box(p, 0.16, 0.07, 0.08, x, 1.52 + pole, t - 0.12, C.orange);
      // The gun and the stool of this place, and its number again on the band overhead.
      box(p, 0.06, 0.16, 0.06, x, 1.08, f - 0.24, C.steel); lean(p.solid, [0.08, 0.1, 0.3], [x, 1.2, f - 0.28], C.navy, { back: 0.12 });
      p.solid.round(0.05, 0.05, 0.36, x, 0.02, f + 0.75, C.steel, 5); p.solid.round(0.19, 0.19, 0.09, x, 0.36, f + 0.75, '#2b79b5', 8);
      drawNumber(p, k + 1, x, y - 0.06, f + 0.05, 0.44, 0.32);
    });
    wallOfToys(p, -w / 2 + 0.3, w / 2 - 0.3, 1.75, 4, -b + 0.16, [0, 1, 2, 3, 4, 5, 6], 1.1, 1);
    for (const s of [-1, 1]) { box(p, 0.2, y, 0.16, s * (h - 0.08), y / 2, f - 0.05, C.cream); column(p, s * (h - 0.08), 1.35, f + 0.1, 5, s > 0 ? 0 : 3, [1, 5, 3, 2, 0]); }
    counter(p, -w / 2, w / 2, f - 0.05, 'drops', [C.blue, C.cream, C.orange, C.pink], (h * 2 - 0.7) / 20, C.navy);
    rod(p.solid, [-w / 2, 0.98, f + 0.08], [w / 2, 0.98, f + 0.08], 0.1, '#2b79b5', { sides: 6 });
    mats(p, -w / 2, w / 2, f + 0.12, f + 1.1);
    // The numbered band along the edge of the roof, the sign above it, and a slanted panel at each end.
    box(p, w, 0.42, 0.12, 0, y - 0.06, f - 0.02, C.navy); box(p, w + 0.1, 0.07, 0.22, 0, y + 0.18, f - 0.02, C.yellow);
    const high = 1.1, wide = 6.2;
    for (const s of [-1, 1]) p.solid.bar([s * wide * 0.34, y + 0.6, f - 0.16], [s * wide * 0.34, y + 0.05, f - 0.8], 0.08, C.metal);
    p.solid.box(wide + 0.2, high + 0.16, 0.1, 0, y + 0.22, f - 0.12, C.yellow);
    bothSides(p, words, { wide, high, y: y + 0.3, z: f - 0.12, off: 0.06, ink: C.yellow, ground: '#1b7f8b', edge: C.blue, lines: 1 });
    for (const s of [-1, 1]) place(p, s * (wide / 2 + 0.66), 0, f + 0.06, -s * 0.5, () => { p.solid.box(1.04, 1.16, 0.08, 0, y + 0.24, 0, C.orange); p.solid.at(0, y + 0.82, 0.05, 0, () => { flat(p.solid, starRing(0.5, 8, 0.6), [0, 0, 0], C.yellow); flat(p.solid, [[0, 0.32], [-0.13, 0], [-0.17, -0.14], [-0.1, -0.26], [0.1, -0.26], [0.17, -0.14], [0.13, 0]], [0, 0, 0.01], '#2f86c8'); }); });
    p.glow.box(w - 0.6, 0.05, 0.1, 0, y - 0.24, 0.35, C.light);
  },
  // One long trailer with three games in bays, a sign wall along its whole roof and one end closed by a large picture.
  'three-games': (p, words) => {
    const { half: h, front: f, back: b, roof: y, wall: z, end, stacks } = THREE, all = h * 2, mid = (k: number): number => { const [a, c] = bay(k); return (a + c) / 2; }, w = bay(0)[1] - bay(0)[0], set = [C.orange, C.yellow, C.blue], x0 = bay(0)[0];
    box(p, all - 0.06, y, z - 0.45 + b, 0, y / 2, (z - 0.45 - b) / 2, '#234a72');
    p.solid.box(all + 0.1, 0.12, f + b + 0.1, 0, y - 0.01, -0.02, C.blue, C.cream);
    for (const s of [-1, 1]) box(p, 0.1, y, f + b, s * (h - 0.05), y / 2, 0, C.orange);
    place(p, 0, 0, -b, Math.PI, () => { for (let k = 0; k < 9; k++) flat(p.solid, [[0, 0.04], [all / 9, 0.04], [all / 9, y - 0.04], [0, y - 0.04]], [-h + (all * k) / 9, 0, 0.012], set[k % 3]!); signFace(p, words, { wide: 5, high: 1, y: 1.5, z: 0.03, ink: C.cream, ground: C.navy, edge: C.cream, lines: 1 }); });
    // The closed end: our own round chick in a party hat.
    box(p, end, y - 0.95, 0.12, -h + end / 2, 0.95 + (y - 0.95) / 2, f - 0.08, C.blue); box(p, end, y, 0.08, -h + end / 2, y / 2, z - 0.4, C.navy); box(p, 0.08, y, 1.1, -h + end, y / 2, f - 0.56, C.pink);
    p.solid.at(-h + end / 2, 2.1, f - 0.015, 0, () => {
      const m = p.solid;
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, c = Math.cos(a) * 0.82, s = Math.sin(a) * 0.82; flat(m, [[0, 0], [c - s * 0.2, s + c * 0.2], [c + s * 0.2, s - c * 0.2]], [0, 0, 0.004], C.yellow); }
      for (const s of [-1, 1]) flat(m, oval(s * 0.5, -0.1, 0.13, 0.26, 8), [0, 0, 0.008], '#f3a93a');
      flat(m, oval(0, -0.1, 0.52, 0.5, 14), [0, 0, 0.012], '#ffc93a'); flat(m, oval(0, -0.26, 0.29, 0.28, 10), [0, 0, 0.016], '#fff0b0');
      for (const s of [-1, 1]) { flat(m, oval(s * 0.19, 0.06, 0.09, 0.1, 8), [0, 0, 0.02], '#ffffff'); flat(m, oval(s * 0.17, 0.05, 0.045, 0.06, 6), [0, 0, 0.024], '#2a2326'); }
      flat(m, [[-0.1, -0.03], [0.1, -0.03], [0, -0.16]], [0, 0, 0.026], C.orange); flat(m, [[-0.27, 0.33], [0.27, 0.33], [0.05, 0.86]], [0, 0, 0.028], C.pink); flat(m, oval(0.05, 0.88, 0.07, 0.07, 6), [0, 0, 0.032], C.cream);
      for (const [u, c] of [[-0.55, C.pink], [0, C.cream], [0.55, C.pink]] as const) flat(m, starRing(0.16), [u, -0.86, 0.03], c);
    });
    // Bay by bay: balloons, bottles, and a sloping table with pegs to ring.
    box(p, w, y, 0.06, mid(0), y / 2, z - 0.05, '#7a2b57'); balloonBoard(p, boardsOf('three-games')[0]!, 71, C.yellow); wallOfToys(p, bay(0)[0] + 0.12, bay(0)[1] - 0.12, 2.25, 2, z + 0.02, [0, 1, 2]);
    bottleShelf(p, bay(1)[0] + 0.1, bay(1)[1] - 0.1, z - 0.02, stacks); box(p, w, 1.6, 0.06, mid(1), 2.45, z - 0.42, mixColors(C.orange, '#000000', 0.3)); wallOfToys(p, bay(1)[0] + 0.12, bay(1)[1] - 0.12, 1.95, 3, z - 0.38, [2, 0, 1]);
    box(p, w, y, 0.06, mid(2), y / 2, z - 0.42, C.plum); box(p, w - 0.12, 0.5, 1, mid(2), 0.25, z - 0.02, C.wood); lean(p.solid, [w - 0.1, 0.05, 1.12], [mid(2), 0.72, z - 0.02], '#5b46a0', { back: 0.42 }); wallOfToys(p, bay(2)[0] + 0.12, bay(2)[1] - 0.12, 1.8, 3, z - 0.38, [1, 2, 0, 4]);
    playSpots('three-games').pegs.forEach(([x, v, q], k) => { p.solid.round(0.05, 0.035, 0.28, x, v, q, '#fdfcf7', 6); p.solid.ball(0.055, x, v + 0.3, q, set[k % 3]!); });
    for (const k of [1, 2]) { const x = bay(k)[0]; box(p, 0.09, y - 0.95, 0.1, x, 0.95 + (y - 0.95) / 2, f - 0.12, C.cream); box(p, 0.05, 1.2, 0.9, x, 0.6, f - 0.6, C.orange); column(p, x, 1.5, f + 0.04, 3, k * 2, [0, 1]); }
    column(p, h - 0.08, 1.35, f + 0.1, 4, 3, [2, 1, 0]);
    counter(p, -h, h, f + 0.03, 'stripes', [C.orange, C.yellow, C.blue], 0.36, C.orange);
    flip(p, x0, h, y - 0.06, f - 0.1, 0.45, 0.26, C.blue, C.cream, false);
    hung(p, x0 + 0.05, h - 0.05, 14, y - 0.12, f + 0.36, [0, 1, 2, 4, 3]);
    // The sign wall with a row of flags on top.
    const high = 1.3, low = y + 0.16;
    for (let k = 0; k < 5; k++) p.solid.bar([-h + 0.6 + (k * (all - 1.2)) / 4, low + 0.7, f - 0.4], [-h + 0.6 + (k * (all - 1.2)) / 4, y + 0.1, f - 1.2], 0.06, C.metal);
    p.solid.box(all + 0.06, high + 0.14, 0.12, 0, low - 0.07, f - 0.35, C.orange);
    for (const s of [0, Math.PI]) place(p, 0, 0, f - 0.35, s, () => { flat(p.solid, [[-h + 0.05, low], [h - 0.05, low], [h - 0.05, low + high], [-h + 0.05, low + high]], [0, 0, 0.066], '#a9e5ea'); for (let k = 0; k < 6; k++) flat(p.solid, starRing(0.34), [(k < 3 ? -1 : 1) * (h - 0.55 - (k % 3) * 0.75), low + high * (k % 3 === 1 ? 0.62 : 0.4), 0.072], SET[k % 4]!); signFace(p, words, { wide: all - 4.8, high: high - 0.1, y: low + 0.05, z: 0.075, ink: '#d8322f', ground: C.yellow, edge: '#d8322f', lines: 1 }); });
    for (let k = 0; k < 8; k++) { const x = -h + 0.4 + (k * (all - 0.8)) / 7; box(p, 0.04, 1.15, 0.04, x, low + high + 0.55, f - 0.41, '#e6e2d6'); for (let j = 0; j < 3; j++) box(p, 0.3 - (j === 2 ? 0.08 : 0), 0.3, 0.03, x + 0.17 - (j === 2 ? 0.04 : 0), low + high + 0.4 + j * 0.29, f - 0.41, [C.pink, C.yellow, C.blue][(j + k) % 3]!); }
    // A machine for tickets beyond the end.
    box(p, 0.42, 1.25, 0.4, -h - 0.38, 0.63, f - 0.35, '#7a4cc4'); box(p, 0.46, 0.26, 0.44, -h - 0.38, 1.36, f - 0.35, C.yellow); p.glow.box(0.24, 0.2, 0.02, -h - 0.38, 0.92, f - 0.14, '#bfe6ea');
  },
};

/** The four stalls, drawn to their scale and moved so that each stands in the middle of its ground. */
export const STALLS: Record<string, (p: Parts, words: string) => void> = Object.fromEntries(Object.entries(DRAW).map(([kind, draw]) => [kind, (p: Parts, words: string): void => { const [x, z] = shiftOf(kind); place(p, x, 0, z, 0, () => draw(p, words), data.scale); }]));

/** How far a stall is moved from the middle of its ground, in metres. */
export function shiftOf(kind: string): Point { return (data.shift as unknown as Record<string, Point>)[kind] ?? [0, 0]; }
