/** The dairy counter: one fair-run stand beside the butter display. Its customers are the people who come to see the display. */
import { TUNABLES as T } from '../tunables.ts';
import { sum } from './rng.ts';
import type { FairState, Policy, Weather } from './types.ts';

const D = T.dairy, O = T.ownStands;

export interface DairyPlan { price: number }
export interface DairyNow { line: number; sales: number; taken: number }

/** Null while the counter is shut, which it is until the dairy building is restored. */
export const dairyPlan = (state: Pick<FairState, 'projects'>, p: Policy): DairyPlan | null =>
  (p.dairy.open && state.projects.includes('dairy') ? { price: Math.max(O.minPrice, p.dairy.price) } : null);

export const freshDairy = (): DairyNow => ({ line: 0, sales: 0, taken: 0 });

/** One hour, in place. `news` is how fresh the butter theme is today, 0 to 1. Returns what nearby drink vendors lose to a low price. */
export function dairyHour(plan: DairyPlan, now: DairyNow, crowd: readonly number[], hour: number, weather: Weather, news: number, openNext: boolean): number {
  if (hour >= T.calendar.exhibitsClose) { now.line = 0; return 0; }
  const atDisplay = sum(crowd.map((n, s) => n * D.visits[s]!)) * D.visitWeather[weather] * (1 + D.themeLift * news);
  // Rain takes nothing off a counter that is indoors. Heat adds the usual lift for drinks and frozen food.
  const market = atDisplay * D.spend * Math.max(1, T.weather.foodMood[weather][0]);
  const demand = market * plan.price ** (1 - T.vendors.unitElasticity) + now.line, capacity = D.capacityPerHour * plan.price;
  const served = Math.min(demand, capacity);
  now.line = openNext && hour + 1 < T.calendar.exhibitsClose ? (demand - served) * T.vendors.queuePatience : 0;
  now.sales += served;
  // As for the fair's other stands: only part of what a low price brings in is new spending.
  const taken = plan.price >= 1 ? 0 : Math.max(0, served - Math.min(market, D.capacityPerHour)) * (1 - O.newDemand);
  now.taken += taken;
  return taken;
}

/** Stock and labor for a day. */
export const dairyDayCost = (plan: DairyPlan, sales: number): number => (O.stock * sales) / plan.price + O.laborPerDay;
/** Satisfaction, by the same rule as one more of the fair's own stands. */
export const dairyBonus = (plan: DairyPlan): number => O.localBonus[0] * O.localBonus[1] + O.cheapBonus * Math.min(1, Math.max(0, 1 - plan.price));
