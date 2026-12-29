import type { DayState, Department, HourChange } from '@sim/core/day.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import type { FaultBoard } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatHour } from '../format.ts';
import { DEPARTMENT_LABELS, ZONE_LABELS } from '../labels.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';
import { canOrder, coreOrders, faultCost, faultKey, faultWords, isFaultOrder } from './faults.ts';
import type { FaultOrder } from './faults.ts';

/** One thing the player asks for. There is a kind for each thing the simulation lets a manager change during a day, and no more. */
export type Order =
  | { kind: 'officers'; zone: number; to: number }
  | { kind: 'staff'; from: Department; to: Department; people: number }
  | { kind: 'lots'; to: number }
  | { kind: 'cool'; zone: number }
  | { kind: 'closeZone'; zone: number }
  /** The hour the grounds close, counted from opening. */
  | { kind: 'closeGrounds'; hour: number }
  | { kind: 'crew'; station: number; to: number }
  /** Something about the list of what is not ready in opening week. */
  | FaultOrder;

/** An order that has been given: what it says, what it costs and the hour it takes hold. */
export interface Given {
  /** What the order is about. Two orders with the same key are for the same thing. */
  key: string;
  order: Order;
  words: string;
  /** Dollars more for today. Below zero is money saved. */
  cost: number;
  /** The hour it takes hold, counted from opening. */
  hour: number;
}

/** Where everything stands that the player can change. */
export interface Standing {
  /** The hour the next change can take hold, counted from opening. */
  next: number;
  officers: number[]; staff: Record<Department, number>; lots: number;
  /** Cooling stations running and cool rooms opened, by zone. */
  cooling: number[];
  closed: boolean[]; closeHour: number;
  /** Crew at each chairlift station, or null when the fair has no chairlift. */
  crew: number[] | null;
  /** The zone each chairlift station stands in. */
  stations: readonly number[];
  /** The list of opening week, or null when the rules have none. */
  board: FaultBoard | null;
}

const NIGHT = T.calendar.nightStart, LIFT = T.chairlift;
const inHouse = (state: DayState, d: Department): number => T.staff[d] * state.inputs.site.staff;

/** Reads where things stand from the simulation's state. */
export function standing({ inputs, now }: DayState): Standing {
  const { policy: p, ctx } = inputs, on = !p.coolingHotDaysOnly || ctx.weather === 'hot', people = (d: Department): number => now.staff[d] * inHouse({ inputs, now }, d);
  return {
    next: now.hour, officers: [...now.officers], staff: { gate: people('gate'), sanitation: people('sanitation'), maintenance: people('maintenance') }, lots: now.access.lots,
    cooling: now.coolRooms.map((n, z) => n + (on ? p.cooling[z]! : 0)), closed: [...now.closed], closeHour: now.closeHour,
    crew: now.grounds?.chairlift ? [...now.grounds.chairlift.crew] : null, stations: LIFT.stations,
    board: faultBoard({ inputs, now }),
  };
}

/** What an order is about. */
export function keyOf(o: Order): string {
  switch (o.kind) {
    case 'officers': case 'cool': case 'closeZone': return `${o.kind}-${o.zone}`;
    case 'staff': return `staff-${o.from}-${o.to}`;
    case 'crew': return `crew-${o.station}`;
    case 'fix': case 'overtime': return faultKey(o);
    default: return o.kind;
  }
}

/** The number an order changes, as it stands now, or null for an order that has none. */
export const valueNow = (o: Order, s: Standing): number | null => (o.kind === 'officers' ? s.officers[o.zone]! : o.kind === 'lots' ? s.lots : o.kind === 'crew' ? s.crew?.[o.station] ?? null : null);

/** Whether an order can still do something. Nothing can be changed once the grounds are closed. */
export function canGive(o: Order, s: Standing): boolean {
  if (s.next >= FAIR_HOURS || s.next >= s.closeHour) return false;
  switch (o.kind) {
    case 'staff': return o.from !== o.to && o.people > 0 && s.staff[o.from] >= 1;
    case 'cool': case 'closeZone': return !s.closed[o.zone];
    case 'closeGrounds': return o.hour >= s.next && o.hour < s.closeHour;
    case 'crew': return s.crew !== null && s.next < LIFT.lastHour;
    case 'fix': case 'overtime': return canOrder(o, s.board);
    default: return true;
  }
}

/** The hour an order takes hold if it is given now. Officers count and are paid from 18:00. */
export const holdsFrom = (o: Order, s: Standing): number => (o.kind === 'officers' ? Math.max(NIGHT, s.next) : o.kind === 'closeGrounds' ? o.hour : s.next);

/** What the simulation will charge for an order given now, over the rest of the day. */
export function costOf(o: Order, state: DayState): number {
  const { inputs, now } = state, h = now.hour, left = (FAIR_HOURS - h) / FAIR_HOURS;
  switch (o.kind) {
    case 'officers': return T.security.hourlyRate * (o.to - now.officers[o.zone]!) * Math.max(0, now.closeHour - Math.max(NIGHT, h));
    case 'lots': return (o.to - now.access.lots) * T.access.parkAndRide.lotCost * (1 - inputs.parcels.busDiscount) * left;
    case 'cool': return (T.cooling.dailyCost + (inputs.balance.coolingCapacity ? T.balance.cooling.staff * T.staff.wage * T.staff.hoursPerDay : 0)) * left;
    case 'crew': return T.staff.wage * (o.to - (now.grounds?.chairlift?.crew[o.station] ?? 0)) * Math.max(0, Math.min(now.closeHour, LIFT.lastHour) - h);
    case 'fix': case 'overtime': return faultCost(o);
    default: return 0;
  }
}

/** An order in a few plain words. `was` is the number before it, for the orders that change one, and `board` the list, for those about it. */
export function orderWords(o: Order, was: number | null, board: FaultBoard | null = null): string {
  const before = was === null ? '' : `, was ${formatCount(was)}`;
  switch (o.kind) {
    case 'officers': return `${ZONE_LABELS[o.zone]}: ${formatCount(o.to)} ${o.to === 1 ? 'officer' : 'officers'}${before}`;
    case 'staff': return `${formatCount(o.people)} staff from ${DEPARTMENT_LABELS[o.from].toLowerCase()} to ${DEPARTMENT_LABELS[o.to].toLowerCase()}`;
    case 'lots': return `Park and ride: ${formatCount(o.to)} ${o.to === 1 ? 'lot' : 'lots'}${before}`;
    case 'cool': return `Cool room in ${ZONE_LABELS[o.zone]}`;
    case 'closeZone': return `${ZONE_LABELS[o.zone]} closed for the day`;
    case 'closeGrounds': return `Grounds close at ${formatHour(FIRST_HOUR + o.hour)}`;
    case 'crew': return `Chairlift crew at ${ZONE_LABELS[LIFT.stations[o.station]!]}: ${formatCount(o.to)}${before}`;
    case 'fix': case 'overtime': return faultWords(o, board);
  }
}

/** Turns an order into one that has been given, with its words, its cost and its hour. */
export function give(order: Order, state: DayState): Given {
  const s = standing(state);
  return { key: keyOf(order), order, words: orderWords(order, valueNow(order, s), s.board), cost: costOf(order, state), hour: holdsFrom(order, s) };
}

/** All the orders for one hour, in the form the simulation takes them. */
export function toChange(orders: readonly Order[], state: DayState): HourChange {
  const change: HourChange = {}, { now } = state, faults = coreOrders(orders.filter(isFaultOrder), state);
  if (faults) change.faults = faults;
  for (const o of orders) switch (o.kind) {
    case 'officers': change.officers ??= [...now.officers]; change.officers[o.zone] = o.to; break;
    case 'staff': (change.moveStaff ??= []).push({ from: o.from, to: o.to, people: o.people }); break;
    case 'lots': change.parkAndRide = o.to; break;
    case 'cool': (change.openCoolRooms ??= []).push(o.zone); break;
    case 'closeZone': (change.closeZones ??= []).push(o.zone); break;
    case 'closeGrounds': change.closeHour = o.hour; break;
    case 'crew': change.chairliftCrew ??= [...(now.grounds?.chairlift?.crew ?? [0, 0])] as [number, number]; change.chairliftCrew[o.station as 0] = o.to; break;
  }
  return change;
}
