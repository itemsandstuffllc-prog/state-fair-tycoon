import type { DayState, Department, HourChange } from '@sim/core/day.ts';
import type { FaultBoard } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatHour } from '../format.ts';
import { DEPARTMENT_LABELS, ZONE_LABELS } from '../labels.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';
import { STANDS_IN } from './fault-places.ts';
import { boardOf, canOrder, coreOrders, faultCost, faultKey, faultWords, isFaultOrder } from './faults.ts';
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
    board: boardOf({ inputs, now }),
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

/** An order in a few plain words. `was` is the number before it, for the orders that change one, and `board` the list, for those about it, with the food stands of the fair by zone. */
export function orderWords(o: Order, was: number | null, board: FaultBoard | null = null, stands: Parameters<typeof faultWords>[2] = STANDS_IN): string {
  const before = was === null ? '' : `, was ${formatCount(was)}`;
  switch (o.kind) {
    case 'officers': return `${ZONE_LABELS[o.zone]}: ${formatCount(o.to)} ${o.to === 1 ? 'officer' : 'officers'}${before}`;
    case 'staff': return `${formatCount(o.people)} staff from ${DEPARTMENT_LABELS[o.from].toLowerCase()} to ${DEPARTMENT_LABELS[o.to].toLowerCase()}`;
    case 'lots': return `Park and ride: ${formatCount(o.to)} ${o.to === 1 ? 'lot' : 'lots'}${before}`;
    case 'cool': return `Cool room in ${ZONE_LABELS[o.zone]}`;
    case 'closeZone': return `${ZONE_LABELS[o.zone]} closed for the day`;
    case 'closeGrounds': return `Grounds close at ${formatHour(FIRST_HOUR + o.hour)}`;
    case 'crew': return `Chairlift crew at ${ZONE_LABELS[LIFT.stations[o.station]!]}: ${formatCount(o.to)}${before}`;
    case 'fix': case 'overtime': return faultWords(o, board, stands);
  }
}

/** Turns an order into one that has been given, with its words, its cost and its hour. */
export function give(order: Order, state: DayState, stands: Parameters<typeof faultWords>[2] = STANDS_IN): Given {
  const s = standing(state);
  return { key: keyOf(order), order, words: orderWords(order, valueNow(order, s), s.board, stands), cost: costOf(order, state), hour: holdsFrom(order, s) };
}

/** The orders about the list among those that wait, but for the one with a key. */
export const faultsIn = (queue: readonly Given[], but = ''): FaultOrder[] => queue.flatMap((q) => (q.key !== but && isFaultOrder(q.order) ? [q.order] : []));

/**
 * Puts an order among those that wait for the next hour and gives the new list, or null if it could do nothing. One for the same thing takes the old
 * one's place, and staff moved the same way add up. A day played by hand and one played again from its orders both come through here, so they cannot differ.
 */
export function queued(queue: readonly Given[], order: Order, state: DayState, stands: Parameters<typeof faultWords>[2] = STANDS_IN): Given[] | null {
  const old = queue.find((q) => q.key === keyOf(order)), now = standing(state), without = queue.filter((q) => q !== old);
  if (isFaultOrder(order)) {
    // Taking back what is waiting is all it needs to leave overtime as it stands.
    if (order.kind === 'overtime' && old && now.board?.overtime.booked === order.on) return without;
    now.board = boardOf(state, coreOrders(faultsIn(queue, old?.key), state));
  }
  if (!canGive(order, now)) return null;
  let next = order;
  if (order.kind === 'staff') {
    // Staff already promised elsewhere cannot be sent twice.
    const promised = without.reduce((n, { order: o }) => n + (o.kind === 'staff' && o.from === order.from ? o.people : 0), 0);
    const people = Math.min(order.people + (old?.order.kind === 'staff' ? old.order.people : 0), Math.floor(now.staff[order.from] - promised));
    if (people <= 0) return null;
    next = { ...order, people };
  }
  const given = give(next, state, stands), was = valueNow(order, now);
  // Officers are planned in shares of a shift, so a number counts as unchanged when it reads the same.
  if (was !== null && 'to' in next && typeof next.to === 'number' && next.to === Math.round(was)) return without;
  // The orders about the list work on each other, so the newest comes last.
  if (isFaultOrder(next)) return [...without, given];
  return old ? queue.map((q) => (q === old ? given : q)) : [...queue, given];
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
