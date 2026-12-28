import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { mixColors } from './ground.ts';
import type { Copy } from './layout.ts';
import { bothSides, signFace, signQuad } from './signs.ts';
import { drawRig, isRig } from './rigs.ts';
import { random } from './shapes.ts';
import { STANDS } from './style.ts';

/** How good a stand looks, from 1, faded and plain, to 4, the brightest. */
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: readonly Grade[] = [1, 2, 3, 4];

/** Everything that decides what a stand looks like. The family is what it is, such as a truck, and the type is its body. Colours are #rrggbb and already faded by the grade. */
export interface StandLook { family: string; type: string; sign: string; main: string; second: string; body: string; grade: Grade }

const pick = <T>(list: readonly T[], i: number): T => list[i % list.length]!;

/** Until the game supplies grades, every stand has the one from stands.json. */
export const plainGrade = (): Grade => STANDS.grade as Grade;

/** The grades that the page's address asks for, one for all stands, such as stands=4. Without it, or with one that makes no sense, they have their own. */
export function gradeSetting(query: string): (index: number) => Grade {
  const asked = Number(new URLSearchParams(query).get('stands'));
  return GRADES.includes(asked as Grade) ? () => asked as Grade : plainGrade;
}

/** The body of a stand of a family, from its place in the count, its grade and a seed. How often each body turns up at each grade is in stands.json. */
export function bodyFor(family: string, index: number, grade: Grade, seed = STANDS.seed): string {
  const mix = Object.entries((STANDS.mix as unknown as Record<string, Record<string, number>[]>)[family]![grade - 1]!), all = mix.reduce((sum, [, share]) => sum + share, 0);
  let left = random(seed * 1009 + index)() * all;
  return (mix.find(([, share]) => (left -= share) < 0) ?? mix.at(-1)!)[0];
}

/** The ground a stand's body covers, in metres before its row's own scale: how wide it is, and how far it reaches back and out to the edge of its counter. */
export function standGround(type: string): { wide: number; back: number; front: number } {
  const { wide, back, front } = (STANDS.ground as Record<string, { wide: number; back: number; front: number }>)[type]!, k = STANDS.scale;
  return { wide: wide * k, back: back * k, front: front * k };
}

/** The look of a stand from its place in the count of all stands. The same number and grade always give the same look, and neighbours differ. */
export function standLook(index: number, grade: Grade): StandLook {
  const { fade } = STANDS.grades[grade - 1]!, tone = (c: string): string => mixColors(c, STANDS.faded, fade);
  // Each row of four holds every family once, and the next row starts two further on.
  const family = pick(STANDS.families, index * 3 + Math.floor(index / 4) * 2), [main, second] = pick(STANDS.pairs, index * 3) as [string, string];
  return { family, type: bodyFor(family, index, grade), sign: pick(STANDS.signs, index + Math.floor(index / 4)), main: tone(main), second: tone(second), body: tone(pick(STANDS.bodies, index * 2 + Math.floor(index / 5))), grade };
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

/** Where a type of stand carries its signs. Board is where a sandwich board stands and half its width. Slope is the awning's own lettering: its middle, its width, and its back and front edges as height and depth. */
interface SignSpot { roof: number; sign: number; hang: number; wide: number; board: number[]; slope: { x: number; wide: number; back: number[]; front: number[] } }

/** The sign shapes, by kind. They grow with the grade. None carries bulbs: those are for the landmarks. */
const SIGNS: Record<string, (p: Parts, l: StandLook, s: SignSpot, words: string) => void> = {
  // Big letters standing on a rail on the roof, with nothing behind them.
  letters: (p, l, s, words) => {
    const h = 0.95 * STANDS.grades[l.grade - 1]!.tall, wide = Math.min(s.wide, words.length * h * 0.8), y = s.roof + 0.25;
    p.solid.box(wide + 0.2, 0.12, 0.3, 0, y - 0.12, s.sign, DARK);
    for (const x of [-wide / 2.4, wide / 2.4]) p.solid.box(0.12, 0.25, 0.2, x, s.roof - 0.1, s.sign, DARK);
    // A few dark copies behind the bright one make the letters look thick.
    for (const [z, ink] of [[-0.12, 1], [-0.04, 1], [0.04, 1], [0.12, 0]] as const) signFace(p, words, { wide, high: h, y, z: s.sign + z, ink: ink ? shadeOf(l) : l.second, ground: null, lines: 1 });
    signFace(p, words, { wide, high: h, y, z: s.sign - 0.14, ink: l.second, ground: null, lines: 1, back: true });
  },
  // The name painted across the awning.
  awning: (p, l, { slope: { x, wide, back, front } }, words) => {
    const [y1, z1] = back as [number, number], [y0, z0] = front as [number, number], w = wide / 2, lift = 0.05;
    p.solid.quad([x - w, y0 - 0.2, z0], [x + w, y0 - 0.2, z0], [x + w, y0 + lift, z0], [x - w, y0 + lift, z0], l.second);
    signQuad(p.signs, [x - w, y0 + lift, z0], [x + w, y0 + lift, z0], [x + w, y1 + lift, z1], [x - w, y1 + lift, z1], { text: words, ink: l.second, ground: l.main, edge: l.second, aspect: wide / Math.hypot(y1 - y0, z1 - z0), lines: 2 });
  },
  // One painted board standing on the roof, with a raised middle.
  board: (p, l, s, words) => {
    const h = 1.3 * STANDS.grades[l.grade - 1]!.tall, y = s.roof;
    for (const x of [-1.2, 1.2]) p.solid.box(0.14, 0.4, 0.2, x, y - 0.1, s.sign - 0.02, DARK);
    p.solid.box(3.9, h, 0.18, 0, y + 0.3, s.sign, l.main);
    p.solid.box(1.8, 0.3, 0.18, 0, y + 0.3 + h, s.sign, l.main);
    bothSides(p, words, { wide: 3.8, high: h - 0.08, y: y + 0.34, z: s.sign, off: 0.11, ink: l.second, ground: l.main, edge: l.second, lines: 2 });
  },
  // Cloth between two poles, with a band along its top and bottom.
  banner: (p, l, s, words) => {
    const h = 2.1 * STANDS.grades[l.grade - 1]!.tall, y = s.roof - 0.1, low = y + h - 1.25;
    for (const x of [-2, 2]) { p.solid.box(0.12, h + 0.2, 0.12, x, y, s.sign, '#d9dee1'); p.solid.box(0.24, 0.24, 0.24, x, y + h + 0.2, s.sign, l.main); }
    p.solid.box(3.9, 1.3, 0.05, 0, low, s.sign, l.second);
    for (const v of [0, 1.12]) p.solid.box(3.92, 0.18, 0.1, 0, low + v, s.sign, l.main);
    bothSides(p, words, { wide: 3.84, high: 0.92, y: low + 0.19, z: s.sign, off: 0.04, ink: l.main, ground: l.second, lines: 2 });
  },
  // A post at the corner with an iron arm, and a board hanging from it.
  hanging: (p, l, s, words) => {
    const h = 2.1 * STANDS.grades[l.grade - 1]!.tall, top = s.roof + h, x = s.hang - 1.15, tall = Math.min(1.5, h * 0.62), y = top - 0.25 - tall;
    p.solid.box(0.16, h + 0.3, 0.16, s.hang, s.roof - 0.1, s.sign, DARK);
    p.solid.box(2.5, 0.12, 0.12, x, top, s.sign, DARK);
    for (const q of [-0.8, 0.6]) p.solid.box(0.05, 0.25, 0.05, x + q, top - 0.25, s.sign, DARK);
    p.solid.box(2, tall, 0.14, x - 0.1, y, s.sign, l.second);
    bothSides(p, words, { wide: 1.96, high: tall - 0.04, x: x - 0.1, y: y + 0.02, z: s.sign, off: 0.09, ink: l.main, ground: l.second, edge: l.main, lines: 3 });
  },
  // Two boards leaning together on the ground beside the counter.
  sandwich: (p, l, s, words) => {
    const h = 1.5 + 0.12 * l.grade, [x, z, w] = s.board as [number, number, number], foot = 0.42, top = 0.08;
    for (const f of [1, -1]) {
      p.solid.quad([x - f * w, 0, z + f * foot], [x + f * w, 0, z + f * foot], [x + f * w, h, z + f * top], [x - f * w, h, z + f * top], STANDS.wood);
      signQuad(p.signs, [x - f * w, 0.14, z + f * (foot + 0.01)], [x + f * w, 0.14, z + f * (foot + 0.01)], [x + f * w, h, z + f * (top + 0.04)], [x - f * w, h, z + f * (top + 0.04)], { text: words, ink: l.second, ground: l.main, edge: l.second, aspect: (2 * w) / h, lines: 3 });
    }
    p.solid.box(2 * w + 0.1, 0.1, 0.3, x, h, z, l.main);
  },
};

/** A darker tone of a stand's main colour, for the sides of its letters. */
const shadeOf = (l: StandLook): string => mixColors(l.main, '#1c1a1a', 0.45);

/** The name on a stand's sign, from its place in the count of all stands: names of its own grade first, then of better ones, so that no name turns up twice before all are used. */
export function standName(index: number, grade: Grade, names: readonly { sign: string; grade: number }[]): string {
  // Names in the file run by food, so a long step through them keeps two lemonade stands apart.
  const ranks = [grade, ...GRADES.filter((g) => g > grade), ...GRADES.filter((g) => g < grade).reverse()];
  const order = ranks.flatMap((g) => { const list = names.filter((n) => n.grade === g), step = stepFor(list.length); return list.map((_, i) => list[(i * step) % list.length]!.sign); });
  return order.length ? pick(order, index) : '';
}

/** A step of about three eighths of a list that visits every place in it once. */
function stepFor(length: number): number {
  const shared = (a: number, b: number): number => (b ? shared(b, a % b) : a);
  let step = Math.max(1, Math.round(length * STANDS.nameStep));
  while (shared(step, length) > 1) step++;
  return step;
}

/** Draws one stand of any type, sign and grade round its own middle, with its counter toward +z and its name on its sign. */
export function drawStand(p: Parts, look: StandLook, size = 1, words = ''): void {
  const spot = (STANDS.types as unknown as Record<string, SignSpot>)[look.type]!, { type } = look;
  place(p, 0, 0, 0, 0, () => {
    // A truck carries its name on its own sides and roof. The only other sign it may have is a board on the ground.
    if (isRig(type)) { drawRig(p, type, look, words); if (look.sign === 'sandwich') SIGNS.sandwich!(p, look, spot, words); } else { BODIES[type]!(p, look); SIGNS[look.sign]!(p, look, spot, words); }
  }, STANDS.scale * size);
}

/** Draws all the stands. Their number in the list picks their looks and their names. Until the game supplies grades, all have the one from stands.json. */
export function drawStands(p: Parts, stands: readonly Copy[], names: readonly { sign: string; grade: number }[] = [], gradeOf: (index: number) => Grade = plainGrade): void {
  stands.forEach((s, i) => place(p, s.x, 0, s.z, s.turn, () => drawStand(p, standLook(i, gradeOf(i)), s.scale, standName(i, gradeOf(i), names))));
}
