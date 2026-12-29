import { random } from '../grounds/shapes.ts';
import { CROWD } from './settings.ts';

// Umbrellas. Whether a guest has one along, and its colour, are drawn from the seed and the guest's own count and nothing else, in a stream of their own as the
// clothes are. Nothing here is told who the guest is, how old they are or what they have with them.

const U = CROWD.cover.umbrella;

/** The colours an umbrella may have. */
export const BROLLIES: readonly string[] = U.colors;

/** The umbrella of a guest: 0 for none, or the place of its colour in the list, from 1. The guest is told by the count of their party and their place in it. */
export function brollyFor(seed: number, party: number, place: number): number {
  const next = random(Math.imul(seed + 41, 0x9e3779b1) ^ Math.imul(party + 1, 0x85ebca6b) ^ Math.imul(place + 1, 0xc2b2ae35));
  next();
  return next() < U.share ? 1 + Math.floor(next() * U.colors.length) : 0;
}
