/**
 * Addendum 9 in one place: opening Wednesday as a shakedown day. The smaller first crowd, the faults, the crews that fix them, the Tuesday
 * walk-through and the ride safety inspection. None of it is called while `balance.shakedown` is off.
 *
 * Faults are about things and staff: rides, stands, water, power, card readers, people who do not turn up for work. Nothing here reads or
 * changes who the guests are.
 */
import { TUNABLES as T } from '../tunables.ts';
import { clamp, stream, sum } from './rng.ts';
import { STANDARD, levelOf } from './levels.ts';
import { openShare } from './site.ts';
import type { DayState } from './day.ts';
import type { CrewView, Fault, FaultBoard, FaultKind, FaultOrders, FaultTrade, FaultView, FairState, FreshThings, LevelNumbers, NightFind, OpeningOffers, Policy, Shakedown, ShakedownPlan, StaffDepartment } from './types.ts';

const S = T.shakedown, H = T.calendar.hours;
const KINDS = Object.keys(S.faults) as FaultKind[];
const TRADES: readonly FaultTrade[] = ['maintenance', 'cleaning', 'inspector'];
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
function makeFault(kind: FaultKind, id: number, day: number, r: () => number, level: LevelNumbers, from: number | null = null): Fault {
  const F = S.faults[kind], [least, most] = F.hours, where = r(), dept = DEPARTMENTS[Math.floor(r() * DEPARTMENTS.length)]!;
  return { id, kind, where, dept, day, hour: F.shows, work: Math.round(level.repairHours * (least + Math.floor(r() * (most - least + 1)))), shown: false, known: false, started: false, fixed: null, from, cost: 0, lately: 0 };
}

/** This season's faults, from the seed, the year and the state of the fair. No plan changes them. What is new comes last, so it never reshuffles the rest. */
export function drawFaults(state: FairState): Fault[] {
  const level = levelOf(state), r = stream(state.seed, 'shakedown', state.year), n = faultCount(openShare(state), r()), out: Fault[] = [];
  for (let i = 0; i < n; i++) out.push(makeFault(KINDS[Math.floor(r() * KINDS.length)]!, out.length, 0, r, level));
  const fresh = state.fresh ?? { rides: 0, stands: 0, buildings: 0 };
  for (const [what, kinds] of [['rides', ['ride']], ['stands', ['late', 'check']], ['buildings', ['water']]] as const) {
    const f = stream(state.seed, `shakedown ${what}`, state.year);
    for (let i = 0; i < fresh[what]; i++) if (f() < S.newChance) out.push(makeFault(kinds[Math.floor(f() * kinds.length)]!, out.length, 0, f, level));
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
 * Nothing is touched that has not shown itself, or been found on Tuesday. Changes `x`, and tells who worked on what.
 */
function crewHour(x: Shakedown, people: number, done: { day: number; hour: number }): CrewView[] {
  const out: CrewView[] = [];
  if (x.plan.crews === false) return out;
  for (const trade of TRADES) {
    const crews = trade === 'maintenance' ? crewsFrom(people) : S.crews[trade];
    const rank = (f: Fault) => { const i = x.first.indexOf(f.id); return i < 0 ? x.first.length : i; };
    const jobs = x.faults.filter((f) => isOpenFault(f) && (f.shown || f.known) && S.faults[f.kind].trade === trade)
      .sort((a, b) => rank(a) - rank(b) || Number(b.started) - Number(a.started) || a.day - b.day || a.hour - b.hour || a.id - b.id);
    for (const [crew, f] of jobs.slice(0, crews).entries()) {
      f.started = true;
      out.push({ trade, crew, fault: f.id });
      if (--f.work <= 0) { f.work = 0; f.fixed = { ...done }; }
    }
  }
  return out;
}

/** The list as the gates are about to open on day one, after whatever the manager paid for on Tuesday. */
export function openShakedown(state: FairState, p: Policy): Shakedown {
  const plan = p.shakedown ?? {}, faults = drawFaults(state), siteStaff = T.site.staffFloor + (1 - T.site.staffFloor) * state.crowdIndex;
  const x: Shakedown = {
    seed: state.seed, year: state.year, plan: { ...plan }, faults, first: [], overtime: plan.overtime === true, called: [], clean: null, openFriday: 0,
    rides: state.rides.length, stands: state.vendors.length, inspected: false, spent: { overtime: 0, callIn: 0, walk: 0, inspection: 0, cover: 0, portables: 0 },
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

const AS_PLANNED: Record<StaffDepartment, number> = { gate: 1, sanitation: 1, maintenance: 1 };
/** Each department's staff now against the plan it opened with. */
export const staffAgainstPlan = (p: Pick<Policy, 'staff'>, now: Record<StaffDepartment, number>): Record<StaffDepartment, number> =>
  Object.fromEntries(DEPARTMENTS.map((d) => [d, p.staff[d] > 0 ? now[d] / p.staff[d] : 1])) as Record<StaffDepartment, number>;

/** What the open faults do in one hour. */
export interface FaultHour {
  /** Ids of the faults that are costing something. */ active: number[];
  /** Rides and stands that are shut. */ rides: number; stands: number;
  /** One entry for each restroom building without water: which one, 0 to 1. */ water: number[];
  /** Gates with card readers down. */ readers: number;
  /** Staff on the ground in each department against the plan. */ short: Record<StaffDepartment, number>;
  /** Who worked on what. */ crews: CrewView[];
}

/** How many no-shows' worth of people are missing at this share of the planned staff. */
const missing = (share: number): number => Math.max(0, (1 - share) / S.short);
/** Puts some dollars on a fault, for the list to show. */
const charge = (f: Fault, dollars: number): void => { f.cost += dollars; f.lately += dollars; };
/** How much of a trouble each fault is among those that shut the same thing this hour. */
const PARTS: Record<'rides' | 'stands' | 'readers', (f: Fault, x: Shakedown) => number> = {
  rides: (f, x) => (f.kind === 'ride' ? 1 : f.kind === 'generator' ? S.row * x.rides : 0),
  stands: (f) => (f.kind === 'late' || f.kind === 'check' ? 1 : 0),
  readers: (f) => (f.kind === 'readers' ? 1 : 0),
};
/** Shares out what guests did not spend this hour over the faults in `ids` that kept them from it. For the list to show: no dollar moves here. Changes `x`. */
export function shareLoss(x: Shakedown, ids: readonly number[], what: 'rides' | 'stands' | 'readers', dollars: number): void {
  const hit = x.faults.filter((f) => ids.includes(f.id)), all = sum(hit.map((f) => PARTS[what](f, x)));
  if (all > 0) for (const f of hit) charge(f, (dollars * PARTS[what](f, x)) / all);
}

/**
 * One hour of the shakedown: faults show themselves, cost what they cost, and crews work on them. `moved` is each department's staff against
 * the plan, so that people sent over by the player fill a no-show's place. Changes `x`.
 */
export function playFaults(x: Shakedown, day: number, h: number, people: number, moved: Record<StaffDepartment, number> = AS_PLANNED): FaultHour {
  const out: FaultHour = { active: [], rides: 0, stands: 0, water: [], readers: 0, short: { gate: 1, sanitation: 1, maintenance: 1 }, crews: [] };
  const weekend = day >= FRIDAY && day < MONDAY, times = weekend ? S.weekend.times : 1;
  for (const f of x.faults) {
    f.lately = 0;
    if (!isOpenFault(f)) continue;
    // One that has shown itself on an earlier day is there from the first hour. If the grounds closed before its hour it shows the next day.
    if (!f.shown && f.day <= day && f.hour === h) f.shown = true;
    if (!f.shown) continue;
    if (f.kind === 'late' && h >= S.lateOpens) { f.fixed = { day, hour: h }; continue; }
    out.active.push(f.id);
    if (f.kind === 'ride') out.rides += times;
    else if (f.kind === 'generator') out.rides += times * S.row * x.rides;
    else if (f.kind === 'late' || f.kind === 'check') out.stands += times;
    else if (f.kind === 'water') {
      for (let i = 0; i < times; i++) out.water.push((f.where + i * 0.5) % 1);
      const hire = times * S.portables;
      x.spent.portables += hire; charge(f, hire);
    }
    else if (f.kind === 'readers') out.readers += times;
    else {
      const before = moved[f.dept] * out.short[f.dept];
      out.short[f.dept] *= 1 - S.short;
      // Agency workers stand in for whoever is still missing against the plan.
      const gap = missing(moved[f.dept] * out.short[f.dept]) - missing(before), agency = S.cover * gap;
      x.spent.cover += agency; charge(f, agency);
      if (x.plan.callIn || x.called.includes(f.id)) { x.spent.callIn += S.callIn; charge(f, S.callIn); f.fixed = { day, hour: h + 1 }; }
    }
  }
  // On a full weekend nobody can take a ride or a restroom apart.
  if (!weekend) out.crews = crewHour(x, people * out.short.maintenance, { day, hour: h + 1 });
  return out;
}

/** The fault that an open one sets off overnight, or null. Its own stream, so that no plan changes anybody else's luck. */
export function secondFault(f: Fault, day: number, seed: number, id: number, year = 1, level: LevelNumbers = STANDARD): Fault | null {
  const r = stream(seed, 'second', year, f.id, day);
  return r() < S.second ? makeFault(f.kind, id, day + 1, r, level, f.id) : null;
}

/** After the gates close: the day's no-shows are over, and on opening night overtime if it was ordered. Changes `x`. */
function nightWork(x: Shakedown, day: number, people: number): void {
  const end = { day, hour: H };
  for (const f of x.faults) if (isOpenFault(f) && f.shown && S.faults[f.kind].trade === null) f.fixed = { ...end };
  if (day === 0 && x.overtime && x.plan.crews !== false && x.faults.some((f) => isOpenFault(f) && (f.shown || f.known))) {
    x.spent.overtime += S.overtime.price;
    for (let h = 0; h < S.overtime.hours; h++) crewHour(x, people, end);
  }
}

/** After the gates close: the night's work, and then what is still open may set off another. */
export function atNight(shake: Shakedown, day: number, people: number, level: LevelNumbers = STANDARD): Shakedown {
  const x = structuredClone(shake);
  nightWork(x, day, people);
  for (const f of x.faults) f.lately = 0;
  // Nothing new turns up after the weekend.
  if (day < MONDAY - 1) for (const f of [...x.faults]) {
    if (!isOpenFault(f) || !f.shown || f.overnight || f.from !== null || x.faults.some((g) => g.from === f.id)) continue;
    const more = secondFault(f, day, x.seed, x.faults.length, x.year, level);
    if (more) x.faults.push(more);
  }
  return x;
}

/** 9:00: on Friday the list is counted, and on Monday whatever is left gets fixed on a quiet morning. */
export function atOpening(shake: Shakedown, day: number): Shakedown {
  if (day !== FRIDAY && day !== MONDAY) return shake;
  const x = structuredClone(shake), left = x.faults.filter(isOpenFault);
  // What was damaged overnight is no part of the opening list, so it cannot spoil it. What is found on Monday morning waits for a crew like anything else.
  const list = left.filter((f) => !f.overnight);
  if (day === FRIDAY) { x.openFriday = list.length; x.clean = list.length === 0; }
  else for (const f of left) if (f.day < day) f.fixed = { day, hour: 0 };
  return x;
}

/** Faults that guests can see today and nobody has fixed. */
export const openNow = (x: Shakedown): number => x.faults.filter((f) => isOpenFault(f) && f.shown).length;

/** Points on Saturday and Sunday: something for a clean list, or something off for each open fault. */
export function weekendPoints(x: Shakedown, day: number): number {
  if (day <= FRIDAY || day >= MONDAY) return 0;
  const damage = x.faults.filter((f) => f.overnight && isOpenFault(f) && f.shown).length;
  return x.clean ? S.clean.points - S.weekend.points * damage : -S.weekend.points * openNow(x);
}

/** Share of the chance of a ride breakdown that is left after an inspection. It lasts through the first weekend. */
export const breakdowns = (x: Shakedown | undefined, day: number): number => (x?.inspected && day < MONDAY ? 1 - S.inspection.fewer : 1);

/** Carries out the player's orders at the top of an hour. Ids of faults that nobody knows about yet are passed over, so an order cannot sound them out. Changes `x`. */
export function orderFaults(x: Shakedown, o: FaultOrders): void {
  const known = (ids: readonly number[]) => [...new Set(ids)].filter((id) => x.faults.some((f) => f.id === id && seen(f)));
  if (o.first) x.first = known(o.first);
  if (o.send) { const now = known(o.send); x.first = [...now, ...x.first.filter((id) => !now.includes(id))]; }
  if (o.overtime !== undefined) x.overtime = o.overtime;
  for (const id of known(o.callIn ?? [])) if (canCall(x, id)) x.called.push(id);
}

/** What the plan has ready for this hour. Changes `x`. */
export function planOrders(x: Shakedown, day: number, hour: number): void {
  for (const o of x.plan.orders ?? []) if (o.day === day && o.hour === hour) orderFaults(x, o);
}

// --- What a list of faults may show ---

/** True once the player may know of a fault. */
const seen = (f: Fault): boolean => f.shown || f.known;
/** True for a no-show that the bonus can still be paid for. */
const canCall = (x: Shakedown, id: number): boolean => !x.plan.callIn && !x.called.includes(id) && x.faults.some((f) => f.id === id && f.kind === 'noshow' && f.shown && isOpenFault(f));

/** Which entry of a row a number from 0 to 1 falls on, when each entry is as wide as its weight. */
function along(row: readonly number[], where: number): number {
  let left = where * sum(row), z = 0;
  while (z < row.length - 1 && left >= row[z]!) left -= row[z++]!;
  return z;
}
/**
 * Addendum 11: puts damage found on the morning of `day` on the list, as a fault with the work and the costs of its kind. It shows from the first hour.
 * `open` is the restroom buildings open by zone. A zone with no ride and no restroom gives nothing for a crew to do. Returns a new list.
 */
export function addDamage(shake: Shakedown, finds: readonly NightFind[], day: number, open: readonly number[], level: LevelNumbers = STANDARD): Shakedown {
  const faults = [...shake.faults];
  for (const { kind, what, where, zone } of finds) {
    if (kind !== 'damage' || (what === 'building' && !(open[zone]! > 0))) continue;
    const as: FaultKind = what === 'ride' ? 'ride' : 'water';
    // For a restroom, `where` is a place along the whole row of buildings.
    const spot = what === 'ride' ? where! : (sum(open.slice(0, zone)) + where! * open[zone]!) / sum(open);
    faults.push({ id: faults.length, kind: as, where: spot, dept: 'maintenance', day, hour: 0, work: Math.round(level.repairHours * S.faults[as].hours[0]), shown: false, known: false, started: false, fixed: null, from: null, cost: 0, lately: 0, overnight: true });
  }
  return { ...shake, faults };
}

/** The zone of the restroom that has no water. `fixed` is what the buildings of each zone can serve. */
export const dryZone = (fixed: readonly number[], where: number): number => along(fixed, where);

/** The zone of a fault, or null when it is in no one place. Stands are spread over the outdoor zones as food sales are. */
function zoneOf(f: Fault, fixed: readonly number[] | undefined): number | null {
  if (f.kind === 'ride' || f.kind === 'generator') return 2;
  if (f.kind === 'readers') return 0;
  if (f.kind === 'late' || f.kind === 'check') return along(T.zones.foodAppeal.slice(0, 4), f.where);
  return f.kind === 'water' && fixed ? dryZone(fixed, f.where) : null;
}

/** What can be paid for before the gates open on day one, and what `plan` has booked. */
export function openingOffers(state: Pick<FairState, 'balance' | 'year' | 'rides'>, plan: ShakedownPlan = {}): OpeningOffers {
  const on = state.balance.shakedown === true, walk = on && state.year >= S.walk.from;
  return {
    walk: { price: S.walk.price, from: S.walk.from, can: walk, booked: walk && plan.walk === true },
    inspection: { price: inspectionPrice(state), can: on, booked: on && plan.inspection === true },
  };
}

/**
 * The fault list at this moment, or null with the shakedown off. With `orders` it shows how things would stand once they are given, so a
 * player can look before choosing. The day is left alone.
 *
 * When a fault will be done is worked out by playing the crews on from here with the real rules, on a copy that holds only what the player
 * may know. So it holds as long as nothing new turns up, no order changes and nobody is moved.
 */
export function faultBoard({ inputs, now }: DayState, orders?: FaultOrders): FaultBoard | null {
  if (!now.shake) return null;
  const { ctx: { day }, site, policy: p } = inputs, over = now.hour >= Math.min(H, now.closeHour), weekend = day >= FRIDAY && day < MONDAY;
  const x = structuredClone(now.shake);
  x.faults = x.faults.filter(seen);
  if (!over) planOrders(x, day, now.hour);
  if (orders && !over) orderFaults(x, orders);
  // The same people as the day itself uses. Tomorrow everybody is back where the plan has them.
  const today = maintenancePeople(now.staff.maintenance, site.staff), later = maintenancePeople(p.staff.maintenance, site.staff);
  const ahead = structuredClone(x);
  let next: FaultHour | null = null;
  // Damage found overnight can be on the list on any day of the season.
  for (let d = day; d < T.calendar.seasonDays && ahead.faults.some(isOpenFault); d++) {
    if (d > day) Object.assign(ahead, atOpening(ahead, d));
    const until = d > day ? p.closeHour : now.closeHour;
    for (let h = d > day ? 0 : now.hour; h < Math.min(H, until); h++) {
      planOrders(ahead, d, h);
      const played = playFaults(ahead, d, h, d > day ? later : today, d > day ? AS_PLANNED : staffAgainstPlan(p, now.staff));
      next ??= played;
    }
    nightWork(ahead, d, d > day ? later : today);
  }
  const working = over ? [] : next?.crews ?? [], hands = today * (over ? 1 : next?.short.maintenance ?? 1);
  const crews = TRADES.flatMap((trade) => Array.from({ length: trade === 'maintenance' ? crewsFrom(hands) : S.crews[trade] }, (_, crew): CrewView =>
    working.find((w) => w.trade === trade && w.crew === crew) ?? { trade, crew, fault: null }));
  const fixed = site.grounds?.restrooms?.fixed;
  const faults = x.faults.map((f): FaultView => {
    const trade = S.faults[f.kind].trade;
    return {
      id: f.id, kind: f.kind, zone: zoneOf(f, fixed), where: f.where, dept: f.kind === 'noshow' ? f.dept : null,
      showed: f.shown ? { day: f.day, hour: f.hour } : null, early: f.known,
      state: !isOpenFault(f) ? 'done' : f.kind === 'noshow' && (x.plan.callIn || x.called.includes(f.id)) ? 'called' : trade === null ? 'alone' : working.some((w) => w.fault === f.id) ? 'working' : 'waiting',
      trade, work: f.work, done: { ...(f.fixed ?? ahead.faults.find((a) => a.id === f.id)!.fixed ?? { day: T.calendar.seasonDays, hour: 0 }) }, cost: f.cost, lately: f.lately, from: f.from, ...(f.overnight ? { overnight: true as const } : {}),
    };
  }).sort((a, b) => (a.showed?.day ?? -1) - (b.showed?.day ?? -1) || (a.showed?.hour ?? 0) - (b.showed?.hour ?? 0) || a.id - b.id);
  const shut = { walk: { price: S.walk.price, from: S.walk.from, can: false, booked: x.spent.walk > 0 }, inspection: { price: S.inspection.perRide * x.rides, can: false, booked: x.inspected } };
  return {
    day, hour: now.hour, faults, crews, weekend, clean: x.clean,
    overtime: { price: S.overtime.price, hours: S.overtime.hours, can: day === 0 && !over && x.plan.crews !== false, booked: x.overtime, paid: x.spent.overtime > 0 },
    callIn: { price: S.callIn, can: over ? [] : x.faults.filter((f) => canCall(x, f.id)).map((f) => f.id) },
    ...shut, spent: x.spent,
  };
}
