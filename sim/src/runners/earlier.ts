/** The fair as the spec and Addenda 1 to 4 were measured: every Addendum 5 system off. */
import { newFair } from '../core/offseason.ts';
import type { FairState, StartKind } from '../core/types.ts';

/** A new fair with no ride lines. The experiments numbered 1 to 36 use this, so their results never move. */
export const earlierFair = (seed: number, start: StartKind, live = start === 'rundown'): FairState => newFair(seed, start, live, false);
