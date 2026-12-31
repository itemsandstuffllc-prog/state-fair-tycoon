/**
 * Addendum 10: a price over what the fair is worth. Acts only with `balance.overcharge` on.
 *
 * Right away: past a small grace more guests stay home, on top of the ordinary price curve, and most at a fair with a poor name.
 * Later: at a fair whose name is on its floor the name cannot fall, so what the floor swallows for the price stays with the public as a grudge.
 */
import { TUNABLES as T } from '../tunables.ts';
import { clamp } from './rng.ts';
import { STANDARD } from './levels.ts';
import type { LevelNumbers } from './types.ts';

const O = T.overcharge;

/** How far a price is over the worth, past the grace, as a share of the worth. 0 for any price an honest rounding can give. */
export const overCharge = (price: number, worth: number, level: LevelNumbers = STANDARD): number => Math.max(0, price - worth - O.grace - level.room) / worth;

/** Share of a group of guests that stays home the same season, on top of the ordinary price curve. Nobody does at a fair with a trusted name. */
export function staysHome(price: number, worth: number, name: number, sensitivity = 1, level: LevelNumbers = STANDARD): number {
  const trusted = O.trusted + level.trusted, doubt = clamp((trusted - name) / (trusted - T.reputation.min), 0, 1);
  return 1 - Math.exp(-sensitivity * O.steeper * level.stayHome * doubt * overCharge(price, worth, level));
}

/** The grudge going into the next season. `over` is the season's overcharge and `unheld` where the name would stand if it had no floor. */
export function grudgeAfter(grudge: number, over: number, unheld: number): number {
  const R = T.reputation, [slope, cap] = T.satisfaction.price;
  // What the overcharge took off the name, by the same sums that move it. The floor swallows at most what is below it.
  const taken = R.adjust * R.perPoint * Math.min(slope * over, cap);
  return grudge * O.kept + O.grudge * Math.min(taken, Math.max(0, R.min - unheld));
}
