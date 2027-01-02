import { CROWD } from '../crowd/settings.ts';
import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { lamps, luckOf } from './canvas.ts';
import { foodOf } from './foods.ts';
import type { Food } from './foods.ts';
import data from './fronts.json';
import { mixColors } from './ground.ts';
import { HUTS, hutPlan, isHut } from './huts.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import { Model } from './model.ts';
import { flat, slab } from './pieces.ts';
import { RIGS, isRig } from './rigs.ts';
import { grow } from './shapes.ts';
import { bothSides, signFace } from './signs.ts';
import { standLook } from './stands.ts';
import type { GradeOf, StandLook } from './stands.ts';
import { STANDS } from './style.ts';
import { drawTopper } from './toppers.ts';

// What makes a stand easy to find from every side. The camera turns in quarter turns and a stand can face any way, so its name hangs on all four of its sides:
// along the front, across the roof, and on the walls. The better the stand, the finer its boards, and from grade 3 the food it sells stands on its roof.

/** The measures and colours of the boards, flags, bulbs, staff and shutters, and the view height up to which the small ones are drawn. They live in fronts.json. */
export const FRONTS = data;

type Shape = keyof typeof data.shapes;
type Deck = { y: number; front: number[]; cross: number[]; food: number[]; /** Where a tower would stand. The roof of a van is too short for one. */ tower?: number[]; edge: number[] };
type Ring = { y: number; side: number[]; back: number[]; food: number[]; edge: number[]; drop: number };
type Wall = { on: 'left' | 'right' | 'back'; at: number; mid: number; name?: number[]; food: number[][]; mirrored?: boolean; /** The best grade that has it. */ most?: number };

const B = data.board, decks = data.decks as Record<string, Deck>, rings = data.rings as Record<string, Ring>, walls = data.walls as unknown as Record<string, Wall[]>;

/** The paint of a stand's name: its second colour on its main one, the other way round on a fair stand, and a dark tone of its main colour on a bed sheet on a poor one. */
const inks = ({ grade, main, second }: StandLook): { ink: string; ground: string; edge: string } => (grade === 1 ? { ink: mixColors(main, B.worn, B.dark), ground: B.cloth, edge: B.cloth } : grade === 2 ? { ink: main, ground: second, edge: main } : { ink: second, ground: main, edge: second });

/** The outline of a board of a shape, from the right half of it in the data. */
function outline(shape: Shape, wide: number, high: number): Point[] {
  const half = data.shapes[shape].half.map(([a, b]): Point => [(a! * wide) / 2, b! * high]);
  return [...half, ...half.filter(([a]) => a > 0).reverse().map(([a, b]): Point => [-a, b])];
}

/** The shape of a stand's board. Its front and the board across its roof differ where the grade has more than one. */
export const shapeOf = (look: StandLook, across: boolean): Shape => { const kinds = data.kinds[look.grade - 1]!; return kinds[(look.index + Number(across)) % kinds.length] as Shape; };

/** Draws a name board that stands on y = 0 across z: a sheet tied between poles at a poor stand, a painted board at a fair one, and a shaped one with a picture over the name at a good one. Both its sides are painted. */
function nameBoard(p: Parts, look: StandLook, words: string, food: Food, shape: Shape, wide: number): void {
  const high = data.high[look.grade - 1]!, { ink, ground, edge } = inks(look), m = p.solid, poor = look.grade === 1, { picture, rays } = data.shapes[shape] as { picture?: number[]; rays?: number[] }, deep = poor ? 0.04 : B.deep, off = deep / 2 + 0.012;
  if (poor) { const w = wide * B.share; m.box(w, high, deep, 0, 0, 0, B.cloth); for (const s of [-1, 1]) m.box(0.08, high + 0.5, 0.08, s * (w / 2 + 0.06), -0.35, 0, B.pole); } else {
    const ring = outline(shape, wide, high);
    if (rays) { const [y, r] = rays as [number, number], star = Array.from({ length: 20 }, (_, i): Point => { const a = (i / 20) * Math.PI * 2, q = r * high * (i % 2 ? 0.72 : 1); return [Math.sin(a) * q * 1.25, y * high + Math.cos(a) * q]; }); slab(m, star, deep * 0.4, [0, 0, 0], look.second); }
    slab(m, grow(ring, B.rim), deep * 0.7, [0, 0, 0], edge);
    slab(m, ring, deep, [0, 0, 0], ground, edge);
    for (const s of [-1, 1]) m.box(B.leg, B.lift + 0.3, B.leg, s * wide * 0.36, -B.lift - 0.1, 0, B.iron);
  }
  const w = poor ? wide * B.share - 0.04 : wide * 0.97, name = { wide: w, high: high * 0.94, y: high * 0.03, z: 0, ink, ground, edge: ink, lines: 2, food, aspect: data.aspect };
  bothSides(p, words, { ...name, off });
  if (picture && !poor) { const [y, size] = picture.map((v) => v * high) as [number, number], at = { wide: size, high: size, y: y - size / 2, z: 0, ink: look.main, ground: look.second, edge: look.main, lines: 0, food }; bothSides(p, words, { ...at, off }); }
}

/** A slim tower on the roof with the name on all four of its sides, for a few of the best: a ledge with bulbs, an arched crest over each side, and a step on which the food stands. */
function tower(p: Parts, fine: Parts, look: StandLook, words: string, food: Food): void {
  const { wide: w, high: h, deep: d, post, ledge, crest } = data.tower, [sw, sh, sd] = data.tower.step as [number, number, number], { main, second } = look, m = p.solid;
  m.box(w, h, d, 0, 0, 0, main);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(post, h + 0.1, post, (x * w) / 2, 0, (z * d) / 2, second);
  for (const y of [-0.08, h]) m.box(w + 0.2, ledge, d + 0.2, 0, y, 0, second);
  m.box(sw, sh, sd, 0, h + ledge, 0, main, second);
  for (let k = 0; k < 4; k++) { const wide = k % 2 ? d : w, out = (k % 2 ? w : d) / 2, half = crest.map(([a, b]): Point => [(a! * wide) / 2, b!]); place(p, 0, 0, 0, (k * Math.PI) / 2, () => { slab(m, [...half, ...half.slice(0, -1).reverse().map(([a, b]): Point => [-a, b])], 0.08, [0, h + ledge, out], main, second); lamps(fine, [-wide / 2, h + ledge + 0.08, out + 0.17], [wide / 2, h + ledge + 0.08, out + 0.17], Math.round(wide / data.bulbs.every) * 2, 0, data.bulbs.color, B.iron, data.bulbs.size); signFace(p, words, { wide: wide - post - 0.06, high: h - 0.18, y: 0.1, z: out + 0.015, ink: k % 2 ? main : second, ground: k % 2 ? second : main, lines: 2, food }); }); }
}

/** A flag of three stripes on a pole. */
function flag(p: Parts, { main, second }: StandLook, x: number, y: number, z: number): void {
  const { high, thick, wide, stripe, pole, ball } = data.flags, m = p.solid;
  m.box(thick, high, thick, x, y, z, pole); m.box(thick * 2, thick * 2, thick * 2, x, y + high, z, ball);
  for (let k = 0; k < 3; k++) m.at(x, y + high - 0.08 - stripe * (k + 1), z, 0.35, () => m.box(wide, stripe, 0.03, wide / 2, 0, 0, k % 2 ? second : main));
}

/** Somebody at work who leans over the counter, seen from the chest up, in an apron and a cap of the stand's colour. Who it is, is an even draw that nothing else knows of. */
function worker(p: Pick<Parts, 'solid'>, skin: string, main: string, second: string, x: number, y: number, z: number): void {
  const m = p.solid, { apron } = data.staff;
  m.round(0.15, 0.19, 0.2, x, y, z, main, 7);
  flat(m, [[-0.12, 0], [0.12, 0], [0.09, 0.16], [-0.09, 0.16]], [x, y, z + 0.18], apron);
  for (const s of [-1, 1]) { m.bar([x + s * 0.18, y + 0.15, z], [x + s * 0.2, y + 0.06, z + 0.2], 0.08, main); m.ball(0.05, x + s * 0.2, y + 0.06, z + 0.24, skin); }
  m.ball(0.12, x, y + 0.31, z, skin, { tall: 1.15 });
  m.round(0.125, 0.11, 0.09, x, y + 0.36, z, second, 7);
  m.box(0.16, 0.02, 0.12, x, y + 0.36, z + 0.14, second);
}

/** Pictures and names on the walls that would else be bare. */
function dressWalls(p: Parts, look: StandLook, words: string, food: Food, mirror: boolean): void {
  const { ink, ground } = inks(look), poor = look.grade === 1;
  for (const { on, at, mid, name, food: pictures, mirrored, most = 4 } of walls[look.type] ?? []) {
    if (look.grade > most) continue;
    const [x, z, turn] = on === 'back' ? [-mid, -at, Math.PI] : on === 'right' ? [at, mid, Math.PI / 2] : [-at, mid, -Math.PI / 2];
    place(p, x, 0, z, turn, () => {
      if (name) { const [u, y, wide, high] = name as [number, number, number, number]; signFace(p, words, { wide, high, x: u, y, z: 0, ink, ground, edge: ink, lines: 2, food, aspect: data.aspect }); }
      for (const [u, y, size] of pictures as [number, number, number][]) signFace(p, words, { wide: size, high: size, x: mirrored && mirror ? -u : u, y, z: 0, ink: poor ? '#b9b09a' : look.main, ground: poor ? B.cloth : look.second, edge: look.main, lines: 0, food });
    });
  }
}

/** How high the top of a stand's roof is, where its food stands. */
function crestOf(look: StandLook, top: string): number {
  const { tent, booth } = HUTS;
  if (look.type === 'tent') return tent.eave + tent.rise - 0.3;
  return top === 'tin' || top === 'flat' ? booth.eave + 0.05 : booth.eave + booth.rise - 0.2;
}

/** Where the food on a stand's roof stands, or would stand at a plain one, how large it is, and the edges of the roof: left, right, back and front. */
export function foodSpot(look: StandLook): { at: [number, number, number]; size: number; edge: [number, number, number, number] } {
  const { type, index, grade } = look, deck = decks[type], of = (deck ?? rings[type])!, block = towerOf(look), plan = isHut(type) ? hutPlan(type, index, grade) : null, { tower: T } = data, [u, v, size] = (block ? [...block, T.food] : of.food) as [number, number, number];
  // A roof with two peaks has the food on one of them.
  return { at: [plan?.top === 'twin' ? ((plan.mirror ? -1 : 1) * HUTS.tent.edge) / 2 : u, block ? of.y + 0.08 + T.high + T.ledge + T.step[1]! : deck ? of.y : crestOf(look, plan!.top), v], size, edge: of.edge as [number, number, number, number] };
}

/** Whether a stand's name stands along its front on a board of this file. Trucks have that unless their name is cut out in letters. The older bodies have it where the plan says so, and where the other sign is only a board on the ground. */
const fronted = ({ type, sign, grade }: StandLook): boolean => (isRig(type) ? grade > 1 && sign !== 'letters' : sign === 'board' || sign === 'sandwich');

/** Where one of the best trucks carries a tower in place of its two boards, or null. */
const towerOf = ({ type, sign, grade }: StandLook): number[] | null => (grade === 4 && (sign === 'banner' || sign === 'hanging') && decks[type]?.tower) || null;

/** Draws all that makes a stand stand out, round its own middle. What is too small to see from afar goes into `fine`. */
export function drawFront(p: Parts, fine: Parts, look: StandLook, words: string): void {
  const { type, grade, index, main, second } = look, food = foodOf(words), deck = decks[type], ring = rings[type], block = towerOf(look), plan = isHut(type) ? hutPlan(type, index, grade) : null, side = plan?.mirror ? -1 : 1, { edge } = (deck ?? ring)!, [x0, x1, z0, z1] = edge as [number, number, number, number], y = (deck ?? ring)!.y;
  if (deck) {
    const [fx, fz, fw] = deck.front as [number, number, number], [cx, cz, cw] = deck.cross as [number, number, number], up = y + B.lift;
    if (block) place(p, block[0]!, y + 0.08, block[1]!, 0, () => tower(p, fine, look, words, food)); else {
      if (fronted(look)) place(p, fx, up, fz, 0, () => nameBoard(p, look, words, food, shapeOf(look, false), fw));
      place(p, cx, up, cz, Math.PI / 2, () => nameBoard(p, look, words, food, shapeOf(look, true), cw));
    }
  } else if (ring) {
    const [sx, sz, sw] = ring.side as [number, number, number], [bz, bw] = ring.back as [number, number];
    for (const s of [-1, 1]) place(p, s * sx, y, sz, (s * Math.PI) / 2, () => nameBoard(p, look, words, food, shapeOf(look, true), sw));
    place(p, 0, y, -bz, Math.PI, () => nameBoard(p, look, words, food, shapeOf(look, false), bw));
    if (fronted(look)) { const { roof, sign, wide } = (STANDS.types as unknown as Record<string, { roof: number; sign: number; wide: number }>)[type]!; place(p, 0, roof + B.lift, sign, 0, () => nameBoard(p, look, words, food, shapeOf(look, false), wide)); }
  }
  dressWalls(p, look, words, food, side < 0);
  if (grade > 2) {
    const { at, size } = foodSpot(look);
    drawTopper(p, food, at, index % 2 ? 0.35 : -0.35, size, [main, second]);
    if (type !== 'tent') for (const x of [x0 + data.flags.in, x1 - data.flags.in]) flag(p, look, x, y, z0 + 0.1);
  }
  const next = luckOf(data.staff.seed, index), skins = CROWD.looks.skin;
  for (const [x, z, counter] of (data.staff as unknown as Record<string, [number, number, number][]>)[type]!) worker(fine, skins[Math.floor(next() * skins.length)]!, main, second, x, counter, z);
  if (grade > 1) {
    const { every, size, color } = data.bulbs, v = y - (ring?.drop ?? 0), row = (a: Point, b: Point): void => lamps(fine, [a[0], v, a[1]], [b[0], v, b[1]], Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / every), 0, color, B.iron, size);
    row([x0, z0], [x1, z0]);
    if (type !== 'tent') { row([x0, z0], [x0, z1]); row([x1, z0], [x1, z1]); row([x0, z1], [x1, z1]); }
    const awning = (data.awnings as unknown as Record<string, [number, number, number, number]>)[type];
    if (awning) { const [u, v, w, wide] = awning; lamps(fine, [u - wide / 2, v, w], [u + wide / 2, v, w], Math.round(wide / every) * 2, 0, color, B.iron, size); }
  }
}

/** The shutter of a stand: where the middle of its foot is, which way it looks, how wide and high it is, and the scale of its stand. */
export interface Shutter { x: number; y: number; z: number; turn: number; wide: number; high: number; size: number }

/** The shutter or sheet that is down before the window of each stand while it is closed, or null on an empty lot. */
export function shuttersOf(stands: readonly Copy[], gradeOf: GradeOf): (Shutter | null)[] {
  return stands.map((s, i) => {
    const grade = gradeOf(i);
    if (grade === null) return null;
    const { type } = standLook(i, grade), size = STANDS.scale * (s.scale ?? 1), S = data.shutters;
    let at: readonly number[];
    if (isRig(type)) { const { half, side, window, wrapped } = RIGS[type] as { half: number; side: number; window: number[]; wrapped?: number[] }, [a, b] = ((grade > 2 && wrapped) || window) as [number, number], [low, high] = S.rig[type] as [number, number]; at = [(a - b) / 2, low, side + S.out, 2 * half - a - b, high]; } else at = S[type as 'tent' | 'booth' | 'trailer'];
    const [x, y, z, wide, high] = at as [number, number, number, number, number], c = Math.cos(s.turn), q = Math.sin(s.turn);
    return { x: s.x + (x * c + z * q) * size, y: y * size, z: s.z + (z * c - x * q) * size, turn: s.turn, wide, high, size };
  });
}

/** One shutter of slats with a red sign on it, one metre wide and high, on y = 0. */
export function shutterShape(): Model {
  const m = new Model(), { slats, deep, pale, dark, red, bar } = data.shutters;
  for (let k = 0; k < slats; k++) m.box(1, 0.8 / slats, deep, 0, k / slats, 0, pale, dark);
  m.box(1, 1, deep * 0.5, 0, 0, 0, dark);
  m.box(0.3, 0.42, deep * 1.6, 0, 0.3, 0, red); m.box(0.22, 0.12, deep * 2, 0, 0.45, 0, bar);
  return m;
}
