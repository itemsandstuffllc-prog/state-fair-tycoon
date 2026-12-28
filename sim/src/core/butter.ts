/** The butter display: a theme that is new or old, and what it does for the crowd, the landmarks and a sponsor. */
import { TUNABLES as T } from '../tunables.ts';
import { landmarkCondition } from './landmarks.ts';
import { sum } from './rng.ts';
import type { DayResult, FairState } from './types.ts';

const B = T.butter;

export interface ButterPlan {
  /** Extra draw on opening day, as a share. It fades from there. */
  lift: number;
  /** Landmark points added by a new theme, or taken away by a stale one. */
  points: number;
}

export function butterPlan(state: Pick<FairState, 'projects' | 'butterAge'>): ButterPlan {
  if (state.butterAge <= 0) { const c = landmarkCondition(state, 'dairy'); return { lift: B.lift * c, points: B.points * c }; }
  return { lift: 0, points: -Math.min(B.stale[1], B.stale[0] * Math.max(0, state.butterAge - 1)) };
}

/** Extra draw on one day of the fair. */
export const butterLift = (plan: ButterPlan, day: number): number => plan.lift * B.fade ** day;
export const butterCost = (age: number): number => B.keepCost + (age <= 0 ? B.newCost : 0);

/** Guest-hours in Barns and Exhibits last season, against a normal season of today's fair. A sponsor of the display pays for these. */
export const barnsCrowd = (days: readonly Pick<DayResult, 'indoorShare' | 'guestHours'>[]): number =>
  sum(days.map((d) => d.indoorShare * d.guestHours)) / B.normalBarnsHours;
