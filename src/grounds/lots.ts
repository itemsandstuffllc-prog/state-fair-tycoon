import type { Parts } from './buildings.ts';
import { GAMES } from './games.ts';
import { stallPlacesOf, stallsOf, standsOf } from './layout.ts';
import type { GroundsMap } from './map.ts';
import { signFace } from './signs.ts';
import { plainGrade, standLook } from './stands.ts';
import type { GradeOf } from './stands.ts';
import { STANDS } from './style.ts';

/** A lot that a stand or a stall stands on: its number, the row or ride area it is in, where it is, and the spot of its card on the body, across, up and out, in metres. */
export interface Lot { number: number; row: string; x: number; z: number; turn: number; card: readonly [number, number, number] }

/**
 * Every outdoor lot in the order of the map, counted from 1: the food rows first, one lot for each place in a row, then the game stalls of each ride area.
 * The number is the place's own number in the map's list of lots, so it is the same whatever stands there. A lot that stands empty, or that the carnival has no stall for,
 * has nothing to hang a card on and is left out.
 */
export function lotsOf(map: GroundsMap, gradeOf: GradeOf = plainGrade): Lot[] {
  let number = 0;
  const food = map.foodLots.flatMap((row) => standsOf(row, map).flatMap((s): Lot[] => {
    const grade = gradeOf(number++);
    if (grade === null) return [];
    const k = STANDS.scale * (s.scale ?? 1), [x, y, z] = (STANDS.cards as unknown as Record<string, [number, number, number]>)[standLook(number - 1, grade).type]!;
    return [{ number, row: row.id, x: s.x, z: s.z, turn: s.turn, card: [x * k, y * k, z * k] }];
  }));
  const first = number + 1, there = stallsOf(map);
  return [...food, ...stallPlacesOf(map).flatMap((s, i) => (there.includes(s) ? [{ s, i }] : [])).map(({ s, i }): Lot => ({ number: first + i, row: s.area, x: s.x, z: s.z, turn: s.turn, card: (GAMES.cards as unknown as Record<string, [number, number, number]>)[s.kind]! }))];
}

/** Draws a number of up to three figures on a small white card that looks along +z, round a spot. Every card shares the pictures of the ten figures. */
export function drawNumber(p: Pick<Parts, 'signs'>, number: number, x: number, y: number, z: number, wide: number, high: number): void {
  const { ink, ground } = STANDS.card, figures = [...String(number)], w = wide / 3, pad = (wide - figures.length * w) / 2, at = { high, y: y - high / 2, z, ink, ground, lines: 1 };
  // A blank piece of card fills each side of a short number. All pieces have the same shape, so that they come from few pictures.
  for (const s of pad > 0 ? [-1, 1] : []) signFace(p, ' ', { ...at, wide: pad, x: x + s * (wide - pad) / 2 });
  figures.forEach((f, i) => signFace(p, f, { ...at, wide: w, x: x + (i - (figures.length - 1) / 2) * w }));
}

/** Draws the number of every lot on a small card at the corner of the stand or stall that stands on it. */
export function drawLotCards(p: Pick<Parts, 'signs'>, lots: readonly Lot[]): void {
  const { wide, high } = STANDS.card;
  for (const { number, x, z, turn, card: [a, b, c] } of lots) p.signs.at(x, 0, z, turn, () => drawNumber(p, number, a, b, c, wide, high));
}
