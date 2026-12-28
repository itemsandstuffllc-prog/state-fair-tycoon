/** Who plays the concert hall, what it costs and who comes. Knows an act by its id only. */
import { TUNABLES as T } from '../tunables.ts';
import { ACTS } from '../data/acts.ts';
import type { Act } from '../data/acts.ts';
import { sum } from './rng.ts';
import type { Booking, DayContext, FairState, PaidBooking, Policy } from './types.ts';

const A = T.acts;
export const actOf = (id: string): Act => {
  const act = ACTS.find((a) => a.id === id);
  if (!act) throw new Error(`no act ${id}`);
  return act;
};

/** Share of an act's usual demand at a ticket price. Fans barely mind a price in the band and leave fast above it. */
export const priceResponse = (act: Pick<Act, 'price'>, price: number): number =>
  Math.exp((1 - (Math.max(0, price) / act.price) ** A.pricePower) / A.pricePower);

/** Tonight's concert, whether it comes from the three original tiers or from a bill of named acts. */
export interface Tonight {
  /** Tickets fans want before luck, and what the fair charges and pays. */
  demand: number; price: number; cost: number;
  /** Show points, as in the original tiers. */
  show: number;
  /** Ticket holders by segment. Null on the original tiers, which bring adults and teens and friends of every kind. */
  mix: readonly number[] | null;
}

/** Acts that will play. After the first winter only those with a deposit do. */
export function billFor(state: Pick<FairState, 'bookings'>, p: Policy): (Booking | null)[] {
  return (p.bill ?? []).map((b, day) => (b && (!state.bookings || state.bookings.some((x) => x.day === day && x.act === b.act)) ? b : null));
}

const isBig = (act: Act): boolean => act.level === 'headliner';
const thinned = (nights: number, fresh: number, power: number): number => Math.min(1, fresh / Math.max(1, nights)) ** power;

/** The concert on one day. Demand leaves out the night's luck and the seats, which the day itself applies. */
export function concertOn(state: FairState, p: Policy, ctx: DayContext): Tonight {
  if (!p.bill) {
    const C = T.concerts, act = C.tiers[p.concerts[ctx.day]!];
    const nights = p.concerts.filter((c) => c !== 'none').length;
    return { demand: act.draw * Math.min(1, C.freshNights / Math.max(1, nights)) ** C.dilution, price: act.price, cost: act.cost, show: act.show, mix: null };
  }
  const bill = billFor(state, p), b = bill[ctx.day];
  if (!b) return { demand: 0, price: 0, cost: 0, show: 0, mix: A.audiences.adults };
  const act = actOf(b.act), acts = bill.filter((x) => x !== null).map((x) => actOf(x.act));
  const night = 1 + (A.night[ctx.dow]! - 1) * A.nightWeight[act.level];
  return {
    demand: act.draw * night * priceResponse(act, b.price) * A.weather[ctx.weather]
      * thinned(acts.length, T.concerts.freshNights, T.concerts.dilution) * (isBig(act) ? thinned(acts.filter(isBig).length, A.freshStars, A.starFade) : 1),
    price: b.price, cost: act.booking, show: A.show[act.level], mix: A.audiences[act.audience],
  };
}

/** Mean show points a day, part of what guests think the gate is worth. */
export const showPoints = (p: Policy): number => (p.bill
  ? sum(p.bill.map((b) => (b ? A.show[actOf(b.act).level] : 0))) / p.bill.length
  : sum(p.concerts.map((c) => T.concerts.tiers[c].show)) / p.concerts.length);

/** Big names on the bill lift interest in the whole fair a little. 1 with none, and with the original tiers. */
export const buzz = (state: Pick<FairState, 'bookings'>, p: Policy): number => (p.bill
  ? 1 + Math.min(A.buzzCap, sum(billFor(state, p).map((b) => (b ? A.buzz * Math.max(0, actOf(b.act).draw - A.buzzFrom) : 0)))) : 1);

const deposit = (act: Act): number => act.booking * A.deposit;

/** Winter: signs next year's acts in calendar order and pays the deposits. An act the fair cannot put money down for is not booked. */
export function bookActs(p: Policy, cash: number): { bookings: PaidBooking[] | null; cash: number; dropped: number } {
  if (!p.bill) return { bookings: null, cash, dropped: 0 };
  const bookings: PaidBooking[] = [];
  let dropped = 0;
  p.bill.forEach((b, day) => {
    if (!b) return;
    const paid = deposit(actOf(b.act));
    if (cash < paid) { dropped++; return; }
    cash -= paid;
    bookings.push({ day, act: b.act, paid });
  });
  return { bookings, cash, dropped };
}

/**
 * Deposits already paid toward this season. `credit` is money that left the bank last winter and so is not owed again. `lost` is the part
 * of it paid for acts the player has since dropped. No winter comes before season one, so its acts are paid in full at the fair.
 */
export function depositsPaid(state: Pick<FairState, 'bookings'>, p: Policy): { credit: number; lost: number } {
  const paid = state.bookings ?? [], plays = billFor(state, p);
  return { credit: sum(paid.map((x) => x.paid)), lost: sum(paid.filter((x) => plays[x.day]?.act !== x.act).map((x) => x.paid)) };
}
