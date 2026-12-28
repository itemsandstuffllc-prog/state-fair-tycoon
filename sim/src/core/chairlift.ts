/** The chairlift: tickets, two stations with a crew each, and the line at each of them. */
import { TUNABLES as T } from '../tunables.ts';
import { landmarkCondition } from './landmarks.ts';
import { clamp, sum } from './rng.ts';
import type { FairState, Policy, Weather } from './types.ts';

const C = T.chairlift;

export interface LiftPlan {
  /** Chairs' riders an hour each way with a full crew, and demand against a restored chairlift. */
  capacity: number; demand: number;
  oneWay: number; roundTrip: number;
}

export interface LiftNow {
  crew: number[];
  /** Guests waiting to buy at each station: [one way, round trip]. */
  line: number[][];
  /** Round-trip riders due to board at each station for the way back. They have paid and go first. */
  back: number[];
  rides: number; tickets: number; sales: number; lost: number; waits: number[]; crewCost: number;
}

export function liftPlan(state: Pick<FairState, 'projects'>, p: Policy): LiftPlan {
  const worn = 1 - landmarkCondition(state, 'chairlift');
  return { capacity: C.capacity * (1 - C.wornCapacity * worn), demand: 1 - C.wornDemand * worn, oneWay: Math.max(0, p.chairlift.oneWay), roundTrip: Math.max(0, p.chairlift.roundTrip) };
}

export const freshLift = (crew: readonly number[]): LiftNow => ({
  crew: [...crew], line: [[0, 0], [0, 0]], back: [0, 0], rides: 0, tickets: 0, sales: 0, lost: 0, waits: Array<number>(T.calendar.hours).fill(0), crewCost: 0,
});

/** Share of a station's full capacity that its crew can seat. */
export const crewShare = (crew: number): number => clamp(1 - C.perMissing * (C.fullCrew - crew), 0, 1);
export const canRun = (crew: readonly number[]): boolean => crew.every((n) => n >= C.leastCrew);

/** Share of buyers who want a round trip. Nobody does once it costs as much as two one-way tickets. */
export function roundShare(oneWay: number, roundTrip: number): number {
  if (oneWay <= 0) return roundTrip <= 0 ? C.roundShare : 0;
  return clamp((C.roundShare * (2 - roundTrip / oneWay)) / (2 - C.roundTrip / C.oneWay), 0, C.roundMost);
}
/** Tickets wanted at a price against the real 2026 price. */
export const liftResponse = (price: number, usual: number): number => Math.exp((1 - (price / usual) ** C.pricePower) / C.pricePower);

/** One hour, in place. `running` is false while a storm or a closed zone stops the chairs. Returns the hours guests spent in line. */
export function liftHour(plan: LiftPlan, now: LiftNow, crowd: number, hour: number, weather: Weather, stopped: boolean, openNext: boolean): number {
  now.crewCost += sum(now.crew) * T.staff.wage;
  const round = roundShare(plan.oneWay, plan.roundTrip);
  const wanted = stopped ? 0 : crowd * C.perGuestHour * plan.demand * C.weather[weather];
  const buyers = [wanted * (1 - round) * liftResponse(plan.oneWay, C.oneWay), wanted * round * liftResponse(plan.roundTrip, C.roundTrip)];
  const price = [plan.oneWay, plan.roundTrip], runs = !stopped && canRun(now.crew), due = [0, 0];
  let pain = 0;
  for (const k of [0, 1]) {
    // Half the buyers start at each end.
    const ask = buyers.map((n, i) => n / 2 + now.line[k]![i]!), n = sum(ask);
    let seats = runs ? plan.capacity * crewShare(now.crew[k]!) : 0;
    const back = Math.min(now.back[k]!, seats);
    due[k]! += now.back[k]! - back;
    seats -= back;
    now.rides += back;
    const served = Math.min(n, seats), left = n - served, patience = C.patience / 60;
    const waiting = Math.min(left, served * patience), stay = openNext ? waiting : 0;
    const part = (x: number) => (n > 0 ? x / n : 0);
    now.line[k] = ask.map((x) => x * part(stay));
    const money = sum(ask.map((x, i) => x * price[i]!));
    now.sales += money * part(served);
    now.lost += money * part(left - stay);
    now.tickets += served;
    now.rides += served;
    due[1 - k]! += ask[1]! * part(served);
    if (served > 0) {
      now.waits[hour] = Math.max(now.waits[hour]!, (60 * waiting) / served);
      pain += waiting + patience * (left - waiting);
    }
  }
  now.back = due;
  return pain;
}
