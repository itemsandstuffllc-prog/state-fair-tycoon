import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { foodOf, paintFood } from './foods.ts';
import type { Food } from './foods.ts';
import { mixColors } from './ground.ts';
import type { Point } from './map.ts';
import { flat, hull, lean, oval, rod, slab } from './pieces.ts';
import data from './rigs.json';
import { random } from './shapes.ts';
import { bothSides, signFace, signQuad } from './signs.ts';
import type { StandLook } from './stands.ts';

// Food trucks in two bodies, and a food trailer on two axles. All are drawn round their own middle with the serving window toward +z and the driver's end toward -x.
// Grade 1 is a plain old one with rust and a painted sheet for a sign. From grade 2 a name band runs along the roofline. From grade 3 pictures of the food cover the sides, and grade 4 adds a sign on the roof with a light bar.

/** The measures and colours of the trucks and the trailer. They live in rigs.json. */
export const RIGS = data;

/** The bodies that this file draws. */
export type RigKind = 'step' | 'van' | 'tandem';

const C = data.colors, T = data.tired;
type Size = { half: number; side: number; floor: number; roof: number; nose: number; window: number[]; wrapped?: number[] };

/** Everything the parts of one truck or trailer have to know about it. The window runs from left to right. */
export interface Rig { p: Parts; look: StandLook; words: string; food: Food; main: string; second: string; tired: boolean; wrap: boolean; side: number; floor: number; roof: number; back: number; front: number; left: number; right: number; index: number }

function rigOf(p: Parts, kind: RigKind, look: StandLook, words: string): Rig {
  const s = data[kind] as Size, wrap = look.grade > 2, [a, b] = (wrap ? s.wrapped ?? s.window : s.window) as [number, number];
  return { p, look, words, food: foodOf(words), main: look.main, second: look.second, tired: look.grade === 1, wrap, side: s.side, floor: s.floor, roof: s.roof, back: s.half - 0.05, front: -s.half + s.nose, left: a - s.half, right: s.half - b, index: words.length };
}

/** A box round its own middle, without an underside. */
const box = (p: Parts, w: number, h: number, d: number, x: number, y: number, z: number, color: string): void => p.solid.box(w, h, d, x, y - h / 2, z, color);

/** Draws on the serving side, and then the same on the far side. Side is 1 for the first and -1 for the other. */
function bothWalls(r: Rig, draw: (side: 1 | -1) => void): void { for (const s of [1, -1] as const) place(r.p, 0, 0, s * r.side, s < 0 ? Math.PI : 0, () => draw(s)); }

/** Wheels on both sides under round wells with a mudguard over each. Twin says how much wider a pair that stands two deep is. */
export function wheels(r: Rig, xs: readonly number[], size: number, hub: string, guard: string, wide = 0.24): void {
  const { p, side } = r;
  for (const x of xs) for (const s of [-1, 1]) {
    p.solid.at(x, size, s * side, s < 0 ? Math.PI : 0, () => {
      flat(p.solid, oval(0, 0, size + 0.09, size + 0.09, 10).map(([a, b]): Point => [a, Math.max(b, -size)]), [0, 0, 0.02], C.well);
      rod(p.solid, [0, 0, 0.1 - wide], [0, 0, 0.1], size, C.tire, { sides: 10 });
      flat(p.solid, oval(0, 0, size * 0.56, size * 0.56, 8), [0, 0, 0.11], hub);
      flat(p.solid, oval(0, 0, size * 0.22, size * 0.22, 6), [0, 0, 0.12], C.metal);
      for (let k = 0; k < 6; k++) { const a = (Math.PI * (k + 0.5)) / 6, q = size + 0.11; lean(p.solid, [(Math.PI * q) / 6 + 0.04, 0.06, 0.2], [Math.cos(a) * q, Math.sin(a) * q, 0.08], guard, { tip: a - Math.PI / 2 }); }
    });
  }
}

/** What can be seen through the window: a lit back wall, a shelf of goods and a steel bench. */
export function inside(r: Rig, y: number): void {
  const { p, side, left, right } = r, w = right - left, m = (left + right) / 2;
  p.glow.box(w + 0.4, 1.4, 0.04, m, y - 0.7, -side + 0.14, C.warm);
  box(p, w, 0.05, 0.34, m, y + 0.2, -side + 0.32, C.steel);
  for (let k = 0; k < 5; k++) box(p, 0.26, 0.28, 0.24, left + (w * (k + 0.6)) / 5.2, y + 0.37, -side + 0.32, [r.main, C.white, r.second][k % 3]!);
  box(p, w * 0.5, 0.86, 0.5, m - w * 0.16, y - 0.85, -side + 0.46, C.metal);
}

/** The cover of the window, held up on two struts so that it shades the counter, and the steel shelf below with sauce bottles on it. */
function hatchAndShelf(r: Rig, y: number, shelf: number, cover: string, under: string, top: string = C.steel): void {
  const { p, side: z, left, right } = r, w = right - left + 0.2, m = (left + right) / 2, d = 0.95, rise = 0.24;
  lean(p.solid, [w, 0.06, d], [m, y + rise / 2, z + d / 2], cover, { back: -Math.atan2(rise, d) });
  p.solid.quad([m - w / 2 + 0.05, y - 0.045, z + 0.03], [m + w / 2 - 0.05, y - 0.045, z + 0.03], [m + w / 2 - 0.05, y + rise - 0.045, z + d - 0.03], [m - w / 2 + 0.05, y + rise - 0.045, z + d - 0.03], under);
  box(p, w + 0.03, 0.1, 0.05, m, y + rise, z + d * 0.98, C.steel);
  for (const s of [-1, 1]) p.solid.bar([m + s * (w / 2 - 0.07), y - 0.62, z + 0.02], [m + s * (w / 2 - 0.07), y + rise * 0.7, z + d * 0.72], 0.045, C.metal);
  box(p, w, 0.07, 0.46, m, shelf, z + 0.23, top);
  for (const s of [-1, 1]) p.solid.bar([m + s * (w / 2 - 0.12), shelf - 0.3, z + 0.02], [m + s * (w / 2 - 0.12), shelf - 0.04, z + 0.38], 0.04, C.metal);
  C.bottles.forEach((c, i) => p.solid.round(0.05, 0.03, 0.26, right - 0.12 - i * 0.14, shelf + 0.03, z + 0.3, c, 5));
  box(p, 0.22, 0.14, 0.15, left + 0.16, shelf + 0.1, z + 0.28, C.white);
}

/** Printed cards beside the window: a picture of the food over lines that stand for the menu. */
export function menu(r: Rig, x: number, y: number, z: number, w: number, h: number): void {
  const { p } = r, dark = !r.tired;
  box(p, w, h, 0.04, x, y, z, dark ? C.board : C.white);
  if (dark) { flat(p.solid, [[-w / 2, h * 0.2], [w / 2, h * 0.2], [w / 2, h / 2], [-w / 2, h / 2]], [x, y, z + 0.022], r.second); paintFood(p.solid, r.food, x, y + h * 0.35, z + 0.024, h * 0.13); }
  for (let k = 0; k < 4; k++) { const v = y + h * (0.08 - k * 0.14); flat(p.solid, [[-w * 0.4, 0], [w * (0.05 + (k % 2) * 0.12), 0], [w * (0.05 + (k % 2) * 0.12), h * 0.05], [-w * 0.4, h * 0.05]], [x, v, z + 0.026], dark ? C.chalk : '#34507a'); flat(p.solid, [[w * 0.26, 0], [w * 0.4, 0], [w * 0.4, h * 0.05], [w * 0.26, h * 0.05]], [x, v, z + 0.026], dark ? r.second : '#a33328'); }
}

/** The name along the roofline on both sides, on a band as long as the body. */
function nameBand(r: Rig, y: number): void {
  const { wide, high } = data.band, long = r.back - r.front, m = (r.front + r.back) / 2;
  bothWalls(r, (s) => {
    box(r.p, long + 0.01, high + 0.1, 0.03, s * m, y, 0.01, r.second);
    signFace(r.p, r.words, { wide, high, x: s * m, y: y - high / 2, z: 0.03, ink: r.main, ground: r.second, lines: 1 });
    for (const k of [-1, 1]) paintFood(r.p.solid, r.food, s * m + k * (wide / 2 + 0.3), y, 0.025, high * 0.46);
  });
}

/** A painted sheet tied down over the edge of the roof, on an old one. It hangs from its upper edge to its lower one, each told as how high and how far out, and a plain flap lies back over the roof. */
function sheet(r: Rig, [y1, z1]: Point, [y0, z0]: Point): void {
  const { wide: w, flap, color } = data.sheet, m = (r.front + r.back) / 2 + 0.2, a = m - w / 2, b = m + w / 2, { solid, signs } = r.p, lift = 0.02;
  signQuad(signs, [a, y0, z0 + lift], [b, y0, z0 + lift], [b, y1, z1 + lift], [a, y1, z1 + lift], { text: r.words, ink: r.main, ground: color, aspect: w / Math.hypot(y1 - y0, z1 - z0), lines: 1 });
  solid.quad([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], color);
  solid.quad([a, y1, z1 + lift], [b, y1, z1 + lift], [b, y1 + lift, z1 - flap], [a, y1 + lift, z1 - flap], color);
}

/** A box sign on a frame on the roof, the same on both faces. */
function roofSign(r: Rig, wide: number, high: number, y: number, z: number): void {
  const { p } = r, m = (r.front + r.back) / 2 + 0.1;
  for (const s of [-1, 1]) { box(p, 0.09, 0.5, 0.09, m + s * wide * 0.34, y + 0.15, z, C.iron); p.solid.bar([m + s * wide * 0.34, y + 0.42, z], [m + s * wide * 0.34, y - 0.05, z - 0.55], 0.05, C.iron); }
  p.solid.box(wide + 0.16, high + 0.16, 0.2, m, y + 0.34, z, r.second);
  p.solid.box(wide, high, 0.28, m, y + 0.42, z, r.main);
  bothSides(p, r.words, { wide: wide - 0.06, high: high - 0.06, x: m, y: y + 0.45, z, off: 0.15, ink: r.second, ground: r.main, lines: 2 });
}

/** A bar of lamps on two arms that lights a sign from its foot. It stays low, because the camera looks down and a bar over the sign would cover the name. */
function lightBar(r: Rig, wide: number, y: number, z: number): void {
  const { p } = r, m = (r.front + r.back) / 2 + 0.1;
  for (const s of [-1, 1]) p.solid.bar([m + s * wide * 0.3, y + 0.1, z], [m + s * wide * 0.3, y + 0.1, z + 0.5], 0.06, r.second);
  p.solid.box(wide * 0.86, 0.1, 0.2, m, y + 0.05, z + 0.5, r.main);
  p.glow.box(wide * 0.82, 0.05, 0.14, m, y + 0.13, z + 0.49, C.light);
}

/** A painted field behind a large picture: the stand's own second colour with rays in it. Across are its two ends, up its foot and its head. */
function field(r: Rig, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], picture: readonly [number, number, number]): void {
  const m = r.p.solid, pale = mixColors(r.second, r.main, 0.3), [x, y, size] = picture, reach = Math.min((y1 - y0) / 2, size * 1.5);
  flat(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [0, 0, 0.012], r.second);
  for (let k = 0; k < 10; k++) {
    // Each ray is cut off at the edge of the field.
    const ray = [0, 0.3].map((q): Point => { const a = k * 0.628 + q, c = Math.cos(a), s = Math.sin(a), long = Math.min(reach * 1.25, c > 0 ? (x1 - x) / c : c < 0 ? (x0 - x) / c : Infinity, s > 0 ? (y1 - y) / s : s < 0 ? (y0 - y) / s : Infinity); return [x + c * long, y + s * long]; });
    flat(m, [[x, y], ...ray], [0, 0, 0.018], pale);
  }
  paintFood(m, r.food, x, y, 0.022, size);
}

/** Flat brown spots low on both sides of an old body. */
export function rust(r: Rig): void {
  const next = random(r.index * 31 + Math.round(r.side * 100));
  bothWalls(r, () => { for (let k = 0; k < T.rusts; k++) { const a = 0.08 + next() * 0.16; flat(r.p.solid, oval(0, 0, a, a * (0.4 + next() * 0.5), 6), [r.front + 0.3 + (r.back - r.front - 0.6) * next(), r.floor + 0.12 + next() * next() * 0.7, 0.045 + k * 0.001], T.rust[k % 3]!); } });
}

/** Hatches propped open along the roof, and a stove pipe. */
export function hatches(r: Rig, n: number, y: number): void {
  const { p } = r, long = r.back - r.front - 0.9;
  for (let k = 0; k < n; k++) {
    const x = r.front + 0.8 + (long * (k + 0.32)) / n, s = k === n - 1 ? -1 : 1, a = 0.5 * s;
    p.solid.box(0.94, 0.08, 1.06, x, y, -0.32, C.steel, C.board);
    lean(p.solid, [0.94, 0.05, 1.08], [x - s * 0.46 + Math.cos(a) * 0.46 * s, y + 0.1 + 0.46 * Math.sin(Math.abs(a)), -0.32], r.tired ? C.roof : r.wrap ? r.main : r.second, { tip: a });
    p.solid.bar([x + s * 0.4, y + 0.08, 0.12], [x + s * 0.3, y + 0.42, 0.12], 0.04, C.iron);
  }
  p.solid.round(0.07, 0.07, 0.5, r.back - 0.3, y, -0.85, C.metal, 6);
  p.solid.round(0.14, 0.1, 0.08, r.back - 0.3, y + 0.5, -0.85, C.metal, 6);
}

/** Two bottles of gas on a frame, behind an old one's hitch. */
export function gas(r: Rig, x: number, y: number): void { for (const z of [-0.2, 0.2]) { r.p.solid.round(0.16, 0.16, 0.5, x, y, z, C.gas, 7); r.p.solid.round(0.13, 0.05, 0.14, x, y + 0.5, z, C.gas, 7); } }

/** Everything round the window opening: walls either side, below and above. */
export function walls(r: Rig, low: number, sill: number, lintel: number, top: number, thick: number, lower: string, upper = lower, waist = low): void {
  const { p, side, front, back, left, right } = r, z = side - thick / 2, long = back - front, m = (front + back) / 2;
  const wall = (x0: number, x1: number, y0: number, y1: number, at: number, d: number): void => { for (const [a, b, c] of [[y0, Math.min(y1, waist), lower], [Math.max(y0, waist), y1, upper]] as const) if (b - a > 0.001) box(p, x1 - x0, b - a, d, (x0 + x1) / 2, (a + b) / 2, at, c); };
  wall(front, back, low, top, -z, thick);
  for (const x of [front, back - thick]) wall(x, x + thick, low, top, 0, side * 2);
  wall(front, left, low, top, z, thick); wall(right, back, low, top, z, thick); wall(left, right, low, sill, z, thick); wall(left, right, lintel, top, z, thick);
  box(p, long, 0.14, side * 2, m, low, 0, C.iron);
}

const DRAW: Record<RigKind, (r: Rig) => void> = {
  // A long, tall step van: flat front, big windshield, and wheels that stand two deep at the back.
  step: (r) => {
    const { p, tired, wrap, side: f, floor: fl, roof: rf, front: xa, back: xb, left: x0, right: x1, look } = r, long = xb - xa, m = (xa + xb) / 2, om = (x0 + x1) / 2, ow = x1 - x0, h = data.step.half, body = tired ? T.step : r.main, trim = tired ? T.stepTrim : r.second;
    walls(r, fl, 1.5, 2.3, rf, 0.1, body);
    box(p, long + 0.02, 0.1, f * 2 + 0.08, m, rf, 0, body);
    hull(p.solid, [[-f, rf + 0.05], [f, rf + 0.05], [f - 0.3, rf + 0.18], [-f + 0.3, rf + 0.18]], xa + 0.06, xb - 0.06, C.roof);
    inside(r, 1.95);
    for (const x of [x0, x1]) box(p, 0.07, 0.82, 0.13, x, 1.9, f - 0.03, C.steel);
    box(p, ow + 0.06, 0.76, 0.03, om, 1.08, f + 0.005, tired ? '#a9acab' : C.steel);
    hatchAndShelf(r, 2.6, 1.47, tired ? T.cover : r.main, trim);
    if (!tired) {
      nameBand(r, 2.86);
      // Small picture cards in a row over the window.
      const n = Math.round(ow / 0.5);
      for (let k = 0; k < n; k++) { const x = x0 + (ow * (k + 0.5)) / n; box(p, 0.27, 0.27, 0.03, x, 2.45, f + 0.005, C.white); paintFood(p.solid, r.food, x, 2.45, f + 0.02, 0.1); }
    }
    bothWalls(r, (s) => {
      box(p, long + 0.01, 0.3, 0.03, s * m, fl + 0.13, 0.012, tired ? trim : wrap ? mixColors(r.main, '#000000', 0.35) : r.second);
      if (!tired) box(p, long + 0.01, 0.06, 0.035, s * m, fl + 0.32, 0.014, wrap ? r.second : r.main);
      if (look.grade === 2) box(p, long + 0.01, 0.07, 0.03, s * m, 1.5, 0.004, r.second);
    });
    if (wrap) {
      const w = xb - x1 - 0.14;
      place(p, 0, 0, f, 0, () => field(r, [x1 + 0.12, xb], [fl + 0.36, 2.6], [x1 + 0.14 + w / 2, 1.78, Math.min(0.78, w * 0.52)]));
      place(p, 0, 0, -f, Math.PI, () => field(r, [-xb, -xa - 1.05], [fl + 0.36, 2.6], [-m - 0.2, 1.76, 0.92]));
      for (const x of [x0 + 0.27, x1 - 0.27]) menu(r, x, 1.06, f + 0.03, 0.4, 0.52);
    } else {
      menu(r, (x1 + xb) / 2 + 0.03, 1.96, f + 0.02, 0.52, 0.68);
      if (!tired) place(p, 0, 0, -f, Math.PI, () => paintFood(p.solid, r.food, -m - 0.4, 2.02, 0.02, 0.5));
    }
    // The cab: windshield, side windows, door lines, mirrors, and a short nose with a grille, lights and a bumper.
    box(p, 0.05, 1.12, f * 2 - 0.24, xa - 0.03, 2.14, 0, C.glass);
    box(p, 0.07, 1.14, 0.07, xa - 0.04, 2.14, 0, body);
    box(p, 0.32, 0.12, f * 2 - 0.06, xa - 0.13, rf - 0.1, 0, body);
    slab(p.solid, [[-0.64, 0.55], [0.05, 0.55], [0.05, 1.68], [-0.05, 1.68], [-0.52, 1.46], [-0.64, 1.34]], f * 2 - 0.1, [xa, 0, 0], body);
    box(p, 0.04, 0.5, 1.2, -h + 0.06, 1.12, 0, C.dark);
    for (let k = 0; k < 4; k++) box(p, 0.05, 0.045, 1.16, -h + 0.045, 0.94 + k * 0.12, 0, C.steel);
    box(p, 0.16, 0.17, f * 2 + 0.08, -h, 0.56, 0, C.steel);
    for (const s of [-1, 1]) {
      box(p, 0.72, 0.92, 0.03, xa + 0.53, 2.08, s * (f + 0.005), C.glass);
      for (const x of [0.1, 0.98]) box(p, 0.03, 1.95, 0.02, xa + x, 1.6, s * (f + 0.012), mixColors(body, '#000000', 0.28));
      p.solid.bar([xa + 0.02, 2.42, s * f], [xa - 0.2, 2.42, s * (f + 0.18)], 0.035, C.dark);
      box(p, 0.06, 0.42, 0.18, xa - 0.2, 2.2, s * (f + 0.2), C.dark);
      rod(p.solid, [-h + 0.1, 1.18, s * 0.86], [-h + 0.03, 1.18, s * 0.86], 0.16, C.lamp);
      box(p, 0.05, 0.09, 0.2, -h + 0.06, 0.9, s * 0.92, C.blinker);
      box(p, 0.03, 0.3, 0.12, xb + 0.02, 1, s * (f - 0.12), C.tail);
    }
    const well = wrap || tired ? C.steel : r.second;
    wheels(r, [xa + 0.42], 0.47, C.hub, well);
    wheels(r, [xb - (wrap ? 1.2 : 0.95)], 0.47, C.hub, well, 0.5);
    hatches(r, look.grade === 4 ? 2 : 3, rf + 0.16);
    p.solid.round(0.2, 0.25, 0.7, xb - 0.2, 0, f + 0.27, C.bin, 7);
    if (tired) { rust(r); sheet(r, [rf + 0.2, f + 0.06], [rf - 0.42, f + 0.08]); }
    if (look.grade === 4) { roofSign(r, 4.2, 1.15, rf + 0.18, 0.75); lightBar(r, 4.2, rf + 0.2, 0.75); }
  },
  // A small old van with round shoulders and ribbed sides, light on top and coloured below.
  van: (r) => {
    const { p, tired, side: f, floor: fl, roof: ty, back: xb, left: x0, right: x1, front: xc, look } = r, h = data.van.half, wy = data.van.waist, up = tired ? T.vanTop : C.cream, low = tired ? T.vanLow : r.second, shade = mixColors(low, '#000000', 0.18), trim = tired ? '#6d7a82' : r.main, chrome = tired ? '#a9aca9' : '#f1ead8', m = (xc + xb) / 2, long = xb - xc, om = (x0 + x1) / 2, ow = x1 - x0, d = f * 2;
    const cap = (k: number, from: number, to: number): void => hull(p.solid, ([[-f, 0], [f, 0], [f - 0.05, 0.16], [f - 0.2, 0.33], [f - 0.48, 0.43], [0, 0.49], [-f + 0.48, 0.43], [-f + 0.2, 0.33], [-f + 0.05, 0.16]] as Point[]).map(([a, b]): Point => [a * k, ty + b * k]), from, to, up);
    cap(1, -h + 0.96, xb - 0.13); cap(0.92, -h + 0.82, -h + 0.96); cap(0.9, xb - 0.13, xb);
    walls(r, fl, wy, ty, ty + 0.01, 0.08, low, up, wy);
    inside(r, 1.68);
    // The cab and its nose.
    slab(p.solid, [[-h + 0.44, wy], [-h + 0.84, ty + 0.02], [xc + 0.02, ty + 0.02], [xc + 0.02, wy]], d, [0, 0, 0], up);
    slab(p.solid, [[-h + 0.74, 1.5], [-h + 0.98, 2.06], [xc - 0.1, 2.06], [xc - 0.1, 1.5]], d + 0.03, [0, 0, 0], C.glass);
    lean(p.solid, [0.05, 0.74, d - 0.26], [-h + 0.605, 1.78, 0], C.glass, { tip: -0.5 });
    slab(p.solid, [[-h + 0.44, fl], [-h + 0.44, wy], [xc + 0.02, wy], [xc + 0.02, fl]], d, [0, 0, 0], low);
    slab(p.solid, [[-h + 0.04, 0.52], [-h + 0.04, 1.08], [-h + 0.12, 1.2], [-h + 0.46, wy], [-h + 0.5, wy], [-h + 0.5, 0.52]], 1.24, [0, 0, 0], low);
    box(p, 0.04, 0.62, 0.82, -h + 0.025, 0.86, 0, C.dark);
    for (let k = 0; k < 5; k++) box(p, 0.04, 0.58, 0.05, -h + 0.01, 0.86, -0.32 + k * 0.16, chrome);
    box(p, 0.12, 0.13, d + 0.08, -h - 0.02, 0.46, 0, chrome);
    box(p, 0.14, 0.12, d - 0.1, xb + 0.06, 0.5, 0, chrome);
    for (const s of [-1, 1]) {
      rod(p.solid, [-h + 0.4, 1.14, s * 0.82], [-h + 0.18, 1.14, s * 0.82], 0.13, low, { end: 0.15, cap: C.lamp });
      box(p, 0.03, 1.5, 0.02, xc - 0.02, 1.3, s * (f + 0.012), shade);
      p.solid.bar([-h + 0.66, 1.75, s * f], [-h + 0.52, 1.82, s * (f + 0.17)], 0.03, C.dark);
      box(p, 0.04, 0.22, 0.2, -h + 0.5, 1.86, s * (f + 0.18), C.hub);
      box(p, 0.03, 0.16, 0.1, xb + 0.02, 0.86, s * (f - 0.14), C.tail);
      // Ribs along the sides, and the line at the waist.
      for (let k = 0; k < 4; k++) box(p, long - 0.04, 0.035, 0.03, m, 0.74 + k * 0.16, s * f, shade);
      box(p, xb + h - 0.44, 0.055, 0.03, (xb - h + 0.44) / 2, wy, s * (f + 0.005), trim);
    }
    wheels(r, [-h + 0.86, xb - 0.62], 0.42, tired ? C.metal : r.main, low);
    // The shelf, and a cloth awning with a scalloped edge.
    for (const x of [x0, x1]) box(p, 0.06, 0.7, 0.12, x, 1.78, f - 0.02, tired ? '#b7ae99' : r.main);
    box(p, ow + 0.2, 0.06, 0.44, om, wy, f + 0.22, tired ? C.metal : C.wood);
    C.bottles.slice(0, 3).forEach((c, i) => p.solid.round(0.05, 0.03, 0.26, x1 - 0.12 - i * 0.14, wy + 0.03, f + 0.3, c, 5));
    const w = ow + 0.42, y = ty + (tired ? 0.08 : 0.28), out = 0.72, drop = tired ? 0.05 : 0.13, n = Math.round(w / 0.3), z0 = f - 0.14, z1 = z0 + out;
    p.solid.quad([om - w / 2, y - drop, z1], [om + w / 2, y - drop, z1], [om + w / 2, y, z0], [om - w / 2, y, z0], tired ? T.cover : r.main);
    p.solid.quad([om - w / 2, y - 0.02, z0], [om + w / 2, y - 0.02, z0], [om + w / 2, y - drop - 0.02, z1], [om - w / 2, y - drop - 0.02, z1], tired ? T.cover : r.main);
    if (!tired) for (let k = 0; k < n; k++) { const a = om - w / 2 + (w * k) / n, u = w / n, c = k % 2 ? r.second : r.main; flat(p.solid, [[0, 0], [0.12 * u, -0.1], [0.5 * u, -0.17], [0.88 * u, -0.1], [u, 0]], [a, y - drop, z1], c); }
    for (const s of [-1, 1]) p.solid.bar([om + s * (w / 2 - 0.12), 1.8, f], [om + s * (w / 2 - 0.12), y - drop, z1 - 0.08], 0.035, C.metal);
    box(p, 0.66, 0.84, 0.05, (x1 + xb) / 2 + 0.03, 1.5, f + 0.03, C.wood);
    menu(r, (x1 + xb) / 2 + 0.03, 1.5, f + 0.06, 0.56, 0.74);
    p.solid.round(0.2, 0.17, 0.16, xb - 0.42, ty + 0.44, 0, C.steel, 7);
    if (tired) { rust(r); sheet(r, [ty + 0.58, f - 0.5], [ty + 0.14, f + 0.08]); return; }
    place(p, 0, 0, -f, Math.PI, () => { signFace(p, r.words, { wide: 2.3, high: 0.5, x: -m - 0.1, y: 1.5, z: 0.02, ink: r.main, ground: C.cream, lines: 1 }); paintFood(p.solid, r.food, -xb + 0.5, 0.98, 0.03, 0.34); });
    if (look.grade === 2) signFace(p, r.words, { wide: 2.3, high: 0.42, x: m - 0.1, y: 0.86, z: f + 0.03, ink: r.main, ground: low, lines: 1 });
    // The better ones carry a sign on the roof that is wider than the cab.
    else roofSign(r, 3.9, look.grade === 4 ? 1.15 : 0.95, ty + 0.44, 0.1);
    if (look.grade === 4) lightBar(r, 3.9, ty + 0.5, 0.1);
  },
  // A box trailer on two axles close together, held level by a leg at each corner.
  tandem: (r) => {
    const { p, tired, wrap, side: f, floor: fl, roof: rf, front: xa, back: xb, left: x0, right: x1, look } = r, h = data.tandem.half, long = xb - xa, m = (xa + xb) / 2, om = (x0 + x1) / 2, ow = x1 - x0, body = tired ? T.tandem : r.main, edge = tired ? '#a9aca9' : '#eceae2';
    walls(r, fl, 1.5, 2.46, rf, 0.09, body);
    p.solid.box(long + 0.06, 0.1, f * 2 + 0.06, m, rf - 0.02, 0, edge, tired ? '#c9c5b9' : wrap ? r.second : '#dcdad2');
    // Pale metal along every edge.
    for (const x of [xa, xb]) for (const s of [-1, 1]) box(p, 0.09, rf - fl, 0.09, x, (rf + fl) / 2, s * f, edge);
    for (const s of [-1, 1]) box(p, long, 0.08, 0.06, m, fl + 0.02, s * f, edge);
    inside(r, 1.95);
    // A sliding window: one pane shut, the other pushed aside.
    for (const x of [x0, x1, x0 + ow * 0.46]) box(p, 0.08, 0.98, 0.12, x, 1.98, f - 0.02, C.white);
    for (const y of [1.52, 2.46]) box(p, ow, 0.07, 0.12, om, y, f - 0.01, C.white);
    box(p, ow * 0.46, 0.88, 0.03, x0 + ow * 0.23, 1.98, f - 0.04, '#51656f');
    hatchAndShelf(r, 2.52, 1.42, tired ? T.cover : r.main, tired ? T.cover : r.second);
    menu(r, xa + 0.42, 2, f + 0.02, 0.62, 0.84);
    if (!tired) nameBand(r, 2.76);
    if (look.grade === 2) bothWalls(r, (s) => box(p, long - 0.08, 0.2, 0.03, s * m, 0.96, 0.006, r.second));
    if (wrap) {
      const n = Math.round(long / 0.95);
      place(p, 0, 0, f, 0, () => { flat(p.solid, [[xa + 0.05, fl + 0.05], [xb - 0.05, fl + 0.05], [xb - 0.05, 1.36], [xa + 0.05, 1.36]], [0, 0, 0.012], r.second); for (let k = 0; k < n; k++) paintFood(p.solid, r.food, xa + (long * (k + 0.5)) / n, 1.02, 0.016, 0.3); paintFood(p.solid, r.food, (x1 + xb) / 2 + 0.05, 1.95, 0.016, 0.42); });
      place(p, 0, 0, -f, Math.PI, () => field(r, [-xb + 0.05, -xa - 0.05], [fl + 0.08, 2.5], [-m, 1.56, 0.86]));
    } else if (tired) { place(p, 0, 0, -f, Math.PI, () => { for (const u of [-1.4, -0.1, 1.2]) box(p, 0.04, 2.1, 0.02, -m + u, 1.75, 0.006, '#c2bdb0'); }); box(p, long - 0.2, 0.16, 0.02, m, fl + 0.2, f + 0.006, r.main); rust(r); } else place(p, 0, 0, -f, Math.PI, () => paintFood(p.solid, r.food, -m, 1.8, 0.02, 0.56));
    wheels(r, [m - 0.24, m + 0.62], 0.38, C.white, tired ? '#9a9d9a' : r.main);
    // Legs, and the tongue with its hitch and its little wheel.
    for (const x of [xa + 0.24, xb - 0.22]) for (const s of [-1, 1]) { box(p, 0.09, fl, 0.09, x, fl / 2, s * (f - 0.14), C.steel); box(p, 0.26, 0.05, 0.26, x, 0.025, s * (f - 0.14), C.metal); }
    for (const s of [-1, 1]) p.solid.bar([xa + 0.02, 0.54, s * 0.72], [-h + 0.16, 0.54, 0], 0.09, C.steel);
    box(p, 0.34, 0.12, 0.14, -h + 0.08, 0.56, 0, C.iron); box(p, 0.06, 0.66, 0.06, -h + 0.36, 0.55, 0.16, C.metal);
    rod(p.solid, [-h + 0.36, 0.13, 0.12], [-h + 0.36, 0.13, 0.2], 0.13, C.tail, { sides: 7 });
    if (look.grade < 3) gas(r, xa - 0.24, 0.6);
    // The door in the end wall, and the tail lights.
    place(p, xb, 0, 0, Math.PI / 2, () => {
      const c = tired ? '#a9aca9' : r.second;
      box(p, 0.92, 1.92, 0.02, 0, 1.62, 0.006, c); box(p, 0.8, 1.8, 0.03, 0, 1.6, 0.012, tired ? '#d6d1c4' : mixColors(r.main, '#000000', 0.1));
      box(p, 0.05, 0.18, 0.05, 0.32, 1.55, 0.03, C.dark); box(p, 0.7, 0.06, 0.06, 0, 0.42, 0.03, C.metal);
      for (const u of [-1.08, 1.08]) box(p, 0.2, 0.1, 0.03, u, 0.78, 0.03, C.tail);
    });
    // An air conditioner on the roof, and a spotlight at each top corner.
    const ax = wrap ? xa + 0.75 : xb - 1.1;
    slab(p.solid, [[-0.52, 0], [0.52, 0], [0.46, 0.3], [0.3, 0.4], [-0.3, 0.4], [-0.46, 0.3]], 0.9, [ax, rf + 0.08, -0.45], tired ? '#cfccc2' : C.cooler);
    for (let k = 0; k < 3; k++) box(p, 0.62, 0.03, 0.92, ax, rf + 0.18 + k * 0.07, -0.45, C.metal);
    p.solid.round(0.07, 0.07, 0.4, xb - 0.35, rf + 0.08, -0.95, C.metal, 6);
    if (!tired) for (const x of [xa + 0.16, xb - 0.16]) { rod(p.solid, [x, 2.86, f + 0.05], [x, 2.8, f + 0.26], 0.08, C.steel, { end: 0.13, cap: C.light, sides: 7 }); p.glow.box(0.12, 0.12, 0.02, x, 2.73, f + 0.27, C.light); }
    if (tired) sheet(r, [rf + 0.12, f + 0.05], [rf - 0.4, f + 0.07]);
    if (look.grade === 4) { roofSign(r, 4, 1.15, rf + 0.08, 0.75); lightBar(r, 4, rf + 0.1, 0.75); }
  },
};

/** Draws a truck or a trailer of one kind and grade round its own middle, with its name and a picture of what it sells. */
export function drawRig(p: Parts, kind: RigKind, look: StandLook, words: string): void { DRAW[kind](rigOf(p, kind, look, words)); }

/** True when a body is one of the trucks or the trailer on two axles. */
export const isRig = (type: string): type is RigKind => type in DRAW;
