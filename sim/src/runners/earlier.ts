/** The fair as earlier addenda were measured, with every later system off. */
import { newFair } from '../core/offseason.ts';
import type { FairState, StartKind } from '../core/types.ts';

/** A new fair with no ride lines. The experiments numbered 1 to 36 use this, so their results never move. */
export const earlierFair = (seed: number, start: StartKind, live = start === 'rundown'): FairState => newFair(seed, start, live, false, false);

/** The fair as Addendum 5 was measured: ride lines on wherever the newer systems are, every part of Addendum 6 off. Experiments 37 to 45 use this. */
export const addendumFive = (seed: number, start: StartKind = 'rundown', live = start === 'rundown', rideLines = live): FairState => newFair(seed, start, live, rideLines, false);
