import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import data from './games.json';
import type { Copy } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import type { Vec } from './model.ts';
import { cornersOf, edgesOf, patchFree } from './pens.ts';
import { inside, nearestOn, pointAlong, turnTo } from './shapes.ts';
import type { Taken } from './shapes.ts';
import { bothSides } from './signs.ts';
import { STALLS } from './stalls.ts';
import { STYLE } from './style.ts';

/** A game stall: which design it is, the ride area it belongs to, where it stands and which way its counter looks. */
export interface Stall extends Copy { kind: string; area: string }

/** The measures and colours of the game stalls. They live in games.json. */
export const GAMES = data;

/** How much ground a design covers. */
export const stallSize = (kind: string): { wide: number; deep: number } => (data.sizes as Record<string, { wide: number; deep: number }>)[kind]!;

/** The ground that a stall takes, from its middle: how wide it is, how far it reaches back, and how far out to where its players stand. An awning may reach over them. */
export function stallGround(kind: string): { wide: number; back: number; front: number } { const { wide, deep, front } = stallSize(kind) as { wide: number; deep: number; front?: number }; return { wide, back: -deep / 2, front: front ?? deep / 2 }; }

/** The designs that stand in a ride area, in the order in which they take the best places. */
export const lotsIn = (area: string): readonly string[] => { const lots = data.place.lots as Record<string, string[]>; return lots[area] ?? lots.other!; };

/** Puts a few game stalls along the edge of each ride area, with their counters toward the nearest path, on ground that nothing else has. Marks them as taken. */
export function placeStalls(map: GroundsMap, taken: Taken): Stall[] {
  const { apart, insets, front, step } = data.place;
  return map.rideAreas.flatMap((area) => {
    const mine: Stall[] = [];
    for (const kind of lotsIn(area.id)) {
      const { wide, deep } = stallSize(kind);
      let best: Stall | null = null, least = Infinity;
      // Where stands already line the edge, a stall goes into a second row behind them.
      for (const inset of insets) if (!best) for (const e of edgesOf(area.polygon)) for (let s = wide / 2 + 1; s < e.long - wide / 2; s += step) {
        const { at } = pointAlong([e.a, e.b], s), off = inset + deep / 2, p: Point = [at[0] - e.out[0] * off, at[1] - e.out[1] * off], way = map.walkways.map((w) => nearestOn(p, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a));
        // The path has to be out past the counter, not behind the stall or far off to one side.
        if (way.distance >= least || (way.at[0] - p[0]) * e.out[0] + (way.at[1] - p[1]) * e.out[1] < way.distance * 0.5 || mine.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < apart)) continue;
        // Room to stand in front of the counter counts as part of the stall.
        const ground = { x: p[0] + (e.out[0] * front) / 2, z: p[1] + (e.out[1] * front) / 2, turn: turnTo(e.out), wide, deep: deep + front };
        if (!cornersOf({ ...ground, x: p[0], z: p[1], deep }).every((q) => inside(q, area.polygon)) || !patchFree(ground, map, taken, STYLE.widths.path / 2)) continue;
        least = way.distance;
        best = { kind, area: area.id, x: p[0], z: p[1], turn: turnTo(e.out) };
      }
      if (!best) continue;
      mine.push(best);
      taken.area(cornersOf({ ...best, wide, deep }), front);
    }
    return mine;
  });
}

const C = data.colors;

/** A stuffed toy: a round body, a round head and two ears. */
function toy(p: Parts, x: number, y: number, z: number, size: number, color: string): void {
  p.solid.ball(size * 0.5, x, y + size * 0.5, z, color, { tall: 1.1 });
  p.solid.ball(size * 0.36, x, y + size * 1.2, z + size * 0.06, color);
  for (const s of [-1, 1]) p.solid.box(size * 0.2, size * 0.22, size * 0.14, x + s * size * 0.27, y + size * 1.42, z, color);
}

/** A row of toys, each in the next colour. */
function toys(p: Parts, n: number, wide: number, y: number, z: number, size: number, first = 0): void { for (let i = 0; i < n; i++) toy(p, (wide * (i + 0.5)) / n - wide / 2, y, z, size, C.plush[(i * 3 + first) % C.plush.length]!); }

/** An awning in stripes that slopes out and down from a wall. */
function awning(p: Parts, wide: number, y: number, z: number, out: number, drop: number, stripes: readonly string[]): void {
  const n = Math.round(wide / 0.75), w = wide / n;
  for (let i = 0; i < n; i++) {
    const a = i * w - wide / 2, c = stripes[i % stripes.length]!, low = y - drop;
    p.solid.quad([a, low, z + out], [a + w, low, z + out], [a + w, y, z], [a, y, z], c);
    p.solid.quad([a, low - 0.3, z + out], [a + w, low - 0.3, z + out], [a + w, low, z + out], [a, low, z + out], c);
  }
}

/** A long body open at the front: back and side walls, a striped skirt with a shelf on it unless the stall has something else there, a lit inside and a roof that slopes to the back. */
function body(p: Parts, wide: number, deep: number, high: number, wall: string, trim: string, roof: string, skirt: readonly string[], shelf = true): void {
  const w = wide / 2, d = deep / 2, n = Math.round(wide / 0.9), s = wide / n;
  p.solid.box(wide, high, 0.2, 0, 0, -d + 0.1, wall);
  for (const x of [-w + 0.1, w - 0.1]) p.solid.box(0.2, high, deep, x, 0, 0, wall);
  p.solid.box(wide - 0.4, 0.95, 0.5, 0, 0, d - 0.3, wall);
  for (let i = 0; i < n; i++) p.solid.box(s, 0.75, 0.06, (i + 0.5) * s - w, 0.08, d - 0.02, skirt[i % skirt.length]!);
  if (shelf) p.solid.box(wide + 0.1, 0.14, 0.9, 0, 0.95, d - 0.25, trim);
  p.solid.sheet([[-w, -d], [w, -d], [w, d], [-w, d]], 0.05, C.floor);
  p.glass.box(wide - 0.5, high - 1.3, 0.05, 0, 1.1, -d + 0.24, C.warm);
  const o = 0.2, a: Vec = [-w - o, high + 0.35, d + o], b: Vec = [w + o, high + 0.35, d + o], c: Vec = [w + o, high, -d - o], e: Vec = [-w - o, high, -d - o], drop = (v: Vec): Vec => [v[0], v[1] - 0.22, v[2]];
  p.solid.quad(a, b, c, e, roof);
  for (const [i, j] of [[a, b], [b, c], [c, e], [e, a]] as const) p.solid.quad(drop(i), drop(j), j, i, trim);
}

/** The stall's painted board, standing on its roof. */
function board(p: Parts, words: string, wide: number, high: number, y: number, z: number, ground: string, ink: string): void {
  for (const x of [-wide / 3, wide / 3]) p.solid.box(0.16, 0.5, 0.16, x, y - 0.4, z, C.dark);
  p.solid.box(wide, high, 0.2, 0, y, z, ground, ink);
  bothSides(p, words, { wide: wide - 0.1, high: high - 0.1, y: y + 0.05, z, off: 0.12, ink, ground, edge: ink, lines: 2 });
}

/** A small running pony, side on. */
function pony(p: Parts, x: number, y: number, z: number, color: string): void {
  p.solid.box(0.62, 0.26, 0.14, x, y + 0.3, z, color);
  p.solid.bar([x + 0.25, y + 0.45, z], [x + 0.45, y + 0.78, z], 0.15, color);
  p.solid.box(0.3, 0.14, 0.13, x + 0.55, y + 0.7, z, color);
  for (const [a, b] of [[-0.25, -0.42], [-0.2, -0.02], [0.2, 0.05], [0.26, 0.46]] as const) p.solid.bar([x + a, y + 0.34, z], [x + b, y, z], 0.08, color);
  p.solid.bar([x - 0.3, y + 0.5, z], [x - 0.52, y + 0.34, z], 0.08, C.cream);
}

/** One function for each design, drawn round its own middle with its counter toward +z. */
const DESIGNS: Record<string, (p: Parts, words: string) => void> = {
  // A long race trailer: a stool for each of seven players, a pony for each on the back wall, and prizes over the counter.
  'pony-dash': (p, words) => {
    body(p, 11.4, 3.8, 3.3, C.blue, C.gold, C.blue, [C.red, C.blue, C.cream, C.blue]);
    awning(p, 11.4, 3.6, 1.95, 0.55, 0.4, [C.red, C.cream]);
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 1.5;
      p.solid.round(0.2, 0.08, 0.6, x, 0, 2.75, '#9aa0a5', 6); p.solid.round(0.34, 0.34, 0.14, x, 0.6, 2.75, C.red, 8);
      pony(p, x + ((i * 5) % 4) * 0.12 - 0.2, 1.3, -1.45, C.ponies[i % C.ponies.length]!);
    }
    toys(p, 11, 10.8, 1.1, 1.85, 0.7);
    board(p, words, 7.4, 1.9, 3.9, 0.3, C.blue, C.gold);
    for (const s of [-1, 1]) for (const f of [0.2, -0.2]) p.solid.at(s * 4.6, 3.75, 0.3 + f, 0, () => pony(p, 0, 0, 0, C.ponies[1]!), 1.6);
  },
  // A square stall under a peaked top in stripes, with prizes hanging on all four sides.
  'star-toss': (p, words) => {
    const w = 2.7, eave = 2.7, peak = 4.9, n = 6;
    for (const x of [-w, w]) for (const z of [-w, w]) p.solid.box(0.2, eave, 0.2, x, 0, z, C.gold);
    for (let k = 0; k < 4; k++) place(p, 0, 0, 0, (k * Math.PI) / 2, () => {
      p.solid.box(w * 2, 0.95, 0.3, 0, 0, w - 0.05, C.blue, C.gold);
      p.solid.box(w * 2 + 0.2, 0.12, 0.6, 0, 0.95, w - 0.1, C.gold);
      for (let i = 0; i < n; i++) {
        const e = w * 1.12, a = -e + (2 * e * i) / n, b = a + (2 * e) / n, c = i % 2 ? C.gold : C.blue;
        p.solid.tri([a, eave, e], [b, eave, e], [0, peak, 0], c);
        p.solid.quad([a, eave - 0.35, e], [b, eave - 0.35, e], [b, eave, e], [a, eave, e], i % 2 ? C.blue : C.gold);
      }
      // A star on each slope.
      p.solid.at(0, 3.32, 2.02, 0, () => star(p, 0.5));
      toys(p, 5, w * 1.8, 1.07, w - 0.15, 0.55, k * 2);
      toys(p, 5, w * 1.6, 1.8, w - 0.6, 0.42, k + 1);
    });
    p.solid.box(1.4, 1.2, 1.4, 0, 0, 0, C.cream, C.gold);
    p.glow.box(1.6, 0.12, 1.6, 0, eave - 0.2, 0, C.warm);
    board(p, words, 4.4, 1.35, eave + 0.5, w * 1.12 - 0.05, C.blue, C.gold);
  },
  // A red stall whose whole front is filled with prizes.
  'prize-patch': (p, words) => {
    body(p, 6.6, 3.6, 3.4, C.red, C.cream, C.cream, [C.red, C.cream]);
    awning(p, 6.6, 3.7, 1.85, 0.5, 0.4, [C.red, C.cream]);
    for (let r = 0; r < 3; r++) { p.solid.box(6, 0.1, 0.5, 0, 1.05 + r * 0.62, 1.2 - r * 0.75, C.wood); toys(p, 7, 6, 1.15 + r * 0.62, 1.25 - r * 0.75, 0.58, r * 2); }
    toys(p, 4, 6, 0, 2.4, 0.95, 3);
    board(p, words, 5.6, 1.6, 4, 0.2, C.red, C.cream);
  },
  // A bright trailer round a long trough of ducks.
  'duck-pond': (p, words) => {
    body(p, 9.2, 4.2, 3.1, C.teal, C.gold, C.cream, [C.gold, C.navy], false);
    p.solid.box(8.6, 0.98, 1.9, 0, 0, 1.55, C.teal, C.water);
    for (const z of [0.6, 2.5]) p.solid.box(8.8, 0.24, 0.16, 0, 0.88, z, C.gold);
    for (const x of [-4.35, 4.35]) p.solid.box(0.16, 0.24, 2, x, 0.88, 1.55, C.gold);
    for (let i = 0; i < 11; i++) p.solid.at(-3.9 + i * 0.78, 1, i % 2 ? 1.2 : 1.95, (i % 3) - 1 + Math.PI / 2, () => duck(p));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.solid.box(0.05, 2.9, 0.7, s * 4.62, 0.1, -1.75 + i * 0.7, [C.orange, C.gold, C.water][i % 3]!);
    p.solid.box(9.2, 0.5, 0.12, 0, 2.6, 2.15, C.pink);
    toys(p, 8, 8, 1.7, -1.4, 0.6);
    board(p, words, 6.8, 2, 3.7, 0.4, C.orange, C.cream);
  },
};

/** A flat star of five points facing out and up. */
function star(p: Parts, r: number): void {
  const at = (i: number): Vec => { const a = (i / 10) * 2 * Math.PI, q = i % 2 ? r * 0.42 : r, y = Math.cos(a) * q; return [Math.sin(a) * q, y * 0.62 + 0.08, -y * 0.8 + 0.06]; };
  for (let i = 0; i < 10; i++) p.solid.tri([0, 0.08, 0.06], at(i + 1), at(i), C.cream);
}

/** A yellow duck looking along +z. */
function duck(p: Parts): void {
  p.solid.ball(0.21, 0, 0.12, 0, C.duck, { tall: 0.75 });
  p.solid.ball(0.13, 0, 0.36, 0.13, C.duck);
  p.solid.box(0.1, 0.05, 0.12, 0, 0.33, 0.28, C.orange);
}

/** The name on a stall: the one the map gives it, or else the one from games.json. */
export const stallName = (kind: string, names: readonly { kind: string; name: string }[] = []): string => names.find((n) => n.kind === kind)?.name ?? (data.names as Record<string, string>)[kind] ?? '';

/** Draws the game stalls with their names. What moves on them is in play.ts. */
export function drawStalls(p: Parts, stalls: readonly Stall[], names: readonly { kind: string; name: string }[] = []): void {
  for (const s of stalls) place(p, s.x, 0, s.z, s.turn, () => (DESIGNS[s.kind] ?? STALLS[s.kind])!(p, stallName(s.kind, names)));
}
