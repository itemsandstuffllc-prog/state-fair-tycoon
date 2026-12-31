import { yieldShare } from '@sim/core/day.ts';
import { dealDepth, dealEffect, showPull } from '@sim/core/events.ts';
import { smallChildChoice } from '@sim/core/rides.ts';
import { cardOf, kidsScale } from '@sim/core/themes.ts';
import type { FairState, Policy, ShowKind } from '@sim/core/types.ts';
import { foodMarkets } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { policyFor } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import { CARDS, SCHEDULE, withDay } from './schedule.ts';
import type { Card, FullCalendar } from './schedule.ts';

const DAYS = T.calendar.seasonDays, { share: CROWD } = T.segments;
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]): number => (xs.length === 0 ? 0 : sum(xs) / xs.length);

/** What the simulation's rules say of a theme card at a fair, for the usual crowd. */
export interface CardFacts {
  card: Card;
  /** What it costs to put on, in dollars. */
  cost: number;
  /** The most extra guests on its day, as a share of the day's own. A day without room to park brings fewer. */
  guests: number;
  /** How much less a ticket brings on average, as a share. */
  ticket: number;
  /** The points it adds to the day's score the first time it is used, while the season's cap is not reached. */
  points: number;
  /** Whether part of the extra guests would have come on another day. */
  moves: boolean;
}

/** What free entry until noon brings, as a share of a day's guests: those who come for it, and those who come earlier than they would have and stay the longer. */
function morningGuests(): number {
  const { freeMorningNew, freeMorningShift, freeMorningHours } = T.promotions;
  return freeMorningNew + freeMorningShift * sum(T.segments.arrival.map((row, s) => (CROWD[s as 0] * sum(row.slice(0, freeMorningHours))) / sum(row)));
}

/** Reads a card's facts from the simulation. A card that needs rides for small children draws by the rides this fair has. */
export function cardFacts(id: Card, opening: Pick<FairState, 'rides'>): CardFacts {
  const card = cardOf(id), scale = card.needsKiddieRides ? kidsScale(smallChildChoice(opening.rides)) : 1, lift = card.lift.map((x) => x * scale), whole = CROWD.map((n, s) => n * yieldShare(s));
  return {
    card: id, cost: card.cost, points: card.goodwill, moves: card.discount,
    guests: sum(lift.map((x, s) => x * CROWD[s as 0])) + (card.bring ? lift[card.bring.from]! * CROWD[card.bring.from as 0] * card.bring.per : 0) + (card.freeMorning ? morningGuests() : 0),
    ticket: 1 - sum(whole.map((x, s) => x * card.pays[s]!)) / sum(whole),
  };
}

/** What a food deal day does at a price, with so many of them in the season. All are shares but the points. */
export interface DealFacts {
  price: number; days: number;
  /** The most extra guests, on a day with room to park. */
  guests: number;
  /** How many more foods a guest buys, and how much smaller the average sale is. */
  foods: number; smaller: number;
  /** How much less a kitchen can sell in an hour. */
  slower: number;
  /** What a stand loses of each dollar it sells that day, because the small portion leaves it less. */
  thin: number;
  points: number;
}

/** Reads what the simulation's rules say of a food deal at this fair. With no deal day picked yet it is told as for one. */
export function dealFacts(opening: FairState, policy: Policy): DealFacts {
  const days = policy.dealDays.length > 0 ? policy.dealDays : [0], { lift, items, sale, capacity, taste, depth } = dealEffect({ ...policy, dealDays: days }, days[0]!, foodMarkets(opening, policy).items)!;
  return { price: policy.dealPrice, days: policy.dealDays.length, guests: sum(lift.map((x, s) => x * CROWD[s as 0])), foods: items - 1, smaller: 1 - sale, slower: 1 - capacity, thin: T.dealDay.thinMargin * depth, points: taste };
}

/** How many more in 100 stands of a grade leave in the winter for every deal day past the ones they put up with, at a price. The grades are in the simulation's order. */
export const dealLeaving = (price: number): number[] => Object.values(T.dealDay.leave).map((x) => x * dealDepth(price));

/** What a closing show costs a night, and what the simulation's rules say of it with so many nights in the season. */
export interface ShowFacts {
  cost: Record<Exclude<ShowKind, 'none'>, number>;
  /** What a full traffic crew costs a night. */
  crewCost: number;
  /** The share of those who would have left before it who stay for it, and how many more arrive in the evening: on Friday and Saturday, and on other nights. */
  stay: number; weekend: number; week: number;
  /** For each size of the crew, how many guests the exits clear without a line. */
  exits: { crew: number; guests: number }[];
}

/** Reads the show's facts. With no night picked yet they are told as for one. */
export function showFacts(policy: Policy): ShowFacts {
  const S = T.show, pull = showPull(policy);
  return { cost: S.cost, crewCost: S.exitCrewCost, stay: S.stay * pull, weekend: S.arrivals[1]! * pull, week: S.arrivals[0]! * pull, exits: SCHEDULE.crew.map((crew) => ({ crew, guests: S.exitBase + S.exitCrew * crew })) };
}

/** Whether the grounds close before a show could start. Then none runs and none is paid for. */
export const closedBeforeShow = ({ closeHour }: Pick<Policy, 'closeHour'>): boolean => closeHour <= T.show.hour;

/** What the forecast seasons say of a calendar. */
export interface CalendarSeason {
  /** Guests on each of the twelve days, on average. */
  days: number[];
  /** Nights with a show booked in all the seasons together, and on how many of them it went up. */
  booked: number; held: number;
  /** For a night on which it went up: the guests there at the time, and the points they give for it and take off for the traffic going home. */
  crowd: number; points: number; traffic: number;
  bill: CalendarBill;
}

/** What a calendar costs the fair in a season, in dollars, as the books have it. */
export interface CalendarBill { themes: number; shows: number; crew: number; all: number }

/** Reads the calendar's part of some seasons that were played. */
export function calendarSeason(runs: readonly SeasonRun[]): CalendarSeason {
  const all = runs.flatMap((r) => r.season.days), booked = all.filter((d) => d.show !== 'none'), held = booked.filter((d) => d.show === 'on');
  const crew = mean(runs.map((r) => r.season.days.filter((d) => d.show !== 'none').length * T.show.exitCrewCost * policyFor(r.settings, r.opening).exitStaff));
  const themes = mean(runs.map((r) => r.season.costs.themes)), show = mean(runs.map((r) => r.season.costs.show));
  return {
    days: Array.from({ length: DAYS }, (_, day) => mean(runs.map((r) => r.season.days[day]!.visitors))),
    booked: booked.length, held: held.length, crowd: mean(held.map((d) => d.hourlyCrowd[T.show.hour]!)),
    points: mean(held.map((d) => d.satisfactionLines.show)), traffic: mean(held.map((d) => -d.satisfactionLines.exitQueue)),
    bill: { themes, shows: show - crew, crew, all: themes + show },
  };
}

/** One change to the calendar that the page tells about. */
export interface CalendarIdea { id: 'deal' | 'show' | 'theme' | 'crew'; calendar: FullCalendar; /** The day and the card of a theme. */ day?: number; card?: Card }

const joined = (a: readonly number[], b: readonly number[]): number[] => b.reduce((days: number[], day) => (days.includes(day) ? days : withDay(days, day)), [...a]);

/** The changes the Calendar tab tells about: food deals on both Thursdays, a show on both Saturdays, a theme on the first free day of the list in plan.json, and with a show the traffic crew the other way. One that would change nothing is left out. */
export function calendarIdeas(now: FullCalendar): CalendarIdea[] {
  const { deal, show, themes } = SCHEDULE.ideas, ideas: CalendarIdea[] = [], dealDays = joined(now.dealDays, deal), nights = joined(now.show.days, show), theme = themes.find(({ day }) => now.themes[day] === null);
  if (dealDays.length > now.dealDays.length) ideas.push({ id: 'deal', calendar: { ...now, dealDays } });
  if (nights.length > now.show.days.length) ideas.push({ id: 'show', calendar: { ...now, show: { kind: now.show.kind === 'none' ? 'fireworks' : now.show.kind, days: nights } } });
  if (theme) { const card = CARDS.find((c) => c === theme.card)!; ideas.push({ id: 'theme', day: theme.day, card, calendar: { ...now, themes: now.themes.map((c, d) => (d === theme.day ? card : c)) } }); }
  if (now.show.days.length > 0) ideas.push({ id: 'crew', calendar: { ...now, crew: now.crew > 0 ? 0 : 1 } });
  return ideas;
}
