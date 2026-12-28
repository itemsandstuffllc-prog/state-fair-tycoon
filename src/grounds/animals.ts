import { Model } from './model.ts';
import type { Vec } from './model.ts';

// One shape for each kind of animal, standing at the origin and looking along +z. White parts take the animal's own coat colour.
// These stand still. They are the other choice on the page's animals switch. The living animals are in flock.ts and herd.ts.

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

/** A donkey: like a horse but smaller and heavier in the head, with long ears, a pale nose and a thin tail. */
export function donkey(): Model {
  const m = new Model();
  legs(m, 0.2, 0.55, 0.68, 0.15);
  barrel(m, [[-0.85, 0.16, 0.92, 1.26], [-0.6, 0.29, 0.72, 1.36], [-0.1, 0.32, 0.64, 1.28], [0.35, 0.3, 0.66, 1.28], [0.65, 0.25, 0.74, 1.34], [0.84, 0.15, 0.9, 1.26]], (_, i) => (i === 3 || i === 4 ? PALE : COAT));
  m.bar([0, 1.14, 0.62], [0, 1.6, 0.96], 0.32, COAT);
  m.bar([0, 1.36, 0.54], [0, 1.78, 0.84], 0.1, DARK);
  m.bar([0, 1.68, 0.92], [0, 1.4, 1.38], 0.27, COAT);
  m.box(0.22, 0.2, 0.18, 0, 1.24, 1.4, PALE);
  for (const s of [-1, 1]) m.bar([s * 0.08, 1.76, 0.88], [s * 0.18, 2.12, 0.8], 0.1, COAT);
  m.bar([0, 1.22, -0.82], [0, 0.72, -0.94], 0.06, COAT);
  m.box(0.1, 0.2, 0.1, 0, 0.55, -0.95, DARK);
  return m;
}

/** A bird on two legs: a body with a tail that points up or back, a neck as long as told, and a bill. */
function bird(size: number, neck: number, tail: number, bill: readonly [number, string], feet: string): Model {
  const m = new Model(), s = size, y = 0.17 * s, top = y + 0.3 * s + neck;
  for (const x of [-0.07, 0.07]) { m.box(0.03 * s, y + 0.04, 0.03 * s, x * s, 0, 0, feet); m.box(0.09 * s, 0.02, 0.13 * s, x * s, 0, 0.03 * s, feet); }
  barrel(m, [[-0.24 * s, 0.05 * s, y + (0.16 + tail * 0.4) * s, y + (0.26 + tail) * s], [-0.12 * s, 0.13 * s, y + 0.03 * s, y + 0.3 * s], [0.06 * s, 0.15 * s, y, y + 0.29 * s], [0.2 * s, 0.09 * s, y + 0.07 * s, y + 0.28 * s]]);
  m.bar([0, y + 0.2 * s, 0.14 * s], [0, top, 0.23 * s], 0.09 * s, COAT);
  m.box(0.11 * s, 0.11 * s, 0.15 * s, 0, top - 0.03 * s, 0.25 * s, COAT);
  m.box(0.05 * s + bill[0] * 0.2, 0.035 * s, bill[0], 0, top, 0.32 * s + bill[0] / 2, bill[1]);
  pair(m, 0.012, 0.025 * s, 0.025 * s, 0.058 * s, top + 0.03 * s, 0.28 * s, DARK);
  return m;
}

/** A hen: a round body with its tail up, a red comb and a short beak. */
export function chicken(): Model {
  const m = bird(1.5, 0.12, 0.14, [0.09, '#e2a13a'], '#d9a441'), top = 0.17 * 1.5 + 0.45 + 0.12;
  m.box(0.03, 0.1, 0.16, 0, top + 0.1, 0.36, '#c9382c');
  m.box(0.05, 0.09, 0.03, 0, top - 0.09, 0.5, '#c9382c');
  return m;
}

/** A duck: low and long, with a flat bill. */
export const duck = (): Model => bird(1.35, 0.08, 0.04, [0.15, '#e79a33'], '#e58a2c');

/** A goose: larger than a duck, on a long straight neck. */
export const goose = (): Model => bird(1.7, 0.42, 0.03, [0.15, '#e58a2c'], '#e58a2c');

/** Every kind of animal that is built in code, by its name. They are all the kinds there are, so the barns hold the same ones in every look. */
export const ANIMALS: Readonly<Record<string, () => Model>> = { cow, pig, sheep, goat, horse, donkey, chicken, duck, goose };
