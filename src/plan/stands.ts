import { houseRules } from '@sim/core/balance.ts';
import { vendorMoods, unhappyShare } from '@sim/core/mood.ts';
import { siteEffects } from '@sim/core/site.ts';
import type { FairState, LotKind, Policy } from '@sim/core/types.ts';
import { TIERS, applicantGrades, foodMarkets, grievances, needsHookup, quitOdds, rateFor } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { policyFor } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import { ratesWith } from './plan.ts';

/** The stands of one grade that sell the same food. */
export interface FoodRow { food: string; count: number; where: Record<LotKind, number> }

/** The stands of one grade as the fair opens. */
export interface GradeList {
  /** 0 for pop-ups up to 3 for signature stands, in the simulation's order. */
  grade: number;
  count: number;
  /** By food, the most common first. */
  foods: FoodRow[];
  /** How many of them need a power hookup and have none. Null for a grade that needs none. */
  noHookup: number | null;
  /** How many have a good season behind them, and so are on the way up. Null where no stand moves up. */
  onTheWay: number | null;
  /** Whether one that moves up needs a power hookup it did not need before. */
  hookupNext: boolean;
}

/** The stands the fair opens with, grade by grade. Only what the simulation holds before the first day, and only grades the fair has. */
export function standsOf(opening: FairState): GradeList[] {
  return TIERS.flatMap((tier, grade) => {
    const group = opening.vendors.filter((v) => v.tier === tier), rows = new Map<string, FoodRow>();
    if (group.length === 0) return [];
    for (const { item, lot } of group) {
      const food = T.items.list[item]![0] as string, row = rows.get(food) ?? { food, count: 0, where: { prime: 0, back: 0, hall: 0 } };
      row.count++; row.where[lot]++;
      rows.set(food, row);
    }
    return [{
      grade, count: group.length, foods: [...rows.values()].sort((a, b) => b.count - a.count || a.food.localeCompare(b.food)),
      noHookup: needsHookup(tier) ? group.filter((v) => !v.hasHookup).length : null,
      onTheWay: opening.live && grade < TIERS.length - 1 ? group.filter((v) => v.streak > 0).length : null,
      hookupNext: !needsHookup(tier) && grade < TIERS.length - 1 && needsHookup(TIERS[grade + 1]!),
    }];
  });
}

/** Whether the simulation takes points off because so many stands are pop-ups. */
export const looksShabby = (opening: FairState, policy: Policy): boolean => siteEffects(opening, policy).shabby > 0;

/** Menu prices with some share of food sales, against normal ones at 1. */
export const menuPrices = (opening: FairState, policy: Policy, commission: number): number => foodMarkets(opening, { ...policy, commission }).priceIndex;

/** What the simulation gives as rules about the fair's share of food sales, for one fair. */
export interface RateRules {
  /** The lowest share any stand pays, as the house rules have it. */
  floor: number;
  /** The highest rate on the row at which a new signature stand can still come. */
  signatureTop: number;
  /** The fair's name has to be better than this for one to come at all. */
  signatureName: number;
  /** What the stands in the exhibit halls pay when the others pay `rate`, and how many they are. */
  halls: { count: number; rate: number };
  /** The share of each grade that would leave over the winter after a year of normal sales, at the lowest and at the highest rate on the row. */
  leaving: { grade: number; low: number; high: number }[];
}

/** The average chance that a stand of each grade leaves over the winter after a year of normal sales, by the simulation's own winter rule. Null for a grade the fair does not have. */
export function leavingAt(opening: FairState, policy: Policy, commission: number): (number | null)[] {
  const p = houseRules(opening, { ...policy, commission }), gripes = grievances(opening, p);
  return TIERS.map((tier) => {
    const group = opening.vendors.filter((v) => v.tier === tier);
    return group.length === 0 ? null : group.reduce((sum, v) => sum + quitOdds(v, p, 0, gripes).chance, 0) / group.length;
  });
}

/** Works out the rules about the rate for a fair, at the rate that is chosen. */
export function rateRules(opening: FairState, policy: Policy, commission: number): RateRules {
  const row = ratesWith(commission), held = (share: number): Policy => houseRules(opening, { ...policy, commission: share }), low = leavingAt(opening, policy, row[0]!), high = leavingAt(opening, policy, row.at(-1)!);
  return {
    floor: held(0).commission,
    signatureTop: row.filter((rate) => applicantGrades(1, rate, 1)[3]! > 0).at(-1)!, signatureName: T.vendors.applicantIconicRep,
    halls: { count: opening.vendors.filter((v) => v.lot === 'hall').length, rate: rateFor({ lot: 'hall', discount: 0 }, held(commission)) },
    leaving: low.flatMap((share, grade) => (share === null ? [] : [{ grade, low: share, high: high[grade]! }])),
  };
}

/** What the forecast seasons say of the stands this season. */
export interface StandSeason {
  /** What the fair keeps of all food sales, in dollars. */
  commission: number;
  /** How many stands of each grade end the season unhappy, by the simulation's own mood. */
  unhappy: number[];
}

/** Averages the books and the moods of the stands over some seasons that were played. */
export function standSeason(runs: readonly SeasonRun[]): StandSeason {
  const unhappy = TIERS.map(() => 0);
  let commission = 0;
  for (const { settings, opening, season } of runs) {
    commission += season.revenue.foodCommission / runs.length;
    unhappyShare(vendorMoods(opening, policyFor(settings, opening), season.days, false)).forEach((share, grade) => { unhappy[grade]! += (share * season.grades[grade]!) / runs.length; });
  }
  return { commission, unhappy };
}
