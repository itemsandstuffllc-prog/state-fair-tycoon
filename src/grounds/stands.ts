import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { mixColors } from './ground.ts';
import type { Copy } from './layout.ts';
import { STANDS } from './style.ts';

/** How good a stand looks, from 1, faded and plain, to 4, the brightest. */
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: readonly Grade[] = [1, 2, 3, 4];

/** Everything that decides what a stand looks like. Colours are #rrggbb and already faded by the grade. */
export interface StandLook { type: string; sign: string; main: string; second: string; body: string; grade: Grade }

const pick = <T>(list: readonly T[], i: number): T => list[i % list.length]!;

/** The look of a stand from its place in the count of all stands. The same number and grade always give the same look, and neighbours differ. */
export function standLook(index: number, grade: Grade): StandLook {
  const types = Object.keys(STANDS.types), { fade } = STANDS.grades[grade - 1]!, tone = (c: string): string => mixColors(c, STANDS.faded, fade);
  // Each row of four holds every type once, and the next row starts two further on.
  const type = pick(types, index * 3 + Math.floor(index / 4) * 2), [main, second] = pick(STANDS.pairs, index * 3) as [string, string];
  return { type, sign: pick(STANDS.signs, index + Math.floor(index / 12)), main: tone(main), second: tone(second), body: tone(pick(STANDS.bodies, index * 2 + Math.floor(index / 5))), grade };
}

const DARK = '#2b2d33', STEEL = '#a8adb0', WARM = '#ffd48a';

/** Stripes or one plain colour, whichever the grade allows. */
const stripe = (l: StandLook, i: number): string => (STANDS.grades[l.grade - 1]!.stripes && i % 2 ? l.second : l.main);

/** A flap over the counter that slopes down toward the guests, striped along its length. */
function awning(p: Parts, l: StandLook, wide: number, x: number, high: number, z: number, out: number, drop: number): void {
  const n = 8, w = wide / n;
  for (let i = 0; i < n; i++) {
    const a = x - wide / 2 + i * w, c = stripe(l, i);
    p.solid.quad([a, high - drop, z + out], [a + w, high - drop, z + out], [a + w, high, z], [a, high, z], c);
    p.solid.quad([a, high - drop - 0.32, z + out], [a + w, high - drop - 0.32, z + out], [a + w, high - drop, z + out], [a, high - drop, z + out], stripe(l, i + 1));
    // The underside, seen from low down behind it.
    p.solid.quad([a, high - 0.03, z], [a + w, high - 0.03, z], [a + w, high - drop - 0.03, z + out], [a, high - drop - 0.03, z + out], c);
  }
}

const BODIES: Record<string, (p: Parts, l: StandLook) => void> = {
  // A box on wheels with its hitch showing and a wide awning folded out over the counter.
  trailer: (p, l) => {
    p.solid.box(5.4, 2.5, 2.3, 0.45, 0.6, -0.6, l.body, mixColors(l.body, '#ffffff', 0.25));
    p.solid.box(5.5, 0.22, 2.4, 0.45, 0.95, -0.6, l.main);
    p.solid.box(5.2, 0.2, 2, 0.45, 0.42, -0.6, DARK);
    for (const x of [-0.3, 0.75]) for (const z of [-1.78, 0.58]) p.solid.at(x, 0.42, z, Math.PI / 2, () => p.solid.wheel(0.42, 0.24, 0, 0, 0, DARK, STEEL));
    for (const z of [-1.2, 0]) p.solid.bar([-2.2, 0.5, z], [-3.3, 0.5, -0.6], 0.12, STEEL);
    p.solid.box(0.4, 0.7, 0.6, -2.7, 0.55, -0.6, '#d9dee1');
    p.glass.box(3.9, 1.05, 0.08, 0.75, 1.65, 0.56, WARM);
    p.solid.box(4.2, 0.1, 0.5, 0.75, 1.5, 0.8, STANDS.wood);
    p.solid.box(1, 0.35, 0.8, 2, 3.1, -1, STEEL);
    awning(p, l, 4.4, 0.75, 2.95, 0.56, 1.5, 0.45);
  },
  // A truck with a cab at one end, a rounded nose and a serving window in its side.
  truck: (p, l) => {
    p.solid.box(4.4, 2.8, 2.2, 0.95, 0.5, -0.5, l.main, mixColors(l.main, '#ffffff', 0.35));
    p.solid.box(4.44, 0.5, 2.24, 0.95, 0.75, -0.5, l.second);
    p.solid.box(1.35, 1.9, 2, -1.9, 0.5, -0.5, l.main);
    p.solid.box(0.75, 0.95, 1.9, -2.9, 0.5, -0.5, l.second);
    p.glass.box(0.08, 0.8, 1.6, -2.6, 1.5, -0.5, WARM);
    p.glass.box(0.8, 0.7, 2.06, -2, 1.55, -0.5, WARM);
    for (const x of [-2.4, 2.1]) for (const z of [-1.55, 0.55]) p.solid.at(x, 0.48, z, Math.PI / 2, () => p.solid.wheel(0.48, 0.28, 0, 0, 0, DARK, STEEL));
    for (const z of [-1.2, 0.2]) p.glow.box(0.06, 0.24, 0.24, -3.3, 0.85, z, '#ffe9b8');
    p.glass.box(2.7, 1, 0.08, 1.1, 1.75, 0.62, WARM);
    p.solid.box(2.9, 0.1, 0.5, 1.1, 1.6, 0.85, '#d9dee1');
    // The window's own flap, propped straight out.
    p.solid.box(2.9, 0.1, 1.1, 1.1, 2.85, 1.15, l.second);
    p.solid.box(0.7, 0.4, 0.7, 2.3, 3.3, -0.9, STEEL);
    p.solid.box(0.7, 0.3, 0.7, 0, 3.3, -0.9, '#d9dee1');
  },
  // Four poles, a peaked top in stripes, and a table with a cloth round three sides.
  tent: (p, l) => {
    const w = 2.35, eave = 2.5, peak = 4.5;
    for (const x of [-w, w]) for (const z of [-w, w]) p.solid.box(0.12, eave, 0.12, x, 0, z, '#d9dee1');
    const edge = [[-w, w], [w, w], [w, -w], [-w, -w]] as const, n = 6;
    edge.forEach(([a, b], k) => {
      const [c, d] = edge[(k + 1) % 4]!, at = (t: number): readonly [number, number] => [(a + (c - a) * t) * 1.08, (b + (d - b) * t) * 1.08];
      for (let i = 0; i < n; i++) {
        const [e, f] = at(i / n), [g, h] = at((i + 1) / n), color = stripe(l, i);
        p.solid.tri([e, eave, f], [g, eave, h], [0, peak, 0], color);
        p.solid.quad([e, eave - 0.4, f], [g, eave - 0.4, h], [g, eave, h], [e, eave, f], stripe(l, i + 1));
      }
    });
    p.solid.box(0.12, 0.5, 0.12, 0, peak - 0.1, 0, l.second);
    p.solid.box(4.2, 0.95, 0.7, 0, 0, 1.75, l.main, '#efe6d0');
    for (const x of [-1.9, 1.9]) p.solid.box(0.6, 0.95, 2.6, x, 0, 0.2, l.second, '#efe6d0');
    for (const x of [-1.2, 0, 1.2]) p.solid.box(0.4, 0.35, 0.35, x, 0.95, 1.75, l.body);
    p.solid.box(1.6, 1.3, 0.7, 0, 0, -1.4, STEEL);
    p.glow.box(3.6, 0.1, 0.1, 0, eave - 0.3, 1.9, WARM);
  },
  // A small square hut of boards with a flat roof that hangs over its counter.
  booth: (p, l) => {
    const board = mixColors(l.body, STANDS.wood, 0.6), post = l.main;
    p.solid.box(3.2, 1.05, 2.4, 0, 0, -0.4, board);
    for (let i = 0; i < 6; i++) p.solid.box(0.06, 1.05, 0.05, -1.35 + i * 0.54, 0, 0.82, mixColors(board, '#3a2a1c', 0.45));
    p.solid.box(3.2, 1.6, 0.12, 0, 1.05, -1.54, board);
    for (const x of [-1.55, 1.55]) { p.solid.box(0.12, 1.6, 1.2, x, 1.05, -1, board); p.solid.box(0.18, 2.6, 0.18, x, 0, 0.75, post); }
    p.glass.box(2.9, 1.2, 0.06, 0, 1.2, -1.42, WARM);
    p.solid.box(3.6, 0.12, 0.7, 0, 1.05, 0.95, l.main);
    p.solid.box(4, 0.2, 3.6, 0, 2.6, -0.2, l.second, mixColors(l.main, '#ffffff', 0.1));
    p.solid.box(4.04, 0.26, 0.08, 0, 2.55, 1.62, l.main);
    for (const x of [-1.1, 0.3]) p.solid.box(0.7, 0.5, 0.6, x, 0, 1.5, STANDS.wood);
  },
};

/** The sign shapes. They stand on y, over z, and grow with the grade. None carries letters. */
const SIGNS: Record<string, (p: Parts, l: StandLook, y: number, z: number, hang: number) => void> = {
  // One board standing on the roof, with a lighter panel in it and a raised middle.
  board: (p, l, y, z) => {
    const h = 1.5 * STANDS.grades[l.grade - 1]!.tall;
    for (const x of [-1.2, 1.2]) p.solid.box(0.14, 0.4, 0.2, x, y, z - 0.1, DARK);
    p.solid.box(3.8, h, 0.2, 0, y + 0.3, z, l.main);
    p.solid.box(1.8, 0.35, 0.2, 0, y + 0.3 + h, z, l.main);
    for (const f of [-1, 1]) p.solid.box(3.3, h * 0.6, 0.05, 0, y + 0.3 + h * 0.2, z + f * 0.11, l.second);
    bulbs(p, l, 3.8, y + 0.36, z + 0.16);
  },
  // Cloth between two poles, with a band along its top and bottom.
  banner: (p, l, y, z) => {
    const h = 2.2 * STANDS.grades[l.grade - 1]!.tall, low = y + h - 1.15;
    for (const x of [-2, 2]) { p.solid.box(0.12, h + 0.2, 0.12, x, y, z, '#d9dee1'); p.solid.box(0.24, 0.24, 0.24, x, y + h + 0.2, z, l.main); }
    p.solid.box(3.9, 1.1, 0.06, 0, low, z, l.second);
    for (const v of [0, 0.86]) p.solid.box(3.92, 0.24, 0.09, 0, low + v, z, l.main);
    bulbs(p, l, 3.9, low + 1.16, z + 0.08);
  },
  // A post at the corner with an arm, and a round-cornered sign hanging from it.
  hanging: (p, l, y, z, hang) => {
    const h = 2 * STANDS.grades[l.grade - 1]!.tall, top = y + h, x = hang - 1;
    p.solid.box(0.16, h + 0.2, 0.16, hang, y, z, DARK);
    p.solid.box(2.2, 0.12, 0.12, x, top, z, DARK);
    for (const q of [-0.6, 0.4]) p.solid.box(0.05, 0.3, 0.05, x + q, top - 0.3, z, DARK);
    const tall = h * 0.62;
    p.solid.box(1.7, tall, 0.16, x - 0.1, top - 0.3 - tall, z, l.main);
    for (const f of [-1, 1]) p.solid.box(1.3, tall * 0.7, 0.05, x - 0.1, top - 0.3 - tall * 0.85, z + f * 0.09, l.second);
    bulbs(p, l, 1.7, top - 0.27, z + 0.1);
  },
};

/** A row of small lights along a sign. A plain stand has one bare bulb. */
function bulbs(p: Parts, l: StandLook, wide: number, y: number, z: number): void {
  const n = STANDS.grades[l.grade - 1]!.bulbs ? Math.round(wide / 0.55) : 1;
  for (let i = 0; i < n; i++) p.glow.box(0.14, 0.14, 0.14, -wide / 2 + (wide * (i + 0.5)) / n, y, z, '#ffe2a0');
}

/** Draws one stand of any type, sign and grade round its own middle, with its counter toward +z. */
export function drawStand(p: Parts, look: StandLook, size = 1): void {
  const spot = (STANDS.types as Record<string, { roof: number; sign: number; hang: number }>)[look.type]!, draw = (): void => { BODIES[look.type]!(p, look); SIGNS[look.sign]!(p, look, spot.roof, spot.sign, spot.hang); };
  place(p, 0, 0, 0, 0, draw, STANDS.scale * size);
}

/** Draws all the stands. Their number in the list picks their looks. Until the game supplies grades, all have the one from stands.json. */
export function drawStands(p: Parts, stands: readonly Copy[], gradeOf: (index: number) => Grade = () => STANDS.grade as Grade): void {
  stands.forEach((s, i) => place(p, s.x, 0, s.z, s.turn, () => drawStand(p, standLook(i, gradeOf(i)), s.scale)));
}
