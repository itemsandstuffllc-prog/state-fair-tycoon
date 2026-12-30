import { browserKeeper } from '../keeper.ts';
import type { Keeper } from '../keeper.ts';
import { DAY } from './settings.ts';

/** The clock's speed as the page opens, and what to do when the player presses another. */
export interface Speed { readonly start: number; remember(times: number): void }

/** The word that is kept for a speed, as its button on the bar has it. */
const wordOf = (times: number): string => `${times}x`;

/**
 * The speed that the clock starts with: what the player pressed on an earlier visit, or else the usual one. It only says how quick the clock is, and never
 * starts it. A press is remembered for the next visit, and nothing else is: only the word of the speed is kept, and nothing of a day or its hour.
 */
export function openSpeed(keeper: Keeper = browserKeeper(DAY.kept.speed)): Speed {
  const kept = keeper.read();
  return { start: DAY.speeds.find((times) => wordOf(times) === kept) ?? DAY.speeds[0]!, remember: (times) => keeper.write(wordOf(times)) };
}
