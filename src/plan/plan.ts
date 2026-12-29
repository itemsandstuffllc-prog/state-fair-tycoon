import type { Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { DAY } from '../day/settings.ts';
import data from './plan.json';

/** Every step, range and size of the planning page. The numbers live in plan.json: `steps` in dollars, `scale` as shares of what the gate is worth, `pause` and `slice` in milliseconds. `lots`, the most bus lots on a day, is the limit of the changes panel on the grounds. */
export const PLAN = { ...data, lots: DAY.steps.lots };

/** What the player has set before opening. A part that is left out is the manager's own choice. */
export interface Plan {
  /** An adult ticket at the gate, in dollars. */
  gatePrice?: number;
  parkingPrice?: number;
  wristband?: number;
  /** Bus lots running on each of the twelve days. */
  parkAndRide?: readonly number[];
}

/** A plan with nothing left to the manager, as the page shows it. */
export type Prices = Required<Plan>;

/** The parts of a plan that are one price for the season. */
export type PricePart = keyof typeof PLAN.steps;

const PRICE_PARTS = Object.keys(PLAN.steps) as PricePart[];
const DAYS = T.calendar.seasonDays;
const LETTERS: Record<PricePart | 'parkAndRide', string> = { gatePrice: 'g', parkingPrice: 'p', wristband: 'w', parkAndRide: 'b' };

/** Holds a price to the range and the step it can be set in. */
export function heldPrice(part: PricePart, price: number): number {
  const { by, least, most } = PLAN.steps[part];
  return Math.min(most, Math.max(least, Math.round(price / by) * by));
}

/** The price one step down (-1) or up (1). It never passes over the manager's own price, which may lie between two steps, so a player can always step back to it. */
export function stepPrice(part: PricePart, price: number, way: -1 | 1, managers: number): number {
  const { by, least, most } = PLAN.steps[part], at = price / by, next = way > 0 ? (Math.floor(at + 1e-9) + 1) * by : (Math.ceil(at - 1e-9) - 1) * by;
  if ((way > 0 && price >= most) || (way < 0 && price <= least)) return price;
  const crosses = way > 0 ? managers > price && managers < next : managers < price && managers > next;
  return crosses ? managers : Math.min(most, Math.max(least, next));
}

/** The lots of a day one step on: off, one lot, and so on to the most, then off again. */
export const stepLots = (lots: number): number => (lots >= PLAN.lots ? 0 : lots + 1);

/** The four things of this plan as a policy has them. */
export const pricesOf = ({ gatePrice, parkingPrice, wristband, parkAndRide }: Policy): Prices => ({ gatePrice, parkingPrice, wristband, parkAndRide: [...parkAndRide] });

/** A policy with the player's parts over it. Nothing else in it changes, and without a plan it is the same policy. */
export function withPlan(policy: Policy, plan: Plan | undefined): Policy {
  if (!plan) return policy;
  const { parkAndRide, ...prices } = plan, set = Object.fromEntries(Object.entries(prices).filter(([, v]) => v !== undefined));
  return { ...policy, ...set, ...(parkAndRide ? { parkAndRide: [...parkAndRide] } : {}) };
}

/** What a plan comes to with the manager's prices in the gaps. */
export const filled = (plan: Plan | undefined, managers: Prices): Prices => ({ ...managers, ...plan });

const sameLots = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((n, i) => n === b[i]);

/** The parts of some prices that are not the manager's own, or nothing when they all are. */
export function ownParts(prices: Prices, managers: Prices): Plan | undefined {
  const own: Plan = {};
  for (const part of PRICE_PARTS) if (prices[part] !== managers[part]) own[part] = prices[part];
  if (!sameLots(prices.parkAndRide, managers.parkAndRide)) own.parkAndRide = prices.parkAndRide;
  return Object.keys(own).length > 0 ? own : undefined;
}

/** Whether two plans come to the same prices under a manager. */
export const samePlan = (a: Plan | undefined, b: Plan | undefined, managers: Prices): boolean => ownParts(filled(a, managers), filled(b, managers)) === undefined;

/** Writes a plan for a page's address: a letter and a number for each part, such as g11-p12-w38-b000200000020. Empty when there is none. */
export function writePlan(plan: Plan | undefined): string {
  if (!plan) return '';
  const parts = PRICE_PARTS.flatMap((part) => (plan[part] === undefined ? [] : [`${LETTERS[part]}${plan[part]}`]));
  return [...parts, ...(plan.parkAndRide ? [`${LETTERS.parkAndRide}${plan.parkAndRide.join('')}`] : [])].join('-');
}

/** Reads a plan back from an address. What makes no sense is left out, and what is out of range or between two steps is held to them. */
export function readPlan(text: string): Plan | undefined {
  const plan: Plan = {};
  for (const said of text.split('-')) {
    const letter = said[0], rest = said.slice(1), part = PRICE_PARTS.find((p) => LETTERS[p] === letter);
    if (part && plan[part] === undefined && /^\d{1,6}(\.\d{1,2})?$/.test(rest)) plan[part] = heldPrice(part, Number(rest));
    else if (letter === LETTERS.parkAndRide && !plan.parkAndRide && rest.length === DAYS && /^\d+$/.test(rest)) plan.parkAndRide = [...rest].map((n) => Math.min(PLAN.lots, Number(n)));
  }
  return Object.keys(plan).length > 0 ? plan : undefined;
}
