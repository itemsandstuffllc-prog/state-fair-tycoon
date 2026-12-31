import { restroomPlan } from '@sim/core/restrooms.ts';
import type { FairState, Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import data from './plan.json';

// The comfort part of a plan: cooling stations, portable restroom units and restroom attendants, and how they stand in an address.

/** The steps and ranges of the Comfort tab. They live in plan.json: `stations` and `units` in a zone, and `attendants` in people a day. */
export const RELIEF = data.comfort;

/** The two kinds of day that attendants are set for. */
export type DayKind = 'week' | 'weekend';

/** What the player has set of comfort. A part that is left out is the manager's, and so is a zone that is null. */
export interface Comfort {
  /** Cooling stations in each zone. */
  stations?: readonly (number | null)[];
  /** Whether the stations run every day, and not on hot days only. */
  daily?: boolean;
  /** Portable restroom units in each zone. */
  units?: readonly (number | null)[];
  /** How many attendants more than the manager has on a weekday and on a weekend day. Fewer are below zero. */
  attendants?: Partial<Record<DayKind, number>>;
}

/** Comfort with nothing left to the manager. The attendants are counted from his, so his own are 0 and 0. */
export interface FullComfort { stations: readonly number[]; daily: boolean; units: readonly number[]; attendants: Readonly<Record<DayKind, number>> }

const DAYS = T.calendar.seasonDays, ZONES = T.zones.names.length;
/** The kind of a day of the season, counted from 0. The fair opens on a Wednesday, which is day 2 of a week that begins on Monday. */
export const kindOf = (day: number): DayKind => ((day + 2) % 7 >= 5 ? 'weekend' : 'week');
/** The days of a season of each kind. */
export const DAYS_OF: Record<DayKind, readonly number[]> = { week: [], weekend: [] };
for (let day = 0; day < DAYS; day++) (DAYS_OF[kindOf(day)] as number[]).push(day);

/** The people that make a full crew of attendants for the restrooms a fair has open. */
export const fullCrew = (fair: Pick<FairState, 'restrooms'>, policy: Policy): number => restroomPlan(fair, policy).complement;

/** The attendants of a policy on a day, in people. */
export const attendantsOn = (fair: Pick<FairState, 'restrooms'>, policy: Policy, day: number): number => Math.round((policy.attendants[day] ?? 0) * fullCrew(fair, policy) * 1e6) / 1e6;

/** The comfort of a policy. */
export const comfortOf = ({ cooling, coolingHotDaysOnly, portables }: Policy): FullComfort => ({ stations: [...cooling], daily: !coolingHotDaysOnly, units: [...portables], attendants: { week: 0, weekend: 0 } });

/** What a player has set of comfort with the manager's in the gaps. */
export const fullComfort = (own: Comfort | undefined, managers: FullComfort): FullComfort => ({
  stations: managers.stations.map((n, zone) => own?.stations?.[zone] ?? n), daily: own?.daily ?? managers.daily, units: managers.units.map((n, zone) => own?.units?.[zone] ?? n),
  attendants: { ...managers.attendants, ...own?.attendants },
});

const differing = (now: readonly number[], managers: readonly number[]): (number | null)[] | undefined => (now.every((n, zone) => n === managers[zone]) ? undefined : now.map((n, zone) => (n === managers[zone] ? null : n)));

/** The parts of some comfort that are not the manager's own, zone by zone, or nothing when they all are. The days of stations that are not there change nothing, so they are left out. */
export function ownComfort({ stations, daily, units, attendants }: FullComfort, managers: FullComfort): Comfort | undefined {
  const own: Comfort = {}, cool = differing(stations, managers.stations), rented = differing(units, managers.units), more = (['week', 'weekend'] as const).filter((kind) => attendants[kind] !== managers.attendants[kind]);
  if (cool) own.stations = cool;
  if (daily !== managers.daily && stations.some((n) => n > 0)) own.daily = daily;
  if (rented) own.units = rented;
  if (more.length > 0) own.attendants = Object.fromEntries(more.map((kind) => [kind, attendants[kind]]));
  return Object.keys(own).length > 0 ? own : undefined;
}

/** The manager's comfort with the player's over it, in the simulation's own fields. Attendants are people here and shares of a full crew there, so the fair has to be known for them. */
export function comforted(policy: Policy, { stations, daily, units, attendants }: Comfort, fair: Pick<FairState, 'restrooms'> | undefined): Partial<Policy> {
  const over = (own: readonly (number | null)[], theirs: readonly number[]): number[] => theirs.map((n, zone) => own[zone] ?? n), changed = attendants && (attendants.week || attendants.weekend);
  if (changed && !fair) throw new Error('Attendants are counted by the restrooms of a fair, and none was given.');
  return {
    ...(stations ? { cooling: over(stations, policy.cooling) } : {}), ...(daily === undefined ? {} : { coolingHotDaysOnly: !daily }), ...(units ? { portables: over(units, policy.portables) } : {}),
    ...(changed ? { attendants: policy.attendants.map((share, day) => { const more = attendants[kindOf(day)]; return more ? Math.max(0, share + more / fullCrew(fair!, policy)) : share; }) } : {}),
  };
}

/** A plan without what a fair has no use for. The simulation counts restrooms only at a fair that has them switched on, so elsewhere units and attendants would change nothing. */
export function fitted<P extends { comfort?: Comfort }>(plan: P | undefined, { parts }: Pick<FairState, 'parts'>): P | undefined {
  if (!plan?.comfort || parts.restrooms) return plan;
  const { units: _, attendants: __, ...cooling } = plan.comfort, { comfort: ___, ...rest } = plan;
  const kept = (Object.keys(cooling).length > 0 ? { ...rest, comfort: cooling } : rest) as P;
  return Object.keys(kept).length > 0 ? kept : undefined;
}

/** The parts of comfort in an address. */
const LETTERS = { stations: 'i', daily: 'j', units: 'u', attendants: 'q' } as const, LEFT = 'x', FEWER = 'l', EVERY = '1', HOT = '0';

/**
 * Writes the comfort of a plan for a page's address in up to four parts. ix2xxx0 is two stations in the second zone and none in the last, with an x wherever the
 * manager decides. j1 runs them every day and j0 on hot days only. ux.x.20.x.x.x is 20 portable units in the third zone. q0.1 is one attendant more at weekends,
 * and ql5.0 is five fewer on weekdays.
 */
export function writeComfort({ stations, daily, units, attendants }: Comfort = {}): string[] {
  const people = ({ week = 0, weekend = 0 }: NonNullable<Comfort['attendants']>): string => [week, weekend].map((n) => `${n < 0 ? FEWER : ''}${Math.abs(n)}`).join('.'), set = (list: readonly (number | null)[] | undefined): list is readonly (number | null)[] => list?.some((n) => n !== null) ?? false;
  return [
    ...(set(stations) ? [`${LETTERS.stations}${stations.map((n) => n ?? LEFT).join('')}`] : []), ...(daily === undefined ? [] : [`${LETTERS.daily}${daily ? EVERY : HOT}`]),
    ...(set(units) ? [`${LETTERS.units}${units.map((n) => n ?? LEFT).join('.')}`] : []), ...(attendants && (attendants.week || attendants.weekend) ? [`${LETTERS.attendants}${people(attendants)}`] : []),
  ];
}

const held = ({ by, least, most }: { by: number; least: number; most: number }, n: number): number => Math.min(most, Math.max(least, Math.round(n / by) * by));

/** Reads one part of comfort into `comfort`. A part that makes no sense, or that is there already, is left out. */
export function readComfort(comfort: Comfort, letter: string | undefined, rest: string): void {
  const zones = (list: readonly string[], range: { by: number; least: number; most: number }): (number | null)[] | null =>
    (list.length === ZONES && list.every((n) => n === LEFT || /^\d{1,3}$/.test(n)) && list.some((n) => n !== LEFT) ? list.map((n) => (n === LEFT ? null : held(range, Number(n)))) : null);
  if (letter === LETTERS.stations && !comfort.stations) { const stations = zones([...rest], RELIEF.stations); if (stations) comfort.stations = stations; }
  else if (letter === LETTERS.daily && comfort.daily === undefined && (rest === EVERY || rest === HOT)) comfort.daily = rest === EVERY;
  else if (letter === LETTERS.units && !comfort.units) { const units = zones(rest.split('.'), RELIEF.units); if (units) comfort.units = units; }
  else if (letter === LETTERS.attendants && !comfort.attendants && /^l?\d{1,3}\.l?\d{1,3}$/.test(rest)) {
    const { by, fewer, more } = RELIEF.attendants, [week, weekend] = rest.split('.').map((n) => held({ by, least: -fewer, most: more }, n[0] === FEWER ? -Number(n.slice(1)) : Number(n)) + 0);
    if (week || weekend) comfort.attendants = { ...(week ? { week } : {}), ...(weekend ? { weekend } : {}) };
  }
}
