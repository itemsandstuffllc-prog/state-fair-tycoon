import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Canopy } from './canvas.ts';
import { luckOf, pickBy } from './canvas.ts';
import { mixColors } from './ground.ts';
import type { Point } from './map.ts';
import data from './market.json';
import type { Vec } from './model.ts';
import { flat } from './pieces.ts';
import { signFace, signQuad } from './signs.ts';
import type { Logo } from './signs.ts';

// The names and marks of the market booths, and the ways that they are shown: printed on the roof, all over it as a pattern, on a banner, along the hem or on a tall flag.

const S = data.sign;

/** How a booth shows its name, by its place in the count of all booths. More of them show none at a run-down fair. */
export const wayOf = (index: number, old: boolean): string => pickBy(data.ways[old ? 'worn' : 'tidy'], luckOf(data.seed * 53, index)());

/** The name of a booth, by what it sells and its number among those that sell the same. */
export const nameOf = (goods: string, nth: number): string => { const list = (data.names as Record<string, string[]>)[goods]!; return list[nth % list.length]!; };

/** How light a colour is, from 0 to 1. */
const light = (c: string): number => [1, 3, 5].reduce((sum, i, k) => sum + (parseInt(c.slice(i, i + 2), 16) / 255) * [0.3, 0.59, 0.11][k]!, 0);

/** The colour that reads best on a cloth. */
export const inkOn = (cloth: string): string => (light(cloth) < 0.6 ? S.pale : S.deep);

/** All that the names need to know of a booth. Side is the one where its flag stands. */
export interface Named { goods: string; nth: number; roof: Canopy; main: string; second: string; old: boolean; side: 1 | -1 }

/** Shows the name of a booth in its way, round the booth's own middle. What hangs upright lets no light through: in the shade its cloth would be brighter than the letters. */
export function drawNames(p: Parts, way: string, { goods, nth, roof, main, second, old, side }: Named): void {
  const text = nameOf(goods, nth), logo = goods as Logo, { wide: w, eave, rise, ridge } = roof, m = p.solid, faded = (c: string): string => (old ? mixColors(c, data.colors.faded, 0.3) : c), ink = faded(inkOn(main)), long = Math.hypot(w, rise), lift: Point = [(S.lift * w) / long, (S.lift * rise) / long], gable = ridge === w;
  /** A spot on one of the four slopes, drawn with that slope in front: how far across and, as a share, how far up. */
  const reach = (q: number): number => (q % 2 ? ridge : 0), half = (q: number, up: number): number => (q % 2 ? w * (1 - up) : w + (ridge - w) * up), on = (q: number, u: number, up: number): Vec => [u, eave + rise * up + lift[0]!, w + (reach(q) - w) * up + lift[1]!];
  const lay = (q: number, x: number, wide: number, low: number, high: number, paint: { lines: number; logo?: Logo }): void => signQuad(p.signs, on(q, x - wide / 2, low), on(q, x + wide / 2, low), on(q, x + wide / 2, high), on(q, x - wide / 2, high), { text: paint.logo ? ' ' : text, ink, ground: null, aspect: wide / ((high - low) * long), ...paint });
  const slopes = (gable ? [0, 2] : [0, 1, 2, 3]).filter((q) => !(roof.droop && (q === 2 || q === 3)));
  if (way === 'print') for (const q of slopes) place(p, 0, 0, 0, (q * Math.PI) / 2, () => { const high = gable ? 0.62 : 0.45, wide = Math.min(half(q, high) * 1.94, 2.9); lay(q, 0, wide, 0.05, high, { lines: 2 }); const size = gable ? 0.6 : 0.5; lay(q, 0, size, high + 0.03, high + 0.03 + size / long, { lines: 0, logo }); });
  if (way === 'pattern') for (const q of slopes) place(p, 0, 0, 0, (q * Math.PI) / 2, () => { [0.04, 0.3, 0.56].forEach((up, row) => { const size = 0.46, top = up + size / long, room = half(q, top) * 2 - 0.08, n = Math.floor(room / (size * 1.2)) - (gable ? row % 2 : 0); if (top < 1) for (let k = 0; k < n; k++) lay(q, (k - (n - 1) / 2) * size * 1.32, size, up, top, { lines: 0, logo }); }); });
  if (way === 'valance' || way === 'pattern') for (let q = 0; q < 4; q++) place(p, 0, 0, 0, (q * Math.PI) / 2, () => { const high = S.valance; m.quad([-w, eave - high, w + 0.012], [w, eave - high, w + 0.012], [w, eave, w + 0.012], [-w, eave, w + 0.012], second); signFace(p, text, { wide: way === 'valance' ? 2.7 : 2, high: high - 0.04, y: eave - high + 0.02, z: w + 0.03, ink: faded(inkOn(second)), ground: null, lines: 1, ...(way === 'valance' ? { logo } : {}) }); });
  if (way === 'banner') {
    const [low, high] = S.banner as [number, number], cloth = faded(old ? '#e3dcc8' : second), ring: Point[] = [[-1.42, low], [1.42, low], [1.42, high - 0.14], [0.7, high - 0.03], [0, high], [-0.7, high - 0.03], [-1.42, high - 0.14]], z = w + 0.05;
    for (const s of [-1, 1]) m.bar([s * 1.46, 0.1, z - 0.02], [s * 1.46, high + 0.1, z - 0.02], 0.06, data.colors.foot);
    flat(m, ring, [0, 0, z], cloth); m.at(0, 0, 0, Math.PI, () => flat(m, ring, [0, 0, -z + 0.012], cloth));
    for (const back of [false, true]) signFace(p, text, { wide: 2.7, high: high - low - 0.2, y: low + 0.03, z: back ? z - 0.03 : z + 0.02, back, ink: faded(inkOn(cloth)), ground: null, lines: 1, logo });
    for (const s of [-1, 1]) flat(m, [[s * 1.42, low], [s * 1.28, low], [s * 1.28, high - 0.1], [s * 1.42, high - 0.14]], [0, 0, z + 0.008], main);
  }
  if (way === 'flag') {
    const { low, high, wide } = S.flag, x = side * (w - 0.02), edge = x - side * wide, z = w - 0.1, ring: Point[] = [[x, low], [edge, low + 0.16], [edge, high - 0.55], [x - side * wide * 0.72, high - 0.16], [x - side * 0.2, high], [x, high]];
    m.bar([x, 0.1, z], [x, high + 0.05, z], 0.055, data.colors.pole);
    for (const turn of [0, Math.PI]) place(p, 0, 0, turn ? 2 * z : 0, turn, () => {
      const f = turn ? -1 : 1, deep = z * 1 + 0.006, a = Math.min(f * x, f * edge) + 0.05, b = Math.max(f * x, f * edge) - 0.05;
      flat(m, ring.map(([u, v]): Point => [u * f, v]), [0, 0, deep], main);
      // The name runs up the flag, with the mark over it.
      signQuad(p.signs, [b, low + 0.2, deep + 0.012], [b, high - 0.72, deep + 0.012], [a, high - 0.72, deep + 0.012], [a, low + 0.2, deep + 0.012], { text, ink, ground: null, aspect: (high - low - 0.92) / (b - a), lines: 1 });
      const r = 0.25, c = f * (x - side * 0.3); signQuad(p.signs, [c - r, high - 0.66, deep + 0.012], [c + r, high - 0.66, deep + 0.012], [c + r, high - 0.16, deep + 0.012], [c - r, high - 0.16, deep + 0.012], { text: ' ', ink, ground: null, aspect: 1, lines: 0, logo });
    });
  }
}
