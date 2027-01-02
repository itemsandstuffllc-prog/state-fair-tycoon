import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { FURNISH } from './furnish.ts';
import type { Things } from './furnish.ts';
import { SURFACE, mixColors, strip } from './ground.ts';
import type { Layer, Light } from './ground.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import { FILL } from './midway-fill.ts';
import type { Fill } from './midway-fill.ts';
import { Model, thin } from './model.ts';
import type { Vec } from './model.ts';
import { drawFine, drawProps, spanLights } from './props.ts';
import { STRIPES, dressTent, gameTent, nameTent } from './rides.ts';
import { random } from './shapes.ts';

// How the scenery between the rides looks. Where it stands is worked out in midway-fill.ts.

const C = FILL.colors, B = FURNISH.colors, I = FURNISH.islands, pick = <T>(list: readonly T[], i: number): T => list[i % list.length]!;
/** None of the things that stand between the stands, to add some to. */
const NOTHING = Object.fromEntries(Object.keys(FURNISH.kinds).map((k) => [k, []])) as unknown as Things;
/** A colour as it is at this fair. */
const toned = (worn: boolean) => (c: string): string => (worn ? mixColors(c, B.faded, FURNISH.fade) : c);
/** The two colours of a tent, which take turns along a row. */
const stripesOf = (group: number, i: number, tone: (c: string) => string): [string, string] => { const [a, b] = pick(STRIPES, group + i); return [tone(a), tone(b)]; };

/** Draws all that the crowd walks round, in its plain form: the tents, the kerbs with their grass, and the planters with their seats. */
export function drawFillPlain(p: Parts, { tents, trees, grass, tables, benches }: Fill, worn: boolean): void {
  const tone = toned(worn), { wide, high } = FILL.kerb, m = p.solid, { share, size, more } = FILL.patch;
  drawProps(p, { ...NOTHING, table: tables, bench: benches }, worn);
  tents.forEach(({ x, z, turn, group }, i) => place(p, x, 0, z, turn, () => { const paints = stripesOf(group, i, tone); gameTent(m, 0, paints, tone(C.post)); nameTent(p, i, paints, worn); }));
  grass.forEach(({ x, z, r, group }) => { m.round(r, r, high, x, 0, z, tone(C.kerb), 18); m.round(r - wide, 0, 0.05, x, high + 0.01, z, worn ? C.dry : pick(C.grass, group), 18); });
  // Bare earth shows through a tired lawn.
  if (worn) grass.forEach(({ x, z, r }, i) => { for (let k = 0; k < more; k++) { const a = i * 2.4 + k * 2.1, d = (r - wide) * (1 - size) * share[k % share.length]!; m.round(r * size, 0, 0.01, x + Math.sin(a) * d, high + 0.07, z + Math.cos(a) * d, pick(C.bare, i + k), 7); } });
  trees.forEach(({ x, z, turn }) => m.at(x, 0, z, turn, () => {
    m.round(I.wall, I.wall, I.high, 0, 0, 0, tone(B.stone), I.sides); m.round(I.wall * 0.86, I.wall * 0.86, 0.06, 0, I.high, 0, B.soil, I.sides);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, k * (Math.PI / 2), () => { m.box(1.7, 0.08, 0.42, 0, 0.44, I.seat, tone(B.wood)); for (const s of [-0.65, 0.65]) m.box(0.08, 0.44, 0.34, s, 0, I.seat, B.iron); });
  }));
}

/** Draws the rest: what hangs in and on the tents, flowers and bushes, and the poles with their strings. At a worn fair some of the bulbs are out. */
export function drawFillFine(p: Parts, fill: Fill, worn: boolean): void {
  const tone = toned(worn), next = random(FILL.seed + 1), m = p.solid, dead = FURNISH.strings.dead[worn ? 'worn' : 'tidy'];
  fill.tents.forEach(({ x, z, turn, group }, i) => { const [main, second] = stripesOf(group, i, tone); for (const q of [m, p.glow]) q.at(x, 0, z, turn, () => {
    for (let k = 0; k < 4; k++) q.at(0, 0, 0, (k * Math.PI) / 2, () => {
      if (q === p.glow) { if (next() >= dead) q.box(4.6, 0.16, 0.16, 0, 2.72, 2.62, C.glow); return; }
      // Prizes on the shelf, and a scalloped edge to the top.
      for (let j = 0; j < (worn ? 2 : 4); j++) m.box(0.66, 0.36 + 0.2 * (j % 2), 0.34, -1.8 + j * 1.2, 1.2, 1.9, tone(pick(C.prize, i + j + k)));
      for (let j = 0; j < 6; j++) { const a = -2.97 + j * 0.99, ink = thin(j % 2 ? second : main), l: Vec = [a, 3.02, 2.98], r: Vec = [a + 0.99, 3.02, 2.98], low: Vec = [a + 0.5, 2.5, 2.98]; m.tri(l, low, r, ink); m.tri(r, low, l, ink); }
    });
    if (q === m) { m.bar([0, 5.5, 0], [worn ? 0.2 : 0, 6.9, 0], 0.09, C.pole); const ink = thin(second); m.tri([0, 6.9, 0], [0, 6.2, 0], [1.1, 6.55, 0], ink); m.tri([0, 6.2, 0], [0, 6.9, 0], [1.1, 6.55, 0], ink); m.box(2.4, 1.5, 2.4, 0, 1.2, 0, tone(C.post)); }
  }); });
  // Grass to walk over lies on the paving and has no edge to trip on.
  for (const { x, z, r, group } of fill.open) m.round(r, 0, 0.05, x, 0.02, z, worn ? C.dry : pick(C.grass, group), 18);
  const plants = (x: number, y: number, z: number, r: number, n: number, i: number): void => { for (let k = 0; k < n; k++) { const a = next() * 6.28, d = r * Math.sqrt(next()), u = x + Math.sin(a) * d, v = z + Math.cos(a) * d; if (k % 3 === 0) m.round(0.5, 0.18, 0.4, u, y, v, worn ? pick(B.tuft, k) : pick(B.leaf, k), 5); else if (!worn || k % 2) m.box(0.22, 0.24, 0.22, u, y, v, tone(pick(B.bloom, i + (k >> 2)))); } };
  fill.trees.forEach(({ x, z }, i) => plants(x, I.high + 0.06, z, I.wall * 0.7, 6, i));
  fill.grass.forEach(({ x, z, r }, i) => plants(x, FILL.kerb.high + 0.05, z, r * 0.8, Math.round(r * FILL.plants), i));
  const { high, thick } = FILL.pole;
  fill.poles.slice(0, fill.held).forEach(([x, z], i) => { m.round(thick, thick * 0.7, high, x, 0, z, C.pole, 5); (fill.hung.dark.has(i) ? m : p.glow).ball(0.3, x, high + 0.25, z, fill.hung.dark.has(i) ? B.out : B.bulb); });
  drawFine(p, NOTHING, { ...fill.hung, flags: fill.hung.flags.filter((i) => i < fill.held) }, fill.poles, worn);
}

/** Draws what only the levels from High up show on the game tents. */
export function drawFillClose(p: Parts, { tents }: Fill, worn: boolean): void {
  const tone = toned(worn), next = random(FILL.seed + 4);
  tents.forEach(({ x, z, turn, group }, i) => place(p, x, 0, z, turn, () => dressTent({ p, worn, next }, stripesOf(group, i, tone), tone(C.post))));
}

/** The trees: one in each planter, and a few on each lawn. */
export function fillTrees({ trees, grass }: Fill, worn: boolean): Copy[] {
  const next = random(FILL.seed + 2), { scale: [low, high], tints, tired, lift } = FILL.tree, tree = (x: number, z: number, y: number, big: number, under: boolean): Copy => ({ x, z, y, turn: next() * 6.28, scale: Math.min((low! + next() * (high! - low!)) * big, under ? lift.most : Infinity), color: pick(worn ? tired : tints, Math.floor(next() * 12)) });
  return [...trees.map((t) => tree(t.x, t.z, I.high, 0.85, t.low)), ...grass.filter((g, i) => g.group !== grass[i - 1]?.group || i % FILL.tree.every === 0).map((g) => tree(g.x - g.r * 0.2, g.z + g.r * 0.15, FILL.kerb.high, 1.1, g.low))];
}

/** The paved paths and the paving under the tents, the planters and the cooling spots, as one more layer of ground. */
export function pathLayer({ paths, tents, trees, cool }: Fill, worn: boolean): Layer {
  const model = new Model(), { rooms, paths: { wide, pad, corners, worn: old, tidy } } = FILL, color = worn ? old : tidy;
  const round = ({ x, z }: { x: number; z: number }, r: number): void => model.sheet(Array.from({ length: corners }, (_, k): Point => [x + Math.sin((k / corners) * 2 * Math.PI) * (r + pad), z + Math.cos((k / corners) * 2 * Math.PI) * (r + pad)]), 0, color);
  for (const p of paths) strip(model, p, wide, color);
  for (const t of tents) round(t, rooms.tent);
  for (const t of trees) round(t, rooms.tree);
  for (const t of cool) round(t, rooms.cool);
  return { surface: SURFACE.paved, model };
}

/** What the strings, the poles and the tents throw on the ground at night. */
export function fillLights({ tents, poles, held, hung }: Fill, worn: boolean): Light[] {
  const { tent, pole, color } = FILL.light, share = 1 - FURNISH.strings.dead[worn ? 'worn' : 'tidy'], warm = color as [number, number, number];
  return [...tents.map((t): Light => ({ at: [t.x, t.z], reach: tent.reach, power: tent.power * share, color: warm })), ...poles.slice(0, held).flatMap((at, i): Light[] => (hung.dark.has(i) ? [] : [{ at, reach: pole.reach, power: pole.power, color: warm }])), ...spanLights(hung, poles, worn)];
}
