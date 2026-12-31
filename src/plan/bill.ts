import { actOf } from '@sim/core/acts.ts';
import { ACTS } from '@sim/data/acts.ts';
import type { Act } from '@sim/data/acts.ts';
import type { Booking, ConcertTier, ParadeTime } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import data from './plan.json';
import { stepped } from './step.ts';

// The concert bill and the parade of a plan, and how they stand in an address. A bill replaces the manager's sizes on all twelve nights, because that is what
// the simulation does with one: a night without an act on it is dark. So a bill is always whole, and is never written over the manager's concerts night by night.

/** An act and its ticket price for each of the twelve nights, or null for a night without a concert. */
export type Bill = readonly (Booking | null)[];

/** A parade: its time of day, the days it runs, counted from 0, and how many floats have a sponsor. Without a day there is none. */
export interface Parade { time: ParadeTime; days: readonly number[]; floats: number }

const DAYS = T.calendar.seasonDays, { ticket: TICKET } = data.calendar;

/** A bill with no concert on any night, and no parade. */
export const DARK: Bill = Array<null>(DAYS).fill(null), NO_PARADE: Parade = { time: 'afternoon', days: [], floats: 0 };

/** The times a parade can go out, in the order of the day, and the most floats it has room for. Both are the simulation's own. */
export const PARADE_TIMES = Object.keys(T.later.parade.times) as ParadeTime[], MOST_FLOATS = T.later.parade.floats;

/** The bill with another act, or none, on one night. */
export const withNight = (bill: Bill, day: number, booking: Booking | null): Bill => bill.map((b, d) => (d === day ? booking : b));

/** The highest ticket price that can be asked for an act. How far over the top of the range its fans take as fair that is, is in plan.json. */
export const topTicket = (id: string): number => Math.round(actOf(id).band[1] * TICKET.most);

/** Holds a ticket price to whole dollars that can be asked for an act. */
export const heldTicket = (id: string, price: number): number => Math.min(topTicket(id), Math.max(0, Math.round(price)));

/** The ticket price of an act one step down (-1) or up (1). It stops at the price its fans are used to, and at free with admission. */
export const stepTicket = (id: string, price: number, way: -1 | 1): number => { const { level, price: usual } = actOf(id); return stepped({ by: TICKET.by[level], least: 0, most: topTicket(id) }, price, way, usual); };

/** The acts nearest one of the older sizes: those of the level that holds the act nearest in tickets, the nearest first. */
function nearest(tier: Exclude<ConcertTier, 'none'>): Act[] {
  const { draw } = T.concerts.tiers[tier], near = [...ACTS].sort((a, b) => Math.abs(a.draw - draw) - Math.abs(b.draw - draw));
  return near.filter((act) => act.level === near[0]!.level);
}

/** A bill of the acts nearest a manager's sizes, night for night, at the price their fans are used to. His dark nights stay dark, and nobody plays twice before every act of that level has played. */
export function billLike(concerts: readonly ConcertTier[]): Bill {
  const played = { local: 0, mid: 0, top: 0 };
  return concerts.map((tier) => {
    if (tier === 'none') return null;
    const acts = nearest(tier), { id, price } = acts[played[tier]++ % acts.length]!;
    return { act: id, price };
  });
}

const FIRST_LETTER = 'a'.charCodeAt(0), NO_ACT = 'z', NONE = '0', TIME_LETTERS: Record<ParadeTime, string> = { morning: 'm', afternoon: '', dusk: 'd' };
const letterOf = (id: string): string => String.fromCharCode(FIRST_LETTER + ACTS.findIndex((act) => act.id === id));

/** Writes a bill night by night: a letter for the act, a to x in the order of the roster, with its ticket price behind it unless it is the one its fans are used to, and z for a dark night. Dark nights at the end are left out, and 0 alone is a bill with no concert at all. */
export const writeBill = (bill: Bill): string => bill.map((b) => (b ? `${letterOf(b.act)}${b.price === actOf(b.act).price ? '' : b.price}` : NO_ACT)).join('').replace(new RegExp(`${NO_ACT}+$`), '') || NONE;

/** Reads a bill, or null when it makes no sense. */
export function readBill(text: string): Bill | null {
  if (text === NONE) return DARK;
  const nights = text.match(/[a-x]\d{0,3}|z/g) ?? [];
  if (nights.length === 0 || nights.length > DAYS || nights.join('') !== text) return null;
  return DARK.map((_, day) => {
    const said = nights[day] ?? NO_ACT;
    if (said === NO_ACT) return null;
    const { id, price } = ACTS[said.charCodeAt(0) - FIRST_LETTER]!;
    return { act: id, price: said.length === 1 ? price : heldTicket(id, Number(said.slice(1))) };
  });
}

/** Writes a parade: m for the morning or d for dusk and nothing for the afternoon, the number of floats, and the days as `days` writes them. 0 alone is no parade. */
export const writeParade = ({ time, days, floats }: Parade, write: (days: readonly number[]) => string): string => (days.length === 0 ? NONE : `${TIME_LETTERS[time]}${floats}${write(days)}`);

/** Reads a parade, or null when it makes no sense. */
export function readParade(text: string, read: (text: string) => number[] | null): Parade | null {
  if (text === NONE) return NO_PARADE;
  const [, letter, count, rest] = /^([md]?)(\d)(.+)$/.exec(text) ?? [], days = rest === undefined || rest === NONE ? null : read(rest), floats = Number(count);
  return days && floats <= MOST_FLOATS ? { time: PARADE_TIMES.find((time) => TIME_LETTERS[time] === letter)!, days, floats } : null;
}
