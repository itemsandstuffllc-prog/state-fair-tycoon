import { TUNABLES } from '@sim/tunables.ts';
import { allIn } from '../crowd/numbers.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { inHour } from './clock.ts';

/** How full the car parks are, from 0 to 1: the guests on the grounds who come by car, by the simulation's own numbers for its lots. It changes evenly within an hour. */
export function lotsFull(crowds: readonly HourCrowd[], hour: number): number {
  const { carShare, guestsPerCar, onSiteSpaces } = TUNABLES.access, last = crowds.at(-1), was = crowds.at(-2), now = last ? allIn(last) : 0, from = was ? allIn(was) : 0;
  return Math.min(1, ((from + (now - from) * inHour(hour)) * carShare) / (guestsPerCar * onSiteSpaces));
}
