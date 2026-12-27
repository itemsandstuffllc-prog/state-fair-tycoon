import { TUNABLES as T } from '../tunables.ts';
import { clamp } from './rng.ts';
import type { DayContext, Policy } from './types.ts';

const D = T.dealDay, W = T.show;

/** What a food deal day does to guests and stands. */
export interface DealEffect {
  /** 1.0 at the $3 default. Lower prices go deeper. */
  depth: number;
  /** Extra visits by segment, as a share. */
  lift: number[];
  /** Food purchases a guest makes, against a normal day. */
  items: number;
  /** Average sale, against a normal day. */
  sale: number;
  /** Dollars a kitchen can serve in an hour, against a normal day. Small portions still take time. */
  capacity: number;
  /** Satisfaction from trying more stands. */
  taste: number;
}

const inRange = (price: number): number => clamp(price, D.prices[0], D.prices[1]);
export const isDealDay = (p: Policy, day: number): boolean => p.dealDays.includes(day);
/** How deep a deal is. Prices outside the allowed range count as its nearest end. */
export const dealDepth = (price: number): number => clamp((D.itemPrice - inRange(price)) / (D.itemPrice - D.defaultPrice), 0, D.maxDepth);

/** Null on a day with no deal. `distinct` is how many kinds of food are on sale. */
export function dealEffect(p: Policy, day: number, distinct: number): DealEffect | null {
  if (!isDealDay(p, day)) return null;
  const depth = dealDepth(p.dealPrice);
  // Past the first couple, each deal day in a season is less of an event.
  const fresh = Math.min(1, D.freshDays / new Set(p.dealDays).size) ** D.fade;
  const spread = distinct / T.items.list.length;
  const items = 1 + D.moreItems * depth * (1 - D.varietyWeight + D.varietyWeight * spread);
  const sale = 1 - D.share * (1 - inRange(p.dealPrice) / D.itemPrice);
  return {
    depth, items, sale,
    lift: T.segments.priceSensitivity.map((s) => D.lift * depth * fresh * s ** D.sensitivityPower),
    capacity: 1 - D.effort * (1 - sale),
    taste: D.taste * depth * spread * fresh,
  };
}

export type ShowState = 'none' | 'on' | 'cancelled';

/** Whether tonight's closing show happens. Weather and, for drones, wind can cancel it. */
export function showTonight(p: Policy, ctx: Pick<DayContext, 'day' | 'weather' | 'wind'>): ShowState {
  if (p.show === 'none' || !p.showDays.includes(ctx.day) || p.closeHour <= W.hour) return 'none';
  if (ctx.weather === 'rain' || ctx.weather === 'storm') return 'cancelled';
  return p.show === 'drones' && ctx.wind < W.droneWind ? 'cancelled' : 'on';
}

/** How strongly a show pulls people when it runs this many nights a season. */
export const showPull = (p: Policy): number => Math.min(1, W.freshNights / Math.max(1, p.showDays.length)) ** W.fade;

export const showCost = (p: Policy, state: ShowState): number =>
  state === 'none' || p.show === 'none' ? 0 : W.cost[p.show] * (state === 'cancelled' ? W.cancelShare : 1) + W.exitCrewCost * p.exitStaff;
