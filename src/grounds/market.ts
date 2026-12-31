import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { boards, canopy, hem, lamps, luckOf, patch, pickBy, shareOut } from './canvas.ts';
import type { Canopy } from './canvas.ts';
import { mixColors } from './ground.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import data from './market.json';
import type { Model } from './model.ts';
import { plainGrade } from './stands.ts';
import type { Grade, GradeOf } from './stands.ts';

// The market booths that stand in rows: a cloth roof on four poles over a table of goods. They are drawn one by one into the mesh of the stands, so that no two next to each other need be alike.

/** The measures, colours, mixes and shares of the market booths. They live in market.json. */
export const MARKET = data;

/** What one booth is put together from. */
export interface MarketPlan { top: string; goods: string; second: string; cloth: string; mirror: boolean; tone: number; has: ReadonlySet<string> }

/** The plan of a booth from its place in the count of all booths, its grade and a seed. */
export function marketPlan(index: number, grade: number, seed = data.seed): MarketPlan {
  const next = luckOf(seed, index), one = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!;
  // Goods go by turns with a random step, so that two neighbours never sell the same.
  const half = data.goods.length / 2;
  return { top: pickBy(data.tops[grade - 1] as unknown as Record<string, number>, next()), goods: data.goods[(index % 2) * half + Math.floor(next() * half)]!, second: one(data.seconds), cloth: one(data.cloths), mirror: next() < 0.5, tone: next(), has: shareOut(data.shares, grade, next) };
}

const C = data.colors, WARES = data.wares;

/** The goods on a booth's table. The middle of the table is the origin, and k picks the first colour. */
const GOODS: Record<string, (m: Model, k: number) => void> = {
  // Hats in rows, each with a brim.
  hats: (m, k) => { for (let i = 0; i < 6; i++) { const x = -0.9 + (i % 3) * 0.85 + (i > 2 ? 0.1 : 0), z = i > 2 ? 0.2 : -0.18, c = WARES[(k + i * 3) % 8]!; m.sheet([0, 1, 2, 3, 4, 5].map((q): Point => [x + Math.cos(q * 1.05) * 0.2, z + Math.sin(q * 1.05) * 0.2]), 0.02, c); m.round(0.11, 0.08, 0.16, x, 0.02, z, mixColors(c, '#000000', 0.12), 5); } },
  jars: (m, k) => { for (let i = 0; i < 8; i++) { const x = -1.05 + (i % 4) * 0.62, z = i > 3 ? 0.2 : -0.16; m.box(0.17, 0.2, 0.17, x, i > 3 ? 0 : 0.12, z, WARES[(k + i) % 8]!, C.pole); } m.box(2.4, 0.12, 0.3, 0, 0, -0.16, C.wood); },
  // Folded blankets in piles.
  rugs: (m, k) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2 + ((i + k) % 2); j++) m.box(0.5 - j * 0.03, 0.11, 0.5, -0.95 + i * 0.63, j * 0.11, 0, WARES[(k + i * 2 + j) % 8]!); },
  plants: (m, k) => { for (let i = 0; i < 5; i++) { const x = -1 + i * 0.5, z = i % 2 ? 0.14 : -0.1; m.round(0.1, 0.13, 0.16, x, 0, z, C.pot, 5); m.ball(0.17 + ((i + k) % 3) * 0.02, x, 0.28, z, (i + k) % 3 ? C.leaf : WARES[(k + i) % 8]!); } },
  // Plain boxes and a rack of cards.
  boxes: (m, k) => { for (let i = 0; i < 6; i++) m.box(0.34, 0.14 + ((i * 5 + k) % 3) * 0.09, 0.26, -1 + (i % 3) * 0.55, 0, i > 2 ? 0.18 : -0.16, WARES[(k + i * 5) % 8]!, i % 2 ? C.pole : WARES[(k + i * 5) % 8]!); m.box(0.5, 0.5, 0.06, 0.95, 0, -0.1, C.wood); m.box(0.42, 0.42, 0.02, 0.95, 0.04, -0.05, WARES[(k + 6) % 8]!); },
  bags: (m, k) => { for (let i = 0; i < 5; i++) { const x = -1 + i * 0.5, c = WARES[(k + i * 3) % 8]!; m.box(0.36, 0.28, 0.15, x, 0, 0.06, c); m.box(0.2, 0.12, 0.03, x, 0.28, 0.06, mixColors(c, '#000000', 0.3)); } },
};

/** Draws one booth where it stands. Its number in the count of all booths picks what it looks like. */
export function drawBooth(p: Parts, at: Copy, index: number, grade: Grade): void {
  const plan = marketPlan(index, grade), { has } = plan, { half: w, edge, eave, rise, hip, hem: deep, table } = data, m = p.solid, worn = has.has('worn'), next = luckOf(data.seed * 29, index), k = Math.floor(plan.tone * 97), side = plan.mirror ? -1 : 1;
  const main = mixColors(at.color ?? WARES[0]!, C.faded, (worn ? 0.4 : 0.04) + (plan.tone - 0.5) * 0.08), second = has.has('stripes') ? plan.second : mixColors(main, '#ffffff', 0.12), pole = worn ? C.foot : C.pole;
  const roof: Canopy = { wide: edge, deep: edge, eave, rise: rise * (0.88 + plan.tone * 0.24), ridge: plan.top === 'gable' ? edge : plan.top === 'hip' ? hip : 0, stripes: has.has('stripes') ? 6 : 2, droop: worn && plan.tone > 0.5 ? 0.18 : 0 };
  place(p, at.x, 0, at.z, at.turn, () => {
    canopy(m, roof, (i) => (i % 2 ? second : main));
    hem(m, roof, { high: deep, pieces: 5, scallops: has.has('scallops'), torn: worn ? 0.1 : 0, next }, (i) => (has.has('stripes') && i % 2 ? main : second));
    if (has.has('patch')) patch(m, roof, side * 0.5, 0.35, 0.5, C.patch, mixColors(main, '#000000', 0.4));
    for (const x of [-w, w]) for (const z of [-w, w]) { m.bar([x, 0.02, z], [x, eave, z], 0.075, pole); if (!worn && z > 0) m.box(0.26, 0.12, 0.26, x, 0, z, C.foot); }
    // The table under its cloth, which hangs in folds, and what is on it.
    m.box(w * 1.9, table, 0.72, 0, 0, w - 0.38, plan.cloth);
    m.at(0, 0, w - 0.015, 0, () => boards(m, [-w * 0.95, w * 0.95], [0.03, table - 0.03], 0, 6, true, (i) => (has.has('stripes') && i % 2 ? main : mixColors(plan.cloth, i % 2 ? '#000000' : '#ffffff', 0.08))));
    m.at(0, table, w - 0.36, 0, () => GOODS[plan.goods]!(m, k));
    // Behind: a cloth wall with stock against it, and in some a rail of clothes down one side.
    if (has.has('back')) { m.box(w * 2, eave - 0.1, 0.04, 0, 0, -w, mixColors(main, '#ffffff', 0.35)); m.box(1.6, 0.05, 0.4, 0.3 * side, 1.15, -w + 0.24, C.wood); for (let i = 0; i < 3; i++) m.box(0.34, 0.3, 0.28, (0.3 + (i - 1) * 0.5) * side, 1.2, -w + 0.24, WARES[(k + i * 3) % 8]!); }
    if (has.has('rail')) { const x = side * (w - 0.08); m.bar([x, 1.75, -w], [x, 1.75, 0.5], 0.04, C.wire); for (let i = 0; i < 5; i++) m.box(0.34, 0.85, 0.09, x - side * 0.06, 0.88, -w + 0.3 + i * 0.32, WARES[(k + i * 3) % 8]!); }
    if (has.has('crates')) { m.box(0.5, 0.34, 0.42, -side * 0.8, 0, -0.1, C.wood); m.box(0.4, 0.3, 0.36, -side * 0.86, 0.34, -0.12, mixColors(C.wood, '#ffffff', 0.2)); }
    if (has.has('lights')) lamps(p, [-edge, eave - 0.04, edge + 0.03], [edge, eave - 0.04, edge + 0.03], 7, 0.13, C.bulb, C.wire, 0.06);
  }, at.scale ?? 1);
}

/** Draws every market booth. Their grade is asked for by their place after the last stand. */
export function drawBooths(p: Parts, booths: readonly Copy[], gradeOf: GradeOf = plainGrade, first = 0): void { booths.forEach((b, i) => drawBooth(p, b, i, gradeOf(first + i) ?? plainGrade())); }
