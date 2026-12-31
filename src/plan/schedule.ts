import { isDealDay } from '@sim/core/events.ts';
import { themeFor } from '@sim/core/themes.ts';
import type { CardRules } from '@sim/core/themes.ts';
import type { Booking, CardId, ParadeTime, Policy, ShowKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { NO_PARADE, readBill, readParade, writeBill, writeParade } from './bill.ts';
import type { Bill, Parade } from './bill.ts';
import data from './plan.json';

// The calendar of a plan: theme days, food deal days, the closing show, the concerts and the parade, and how they stand in an address. The last two are told of in bill.ts.

/** One of the simulation's theme cards that a player can give a day. The other one is two of these on one day, which the simulation keeps for an experiment. */
export type Card = Exclude<CardId, 'seniorMorning'>;

/** A closing show and the nights it is booked for, counted from 0. With no nights there is no show. */
export interface Show { kind: ShowKind; days: readonly number[] }

/** What the player has set of the calendar. A part that is left out is the manager's, and so is a day without a theme of the player's. */
export interface Calendar {
  /** The theme card of a day, counted from 0, or null for none. */
  themes?: Readonly<Record<number, CardId | null>>;
  dealDays?: readonly number[];
  /** What the small portion costs on a deal day, in dollars. */
  dealPrice?: number;
  show?: Show;
  /** The traffic crew on show nights, as a share of a full one. */
  crew?: number;
  /** Named acts for all twelve nights. Left out, the manager's concerts play. */
  bill?: Bill;
  parade?: Parade;
}

/** A calendar with nothing left to the manager. Without a bill the older sizes of the manager's policy play, and without a parade there is none. */
export interface FullCalendar { themes: readonly (CardId | null)[]; dealDays: readonly number[]; dealPrice: number; show: Show; crew: number; bill?: Bill; parade?: Parade }

const DAYS = T.calendar.seasonDays, [LEAST, MOST] = T.dealDay.prices as [number, number];

/** The steps and sizes of the Calendar tab. The two ends of the deal price are the simulation's own. */
export const SCHEDULE = { ...data.calendar, deal: { ...data.calendar.deal, least: LEAST, most: MOST } };

/** An empty calendar: no theme, no food deal, no closing show and no parade, with the manager's concerts. */
export const NOTHING_ON: FullCalendar = { themes: Array<null>(DAYS).fill(null), dealDays: [], dealPrice: T.dealDay.defaultPrice, show: { kind: 'none', days: [] }, crew: 1 };

/** A calendar with every theme, food deal and closing show taken off. Its concerts, its parade, the price of a deal and the crew of a show stay as they are. */
export const cleared = (calendar: FullCalendar): FullCalendar => ({ ...calendar, themes: NOTHING_ON.themes, dealDays: [], show: NOTHING_ON.show });

/** Whether a calendar has no theme, no food deal and no closing show. It can still have concerts and a parade. */
export const nothingRuns = ({ themes, dealDays, show }: FullCalendar): boolean => themes.every((card) => card === null) && dealDays.length === 0 && show.days.length === 0;

/** A letter for each card, in the order the page shows them: the ones that cut a price first. */
const CARD_LETTERS: Record<Card, string> = { family: 'f', senior: 's', kids: 'k', college: 'c', veterans: 'v', charity: 'h', freeMorning: 'm', sensory: 'q', cause: 'w' };
const SHOW_LETTERS = { fireworks: 'f', drones: 'd' } as const, NONE = '0', DAY_SIGNS = '123456789abc';
/** The parts of a calendar in an address. */
const LETTERS = { themes: 'a', dealDays: 'e', dealPrice: 'm', show: 'f', crew: 'x', bill: 'l', parade: 'o' } as const;

/** The theme cards a player can pick from, in the order the page shows them. */
export const CARDS = Object.keys(CARD_LETTERS) as Card[];

const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((n, i) => n === b[i]);

/** Some days with one of them switched on or off, always in order. */
export const withDay = (days: readonly number[], day: number): number[] => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b));

/** The calendar of a policy. */
export const calendarOf = ({ calendar, dealDays, dealPrice, show, showDays, exitStaff, bill, extras }: Policy): FullCalendar => ({
  themes: [...calendar], dealDays: [...dealDays], dealPrice, show: { kind: show, days: [...showDays] }, crew: exitStaff, ...(bill ? { bill } : {}), ...(extras?.parade ? running(extras.parade) : {}),
});

/** A parade as a part of a calendar, or nothing when it has no day. */
const running = (parade: Parade | undefined): { parade?: Parade } => (parade && parade.days.length > 0 ? { parade } : {});

/** What a player has set of the calendar with the manager's in the gaps. */
export const fullCalendar = (own: Calendar | undefined, managers: FullCalendar): FullCalendar => ({
  themes: managers.themes.map((card, day) => { const mine = own?.themes?.[day]; return mine === undefined ? card : mine; }),
  dealDays: own?.dealDays ?? managers.dealDays, dealPrice: own?.dealPrice ?? managers.dealPrice, show: own?.show ?? managers.show, crew: own?.crew ?? managers.crew,
  ...(own?.bill ?? managers.bill ? { bill: (own?.bill ?? managers.bill)! } : {}), ...running(own?.parade ?? managers.parade),
});

const sameBill = (a: Bill | undefined, b: Bill | undefined): boolean => (a && writeBill(a)) === (b && writeBill(b));
const sameParade = (a: Parade, b: Parade): boolean => writeParade(a, writeDays) === writeParade(b, writeDays);

/** The parts of a calendar that are not the manager's own, or nothing when they all are. The price of a deal that never runs and the crew of a show that never runs change nothing, so they are left out. */
export function ownCalendar(calendar: FullCalendar, managers: FullCalendar): Calendar | undefined {
  const own: Calendar = {}, { themes, dealDays, dealPrice, show, crew } = calendar, days = themes.flatMap((card, day) => (card === managers.themes[day] ? [] : [[day, card] as const]));
  if (days.length > 0) own.themes = Object.fromEntries(days);
  if (!same(dealDays, managers.dealDays)) own.dealDays = dealDays;
  if (dealDays.length > 0 && dealPrice !== managers.dealPrice) own.dealPrice = dealPrice;
  if (show.kind !== managers.show.kind || !same(show.days, managers.show.days)) own.show = show;
  if (show.days.length > 0 && crew !== managers.crew) own.crew = crew;
  if (calendar.bill && !sameBill(calendar.bill, managers.bill)) own.bill = calendar.bill;
  if (!sameParade(calendar.parade ?? NO_PARADE, managers.parade ?? NO_PARADE)) own.parade = calendar.parade ?? NO_PARADE;
  return Object.keys(own).length > 0 ? own : undefined;
}

/** The manager's calendar with the player's over it, in the simulation's own fields. */
export function scheduled(policy: Policy, { themes, dealDays, dealPrice, show, crew, bill, parade }: Calendar): Partial<Policy> {
  const { parade: _, ...rest } = policy.extras ?? {}, extras = { ...rest, ...(parade && parade.days.length > 0 ? { parade: { ...parade, days: [...parade.days] } } : {}) };
  return {
    ...(themes ? { calendar: policy.calendar.map((card, day) => (themes[day] === undefined ? card : themes[day])) } : {}),
    ...(dealDays ? { dealDays: [...dealDays] } : {}), ...(dealPrice === undefined ? {} : { dealPrice }),
    ...(show ? { show: show.kind, showDays: [...show.days] } : {}), ...(crew === undefined ? {} : { exitStaff: crew }),
    ...(bill ? { bill: bill.map((b) => b && { ...b }) } : {}), ...(parade && (policy.extras || Object.keys(extras).length > 0) ? { extras } : {}),
  };
}

/** What a season's calendar had on one of its days: the theme with the points that guests gave for it, the price of a food deal, the act of a bill and the time of a parade. The show is in the day's own result, and so are the manager's concerts, which have no names. */
export interface OnTheDay { theme?: { card: CardId; points: number }; dealPrice?: number; act?: Booking; parade?: ParadeTime }

/** Reads what a policy has on a day at a fair with these rules, or nothing for a day without any of it. */
export function onTheDay(policy: Policy, day: number, rules: CardRules): OnTheDay | undefined {
  const card = policy.calendar[day], theme = themeFor(policy, day, rules), act = policy.bill?.[day], parade = policy.extras?.parade;
  const on: OnTheDay = { ...(card && theme ? { theme: { card, points: theme.goodwill } } : {}), ...(isDealDay(policy, day) ? { dealPrice: policy.dealPrice } : {}), ...(act ? { act } : {}), ...(parade?.days.includes(day) ? { parade: parade.time } : {}) };
  return Object.keys(on).length > 0 ? on : undefined;
}

const writeDays = (days: readonly number[]): string => (days.length === 0 ? NONE : days.map((day) => DAY_SIGNS[day]).join(''));

/** Reads a row of days such as 29 or 4b, or 0 for none. Null when it makes no sense. */
function readDays(text: string): number[] | null {
  if (text === NONE) return [];
  const days = [...text].map((sign) => DAY_SIGNS.indexOf(sign));
  return days.length === 0 || days.includes(-1) || new Set(days).size < days.length ? null : days.sort((a, b) => a - b);
}

/**
 * Writes a calendar for a page's address in up to seven parts. Days are 1 to 9 and then a, b and c. a6f7s is a theme on day 6 and one on day 7, with a letter for
 * each card and 0 for none. e29 is food deals on days 2 and 9, and m2.5 their price. ff4b is fireworks on days 4 and 11, fd4 drones on day 4, and f0 no show.
 * x50 is half the traffic crew. Whatever is left out is the manager's, so a calendar with all of the balanced manager's taken off is a2060708090-e0-f0.
 * lzzzlze0zzzzw60 is a bill, with an act on days 4, 6 and 11, and o64b a parade with six floats on days 4 and 11, both as bill.ts has them.
 */
export function writeCalendar({ themes = {}, dealDays, dealPrice, show, crew, bill, parade }: Calendar = {}): string[] {
  const cards = Object.entries(themes).map(([day, card]) => `${DAY_SIGNS[Number(day)]}${card === null ? NONE : CARD_LETTERS[card as Card]}`);
  return [
    ...(cards.length === 0 ? [] : [`${LETTERS.themes}${cards.join('')}`]), ...(dealDays ? [`${LETTERS.dealDays}${writeDays(dealDays)}`] : []), ...(dealPrice === undefined ? [] : [`${LETTERS.dealPrice}${dealPrice}`]),
    ...(show ? [`${LETTERS.show}${show.kind === 'none' || show.days.length === 0 ? NONE : `${SHOW_LETTERS[show.kind]}${writeDays(show.days)}`}`] : []), ...(crew === undefined ? [] : [`${LETTERS.crew}${Math.round(crew * 100)}`]),
    ...(bill ? [`${LETTERS.bill}${writeBill(bill)}`] : []), ...(parade ? [`${LETTERS.parade}${writeParade(parade, writeDays)}`] : []),
  ];
}

/** Reads one part of a calendar into `calendar`. A part that makes no sense, or that is there already, is left out. */
export function readCalendar(calendar: Calendar, letter: string | undefined, rest: string): void {
  if (letter === LETTERS.themes && !calendar.themes && /^([1-9abc][0a-z])+$/.test(rest)) {
    const said = rest.match(/../g)!.map((pair) => [DAY_SIGNS.indexOf(pair[0]!), pair[1] === NONE ? null : CARDS.find((card) => CARD_LETTERS[card] === pair[1])] as const);
    if (said.every(([, card]) => card !== undefined) && new Set(said.map(([day]) => day)).size === said.length) calendar.themes = Object.fromEntries(said) as Record<number, Card | null>;
  } else if (letter === LETTERS.dealDays && !calendar.dealDays) {
    const days = readDays(rest);
    if (days) calendar.dealDays = days;
  } else if (letter === LETTERS.dealPrice && calendar.dealPrice === undefined && /^\d{1,2}(\.\d{1,2})?$/.test(rest)) {
    const { by, least, most } = SCHEDULE.deal;
    calendar.dealPrice = Math.min(most, Math.max(least, Math.round(Number(rest) / by) * by));
  } else if (letter === LETTERS.show && !calendar.show) {
    const kind = (['fireworks', 'drones'] as const).find((k) => SHOW_LETTERS[k] === rest[0]), days = kind && readDays(rest.slice(1));
    if (rest === NONE) calendar.show = { kind: 'none', days: [] };
    else if (days && days.length > 0) calendar.show = { kind, days };
  } else if (letter === LETTERS.crew && calendar.crew === undefined && /^\d{1,3}$/.test(rest)) {
    const asked = Number(rest) / 100;
    calendar.crew = SCHEDULE.crew.reduce((near, size) => (Math.abs(size - asked) < Math.abs(near - asked) ? size : near));
  } else if (letter === LETTERS.bill && !calendar.bill) {
    const bill = readBill(rest);
    if (bill) calendar.bill = bill;
  } else if (letter === LETTERS.parade && !calendar.parade) {
    const parade = readParade(rest, readDays);
    if (parade) calendar.parade = parade;
  }
}
