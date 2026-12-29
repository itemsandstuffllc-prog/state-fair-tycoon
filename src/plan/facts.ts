import { fairGatePrice } from '@sim/core/day.ts';
import { parcelEffects } from '@sim/core/policy.ts';
import type { FairState, Policy } from '@sim/core/types.ts';
import { foodMarkets } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { PLAN } from './plan.ts';

/** Where a gate price stands against what guests think the fair is worth. */
export type Deal = 'good' | 'about' | 'over';

/** What the scale under the gate price shows. */
export interface Scale {
  deal: Deal;
  /** Whether the simulation takes points off for the price. It does as soon as the price is above the worth. */
  costs: boolean;
  /** Where the marker sits, 0 at the left end and 1 at the right. The worth itself is in the middle. */
  at: number;
  /** Where the middle band begins and ends. */
  band: readonly [number, number];
}

/** What guests think an adult ticket at this fair is worth, by the simulation's own sum over its food, its shows and how fresh it is. */
export const gateWorth = (opening: FairState, policy: Policy): number => fairGatePrice(opening, policy, foodMarkets(opening, policy).offer);

/** Sets a gate price against the worth of the gate. */
export function scaleOf(price: number, worth: number): Scale {
  const { about, reach } = PLAN.scale, off = price / worth - 1, place = (x: number): number => Math.min(1, Math.max(0, 0.5 + x / reach / 2));
  return { deal: off < -about ? 'good' : off > about ? 'over' : 'about', costs: off > 0, at: place(off), band: [place(-about), place(about)] };
}

/** The other tickets that follow from the price of an adult one, in the simulation's own shares. */
export const otherTickets = (gatePrice: number): { reduced: number; ahead: number } => ({ reduced: gatePrice * T.prices.youthSeniorRatio, ahead: gatePrice * T.prices.advanceRatio });

/** The parking spaces the fair has for guests. Vendors who camp on the grounds take some. */
export function parkingSpaces(opening: FairState, policy: Policy): number {
  const land = parcelEffects(opening), camping = land.freesVendorLot ? 0 : policy.rvHookups;
  return Math.max(0, T.access.onSiteSpaces + land.spaces + T.rv.spacesPerHookup * (T.rv.hookups - camping));
}

/** What one bus lot costs this fair on a day, and the most guests it brings. */
export function busLot(opening: FairState): { cost: number; riders: number } {
  const { lotCost, riderCapacity } = T.access.parkAndRide, land = parcelEffects(opening);
  return { cost: lotCost * (1 - land.busDiscount), riders: riderCapacity + land.busCapacity };
}

/** What the bus lots of a season cost in all, and on how many days and for how many lots. */
export function busBill(lots: readonly number[], opening: FairState): { days: number; lots: number; cost: number } {
  const all = lots.reduce((sum, n) => sum + n, 0);
  return { days: lots.filter((n) => n > 0).length, lots: all, cost: all * busLot(opening).cost };
}
