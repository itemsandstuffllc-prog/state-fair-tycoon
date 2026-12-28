/** Shade: how much each outdoor zone has, who rests in it on a hot day, and the trees that add to it. */
import { TUNABLES as T } from '../tunables.ts';
import { landmarkCondition } from './landmarks.ts';
import { sum } from './rng.ts';
import type { FairState } from './types.ts';

const S = T.shade;

export interface ShadePlan { /** Depth of the shade, 0 to 1, and places to rest in it, by outdoor zone. */ value: number[]; places: number[] }

/** The season's shade. A park and tree fund makes trees grow `sooner` and gives the park more `parkPlaces`. */
export function shadePlan(state: Pick<FairState, 'projects' | 'trees' | 'year'>, sooner = 0, parkPlaces = 1): ShadePlan {
  const value: number[] = [...S.value], places: number[] = [...S.places];
  if (landmarkCondition(state, 'park') < 1) places[3]! *= S.neglectedPlaces;
  places[3]! *= parkPlaces;
  for (const t of state.trees) {
    // Nothing in the first season, then a little more each year until they are grown.
    const grown = Math.min(S.trees.seasons, Math.max(0, state.year - t.planted + (state.year >= t.planted ? sooner : 0)));
    value[t.zone] = Math.min(1, value[t.zone]! + grown * S.trees.value);
    places[t.zone]! += grown * S.trees.places;
  }
  return { value, places };
}

/**
 * Sends some of the guests in outdoor zones to shaded places: their own zone's first, then wherever there is room.
 * Changes `zone` and returns how many rest in each outdoor zone.
 */
export function seekShade(plan: ShadePlan, zone: number[]): number[] {
  const want = plan.places.map((_, z) => zone[z]! * S.seek);
  const rest = want.map((n, z) => Math.min(n, plan.places[z]!));
  const left = want.map((n, z) => n - rest[z]!), room = plan.places.map((n, z) => n - rest[z]!);
  const moving = Math.min(sum(left), sum(room));
  if (moving > 0) {
    const all = sum(left), free = sum(room);
    for (let z = 0; z < rest.length; z++) {
      const out = (moving * left[z]!) / all, into = (moving * room[z]!) / free;
      zone[z]! += into - out;
      rest[z]! += into;
    }
  }
  return rest;
}

/** Relief for guests resting in a zone, on top of what its cooling stations give everyone there. The two overlap. */
export const shadeRelief = (plan: ShadePlan, z: number, cooled: number): number => S.relief * plan.value[z]! * (1 - cooled);
