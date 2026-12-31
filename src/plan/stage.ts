import { actOf, priceResponse } from '@sim/core/acts.ts';
import { ACTS } from '@sim/data/acts.ts';
import type { Act } from '@sim/data/acts.ts';
import type { Booking, ConcertTier, DayResult } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { singleDays } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import type { Settings } from '../settings.ts';
import { billLike, withNight } from './bill.ts';
import type { Bill } from './bill.ts';
import { forecastSeeds } from './forecast.ts';
import type { Plan } from './plan.ts';
import { SCHEDULE, withDay } from './schedule.ts';
import type { FullCalendar } from './schedule.ts';

// What the simulation says of the concerts and the parade. A single night is told from the same day of the forecast seasons, played once with the act and once with a
// dark hall. Bad news from other days and whatever is out of order at the fair are no part of it, so a night here can be a little off the whole season's forecast.

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]): number => (xs.length === 0 ? 0 : sum(xs) / xs.length);
const SEATS = T.concerts.seats, LATE = SCHEDULE.stage.late;

/** What an act does on one night, on average over the forecast seasons. Money is in dollars, and all but the tickets is against the same day with a dark hall. */
export interface Evening {
  /** People in the hall, and the tickets sold, of which a free show has none. */
  hall: number; tickets: number;
  income: number; booking: number;
  /** What the day takes in more at the gate and from parking, and as the fair's share of what is sold inside. */
  gate: number; inside: number;
  /** What the day pays more for cleaning and utilities. */
  clean: number;
  /** Income less booking and cleaning, with the gate and the inside. What a mishap costs is left out. */
  all: number;
  /** How many more guests are on the grounds at the late hour of plan.json. */
  late: number;
  /** In how many of the seasons every seat is taken, and how many seasons there are. */
  full: number; seasons: number;
  /** The points that guests give the day for the show. */
  points: number;
}

/** Tells what a booking does on a day. `bill` is what the other nights have. */
export type Evenings = (day: number, booking: Booking, bill: Bill) => Evening;

/** Whether every seat of the hall was taken on a day. */
export const sold = ({ hallGuests }: Pick<DayResult, 'hallGuests'>): boolean => hallGuests >= SEATS - 0.5;

/** Opens the forecast seasons of some settings with a plan, and gives what tells about their nights. The player's own season is never among them. */
export function eveningsOf(settings: Settings, plan: Plan): Evenings {
  const seasons = forecastSeeds(settings.seed).map((seed) => singleDays({ ...settings, seed, plan })), played = (day: number, bill: Bill): DayResult[] => seasons.map((play) => play(day, bill));
  // The dark day is the same for every act that is looked at on it.
  let known = '', dark: DayResult[] = [];
  return (day, booking, bill) => {
    const without = withNight(bill, day, null), key = JSON.stringify([day, without]);
    if (key !== known) { dark = played(day, without); known = key; }
    const days = played(day, withNight(bill, day, booking)), of = (f: (d: DayResult) => number): number => mean(days.map(f)), more = (f: (d: DayResult) => number): number => of(f) - mean(dark.map(f));
    const income = of((d) => d.concertRevenue), { booking: price } = actOf(booking.act), gate = more((d) => d.gate + d.parking), clean = more((d) => d.variableCost);
    const inside = more((d) => d.contribution - d.concertRevenue + d.concertCost + d.incidentCost + d.heatCost + d.variableCost) - gate;
    return {
      hall: of((d) => d.hallGuests), tickets: of((d) => d.concertTickets), income, booking: price, gate, inside, clean, all: income - price + gate + inside - clean,
      late: more((d) => d.hourlyCrowd[LATE]!), full: days.filter(sold).length, seasons: days.length, points: more((d) => d.satisfactionLines.shows),
    };
  };
}

/** Where a ticket price stands in the range an act's fans take as fair, and how many more of them want a ticket than at their usual price, as a share. Less than none are fewer. */
export function ticketFacts({ act: id, price }: Booking): { act: Act; where: 'under' | 'inside' | 'over'; more: number } {
  const act = actOf(id), [least, most] = act.band;
  return { act, where: price < least ? 'under' : price > most ? 'over' : 'inside', more: priceResponse(act, price) - 1 };
}

/** What the forecast seasons say of the concerts and the parade. Whatever is not counted over all of them is for one season, on average. */
export interface StageSeason {
  /** Nights with a concert in a season, over all the seasons how many those are, and on how many of them the hall was full. */
  nights: number; played: number; full: number;
  /** What each of the twelve nights sold. */
  days: { tickets: number }[];
  tickets: number; income: number; booking: number;
  /** Parades booked over all the seasons together, and those that went out. */
  parades: number; ran: number;
  paradeCost: number; floats: number;
}

/** Reads the concerts and the parades of some seasons that were played. */
export function stageSeason(runs: readonly SeasonRun[]): StageSeason {
  const all = runs.flatMap((r) => r.season.days), shows = all.filter((d) => d.concertCost > 0), parades = all.filter((d) => (d.extras?.paradeCost ?? 0) > 0), each = (of: (d: DayResult) => number): number => sum(all.map(of)) / runs.length;
  return {
    nights: Math.round(shows.length / runs.length), played: shows.length, full: shows.filter(sold).length,
    days: runs[0]!.season.days.map((_, day) => ({ tickets: mean(runs.map((r) => r.season.days[day]!.concertTickets)) })),
    tickets: each((d) => d.concertTickets), income: each((d) => d.concertRevenue), booking: each((d) => d.concertCost),
    parades: parades.length, ran: parades.filter((d) => d.extras!.parade).length, paradeCost: each((d) => d.extras?.paradeCost ?? 0), floats: mean(runs.map((r) => r.season.extras?.income.floats ?? 0)),
  };
}

/** One change to the concerts or the parade that the page tells about. */
export interface StageIdea { id: 'start' | 'bigger' | 'free' | 'parade'; calendar: FullCalendar; /** The act and its day. */ act?: string; day?: number }

const GRADES = [...new Set(ACTS.map((act) => act.level))];
/** The first act of the next level up that the same people buy tickets for. On a dark night it is the first act of all. Nothing is above a headliner. */
function bigger(booking: Booking | null): Act | undefined {
  const now = booking && actOf(booking.act), next = now ? GRADES[GRADES.indexOf(now.level) + 1] : GRADES[0];
  return ACTS.find((act) => act.level === next && (!now || act.audience === now.audience));
}

/**
 * The changes the page tells about, with the days of plan.json: a bigger act on the second Saturday, a free show on the first dark night of a list, and a parade on
 * both weekends. While the manager's concerts play there is first the bill that comes nearest to them, and the changes to an act start from that one.
 */
export function stageIdeas(now: FullCalendar, concerts: readonly ConcertTier[]): StageIdea[] {
  const { bigger: big, free, parade: days } = SCHEDULE.ideas, bill = now.bill ?? billLike(concerts), ideas: StageIdea[] = now.bill ? [] : [{ id: 'start', calendar: { ...now, bill } }];
  const star = bigger(bill[big]!), dark = free.nights.find((day) => bill[day] === null), { time = 'afternoon', floats = SCHEDULE.first.parade.floats, days: booked = [] } = now.parade ?? {};
  if (star) ideas.push({ id: 'bigger', act: star.id, day: big, calendar: { ...now, bill: withNight(bill, big, { act: star.id, price: star.price }) } });
  if (dark !== undefined) ideas.push({ id: 'free', act: free.act, day: dark, calendar: { ...now, bill: withNight(bill, dark, { act: free.act, price: 0 }) } });
  const added = days.filter((day) => !booked.includes(day));
  if (added.length > 0) ideas.push({ id: 'parade', calendar: { ...now, parade: { time, floats, days: added.reduce((all: readonly number[], day) => withDay(all, day), booked) } } });
  return ideas;
}
