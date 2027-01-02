import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { boards, canopy, hem, lamps, luckOf, patch, pickBy, shareOut } from './canvas.ts';
import type { Canopy } from './canvas.ts';
import { foodOf, paintFood } from './foods.ts';
import { mixColors } from './ground.ts';
import data from './huts.json';
import { thin } from './model.ts';
import type { Vec } from './model.ts';
import { flat, lean, oval } from './pieces.ts';
import { gas, hatches, inside, menu, rust, walls, wheels } from './rigs.ts';
import type { Rig } from './rigs.ts';
import type { StandLook } from './stands.ts';

// The three older food stands: a tent, a hut of boards and a box trailer. Each is drawn round its own middle with its counter toward +z.
// What a stand has follows from its place in the count, its grade and a seed: the shape of its roof, what is on the counter, and what is worn, patched, lit or planted.

/** The measures, colours, mixes and shares of the older stands. They live in huts.json. */
export const HUTS = data;

/** The bodies that this file draws. */
export type HutKind = 'tent' | 'booth' | 'trailer';
/** All of them. */
export const HUT_KINDS: readonly HutKind[] = ['tent', 'booth', 'trailer'];

/** What one stand is put together from: the shape of its roof, the two things on its counter, which way round it stands, and everything it has besides. */
export interface HutPlan { top: string; goods: readonly [string, string]; mirror: boolean; tone: number; has: ReadonlySet<string> }

const luck = (kind: HutKind, index: number, seed: number): (() => number) => luckOf(seed + HUT_KINDS.indexOf(kind) * 17, index);

/** The plan of a stand from its place in the count, its grade and a seed. */
export function hutPlan(kind: HutKind, index: number, grade: number, seed = data.seed): HutPlan {
  const next = luck(kind, index, seed), { goods } = data, first = Math.floor(next() * goods.length), top = pickBy(data.tops[kind][grade - 1] as unknown as Record<string, number>, next());
  return { top, goods: [goods[first]!, goods[(first + 1 + Math.floor(next() * (goods.length - 1))) % goods.length]!], mirror: next() < 0.5, tone: next(), has: shareOut(data.shares, grade, next) };
}

const C = data.colors;

/** Everything the parts of one stand have to know about it. */
interface Hut { p: Parts; look: StandLook; plan: HutPlan; words: string; next: () => number; worn: boolean; rig: Rig }

/** A box round its own middle, without an underside. */
const box = (p: Parts, w: number, h: number, d: number, x: number, y: number, z: number, color: string, top = color): void => p.solid.box(w, h, d, x, y - h / 2, z, color, top);

/** The colour of a strip of cloth: stripes or one colour, and on a worn stand each strip bleached by its own amount. */
const cloth = (h: Hut, strip: number): string => { const c = h.plan.has.has('stripes') && strip % 2 ? h.look.second : h.look.main; return h.worn ? mixColors(c, '#d6cfbd', ((strip * 37) % 11) / 32) : c; };

/** What stands on a counter: jugs of drink, a lit warmer, cups and napkins, a crate of fruit or trays of food. */
function goods(h: Hut, kind: string, x: number, y: number, z: number): void {
  const { p, look } = h;
  if (kind === 'jugs') for (const k of [0, 1]) { const u = x + (k - 0.5) * 0.34; p.solid.round(0.13, 0.13, 0.34, u, y + 0.06, z, C.jugs[(k + look.index) % 3]!, 7); box(p, 0.2, 0.06, 0.2, u, y + 0.03, z, C.iron); p.solid.round(0.14, 0.1, 0.06, u, y + 0.4, z, C.lid, 7); }
  else if (kind === 'warmer') { box(p, 0.66, 0.1, 0.36, x, y + 0.05, z, C.steel); p.glow.box(0.6, 0.24, 0.3, x, y + 0.1, z, C.warm); box(p, 0.68, 0.07, 0.38, x, y + 0.37, z, look.main); for (const s of [-1, 0, 1]) box(p, 0.03, 0.26, 0.4, x + s * 0.32, y + 0.22, z, C.metal); }
  else if (kind === 'cups') { for (const k of [0, 1, 2]) p.solid.round(0.055, 0.07, 0.2 + k * 0.07, x - 0.2 + k * 0.16, y, z, k === 1 ? look.second : C.cups, 6); box(p, 0.2, 0.16, 0.16, x + 0.33, y + 0.08, z + 0.02, look.main, C.lid); }
  else if (kind === 'crates') { box(p, 0.56, 0.2, 0.38, x, y + 0.1, z, C.crate, C.woodDark); for (let k = 0; k < 4; k++) p.solid.ball(0.1, x - 0.17 + (k % 2) * 0.3 + (k > 1 ? 0.05 : 0), y + 0.22, z + (k > 1 ? 0.08 : -0.08), C.jugs[(look.index + (k >> 1)) % 3]!); }
  else for (const k of [0, 1]) { const u = x + (k - 0.5) * 0.42; box(p, 0.38, 0.05, 0.32, u, y + 0.03, z, C.steel); for (const s of [-1, 0, 1]) box(p, 0.08, 0.07, 0.24, u + s * 0.11, y + 0.09, z, k ? C.wood : '#d79a4c'); }
}

/** A bin, or a pair with one for bottles and cans, and what else stands on the ground beside a stand. */
function beside(h: Hut, x: number, z: number): void {
  const { p, plan, look } = h;
  p.solid.round(0.18, 0.22, 0.66, x, 0, z, C.bin, 7);
  if (plan.has.has('pair')) { p.solid.round(0.18, 0.22, 0.66, x, 0, z - 0.52, C.binToo, 7); p.solid.round(0.23, 0.2, 0.05, x, 0.66, z - 0.52, C.lid, 7); }
  if (plan.has.has('worn')) box(p, 0.3, 0.05, 0.3, x + 0.02, 0.69, z, C.cups);
  if (plan.has.has('cooler')) { const c = look.index % 2 ? C.cooler : C.coolerToo, u = x - Math.sign(x) * 0.05; box(p, 0.42, 0.36, 0.62, u, 0.22, z - 1.2, c); box(p, 0.46, 0.08, 0.66, u, 0.44, z - 1.2, C.lid); }
}

/** A tub of flowers. */
function planter(h: Hut, x: number, z: number): void {
  const { p } = h;
  p.solid.round(0.16, 0.22, 0.3, x, 0, z, C.pot, 7);
  p.solid.ball(0.21, x, 0.4, z, C.leaf, { tall: 0.8 });
  for (let k = 0; k < 5; k++) box(p, 0.09, 0.09, 0.09, x + Math.cos(k * 1.26) * 0.14, 0.5 + (k % 2) * 0.07, z + Math.sin(k * 1.26) * 0.14, C.flower[(k + h.look.index) % 3]!);
}

/** Boxes left on the ground, with their flaps open. */
function boxes(h: Hut, x: number, z: number): void { const { p } = h; box(p, 0.46, 0.36, 0.4, x, 0.18, z, C.crate, C.woodDark); lean(p.solid, [0.4, 0.3, 0.38], [x + 0.03, 0.51, z - 0.02], mixColors(C.crate, '#ffffff', 0.15), { turn: 0.35 }); }

/** The counter before a tent or a hut, from one side to the other, with a cloth or boards down its front and a trim along its edge. */
function counter(h: Hut, half: number, z: number, high: number): void {
  const { p, look, plan, worn } = h, n = 9;
  box(p, half * 2, high, 0.5, 0, high / 2, z - 0.25, worn ? mixColors(look.main, '#6b6255', 0.25) : look.main);
  if (worn && plan.tone < 0.6) {
    // Two folding tables under a sheet that is too short, so their legs show.
    p.solid.quad([-half, 0, z + 0.004], [half, 0, z + 0.004], [half, 0.42, z + 0.004], [-half, 0.42, z + 0.004], C.dark);
    for (const u of [-0.94, -0.06, 0.06, 0.94]) box(p, 0.05, 0.42, 0.05, u * half, 0.21, z - 0.01, C.metal);
  } else for (let i = 0; i < n; i++) if (i % 2) p.solid.quad([half * ((2 * i) / n - 1), 0.03, z + 0.006], [half * ((2 * i + 2) / n - 1), 0.03, z + 0.006], [half * ((2 * i + 2) / n - 1), high - 0.05, z + 0.006], [half * ((2 * i) / n - 1), high - 0.05, z + 0.006], plan.has.has('stripes') ? look.second : mixColors(look.main, '#000000', 0.09));
  box(p, half * 2 + 0.1, 0.06, 0.62, 0, high + 0.03, z - 0.24, plan.has.has('wraps') ? C.steel : C.wood);
  if (!worn) box(p, half * 2 + 0.12, 0.09, 0.03, 0, high, z + 0.07, plan.has.has('stripes') ? look.main : look.second);
  if (plan.has.has('patch')) p.solid.quad([-half * 0.72, 0.42, z + 0.012], [-half * 0.42, 0.45, z + 0.012], [-half * 0.44, 0.72, z + 0.012], [-half * 0.7, 0.7, z + 0.012], C.patch[look.index % 3]!);
}

/** The food on a round board, hung on the front of a counter or a wall. */
function badge(h: Hut, x: number, y: number, z: number, size: number): void { const { p, look, rig } = h; flat(p.solid, oval(0, 0, size * 1.3, size * 1.3, 12), [x, y, z], look.second); flat(p.solid, oval(0, 0, size * 1.16, size * 1.16, 12), [x, y, z + 0.006], C.cloth); paintFood(p.solid, rig.food, x, y, z + 0.01, size * 0.86); }

/** A pennant on a short pole. */
function pennant(h: Hut, x: number, y: number, z: number): void { const { p, look } = h; p.solid.bar([x, y, z], [x, y + 0.85, z], 0.04, C.pole); for (const [a, b] of [[0.85, 0.48], [0.48, 0.85]] as const) p.solid.tri([x, y + a, z], [x, y + b, z], [x + 0.58, y + 0.66, z], look.second); }

/** Bottles of sauce in a row. */
const sauces = (p: Parts, x: number, y: number, z: number): void => C.sauce.slice(0, 3).forEach((c, i) => p.solid.round(0.045, 0.025, 0.24, x + i * 0.12, y, z, c, 5));

const DRAW: Record<HutKind, (h: Hut) => void> = {
  // Cloth over a frame of poles, held down by ropes and pegs, with a counter across the front and a cloth wall behind.
  tent: (h) => {
    const { p, look, plan, worn, next } = h, { half: w, edge, eave, rise: usual, hip, cap, counter: z, hem: deep, stripes, ropes } = data.tent, { has } = plan, m = p.solid, side = plan.mirror ? -1 : 1, rise = usual * (0.96 + plan.tone * 0.08);
    // The name across the slope needs one flat slope to lie on.
    const top = plan.top === 'twin' && look.sign === 'awning' ? 'hip' : plan.top, twin = top === 'twin', roof: Canopy = { wide: twin ? edge / 2 : edge, deep: edge, eave, rise, ridge: top === 'gable' ? edge : top === 'hip' ? hip : 0, stripes: twin ? stripes / 2 : stripes, droop: worn && !twin ? 0.24 : 0 }, whole: Canopy = { ...roof, wide: edge }, ink = (i: number): string => cloth(h, i);
    for (const s of twin ? [-1, 1] : [0]) m.at((s * edge) / 2, 0, 0, 0, () => {
      canopy(m, roof, ink);
      if (roof.ridge < edge && !worn) m.at(0, 0, 0, 0, () => canopy(m, { ...roof, wide: roof.ridge + cap * (twin ? 0.5 : 1) * 1.27, deep: cap * 1.27, eave: eave + rise * (1 - (cap * 1.27) / edge) + 0.05, rise: (rise * cap * 1.27) / edge, stripes: 2 }, () => look.second));
      if (s ? look.grade < 3 || s !== side : has.has('flag') && (look.grade < 3 || roof.ridge > 0)) pennant(h, (roof.ridge < edge ? roof.ridge : edge - 0.1) * side, eave + rise - 0.04, 0); else if (roof.ridge === 0 && look.grade < 3) m.round(0.07, 0.02, 0.22, 0, eave + rise - 0.03, 0, C.pole, 5);
    });
    hem(m, whole, { high: deep * 0.75, pieces: stripes + 2, scallops: has.has('scallops'), torn: worn ? 0.14 : 0, next }, (i) => cloth(h, i + 1));
    if (has.has('patch')) { patch(m, whole, side * 0.55, 0.5 + next() * 0.12, 0.62, C.patch[look.index % 3]!, mixColors(look.main, '#3a332b', 0.5)); if (worn) patch(m, whole, -side * 0.75, 0.24, 0.44, C.patch[(look.index + 1) % 3]!, mixColors(look.main, '#3a332b', 0.5)); }
    for (const x of [-1, 1]) for (const d of [-1, 1]) {
      const low = worn && x < 0 && d < 0, top1: Vec = [x * edge, eave - 0.05 - (low ? 0.24 : 0), d * edge];
      if (low) m.bar([x * w, 0.02, d * w], [x * w - 0.05, eave - 0.2, d * w + 0.1], 0.09, C.pole); else m.round(0.055, 0.055, eave + 0.05, x * w, 0, d * w, C.pole, 6);
      m.bar(top1, [x * ropes[0]!, 0.06, d * (d > 0 ? 2.32 : ropes[1]!)], 0.026, C.rope);
      box(p, 0.06, 0.2, 0.06, x * ropes[0]!, 0.1, d * (d > 0 ? 2.32 : ropes[1]!), C.peg);
      if (has.has('wraps') && d > 0) m.round(0.09, 0.09, 1.5, x * w, 0.95, d * w, [look.main, look.second], 6); else if (worn) box(p, 0.3, 0.24, 0.3, x * w, 0.12, d * (w - 0.08), C.metal);
    }
    // The back wall in broad strips, and walls down the sides of some.
    box(p, w * 2, eave - 0.3, 0.04, 0, (eave - 0.3) / 2, -w, mixColors(look.body, C.cloth, 0.4));
    place(p, 0, 0, -w - 0.022, Math.PI, () => boards(m, [-w, w], [0.04, eave - 0.34], 0.004, 6, true, (i) => (worn ? mixColors(i % 2 ? look.body : C.cloth, look.main, i % 2 ? 0.15 : 0.05) : mixColors(i % 2 ? look.main : look.second, C.cloth, 0.15))));
    if (has.has('sides')) for (const s of worn ? [side] : [-1, 1]) { const high = worn ? 1.9 : 1.05; m.at(s * w, 0, -0.2, (s * Math.PI) / 2, () => { m.box(w * 1.55, high, 0.03, 0, 0, 0, look.body); boards(m, [-w * 0.77, w * 0.77], [0.04, high - 0.04], 0.02, 6, true, (i) => cloth(h, i)); }); }
    counter(h, w - 0.12, z, 0.92);
    if (!worn) badge(h, -0.55 * side - 0.3, 0.47, z + 0.02, 0.27);
    goods(h, plan.goods[0], (-1.05 + plan.tone * 0.2) * side, 0.98, z - 0.2); goods(h, plan.goods[1], (0.1 + plan.tone * 0.3) * side, 0.98, z - 0.24); sauces(p, 1.35 * side, 0.98, z - 0.1);
    // The kitchen behind: a fryer with its hood, and a table.
    box(p, 0.9, 0.92, 0.6, -1.3 * side, 0.46, -1.2, C.steel); box(p, 0.7, 0.02, 0.44, -1.3 * side, 0.94, -1.2, C.dark); m.round(0.09, 0.09, 1, -1.3 * side, 0.94, -1.5, C.metal, 6);
    box(p, 1.5, 0.06, 0.6, 0.7 * side, 0.86, -1.5, C.wood); box(p, 0.5, 0.4, 0.4, 1.1 * side, 1.09, -1.5, look.second); box(p, 0.4, 0.28, 0.34, 0.4 * side, 1.03, -1.5, C.crate);
    p.glow.box(w * 1.3, 0.05, 0.12, 0, eave - 0.36, 0.7, C.light);
    menu(h.rig, side * (w - 0.42), 1.5, z - 0.26, 0.6, 0.84);
    if (has.has('lights')) { lamps(p, [-edge, eave - deep * 0.4, edge + 0.04], [0, eave - deep * 0.4, edge + 0.04], 6, 0.12, C.bulb, C.dark); lamps(p, [0, eave - deep * 0.4, edge + 0.04], [edge, eave - deep * 0.4, edge + 0.04], 6, 0.12, C.bulb, C.dark); if (look.grade > 2) for (const s of [-1, 1]) lamps(p, [s * edge, eave - deep * 0.4, edge], [s * edge, eave - deep * 0.4, -edge], 6, 0.12, C.bulb, C.dark); }
    beside(h, side * 2.62, 1.3);
    if (has.has('planters')) for (const s of [-1, 1]) planter(h, s * 2.66, 1.95);
    if (has.has('boxes')) boxes(h, -side * 2.62, 0.4);
    if (has.has('gas')) gas({ ...h.rig }, -side * 2.62, 0);
  },
  // A square hut of boards on a plank floor, with posts at its corners, a counter all across its front and a striped flap over that.
  booth: (h) => {
    const { p, look, plan, worn, next } = h, { half: w, back: b, front: f, wall, eave, rise, over, planks, awning } = data.booth, { has } = plan, m = p.solid, side = plan.mirror ? -1 : 1, d = f - b, mid = (f + b) / 2;
    const board = mixColors(mixColors(look.body, C.plank, 0.35), '#7f7768', worn ? 0.22 : 0), ink = (i: number): string => (worn && next() < 0.18 ? C.patch[i % 3]! : mixColors(board, i % 2 ? '#3a2a1c' : '#ffffff', i % 2 ? 0.1 : 0.06)), upright = plan.tone < 0.55, band = has.has('wraps') ? look.main : board, paint = (i: number): string => (look.grade > 2 ? (i % 2 ? look.second : look.main) : ink(i));
    box(p, w * 2 + 0.2, 0.1, d + 0.3, 0, 0.05, mid, C.woodDark, C.floor);
    // Low walls all round and high ones behind, faced with boards.
    box(p, w * 2, eave, 0.08, 0, eave / 2, b + 0.04, mixColors(board, '#3a2a1c', 0.4)); box(p, w * 2, wall, 0.08, 0, wall / 2, f - 0.04, mixColors(board, '#3a2a1c', 0.4));
    for (const s of [-1, 1]) { box(p, 0.08, wall, d, s * (w - 0.04), wall / 2, mid, mixColors(board, '#3a2a1c', 0.4)); box(p, 0.08, eave, d * 0.46, s * (w - 0.04), eave / 2, b + d * 0.23, mixColors(board, '#3a2a1c', 0.4)); }
    boards(m, [-w, w], [0.1, wall - 0.04], f + 0.006, upright ? planks : 4, upright, (i) => (has.has('stripes') && upright ? (i % 2 ? look.second : look.main) : has.has('wraps') ? mixColors(band, '#000000', (i % 2) * 0.1) : ink(i)));
    place(p, 0, 0, b, Math.PI, () => { boards(m, [-w, w], [0.1, eave], 0.006, upright ? planks : 8, upright, paint); box(p, 0.8, 1.9, 0.05, 0.6 * side, 1.05, 0.02, look.main); box(p, 0.06, 0.16, 0.05, 0.6 * side + 0.28, 1, 0.06, C.dark); });
    for (const s of [-1, 1]) m.at(s * w, 0, mid, (s * Math.PI) / 2, () => { boards(m, [-d / 2, d / 2], [0.1, wall - 0.04], 0.006, upright ? 6 : 4, upright, paint); const x0 = s > 0 ? d * 0.04 : -d / 2; boards(m, [x0, x0 + d * 0.46], [wall, eave], 0.006, upright ? 3 : 5, upright, paint); });
    for (const x of [-1, 1]) for (const z of [b + 0.05, f - 0.05]) box(p, 0.15, eave, 0.15, x * (w - 0.02), eave / 2, z, look.main);
    if (worn) { m.at(-side * w, 0, mid, (-side * Math.PI) / 2, () => lean(m, [0.14, 1.5, 0.03], [0, 0.6, 0.03], C.wood, { tip: 1 })); flat(m, [[-0.26, -0.13], [0.22, -0.11], [0.25, 0.12], [-0.22, 0.14]], [side * 0.9, 0.42, f + 0.012], C.woodDark); }
    // The roof: tin that rusts, a flat one with its hatch, or cloth that rises to a ridge.
    const x = w + over, z0 = b - over, z1 = f + 0.12, deep = (z1 - z0) / 2, zm = (z0 + z1) / 2;
    if (plan.top === 'tin' || plan.top === 'flat') {
      const tin = plan.top === 'tin', y0 = eave - (tin ? 0.16 : 0), y1 = eave + (tin ? 0.2 : 0.05), n = tin ? 13 : 1;
      for (let i = 0; i < n; i++) { const a = -x + (2 * x * i) / n, c = -x + (2 * x * (i + 1)) / n, color = tin ? (worn && next() < 0.3 ? C.rust[i % 3]! : i % 2 ? C.tin : C.tinDark) : mixColors(look.main, '#ffffff', 0.1); m.quad([a, y1, z1], [c, y1, z1], [c, y0, z0], [a, y0, z0], color); }
      m.quad([-x, y1 - 0.14, z1], [x, y1 - 0.14, z1], [x, y1, z1], [-x, y1, z1], look.second); m.quad([x, y0 - 0.12, z0], [-x, y0 - 0.12, z0], [-x, y0, z0], [x, y0, z0], look.second);
      for (const s of [-1, 1]) { const at = (z: number, y: number): Vec => [s * x, y, z], e = [at(z1, y1 - 0.14), at(z0, y0 - 0.12), at(z0, y0), at(z1, y1)] as const; if (s > 0) m.quad(e[0], e[1], e[2], e[3], look.second); else m.quad(e[1], e[0], e[3], e[2], look.second); }
      if (!tin) { box(p, 0.8, 0.12, 0.7, -0.8 * side, y1 + 0.06, zm - 0.3, C.steel); box(p, 0.5, 0.3, 0.5, 0.9 * side, y1 + 0.15, zm - 0.35, C.tin, C.dark); if (has.has('patch')) m.sheet([[0.1, zm], [0.75, zm + 0.1], [0.7, zm + 0.6], [0.05, zm + 0.5]], y1 + 0.012, C.dark); } else if (worn) lean(m, [1.15, 0.02, 0.9], [0.6 * side, (y0 + y1) / 2 + 0.045, zm - 0.1], C.tarp, { back: -Math.atan2(y1 - y0, z1 - z0) });
    } else m.at(0, 0, zm, 0, () => {
      const roof: Canopy = { wide: x, deep, eave: eave - 0.02, rise, ridge: plan.top === 'gable' ? x : 0.8, stripes: 8 };
      canopy(m, roof, (i) => cloth(h, has.has('stripes') ? i : 0)); hem(m, roof, { high: 0.16, pieces: 8, scallops: false, next }, () => look.second);
      if (has.has('patch')) patch(m, roof, 0.6 * side, 0.45, 0.5, C.patch[look.index % 3]!, mixColors(look.main, '#3a332b', 0.5));
      if (has.has('flag')) for (const s of [-1, 1]) pennant(h, s * (plan.top === 'gable' ? x - 0.1 : 0.8), eave + rise - 0.04, 0);
    });
    m.round(0.08, 0.08, 0.6, -1.2 * side, eave + 0.2, b + 0.5, C.metal, 6); m.round(0.14, 0.1, 0.08, -1.2 * side, eave + 0.8, b + 0.5, C.metal, 6);
    // The flap over the counter, on two struts.
    const [ay, az, by, bz] = awning as [number, number, number, number], flap: Canopy = { wide: w - 0.02, deep: bz, eave: by, rise: 0, ridge: 0, stripes: 1 }, n = 9;
    for (let i = 0; i < n; i++) { const a = flap.wide * ((2 * i) / n - 1), c = flap.wide * ((2 * i + 2) / n - 1); m.quad([a, by, bz], [c, by, bz], [c, ay, az], [a, ay, az], thin(cloth(h, i))); }
    hem(m, flap, { high: 0.15, pieces: n, scallops: has.has('scallops'), torn: worn ? 0.12 : 0, front: true, next }, (i) => cloth(h, i + 1));
    for (const s of [-1, 1]) m.bar([s * (w - 0.1), 1.75, f + 0.04], [s * (w - 0.1), by, bz - 0.06], 0.045, C.metal);
    // Counter, goods, menu, and a lit shelf of cups behind.
    box(p, w * 2 + 0.12, 0.07, 0.66, 0, wall + 0.035, f + 0.06, has.has('wraps') ? C.steel : C.wood); if (!worn) box(p, w * 2 + 0.14, 0.08, 0.03, 0, wall, f + 0.4, look.second);
    goods(h, plan.goods[0], (-1.12 + plan.tone * 0.18) * side, wall + 0.07, f + 0.08); goods(h, plan.goods[1], 0.1 * side, wall + 0.07, f + 0.02); sauces(p, 0.95 * side, wall + 0.07, f + 0.18);
    p.glow.box(w * 1.7, 1.2, 0.04, 0, wall + 0.2, b + 0.1, C.warm); box(p, w * 1.7, 0.05, 0.26, 0, 1.75, b + 0.25, C.wood); for (let k = 0; k < 4; k++) box(p, 0.3, 0.26, 0.2, (k - 1.5) * 0.7, 1.9, b + 0.25, [look.main, C.cups, look.second][k % 3]!);
    menu(h.rig, side * (w - 0.36), 1.62, f + 0.09, 0.5, 0.7);
    if (!worn) badge(h, -0.5 * side - 0.25, 0.54, f + 0.02, 0.27);
    if (has.has('lights')) { lamps(p, [-w, by - 0.12, bz + 0.05], [0, by - 0.12, bz + 0.05], 5, 0.07, C.bulb, C.dark); lamps(p, [0, by - 0.12, bz + 0.05], [w, by - 0.12, bz + 0.05], 5, 0.07, C.bulb, C.dark); }
    if (look.grade > 2) for (const s of [-1, 1]) { m.bar([s * 1.2, eave + 0.1, z1], [s * 1.2, eave + 0.32, z1 + 0.55], 0.04, C.iron); box(p, 0.2, 0.1, 0.14, s * 1.2, eave + 0.32, z1 + 0.58, C.iron); p.glow.box(0.16, 0.03, 0.1, s * 1.2, eave + 0.36, z1 + 0.58, C.light); }
    beside(h, side * 2.36, 0.9);
    if (has.has('planters')) for (const s of [-1, 1]) planter(h, s * 2.02, 1.4);
    if (has.has('boxes')) boxes(h, -side * 2.4, 0.2);
    if (has.has('gas')) gas(h.rig, -side * 2.2, 0);
    if (has.has('mat')) for (let k = 0; k < 8; k++) m.sheet([[-1.6 + k * 0.4, 1.12], [-1.6 + (k + 1) * 0.4, 1.12], [-1.6 + (k + 1) * 0.4, 1.8], [-1.6 + k * 0.4, 1.8]], 0.035, k % 2 ? look.main : C.cloth);
  },
  // A box on two wheels a side, with its hitch showing, a wide window and an awning folded out over the counter.
  trailer: (h) => {
    const { p, look, plan, worn, next, rig: r } = h, { front: xa, back: xb, side: s0, middle, floor: fl, roof: rf, sill, lintel, awning } = data.trailer, { has } = plan, m = p.solid, side = plan.mirror ? -1 : 1, long = xb - xa, om = (r.left + r.right) / 2, ow = r.right - r.left, skin = worn ? mixColors(look.body, '#b8b2a2', 0.35) : look.body, seam = mixColors(skin, '#000000', 0.14), mid = (xa + xb) / 2;
    place(p, 0, 0, middle, 0, () => {
      walls(r, fl, sill, lintel, rf, 0.09, has.has('wraps') ? look.main : skin, skin, sill - 0.1);
      m.box(long + 0.08, 0.12, s0 * 2 + 0.08, mid, rf - 0.02, 0, C.steel, mixColors(skin, '#ffffff', 0.25));
      for (const x of [xa, xb]) for (const s of [-1, 1]) box(p, 0.08, rf - fl, 0.08, x, (rf + fl) / 2, s * s0, C.steel);
      inside(r, 1.95);
      // Ribs along the walls, a line of colour round the waist, and the food painted on the far side.
      for (const s of [1, -1] as const) place(p, 0, 0, s * s0, s < 0 ? Math.PI : 0, () => { for (const y of [0.85, 1.05, 2.75, 2.9]) box(p, long - 0.08, 0.03, 0.02, s * mid, y, 0.012, seam); box(p, long - 0.06, 0.16, 0.024, s * mid, 1.24, 0.014, look.main); if (!worn) box(p, long - 0.06, 0.05, 0.026, s * mid, 1.36, 0.014, look.second); });
      place(p, 0, 0, -s0, Math.PI, () => { if (worn) for (const u of [-1.2, 0.2, 1.3]) box(p, 0.03, 2, 0.02, u - mid, 1.7, 0.01, seam); else { boards(m, [-xb + 0.1, -xa - 0.1], [fl + 0.05, 0.8], 0.02, 10, true, (i) => cloth(h, i)); } });
      wheels(r, [mid - 0.42, mid + 0.52], 0.4, worn ? C.metal : C.lid, worn ? C.tinDark : look.main);
      if (has.has('stripes')) { const n = 12; for (const s of [1, -1]) m.at(mid, 0, s * (s0 + 0.13), s < 0 ? Math.PI : 0, () => boards(m, [-long / 2, long / 2], [0.05, fl + 0.05], 0, n, true, (i) => cloth(h, i))); }
      for (const x of [xa + 0.3, xb - 0.2]) for (const s of [-1, 1]) box(p, 0.08, fl, 0.08, x, fl / 2, s * (s0 - 0.15), C.iron);
      for (const s of [-1, 1]) m.bar([xa + 0.02, 0.5, s * 0.6], [xa - 0.72, 0.5, 0], 0.1, C.iron);
      box(p, 0.24, 0.12, 0.14, xa - 0.72, 0.52, 0, C.steel); m.round(0.05, 0.05, 0.5, xa - 0.5, 0, 0.12, C.metal, 5);
      if (has.has('gas') || worn) gas(r, xa - 0.26, 0.56); else box(p, 0.4, 0.5, 0.66, xa - 0.26, 0.8, 0, C.steel);
      place(p, xb, 0, 0, Math.PI / 2, () => { box(p, 0.8, 1.9, 0.03, 0, 1.6, 0.012, worn ? C.patch[1]! : look.main); box(p, 0.42, 0.42, 0.03, 0, 2.1, 0.03, C.dark); box(p, 0.05, 0.18, 0.05, 0.3, 1.5, 0.03, C.dark); for (const u of [-0.96, 0.96]) box(p, 0.16, 0.1, 0.03, u, 0.8, 0.02, C.sauce[0]!); });
      if (worn) rust(r);
      if (has.has('patch')) box(p, 0.7, 0.5, 0.012, -1.72, 2.5, s0 + 0.008, C.patch[look.index % 3]!);
      // The roof: bare and patched, with hatches, or with a cooler and a row of pennants.
      if (plan.top === 'plain') { m.sheet([[0.2, -0.7], [1.3, -0.62], [1.24, 0.1], [0.24, 0]], rf + 0.115, worn ? C.dark : C.tinDark); m.round(0.09, 0.09, 0.4, -1.3, rf + 0.1, -0.5, C.metal, 6); box(p, 0.5, 0.2, 0.5, -0.4 * side, rf + 0.2, -0.5, C.tin); } else if (plan.top === 'vents') hatches(r, 2, rf + 0.1); else { box(p, 0.95, 0.34, 0.8, -1.2 * side, rf + 0.27, -0.4, C.lid, C.tin); for (const k of [0, 1, 2]) box(p, 0.7, 0.03, 0.02, -1.2 * side, rf + 0.18 + k * 0.08, 0.01, C.metal); m.round(0.08, 0.08, 0.5, 1.6, rf + 0.1, -0.6, C.metal, 6); }
      if (has.has('flag')) for (const x of [xa + 0.12, xb - 0.12]) pennant(h, x, rf + 0.08, s0 - 0.12);
      box(p, ow + 0.3, 0.07, 0.48, om, sill - 0.02, s0 + 0.24, worn ? C.wood : C.steel); for (const s of [-1, 1]) m.bar([om + s * ow * 0.46, sill - 0.36, s0 + 0.02], [om + s * ow * 0.46, sill - 0.06, s0 + 0.4], 0.04, C.metal);
      goods(h, plan.goods[0], om - 1.02 + plan.tone * 0.16, sill + 0.02, s0 + 0.22); goods(h, plan.goods[1], om + 0.1, sill + 0.02, s0 + 0.22); sauces(p, om + 0.95, sill + 0.02, s0 + 0.24);
      menu(r, 2.38, 2, s0 + 0.03, 0.6, 0.84);
      if (!worn) badge(h, -1.76, 1.12, s0 + 0.03, 0.2);
    });
    const [ay, az, by, bz] = awning as [number, number, number, number], n = 11, w = ow / 2 + 0.28, flap: Canopy = { wide: w, deep: bz, eave: by, rise: 0, ridge: 0, stripes: 1 };
    m.at(om, 0, 0, 0, () => {
      for (let i = 0; i < n; i++) { const a = w * ((2 * i) / n - 1), c = w * ((2 * i + 2) / n - 1); m.quad([a, by, bz], [c, by, bz], [c, ay, az], [a, ay, az], thin(cloth(h, i))); }
      hem(m, flap, { high: 0.18, pieces: n, scallops: has.has('scallops'), torn: worn ? 0.12 : 0, front: true, next }, (i) => cloth(h, i + 1));
      for (const s of [-1, 1]) m.bar([s * (w - 0.1), 1.9, az + 0.01], [s * (w - 0.1), by, bz - 0.06], 0.045, C.metal);
    });
    if (has.has('lights')) { lamps(p, [om - w, by - 0.12, bz + 0.05], [om, by - 0.12, bz + 0.05], 6, 0.07, C.bulb, C.dark); lamps(p, [om, by - 0.12, bz + 0.05], [om + w, by - 0.12, bz + 0.05], 6, 0.07, C.bulb, C.dark); }
    p.solid.round(0.18, 0.22, 0.66, 2.78, 0, 1.1, C.bin, 7);
    if (has.has('pair')) p.solid.round(0.18, 0.22, 0.66, 2.28, 0, 1.1, C.binToo, 7);
    if (has.has('planters')) for (const x of [-1.5, 1.7]) planter(h, x, 1.05);
    if (has.has('boxes')) boxes(h, 1.6, 0.95);
  },
};

/** Draws one of the older stands round its own middle, from its look and the food that its name stands for. The sign is drawn by stands.ts. */
export function drawHut(p: Parts, kind: HutKind, look: StandLook, words: string): void {
  const plan = hutPlan(kind, look.index, look.grade), worn = plan.has.has('worn'), { side, floor, roof, back, front, window: [left, right] } = data.trailer as typeof data.trailer & { window: [number, number] };
  const rig: Rig = { p, look, words, food: foodOf(words), main: look.main, second: look.second, tired: worn, wrap: false, side, floor, roof, back, front, left, right, index: look.index };
  DRAW[kind]({ p, look, plan, words, next: luckOf(data.seed * 31, look.index), worn, rig });
}

/** True when a body is one of the three older ones. */
export const isHut = (type: string): type is HutKind => type in DRAW;
