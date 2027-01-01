import type { Parts } from './buildings.ts';
import { FURNISH } from './furnish.ts';
import type { Hung, Prop, Things } from './furnish.ts';
import { mixColors } from './ground.ts';
import type { Light } from './ground.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import { thin } from './model.ts';
import type { Model, Vec } from './model.ts';
import { random } from './shapes.ts';
import { STYLE } from './style.ts';

// How the things between the stands look. Where they go is worked out in furnish.ts. All of them are written into two meshes, so a thousand benches are one draw call.

const C = FURNISH.colors, pick = <T>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length]!;

/** What one copy is drawn with: its place in the list, a colour as it is at this fair, and its own luck. */
interface Look { i: number; tone: (color: string) => string; worn: boolean; next: () => number }

const DRAW: Record<Prop, (m: Model, l: Look) => void> = {
  // A picnic table with its two benches, and on most of them an umbrella.
  table: (m, { i, tone, worn }) => {
    const wood = tone(C.wood), dark = tone(C.woodDark), cloth = thin(tone(pick(C.cloth, i * 5 + (i >> 2)))), second = thin(tone(C.second)), open = i % 5 !== 4, tip = worn && i % 7 === 2 ? 0.35 : 0;
    m.box(1.95, 0.09, 0.95, 0, 0.74, 0, wood);
    for (const s of [-1, 1]) { m.box(1.95, 0.08, 0.32, 0, 0.42, s * 0.82, wood); m.box(0.1, 0.42, 1.5, s * 0.7, 0, 0, dark); }
    m.box(0.9, 0.34, 0.12, 0, 0.4, 0, dark);
    if (!open) return;
    m.bar([0, 0.8, 0], [tip, 2.95, 0], 0.07, C.pole);
    const at = (k: number, r: number, y: number): Vec => [Math.sin((k * Math.PI) / 4) * r + tip, y + (tip ? Math.sin((k * Math.PI) / 4) * 0.25 : 0), Math.cos((k * Math.PI) / 4) * r], top: Vec = [tip, 3.1, 0];
    for (let k = 0; k < 8; k++) { const ink = i % 3 ? cloth : k % 2 ? second : cloth; m.tri(at(k, 1.65, 2.35), at(k + 1, 1.65, 2.35), top, ink); m.quad(at(k, 1.65, 2.12), at(k + 1, 1.65, 2.12), at(k + 1, 1.65, 2.35), at(k, 1.65, 2.35), k % 2 ? cloth : second); }
  },
  bench: (m, { tone }) => {
    const wood = tone(C.wood);
    for (const z of [-0.14, 0.14]) m.box(1.9, 0.07, 0.23, 0, 0.46, z, wood);
    m.box(1.9, 0.32, 0.06, 0, 0.64, -0.29, wood);
    for (const s of [-0.75, 0.75]) { m.box(0.08, 0.46, 0.5, s, 0, 0, C.iron); m.box(0.08, 0.56, 0.07, s, 0.46, -0.34, C.iron); }
  },
  bin: (m, { tone }) => { m.round(0.29, 0.35, 0.92, 0, 0, 0, tone(C.bin), 7); m.round(0.39, 0.39, 0.1, 0, 0.92, 0, tone(C.lid), 7); m.round(0.2, 0.2, 0.03, 0, 1.02, 0, C.hole, 6); },
  // A wooden box of flowers. At a worn fair most have gone to leaf.
  planter: (m, { i, tone, worn, next }) => {
    m.box(1.7, 0.5, 0.75, 0, 0, 0, tone(C.wood)); m.box(1.82, 0.09, 0.87, 0, 0.5, 0, tone(C.woodDark), C.soil);
    for (let k = 0; k < 4; k++) m.round(0.26, 0.16, 0.26, -0.6 + k * 0.4, 0.57, (k % 2 ? 0.1 : -0.1), pick(C.leaf, k), 5);
    for (let k = 0; k < (worn ? 2 : 7); k++) m.box(0.15, 0.13, 0.15, (next() - 0.5) * 1.4, 0.8, (next() - 0.5) * 0.45, tone(pick(C.bloom, i + (k >> 1))));
  },
  crates: (m, { i, tone }) => {
    if (i % 3) { m.box(0.85, 0.5, 0.65, 0, 0, 0, tone(pick(C.crate, i))); m.at(0.08, 0.5, 0, 0.3, () => m.box(0.65, 0.42, 0.52, 0, 0, 0, tone(pick(C.crate, i + 1)))); return; }
    for (const s of [-1, 1]) { const ink = tone(pick(C.cooler, i + s)); m.at(s * 0.5, 0, 0, s * 0.12, () => { m.box(0.78, 0.38, 0.46, 0, 0, 0, ink); m.box(0.84, 0.09, 0.5, 0, 0.38, 0, '#f0ede2'); }); }
  },
  bales: (m, { i }) => { const bale = (x: number, y: number, turn: number): void => m.at(x, y, 0, turn, () => { m.box(1.25, 0.55, 0.65, 0, 0, 0, C.hay); for (const q of [-0.3, 0.3]) m.box(0.05, 0.57, 0.67, q, 0, 0, C.band); }); bale(-0.1, 0, 0.1); if (i % 2) bale(0.1, 0.55, 0.4); },
  pallet: (m, { next }) => { for (let k = 0; k < 3; k++) m.at((next() - 0.5) * 0.16, k * 0.15, (next() - 0.5) * 0.16, (next() - 0.5) * 0.2, () => { for (const z of [-0.45, 0, 0.45]) m.box(1.3, 0.04, 0.28, 0, 0.1, z, pick(C.pallet, k)); for (const x of [-0.55, 0.55]) m.box(0.1, 0.1, 1.1, x, 0, 0, C.woodDark); }); },
  plank: (m, { i, next }) => m.box(0.8 + next() * 1.1, 0.06, 0.17, 0, 0.01 + (i % 3) * 0.03, 0, pick(C.plank, i)),
  // A tuft of blades that lean out, seen from both sides.
  weeds: (m, { i, next }) => { const tall = 0.45 + next() * 0.65, list = i % 4 ? C.weeds : C.tuft; for (let k = 0; k < 4; k++) { const a = k * 1.6 + i, s = Math.sin(a), c = Math.cos(a), p: Vec = [-0.1 * c, 0, 0.1 * s], q: Vec = [0.1 * c, 0, -0.1 * s], top: Vec = [s * 0.34, tall * (0.75 + 0.1 * (k % 3)), c * 0.34], ink = pick(list, k + i); m.tri(p, q, top, ink); m.tri(q, p, top, ink); } },
};

/** The things that medium and high both show. The rest are small and only high shows them. */
export const PLAIN: readonly Prop[] = ['table', 'bench', 'bin'];
/** The small things, which only high shows. */
export const SMALL: readonly Prop[] = ['planter', 'crates', 'bales', 'pallet', 'plank', 'weeds'];

/** Draws some kinds of things where the plan has them. */
function drawKinds(p: Parts, things: Things, kinds: readonly Prop[], worn: boolean): void {
  const next = random(FURNISH.seed + kinds.length), tone = (by: number) => (c: string): string => (worn ? mixColors(c, C.faded, by) : c);
  for (const kind of kinds) things[kind].forEach(({ x, z, turn, scale }: Copy, i) => p.solid.at(x, 0, z, turn, () => DRAW[kind](p.solid, { i, worn, next, tone: tone(FURNISH.fade * (0.6 + 0.6 * ((i * 7) % 10) / 10)) }), scale));
}

/** Draws the round planters at the foot of the street's lamps, each with seats round its wall. People walk round them, so every setting shows them. */
export function drawIslands(p: Pick<Parts, 'solid'>, islands: readonly Point[], worn: boolean): void {
  const { wall, high, seat, sides } = FURNISH.islands, m = p.solid, next = random(FURNISH.seed + 9), tone = (c: string): string => (worn ? mixColors(c, C.faded, FURNISH.fade) : c);
  islands.forEach(([x, z], i) => m.at(x, 0, z, i, () => {
    m.round(wall, wall, high, 0, 0, 0, tone(C.stone), sides); m.round(wall * 1.08, wall * 1.08, 0.1, 0, high, 0, tone(C.rim), sides); m.round(wall * 0.86, wall * 0.86, 0.02, 0, high + 0.1, 0, C.soil, sides);
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + i, r = wall * (0.42 + 0.22 * (k % 2)); if (worn && k % 3 === 1) continue; m.round(0.34, 0.16, 0.34 + next() * 0.2, Math.sin(a) * r, high + 0.1, Math.cos(a) * r, worn && k % 2 ? pick(C.tuft, k) : pick(C.leaf, k), 5); }
    for (let k = 0; k < (worn ? 4 : 14); k++) { const a = next() * 6.28, r = wall * 0.78 * Math.sqrt(next()); m.box(0.17, 0.14, 0.17, Math.sin(a) * r, high + 0.42 + next() * 0.14, Math.cos(a) * r, tone(pick(C.bloom, i + (k >> 2)))); }
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, k * (Math.PI / 2), () => { if (worn && (k + i) % 5 === 0) return; m.box(1.7, 0.08, 0.42, 0, 0.44, seat, tone(C.wood)); for (const s of [-0.65, 0.65]) m.box(0.08, 0.44, 0.34, s, 0, seat, C.iron); });
  }));
}

/** Draws the tables, the benches and the bins. */
export const drawProps = (p: Parts, things: Things, worn: boolean): void => drawKinds(p, things, PLAIN, worn);

/** The light that the strings of bulbs throw on the ground at night, a little under each part of them. */
export function spanLights(hung: Hung | undefined, lamps: readonly Point[], worn: boolean): Light[] {
  const { light: L, dead } = FURNISH.strings, power = L.power * (1 - (worn ? dead.worn : dead.tidy));
  return (hung?.spans ?? []).flatMap(({ from, to, cloth }) => { const a = lamps[from]!, b = lamps[to]!, n = cloth ? 0 : Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / L.every); return Array.from({ length: n }, (_, k): Light => { const t = (k + 0.5) / n; return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], reach: L.reach, color: L.color as [number, number, number], power }; }); });
}

/** Draws what only the high settings show: the small things on the ground, the strings of bulbs and pennants from lamp to lamp, and the cloth flags on the lamps. */
export function drawFine(p: Parts, things: Things, hung: Hung, lamps: readonly Point[], worn: boolean): void {
  drawKinds(p, things, SMALL, worn);
  const { strings: S, flags: F } = FURNISH, next = random(FURNISH.seed + 5), tone = (c: string): string => (worn ? mixColors(c, C.faded, FURNISH.fade) : c), high = STYLE.lamps.high, dead = worn ? S.dead.worn : S.dead.tidy, m = p.solid;
  for (const { from, to, cloth } of hung.spans) {
    const a = lamps[from]!, b = lamps[to]!, far = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / far, dz = (b[1] - a[1]) / far, at = (t: number): Vec => [a[0] + (b[0] - a[0]) * t, high - S.sag * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k < S.pieces; k++) m.bar(at(k / S.pieces), at((k + 1) / S.pieces), 0.045, C.wire);
    const count = Math.floor(far / (cloth ? S.pennant : S.bulb));
    let out = false;
    for (let k = 1; k < count; k++) {
      const [x, y, z] = at(k / count);
      if (cloth) { if (worn && next() < dead) continue; const w = 0.22, ink = thin(tone(pick(C.cloth, k))), l: Vec = [x - dx * w, y, z - dz * w], r: Vec = [x + dx * w, y, z + dz * w], low: Vec = [x, y - 0.6, z]; m.tri(low, r, l, ink); m.tri(low, l, r, ink); continue; }
      // Bulbs go out a few at a time, side by side.
      if (k % S.patch === 1) out = next() < dead;
      (out ? p.solid : p.glow).ball(S.size, x, y - 0.13, z, out ? C.out : C.bulb);
    }
  }
  for (const i of hung.flags) {
    const [x, z] = lamps[i]!, [main, second] = pick(C.flag, i * 3 + (i >> 3)) as [string, string], w = F.wide, u = F.off;
    m.at(x, 0, z, i % 2 ? 0 : Math.PI / 2, () => {
      m.box(w + u, 0.05, 0.05, (w + u) / 2, F.top, 0, C.iron);
      const low = F.top - F.high * (worn && i % 3 === 0 ? 0.6 : 1), x0 = u * 0.5, x1 = x0 + w, cloth = (a: number, b: number, ink: string): void => { m.quad([x0, a, 0], [x1, a, 0], [x1, b, 0], [x0, b, 0], ink); m.quad([x1, a, 0], [x0, a, 0], [x0, b, 0], [x1, b, 0], ink); };
      cloth(low, low + 0.28, thin(tone(second))); cloth(low + 0.28, F.top, thin(tone(main)));
    });
  }
}
