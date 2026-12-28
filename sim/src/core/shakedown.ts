/**
 * Addendum 9 in one place: opening Wednesday as a shakedown day. The smaller first crowd, the faults, the crews that fix them, the Tuesday
 * walk-through and the ride safety inspection. None of it is called while `balance.shakedown` is off.
 *
 * Faults are about things and staff: rides, stands, water, power, card readers, people who do not turn up for work. Nothing here reads or
 * changes who the guests are.
 */
import { TUNABLES as T } from '../tunables.ts';
import { clamp, stream, sum } from './rng.ts';
import { openShare } from './site.ts';
import type { Fault, FaultKind, FaultOrders, FairState, FreshThings, Policy, Shakedown, StaffDepartment } from './types.ts';

const S = T.shakedown, H = T.calendar.hours;
const KINDS = Object.keys(S.faults) as FaultKind[];
const DEPARTMENTS: readonly StaffDepartment[] = ['gate', 'sanitation', 'maintenance'];
/** The days whose crowd makes an open fault cost double: Friday to Sunday. The last one is Sunday. */
const { friday: FRIDAY, monday: MONDAY } = S;

/** Share of an ordinary Wednesday that comes on opening day. A straight line between two names, flat beyond them. */
export function openingCrowd(name: number): number {
  const C = S.crowd;
  return C.share[0] + (C.share[1] - C.share[0]) * clamp((name - C.name[0]) / (C.name[1] - C.name[0]), 0, 1);
}

/** What opening day draws against an ordinary day of its weekday. */
export const openingDraw = (state: Pick<FairState, 'balance' | 'reputation'>): number => (state.balance.shakedown ? openingCrowd(state.reputation) : T.demand.openingDay);

/** Fewest and most faults for a fair with this share of it open, before anything new is counted. */
export function faultRange(open: number): [number, number] {
  const tired = clamp((1 - open) / (1 - S.rundownOpen), 0, 1);
  return [0, 1].map((i) => S.count.good[i as 0]! + (S.count.rundown[i as 0]! - S.count.good[i as 0]!) * tired) as [number, number];
}
/** The number itself, from one uniform draw. */
export function faultCount(open: number, u: number): number {
  const [lo, hi] = faultRange(open);
  return Math.floor(lo + u * (hi - lo + 1) + 1e-9);
}

/** Rides, stands and buildings that a fair opens with for the first time. Worked out in winter from the state before and after it. */
export function freshThings(before: FairState, after: FairState): FreshThings {
  const more = (a: readonly unknown[], b: readonly unknown[]) => Math.max(0, b.length - a.length);
  const big = (after.bought?.projects ?? []).filter((x) => x.opensYear === after.year).length;
  return {
    rides: after.rides.filter((r) => r.since === 0).length + more(before.bought?.rides ?? [], after.bought?.rides ?? []),
    stands: after.vendors.filter((v) => v.id >= before.nextVendorId).length,
    buildings: more(before.projects, after.projects) + Math.max(0, sum(after.restrooms.open) - sum(before.restrooms.open)) + big,
  };
}

/** One fault of a kind, not yet shown. */
function makeFault(kind: FaultKind, id: number, day: number, r: () => number, from: number | null = null): Fault {
  const F = S.faults[kind], [least, most] = F.hours, where = r(), dept = DEPARTMENTS[Math.floor(r() * DEPARTMENTS.length)]!;
  return { id, kind, where, dept, day, hour: F.shows, work: least + Math.floor(r() * (most - least + 1)), shown: false, known: false, started: false, fixed: null, from };
}

/** This season's faults, from the seed, the year and the state of the fair. No plan changes them. What is new comes last, so it never reshuffles the rest. */
export function drawFaults(state: FairState): Fault[] {
  const r = stream(state.seed, 'shakedown', state.year), n = faultCount(openShare(state), r()), out: Fault[] = [];
  for (let i = 0; i < n; i++) out.push(makeFault(KINDS[Math.floor(r() * KINDS.length)]!, out.length, 0, r));
  const fresh = state.fresh ?? { rides: 0, stands: 0, buildings: 0 };
  for (const [what, kinds] of [['rides', ['ride']], ['stands', ['late', 'check']], ['buildings', ['water']]] as const) {
    const f = stream(state.seed, `shakedown ${what}`, state.year);
    for (let i = 0; i < fresh[what]; i++) if (f() < S.newChance) out.push(makeFault(kinds[Math.floor(f() * kinds.length)]!, out.length, 0, f));
  }
  return out;
}

/** True while a fault costs something or is about to: not repaired and not over. */
export const isOpenFault = (f: Fault): boolean => f.fixed === null;
/** Maintenance crews that this many maintenance staff make. */
export const crewsFrom = (people: number): number => (people <= 0 ? 0 : Math.max(1, Math.floor(people / S.crewSize + 1e-9)));
/** Maintenance staff on the ground at a level of the plan. */
export const maintenancePeople = (level: number, siteStaff: number): number => T.staff.maintenance * level * siteStaff;
/** What a ride safety inspection costs this fair. */
export const inspectionPrice = (state: Pick<FairState, 'rides'>): number => S.inspection.perRide * state.rides.length;

/**
 * One hour for every crew. Each crew takes one fault of its trade and stays on it until it is done, unless the player puts another first.
 * Nothing is touched that has not shown itself, or been found on Tuesday. Changes `x`.
 */
function crewHour(x: Shakedown, people: number, done: { day: number; hour: number }): void {
  if (x.plan.crews === false) return;
  for (const trade of ['maintenance', 'cleaning', 'inspector'] as const) {
    const crews = trade === 'maintenance' ? crewsFrom(people) : S.crews[trade];
    const rank = (f: Fault) => { const i = x.first.indexOf(f.id); return i < 0 ? x.first.length : i; };
    const jobs = x.faults.filter((f) => isOpenFault(f) && (f.shown || f.known) && S.faults[f.kind].trade === trade)
      .sort((a, b) => rank(a) - rank(b) || Number(b.started) - Number(a.started) || a.day - b.day || a.hour - b.hour || a.id - b.id);
    for (const f of jobs.slice(0, crews)) {
      f.started = true;
      if (--f.work <= 0) { f.work = 0; f.fixed = { ...done }; }
    }
  }
}

/** The list as the gates are about to open on day one, after whatever the manager paid for on Tuesday. */
export function openShakedown(state: FairState, p: Policy): Shakedown {
  const plan = p.shakedown ?? {}, faults = drawFaults(state), siteStaff = T.site.staffFloor + (1 - T.site.staffFloor) * state.crowdIndex;
  const x: Shakedown = {
    seed: state.seed, year: state.year, plan: { ...plan }, faults, first: [], overtime: plan.overtime === true, called: [], clean: null, openFriday: 0,
    rides: state.rides.length, stands: state.vendors.length, inspected: false, spent: { overtime: 0, callIn: 0, walk: 0, inspection: 0 },
  };
  const early = { day: -1, hour: 0 };
  if (plan.inspection) {
    // An inspector from outside signs off every ride before the gates open, so what is wrong is put right with nobody there to see it.
    x.inspected = true; x.spent.inspection = inspectionPrice(state);
    for (const f of faults) if (f.kind === 'ride') { f.known = true; f.work = 0; f.fixed = { ...early }; }
  }
  if (plan.walk && state.year >= S.walk.from) {
    x.spent.walk = S.walk.price;
    const eye = stream(state.seed, 'walk', state.year);
    for (const f of faults) { const u = eye(); if (isOpenFault(f) && S.faults[f.kind].early && u < S.walk.share) f.known = true; }
    const people = maintenancePeople(p.staff.maintenance, state.live ? siteStaff : 1);
    for (let h = 0; h < S.walk.hours; h++) crewHour(x, people, early);
  }
  return x;
}

/** What the open faults do in one hour. */
export interface FaultHour {
  /** Faults that are costing something. */ active: number;
  /** Rides and stands that are shut. */ rides: number; stands: number;
  /** One entry for each restroom building without water: which one, 0 to 1. */ water: number[];
  /** Gates with card readers down. */ readers: number;
  /** Staff on the ground in each department against the plan. */ short: Record<StaffDepartment, number>;
}

/** One hour of the shakedown: faults show themselves, cost what they cost, and crews work on them. Changes `x`. */
export function playFaults(x: Shakedown, day: number, h: number, people: number): FaultHour {
  const out: FaultHour = { active: 0, rides: 0, stands: 0, water: [], readers: 0, short: { gate: 1, sanitation: 1, maintenance: 1 } };
  const weekend = day >= FRIDAY && day < MONDAY, times = weekend ? S.weekend.times : 1;
  for (const f of x.faults) {
    if (!isOpenFault(f)) continue;
    // One that has shown itself on an earlier day is there from the first hour. If the grounds closed before its hour it shows the next day.
    if (!f.shown && f.day <= day && f.hour === h) f.shown = true;
    if (!f.shown) continue;
    if (f.kind === 'late' && h >= S.lateOpens) { f.fixed = { day, hour: h }; continue; }
    out.active++;
    if (f.kind === 'ride') out.rides += times;
    else if (f.kind === 'generator') out.rides += times * S.row * x.rides;
    else if (f.kind === 'late' || f.kind === 'check') out.stands += times;
    else if (f.kind === 'water') for (let i = 0; i < times; i++) out.water.push((f.where + i * 0.5) % 1);
    else if (f.kind === 'readers') out.readers += times;
    else {
      out.short[f.dept] *= 1 - S.short;
      if (x.plan.callIn || x.called.includes(f.id)) { x.spent.callIn += S.callIn; f.fixed = { day, hour: h + 1 }; }
    }
  }
  // On a full weekend nobody can take a ride or a restroom apart.
  if (!weekend) crewHour(x, people * out.short.maintenance, { day, hour: h + 1 });
  return out;
}

/** The fault that an open one sets off overnight, or null. Its own stream, so that no plan changes anybody else's luck. */
export function secondFault(f: Fault, day: number, seed: number, id: number, year = 1): Fault | null {
  const r = stream(seed, 'second', year, f.id, day);
  return r() < S.second ? makeFault(f.kind, id, day + 1, r, f.id) : null;
}

/** After the gates close: overtime on opening night, the day's no-shows are over, and what is still open may set off another. */
export function atNight(shake: Shakedown, day: number, people: number): Shakedown {
  const x = structuredClone(shake), end = { day, hour: H };
  for (const f of x.faults) if (isOpenFault(f) && f.shown && S.faults[f.kind].trade === null) f.fixed = { ...end };
  if (day === 0 && x.overtime && x.plan.crews !== false && x.faults.some((f) => isOpenFault(f) && (f.shown || f.known))) {
    x.spent.overtime += S.overtime.price;
    for (let h = 0; h < S.overtime.hours; h++) crewHour(x, people, end);
  }
  // Nothing new turns up after the weekend.
  if (day < MONDAY - 1) for (const f of [...x.faults]) {
    if (!isOpenFault(f) || !f.shown || f.from !== null || x.faults.some((g) => g.from === f.id)) continue;
    const more = secondFault(f, day, x.seed, x.faults.length, x.year);
    if (more) x.faults.push(more);
  }
  return x;
}

/** 9:00: on Friday the list is counted, and on Monday whatever is left gets fixed on a quiet morning. */
export function atOpening(shake: Shakedown, day: number): Shakedown {
  if (day !== FRIDAY && day !== MONDAY) return shake;
  const x = structuredClone(shake), left = x.faults.filter(isOpenFault);
  if (day === FRIDAY) { x.openFriday = left.length; x.clean = left.length === 0; }
  else for (const f of left) f.fixed = { day, hour: 0 };
  return x;
}

/** Faults that guests can see today and nobody has fixed. */
export const openNow = (x: Shakedown): number => x.faults.filter((f) => isOpenFault(f) && f.shown).length;

/** Points on Saturday and Sunday: something for a clean list, or something off for each open fault. */
export function weekendPoints(x: Shakedown, day: number): number {
  if (day <= FRIDAY || day >= MONDAY) return 0;
  return x.clean ? S.clean.points : -S.weekend.points * openNow(x);
}

/** Share of the chance of a ride breakdown that is left after an inspection. It lasts through the first weekend. */
export const breakdowns = (x: Shakedown | undefined, day: number): number => (x?.inspected && day < MONDAY ? 1 - S.inspection.fewer : 1);

/** Carries out the player's orders at the top of an hour. Changes `x`. */
export function orderFaults(x: Shakedown, o: FaultOrders): void {
  if (o.first) x.first = [...o.first];
  if (o.overtime !== undefined) x.overtime = o.overtime;
  for (const id of o.callIn ?? []) if (!x.called.includes(id)) x.called.push(id);
}
