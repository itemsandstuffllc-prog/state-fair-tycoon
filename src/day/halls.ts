import { apportion, openBooths } from '@sim/core/halls.ts';
import type { DayState } from '@sim/core/day.ts';
import type { FairState } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { GroundsMap } from '../grounds/map.ts';
import type { DayClock } from './clock.ts';

// What the simulation knows of the insides of the big buildings: which booths of the exhibit halls are let, and how many people sit at tonight's concert.

const NIGHT = T.calendar.nightStart, HALL = 5;

/** The booths of one hall: how many places the map has there, how many of them are open, and how many of each category are let. */
export interface HallBooths { places: number; open: number; lets: readonly number[] }

/** Shares the booths of a fair out to the halls that the map has booths in, in its own order: the first hall fills before the next one opens, as the repairs go. Each hall has the fair's own mix. */
export function boothsOfHalls({ booths, hallStage }: Pick<FairState, 'booths' | 'hallStage'>, map: GroundsMap): Map<string, HallBooths> {
  const halls = map.merchandise.filter((r) => r.building), out = new Map<string, HallBooths>();
  let open = openBooths(hallStage), rest = [...booths];
  for (const h of halls) {
    const here = Math.min(h.count, open), all = rest.reduce((a, b) => a + b, 0), lets = apportion(rest, open > 0 ? Math.round((all * here) / open) : 0);
    out.set(h.building!, { places: h.count, open: here, lets });
    open -= here; rest = rest.map((n, i) => n - lets[i]!);
  }
  return out;
}

/** How many seats the concert hall has. */
export const SEATS = T.concerts.seats;

/** What the page knows of a day when it asks about tonight's concert. */
interface SungDay { readonly day: number; readonly over: boolean; readonly clock: DayClock; readonly readings: { readonly length: number }; readonly state: Pick<DayState, 'now' | 'inputs'> }

/** Tonight's concert as it stands now: how many people have a seat, for how many hours the doors have been open, and the day, which tells one act from another. Null by day, on a night without one, once the hall is closed, and before the simulation has played the hour in which its doors open. */
export function concertNow({ day, over, clock, readings, state: { now, inputs } }: SungDay): { people: number; since: number; day: number } | null {
  if (over || clock.hour <= NIGHT || readings.length <= NIGHT || inputs.hallGuests < 1 || clock.hour >= now.closeHour || now.shut[HALL]) return null;
  return { people: Math.min(SEATS, Math.round(inputs.hallGuests)), since: clock.hour - NIGHT, day };
}
