import { dayOver } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import type { SeasonState } from '@sim/core/season.ts';
import type { DayResult } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { beforeMorning, dayCosts, dayIncome, morningBill, total } from '../day-report.ts';
import { FOOD_LINE_LABELS, OTHER_LINE_LABELS, RIDE_LINE_LABELS, ZONE_LABELS } from '../labels.ts';
import { bookDay } from '../season-run.ts';
import { DAY } from './settings.ts';

/** How tense a zone is at night, in words. A closed zone has no mood. */
export type Mood = 'calm' | 'restless' | 'tense' | 'closed';

/** A line of people: where it is and how long the wait is. */
export interface WaitLine { label: string; minutes: number; food?: boolean }

/** What the panel shows for one hour of the fair. Every number is the simulation's own for that hour. */
export interface Reading {
  /** The hour these numbers belong to, 0 is 9:00 to 10:00. */
  hour: number;
  guests: number; arrivals: number;
  /** Dollars so far today. What the morning found is paid in the first hour. */
  income: number; costs: number; net: number;
  satisfaction: number;
  /** The longest lines, longest first. */
  lines: WaitLine[];
  /** The mood of each zone from 18:00, and null before that. */
  moods: Mood[] | null;
}

const H = T.calendar.hours, NIGHT = T.calendar.nightStart;
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

/** The visitors who have come in so far. */
const cameIn = (day: DayState): number => sum(day.now.bySegment);

/**
 * The day's books as they stand after some hours. The simulation only closes the books at 23:00, so this closes them early and then takes
 * back what has not been earned or spent yet: buses, cooling and attendants are paid by the hour, officers as they stand their shift, the
 * concert when its doors open and the closing show when it starts. Overtime for the crews is worked and paid after closing time. What the next morning
 * will find is left out at every hour.
 */
export function booksSoFar(states: readonly DayState[], season: SeasonState): DayResult {
  const day = states.at(-1)!, r = beforeMorning(bookDay(season, dayOver(day) ? day : { inputs: day.inputs, now: { ...day.now, hour: H } }).played.result);
  if (dayOver(day)) return r;
  const { inputs: { policy: p, parcels, market, ctx }, now } = day, h = now.hour, share = h / H, played = states.slice(1), later = 1 - share;
  // What each hour played so far ran with. A change shows in the hour it took hold.
  const hourly = (cost: (now: DayState['now'], hour: number) => number): number => sum(played.map((s, k) => cost(s.now, k)));
  const stations = p.coolingHotDaysOnly && ctx.weather !== 'hot' ? 0 : sum(p.cooling), rooms = sum(now.coolRooms), g = r.grounds;
  // Every station and cool room costs the same for an hour, whatever that is.
  const room = rooms > 0 ? now.extraCooling : 0, stationsCost = r.coolingCost - room;
  const labor = T.ownStands.laborPerDay, evening = h > NIGHT;
  return {
    ...r,
    securityCost: T.security.hourlyRate * (p.security.dayOfficers * Math.min(h, NIGHT) + hourly((n, k) => (k >= NIGHT && k < n.closeHour ? sum(n.officers) : 0))),
    busCost: (hourly((n) => n.access.lots) * T.access.parkAndRide.lotCost * (1 - parcels.busDiscount)) / H,
    coolingCost: stations > 0 || rooms > 0 ? stationsCost * share + roomsSoFar(states) : 0,
    concertCost: evening ? r.concertCost : 0, concertRevenue: evening ? r.concertRevenue : 0,
    activityCost: evening ? r.activityCost : 0, showCost: h > T.show.hour ? r.showCost : 0, themeCost: r.themeCost * share,
    ...(now.shake ? { shakedown: { ...r.shakedown!, cost: sum(Object.values(now.shake.spent)) - now.shakeAt!.spent } } : {}),
    ownCost: Math.max(0, r.ownCost - labor * market.ownStands * later),
    ...(g ? { grounds: {
      ...g,
      restrooms: g.restrooms && { ...g.restrooms, attendantCost: g.restrooms.attendantCost * share },
      dairy: g.dairy && { ...g.dairy, cost: Math.max(0, g.dairy.cost - labor * later) },
    } } : {}),
  };
}

/** What the cool rooms opened today have cost so far. Each was charged up to 23:00 when it opened, and that is spread over its hours. */
function roomsSoFar(states: readonly DayState[]): number {
  const h = states.at(-1)!.now.hour;
  return sum(states.slice(1).map((s, k) => { const paid = s.now.extraCooling - states[k]!.now.extraCooling; return (paid * (h - k)) / (H - k); }));
}

/** How long each kind of line is, in minutes. Food is by side, outdoors and then in the halls, and by drinks, meals and snacks. Rides are by kind and restrooms by zone. */
export interface Waits { gate: number; food: number[][]; rides: number[]; lift: number; restrooms: number[] }

/** Every wait in the last hour played, by the simulation's own rules. All are 0 once the grounds have closed. */
export function waitsIn(before: DayState, after: DayState): Waits {
  const { inputs, now } = after, h = now.hour - 1, waits: Waits = { gate: 0, food: [[0, 0, 0], [0, 0, 0]], rides: now.rideWaits.map(() => 0), lift: 0, restrooms: now.closed.map(() => 0) };
  const arrived = cameIn(after) - cameIn(before);
  if (h >= now.closeHour) return waits;
  // The simulation adds up line times arrivals, so the line itself is what this hour added.
  if (arrived > 0) waits.gate = (60 * (now.gateQueue - before.now.gateQueue)) / arrived;
  // Food left unserved is either kept for the next hour or lost. The guests patient enough to stand in line have that much of the kitchen's time ahead of them.
  const storm = h >= inputs.ctx.stormFrom && h < inputs.ctx.stormTo;
  for (const c of [0, 1, 2]) {
    const cap = (side: number): number => (side === 0 && storm ? 0 : inputs.market.capacity[side]![c]!), waiting = (side: number): number => now.backlog[side]![c]!;
    const all = now.foodLost[c]! - before.now.foodLost[c]! + waiting(0) + waiting(1), kept = waiting(0) + waiting(1);
    for (const side of [0, 1]) {
      // In the last hour nobody is kept waiting, so what is left is shared out by capacity.
      const part = kept > 0 ? waiting(side) / kept : cap(side) / Math.max(1, cap(0) + cap(1));
      if (cap(side) > 0) waits.food[side]![c] = (60 * all * part * T.vendors.queuePatience) / cap(side);
    }
  }
  waits.rides = now.rideWaits.map((row) => row[h]!);
  if (now.grounds?.chairlift) waits.lift = now.grounds.chairlift.waits[h]!;
  now.grounds?.restrooms?.waits.forEach((row, z) => { waits.restrooms[z] = row[h]!; });
  return waits;
}

/** The lines in the last hour played, longest first. Waits are in minutes. */
export function linesIn(before: DayState, after: DayState): WaitLine[] {
  const w = waitsIn(before, after), lines: WaitLine[] = [{ label: OTHER_LINE_LABELS.gate, minutes: w.gate }];
  for (const c of [0, 1, 2]) for (const side of [0, 1]) lines.push({ label: FOOD_LINE_LABELS[side]![c]!, minutes: w.food[side]![c]!, food: true });
  w.rides.forEach((minutes, k) => lines.push({ label: RIDE_LINE_LABELS[k]!, minutes }));
  lines.push({ label: OTHER_LINE_LABELS.chairlift, minutes: w.lift });
  w.restrooms.forEach((minutes, z) => lines.push({ label: `${OTHER_LINE_LABELS.restrooms}, ${ZONE_LABELS[z]!}`, minutes }));
  return lines.filter((l) => l.minutes >= DAY.lines.shortest).sort((a, b) => b.minutes - a.minutes).slice(0, DAY.lines.shown);
}

/** The mood that goes with a tension score, by the simulation's own two marks. */
export const moodOf = (tension: number): Mood => (tension >= T.tension.red ? 'tense' : tension >= T.tension.amber ? 'restless' : 'calm');

/** Reads the last hour played. The states run from 9:00, one for each hour, and the season holds the days before this one. Whoever has the books of the hour already can hand them in. */
export function readHour(states: readonly DayState[], season: SeasonState, books: DayResult = booksSoFar(states, season)): Reading {
  const after = states.at(-1)!, before = states.at(-2)!, { now } = after, hour = now.hour - 1;
  const income = total(dayIncome(books)), costs = total(dayCosts(books)) + morningBill(season.days);
  return {
    hour, guests: now.hourlyCrowd[hour]!, arrivals: cameIn(after) - cameIn(before), income, costs, net: income - costs, satisfaction: books.satisfaction,
    lines: linesIn(before, after),
    moods: hour < NIGHT ? null : now.tension.map((t, z) => (now.closed[z] || hour >= now.closeHour ? 'closed' : moodOf(t))),
  };
}

/** The numbers part of the way from one hour's reading to the next. Words and lines are the newer hour's. */
export function easeReading(before: Reading | undefined, after: Reading, share: number): Reading {
  const from = before ?? { ...after, guests: 0, arrivals: 0, income: 0, costs: 0, net: 0 }, mix = (k: 'guests' | 'arrivals' | 'income' | 'costs' | 'net' | 'satisfaction'): number => (share >= 1 ? after[k] : from[k] + (after[k] - from[k]) * share);
  return { ...after, guests: mix('guests'), arrivals: mix('arrivals'), income: mix('income'), costs: mix('costs'), net: mix('net'), satisfaction: mix('satisfaction') };
}
