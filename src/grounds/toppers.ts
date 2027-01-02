import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Food } from './foods.ts';
import type { Point } from './map.ts';
import type { Model, Vec } from './model.ts';
import { lean, slab } from './pieces.ts';
import data from './toppers.json';

// The large food that stands on the roof of a better stand, so that it can be told from afar what is sold there. Each stands on y at its own middle, about two units high.

const C = data.colors, W = data.sizes;

/** A ring, such as a donut, round a spot. It looks along z, and can be a part of a full turn. */
function ring(m: Model, r: number, thick: number, [x, y, z]: Vec, color: string, { from = 0, to = Math.PI * 2, parts = 12, sides = 5 } = {}): void {
  const at = (i: number, k: number): Vec => { const a = from + ((to - from) * i) / parts, b = (k / sides) * 2 * Math.PI, q = r + Math.cos(b) * thick; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z + Math.sin(b) * thick]; };
  for (let i = 0; i < parts; i++) for (let k = 0; k < sides; k++) m.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), color);
}

const ball = (m: Model, r: number, x: number, y: number, z: number, color: string, tall = 1): void => m.ball(r, x, y, z, color, { tall, fine: true });

const DRAW: Record<Food, (m: Model) => void> = {
  corn: (m) => { ball(m, 0.42, 0, 1.12, 0, C.corn, 2.1); for (const s of [-1, 1]) m.ball(0.3, s * 0.32, 0.62, 0, s > 0 ? C.leaf : C.husk, { tall: 2.1 }); },
  lemon: (m) => { ball(m, 0.66, 0, 0.72, 0, C.lemon, 0.95); for (const s of [-1, 1]) m.ball(0.2, s * 0.68, 0.72, 0, C.lemonTip); lean(m, [0.62, 0.06, 0.34], [0.26, 1.4, 0], C.leaf, { tip: 0.35 }); m.round(0.05, 0.04, 0.2, 0, 1.3, 0, C.husk, 5); },
  cup: (m) => { m.round(0.38, 0.54, 1.25, 0, 0, 0, [C.cup, C.red], 12); m.round(0.58, 0.58, 0.1, 0, 1.25, 0, C.cup, 12); m.ball(0.48, 0, 1.38, 0, C.ice, { tall: 0.7 }); m.bar([0.08, 1.3, 0], [0.36, 2.1, 0], 0.11, C.straw); },
  cone: (m) => { m.round(0.05, 0.44, 1.1, 0, 0, 0, [C.cone, C.coneDark], 10); ball(m, 0.52, 0, 1.3, 0, C.cream, 0.88); ball(m, 0.42, 0, 1.78, 0, C.mint, 0.88); m.ball(0.12, 0, 2.18, 0, C.red); },
  dog: (m) => { m.round(0.06, 0.06, 0.6, 0, 0, 0, C.stick, 6); ball(m, 0.38, 0, 1.25, 0, C.batter, 2.2); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) lean(m, [0.46, 0.1, 0.1], [0, 0.72 + k * 0.25, s * 0.34], C.mustard, { tip: k % 2 ? 0.5 : -0.5 }); },
  burger: (m) => { m.round(0.6, 0.68, 0.28, 0, 0.12, 0, C.bun, 12); m.round(0.76, 0.76, 0.1, 0, 0.4, 0, C.leaf, 10); m.round(0.72, 0.72, 0.2, 0, 0.5, 0, C.meat, 12); m.box(1.08, 0.06, 1.08, 0, 0.7, 0, C.mustard); ball(m, 0.7, 0, 0.78, 0, C.bunTop, 0.78); },
  pizza: (m) => { slab(m, [[-0.82, 1.6], [0.82, 1.6], [0, 0]], 0.16, [0, 0.05, 0], C.cheese); m.box(1.8, 0.26, 0.34, 0, 1.58, 0, C.crust); for (const s of [0, Math.PI]) m.at(0, 0, 0, s, () => { for (const [x, y] of data.pepperoni as unknown as Point[]) lean(m, [0.24, 0.24, 0.04], [x, y, 0.1], C.red, { tip: 0.78 }); }); },
  drum: (m) => { ball(m, 0.62, 0, 0.62, 0, C.roast, 1.05); m.round(0.5, 0.14, 0.75, 0, 0.9, 0, C.roast, 10); m.round(0.12, 0.12, 0.5, 0, 1.6, 0, C.bone, 7); for (const s of [-1, 1]) m.ball(0.19, s * 0.13, 2.12, 0, C.bone); },
  taco: (m) => { const shell: Point[] = Array.from({ length: 11 }, (_, i): Point => [Math.cos((i / 10) * Math.PI) * 0.92, 0.05 + Math.sin((i / 10) * Math.PI) * 1.05]); for (const s of [-1, 1]) slab(m, shell, 0.1, [0, 0, s * 0.24], C.shell); for (let k = 0; k < 7; k++) { const a = (k + 0.5) * (Math.PI / 7); m.ball(0.25, Math.cos(a) * 0.78, 0.2 + Math.sin(a) * 0.95, 0, [C.leaf, C.red, C.cheese][k % 3]!); } },
  fries: (m) => { m.round(0.5, 0.66, 1, 0, 0, 0, C.red, 4); m.round(0.62, 0.64, 0.18, 0, 0.55, 0, C.cream, 4); for (let k = 0; k < 11; k++) lean(m, [0.15, 1, 0.15], [-0.36 + (k % 4) * 0.24, 1.2 + ((k * 7) % 4) * 0.11, -0.26 + Math.floor(k / 4) * 0.26], k % 2 ? C.cheese : C.corn, { tip: ((k % 4) - 1.5) * -0.12 }); },
  cake: (m) => { m.round(0.95, 0.95, 0.09, 0, 0, 0, C.plate, 12); for (let k = 0; k < 5; k++) m.at(Math.cos(k * 1.26) * 0.36, 0.28 + (k % 2) * 0.1, Math.sin(k * 1.26) * 0.36, k, () => m.ball(0.38, 0, 0, 0, k % 2 ? C.batter : C.dough, { tall: 0.66 })); m.ball(0.44, 0, 0.66, 0, C.dough, { tall: 0.7 }); m.ball(0.34, 0.05, 0.94, 0, C.sugar, { tall: 0.7 }); m.ball(0.12, 0.05, 1.22, 0, C.red); },
  cloud: (m) => { m.round(0.03, 0.13, 0.9, 0, 0, 0, C.cup, 6); for (const [x, y, r, k] of data.cloud as [number, number, number, number][]) ball(m, r, x, y, 0, k ? C.pink : C.rose); },
  donut: (m) => { ring(m, 0.56, 0.28, [0, 0.86, 0], C.dough); for (const s of [-1, 1]) { ring(m, 0.56, 0.24, [0, 0.86, s * 0.08], C.rose); for (let k = 0; k < 8; k++) lean(m, [0.15, 0.05, 0.05], [Math.cos(k * 0.79) * 0.56, 0.86 + Math.sin(k * 0.79) * 0.56, s * 0.33], [C.cup, C.mustard, C.straw][k % 3]!, { tip: k * 2 }); } },
  curds: (m) => { m.round(0.5, 0.78, 0.75, 0, 0, 0, [C.red, C.cup], 12); for (let k = 0; k < 9; k++) { const a = k * 0.9, r = k < 6 ? 0.45 : 0.18; m.ball(0.29, Math.cos(a) * r, (k < 6 ? 0.86 : 1.18) + (k % 2) * 0.05, Math.sin(a) * r, k % 2 ? C.cheese : C.curd); } },
  pretzel: (m) => { for (const s of [-1, 1]) ring(m, 0.44, 0.15, [s * 0.42, 1.05, 0], C.pretzel, { parts: 9 }); ring(m, 0.56, 0.15, [0, 0.72, 0], C.crust, { from: Math.PI, to: Math.PI * 2, parts: 6 }); for (const s of [-1, 1]) for (const [x, y] of data.salt as unknown as Point[]) m.box(0.09, 0.09, 0.05, x, y, s * 0.15, C.sugar); },
  apple: (m) => { ball(m, 0.64, 0, 0.78, 0, C.apple, 0.95); m.round(0.6, 0.67, 0.4, 0, 0.14, 0, C.caramel, 10); m.round(0.06, 0.06, 0.8, 0, 1.3, 0, C.stick, 6); },
};

/** Draws the food a stand sells, standing on a round foot in the stand's colours. */
export function drawTopper(p: Parts, food: Food, [x, y, z]: Vec, turn: number, size: number, [main, second]: readonly [string, string]): void {
  place(p, x, y, z, turn, () => {
    p.solid.round(W.foot, W.foot, W.up, 0, 0, 0, main, 10);
    p.solid.round(W.foot * 1.1, W.foot * 1.1, 0.07, 0, W.up, 0, second, 10);
    p.solid.at(0, W.up + 0.07, 0, 0, () => DRAW[food](p.solid));
  }, size);
}
