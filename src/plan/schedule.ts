import { isDealDay } from '@sim/core/events.ts';
import { themeFor } from '@sim/core/themes.ts';
import type { CardId, Policy, ShowKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import data from './plan.json';

// The calendar of a plan: theme days, food deal days and the closing show, and how they stand in an address. Concerts and the parade have no part here yet.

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
}

/** A calendar with nothing left to the manager. */
export interface FullCalendar { themes: readonly (CardId | null)[]; dealDays: readonly number[]; dealPrice: number; show: Show; crew: number }

const DAYS = T.calendar.seasonDays, [LEAST, MOST] = T.dealDay.prices as [number, number];

/** The steps and sizes of the Calendar tab. The two ends of the deal price are the simulation's own. */
export const SCHEDULE = { ...data.calendar, deal: { ...data.calendar.deal, least: LEAST, most: MOST } };

/** An empty calendar: no theme, no food deal and no closing show. */
export const NOTHING_ON: FullCalendar = { themes: Array<null>(DAYS).fill(null), dealDays: [], dealPrice: T.dealDay.defaultPrice, show: { kind: 'none', days: [] }, crew: 1 };

/** A letter for each card, in the order the page shows them: the ones that cut a price first. */
const CARD_LETTERS: Record<Card, string> = { family: 'f', senior: 's', kids: 'k', college: 'c', veterans: 'v', charity: 'h', freeMorning: 'm', sensory: 'q', cause: 'w' };
const SHOW_LETTERS = { fireworks: 'f', drones: 'd' } as const, NONE = '0', DAY_SIGNS = '123456789abc';
/** The parts of a calendar in an address. */
const LETTERS = { themes: 'a', dealDays: 'e', dealPrice: 'm', show: 'f', crew: 'x' } as const;

/** The theme cards a player can pick from, in the order the page shows them. */
export const CARDS = Object.keys(CARD_LETTERS) as Card[];

const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((n, i) => n === b[i]);

/** Some days with one of them switched on or off, always in order. */
export const withDay = (days: readonly number[], day: number): number[] => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b));

/** The calendar of a policy. */
export const calendarOf = ({ calendar, dealDays, dealPrice, show, showDays, exitStaff }: Policy): FullCalendar => ({ themes: [...calendar], dealDays: [...dealDays], dealPrice, show: { kind: show, days: [...showDays] }, crew: exitStaff });

/** What a player has set of the calendar with the manager's in the gaps. */
export const fullCalendar = (own: Calendar | undefined, managers: FullCalendar): FullCalendar => ({
  themes: managers.themes.map((card, day) => { const mine = own?.themes?.[day]; return mine === undefined ? card : mine; }),
  dealDays: own?.dealDays ?? managers.dealDays, dealPrice: own?.dealPrice ?? managers.dealPrice, show: own?.show ?? managers.show, crew: own?.crew ?? managers.crew,
});

/** The parts of a calendar that are not the manager's own, or nothing when they all are. The price of a deal that never runs and the crew of a show that never runs change nothing, so they are left out. */
export function ownCalendar(calendar: FullCalendar, managers: FullCalendar): Calendar | undefined {
  const own: Calendar = {}, { themes, dealDays, dealPrice, show, crew } = calendar, days = themes.flatMap((card, day) => (card === managers.themes[day] ? [] : [[day, card] as const]));
  if (days.length > 0) own.themes = Object.fromEntries(days);
  if (!same(dealDays, managers.dealDays)) own.dealDays = dealDays;
  if (dealDays.length > 0 && dealPrice !== managers.dealPrice) own.dealPrice = dealPrice;
  if (show.kind !== managers.show.kind || !same(show.days, managers.show.days)) own.show = show;
  if (show.days.length > 0 && crew !== managers.crew) own.crew = crew;
  return Object.keys(own).length > 0 ? own : undefined;
}

/** The manager's calendar with the player's over it, in the simulation's own fields. */
export function scheduled(policy: Policy, { themes, dealDays, dealPrice, show, crew }: Calendar): Partial<Policy> {
  return {
    ...(themes ? { calendar: policy.calendar.map((card, day) => (themes[day] === undefined ? card : themes[day])) } : {}),
    ...(dealDays ? { dealDays: [...dealDays] } : {}), ...(dealPrice === undefined ? {} : { dealPrice }),
    ...(show ? { show: show.kind, showDays: [...show.days] } : {}), ...(crew === undefined ? {} : { exitStaff: crew }),
  };
}

/** What a season's calendar had on one of its days: the theme with the points that guests gave for it, and the price of a food deal. The show is in the day's own result. */
export interface OnTheDay { theme?: { card: CardId; points: number }; dealPrice?: number }

/** Reads what a policy has on a day, or nothing for a day without a theme and without a food deal. */
export function onTheDay(policy: Policy, day: number): OnTheDay | undefined {
  const card = policy.calendar[day], theme = themeFor(policy, day), deal = isDealDay(policy, day);
  return card || deal ? { ...(card && theme ? { theme: { card, points: theme.goodwill } } : {}), ...(deal ? { dealPrice: policy.dealPrice } : {}) } : undefined;
}

const writeDays = (days: readonly number[]): string => (days.length === 0 ? NONE : days.map((day) => DAY_SIGNS[day]).join(''));

/** Reads a row of days such as 29 or 4b, or 0 for none. Null when it makes no sense. */
function readDays(text: string): number[] | null {
  if (text === NONE) return [];
  const days = [...text].map((sign) => DAY_SIGNS.indexOf(sign));
  return days.length === 0 || days.includes(-1) || new Set(days).size < days.length ? null : days.sort((a, b) => a - b);
}

/**
 * Writes a calendar for a page's address in up to five parts. Days are 1 to 9 and then a, b and c. a6f7s is a theme on day 6 and one on day 7, with a letter for
 * each card and 0 for none. e29 is food deals on days 2 and 9, and m2.5 their price. ff4b is fireworks on days 4 and 11, fd4 drones on day 4, and f0 no show.
 * x50 is half the traffic crew.
 */
export function writeCalendar({ themes = {}, dealDays, dealPrice, show, crew }: Calendar = {}): string[] {
  const cards = Object.entries(themes).map(([day, card]) => `${DAY_SIGNS[Number(day)]}${card === null ? NONE : CARD_LETTERS[card as Card]}`);
  return [
    ...(cards.length === 0 ? [] : [`${LETTERS.themes}${cards.join('')}`]), ...(dealDays ? [`${LETTERS.dealDays}${writeDays(dealDays)}`] : []), ...(dealPrice === undefined ? [] : [`${LETTERS.dealPrice}${dealPrice}`]),
    ...(show ? [`${LETTERS.show}${show.kind === 'none' || show.days.length === 0 ? NONE : `${SHOW_LETTERS[show.kind]}${writeDays(show.days)}`}`] : []), ...(crew === undefined ? [] : [`${LETTERS.crew}${Math.round(crew * 100)}`]),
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
  }
}
