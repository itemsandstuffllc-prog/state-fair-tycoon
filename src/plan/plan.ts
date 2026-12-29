import type { Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { DAY } from '../day/settings.ts';
import data from './plan.json';

/** Every step, range and size of the planning page. The numbers live in plan.json: `steps` in dollars, `rate` in points of a food sale, `scale` as shares of what the gate is worth, `pause` and `slice` in milliseconds. `lots`, the most bus lots on a day, is the limit of the changes panel on the grounds. The lowest rate is the simulation's own floor. */
export const PLAN = { ...data, rate: { ...data.rate, least: T.balance.commissionFloor * 100 }, lots: DAY.steps.lots };

/** What the player has set before opening. A part that is left out is the manager's own choice. */
export interface Plan {
  /** An adult ticket at the gate, in dollars. */
  gatePrice?: number;
  parkingPrice?: number;
  wristband?: number;
  /** Bus lots running on each of the twelve days. */
  parkAndRide?: readonly number[];
  /** The fair's share of food sales, as a share of one. */
  commission?: number;
}

/** A plan with nothing left to the manager, as the page shows it. */
export type Prices = Required<Plan>;

/** The parts of a plan that are one price for the season. */
export type PricePart = keyof typeof PLAN.steps;

const PRICE_PARTS = Object.keys(PLAN.steps) as PricePart[];
const DAYS = T.calendar.seasonDays;
const LETTERS: Record<PricePart | 'parkAndRide' | 'commission', string> = { gatePrice: 'g', parkingPrice: 'p', wristband: 'w', parkAndRide: 'b', commission: 'c' };

/** Holds a price to the range and the step it can be set in. */
export function heldPrice(part: PricePart, price: number): number {
  const { by, least, most } = PLAN.steps[part];
  return Math.min(most, Math.max(least, Math.round(price / by) * by));
}

/** A share of food sales in points, for example 17.5 for 0.175. */
export const pointsOf = (rate: number): number => Math.round(rate * 1e6) / 1e4;

/** Holds a share of food sales to the range and the step it can be set in. */
export function heldRate(rate: number): number {
  const { by, least, most } = PLAN.rate;
  return Math.min(most, Math.max(least, Math.round(pointsOf(rate) / by) * by)) / 100;
}

/** Every rate that can be set, from the lowest up, with the manager's own among them where it lies between two steps. */
export function ratesWith(managers: number): number[] {
  const { by, least, most } = PLAN.rate, all = Array.from({ length: Math.round((most - least) / by) + 1 }, (_, i) => (least + i * by) / 100);
  return [...new Set([...all, managers])].sort((a, b) => a - b);
}

function stepped({ by, least, most }: { by: number; least: number; most: number }, value: number, way: -1 | 1, managers: number): number {
  const at = value / by, next = way > 0 ? (Math.floor(at + 1e-9) + 1) * by : (Math.ceil(at - 1e-9) - 1) * by;
  if ((way > 0 && value >= most) || (way < 0 && value <= least)) return value;
  const crosses = way > 0 ? managers > value && managers < next : managers < value && managers > next;
  return crosses ? managers : Math.min(most, Math.max(least, next));
}

/** The price one step down (-1) or up (1). It never passes over the manager's own price, which may lie between two steps, so a player can always step back to it. */
export const stepPrice = (part: PricePart, price: number, way: -1 | 1, managers: number): number => stepped(PLAN.steps[part], price, way, managers);

/** The share of food sales one step down or up. It stops at the manager's own rate as the prices do. */
export const stepRate = (rate: number, way: -1 | 1, managers: number): number => stepped(PLAN.rate, pointsOf(rate), way, pointsOf(managers)) / 100;

/** The lots of a day one step on: off, one lot, and so on to the most, then off again. */
export const stepLots = (lots: number): number => (lots >= PLAN.lots ? 0 : lots + 1);

/** The five things of this plan as a policy has them. */
export const pricesOf = ({ gatePrice, parkingPrice, wristband, parkAndRide, commission }: Policy): Prices => ({ gatePrice, parkingPrice, wristband, parkAndRide: [...parkAndRide], commission });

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
  if (prices.commission !== managers.commission) own.commission = prices.commission;
  return Object.keys(own).length > 0 ? own : undefined;
}

/** Whether two plans come to the same prices under a manager. */
export const samePlan = (a: Plan | undefined, b: Plan | undefined, managers: Prices): boolean => ownParts(filled(a, managers), filled(b, managers)) === undefined;

/** Writes a plan for a page's address: a letter and a number for each part, such as g11-p12-w38-b000200000020-c12.5. Empty when there is none. */
export function writePlan(plan: Plan | undefined): string {
  if (!plan) return '';
  const parts = PRICE_PARTS.flatMap((part) => (plan[part] === undefined ? [] : [`${LETTERS[part]}${plan[part]}`]));
  return [...parts, ...(plan.parkAndRide ? [`${LETTERS.parkAndRide}${plan.parkAndRide.join('')}`] : []), ...(plan.commission === undefined ? [] : [`${LETTERS.commission}${pointsOf(plan.commission)}`])].join('-');
}

/** Reads a plan back from an address. What makes no sense is left out, and what is out of range or between two steps is held to them. */
export function readPlan(text: string): Plan | undefined {
  const plan: Plan = {};
  for (const said of text.split('-')) {
    const letter = said[0], rest = said.slice(1), part = PRICE_PARTS.find((p) => LETTERS[p] === letter), number = /^\d{1,6}(\.\d{1,2})?$/.test(rest);
    if (part && plan[part] === undefined && number) plan[part] = heldPrice(part, Number(rest));
    else if (letter === LETTERS.commission && plan.commission === undefined && number) plan.commission = heldRate(Number(rest) / 100);
    else if (letter === LETTERS.parkAndRide && !plan.parkAndRide && rest.length === DAYS && /^\d+$/.test(rest)) plan.parkAndRide = [...rest].map((n) => Math.min(PLAN.lots, Number(n)));
  }
  return Object.keys(plan).length > 0 ? plan : undefined;
}
