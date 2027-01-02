import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { foodOf } from './foods.ts';
import { drawFront } from './fronts.ts';
import { mixColors } from './ground.ts';
import type { Point } from './map.ts';
import type { Copy } from './layout.ts';
import { bothSides, signFace, signQuad } from './signs.ts';
import { drawHut, isHut } from './huts.ts';
import { drawRig, isRig } from './rigs.ts';
import { random } from './shapes.ts';
import { STANDS } from './style.ts';

/** How good a stand looks, from 1, faded and plain, to 4, the brightest. */
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: readonly Grade[] = [1, 2, 3, 4];

/** The grade of the stand on a lot, by the lot's place in the count, or null for a lot that stands empty. The market booths are counted after the last lot. */
export type GradeOf = (index: number) => Grade | null;
/** What stands on a lot of a fair: its grade and the words on its sign. Null for an empty lot. */
export type OnLot = readonly ({ grade: Grade; sign: string } | null)[];

/** Everything that decides what a stand looks like. The family is what it is, such as a truck, and the type is its body. The index is its place in the count of all stands. Colours are #rrggbb and already faded by the grade. */
export interface StandLook { family: string; type: string; sign: string; main: string; second: string; body: string; grade: Grade; index: number }

const pick = <T>(list: readonly T[], i: number): T => list[i % list.length]!;

/** The grade from stands.json, for whatever the game gives none: the market booths, and every stand on a page without a fair. */
export const plainGrade = (): Grade => STANDS.grade as Grade;

/** The grades that the page's address asks for, one for all stands, such as stands=4. Without it, or with one that makes no sense, they have their own. */
export function gradeSetting(query: string): (index: number) => Grade {
  const asked = Number(new URLSearchParams(query).get('stands'));
  return GRADES.includes(asked as Grade) ? () => asked as Grade : plainGrade;
}

/** The grades of a fair's stands on their lots. An address that asks for one grade for all changes how good they look, and leaves an empty lot empty. */
export function gradesOn(onLot: OnLot, query = ''): GradeOf {
  const asked = gradeSetting(query);
  return (index) => (index >= onLot.length ? asked(index) : onLot[index] ? (asked === plainGrade ? onLot[index]!.grade : asked(index)) : null);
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
  return { family, type: bodyFor(family, index, grade), sign: pick(STANDS.signs, index + Math.floor(index / 4)), main: tone(main), second: tone(second), body: tone(pick(STANDS.bodies, index * 2 + Math.floor(index / 5))), grade, index };
}

const DARK = '#2b2d33';

/** Where a type of stand carries its signs. Board is where a sandwich board stands and half its width. Slope is the awning's own lettering: its middle, its width, and its back and front edges as height and depth. */
interface SignSpot { roof: number; sign: number; hang: number; wide: number; x?: number; board: number[]; slope: { x: number; wide: number; back: number[]; front: number[] } }

/** The sign shapes of its front, by kind. They grow with the grade. None carries bulbs: those are for the landmarks. The name on its other sides, and a board on its roof, are in fronts.ts. */
const SIGNS: Record<string, (p: Parts, l: StandLook, s: SignSpot, words: string) => void> = {
  // Big letters standing on a rail on the roof, with nothing behind them.
  letters: (p, l, s, words) => {
    const { x = 0 } = s, { deep, copies } = STANDS.letters, h = 0.95 * STANDS.grades[l.grade - 1]!.tall, wide = Math.min(s.wide, words.length * h * 0.8), y = s.roof + 0.25, at = { wide, high: h, x, y, ground: null, lines: 1 };
    p.solid.box(wide + 0.2, 0.12, deep + 0.1, x, y - 0.12, s.sign, DARK);
    for (const u of [-wide / 2.4, wide / 2.4]) p.solid.box(0.12, 0.25, 0.2, x + u, s.roof - 0.1, s.sign, DARK);
    // Dark copies between the two bright faces make the letters look thick.
    for (let k = 1; k < copies; k++) signFace(p, words, { ...at, z: s.sign + deep * (k / copies - 0.5), ink: shadeOf(l) });
    signFace(p, words, { ...at, z: s.sign + deep / 2, ink: l.second });
    // From behind, pale letters would be lost against the ground, so there they are on a painted board.
    signFace(p, words, { ...at, wide: wide + 0.2, z: s.sign - deep / 2, back: true, ink: l.grade === 1 ? DARK : l.second, ground: l.grade === 1 ? l.second : l.main, edge: l.second });
  },
  // The name painted across the awning.
  awning: (p, l, { slope: { x, wide, back, front } }, words) => {
    const [y1, z1] = back as [number, number], [y0, z0] = front as [number, number], w = wide / 2, lift = 0.05;
    p.solid.quad([x - w, y0 - 0.2, z0], [x + w, y0 - 0.2, z0], [x + w, y0 + lift, z0], [x - w, y0 + lift, z0], l.second);
    signQuad(p.signs, [x - w, y0 + lift, z0], [x + w, y0 + lift, z0], [x + w, y1 + lift, z1], [x - w, y1 + lift, z1], { text: words, ink: l.second, ground: l.main, edge: l.second, aspect: wide / Math.hypot(y1 - y0, z1 - z0), lines: 2 });
  },
  // Cloth between two poles, with a band along its top and bottom.
  banner: (p, l, s, words) => {
    const h = 1.9 * STANDS.grades[l.grade - 1]!.tall, y = s.roof - 0.1, low = y + h - 1.25;
    for (const x of [-2, 2]) { p.solid.box(0.12, h + 0.2, 0.12, x, y, s.sign, '#d9dee1'); p.solid.box(0.24, 0.24, 0.24, x, y + h + 0.2, s.sign, l.main); }
    p.solid.box(3.9, 1.3, 0.05, 0, low, s.sign, l.second);
    for (const v of [0, 1.12]) p.solid.box(3.92, 0.18, 0.1, 0, low + v, s.sign, l.main);
    bothSides(p, words, { wide: 3.84, high: 0.92, y: low + 0.19, z: s.sign, off: 0.04, ink: l.main, ground: l.second, lines: 2, food: foodOf(words) });
  },
  // A post at the corner with an iron arm, and a board hanging from it.
  hanging: (p, l, s, words) => {
    const h = 2.1 * STANDS.grades[l.grade - 1]!.tall, top = s.roof + h, x = s.hang - 1.15, tall = Math.min(1.5, h * 0.62), y = top - 0.25 - tall;
    p.solid.box(0.16, h + 0.3, 0.16, s.hang, s.roof - 0.1, s.sign, DARK);
    p.solid.box(2.5, 0.12, 0.12, x, top, s.sign, DARK);
    for (const q of [-0.8, 0.6]) p.solid.box(0.05, 0.25, 0.05, x + q, top - 0.25, s.sign, DARK);
    p.solid.box(2, tall, 0.14, x - 0.1, y, s.sign, l.second);
    bothSides(p, words, { wide: 1.96, high: tall - 0.04, x: x - 0.1, y: y + 0.02, z: s.sign, off: 0.09, ink: l.main, ground: l.second, edge: l.main, lines: 3, food: foodOf(words) });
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

/** A name in capitals as it reads in a sentence: LEMON STOP as Lemon Stop. */
export const spokenSign = (sign: string): string => sign.toLowerCase().replace(/(^|[\s&-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());

/** A step of about three eighths of a list that visits every place in it once. */
function stepFor(length: number): number {
  const shared = (a: number, b: number): number => (b ? shared(b, a % b) : a);
  let step = Math.max(1, Math.round(length * STANDS.nameStep));
  while (shared(step, length) > 1) step++;
  return step;
}

/** What lies before the counter: nothing at a stand in poor repair, a plain mat at a fair one, stripes at a good one and a tiled floor at the best. It is flat, so people stand on it. */
function drawMat(p: Pick<Parts, 'solid'>, { type, grade, main }: StandLook): void {
  if (grade === 1) return;
  const { from, deep, share, tiles, high, pale } = STANDS.mats, { wide } = (STANDS.ground as Record<string, { wide: number }>)[type]!, z = (STANDS.cards as unknown as Record<string, number[]>)[type]![2]! + from, w = wide * share, across = grade === 2 ? 1 : tiles, down = grade === 4 ? 2 : 1;
  for (let i = 0; i < across; i++) for (let k = 0; k < down; k++) { const a = -w / 2 + (w * i) / across, b = a + w / across, c = z + (deep * k) / down, d = c + deep / down; p.solid.sheet([[a, c], [b, c], [b, d], [a, d]], high, (i + k) % 2 ? pale : mixColors(main, '#1c1a1a', 0.12)); }
}

/** Draws one stand of any type, sign and grade round its own middle, with its counter toward +z and its name on its signs. What is too small to see from afar goes into `fine`. */
export function drawStand(p: Parts, look: StandLook, size = 1, words = '', fine = p): void {
  const spot = (STANDS.types as unknown as Record<string, SignSpot>)[look.type]!, { type } = look;
  const draw = (): void => {
    // A truck carries its name on its own sides too. Of the signs here it may have letters on its roof or a board on the ground.
    if (isRig(type)) { drawRig(p, type, look, words); if (look.sign === 'sandwich' || (look.sign === 'letters' && look.grade > 1)) SIGNS[look.sign]!(p, look, spot, words); } else { if (isHut(type)) drawHut(p, type, look, words); SIGNS[look.sign]?.(p, look, spot, words); }
    drawFront(p, fine, look, words);
  };
  place(p, 0, 0, 0, 0, fine === p ? draw : () => place(fine, 0, 0, 0, 0, draw, STANDS.scale * size), STANDS.scale * size);
}

/** Marks out a lot that nobody has taken: a broken line round its bare ground, worn thin by feet, and a peg at each corner. The bare ground itself is in wear.ts. */
export function drawEmptyLot(p: Pick<Parts, 'solid'>, size = 1): void {
  const { wide, deep, line, peg, high, dashes, gap, ink, wood } = STANDS.empty, w = (wide * size) / 2, d = (deep * size) / 2, m = p.solid;
  const dash = (half: number, k: number): [number, number] => { const step = (half * 2) / dashes, from = -half + step * k; return [from + step * gap * 0.5, from + step * (1 - gap * 0.5)]; };
  for (const s of [-1, 1]) for (let k = 0; k < dashes; k++) { const [a, b] = dash(w, k), [e, f] = dash(d, k); m.sheet([[a, s * d - line], [b, s * d - line], [b, s * d + line], [a, s * d + line]], high, ink); m.sheet([[s * w - line, e], [s * w + line, e], [s * w + line, f], [s * w - line, f]], high, ink); }
  for (const x of [-w, w]) for (const z of [-d, d]) m.box(peg, peg * 4, peg, x, 0, z, wood);
}

/** Where the board of an empty lot stands, in the lot's own terms, and its turn: at the back, or down one side where its words would else look away from the camera, which starts from the south or the north. */
function boardSpot(turn: number): { u: number; v: number; turn: number } { const { wide, deep, board } = STANDS.empty; return Math.abs(Math.cos(turn)) > 0.7 ? { u: 0, v: board.in - deep / 2, turn: 0 } : { u: (board.in - wide / 2) * Math.sign(Math.sin(turn)), v: 0, turn: Math.PI / 2 }; }

/** The foot of the board on an empty lot, from one end to the other, on the ground of the fair. */
export function boardOn({ x, z, turn, scale = 1 }: Copy): [Point, Point] {
  const at = boardSpot(turn), half = (STANDS.empty.board.wide / 2) * scale, c = Math.cos(turn), s = Math.sin(turn), u = at.u * scale, v = at.v * scale, a = Math.cos(turn + at.turn) * half, b = Math.sin(turn + at.turn) * half, mx = x + u * c + v * s, mz = z - u * s + v * c;
  return [[mx - a, mz + b], [mx + a, mz - b]];
}

/** What the board on an empty lot says: its name and a line under it. The words live in labels.ts. */
export interface BoardWords { name: string; line: string }

/** Draws the board of an empty lot round the board's own foot: that it is open, what it is for and its number, the same on both sides. */
export function drawLotBoard(p: Pick<Parts, 'solid' | 'signs'>, number: number, size = 1, words: BoardWords = { name: '', line: '' }): void {
  const { board } = STANDS.empty, { wide, high, low, thick, frame, face, ink, small, post, edge, share } = board, m = p.solid, k = size;
  p.signs.at(0, 0, 0, 0, () => m.at(0, 0, 0, 0, () => {
    const z = 0, tall = high - edge * 2, w = wide - edge * 2, side = tall * share, figures = [...String(number)], each = Math.min(0.62 * side, (side * 1.2) / figures.length), room = side * 1.3, x = -room / 2;
    for (const u of [-0.34, 0.34]) m.box(post, low + high * 0.9, post, u * wide, 0, z - thick, STANDS.wood);
    m.box(wide, high, thick, 0, low, z, frame);
    bothSides(p, ' ', { wide: w, high: tall, y: low + edge, z, off: thick / 2 + 0.012, ink, ground: face, lines: 1 });
    for (const back of [false, true]) {
      const f = back ? -1 : 1, at = { z: z + f * (thick / 2 + 0.03), ground: face, lines: 1, back };
      if (words.name) signFace(p, words.name, { ...at, wide: w - room - 0.1, high: tall * 0.54, x: f * x, y: low + edge + tall * 0.42, ink });
      if (words.line) signFace(p, words.line, { ...at, wide: w - room - 0.1, high: tall * 0.3, x: f * x, y: low + edge + tall * 0.08, ink: small });
      figures.forEach((n, i) => signFace(p, n, { ...at, wide: each, high: side, x: f * (w / 2 - room / 2 + (i - (figures.length - 1) / 2) * each), y: low + edge + (tall - side) / 2, ink: face, ground: frame }));
    }
  }, k), k);
}

/** Lays the mats before the counters of all the stands. An open lot has none. */
export function drawMats(p: Parts, stands: readonly Copy[], gradeOf: GradeOf = plainGrade): void {
  stands.forEach((s, i) => { const grade = gradeOf(i); if (grade !== null) place(p, s.x, 0, s.z, s.turn, () => drawMat(p, standLook(i, grade)), STANDS.scale * (s.scale ?? 1)); });
}

/** Draws all the stands. Their number in the list picks their looks, and their names where `signs` gives none. A lot without a grade stands empty, with a board that carries the given words. What is too small to see from afar goes into `fine`. */
export function drawStands(p: Parts, stands: readonly Copy[], names: readonly { sign: string; grade: number }[] = [], gradeOf: GradeOf = plainGrade, signs?: OnLot, board?: BoardWords, fine = p): void {
  stands.forEach((s, i) => {
    const grade = gradeOf(i);
    const draw = (): void => { if (grade === null) { const b = boardSpot(s.turn), k = s.scale ?? 1; drawEmptyLot(p, k); place(p, b.u * k, 0, b.v * k, b.turn, () => drawLotBoard(p, i + 1, k, board)); } else drawStand(p, standLook(i, grade), s.scale, signs ? signs[i]?.sign : standName(i, grade, names), fine); };
    place(p, s.x, 0, s.z, s.turn, fine === p ? draw : () => place(fine, s.x, 0, s.z, s.turn, draw));
  });
}
