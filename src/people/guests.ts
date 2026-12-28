import { random } from '../grounds/shapes.ts';
import { PEOPLE } from './library.ts';
import { CROWD } from './settings.ts';

// Who each guest is. A rule of the game: this is a plain draw from the whole set, the same for every guest. It knows nothing of what a guest
// does, where they are or what they buy, and nothing may be decided by it, but that a child walks with an adult.

/** One guest: which of the people they are, their size against that person's own, the colours of their top and their bottom, and how far into a clip they start, from 0 to 1. */
export interface Guest { who: number; size: number; top: number; bottom: number; start: number }

/** Draws a guest from the seed and their number. Each thing has a draw of its own, so none hangs on another. */
export function guestOf(seed: number, i: number): Guest {
  const draw = (what: number): number => { const next = random(Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(what + 1, 0xc2b2ae35)); next(); return next(); }, { size: [low, high], clothes } = CROWD;
  return { who: Math.floor(draw(0) * PEOPLE.length), size: low! + (high! - low!) * draw(1), top: Math.floor(draw(2) * clothes.tops.length), bottom: Math.floor(draw(3) * clothes.bottoms.length), start: draw(4) };
}

/** Draws this many guests. The first ones are the same however many there are. */
export const guestsOf = (seed: number, many: number): Guest[] => Array.from({ length: many }, (_, i) => guestOf(seed, i));
