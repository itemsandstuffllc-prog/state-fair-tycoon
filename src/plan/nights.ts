import { dayGroup } from '@sim/core/day.ts';
import type { DayResult, Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { moodOf } from '../day/readings.ts';
import type { Mood } from '../day/readings.ts';
import { policyFor } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import { PLAN, RULES, curfewCost, heldHours, ruleCost, securityOf } from './plan.ts';
import type { FullSecurity, NightRule } from './plan.ts';

const { hourlyRate } = T.security, NIGHT = T.calendar.nightStart, DAYS = T.calendar.seasonDays, SATURDAY = 2, ZONES = T.zones.names.map((_, zone) => zone);
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]): number => sum(xs) / xs.length;

/** The simulation's four kinds of night in its own order, Monday to Thursday, Friday, Saturday and Sunday, and how many nights of a season are of each. The fair opens on a Wednesday, which is day 2 of a week that begins on Monday. */
export const KINDS: readonly { nights: number }[] = [0, 1, 2, 3].map((kind) => ({ nights: Array.from({ length: DAYS }, (_, day) => dayGroup((day + 2) % 7)).filter((k) => k === kind).length }));

/** The officers of one kind of night by zone, how many they are in all and what they cost. The simulation counts parts of a shift, so these are not always whole. */
export interface NightKind { officers: number[]; all: number; cost: number }

/** The officers a policy puts out and what they cost: on each kind of night, and by day. */
export function nightPlan({ security: { dayOfficers, night, byDay }, closeHour }: Policy): { kinds: NightKind[]; dayCost: number } {
  const hours = Math.max(0, Math.min(T.calendar.hours, closeHour) - NIGHT);
  return {
    kinds: byDay.map((weight) => { const officers = night.map((n) => n * weight), all = sum(officers); return { officers, all, cost: all * hours * hourlyRate }; }),
    dayCost: dayOfficers * NIGHT * hourlyRate,
  };
}

/** What security costs a season, in dollars. */
export interface SecurityBill {
  day: number; night: number;
  /** Paid whatever the player sets. */
  fixed: number;
  rules: Record<NightRule, number>;
  /** The teen curfew, 0 without one. */
  curfew: number;
  all: number;
}

/** A zone on the packed Saturdays of the forecast. */
export interface Packed {
  /** The tension that at least half of those nights reach. */
  tension: number;
  /** On how many of them it reached the first level, and on how many the second. */
  restless: number; tense: number;
  /** The most officers that the simulation counts as full cover in any hour, on average. With that many nothing goes wrong in a zone, however tense it is. */
  need: number;
}

/** What the forecast seasons say of the nights. */
export interface NightSeason {
  seasons: number;
  /** The highest tension of a season on average, the highest of them all, and the zone it is highest in. */
  top: number; worst: number; where: number;
  /** On how many nights of a season some zone reaches the first and the second level. */
  restless: number; tense: number;
  /** On how many nights of a season something is found the next morning. */
  found: number;
  /** In how many of the seasons a zone had to close, and in how many the grounds. */
  zoneClosed: number; groundsClosed: number;
  /** For each kind of night and each zone, the tension that at least half of those nights reach. */
  kinds: number[][];
  /** For each zone, the fuller Saturday of every season. */
  packed: Packed[];
  /** The zone that takes the most officers to cover on a packed Saturday. */
  busiest: number;
  /** The day patrol past which more of it does nothing, on the fullest day of a season. */
  dayNeed: number;
  bill: SecurityBill;
}

/** The highest value that at least half of some values reach. */
const halfReach = (values: readonly number[]): number => [...values].sort((a, b) => b - a)[Math.ceil(values.length / 2) - 1]!;

function billOf(runs: readonly SeasonRun[]): SecurityBill {
  const bills = runs.map(({ settings, opening, season }) => {
    const policy = policyFor(settings, opening), day = nightPlan(policy).dayCost * DAYS, daily = sum(season.days.map((d) => d.securityCost));
    return { day, night: daily - day, fixed: season.costs.security - daily, policies: policy, rest: season.costs };
  });
  const rules = Object.fromEntries(RULES.map((rule) => [rule, mean(bills.map(({ policies: p }) => { const set = p[rule]; return set === true ? ruleCost(rule, securityOf(p)) : 0; }))])) as Record<NightRule, number>;
  const part = (k: 'day' | 'night' | 'fixed'): number => mean(bills.map((b) => b[k]));
  return { day: part('day'), night: part('night'), fixed: part('fixed'), rules, curfew: mean(bills.map(({ policies: p }) => curfewCost(securityOf(p)))), all: mean(bills.map(({ rest }) => rest.security + rest.policies)) };
}

/** Reads the nights of some seasons that were played with the simulation's record of who stood where. */
export function nightSeason(runs: readonly SeasonRun[]): NightSeason {
  const days = runs.map((r) => r.season.days), peaks = (of: readonly DayResult[], zone: number): number[] => of.map((d) => d.peakTension[zone]!);
  const nightsAt = (level: number): number => mean(days.map((list) => list.filter((d) => d.peakTension.some((t) => t >= level)).length)), closed = (kind: 'brawl' | 'panic'): number => runs.filter((r) => r.season.incidents.some((i) => i.kind === kind)).length;
  const tops = days.map((list) => ZONES.map((zone) => Math.max(...peaks(list, zone)))), byZone = ZONES.map((zone) => mean(tops.map((t) => t[zone]!)));
  const saturdays = days.map((list) => list.filter((d) => dayGroup(d.dow) === SATURDAY).reduce((a, b) => (b.visitors > a.visitors ? b : a)));
  const packed = ZONES.map((zone): Packed => {
    const list = peaks(saturdays, zone);
    return { tension: halfReach(list), restless: list.filter((t) => t >= T.tension.amber).length, tense: list.filter((t) => t >= T.tension.red).length, need: mean(saturdays.map((d) => Math.max(...d.coverage!.full[zone]!))) };
  });
  return {
    seasons: runs.length, top: mean(tops.map((t) => Math.max(...t))), worst: Math.max(...tops.flat()), where: byZone.indexOf(Math.max(...byZone)),
    restless: nightsAt(T.tension.amber), tense: nightsAt(T.tension.red), found: mean(days.map((list) => list.filter((d) => (d.overnight?.finds.length ?? 0) > 0).length)), zoneClosed: closed('brawl'), groundsClosed: closed('panic'),
    kinds: KINDS.map((_, kind) => ZONES.map((zone) => halfReach(peaks(days.flat().filter((d) => dayGroup(d.dow) === kind), zone)))),
    packed, busiest: packed.reduce((most, p, zone) => (p.need > packed[most]!.need ? zone : most), 0),
    dayNeed: mean(days.map((list) => Math.max(...list.map((d) => d.coverage!.day.useful)))), bill: billOf(runs),
  };
}

/** The mark of a tension: the mood that the grounds page gives it, by the simulation's own two levels. */
export const coverMark = (tension: number): Exclude<Mood, 'closed'> => moodOf(tension) as Exclude<Mood, 'closed'>;

/** The rule that takes the most off the tension in the forecast seasons. */
export const STRONGEST: NightRule = 'chaperone';

/** One change to security that the page tells about. */
export interface SecurityIdea { id: 'day' | 'zone' | 'rule'; security: FullSecurity; zone: number }

/** The changes the Security tab tells about: half the day patrol, the busiest zone a little thinner, and the strongest rule the other way. One that would change nothing is left out. */
export function securityIdeas(now: FullSecurity, busiest: number): SecurityIdea[] {
  const { thinner } = PLAN.security, ideas: SecurityIdea[] = [];
  if (now.day > 0) ideas.push({ id: 'day', zone: busiest, security: { ...now, day: Math.floor(now.day / 2) } });
  if (now.night[busiest]! > 0) ideas.push({ id: 'zone', zone: busiest, security: { ...now, night: now.night.map((n, zone) => (zone === busiest ? Math.max(0, n - thinner) : n)) } });
  // A curfew that starts no later leaves the chaperone rule nothing to do, on or off.
  if (heldHours(now).chaperone === null) return ideas;
  return [...ideas, { id: 'rule', zone: busiest, security: { ...now, rules: { ...now.rules, [STRONGEST]: !now.rules[STRONGEST] } } }];
}
