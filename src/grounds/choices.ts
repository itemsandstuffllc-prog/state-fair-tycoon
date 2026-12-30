import { CHOICES, KEPT, graphicsAsked } from '../crowd/address.ts';
import type { Graphics } from '../crowd/address.ts';
import { browserKeeper } from '../keeper.ts';
import type { Keeper } from '../keeper.ts';
import { readAddress } from './camera.ts';

/** What the page has set of the choices that it remembers here: whether things move, and what the Settings panel offers of the animals and the guests. */
export interface Choices extends Graphics { motion: boolean }

/** The name of one of those choices. */
export type Choice = keyof Choices;

/** What the page knows of the visitor's device: whether it has a touch screen, and whether its system asks for less motion. */
export interface Device { touch: boolean; calm: boolean }

/** A place for each choice to be kept between visits. */
export type Keepers = Readonly<Record<Choice, Keeper>>;

/** What the page does at a press, and whether things move as it is pressed, since one button turns Motion both on and off. */
export type Presses = { [C in Choice]: (to: C extends 'crowd' ? (typeof CHOICES.crowd)[number] : Choices[C]) => void } & { moving(): boolean };

/** The browser's own places for the four choices, under the names in the page's data. */
const browserKeepers = (): Keepers => ({ motion: browserKeeper(KEPT.motion), animals: browserKeeper(KEPT.animals), guests: browserKeeper(KEPT.guests), crowd: browserKeeper(KEPT.crowd) });

/** Whether things move as the page opens: what its address asks for, or else what the player chose on an earlier visit (`kept`), or else yes, unless the visitor's system asks for less motion. */
export const motionAsked = (query: string, kept: string | null, calm: boolean): boolean => readAddress(query).motion ?? (kept === 'on' || (kept !== 'off' && !calm));

/**
 * The choices that the page starts with, and the way to listen to their buttons. Each starts as the page's address asks, or else as the player left it on an
 * earlier visit, or else as suits the device. A press is remembered for the next visit, and nothing else is: only the word of the choice is kept.
 */
export function openChoices(query: string, { touch, calm }: Device, keepers: Keepers = browserKeepers()): { start: Choices; listen(on: Presses): void } {
  const onPress = (id: string, then: () => void): void => document.getElementById(id)!.addEventListener('click', then);
  return {
    start: { motion: motionAsked(query, keepers.motion.read(), calm), ...graphicsAsked(query, touch, { animals: keepers.animals.read(), guests: keepers.guests.read(), crowd: keepers.crowd.read() }) },
    listen(on) {
      const group = <W extends string>(choice: Choice, words: readonly W[], then: (to: W) => void): void => { for (const w of words) onPress(`${choice}-${w}`, () => { keepers[choice].write(w); then(w); }); };
      onPress('motion', () => { const to = !on.moving(); keepers.motion.write(to ? 'on' : 'off'); on.motion(to); });
      group('animals', CHOICES.animals, on.animals); group('guests', CHOICES.guests, on.guests); group('crowd', CHOICES.crowd, on.crowd);
    },
  };
}
