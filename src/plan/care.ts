import { accessibleUnits, portableRent } from '@sim/core/restrooms.ts';
import { shadePlan } from '@sim/core/shade.ts';
import type { DayResult, FairState, Policy } from '@sim/core/types.ts';
import { RESTROOM_BUILDINGS } from '@sim/data/ohio_restrooms.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { policyFor } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import { DAYS_OF, RELIEF, fullCrew } from './relief.ts';
import type { DayKind, FullComfort } from './relief.ts';

// What the simulation says of comfort: its rules for a fair, and what its forecast seasons came to. The wait for a restroom is kept by zone and hour, and the
// condition of the restrooms only for the whole fair and a whole day, so that is how each is told.

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]): number => (xs.length === 0 ? 0 : sum(xs) / xs.length);
const ZONES = T.zones.names.map((_, zone) => zone), DAYS = Array.from({ length: T.calendar.seasonDays }, (_, day) => day);

/** What a fair gives its guests before the player sets anything. */
export interface ComfortFacts {
  /** The shaded places of each zone, or null at a fair where the simulation counts none. */
  shade: number[] | null;
  /** The restroom buildings of each zone, open and in all, or null at a fair where the simulation counts no lines at them. */
  buildings: { open: number; all: number }[] | null;
  /** The buildings of the whole fair, which are there either way. */
  open: number; all: number;
}

/** Reads the shade and the restroom buildings of a fair from the simulation. */
export function comfortFacts(opening: FairState): ComfortFacts {
  const { open, built } = opening.restrooms, whole = RESTROOM_BUILDINGS.map((n, zone) => n + built[zone]!);
  return {
    shade: opening.parts.shade ? ZONES.map((zone) => shadePlan(opening).places[zone] ?? 0) : null,
    buildings: opening.parts.restrooms ? open.map((n, zone) => ({ open: n, all: whole[zone]! })) : null, open: sum(open), all: sum(whole),
  };
}

/** The portable units of a policy: how many, how many of them are accessible, and the rent for the season. */
export function unitBill(policy: Policy): { units: number; accessible: number; rent: number } {
  return { units: sum(policy.portables), accessible: sum(policy.portables.map(accessibleUnits)), rent: portableRent(policy) };
}

/** What so many attendants cost a day. */
export const attendantPay = (people: number): number => people * T.staff.wage * T.staff.hoursPerDay;

/** The wait for a restroom in one zone, in minutes: the longest of a day, on average over the days of each kind, and the day and hour at which it is longest. */
export interface ZoneWait { week: number; weekend: number; peak: { day: number; hour: number; minutes: number } }

/** What the forecast seasons say of the restrooms. */
export interface RestroomSeason {
  zones: ZoneWait[];
  /** The zone with the longest waits at weekends. */
  worst: number;
  /** Guests of a season who go home over the lines. */
  left: number;
  /** How clean the restroom buildings are for those who use them, from 0 to 1, over the whole fair: over all days, on each kind of day, and on the worst day. */
  condition: Record<DayKind | 'all', number> & { low: { day: number; clean: number } };
}

/** What comfort costs the fair in a season, in dollars, as the books have it. The last two are null at a fair without restrooms to look after. */
export interface ComfortBill { setup: number; running: number; units: number | null; attendants: number | null; all: number }

/** What the forecast seasons say of comfort. */
export interface ComfortSeason {
  /** Hot days: of all the seasons together, and the fewest and the most in one of them. */
  hot: { days: number; seasons: number; least: number; most: number };
  /** On a hot day, on average: the points that guests take off for the heat, and the hours that a guest stays. */
  heat: number; stay: number;
  /** Guests of a season who needed help in the heat. */
  help: number;
  restrooms: RestroomSeason | null;
  bill: ComfortBill;
}

const longest = (d: DayResult, zone: number): number => Math.max(...d.grounds!.restrooms!.waits[zone]!);

function restroomSeason(runs: readonly SeasonRun[]): RestroomSeason | null {
  if (!runs[0]!.opening.parts.restrooms) return null;
  const at = (day: number): DayResult[] => runs.map((r) => r.season.days[day]!), clean = DAYS.map((day) => mean(at(day).map((d) => d.grounds!.restrooms!.condition)));
  const zones = ZONES.map((zone): ZoneWait => {
    const of = (kind: DayKind): number => mean(DAYS_OF[kind].flatMap((day) => at(day).map((d) => longest(d, zone)))), peak = { day: 0, hour: 0, minutes: 0 };
    for (const day of DAYS) for (let hour = 0; hour < T.calendar.hours; hour++) { const minutes = mean(at(day).map((d) => d.grounds!.restrooms!.waits[zone]![hour]!)); if (minutes > peak.minutes) Object.assign(peak, { day, hour, minutes }); }
    return { week: of('week'), weekend: of('weekend'), peak };
  });
  const low = Math.min(...clean), of = (kind: DayKind): number => mean(DAYS_OF[kind].map((day) => clean[day]!));
  return {
    zones, worst: zones.reduce((most, z, zone) => (z.weekend > zones[most]!.weekend ? zone : most), 0), left: mean(runs.map((r) => sum(r.season.days.map((d) => d.grounds!.restrooms!.leftEarly)))),
    condition: { all: mean(clean), week: of('week'), weekend: of('weekend'), low: { day: clean.indexOf(low), clean: low } },
  };
}

/** Reads the comfort of some seasons that were played. */
export function comfortSeason(runs: readonly SeasonRun[]): ComfortSeason {
  const hot = runs.map((r) => r.season.days.filter((d) => d.weather === 'hot')), all = hot.flat(), counts = hot.map((days) => days.length), restrooms = restroomSeason(runs);
  const setup = mean(runs.map((r) => sum(policyFor(r.settings, r.opening).cooling) * T.cooling.setup)), cooling = mean(runs.map((r) => r.season.costs.cooling)), books = mean(runs.map((r) => r.season.costs.restrooms));
  const units = restrooms ? mean(runs.map((r) => portableRent(policyFor(r.settings, r.opening)))) : null;
  return {
    hot: { days: all.length, seasons: runs.length, least: Math.min(...counts), most: Math.max(...counts) },
    heat: mean(all.map((d) => -d.satisfactionLines.heat)), stay: mean(all.map((d) => d.guestHours / Math.max(1, d.visitors))), help: sum(all.map((d) => d.heatEvents)) / runs.length,
    restrooms, bill: { setup, running: cooling - setup, units, attendants: units === null ? null : books - units, all: cooling + books },
  };
}

/** How a wait is marked: short, some or long, from the minutes of plan.json. */
export const waitMark = (minutes: number): 'short' | 'some' | 'long' => (minutes >= RELIEF.wait.long ? 'long' : minutes >= RELIEF.wait.some ? 'some' : 'short');

/** One change to comfort that the page tells about. `more` is how many units or attendants it adds, and `zone` where the units go. */
export interface ComfortIdea { id: 'every' | 'none' | 'units' | 'attendants'; comfort: FullComfort; zone: number; more: number }

/** The attendants of a day against the manager's, held between nobody at all and the most of plan.json. */
export const heldAttendants = (more: number, managers: number): number => Math.min(RELIEF.attendants.more, Math.max(-Math.min(RELIEF.attendants.fewer, managers), more));

/** The changes the Comfort tab tells about: a station in every zone that has none, no station at all, more units where the weekend lines are longest and more attendants at weekends. One that would change nothing is left out. */
export function comfortIdeas(now: FullComfort, restrooms: RestroomSeason | null): ComfortIdea[] {
  const ideas: ComfortIdea[] = [], { ideas: by } = RELIEF, zone = restrooms?.worst ?? 0, units = Math.min(RELIEF.units.most, now.units[zone]! + by.units), weekend = Math.min(RELIEF.attendants.more, now.attendants.weekend + by.attendants);
  if (now.stations.some((n) => n === 0)) ideas.push({ id: 'every', zone, more: 0, comfort: { ...now, stations: now.stations.map((n) => Math.max(1, n)) } });
  if (now.stations.some((n) => n > 0)) ideas.push({ id: 'none', zone, more: 0, comfort: { ...now, stations: now.stations.map(() => 0) } });
  if (!restrooms) return ideas;
  if (units > now.units[zone]!) ideas.push({ id: 'units', zone, more: units - now.units[zone]!, comfort: { ...now, units: now.units.map((n, z) => (z === zone ? units : n)) } });
  if (weekend > now.attendants.weekend) ideas.push({ id: 'attendants', zone, more: weekend - now.attendants.weekend, comfort: { ...now, attendants: { ...now.attendants, weekend } } });
  return ideas;
}

/** The people that a manager has as attendants on a day of each kind. */
export function managersAttendants(opening: FairState, policy: Policy): Record<DayKind, number> {
  const crew = fullCrew(opening, policy), on = (kind: DayKind): number => Math.round(policy.attendants[DAYS_OF[kind][0]!]! * crew);
  return { week: on('week'), weekend: on('weekend') };
}
