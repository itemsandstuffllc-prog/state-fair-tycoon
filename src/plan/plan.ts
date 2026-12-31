import { BOTS } from '@sim/bots.ts';
import { ruleCosts, teenHours } from '@sim/core/nights.ts';
import { newFair } from '@sim/core/offseason.ts';
import { defaultPolicy } from '@sim/core/policy.ts';
import type { FairState, Policy, StaffDepartment } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { DAY } from '../day/settings.ts';
import data from './plan.json';
import { SCHEDULE, calendarOf, fullCalendar, ownCalendar, readCalendar, scheduled, writeCalendar } from './schedule.ts';
import type { Calendar, FullCalendar } from './schedule.ts';
import { RELIEF, comforted, comfortOf, fullComfort, ownComfort, readComfort, writeComfort } from './relief.ts';
import type { Comfort, FullComfort } from './relief.ts';
import { stepped } from './step.ts';

/** Every step, range and size of the planning page. The numbers live in plan.json: `steps` in dollars, `rate` in points of a food sale, `scale` as shares of what the gate is worth, `pause` and `slice` in milliseconds, `crews` as shares of the manager's own crew and as the figures from which a day is tight or short, `security` in officers, with `early` for the hours, counted from opening, at which beer and the fair stop when the player has them stop early. `lots`, the most bus lots on a day, is the limit of the changes panel on the grounds. The lowest rate is the simulation's own floor. `calendar` is told of in schedule.ts and `comfort` in relief.ts. */
export const PLAN = { ...data, rate: { ...data.rate, least: T.balance.commissionFloor * 100 }, calendar: SCHEDULE, lots: DAY.steps.lots };

/** One of the seasonal crews whose size the player sets, by the simulation's own name for it. */
export type Crew = StaffDepartment;

/** How big a crew is, against the one the manager would have. */
export type Size = keyof typeof PLAN.crews.share;

/** The sizes of the crews that are not the manager's own. A crew that is left out, or that is normal, is the manager's. */
export type Crews = Partial<Record<Crew, Size>>;

/** The crews in the order the page shows them, and the sizes from the smallest up. */
export const CREWS: readonly Crew[] = ['gate', 'sanitation', 'maintenance'], SIZES: readonly Size[] = ['lean', 'normal', 'full'];

/** One of the rules for the night, by the simulation's own name for it. */
export type NightRule = 'lights' | 'cameras' | 'lateActivity' | 'beerCutoff' | 'bagChecks' | 'chaperone' | 'closeHour';

/** Every rule for the night that the simulation has, in the order the page shows them. */
export const RULES: readonly NightRule[] = ['lights', 'cameras', 'lateActivity', 'beerCutoff', 'bagChecks', 'chaperone', 'closeHour'];

/** How the night officers are spread over the four kinds of night: the manager's own way, the same on every night, the balanced manager's way with more on the busy ones, or the game's own that leans on Saturday harder still. */
export type Weighting = 'own' | 'even' | 'busy' | 'heavy';

/** Every way to spread the night officers. */
export const WEIGHTINGS: readonly Weighting[] = ['own', 'even', 'busy', 'heavy'];

/** The ways the page offers under a manager, his own first unless it is the even one. */
export const waysFor = (managers: Weighting): Weighting[] => [...new Set<Weighting>([managers, 'even', 'heavy'])];

/** What the player has set of security. A part that is left out is the manager's, and so is a zone that is null. */
export interface Security {
  /** Officers on the day patrol. */
  day?: number;
  /** Officers in each zone at night, before the kind of night is weighed in. */
  night?: readonly (number | null)[];
  weight?: Weighting;
  /** Rules switched on or off. */
  rules?: Partial<Record<NightRule, boolean>>;
  /** The hour from which the chaperone rule holds while it is on, counted from opening. */
  chaperoneHour?: number;
  /** The hour of the teen curfew, or null for none. */
  curfew?: number | null;
}

/** The hours at which the two rules about teens can start, counted from opening. They are the simulation's own. */
export const TEEN_HOURS: readonly number[] = T.nights.hours;

/** When the two rules about teens start, for a chaperone rule that is on. */
export type TeenRules = Pick<FullSecurity, 'chaperoneHour' | 'curfew'>;

/** Security with nothing left to the manager. */
export interface FullSecurity { day: number; night: readonly number[]; weight: Weighting; rules: Readonly<Record<NightRule, boolean>>; chaperoneHour: number; curfew: number | null }

/** What the player has set before opening. A part that is left out is the manager's own choice. */
export interface Plan {
  /** An adult ticket at the gate, in dollars. */
  gatePrice?: number;
  parkingPrice?: number;
  wristband?: number;
  /** Bus lots running on each of the twelve days. */
  parkAndRide?: readonly number[];
  /** The fair's share of food sales, as a share of one. */
  commission?: number;
  /** The size of each seasonal crew. */
  staff?: Crews;
  security?: Security;
  /** Theme days, food deal days, the closing show, the concerts and the parade. */
  calendar?: Calendar;
  /** Cooling stations, portable restroom units and restroom attendants. */
  comfort?: Comfort;
}

/** A plan with nothing left to the manager, as the page shows it. */
export type Prices = Required<Omit<Plan, 'security' | 'calendar' | 'comfort'>> & { security: FullSecurity; calendar: FullCalendar; comfort: FullComfort };

/** The parts of a plan that are one price for the season. */
export type PricePart = keyof typeof PLAN.steps;

const PRICE_PARTS = Object.keys(PLAN.steps) as PricePart[];
const DAYS = T.calendar.seasonDays;
const LETTERS: Record<PricePart | 'parkAndRide' | 'commission' | 'staff', string> = { gatePrice: 'g', parkingPrice: 'p', wristband: 'w', parkAndRide: 'b', commission: 'c', staff: 's' };
/** The parts of security in an address: the day patrol, the night officers by zone, the weighting, the rules, one sign for each, and the hours of the two rules about teens. */
const GUARD_LETTERS = { day: 'd', night: 'n', weight: 'k', rules: 'r', chaperoneHour: 'h', curfew: 't' } as const, WEIGHT_LETTERS = { even: 'e', busy: 'b', heavy: 'h' } as const, LEFT = 'x', NO_CURFEW = '0';
/** An hour counted from opening on the 24 hour clock of an address, and back. */
const toClock = (hour: number): number => T.calendar.firstHour + hour, fromClock = (text: string): number | undefined => TEEN_HOURS.find((hour) => String(toClock(hour)) === text);
const SIZE_LETTERS: Record<Size, string> = { lean: 'l', normal: 'n', full: 'f' };

/** Holds a price to the range and the step it can be set in. */
export function heldPrice(part: PricePart, price: number): number {
  const { by, least, most } = PLAN.steps[part];
  return Math.min(most, Math.max(least, Math.round(price / by) * by));
}

/** A share of food sales in points, for example 17.5 for 0.175. */
export const pointsOf = (rate: number): number => Math.round(rate * 1e6) / 1e4;

/** Holds a share of food sales to the range and the step it can be set in. */
export function heldRate(rate: number): number {
  const { by, least, most } = PLAN.rate;
  return Math.min(most, Math.max(least, Math.round(pointsOf(rate) / by) * by)) / 100;
}

/** Every rate that can be set, from the lowest up, with the manager's own among them where it lies between two steps. */
export function ratesWith(managers: number): number[] {
  const { by, least, most } = PLAN.rate, all = Array.from({ length: Math.round((most - least) / by) + 1 }, (_, i) => (least + i * by) / 100);
  return [...new Set([...all, managers])].sort((a, b) => a - b);
}

/** The price one step down (-1) or up (1). It never passes over the manager's own price, which may lie between two steps, so a player can always step back to it. */
export const stepPrice = (part: PricePart, price: number, way: -1 | 1, managers: number): number => stepped(PLAN.steps[part], price, way, managers);

/** The share of food sales one step down or up. It stops at the manager's own rate as the prices do. */
export const stepRate = (rate: number, way: -1 | 1, managers: number): number => stepped(PLAN.rate, pointsOf(rate), way, pointsOf(managers)) / 100;

/** The lots of a day one step on: off, one lot, and so on to the most, then off again. */
export const stepLots = (lots: number): number => (lots >= PLAN.lots ? 0 : lots + 1);

/** The size of a crew, which is normal unless the player has set another. */
export const sizeOf = (staff: Crews | undefined, crew: Crew): Size => staff?.[crew] ?? 'normal';

/** The size one step down (-1) or up (1), or null where there is none. */
export const nextSize = (size: Size, way: -1 | 1): Size | null => SIZES[SIZES.indexOf(size) + way] ?? null;

/** The crews that are not normal, always in the same order. */
const ownCrews = (staff: Crews | undefined): Crews => Object.fromEntries(CREWS.flatMap((crew) => (sizeOf(staff, crew) === 'normal' ? [] : [[crew, sizeOf(staff, crew)]])));

/** The crews with one of them at another size. */
export const withCrew = (staff: Crews, crew: Crew, size: Size): Crews => ownCrews({ ...staff, [crew]: size });

/** The chaperone rule from the hour it always had, and no curfew. */
export const USUAL_TEENS: TeenRules = { chaperoneHour: T.calendar.nightStart, curfew: null };

/** What the teen curfew costs the season, as the simulation books it. */
export const curfewCost = ({ curfew }: Pick<TeenRules, 'curfew'>): number => ruleCosts({ chaperone: false, curfew });

/** The hours from which the chaperone rule, if it is on, and the curfew really hold. A curfew at the same hour or before takes the chaperone rule's place. */
export const heldHours = (teens: TeenRules, chaperone = true): ReturnType<typeof teenHours> => teenHours({ chaperone, ...teens });

/** What a rule costs the season, as the simulation books it. The two early hours are free to set. The chaperone rule is paid for as long as it holds, which a curfew cuts short. */
export function ruleCost(rule: NightRule, teens: TeenRules = USUAL_TEENS): number {
  const { lightsCost, cameraCost, activityCostPerNight, bagCheckCost } = T.policies, chaperoneGateCost = ruleCosts({ chaperone: true, ...teens }) - curfewCost(teens);
  return { lights: lightsCost, cameras: cameraCost, lateActivity: activityCostPerNight * DAYS, beerCutoff: 0, bagChecks: bagCheckCost, chaperone: chaperoneGateCost, closeHour: 0 }[rule];
}

let busy: readonly number[] | undefined;
/** How the simulation's balanced manager weights the four kinds of night. He is the one who moves officers from quiet nights to busy ones. */
export const busyWeights = (): readonly number[] => (busy ??= BOTS.balanced.policy(newFair(1, 'today'), null).security.byDay);

/** The game's own weights of the four kinds of night. More of the officers are out on Saturday than any manager has. */
export const heavyWeights = (): readonly number[] => PLAN.security.heavy.weights;

const sameNumbers = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((n, i) => n === b[i]);
const EVEN: Policy['security']['byDay'] = [1, 1, 1, 1];
/** A rule that is an hour is on when that hour is earlier than the simulation's usual one. */
const isHour = (rule: NightRule): rule is keyof typeof PLAN.security.early => rule in PLAN.security.early;
/** The hours, counted from opening, at which beer and the fair stop when nobody has them stop early. */
export const USUAL: Pick<Policy, 'beerCutoff' | 'closeHour'> = (({ beerCutoff, closeHour }) => ({ beerCutoff, closeHour }))(defaultPolicy());

/** Security as a policy has it. */
export function securityOf(policy: Policy): FullSecurity {
  const { dayOfficers, night, byDay } = policy.security;
  return {
    day: dayOfficers, night: [...night], weight: sameNumbers(byDay, EVEN) ? 'even' : sameNumbers(byDay, busyWeights()) ? 'busy' : 'own',
    rules: Object.fromEntries(RULES.map((rule) => [rule, isHour(rule) ? policy[rule] < USUAL[rule] : policy[rule]])) as Record<NightRule, boolean>,
    chaperoneHour: policy.chaperoneHour ?? USUAL_TEENS.chaperoneHour, curfew: policy.curfew ?? null,
  };
}

/** The manager's security with the player's over it, in the simulation's own fields. */
function guarded(policy: Policy, { day, night, weight, rules, chaperoneHour, curfew }: Security): Partial<Policy> {
  const { security } = policy, theirs = securityOf(policy), set = RULES.filter((rule) => rules?.[rule] !== undefined);
  return {
    ...Object.fromEntries(set.map((rule) => [rule, isHour(rule) ? (rules![rule] ? PLAN.security.early[rule] : USUAL[rule]) : rules![rule]])),
    // An hour that is the manager's anyway is left as he has it.
    ...(chaperoneHour === undefined || chaperoneHour === theirs.chaperoneHour ? {} : { chaperoneHour }), ...(curfew === undefined || curfew === theirs.curfew ? {} : { curfew }),
    security: {
      dayOfficers: day ?? security.dayOfficers, night: security.night.map((n, zone) => night?.[zone] ?? n),
      byDay: weight === undefined || weight === 'own' ? security.byDay : [...{ even: EVEN, busy: busyWeights(), heavy: heavyWeights() }[weight]] as typeof EVEN,
    },
  };
}

/** What a player has set of security with the manager's in the gaps. */
export const fullSecurity = (own: Security | undefined, managers: FullSecurity): FullSecurity => ({
  day: own?.day ?? managers.day, night: managers.night.map((n, zone) => own?.night?.[zone] ?? n), weight: own?.weight && own.weight !== 'own' ? own.weight : managers.weight,
  rules: { ...managers.rules, ...own?.rules }, chaperoneHour: own?.chaperoneHour ?? managers.chaperoneHour, curfew: own?.curfew === undefined ? managers.curfew : own.curfew,
});

/** The parts of some security that are not the manager's own, zone by zone and rule by rule, or nothing when they all are. */
export function ownSecurity(security: FullSecurity, managers: FullSecurity): Security | undefined {
  const own: Security = {}, rules = RULES.filter((rule) => security.rules[rule] !== managers.rules[rule]);
  if (security.day !== managers.day) own.day = security.day;
  if (!sameNumbers(security.night, managers.night)) own.night = security.night.map((n, zone) => (n === managers.night[zone] ? null : n));
  if (security.weight !== managers.weight) own.weight = security.weight;
  if (rules.length > 0) own.rules = Object.fromEntries(rules.map((rule) => [rule, security.rules[rule]]));
  // The hour of a rule that is off changes nothing.
  if (security.rules.chaperone && security.chaperoneHour !== managers.chaperoneHour) own.chaperoneHour = security.chaperoneHour;
  if (security.curfew !== managers.curfew) own.curfew = security.curfew;
  return Object.keys(own).length > 0 ? own : undefined;
}

/** The day patrol one step down (-1) or up (1). It stops at the manager's own number as the prices do. */
export const stepDay = (officers: number, way: -1 | 1, managers: number): number => stepped(PLAN.security.day, officers, way, managers);

/** The officers of a zone one step down or up. */
export const stepNight = (officers: number, way: -1 | 1): number => stepped(PLAN.security.night, officers, way, officers);

/** The price of a food deal one step down or up. It stops at the manager's own as the prices do. */
export const stepDeal = (price: number, way: -1 | 1, managers: number): number => stepped(PLAN.calendar.deal, price, way, managers);

/** The cooling stations of a zone one step down or up, and its portable restroom units. */
export const stepStations = (stations: number, way: -1 | 1): number => stepped(RELIEF.stations, stations, way, stations);
export const stepUnits = (units: number, way: -1 | 1, managers: number): number => stepped(RELIEF.units, units, way, managers);

/** The things of this plan as a manager's own policy has them. His crews are the normal ones, so none has a size of the player's. */
export const pricesOf = (policy: Policy): Prices => {
  const { gatePrice, parkingPrice, wristband, parkAndRide, commission } = policy;
  return { gatePrice, parkingPrice, wristband, parkAndRide: [...parkAndRide], commission, staff: {}, security: securityOf(policy), calendar: calendarOf(policy), comfort: comfortOf(policy) };
};

/** The manager's crews with the player's sizes over them. The simulation counts a crew as a share of a full-size fair's. */
const sized = (managers: Policy['staff'], staff: Crews): Policy['staff'] => ({ ...managers, ...Object.fromEntries(CREWS.map((crew) => [crew, managers[crew] * PLAN.crews.share[sizeOf(staff, crew)]])) });

/** A policy with the player's parts over it. Nothing else in it changes, and without a plan it is the same policy. A plan with attendants of the player's needs the `fair` too, whose open restrooms they are counted by. */
export function withPlan(policy: Policy, plan: Plan | undefined, fair?: Pick<FairState, 'restrooms'>): Policy {
  if (!plan) return policy;
  const { parkAndRide, staff, security, calendar, comfort, ...prices } = plan, set = Object.fromEntries(Object.entries(prices).filter(([, v]) => v !== undefined));
  return { ...policy, ...set, ...(parkAndRide ? { parkAndRide: [...parkAndRide] } : {}), ...(staff ? { staff: sized(policy.staff, staff) } : {}), ...(security ? guarded(policy, security) : {}), ...(calendar ? scheduled(policy, calendar) : {}), ...(comfort ? comforted(policy, comfort, fair) : {}) };
}

/** What a plan comes to with the manager's prices in the gaps. */
export const filled = (plan: Plan | undefined, managers: Prices): Prices => ({ ...managers, ...plan, security: fullSecurity(plan?.security, managers.security), calendar: fullCalendar(plan?.calendar, managers.calendar), comfort: fullComfort(plan?.comfort, managers.comfort) });

/** The parts of some prices that are not the manager's own, or nothing when they all are. */
export function ownParts(prices: Prices, managers: Prices): Plan | undefined {
  const own: Plan = {};
  for (const part of PRICE_PARTS) if (prices[part] !== managers[part]) own[part] = prices[part];
  if (!sameNumbers(prices.parkAndRide, managers.parkAndRide)) own.parkAndRide = prices.parkAndRide;
  if (prices.commission !== managers.commission) own.commission = prices.commission;
  if (CREWS.some((crew) => sizeOf(prices.staff, crew) !== sizeOf(managers.staff, crew))) own.staff = ownCrews(prices.staff);
  const security = ownSecurity(prices.security, managers.security);
  if (security) own.security = security;
  const calendar = ownCalendar(prices.calendar, managers.calendar);
  if (calendar) own.calendar = calendar;
  const comfort = ownComfort(prices.comfort, managers.comfort);
  if (comfort) own.comfort = comfort;
  return Object.keys(own).length > 0 ? own : undefined;
}

/** Whether two plans come to the same prices under a manager. */
export const samePlan = (a: Plan | undefined, b: Plan | undefined, managers: Prices): boolean => ownParts(filled(a, managers), filled(b, managers)) === undefined;

/** Writes a plan for a page's address: a letter and a number for each part, such as g11-p12-w38-b000200000020-c12.5, and s with a letter for the size of each crew, such as slnf. Security follows in up to four parts: d14 for the day patrol, n3.x.20.x.x.0 for the night officers by zone, ke, kb or kh for an even weighting, the balanced manager's or the heavier one and rxx1xxx0 for the rules, 1 for on and 0 for off, with an x wherever the manager decides. h20 has the chaperone rule start at 20:00, and t21 is a teen curfew from 21:00, with t0 for none. Without them the chaperone rule starts at 18:00 and there is no curfew. The calendar follows, as writeCalendar has it, and comfort comes last, as writeComfort does. Empty when there is none. */
export function writePlan(plan: Plan | undefined): string {
  if (!plan) return '';
  const parts = PRICE_PARTS.flatMap((part) => (plan[part] === undefined ? [] : [`${LETTERS[part]}${plan[part]}`]));
  return [...parts, ...(plan.parkAndRide ? [`${LETTERS.parkAndRide}${plan.parkAndRide.join('')}`] : []), ...(plan.commission === undefined ? [] : [`${LETTERS.commission}${pointsOf(plan.commission)}`]), ...(Object.keys(ownCrews(plan.staff)).length === 0 ? [] : [`${LETTERS.staff}${CREWS.map((crew) => SIZE_LETTERS[sizeOf(plan.staff, crew)]).join('')}`]), ...writeSecurity(plan.security), ...writeCalendar(plan.calendar), ...writeComfort(plan.comfort)].join('-');
}

function writeSecurity({ day, night, weight, rules, chaperoneHour, curfew }: Security = {}): string[] {
  return [
    ...(day === undefined ? [] : [`${GUARD_LETTERS.day}${day}`]), ...(night?.some((n) => n !== null) ? [`${GUARD_LETTERS.night}${night.map((n) => n ?? LEFT).join('.')}`] : []),
    ...(weight === undefined || weight === 'own' ? [] : [`${GUARD_LETTERS.weight}${WEIGHT_LETTERS[weight]}`]),
    ...(RULES.some((rule) => rules?.[rule] !== undefined) ? [`${GUARD_LETTERS.rules}${RULES.map((rule) => (rules![rule] === undefined ? LEFT : Number(rules![rule]))).join('')}`] : []),
    ...(chaperoneHour === undefined ? [] : [`${GUARD_LETTERS.chaperoneHour}${toClock(chaperoneHour)}`]), ...(curfew === undefined ? [] : [`${GUARD_LETTERS.curfew}${curfew === null ? NO_CURFEW : toClock(curfew)}`]),
  ];
}

/** Reads one part of security into `security`. A part that makes no sense, or that is there already, is left out. */
function readSecurity(security: Security, letter: string | undefined, rest: string): void {
  const held = ({ by, least, most }: { by: number; least: number; most: number }, n: number): number => Math.min(most, Math.max(least, Math.round(n / by) * by));
  if (letter === GUARD_LETTERS.day && security.day === undefined && /^\d{1,4}$/.test(rest)) security.day = held(PLAN.security.day, Number(rest));
  else if (letter === GUARD_LETTERS.night && !security.night) {
    const zones = rest.split('.');
    if (zones.length === T.zones.names.length && zones.every((n) => n === LEFT || /^\d{1,3}$/.test(n)) && zones.some((n) => n !== LEFT)) security.night = zones.map((n) => (n === LEFT ? null : held(PLAN.security.night, Number(n))));
  } else if (letter === GUARD_LETTERS.weight && !security.weight) {
    const weight = (['even', 'busy', 'heavy'] as const).find((w) => WEIGHT_LETTERS[w] === rest);
    if (weight) security.weight = weight;
  } else if (letter === GUARD_LETTERS.rules && !security.rules && rest.length === RULES.length && /^[01x]+$/.test(rest) && /[01]/.test(rest)) {
    security.rules = Object.fromEntries(RULES.flatMap((rule, i) => (rest[i] === LEFT ? [] : [[rule, rest[i] === '1']])));
  } else if (letter === GUARD_LETTERS.chaperoneHour && security.chaperoneHour === undefined) {
    const hour = fromClock(rest);
    if (hour !== undefined) security.chaperoneHour = hour;
  } else if (letter === GUARD_LETTERS.curfew && security.curfew === undefined) {
    const hour = rest === NO_CURFEW ? null : fromClock(rest);
    if (hour !== undefined) security.curfew = hour;
  }
}

/** Reads a plan back from an address. What makes no sense is left out, and what is out of range or between two steps is held to them. */
export function readPlan(text: string): Plan | undefined {
  const plan: Plan = {}, security: Security = {}, calendar: Calendar = {}, comfort: Comfort = {};
  for (const said of text.split('-')) {
    const letter = said[0], rest = said.slice(1), part = PRICE_PARTS.find((p) => LETTERS[p] === letter), number = /^\d{1,6}(\.\d{1,2})?$/.test(rest);
    if (part && plan[part] === undefined && number) plan[part] = heldPrice(part, Number(rest));
    else if (letter === LETTERS.commission && plan.commission === undefined && number) plan.commission = heldRate(Number(rest) / 100);
    else if (letter === LETTERS.parkAndRide && !plan.parkAndRide && rest.length === DAYS && /^\d+$/.test(rest)) plan.parkAndRide = [...rest].map((n) => Math.min(PLAN.lots, Number(n)));
    else if (letter === LETTERS.staff && !plan.staff && rest.length === CREWS.length) {
      const sizes = [...rest].map((l) => SIZES.find((size) => SIZE_LETTERS[size] === l));
      if (sizes.every((size) => size !== undefined)) plan.staff = ownCrews(Object.fromEntries(CREWS.map((crew, i) => [crew, sizes[i]!])));
    } else { readSecurity(security, letter, rest); readCalendar(calendar, letter, rest); readComfort(comfort, letter, rest); }
  }
  if (Object.keys(security).length > 0) plan.security = security;
  if (Object.keys(calendar).length > 0) plan.calendar = calendar;
  if (Object.keys(comfort).length > 0) plan.comfort = comfort;
  if (plan.staff && Object.keys(plan.staff).length === 0) delete plan.staff;
  return Object.keys(plan).length > 0 ? plan : undefined;
}
