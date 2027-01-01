import { todaysGrounds } from '@sim/core/grounds.ts';
import { siteEffects } from '@sim/core/site.ts';
import type { DayResult, FairState, Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { policyFor, repairCrewsOf } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import { CREWS, PLAN, nextSize, sizeOf, withCrew } from './plan.ts';
import type { Crew, Crews, Size } from './plan.ts';

const DAY_PAY = T.staff.wage * T.staff.hoursPerDay, DAYS = T.calendar.seasonDays;
const mean = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0) / xs.length;

/** How many people a crew has on the ground at this fair, and what they cost a day. */
export function crewSize(opening: FairState, policy: Policy, crew: Crew): { people: number; day: number } {
  const people = T.staff[crew] * policy.staff[crew] * siteEffects(opening, policy).staff;
  return { people, day: people * DAY_PAY };
}

/** What the seasonal staff are paid over the season, in dollars. */
export interface Payroll extends Record<Crew, number> {
  /** The staff whose number the player does not set, and how many they are. */
  others: number; otherPeople: number;
  all: number;
}

/** The season's payroll by crew, as the simulation books it: everybody is paid for every day. */
export function payrollOf(opening: FairState, policy: Policy): Payroll {
  const [gate, sanitation, maintenance] = CREWS.map((crew) => crewSize(opening, policy, crew).day * DAYS) as [number, number, number];
  // The restroom attendants that today's fair always had among these are on the Comfort tab, with a line of their own in the books.
  const otherPeople = T.staff.other * siteEffects(opening, policy).staff - (todaysGrounds(opening) ? T.todaysGrounds.onPayroll : 0), others = otherPeople * DAY_PAY * DAYS;
  return { gate, sanitation, maintenance, others, otherPeople, all: gate + sanitation + maintenance + others };
}

/** The repair crews that the maintenance crew makes, and how many people the next one would take, by the simulation's own rule. */
export function repairCrews(opening: FairState, policy: Policy): { people: number; crews: number; next: number } {
  const { people } = crewSize(opening, policy, 'maintenance');
  return { people, ...repairCrewsOf(people) };
}

/** How much a year with this maintenance crew adds to the wear of the rides, as a share of all the wear there can be. Below zero it takes some off. */
export const wearFrom = (policy: Policy): number => T.midway.wearPerSeason - T.midway.inspectionRestore * policy.staff.maintenance;

// A day's report has the points that guests take off for the line at the gate, and not the minutes. They follow from the points, since the simulation takes so
// many for each. It stops at a most, and past that a line only shows as this long or longer. Litter is read from the day itself, because its points also hold a mess that a night left.

/** The average wait to get in on a day, in minutes. */
export function waitOn(day: DayResult): number {
  const { queueWeight } = T.segments, impatience = day.bySegment.reduce((sum, n, s) => sum + n * queueWeight[s as 0], 0) / Math.max(1, day.visitors);
  return impatience > 0 ? (60 * Math.abs(day.satisfactionLines.gateQueue)) / T.satisfaction.gateQueue[0] / impatience : 0;
}

/** The share of the ride hours of a day that were lost to breakdowns. Null at a fair where the simulation does not run the rides one by one. */
export const stillOn = (day: DayResult, opening: FairState): number | null => (opening.live && opening.rides.length > 0 ? day.rideOutages / (opening.rides.length * T.calendar.hours) : null);

/** The share of the time that the simulation takes off all rides for wear and breakdowns, whatever the crew. */
const downOn = (day: DayResult): number => Math.abs(day.satisfactionLines.rides) / T.satisfaction.rides[0];

/** What the forecast seasons say of the three crews. */
export interface CrewSeason {
  /** For each of the twelve days, what each crew looks after: the wait in minutes, the litter and the rides standing still as shares. Null where nothing is kept by the day. */
  days: (Record<'gate' | 'sanitation', number> & { maintenance: number | null })[];
  /** The same over the season: for the average guest, hour of a guest and hour of a ride. */
  wait: number; litter: number; still: number;
  pay: Payroll;
}

/** Averages what the days and the books of some seasons say of the crews. */
export function crewSeason(runs: readonly SeasonRun[]): CrewSeason {
  const over = (of: (day: DayResult, litter: number) => number, weight: (day: DayResult) => number): number => mean(runs.map(({ season: { days }, litter }) => days.reduce((sum, d, i) => sum + of(d, litter[i]!) * weight(d), 0) / Math.max(1, days.reduce((sum, d) => sum + weight(d), 0))));
  const pays = runs.map((r) => payrollOf(r.opening, policyFor(r.settings, r.opening))), pay = Object.fromEntries((Object.keys(pays[0]!) as (keyof Payroll)[]).map((k) => [k, mean(pays.map((p) => p[k]))])) as unknown as Payroll;
  const byDay = Array.from({ length: DAYS }, (_, d) => {
    const still = runs.map((r) => stillOn(r.season.days[d]!, r.opening));
    return { gate: mean(runs.map((r) => waitOn(r.season.days[d]!))), sanitation: mean(runs.map((r) => r.litter[d]!)), maintenance: still.every((x) => x !== null) ? mean(still) : null };
  });
  const kept = byDay.map((d) => d.maintenance).filter((x) => x !== null);
  return { days: byDay, wait: over(waitOn, (d) => d.visitors), litter: over((_, litter) => litter, (d) => d.guestHours), still: kept.length > 0 ? mean(kept) : over(downOn, () => 1), pay };
}

/** How a crew does on a day against what is expected of it. */
export type Mark = 'fine' | 'tight' | 'short';

/** The mark for what a crew looks after on a day. It goes by the figure as the page rounds it, so that the two never disagree. */
export function markOf(crew: Crew, figure: number): Mark {
  const { tight, short, round } = PLAN.crews.marks[crew], steps = (x: number): number => Math.round(x / round);
  return steps(figure) >= steps(short) ? 'short' : steps(figure) >= steps(tight) ? 'tight' : 'fine';
}

/** One crew at another size, with the others as they are. */
export interface CrewIdea { crew: Crew; size: Size; staff: Crews }

/** The changes the Staff tab tells about: each crew one size down and one size up, where there is one. */
export const crewIdeas = (staff: Crews): CrewIdea[] => CREWS.flatMap((crew) => ([-1, 1] as const).flatMap((way) => {
  const size = nextSize(sizeOf(staff, crew), way);
  return size === null ? [] : [{ crew, size, staff: withCrew(staff, crew, size) }];
}));
