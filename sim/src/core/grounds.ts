/** Addendum 6 in one place: which parts act this season, and what each starts a day with. */
import { TUNABLES as T } from '../tunables.ts';
import { butterPlan } from './butter.ts';
import type { ButterPlan } from './butter.ts';
import { freshLift, liftPlan } from './chairlift.ts';
import type { LiftNow, LiftPlan } from './chairlift.ts';
import { dairyPlan, freshDairy } from './dairy.ts';
import type { DairyNow, DairyPlan } from './dairy.ts';
import { freshRestrooms, restroomPlan } from './restrooms.ts';
import type { RestroomNow, RestroomPlan } from './restrooms.ts';
import type { LaterEffects } from './later.ts';
import { shadePlan } from './shade.ts';
import type { ShadePlan } from './shade.ts';
import type { FairState, GroundsPart, GroundsParts, Policy } from './types.ts';

export const PARTS: readonly GroundsPart[] = ['restrooms', 'chairlift', 'butter', 'dairy', 'shade'];
/** Every part on or off, or only those named. */
export const someParts = (on: boolean | readonly GroundsPart[]): GroundsParts =>
  Object.fromEntries(PARTS.map((k) => [k, typeof on === 'boolean' ? on : on.includes(k)])) as GroundsParts;

/** Addendum 16: whether restrooms and shade count at this fair because it starts as today's does and plays by that rule. */
export const todaysGrounds = (s: Pick<FairState, 'start' | 'balance'>): boolean => s.start === 'today' && s.balance.todaysGrounds === true;

/** The season's plan for each part. Null for a part that is off, or a dairy counter that is shut. */
export interface GroundsPlan {
  restrooms: RestroomPlan | null; chairlift: LiftPlan | null; butter: ButterPlan | null; dairy: DairyPlan | null; shade: ShadePlan | null;
  /** Points that today's fair starts a day with on top of `satisfaction.start`. Only there, and only with the rule of Addendum 16. */
  startsAt?: number;
}

/** Null while every part is off. `x` is what the park and tree fund of Addendum 8 adds, if it is paid. */
export function groundsPlan(state: FairState, p: Policy, x?: Pick<LaterEffects, 'treesSooner' | 'parkPlaces'>): GroundsPlan | null {
  const on = state.parts;
  if (!PARTS.some((k) => on[k])) return null;
  return {
    restrooms: on.restrooms ? restroomPlan(state, p) : null,
    chairlift: on.chairlift ? liftPlan(state, p) : null,
    butter: on.butter ? butterPlan(state) : null,
    dairy: on.dairy ? dairyPlan(state, p) : null,
    shade: on.shade ? shadePlan(state, x?.treesSooner, x?.parkPlaces) : null,
    ...(todaysGrounds(state) ? { startsAt: T.todaysGrounds.startsAt } : {}),
  };
}

/** The part of the day that changes from hour to hour. Plain data. */
export interface GroundsNow {
  heatExits: number;
  restrooms: RestroomNow | null; chairlift: LiftNow | null; dairy: DairyNow | null;
  shade: { restHours: number; restSpend: number; otherHours: number; otherSpend: number } | null;
}

export const openGrounds = (plan: GroundsPlan, p: Policy, day: number): GroundsNow => ({
  heatExits: 0,
  restrooms: plan.restrooms ? freshRestrooms() : null,
  chairlift: plan.chairlift ? freshLift(p.chairlift.crew[day] ?? [T.chairlift.fullCrew, T.chairlift.fullCrew]) : null,
  dairy: plan.dairy ? freshDairy() : null,
  shade: plan.shade ? { restHours: 0, restSpend: 0, otherHours: 0, otherSpend: 0 } : null,
});
