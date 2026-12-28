import { Color } from 'three';
import { Model } from './model.ts';
import type { Vec } from './model.ts';
import { drawBaked, isBaked, stillPoses } from './models.ts';
import { ANIMAL_LOOKS } from './pens.ts';
import type { Animal, AnimalSetting } from './pens.ts';

// One shape for each kind of animal, standing at the origin and looking along +z. White parts take the animal's own coat colour.
// In the modeled setting the baked models take the place of these, for every kind that has one.

const COAT = '#ffffff', HOOF = '#3b332d', DARK = '#2a2624', PALE = '#efe6d6';

/** A rounded body along z through a few rings, each given as its place, half its width, its underside and its back. The colour can change from ring to ring and round the body. */
function barrel(m: Model, rings: readonly (readonly [number, number, number, number])[], color: (ring: number, side: number) => string = () => COAT): void {
  const at = ([z, w, low, high]: readonly [number, number, number, number], i: number): Vec => { const a = ((i + 0.5) / 8) * 2 * Math.PI; return [Math.sin(a) * w * 1.08, (low + high) / 2 + (Math.cos(a) * (high - low) * 1.08) / 2, z]; };
  rings.slice(1).forEach((b, k) => { const a = rings[k]!; for (let i = 0; i < 8; i++) m.quad(at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), color(k, i)); });
  const first = rings[0]!, last = rings.at(-1)!;
  for (let i = 1; i < 7; i++) { m.tri(at(last, 0), at(last, i + 1), at(last, i), color(rings.length - 2, 7)); m.tri(at(first, 0), at(first, i), at(first, i + 1), color(0, 7)); }
}

/** Four straight legs with hooves. */
function legs(m: Model, across: number, along: number, high: number, thick: number, color = COAT): void {
  for (const x of [-across, across]) for (const z of [-along, along]) { m.box(thick, high, thick, x, 0.1, z, color); m.box(thick * 1.12, 0.12, thick * 1.12, x, 0, z, HOOF); }
}

/** A pair of ears, or horns when they are thin and tall. */
function pair(m: Model, w: number, h: number, d: number, x: number, y: number, z: number, color: string): void { for (const s of [-1, 1]) m.box(w, h, d, s * x, y, z, color); }

/** A dairy cow: a deep square body with patches, a broad head and short horns. */
export function cow(): Model {
  const m = new Model();
  legs(m, 0.3, 0.75, 0.75, 0.2);
  // The patches lie on some faces of the body only, so no two sides match.
  barrel(m, [[-1.1, 0.3, 0.9, 1.6], [-0.75, 0.42, 0.72, 1.66], [-0.2, 0.46, 0.64, 1.6], [0.35, 0.45, 0.66, 1.6], [0.85, 0.36, 0.76, 1.66], [1.1, 0.22, 1, 1.6]], (k, i) => (['1-1', '1-2', '1-0', '2-1', '3-6', '3-5', '3-7', '2-6', '4-2', '0-6'].includes(`${k}-${i}`) ? '#544d49' : COAT));
  m.box(0.34, 0.2, 0.42, 0, 0.6, -0.5, '#e8b7a8');
  m.bar([0, 1.4, 0.9], [0, 1.68, 1.4], 0.42, COAT);
  m.box(0.42, 0.44, 0.6, 0, 1.42, 1.55, COAT);
  m.box(0.36, 0.26, 0.2, 0, 1.42, 1.93, '#d9a99a');
  pair(m, 0.26, 0.1, 0.14, 0.32, 1.72, 1.36, COAT);
  pair(m, 0.07, 0.22, 0.07, 0.17, 1.84, 1.4, PALE);
  pair(m, 0.05, 0.08, 0.08, 0.2, 1.68, 1.72, DARK);
  m.bar([0, 1.5, -1.05], [0, 0.7, -1.18], 0.09, COAT);
  return m;
}

/** A pig: a low round barrel, a flat snout and lop ears. */
export function pig(): Model {
  const m = new Model();
  legs(m, 0.2, 0.36, 0.28, 0.15);
  barrel(m, [[-0.72, 0.16, 0.5, 0.82], [-0.52, 0.32, 0.3, 0.94], [0, 0.37, 0.24, 0.96], [0.42, 0.3, 0.3, 0.92], [0.72, 0.19, 0.46, 0.84], [0.88, 0.12, 0.5, 0.74]]);
  m.box(0.22, 0.2, 0.14, 0, 0.52, 0.9, '#d98c86');
  pair(m, 0.16, 0.06, 0.2, 0.17, 0.86, 0.68, COAT);
  pair(m, 0.05, 0.06, 0.05, 0.14, 0.74, 0.83, DARK);
  m.box(0.06, 0.18, 0.06, 0, 0.7, -0.68, COAT);
  return m;
}

/** A sheep: a lumpy fleece on thin legs with a dark face. */
export function sheep(): Model {
  const m = new Model();
  legs(m, 0.17, 0.3, 0.4, 0.1, '#4a423c');
  for (const [x, y, z, r] of [[0, 0.78, 0.2, 0.42], [0, 0.8, -0.26, 0.44], [0.1, 0.92, 0, 0.36]] as const) m.ball(r, x, y, z, COAT, { tall: 0.88, rough: 0.08 });
  m.ball(0.22, 0, 1.06, 0.56, COAT);
  m.box(0.22, 0.3, 0.36, 0, 0.82, 0.72, '#4a423c');
  pair(m, 0.2, 0.07, 0.1, 0.2, 1.02, 0.6, '#4a423c');
  m.box(0.12, 0.2, 0.1, 0, 0.72, -0.7, COAT);
  return m;
}

/** A goat: a narrow body, an upright neck, back-swept horns and a beard. */
export function goat(): Model {
  const m = new Model();
  legs(m, 0.16, 0.34, 0.48, 0.1);
  barrel(m, [[-0.55, 0.14, 0.6, 0.92], [-0.35, 0.21, 0.5, 0.96], [0.05, 0.24, 0.45, 0.92], [0.4, 0.19, 0.52, 0.96], [0.56, 0.11, 0.66, 0.96]], (k, i) => (k === 2 && i > 1 && i < 6 ? PALE : COAT));
  m.bar([0, 0.8, 0.42], [0, 1.18, 0.62], 0.22, COAT);
  m.box(0.22, 0.24, 0.42, 0, 1.06, 0.76, COAT);
  m.box(0.08, 0.2, 0.08, 0, 0.88, 0.9, PALE);
  for (const s of [-1, 1]) m.bar([s * 0.07, 1.28, 0.66], [s * 0.13, 1.54, 0.42], 0.07, '#8d8069');
  pair(m, 0.18, 0.06, 0.1, 0.18, 1.2, 0.62, COAT);
  m.box(0.08, 0.2, 0.08, 0, 0.9, -0.52, COAT);
  return m;
}

/** A horse: long legs, an arched neck with a mane, a long head and a full tail. */
export function horse(): Model {
  const m = new Model();
  legs(m, 0.22, 0.72, 0.95, 0.17);
  barrel(m, [[-1.05, 0.18, 1.2, 1.62], [-0.75, 0.34, 0.98, 1.74], [-0.15, 0.34, 0.92, 1.62], [0.4, 0.33, 0.92, 1.62], [0.8, 0.29, 0.98, 1.72], [1.05, 0.17, 1.15, 1.6]]);
  m.bar([0, 1.45, 0.75], [0, 2.1, 1.25], 0.4, COAT);
  m.bar([0, 1.75, 0.68], [0, 2.32, 1.1], 0.14, DARK);
  m.bar([0, 2.18, 1.18], [0, 1.82, 1.78], 0.28, COAT);
  m.box(0.2, 0.2, 0.18, 0, 1.68, 1.76, DARK);
  pair(m, 0.08, 0.18, 0.07, 0.1, 2.28, 1.14, COAT);
  m.bar([0, 1.6, -0.95], [0, 0.75, -1.18], 0.18, DARK);
  return m;
}

/** Every kind of animal that is built in code, by its name. */
export const ANIMALS: Readonly<Record<string, () => Model>> = { cow, pig, sheep, goat, horse };

/** Which way a kind is made in a setting. The goat has no model, so the code makes it in both. */
export const makerOf = (kind: string, setting: AnimalSetting): AnimalSetting => (setting === 'modeled' && isBaked(kind) ? 'modeled' : 'code');

/** How many poses a modeled kind can stand in. */
export const posesOf = (kind: string): number => stillPoses(kind);

/** The pose of one animal of many. Neighbours in the list never share one. */
export const poseOf = (index: number, poses: number): number => (index + Math.floor(index / 5) * 2) % poses;

/** The colour of every part of a modeled animal, from its coat. In the data a part takes the coat itself, one colour for all, or a colour for each coat. */
export function partColors(kind: string, coat: string): Record<string, string> {
  const parts = (ANIMAL_LOOKS.parts as Record<string, Record<string, string | Record<string, string>>>)[kind]!;
  return Object.fromEntries(Object.entries(parts).map(([part, look]) => [part, typeof look === 'object' ? (look[coat] ?? look.other ?? coat) : look === 'coat' ? coat : look]));
}

const built = new Map<string, Model>(), mixed = new Map<string, string>(), paint = new Color(), over = new Color();

/** A colour with a coat over it, mixed the way the graphics card mixes a copy's own colour in. */
function tinted(color: string, coat: string): string {
  const key = color + coat;
  if (!mixed.has(key)) mixed.set(key, `#${paint.set(color).multiply(over.set(coat)).getHexString()}`);
  return mixed.get(key)!;
}

/** Draws one animal at the origin, made the way its setting asks. The pose only counts for a modeled one. */
export function drawAnimal(m: Model, kind: string, coat: string, pose: number, setting: AnimalSetting): void {
  if (makerOf(kind, setting) === 'modeled') return drawBaked(m, kind, pose, partColors(kind, coat));
  if (!built.has(kind)) built.set(kind, ANIMALS[kind]!());
  const { points: p, colors } = built.get(kind)!, at = (i: number): Vec => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
  for (let i = 0; i < colors.length; i += 3) m.tri(at(i), at(i + 1), at(i + 2), tinted(colors[i]!, coat));
}

/** All the animals of the modeled setting, drawn where they stand into one model for each barn. That is as many models as there are kinds built in code, so it takes no more draw calls, and a barn out of view is left out whole. */
export function herdsOf(animals: readonly Animal[]): Model[] {
  const herds = new Map<string, Model>();
  animals.forEach((a, i) => {
    if (!herds.has(a.barn)) herds.set(a.barn, new Model());
    const m = herds.get(a.barn)!, pose = makerOf(a.kind, 'modeled') === 'modeled' ? poseOf(i, posesOf(a.kind)) : 0;
    m.at(a.x, 0, a.z, a.turn, () => drawAnimal(m, a.kind, a.color, pose, 'modeled'), a.scale);
  });
  return [...herds.values()];
}
