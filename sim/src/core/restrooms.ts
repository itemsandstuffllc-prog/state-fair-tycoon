/** Restrooms: who needs one, where they go, how long they wait and what state the buildings are in. */
import { RESTROOM_BUILDINGS, RESTROOM_NEIGHBORS } from '../data/ohio_restrooms.ts';
import { TUNABLES as T } from '../tunables.ts';
import { clamp, sum } from './rng.ts';
import type { FairState, Policy } from './types.ts';

const R = T.restrooms, Z = 6, ZONES = [0, 1, 2, 3, 4, 5];

/** What the grounds can serve this season. */
export interface RestroomPlan {
  /** Visits an hour in each zone, in buildings and in portable units. */
  fixed: number[]; portable: number[];
  /** Attendants that make a full complement for a day. */
  complement: number;
}

/** What changes from hour to hour. */
export interface RestroomNow {
  line: number[]; condition: number[]; waits: number[][];
  visits: number; pain: number; leftEarly: number;
  /** Visits to buildings and to portable units, and visits to buildings times what was wrong with them. */
  inBuildings: number; inPortables: number; dirt: number;
}

export const portablesIn = (p: Policy, zone: number): number => Math.max(0, Math.round(p.portables[zone] ?? 0));
/** At least one unit in twenty in each zone is accessible, whatever the player asks for. */
export const accessibleUnits = (units: number): number => (units > 0 ? Math.ceil(units * R.accessibleShare - 1e-9) : 0);
/** Rent for a season's portable units. */
export const portableRent = (p: Policy): number =>
  sum(ZONES.map((z) => portablesIn(p, z)).map((n) => (n - accessibleUnits(n)) * R.unitRent + accessibleUnits(n) * R.accessibleRent));

/** Buildings of the original fair that are still shut, by zone. */
export const closedRestrooms = (s: Pick<FairState, 'restrooms'>): number[] =>
  RESTROOM_BUILDINGS.map((n, z) => n - (s.restrooms.open[z]! - s.restrooms.built[z]!));

export function restroomPlan(state: Pick<FairState, 'restrooms'>, p: Policy): RestroomPlan {
  return {
    fixed: state.restrooms.open.map((n) => n * R.fixtures * R.visitsPerFixture),
    portable: ZONES.map((z) => portablesIn(p, z) * R.visitsPerPortable),
    complement: sum(state.restrooms.open) * R.attendantsPerBuilding,
  };
}

export const attendantCost = (plan: RestroomPlan, level: number): number =>
  Math.max(0, level) * plan.complement * T.staff.wage * T.staff.hoursPerDay;

export const freshRestrooms = (): RestroomNow => ({
  line: Array<number>(Z).fill(0), condition: Array<number>(Z).fill(1), waits: ZONES.map(() => Array<number>(T.calendar.hours).fill(0)),
  visits: 0, pain: 0, leftEarly: 0, inBuildings: 0, inPortables: 0, dirt: 0,
});

/** How much more often guests need a restroom in an hour, from the meals eaten in the hour before. */
export const afterMeals = (hour: number): number => 1 + R.afterMeal * Math.max(0, (T.appetite[1][hour - 1] ?? 0) - 1);

/**
 * One hour, in place. `need` is this hour's new visits by zone. Each zone serves its own guests first. The rest walk to spare room in the
 * neighboring zones. Whoever is still left waits up to the tolerance and then gives up, and some of those go home.
 * Returns the number of guests who go home.
 */
export function restroomHour(plan: RestroomPlan, now: RestroomNow, need: readonly number[], hour: number, level: number, openNext: boolean): number {
  const capacity = ZONES.map((z) => plan.fixed[z]! + plan.portable[z]!);
  const ask = ZONES.map((z) => need[z]! + now.line[z]!);
  const used = ZONES.map((z) => Math.min(ask[z]!, capacity[z]!));
  const served = [...used], walked = Array<number>(Z).fill(0);
  // A few rounds, since one neighbor can fill up while another still has room.
  for (let round = 0; round < R.walkRounds; round++) {
    const spare = ZONES.map((z) => capacity[z]! - used[z]!), left = ZONES.map((z) => ask[z]! - served[z]!);
    const wants = ZONES.map((z) => {
      const near = RESTROOM_NEIGHBORS[z]!, room = sum(near.map((y) => spare[y]!));
      return ZONES.map((y) => (left[z]! > 0 && room > 0 && near.includes(y) ? (left[z]! * spare[y]!) / room : 0));
    });
    for (const y of ZONES) {
      const coming = sum(wants.map((w) => w[y]!));
      if (coming <= 0) continue;
      const fits = Math.min(1, spare[y]! / coming);
      for (const z of ZONES) { const n = wants[z]![y]! * fits; served[z]! += n; walked[z]! += n; used[y]! += n; }
    }
  }
  const patience = R.patience / 60;
  let home = 0;
  for (const z of ZONES) {
    now.visits += need[z]!;
    const left = Math.max(0, ask[z]! - served[z]!), happy = served[z]!;
    const waiting = Math.min(left, happy * patience), wait = happy > 0 ? waiting / happy : left > 0 ? patience : 0;
    now.line[z] = openNext ? waiting : 0;
    const gaveUp = left - waiting;
    home += gaveUp * R.goHome;
    now.pain += wait * happy + (walked[z]! * R.walk) / 60 + patience * gaveUp;
    now.waits[z]![hour] = 60 * wait + (happy > 0 ? (R.walk * walked[z]!) / happy : 0);
    // Condition falls with use and attendants bring it back.
    const inside = capacity[z]! > 0 ? (used[z]! * plan.fixed[z]!) / capacity[z]! : 0;
    if (plan.fixed[z]! > 0) now.condition[z] = clamp(now.condition[z]! - (R.wear * inside) / plan.fixed[z]! + R.restore * Math.max(0, level), 0, 1);
    now.inBuildings += inside;
    now.dirt += inside * (1 - now.condition[z]!);
    now.inPortables += used[z]! - inside;
  }
  now.leftEarly += home;
  return home;
}

/** The two satisfaction lines, zero or below. `weight` is how much today's guests mind. */
export function restroomScore(now: RestroomNow, visitors: number, weight: number): { lines: number; condition: number } {
  const all = Math.max(1, now.inBuildings + now.inPortables), v = Math.max(1, visitors);
  return {
    lines: -Math.min(R.lines[1], (now.pain / v) * weight * R.lines[0]),
    condition: -Math.min(R.condition[1], ((R.condition[0] * now.dirt + R.portablePenalty * now.inPortables) / all) * weight),
  };
}
