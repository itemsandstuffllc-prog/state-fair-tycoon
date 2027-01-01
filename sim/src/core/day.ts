import { TUNABLES as T } from '../tunables.ts';
import { clamp, stream, sum } from './rng.ts';
import type { FoodMarkets } from './vendors.ts';
import type { ParcelEffects } from './policy.ts';
import { buzz, concertOn, showPoints } from './acts.ts';
import type { Tonight } from './acts.ts';
import { dealEffect, showCost, showPull, showTonight } from './events.ts';
import { serveRides } from './lines.ts';
import { hallDay } from './halls.ts';
import { smallChildChoice } from './rides.ts';
import { morningFree, morningLift, themeFor, themeLift } from './themes.ts';
import { butterLift } from './butter.ts';
import { liftHour } from './chairlift.ts';
import { dairyBonus, dairyDayCost, dairyHour } from './dairy.ts';
import { openGrounds } from './grounds.ts';
import type { GroundsNow, GroundsPlan } from './grounds.ts';
import { afterMeals, attendantCost, restroomHour, restroomScore } from './restrooms.ts';
import { seekShade, shadeRelief } from './shade.ts';
import { breakdowns, dryZone, openNow, openingDraw, orderFaults, planOrders, playFaults, maintenancePeople, shareLoss, staffAgainstPlan, weekendPoints } from './shakedown.ts';
import { glassVisits, hallDaySales, paradeSales, paradeToday } from './later.ts';
import { STANDARD, levelOf } from './levels.ts';
import { staysHome } from './overcharge.ts';
import { curfewKeeps, ruleComplaints, teenRules } from './nights.ts';
import type { TeenRules, Watch } from './nights.ts';
import { gameStalls, gamesShare, openStalls, playStalls, stallDays } from './games.ts';
import type { GamesNow } from './games.ts';
import { siteEffects } from './site.ts';
import type { SiteEffects } from './site.ts';
import type { ShowState } from './events.ts';
import type { BalanceSwitches, DayContext, DayResult, ExtrasDay, FairState, FaultLine, FaultOrders, GroundsDay, Incident, IncidentKind, LevelNumbers, Policy, RestroomLine, SatisfactionLine, Shakedown, ThemeCard } from './types.ts';

const S = 4, Z = 6, H = T.calendar.hours, NIGHT = T.calendar.nightStart;
const normalise = (rows: readonly (readonly number[])[]) => rows.map((r) => { const t = sum(r); return r.map((x) => x / t); });
const ARRIVAL = normalise(T.segments.arrival);
const ZONE_DAY = normalise(T.segments.zoneDay);
const ZONE_NIGHT = normalise(T.segments.zoneNight);

/** Share of the hall's crowd who are teens on the original three concert tiers. */
const HALL_TEENS = 0.22;

const capped = (x: number, [slope, cap]: readonly [number, number]) => clamp(x * slope, 0, cap);
export const dayGroup = (dow: number): number => (dow === 4 ? 1 : dow === 5 ? 2 : dow === 6 ? 3 : 0);

/** What guests think the adult gate price should be. */
export function fairGatePrice(state: Pick<FairState, 'novelty'>, p: Policy, offer: number): number {
  const F = T.fairValue;
  const show = showPoints(p);
  return T.prices.adultGate * (1 + F.food * (offer - 1) + F.shows * (show - F.defaultShow) + F.novelty * (state.novelty - 1));
}

export function gatePriceFactor(price: number, fair: number, sensitivity = 1): number {
  const x = price / fair - 1;
  return Math.exp(-sensitivity * (T.demand.gateLinear * x + (x > 0 ? T.demand.gateQuad * x * x : 0)));
}

/** Average paid per visit in each segment as a multiple of the adult gate price. */
export function yieldShare(segment: number): number {
  const P = T.prices, m = P.ticketMix[segment as 0], r = P.reducedShare[segment as 0];
  const list = 1 - r * (1 - P.youthSeniorRatio);
  return m[0] * list + m[1] * P.advanceRatio + m[2] * P.passPerVisitRatio;
}
const YIELD = [0, 1, 2, 3].map(yieldShare);

/** Share of normal arrivals in an hour when a card moves them earlier or later. */
const tilt = (card: ThemeCard | undefined, h: number): number => 1 + ((card?.arrive ?? 0) * (h - H / 2)) / (H / 2);

/** Guests the on-site lots can take in a day. */
function parkingCap(p: Policy, e: ParcelEffects): number {
  const A = T.access, landLost = e.freesVendorLot ? 0 : p.rvHookups;
  return Math.max(0, A.onSiteSpaces + e.spaces + T.rv.spacesPerHookup * (T.rv.hookups - landLost)) * A.turnover * A.guestsPerCar;
}

/** Share of a discount's extra draw that a day has room for. 1 on a quiet day, 0 when the lots would fill anyway. */
export function spareRoom(guests: number, p: Policy, e: ParcelEffects, limits: readonly [number, number] = T.dealDay.crowdedOut): number {
  const [from, to] = limits;
  return clamp((to - (guests * T.access.carShare) / Math.max(1, parkingCap(p, e))) / (to - from), 0, 1);
}

/** Everything a day starts from. Fixed until midnight, and plain data. */
export interface DayInputs {
  policy: Policy; market: FoodMarkets; parcels: ParcelEffects; ctx: DayContext; site: SiteEffects;
  /** What guests think the gate is worth today. */
  fairGate: number;
  /** Visits wanted before anyone tries to park, by segment, and the extra morning ones. */
  want: number[]; morningNew: number[];
  concert: Tonight;
  /** People in the hall, tickets sold, and visits made only for the concert, in all and by segment. */
  hallGuests: number; tickets: number; concertOnly: number; concertSeg: number[];
  /** How strongly a closing show pulls. */
  pull: number;
  /** Row totals that keep the number of visits steady when a card moves arrivals. */
  tiltTotal: number[];
  comfort: number[]; lighting: number[];
  downtime: number; ridePrice: number; cheapRides: number;
  unsupervised: number; chaperoneStay: number;
  /** How far the chaperone rule is enforced tonight, 0 to 1. Below 1 only with `chaperoneNeedsOfficers` on. */
  enforced: number;
  /** Balance switches that act during a day. */
  balance: BalanceSwitches;
  /** Officers by zone at 18:00 under the plan. */
  officers: number[];
  /** How much running each ride stands before it breaks today. Empty while ride lines are off. */
  rideLuck: number[];
  /** Addendum 11: a chaperone rule that begins later than 18:00, and the curfew. Left out when neither is in use. */
  teens?: TeenRules;
  /** Addendum 12: the numbers of the fair's difficulty level. Left out on standard. */
  level?: LevelNumbers;
  /** What the food hall sells today, before it is known who came. Only with a Hometown Showcase. */
  hallSales?: number;
}

/** How guests get in, for a number of park-and-ride lots running all day. */
export interface Access {
  lots: number; people: number[]; mornings: number[]; cars: number; carCap: number;
  shifted: number; turnedAway: number; parkedGuests: number; busRiders: number;
  /** Visits the day would see with no storm. */
  expected: number;
}

/** What has happened so far. This is the part that changes from hour to hour. */
export interface DayNow {
  /** The next hour to play, 0 is 9:00. */
  hour: number;
  // Settings the player can still change.
  officers: number[];
  staff: Record<Department, number>;
  /** Cool rooms opened today, by zone, on top of the planned stations. */
  coolRooms: number[];
  /** Zones the player has closed. */
  shut: boolean[];
  /** Hour the grounds close, and the hour that was announced. A panic changes only the first. */
  closeHour: number; postedClose: number;
  /** Access at the present number of lots, and the day's totals so far blended over any change. */
  access: Access; dayAccess: Access;
  /** Pay and hire owed for changes made today, beyond the plan. */
  extraOfficerHours: number; extraBuses: number; extraCooling: number;
  /** Running each ride has done, and the repair work it still needs. Hours at a normal crew. */
  rideRun: number[]; rideRepair: number[];
  /** Guests in line by [height band][class], as attempts, dollars and purchases at normal prices. */
  rideLine: number[][][];
  rideAttempts: number; rideLost: number[]; rideWaits: number[][]; smallWaits: number[]; rideOutages: number; ridePain: number;
  // Running totals.
  show: ShowState;
  showCrowd: number; exitLoad: number;
  crowd: number[]; litter: number[]; tension: number[]; peakTension: number[]; closed: boolean[]; bySegment: number[];
  food: number[][]; foodHourly: number[][]; backlog: number[][]; foodLost: number[]; hourlyCrowd: number[]; incidents: Incident[];
  rideUnits: number; beer: number; lateTension: number;
  dayPeak: number; dayGap: number; guestHours: number; rides: number; freeEntry: number;
  crowdPain: number; litterPain: number; gateQueue: number; foodQueue: number; relief: number; reliefWeight: number; worstQueue: number;
  indoorHours: number; ridesHourly: number[];
  eveningCrowd: number; eveningUnsup: number; incidentCost: number; incidentRep: number;
  seen: Record<IncidentKind, number>;
  /** Restrooms, the chairlift, the dairy counter and shade so far. Null while every part of Addendum 6 is off. */
  grounds: GroundsNow | null;
  /** Officers, full cover and the most that help, by [zone][night hour]. Only with the `readouts` switch on. */
  coverage?: { officers: number[][]; full: number[][]; useful: number[][] };
  /** Addendum 8 so far: whether the parade has run, and outdoor and indoor food by whether it was sold on its route. */
  extras?: { parade: boolean; routeFood: number; otherFood: number };
  /** Addendum 9: the faults of opening week as they stand, and how things stood at 9:00: what was paid, and what each fault had cost. Only with the `shakedown` switch on. */
  shake?: Shakedown; shakeAt?: { spent: number; cost: number[] };
  /** Addendum 11: who watched the grounds this evening against who was needed, and the mess of last night: hours of work left, and points times guest-hours so far. Only with the `nights` switch on. */
  watch?: Watch; mess?: { left: number; felt: number };
  /** Addendum 14: the plays at every game stall so far. Only with the `games` switch on. */
  games?: GamesNow;
}

/** A day in progress. Plain data: it survives JSON, so a game can save between any two hours. */
export interface DayState { inputs: DayInputs; now: DayNow }

export type Department = 'gate' | 'sanitation' | 'maintenance';

/** What a player may change between hours. Anything left out stays as it was. */
export interface HourChange {
  /** Officers in each zone from now on. They count, and are paid, from 18:00. */
  officers?: number[];
  /** Staff sent from one department to another for the rest of the day. */
  moveStaff?: { from: Department; to: Department; people: number }[];
  /** Park-and-ride lots running from now on. */
  parkAndRide?: number;
  /** Zones that get a cool room now. */
  openCoolRooms?: number[];
  /** Zones to close for the rest of the day. */
  closeZones?: number[];
  /** Close the grounds at this hour index, 14 is 23:00. Only earlier than planned. */
  closeHour?: number;
  /** Chairlift crew at each station from now on: Kiddieland, then the Cardinal Gate. */
  chairliftCrew?: [number, number];
  /** Which faults to fix first, no-shows to pay the call-in bonus for, and overtime tonight. Only with the `shakedown` switch on. */
  faults?: FaultOrders;
}

/** Sorts out parking and buses for a day's demand. */
function getThere(want: readonly number[], morningNew: readonly number[], concertOnly: number, lots: number, p: Policy, e: ParcelEffects): Access {
  const A = T.access, PR = A.parkAndRide;
  const wanted = sum(want) + sum(morningNew);
  const carCap = parkingCap(p, e);
  const lotPower = lots <= 0 ? 0 : 1 + (lots - 1) * PR.secondLotYield;
  const busCap = lots * (PR.riderCapacity + e.busCapacity);
  const hassle = clamp(((wanted + concertOnly) * A.carShare / Math.max(1, carCap) - PR.hassleStart) / (1 - PR.hassleStart), 0, 1);
  const induced = Math.min(busCap, wanted * lotPower * (PR.inducedBase + PR.inducedFull * hassle));
  const cars = (wanted + concertOnly) * A.carShare;
  let shifted = Math.min(busCap - induced, cars * lots * PR.shiftShare * Math.sqrt(p.parkingPrice / T.prices.parking));
  const overflow = Math.max(0, cars - shifted - carCap);
  // Drivers who find the lots full use a bus seat if there is one.
  const rescued = Math.min(overflow, Math.max(0, busCap - induced - shifted));
  shifted += rescued;
  const turnedAway = (overflow - rescued) * (1 - A.retrySpillover);
  const parkedGuests = Math.min(cars - shifted, carCap);
  // Concert ticket holders always get in, so full lots displace ordinary visitors.
  const keep = wanted > 0 ? Math.max(0, wanted - turnedAway) / wanted : 0;
  const busRiders = induced + shifted;
  const people = want.map((x) => x * keep + induced * (x / Math.max(1, wanted)));
  const mornings = morningNew.map((x) => x * keep);
  return { lots, people, mornings, cars, carCap, shifted, turnedAway, parkedGuests, busRiders, expected: sum(people) + sum(mornings) + concertOnly };
}

/** Opens a day at 9:00: demand, tickets, parking and buses are settled, and no hour has been played. */
export function beginDay(state: FairState, p: Policy, market: FoodMarkets, e: ParcelEffects, ctx: DayContext, site: SiteEffects = siteEffects(state, p), shake?: Shakedown, mess = 0): DayState {
  const D = T.demand, W = T.weather, seg = T.segments;
  const weather = ctx.weather, X = site.extras, level = levelOf(state);

  // --- Daily demand ---
  const fair = fairGatePrice(state, p, market.offer);
  const px = p.parkingPrice / T.prices.parking - 1;
  const parkingFactor = Math.exp(-(D.parkingLinear * px + (px > 0 ? D.parkingQuad * px * px : 0)));
  const draw = D.baseDraw * D.dayOfWeek[ctx.dow]! * (ctx.day === 0 ? openingDraw(state) : 1)
    * (ctx.washout ? W.washoutDemand : W.demand[weather])
    * state.reputation * state.novelty
    * Math.max(0.5, 1 + D.iconicPull * (market.iconic - T.vendors.tierCount.iconic)) * market.offer ** D.foodPull
    * (1 + D.marketingPull * Math.log(Math.max(0.05, p.marketing / T.money.marketing)))
    * (state.underConstruction || X?.building ? 1 - D.constructionPenalty : 1)
    * parkingFactor * (1 - ctx.press) * ctx.demandNoise * site.draw * (1 - ctx.shifted) * buzz(state, p)
    * (site.grounds?.butter ? 1 + butterLift(site.grounds.butter, ctx.day) : 1)
    * (X ? X.draw * X.dayDraw[ctx.day]! : 1);
  const want: number[] = [];
  for (let s = 0; s < S; s++) {
    want.push(draw * seg.share[s]! * gatePriceFactor(p.gatePrice, fair, seg.priceSensitivity[s]!) * (state.balance.overcharge ? 1 - staysHome(p.gatePrice, fair, state.reputation, seg.priceSensitivity[s]!, level) : 1) * (s === 3 ? 1 + e.teenPull : 1));
  }
  const deal = dealEffect(p, ctx.day, market.items);
  if (deal) {
    const room = spareRoom(sum(want), p, e);
    for (let s = 0; s < S; s++) want[s]! *= 1 + deal.lift[s]! * room;
  }
  const rules = { balance: state.balance, level }, theme = themeFor(p, ctx.day, rules), card = theme?.card;
  let morning = 0;
  if (theme) {
    const room = spareRoom(sum(want), p, e, T.themes.crowdedOut);
    const lift = themeLift(theme, card!.needsKiddieRides ? smallChildChoice(state.rides) : 1);
    morning = morningLift(theme, room, rules);
    const extra = lift.map((x, s) => want[s]! * x * room);
    for (let s = 0; s < S; s++) want[s]! += extra[s]!;
    if (card!.bring) want[card!.bring.to]! += extra[card!.bring.from]! * card!.bring.per;
  }
  // Free tickets through schools and food banks: some of the people who use them would not have come today.
  if (X?.community === ctx.day) for (let s = 0; s < S; s++) want[s]! += T.later.pledges.community.tickets * T.later.pledges.community.fresh * seg.share[s]!;
  const freeMorning = card?.freeMorning === true;
  const morningNew = freeMorning ? want.map((x) => x * morning) : [0, 0, 0, 0];

  // --- Concert ---
  const concert = concertOn(state, p, ctx), C = T.concerts;
  const seats = C.seats + (e.grandstand ? C.grandstandSeats : 0);
  const hallGuests = Math.min(seats, concert.demand * ctx.concertNoise * Math.sqrt(state.reputation)
    * (e.grandstand ? C.grandstandDraw : 1) * (concert.mix ? 1 : weather === 'storm' ? 0.9 : 1)
    // The smaller crowd of a shakedown Wednesday is smaller in the hall too.
    * (state.balance.shakedown && ctx.day === 0 ? openingDraw(state) : 1));
  // A show that is free with admission sells no tickets. Whoever comes for it pays the gate like anyone else.
  const free = concert.mix !== null && concert.price <= 0;
  const tickets = free ? 0 : hallGuests;
  const concertOnly = tickets * C.ownDraw;
  if (concert.mix) {
    // An act brings its own kind of crowd, and so do the friends who come along.
    const along = hallGuests * C.companions + (free ? hallGuests * T.acts.freeOwnDraw : 0);
    for (let s = 0; s < S; s++) want[s]! += along * concert.mix[s]!;
  } else {
    const mainDraw = sum(want);
    for (let s = 0; s < S; s++) want[s]! *= 1 + (tickets * C.companions) / Math.max(1, mainDraw);
  }
  const access = getThere(want, morningNew, concertOnly, p.parkAndRide[ctx.day]!, p, e);
  const concertSeg = concert.mix ? concert.mix.map((x) => concertOnly * x) : [0, concertOnly * (1 - HALL_TEENS), 0, concertOnly * HALL_TEENS];

  // A card can move arrivals earlier or later without changing how many come.
  const tiltTotal = ARRIVAL.map((row) => sum(row.map((x, h) => x * tilt(card, h))));
  const ridePrice = rideSpendAt(p.wristband);
  let unsupervised = seg.unsupervisedEvening;
  let chaperoneStay = 1, enforced = 1;
  if (card?.calm) unsupervised *= 1 - card.calm.teens;
  if (p.lateActivity) unsupervised *= 1 - T.tension.activityTeens;
  if (p.chaperone) {
    // Somebody has to stand at the gate and ask. This is about groups with no adult, and nothing else about them.
    const onDuty = sum(p.security.night) * p.security.byDay[dayGroup(ctx.dow)]!;
    if (state.balance.chaperoneNeedsOfficers) enforced = clamp(onDuty / Math.max(1, (T.balance.chaperoneOfficers * sum(want)) / 100_000), 0, 1);
    const cut = T.policies.chaperoneCut * enforced;
    const gone = unsupervised * cut * (1 - T.policies.chaperoneConverted);
    chaperoneStay = 1 - gone;
    unsupervised = (unsupervised * (1 - cut)) / chaperoneStay;
  }
  const teens = state.balance.nights ? teenRules(p, sum(want), sum(p.security.night) * p.security.byDay[dayGroup(ctx.dow)]!, state.balance.chaperoneNeedsOfficers, 1 - (card?.calm?.teens ?? 0)) : null;
  // Teens who cannot stay for the show buy fewer tickets for it.
  const kept = teens ? 1 - (concert.mix ? concert.mix[3]! : HALL_TEENS) * (1 - teens.tickets) : 1;
  if (teens) concertSeg[3]! *= teens.tickets;
  const show = showTonight(p, ctx);
  const officers = p.security.night.map((n) => n * p.security.byDay[dayGroup(ctx.dow)]!);
  const zeros = (n: number) => Array<number>(n).fill(0);
  const none = () => Array<boolean>(Z).fill(false);
  return {
    inputs: {
      policy: p, market, parcels: e, ctx, site, fairGate: fair, want, morningNew, concert, hallGuests: hallGuests * kept, tickets: tickets * kept, concertOnly: concertOnly * kept, concertSeg,
      // A cancelled show is called off during the evening, so it has already held some people back.
      pull: show === 'none' ? 0 : showPull(p) * (show === 'cancelled' ? T.show.cancelShare : 1),
      tiltTotal,
      comfort: T.zones.comfort.map((c, z) => (z === 2 ? c + e.midwayComfort : c) * site.comfort * (X ? X.comfort[z]! : 1) + (X && z === T.later.showcase.zone && (weather === 'rain' || weather === 'storm') ? X.shelter : 0)),
      lighting: T.zones.lighting.map((l) => Math.min(1, l + (p.lights ? T.tension.lightsUpgrade : 0))),
      downtime: clamp(T.midway.baseDowntime + T.midway.wearDowntime * state.wear, 0, 0.6) * breakdowns(shake, ctx.day) * level.breakdowns,
      ridePrice, cheapRides: card?.rides ? rideSpendAt(p.wristband * card.rides.price) / ridePrice : 1,
      unsupervised, chaperoneStay, enforced, balance: state.balance, officers,
      rideLuck: breakdownLuck(state, site, ctx.day),
      ...(teens ? { teens } : {}),
      ...(level === STANDARD ? {} : { level }),
      ...(X?.hall ? { hallSales: hallDaySales(X.hall.fineSales, access.expected * (W.demand.fine / (ctx.washout ? W.washoutDemand : W.demand[weather])), weather) } : {}),
    },
    now: {
      hour: 0, officers: [...officers], staff: { ...p.staff }, coolRooms: zeros(Z), shut: none(), closeHour: p.closeHour, postedClose: p.closeHour,
      access, dayAccess: { ...access }, extraOfficerHours: 0, extraBuses: 0, extraCooling: 0,
      rideRun: zeros(site.lines?.rides.length ?? 0), rideRepair: zeros(site.lines?.rides.length ?? 0), rideLine: noLines(),
      rideAttempts: 0, rideLost: zeros(3), rideWaits: [zeros(H), zeros(H), zeros(H)], smallWaits: zeros(H), rideOutages: 0, ridePain: 0,
      show, showCrowd: 0, exitLoad: 0,
      crowd: zeros(S), litter: Array<number>(Z).fill(0.1), tension: zeros(Z), peakTension: zeros(Z), closed: none(), bySegment: zeros(S),
      food: [zeros(3), zeros(3)], foodHourly: [zeros(H), zeros(H), zeros(H)], backlog: [zeros(3), zeros(3)], foodLost: zeros(3), hourlyCrowd: zeros(H), incidents: [],
      rideUnits: 0, beer: 0, lateTension: 0, dayPeak: 0, dayGap: 0, guestHours: 0, rides: 0, freeEntry: 0,
      crowdPain: 0, litterPain: 0, gateQueue: 0, foodQueue: 0, relief: 0, reliefWeight: 0, worstQueue: 0, indoorHours: 0, ridesHourly: zeros(H),
      eveningCrowd: 0, eveningUnsup: 0, incidentCost: 0, incidentRep: 0, seen: { vandalism: 0, brawl: 0, panic: 0 },
      grounds: site.grounds ? openGrounds(site.grounds, p, ctx.day) : null,
      ...(state.balance.readouts ? { coverage: { officers: nightTable(), full: nightTable(), useful: nightTable() } } : {}),
      ...(X ? { extras: { parade: false, routeFood: 0, otherFood: 0 } } : {}),
      ...(state.balance.games ? { games: openStalls(gameStalls(state)) } : {}),
      ...(state.balance.nights ? { watch: { need: zeros(Z), have: zeros(Z) }, mess: { left: mess, felt: 0 } } : {}),
      // What was paid before the gates opened is no cost of the day.
      ...(shake ? { shake, shakeAt: { spent: sum(Object.values(shake.spent)), cost: shake.faults.map((f) => f.cost) } } : {}),
    },
  };
}

const nightTable = (): number[][] => Array.from({ length: Z }, () => Array<number>(H - NIGHT).fill(0));

/** Nobody in line: attempts, dollars and purchases by [height band][class]. */
const noLines = (): number[][][] => [0, 1, 2].map(() => [0, 1, 2].map(() => [0, 0, 0]));

/** Its own random stream, one draw a ride, so that ride lines never disturb the rest of the day's luck. */
function breakdownLuck(state: FairState, site: SiteEffects, day: number): number[] {
  const r = stream(state.seed, 'breakdown', state.year, day);
  return (site.lines?.rides ?? []).map(() => -Math.log(1 - r()));
}

/** True once every hour has been played. */
export const dayOver = (day: DayState): boolean => day.now.hour >= H;

/** Plays one hour and returns the day an hour later. The day passed in is left alone, so it can be kept as a save. */
export function advanceHour(day: DayState, change?: HourChange): DayState {
  if (dayOver(day)) throw new Error('every hour of this day has been played');
  const next: DayState = { inputs: day.inputs, now: structuredClone(day.now) };
  if (change) applyChange(next, change);
  playHour(next);
  return next;
}

/** Plays one whole day. Pure: the same inputs always give the same result. */
export function simulateDay(state: FairState, p: Policy, market: FoodMarkets, e: ParcelEffects, ctx: DayContext, site: SiteEffects = siteEffects(state, p)): DayResult {
  return finishDay(playThrough(beginDay(state, p, market, e, ctx, site)));
}

/** Plays every hour that is left with no changes: the same steps as advanceHour, on one private copy. */
export function playThrough(day: DayState): DayState {
  const own: DayState = { inputs: day.inputs, now: structuredClone(day.now) };
  while (!dayOver(own)) playHour(own);
  return own;
}

/**
 * Addendum 14: a show that was to go up after the grounds have closed is called off, whatever closed them. An earlier closing hour set by the player has
 * always done so. The other ways do so with the `games` switch on, because older tables have such nights: a crowd that has to be sent home, and every zone
 * closed, by the player, by fights or by the two together. Fights alone leave the grounds open, but with every zone closed there is nowhere to stand and watch.
 */
function callOff({ inputs, now }: DayState): void {
  if (inputs.balance.games && now.show === 'on' && now.hour <= T.show.hour && (now.closeHour <= T.show.hour || now.closed.every(Boolean))) now.show = 'cancelled';
}

/** Carries out the player's orders at the top of an hour. */
function applyChange({ inputs, now }: DayState, c: HourChange): void {
  const { policy: p, parcels: e, site } = inputs, M = T.midday, h = now.hour;
  if (c.officers) {
    if (c.officers.length !== Z || c.officers.some((n) => !(n >= 0))) throw new Error('officers needs a number of zero or more for each zone');
    now.officers = [...c.officers];
  }
  for (const { from, to, people } of c.moveStaff ?? []) {
    const moved = clamp(people, 0, now.staff[from] * T.staff[from] * site.staff);
    if (from === to || moved <= 0) continue;
    now.staff[from] -= moved / (T.staff[from] * site.staff);
    now.staff[to] += moved / (T.staff[to] * site.staff);
  }
  if (c.parkAndRide !== undefined && c.parkAndRide !== now.access.lots) {
    const next = getThere(inputs.want, inputs.morningNew, inputs.concertOnly, Math.max(0, Math.round(c.parkAndRide)), p, e);
    // Only the guests still to come are affected.
    const guests = sum(inputs.want);
    const left = guests > 0 ? sum(inputs.want.map((x, s) => x * sum(ARRIVAL[s]!.slice(h)))) / guests : 0;
    const from = now.access, total = now.dayAccess;
    for (const k of ['cars', 'shifted', 'turnedAway', 'parkedGuests', 'busRiders', 'expected'] as const) total[k] += left * (next[k] - from[k]);
    now.extraBuses += ((next.lots - from.lots) * T.access.parkAndRide.lotCost * (1 - e.busDiscount) * (H - h)) / H;
    now.access = next;
  }
  for (const z of c.openCoolRooms ?? []) {
    now.coolRooms[z]!++;
    now.extraCooling += (stationCost(inputs.balance) * (H - h)) / H;
  }
  for (const z of c.closeZones ?? []) {
    if (now.closed[z]) { now.shut[z] = true; continue; }
    now.closed[z] = true;
    now.shut[z] = true;
    // Some of the zone's guests take the hint and go home. The rest move to the zones still open.
    const pref = h >= NIGHT ? ZONE_NIGHT : ZONE_DAY;
    for (let s = 0; s < S; s++) now.crowd[s]! *= 1 - pref[s]![z]! * M.closeLeave;
  }
  if (c.closeHour !== undefined && c.closeHour < now.closeHour) {
    now.closeHour = Math.max(h, Math.round(c.closeHour));
    now.postedClose = Math.min(now.postedClose, now.closeHour);
    if (now.show === 'on' && now.closeHour <= T.show.hour) now.show = 'cancelled';
  }
  if (c.chairliftCrew) {
    if (c.chairliftCrew.length !== 2 || c.chairliftCrew.some((n) => !(n >= 0))) throw new Error('chairliftCrew needs a number of zero or more for each station');
    if (now.grounds?.chairlift) now.grounds.chairlift.crew = [...c.chairliftCrew];
  }
  if (c.faults && now.shake) orderFaults(now.shake, c.faults);
  if (now.shut.every(Boolean)) now.closeHour = h;
  callOff({ inputs, now });
}

/** Plays the next hour in place. */
function playHour({ inputs, now }: DayState): void {
  const W = T.weather, SH = T.show, seg = T.segments;
  const { policy: p, market, parcels: e, ctx, site, concertSeg, pull, comfort, lighting, downtime, ridePrice, cheapRides, chaperoneStay, teens } = inputs;
  const turnedOff = 1 - T.policies.chaperoneFamilyDrop * inputs.enforced;
  const { crowd, litter, tension, peakTension, closed, bySegment, food, foodHourly, backlog, foodLost, hourlyCrowd, incidents, ridesHourly, seen, officers, show } = now;
  const { people, mornings } = now.access;
  const extra = now.grounds, X = site.extras;
  const h = now.hour++;
  // With an hour of their own the rules about teens take the place of the chaperone rule from 18:00.
  const oldRule = p.chaperone && !teens, unsupervised = teens ? teens.unsupervised[h < teens.chaperone ? 0 : 1]! * (h < teens.curfew ? teens.event : 1) : inputs.unsupervised;
  if (now.shake) planOrders(now.shake, ctx.day, h);
  if (h >= now.closeHour) { crowd.fill(0); for (const f of now.shake?.faults ?? []) f.lately = 0; return; }
  // Addendum 9: what is not ready this hour. Undefined with the switch off.
  const faults = now.shake && playFaults(now.shake, ctx.day, h, maintenancePeople(now.staff.maintenance, site.staff), staffAgainstPlan(p, now.staff));
  const plan = faults?.water.length ? withoutWater(site.grounds, faults.water) : site.grounds;
  const shutStands = faults ? Math.min(1, faults.stands / Math.max(1, now.shake!.stands)) : 0, shutRides = faults ? Math.min(1, faults.rides / Math.max(1, now.shake!.rides)) : 0;
  const weather = ctx.weather, hot = weather === 'hot';
  const deal = dealEffect(p, ctx.day, market.items);
  const parade = paradeToday(X, ctx, now.closeHour), passing = parade?.hour === h, R = T.later.parade;
  if (passing) now.extras!.parade = true;
  const card = themeFor(p, ctx.day, inputs)?.card, freeMorning = card?.freeMorning === true;
  const zone = Array<number>(Z).fill(0), teenZone = Array<number>(Z).fill(0), needZone = Array<number>(Z).fill(0);
  const stationsOn = !p.coolingHotDaysOnly || hot;
  const served = inputs.balance.coolingCapacity ? T.balance.cooling.guestsPerStation : T.cooling.guestsPerStation;
  const coolingAt = (z: number, guests: number) => coolingRelief((stationsOn ? p.cooling[z]! : 0) + now.coolRooms[z]! + (X ? X.stations[z]! : 0), guests, served);
  const gateCapacity = T.staff.gatePerHour * site.staff * now.staff.gate * (p.bagChecks ? 1 - T.staff.bagCheckSlowdown : 1) * (X ? X.service * X.staff : 1) * (faults ? faults.short.gate : 1);
  const litterStart = now.staff.sanitation * site.staff * (X ? X.staff : 1) * (faults ? faults.short.sanitation : 1) * (now.mess && now.mess.left > 0 ? 1 - T.nights.mess.cleaners : 1);
  const beerNow = card?.beer ?? 1;
  const night = h >= NIGHT;
  const stormNow = h >= ctx.stormFrom && h < ctx.stormTo;
  if (h === NIGHT && oldRule) {
    crowd[3]! *= chaperoneStay;
    crowd[0]! *= turnedOff;
  }
  if (teens) for (const s of [0, 3]) crowd[s]! *= teens.goHome[s === 0 ? 0 : 1]![h] ?? 1;

  // Arrivals
  let arriving = 0;
  if (!stormNow) {
    const heatShift = hot ? (h >= 2 && h < 8 ? W.hotMiddayArrivals : 1 + (1 - W.hotMiddayArrivals) * 1.25) : 1;
    for (let s = 0; s < S; s++) {
      let a = people[s]! * ARRIVAL[s]![h]! * heatShift;
      if (card?.arrive) a *= tilt(card, h) / inputs.tiltTotal[s]!;
      if (freeMorning) {
        if (h < T.promotions.freeMorningHours) {
          a += (people[s]! * T.promotions.freeMorningShift + mornings[s]!) / T.promotions.freeMorningHours;
          now.freeEntry += a * morningFree(card);
        } else a *= 1 - T.promotions.freeMorningShift;
      }
      if (parade && parade.early > 0 && (s === 0 || s === 2)) {
        // A morning parade brings them earlier. It does not bring more of them.
        const before = sum(ARRIVAL[s]!.slice(0, 3));
        a *= h < 3 ? 1 + parade.early : 1 - (parade.early * before) / (1 - before);
      }
      if (night && s === 3 && oldRule) a *= chaperoneStay;
      if (night && s === 0 && oldRule) a *= turnedOff;
      if (teens && (s === 0 || s === 3)) a *= teens.come[s === 0 ? 0 : 1]![h]!;
      if (pull > 0 && h >= SH.arrivalsFrom) a *= 1 + SH.arrivals[ctx.dow === 4 || ctx.dow === 5 ? 1 : 0]! * pull;
      if (h >= 7 && h <= 10) a += (concertSeg[s]! / 4) * (teens && s === 3 ? curfewKeeps(teens, h) : 1);
      crowd[s]! += a;
      bySegment[s]! += a;
      arriving += a;
    }
  } else if (h === ctx.stormFrom) {
    // Guests with a roof over them have no need to run for the car.
    const dry = X && X.shelter > 0 ? 1 - Math.min(1, X.shelter / Math.max(1, W.stormLeave * sum(crowd))) : 1;
    for (let s = 0; s < S; s++) crowd[s]! *= 1 - W.stormLeave * dry;
  }
  const total = crowd[0]! + crowd[1]! + crowd[2]! + crowd[3]!;
  hourlyCrowd[h] = total;
  now.guestHours += total;
  if (now.mess && now.mess.left > 0) {
    const M = T.nights.mess;
    now.mess.felt += M.points * Math.ceil(now.mess.left / M.hours) * total;
    now.mess.left = Math.max(0, now.mess.left - now.staff.sanitation);
  }
  if (!night) {
    now.dayPeak = Math.max(now.dayPeak, total);
    now.dayGap = 1 - Math.min(1, p.security.dayOfficers / Math.max(1, (now.dayPeak / 1000) * T.security.dayNeedPerThousand));
  }
  // An empty gate counts as one guest an hour, so an hour with no arrivals has no line and a busy one has the worst line there is.
  let lineAtGate = Math.max(0, arriving / Math.max(1, gateCapacity) - T.staff.gateNeed);
  if (faults && faults.readers > 0) {
    // With its card readers down a gate works at half speed, so it has twice the crowd to get through for its crew.
    const slow = Math.min(1, faults.readers / T.shakedown.gates);
    lineAtGate = (1 - slow) * lineAtGate + slow * Math.max(0, (2 * arriving) / Math.max(1, gateCapacity) - T.staff.gateNeed);
    // Nobody can pay by card there, and some guests get in without paying.
    const free = Math.min(arriving, faults.readers * T.shakedown.unpaid);
    now.freeEntry += free;
    shareLoss(now.shake!, faults.active, 'readers', free * meanGate(p, card, now.bySegment) * (X?.community === ctx.day ? 0 : 1));
  }
  now.gateQueue += lineAtGate * arriving;

  // Where everyone is
  zone.fill(0); teenZone.fill(0);
  const pref = night ? ZONE_NIGHT : ZONE_DAY;
  const hallPull = night ? (inputs.concert.show > 0 ? 1.4 : 0.5) : 1;
  const barnsOpen = h < T.calendar.exhibitsClose ? 1 : 0.1;
  for (let s = 0; s < S; s++) {
    const row = pref[s]!;
    const norm = 1 + row[5]! * (hallPull - 1) + row[4]! * (barnsOpen - 1);
    for (let z = 0; z < Z; z++) {
      const n = (crowd[s]! * row[z]! * (z === 5 ? hallPull : z === 4 ? barnsOpen : 1)) / norm;
      zone[z]! += n;
      if (s === 3) teenZone[z] = n;
      needZone[z]! += n * T.restrooms.visitsPerHour[s as 0];
    }
  }
  // Addendum 14: the same guests by [segment][zone], for the game stalls and for nothing else.
  const who = now.games ? pref.map((row, s) => { const norm = 1 + row[5]! * (hallPull - 1) + row[4]! * (barnsOpen - 1); return row.map((x, z) => (crowd[s]! * x * (z === 5 ? hallPull : z === 4 ? barnsOpen : 1)) / norm); }) : [];
  let shift = stormNow ? 0.6 : W.indoorShift[weather];
  if (hot && !(h >= W.hotShiftHours[0] && h < W.hotShiftHours[1])) shift = 0;
  if (shift > 0) {
    const barnShare = h < T.calendar.exhibitsClose ? 0.75 : 0.15;
    for (let z = 0; z < 4; z++) {
      const moved = zone[z]! * shift;
      const teens = teenZone[z]! * shift;
      const needs = needZone[z]! * shift;
      needZone[z]! -= needs; needZone[4]! += needs * barnShare; needZone[5]! += needs * (1 - barnShare);
      zone[z]! -= moved; teenZone[z]! -= teens;
      zone[4]! += moved * barnShare; zone[5]! += moved * (1 - barnShare);
      teenZone[4]! += teens * barnShare; teenZone[5]! += teens * (1 - barnShare);
      for (const w of who) { const m = w[z]! * shift; w[z]! -= m; w[4]! += m * barnShare; w[5]! += m * (1 - barnShare); }
    }
  }

  if (show === 'on' && h === SH.hour) {
    now.showCrowd = total;
    const [a, b] = SH.viewing;
    for (let z = 0; z < 4; z++) {
      if (z === a || z === b) continue;
      for (const zs of [zone, teenZone, needZone, ...who]) {
        const moved = zs[z]! * SH.gather;
        zs[z]! -= moved;
        zs[a]! += moved / 2;
        zs[b]! += moved / 2;
      }
    }
  } else if (show === 'cancelled' && h === SH.hour) now.showCrowd = total;
  // Guests of a zone the player closed spread over the zones still open.
  const openGuests = now.shut.some(Boolean) ? sum(zone.filter((_, z) => !now.shut[z])) : 0;
  if (openGuests > 0) {
    const part = zone.map((n, z) => (now.shut[z] ? 0 : n / openGuests));
    for (const zs of [zone, teenZone, needZone, ...who]) {
      const moved = sum(zs.filter((_, z) => now.shut[z]));
      for (let z = 0; z < Z; z++) zs[z] = now.shut[z] ? 0 : zs[z]! + moved * part[z]!;
    }
  }
  const indoorNow = total > 0 ? zone[4]! / total : 0;
  now.indoorHours += zone[4]!;

  // In the heat of the day some guests rest in the shade, where they need no room on the paths and spend little.
  const heatNow = hot && h >= W.hotShiftHours[0] && h < W.hotShiftHours[1];
  const resting = Array<number>(Z).fill(0);
  if (plan?.shade && heatNow && !stormNow) {
    const before = [...zone];
    // A closed zone has nobody in it and takes nobody in.
    const open = plan.shade.places.map((n, z) => (now.shut[z] ? 0 : n));
    seekShade({ value: plan.shade.value, places: open }, zone).forEach((n, z) => { resting[z] = n; });
    for (let z = 0; z < 4; z++) if (before[z]! > 0) needZone[z]! *= zone[z]! / before[z]!;
  }
  /** Guests in a zone who are not buying because they are resting. */
  const idle = resting.map((n) => n * (1 - T.shade.restSpend)), awake = total > 0 ? 1 - sum(idle) / total : 1;

  // Crowding, litter, relief from heat
  let hourRelief = 0;
  // While a parade passes, some guests from everywhere stand along its route, and the walkway there is slow.
  const watchers = passing ? R.watchers * (total - zone[R.zone]!) : 0;
  for (let z = 0; z < Z; z++) {
    const density = !passing ? (zone[z]! - resting[z]!) / comfort[z]!
      : z === R.zone ? (zone[z]! - resting[z]! + watchers) / (comfort[z]! * (1 - R.slow)) : (zone[z]! * (1 - R.watchers) - resting[z]!) / comfort[z]!;
    now.crowdPain += Math.max(0, density - 1) * zone[z]!;
    litter[z] = clamp(litter[z]! + T.staff.littering * density - T.staff.cleaning * litterStart, 0, 1);
    now.litterPain += litter[z]! * zone[z]!;
    if (hot && zone[z]! > 0) {
      const cooled = coolingAt(z, zone[z]!);
      hourRelief += zone[z]! * cooled;
      if (resting[z]! > 0) hourRelief += resting[z]! * shadeRelief(plan!.shade!, z, cooled);
    }
  }
  if (total > 0) hourRelief /= total;
  now.relief += hourRelief * total; now.reliefWeight += total;

  // Food: demand by side and category, served up to kitchen capacity, the rest queues or walks off
  const watching = show === 'on' && h === SH.hour ? SH.showSpend : 1;
  const spendingOpen = !stormNow, beerBefore = now.beer;
  // The dairy counter serves the people at the butter display. A low price there takes sales from the drink stands indoors.
  const news = plan?.butter && plan.butter.lift > 0 ? butterLift(plan.butter, ctx.day) / T.butter.lift : 0;
  const dairyTaken = plan?.dairy && extra?.dairy && !closed[4] ? dairyHour(plan.dairy, extra.dairy, crowd, h, weather, news, h + 1 < now.closeHour) : 0;
  let outdoorFood = 0;
  const foodAt = shutStands > 0 ? food.map((r) => [...r]) : null;
  for (let sd = 0; sd < 2; sd++) {
    for (let c = 0; c < 3; c++) {
      let wantFood = 0, onRoute = 0;
      for (let z = sd === 0 ? 0 : 4; z < (sd === 0 ? 4 : 6); z++) {
        if (closed[z] || zone[z]! <= 0) continue;
        // Zones differ by who is in them; crowd mix is close enough to site-wide for spending.
        const free = c === 0 && hot ? 1 - T.cooling.drinkLoss * (coolingAt(z, zone[z]!) / T.cooling.maxRelief) : 1;
        const here = (zone[z]! - idle[z]!) * T.zones.foodAppeal[z]! * free * paradeSales(parade, z, h);
        wantFood += here;
        if (z === R.zone) onRoute = here;
      }
      if (total <= 0) { backlog[sd]![c] = 0; continue; }
      let appetite = 0;
      for (let s = 0; s < S; s++) appetite += crowd[s]! * seg.foodPerHour[s as 0][c as 0 | 1 | 2];
      const serving = night && h < p.beerCutoff;
      // Beer is a share of evening drink sales. A card can raise it, and evening food with it.
      const dry = (c === 0 && h >= p.beerCutoff ? 1 - T.tension.beerShare : 1)
        * (c === 0 && serving ? 1 + T.tension.beerShare * (beerNow - 1) : 1) * (night ? card?.eveningFood ?? 1 : 1);
      let demand = wantFood * (appetite / total) * T.appetite[c as 0 | 1 | 2][h]! * W.foodMood[weather][c as 0 | 1 | 2]
        * market.spend[sd]![c]! * market.offer ** T.vendors.offerToSpend * (sd === 0 && !spendingOpen ? 0 : 1) * dry * watching * (deal ? deal.items * deal.sale : 1) + backlog[sd]![c]!;
      if (shutStands > 0) demand *= 1 - T.shakedown.lost * shutStands;
      if (dairyTaken > 0 && sd === 1 && c === 0) demand = Math.max(0, demand - dairyTaken);
      const cap = market.capacity[sd]![c]! * (sd === 0 && !spendingOpen ? 0 : 1) * (deal ? deal.capacity : 1) * (X ? X.service : 1) * (shutStands > 0 ? 1 - shutStands : 1);
      const served = Math.min(demand, cap);
      const over = demand - served;
      backlog[sd]![c] = h + 1 < now.closeHour ? over * T.vendors.queuePatience : 0;
      foodLost[c]! += over - backlog[sd]![c]!;
      food[sd]![c]! += served;
      if (sd === 0) outdoorFood += served;
      if (now.extras) {
        const route = wantFood > 0 ? (served * onRoute) / wantFood : 0;
        now.extras.routeFood += route; now.extras.otherFood += served - route;
      }
      foodHourly[c]![h]! += served;
      if (c === 0 && serving) now.beer += (served * T.tension.beerShare * beerNow) / (1 + T.tension.beerShare * (beerNow - 1));
      if (cap > 0) {
        now.foodQueue += (over / cap) * served;
        if (c === 1) now.worstQueue = Math.max(now.worstQueue, (over / cap) * 60);
      }
    }
  }

  if (shutStands > 0) {
    // What the stands would have sold on top, as the fair's share of it.
    let sold = 0;
    for (let sd = 0; sd < 2; sd++) for (let c = 0; c < 3; c++) sold += (food[sd]![c]! - foodAt![sd]![c]!) * market.blendedRate[sd]![c]!;
    shareLoss(now.shake!, faults!.active, 'stands', sold * unspent(shutStands));
  }

  // Rides
  const running = site.lines ? runRepairs(inputs, now, faults ? faults.short.maintenance : 1) : [];
  if (shutRides > 0) shutSome(running, faults!.rides);
  if (!stormNow && !closed[2]) {
    let r = 0;
    const outside = 1 - shift;
    let units = 0;
    const wants: [number, number][] = [];
    for (let s = 0; s < S; s++) {
      let spend = crowd[s]! * seg.ridesPerHour[s]! * site.rides[s]! * awake;
      if (shutRides > 0) spend *= 1 - T.shakedown.lost * shutRides;
      if (card?.quietRides && h < card.quietRides.to) spend *= 1 - T.rides.taste[s as 0][0] * (1 - card.quietRides.spend);
      const cheap = card?.rides !== undefined && h >= card.rides.from && h < card.rides.to && card.rides.segments.includes(s);
      const paid = cheap ? spend * cheapRides : spend;
      const bought = (cheap ? (spend * cheapRides) / card.rides!.price : spend) / (p.wristband > 0 ? p.wristband / T.prices.wristband : 1);
      r += paid;
      units += bought;
      wants.push([paid, bought]);
    }
    if (!site.lines) {
      now.rideUnits += r > 0 ? units * (1 + e.rideBoost) * ridePrice * (1 - downtime) * W.rideMood[weather] * (shift > 0 && !hot ? Math.sqrt(outside) : 1) : 0;
      ridesHourly[h] = r * (1 + e.rideBoost) * ridePrice * (1 - downtime) * W.rideMood[weather] * (shift > 0 && !hot ? Math.sqrt(outside) : 1) * watching;
    } else {
      const scale = (1 + e.rideBoost) * ridePrice * (1 - downtime) * W.rideMood[weather] * (shift > 0 && !hot ? Math.sqrt(outside) : 1) * watching;
      const served = serveRides(site.lines, wants.map(([paid, bought]) => [paid * scale, bought * scale]), now.rideLine, running, 1 + e.rideBoost, h + 1 < now.closeHour);
      now.rideLine = served.line;
      now.rideAttempts += served.attempts;
      now.ridePain += served.pain;
      now.rideUnits += served.units;
      ridesHourly[h] = served.dollars;
      served.lost.forEach((x, k) => { now.rideLost[k]! += x; });
      served.waits.forEach((x, k) => { now.rideWaits[k]![h] = x; });
      now.smallWaits[h] = served.smallWait;
    }
    now.rides += ridesHourly[h]!;
    if (shutRides > 0) shareLoss(now.shake!, faults!.active, 'rides', ridesHourly[h]! * T.midway.fairShare * unspent(shutRides));
  } else if (site.lines) {
    // A storm or a closed Midway breaks up the lines.
    for (const band of now.rideLine) band.forEach((q, k) => { now.rideLost[k]! += q[1]!; });
    now.rideLine = noLines();
  }

  // The game stalls. Who rests in the shade does not play, and while a closing show is on people play as much less as they ride less.
  if (now.games) {
    const free = zone.map((n, z) => { const all = sum(who.map((w) => w[z]!)); return all > 0 ? (n - idle[z]!) / all : 0; });
    playStalls(now.games, h, who.map((w) => w.map((n, z) => n * free[z]!)), closed, stormNow, weather, watching);
  }

  // The chairlift, apart from the carnival and its wristband
  if (plan?.chairlift && extra?.chairlift && h < T.chairlift.lastHour) {
    const stopped = stormNow || T.chairlift.stations.some((z) => closed[z]);
    now.ridePain += liftHour(plan.chairlift, extra.chairlift, total, h, weather, stopped, h + 1 < Math.min(now.closeHour, T.chairlift.lastHour));
  }

  // What resting costs the stands and rides, against everyone else outdoors in the same hour
  if (extra?.shade && sum(resting) > 0) {
    const weigh = (n: (z: number) => number) => sum([0, 1, 2, 3].map((z) => (closed[z] ? 0 : n(z) * T.zones.foodAppeal[z as 0])));
    const rest = sum(resting), still = T.shade.restSpend, all = weigh((z) => zone[z]! - idle[z]!), outside = sum(zone.slice(0, 4));
    const food = all > 0 ? (outdoorFood * still * weigh((z) => resting[z]!)) / all : 0, ride = (ridesHourly[h]! * still * rest) / (total * awake);
    const allRides = (ridesHourly[h]! * (outside - rest * (1 - still))) / (total * awake);
    extra.shade.restHours += rest; extra.shade.restSpend += food + ride;
    extra.shade.otherHours += outside - rest; extra.shade.otherSpend += outdoorFood - food + allRides - ride;
  }

  // Restrooms: more visits after meals and with beer in the evening
  if (plan?.restrooms && extra?.restrooms && total > 0) {
    const meals = afterMeals(h), beerVisits = (now.beer - beerBefore) * T.restrooms.beerVisits, all = sum(needZone);
    const need = needZone.map((n) => n * meals + (all > 0 ? (beerVisits * n) / all : 0));
    const home = restroomHour(plan.restrooms, extra.restrooms, need, h, p.attendants[ctx.day] ?? 0, h + 1 < now.closeHour);
    const stay = 1 - Math.min(1, home / total);
    for (let s = 0; s < S; s++) crowd[s]! *= stay;
  }

  // Night tension
  if (night) {
    now.extraOfficerHours += sum(officers) - sum(inputs.officers);
    // Addendum 11: how well each zone was watched, hour by hour. More officers than it needs do not make up for an hour with too few.
    if (now.watch) for (let z = 0; z < Z; z++) {
      const need = (zone[z]! / 1000) * T.security.needPerThousand;
      now.watch.need[z]! += need / (H - NIGHT); now.watch.have[z]! += Math.min(need, officers[z]!) / (H - NIGHT);
    }
    now.eveningCrowd += total / (H - NIGHT);
    now.eveningUnsup += (crowd[3]! * unsupervised) / (H - NIGHT);
    if (h === NIGHT) {
      const dayMood = roughMood(now.crowdPain / Math.max(1, now.guestHours), now.litterPain / Math.max(1, now.guestHours), now.foodQueue / Math.max(1, sum(food[0]!)));
      for (let z = 0; z < Z; z++) {
        tension[z] = T.tension.start + (hot ? T.tension.heatCarry * (1 - hourRelief) : 0) + now.dayGap * T.security.dayGapTension + Math.max(0, 65 - dayMood) * T.tension.moodCarry;
      }
    }
    if (!stormNow) {
      const K = T.tension, { unrest } = inputs.level ?? STANDARD;
      for (let z = 0; z < Z; z++) {
        if (closed[z]) { tension[z] = Math.min(tension[z]!, T.incidents.coolTo); continue; }
        const density = zone[z]! / comfort[z]!;
        const need = Math.max(1, (zone[z]! / 1000) * T.security.needPerThousand);
        const coverage = officers[z]! / need;
        if (now.coverage && zone[z]! > 0) {
          now.coverage.officers[z]![h - NIGHT] = officers[z]!;
          now.coverage.full[z]![h - NIGHT] = Math.ceil(need);
          now.coverage.useful[z]![h - NIGHT] = Math.ceil(need * K.officersMax);
        }
        const rise = K.teen * ((teenZone[z]! * unsupervised) / comfort[z]!) * ctx.teenMood[z]!
          + K.crowd * Math.max(0, density - K.crowdStart)
          + (K.litter * litter[z]! + K.dark * (h >= 12 ? 1 - lighting[z]! : 0) + (h >= 11 && h < p.beerCutoff ? K.beer * beerNow : 0)
            + K.queue * Math.min(1, now.foodQueue / Math.max(1, sum(food[0]!)) * 10)) * Math.min(1.5, density)
          + (h >= SH.pressureFrom ? (card?.latePressure ?? 0) * Math.min(1.5, density) : 0)
          + (show === 'on' && h >= SH.pressureFrom ? SH.pressure * showPull(p) * Math.min(1.5, density) : 0);
        // A staffed evening program or something to watch slows all of it, whoever is there.
        const up = (X ? rise * X.pressure[z]! : rise) * unrest;
        const down = (passing && z === R.zone ? parade.ease : 0) + K.calm + K.officers * Math.min(K.officersMax, coverage) + (p.cameras ? K.cameras : 0) + (card?.calm?.presence ?? 0);
        tension[z] = clamp(tension[z]! + up - down, 0, 100);
        peakTension[z] = Math.max(peakTension[z]!, tension[z]!);
        if (h >= SH.pressureFrom) now.lateTension += tension[z]! / (Z * (H - SH.pressureFrom));
        if (tension[z]! < K.red || coverage >= 1) continue;
        const I = T.incidents, rolls = ctx.rolls[h - NIGHT]!;
        const heat = I.atRed + ((1 - I.atRed) * (tension[z]! - K.red)) / (100 - K.red);
        if (rolls[z]! >= I.hourly * heat * (1 - coverage)) continue;
        const calmMix = p.bagChecks ? I.bagCheckSerious : 1;
        const mixRoll = rolls[6 + z]!;
        const panicShare = I.mix.panic * calmMix, brawlShare = I.mix.brawl * calmMix;
        const kind: IncidentKind = mixRoll < panicShare ? 'panic' : mixRoll < panicShare + brawlShare ? 'brawl' : 'vandalism';
        const cost = kind === 'panic' ? I.panicRefund : kind === 'brawl' ? I.brawlRefund
          : I.vandalismCost[0] + rolls[12 + z]! * (I.vandalismCost[1] - I.vandalismCost[0]);
        incidents.push({ day: ctx.day, hour: h, zone: z, kind, cost });
        now.incidentCost += cost;
        now.incidentRep += kind === 'panic' ? I.panicReputation : kind === 'brawl' ? I.brawlReputation : I.vandalismReputation;
        seen[kind]++;
        tension[z] = I.coolTo;
        if (kind === 'brawl') {
          closed[z] = true;
          const gone = (zone[z]! * I.brawlLeave) / Math.max(1, total);
          for (let s = 0; s < S; s++) crowd[s]! *= 1 - gone;
          callOff({ inputs, now });
        } else if (kind === 'panic') { now.closeHour = h + 1; callOff({ inputs, now }); }
      }
    }
  }

  if (show === 'on' && h === SH.hour) now.exitLoad = total;

  // Departures
  const waiting = pull > 0 && h >= SH.stayFrom && h < SH.hour ? 1 - SH.stay * pull : 1;
  for (let s = 0; s < S; s++) {
    if (extra && heatNow) extra.heatExits += (crowd[s]! / seg.stay[s]!) * W.heatExit * seg.heatWeight[s]! * (1 - hourRelief);
    const rate = (1 / (seg.stay[s]! + (X && s === 0 ? X.familyStay : 0))) * (parade && s === 0 && h >= parade.lingerFrom && h < parade.hour ? parade.linger : 1) * (heatNow ? 1 + W.heatExit * seg.heatWeight[s]! * (1 - hourRelief) : 1)
      * (s === 0 && night ? 1 + (card?.leaveEarly ?? 0) : 1);
    crowd[s]! *= Math.max(0, 1 - rate * (1 + (site.hall.leave - 1) * indoorNow) * waiting);
  }
}

/**
 * Rides that have run long enough break down, and mechanics work on the broken ones. A broken ride takes nobody until it is fixed.
 * Returns the share of this hour each ride runs.
 */
function runRepairs(inputs: DayInputs, now: DayNow, there: number): number[] {
  const L = T.lines, crew = now.staff.maintenance * there;
  return inputs.rideLuck.map((limit, i) => {
    const run = now.rideRun[i]!;
    // The chance matches the downtime that the Midway's wear already implies.
    now.rideRun[i] = run + (inputs.downtime * inputs.site.lines!.rides[i]!.frail) / L.repairHours;
    if (run < limit && now.rideRun[i]! >= limit) now.rideRepair[i] = L.repairHours;
    const work = now.rideRepair[i]!;
    if (work <= 0) return 1;
    const out = crew > 0 ? Math.min(1, work / crew) : 1;
    now.rideRepair[i] = Math.max(0, work - crew);
    now.rideOutages += out;
    return 1 - out;
  });
}

/** What a head pays at the gate on average, after discounts, given who has come so far. */
function meanGate(p: Policy, card: ThemeCard | undefined, came: readonly number[]): number {
  let paid = 0, heads = 0;
  for (let s = 0; s < S; s++) { const pays = card ? card.pays[s]! : 1; if (pays === 0) continue; paid += came[s]! * YIELD[s]! * p.gatePrice * pays; heads += came[s]!; }
  return heads > 0 ? paid / heads : 0;
}
/** What guests did not spend for each dollar that they did, with this share of the rides or stands shut. */
const unspent = (shut: number): number => { const lost = Math.min(0.95, T.shakedown.lost * shut); return lost / (1 - lost); };

/** Takes rides out of service for the hour, spread evenly over the lineup so that no one class carries it all. */
function shutSome(running: number[], rides: number): void {
  const n = Math.min(running.length, Math.max(1, Math.round(rides)));
  for (let i = 0; i < n; i++) running[Math.floor(((i + 0.5) * running.length) / n)] = 0;
}

/** The grounds with some restroom buildings shut. Each entry picks one of the buildings that are open. */
function withoutWater(plan: GroundsPlan | null, shut: readonly number[]): GroundsPlan | null {
  if (!plan?.restrooms) return plan;
  const each = T.restrooms.fixtures * T.restrooms.visitsPerFixture, fixed = [...plan.restrooms.fixed];
  for (const where of shut) {
    const z = dryZone(plan.restrooms.fixed, where);
    fixed[z] = Math.max(0, fixed[z]! - each);
  }
  return { ...plan, restrooms: { ...plan.restrooms, fixed } };
}

/** Closes the books on a day whose hours have all been played. */
export function finishDay({ inputs, now }: DayState): DayResult {
  if (now.hour < H) throw new Error(`the day is not over: ${H - now.hour} hours left`);
  const W = T.weather, A = T.access, PR = A.parkAndRide, seg = T.segments, SH = T.show;
  const { policy: p, market, parcels: e, ctx, site, fairGate: fair, tickets, concertOnly, concertSeg, pull, downtime, officers, concert, hallGuests } = inputs;
  const {
    bySegment, foodLost, hourlyCrowd, incidents, ridesHourly, seen, peakTension, show, showCrowd, exitLoad, rideUnits, beer, lateTension,
    dayGap, closeHour, guestHours, freeEntry, crowdPain, litterPain, gateQueue, foodQueue, relief, reliefWeight, worstQueue, indoorHours,
    eveningCrowd, incidentCost, incidentRep,
  } = now;
  const X = site.extras;
  const { cars, shifted, carCap, turnedAway, parkedGuests, busRiders, expected } = now.dayAccess;
  const weather = ctx.weather, hot = weather === 'hot';
  const lots = p.parkAndRide[ctx.day]!, px = p.parkingPrice / T.prices.parking - 1;
  const deal = dealEffect(p, ctx.day, market.items), theme = themeFor(p, ctx.day, inputs), card = theme?.card;
  const stationsOn = !p.coolingHotDaysOnly || hot;

  // --- Money for the day ---
  const visitors = sum(bySegment);
  const reached = visitors / Math.max(1, expected); // storms cut arrivals
  const overlap = Math.min(tickets - concertOnly, visitors);
  let gate = 0, paying = 0;
  for (let s = 0; s < S; s++) {
    const concertPeople = concertSeg[s]! * reached;
    const n = Math.max(0, bySegment[s]! - concertPeople);
    const pays = card ? card.pays[s]! : 1;
    if (pays === 0) continue;
    gate += n * YIELD[s]! * p.gatePrice * pays;
    paying += n;
  }
  // Ticket holders who were coming anyway, and free-morning entries, do not pay at the gate.
  const meanYield = paying > 0 ? gate / paying : 0;
  gate = Math.max(0, gate - meanYield * Math.min(paying, overlap * reached + freeEntry));
  // On the community day the gate is given away.
  const forgone = X?.community === ctx.day ? gate : 0;
  gate -= forgone;
  const parking = (parkedGuests / A.guestsPerCar) * reached * A.paidCarShare * p.parkingPrice;
  const concertRevenue = tickets * concert.price;
  // The food hall. Part of what it sells would have been bought at another stand.
  const outside = sum(now.food[0]!) + sum(now.food[1]!), open = now.hourlyCrowd.some((n) => n > 0);
  const hallSales = X?.hall && open ? inputs.hallSales! : 0, hallTaken = Math.min(outside, hallSales * T.later.showcase.taken);
  const left = (rows: number[][]) => (hallTaken > 0 ? rows.map((r) => r.map((x) => x * (1 - hallTaken / outside))) : rows);
  const food = left(now.food), foodHourly = left(now.foodHourly);
  const foodTotal = sum(food[0]!) + sum(food[1]!);
  const foodItems = foodTotal / (T.dealDay.itemPrice * (deal ? deal.sale : 1));
  const nightShow = showCost(p, show);
  let foodCommission = 0;
  for (let sd = 0; sd < 2; sd++) for (let c = 0; c < 3; c++) foodCommission += food[sd]![c]! * market.blendedRate[sd]![c]!;
  // The fair's own stands keep every dollar and pay for stock and labor.
  const O = T.ownStands;
  const ownSales = sum(market.ownShare.map((x, c) => x * food[0]![c]!));
  const ownCost = market.ownStands > 0 ? (O.stock * ownSales) / Math.max(O.minPrice, p.ownStandPrice) + O.laborPerDay * market.ownStands : 0;
  let extras: ExtrasDay | undefined;
  if (X) {
    const visits = X.glass ? glassVisits(X.glass.fee, bySegment) : 0, kept = outside > 0 ? 1 - hallTaken / outside : 1;
    extras = {
      parade: now.extras!.parade, paradeCost: X.parade?.days.includes(ctx.day) ? T.later.parade.cost : 0,
      routeFood: now.extras!.routeFood * kept, otherFood: now.extras!.otherFood * kept,
      glassVisits: visits, glassSales: visits * (X.glass?.fee ?? 0), hallSales, hallCommission: hallSales * (X.hall?.rate ?? 0), hallTaken, air: X.hall?.air ?? 0,
      rideSales: X.rideSales * visitors, forgone,
    };
  }
  const games = now.games && stallDays(now.games);
  // Some of what guests spend on the fair's own rides would have gone to the carnival.
  const rides = extras ? Math.max(0, now.rides - T.later.rides.taken * extras.rideSales) : now.rides;
  const rainGear = visitors * W.rainGearPerHead[weather];
  const nightHours = Math.max(0, Math.min(H, closeHour) - NIGHT);
  const securityCost = T.security.hourlyRate * (p.security.dayOfficers * NIGHT + sum(officers) * nightHours + now.extraOfficerHours);
  const busCost = lots * PR.lotCost * (1 - e.busDiscount) + now.extraBuses;
  const stations = sum(p.cooling);
  const coolingCost = (stationsOn ? stations * stationCost(inputs.balance) : 0) + now.extraCooling;
  const activityCost = p.lateActivity ? T.policies.activityCostPerNight : 0;
  const meanRelief = reliefWeight > 0 ? relief / reliefWeight : 0;
  const heatEvents = hot ? (T.cooling.illnessPer100k * visitors) / 100_000 * (1 - meanRelief) * (card?.heatRisk ?? 1) : 0;
  const heatCost = heatEvents * T.cooling.illnessCost;
  const variableCost = visitors * (T.money.utilitiesPerGuest + T.money.sanitationPerGuest);

  // --- Satisfaction ---
  const Q = T.satisfaction, gh = Math.max(1, guestHours);
  const mixOf = (w: readonly number[]) => visitors > 0 ? sum(bySegment.map((n, s) => n * w[s]!)) / visitors : 1;
  const eveningGuests = eveningCrowd * 2;
  const C = T.policies.complaints;
  const complaints = (eveningGuests / 10_000)
    * ((p.bagChecks ? C.bagChecks : 0) + (inputs.teens ? ruleComplaints(p) : p.chaperone ? C.chaperone : 0) + (H - now.postedClose) * C.earlyClose)
    + (show === 'on' && p.show !== 'none' ? SH.noise[p.show] : 0);
  const litterMean = litterPain / gh;
  const plan = site.grounds, extra = now.grounds;
  const restroomPay = plan?.restrooms ? attendantCost(plan.restrooms, p.attendants[ctx.day] ?? 0) : 0;
  const lines: Record<SatisfactionLine, number> & Partial<Record<RestroomLine | FaultLine, number>> = {
    start: Q.start,
    landmarks: Q.landmarks * site.landmarks - site.clutter,
    shows: capped(concert.show, Q.shows),
    food: clamp(Q.food[0] + Q.food[1] * (market.offer - 1), 0, Q.food[2] * site.foodCap),
    clean: capped(1 - 2.5 * litterMean, Q.clean),
    fineDay: weather === 'fine' ? Q.fineDay : 0,
    extras: e.satisfaction + (theme ? theme.goodwill : 0),
    crowding: -capped((crowdPain / gh) * mixOf(seg.crowdWeight), Q.crowding),
    gateQueue: -capped((gateQueue / Math.max(1, visitors)) * mixOf(seg.queueWeight), Q.gateQueue),
    foodQueue: -capped((foodQueue / Math.max(1, foodTotal)) * mixOf(seg.queueWeight), Q.foodQueue),
    litter: -capped(litterMean, Q.litter) - (now.mess ? now.mess.felt / gh : 0),
    heat: hot ? -Math.min(Q.heat[1], Q.heat[0] * mixOf(seg.heatWeight) * (1 - meanRelief) + heatEvents * T.cooling.illnessSatisfaction) : 0,
    price: -capped(Math.max(0, p.gatePrice / fair - 1) * mixOf(seg.priceWeight), Q.price),
    menuPrice: clamp(-(market.priceIndex - 1) * Q.menuPrice[0], -Q.menuPrice[1], Q.menuPriceBonusCap),
    parkingPrice: -capped(px, Q.parkingPrice),
    fullLots: -capped((cars - shifted) / Math.max(1, carCap) - Q.fullLotsStart, Q.fullLots),
    rides: -capped(downtime, Q.rides),
    patrols: -dayGap * T.security.dayGapSatisfaction,
    incidents: -Math.min(Q.incidents.cap, seen.vandalism * Q.incidents.vandalism + seen.brawl * Q.incidents.brawl + seen.panic * Q.incidents.panic),
    busRide: visitors > 0 ? -(busRiders / visitors) * PR.satisfactionToll : 0,
    complaints: -complaints * T.policies.complaintToSatisfaction,
    shabby: -site.shabby,
    halls: (site.hall.booths ? hallDay(site.hall.booths, bySegment, weather) : site.hall.perIndoor) * (indoorHours / gh),
    ownStands: site.ownStands,
    dealDay: deal ? deal.taste : 0,
    rideQueue: -capped((now.ridePain / Math.max(1, visitors)) * mixOf(seg.queueWeight), T.lines.satisfaction),
    show: show === 'none' ? 0 : show === 'on' ? capped(showCrowd / Math.max(1, visitors), SH.bonus) * pull : -SH.letdown * (showCrowd / Math.max(1, visitors)),
    exitQueue: -capped(Math.max(0, exitLoad / (SH.exitBase + SH.exitCrew * p.exitStaff) - 1), SH.exitQueue),
    familyRides: visitors > 0 ? -site.familyRides * (bySegment[0]! / visitors) : 0,
  };
  if (plan?.startsAt) lines.start += plan.startsAt;
  if (plan?.butter) lines.landmarks += plan.butter.points;
  if (plan?.dairy) lines.ownStands += dairyBonus(plan.dairy);
  if (extra?.restrooms) {
    const score = restroomScore(extra.restrooms, visitors, mixOf(T.restrooms.weight));
    lines.restroomLines = score.lines;
    lines.restroomCondition = score.condition;
  }
  if (X) {
    lines.extras += X.points + (extras!.parade ? T.later.parade.times[X.parade!.time].satisfaction : 0);
    lines.halls += X.barnPoints * (indoorHours / gh);
  }
  if (now.shake && weekendPoints(now.shake, ctx.day) !== 0) lines.faults = weekendPoints(now.shake, ctx.day);
  // No negative zeros, which JSON would lose.
  for (const k of Object.keys(lines) as SatisfactionLine[]) lines[k] += 0;
  const satisfaction = clamp(sum(Object.values(lines)), 0, 100);

  // Call-in bonuses, agency workers and portable units paid for today. Overtime comes after the gates close.
  const calledIn = now.shake ? sum(Object.values(now.shake.spent)) - now.shakeAt!.spent : 0;
  const contribution = gate + parking + foodCommission + rides * T.midway.fairShare + concertRevenue + rainGear * W.rainGearShare
    - concert.cost - busCost - securityCost - coolingCost - activityCost - variableCost - heatCost - incidentCost + ownSales - ownCost - nightShow - (card?.cost ?? 0)
    + (extra?.chairlift ? extra.chairlift.sales - extra.chairlift.crewCost : 0) + (plan?.dairy && extra?.dairy ? extra.dairy.sales - dairyDayCost(plan.dairy, extra.dairy.sales) : 0) - restroomPay
    + (extras ? extras.hallCommission + extras.glassSales + extras.rideSales - extras.paradeCost - extras.air : 0) - calledIn + (games ? gamesShare(games) : 0);
  const r = extra?.restrooms, l = extra?.chairlift, k = extra?.dairy, sh = extra?.shade;
  const grounds: GroundsDay | null = extra ? {
    heatExits: extra.heatExits,
    restrooms: r ? {
      visits: r.visits, waits: r.waits, leftEarly: r.leftEarly, condition: r.inBuildings > 0 ? 1 - r.dirt / r.inBuildings : 1,
      portableShare: r.inPortables / Math.max(1, r.inBuildings + r.inPortables), attendantCost: restroomPay,
    } : null,
    chairlift: l ? { rides: l.rides, tickets: l.tickets, sales: l.sales, lost: l.lost, waits: l.waits, crewCost: l.crewCost } : null,
    dairy: plan?.dairy && k ? { sales: k.sales, cost: dairyDayCost(plan.dairy, k.sales), taken: k.taken } : null,
    shade: sh ? { restHours: sh.restHours, restSpend: sh.restHours > 0 ? sh.restSpend / sh.restHours : 0, otherSpend: sh.otherHours > 0 ? sh.otherSpend / sh.otherHours : 0 } : null,
  } : null;

  return {
    day: ctx.day, dow: ctx.dow, weather, visitors, bySegment, turnedAway, capUsed: (cars - shifted) / Math.max(1, carCap),
    guestHours, hourlyCrowd, eveningCrowd, eveningUnsupervised: now.eveningUnsup, satisfaction, satisfactionLines: lines,
    food, foodHourly, foodLost, mealQueueMinutes: worstQueue, foodItems, rides, ridesHourly, rideUnits,
    rideAttempts: now.rideAttempts, rideLost: now.rideLost, rideWaits: now.rideWaits, smallWaits: now.smallWaits, rideOutages: now.rideOutages, beer, lateTension, themeCost: card?.cost ?? 0, rainGear, gate, parking,
    concertTickets: tickets, concertRevenue, concertCost: concert.cost, hallGuests, busCost, busRiders, securityCost, coolingCost, activityCost,
    variableCost, heatEvents, heatCost, incidents, incidentCost, incidentReputation: incidentRep, peakTension, complaints,
    contribution, foodCommission, ownSales, ownCost, indoorShare: indoorHours / gh, show, showCost: nightShow,
    ...(grounds ? { grounds } : {}),
    ...(extras ? { extras } : {}),
    ...(games ? { games } : {}),
    ...(now.shake ? { shakedown: { shown: now.shake.faults.filter((f) => f.shown).length, fixed: now.shake.faults.filter((f) => f.fixed).length, open: openNow(now.shake), cost: calledIn, faults: now.shake.faults.filter((f) => f.shown).map((f) => ({ id: f.id, kind: f.kind, cost: f.cost - (now.shakeAt!.cost[now.shake!.faults.indexOf(f)] ?? 0) })) } } : {}),
    ...(now.coverage ? { coverage: { ...now.coverage, day: { officers: p.security.dayOfficers, useful: Math.ceil((now.dayPeak / 1000) * T.security.dayNeedPerThousand) } } } : {}),
  };
}

/** Ride spending at a wristband price, against the $38 default. */
function rideSpendAt(wristband: number): number {
  const x = wristband / T.prices.wristband - 1;
  return (1 + x) * Math.exp(-(T.prices.wristbandLinear * x + T.prices.wristbandQuad * x * Math.abs(x)));
}

/** One cooling station for a day. With `coolingCapacity` on it needs people too. */
const stationCost = (on: BalanceSwitches): number => T.cooling.dailyCost + (on.coolingCapacity ? T.balance.cooling.staff * T.staff.wage * T.staff.hoursPerDay : 0);

/** Share of the heat penalty removed in a zone with this many stations and cool rooms. */
function coolingRelief(n: number, guests: number, served: number): number {
  return n <= 0 ? 0 : T.cooling.maxRelief * Math.min(1, (n * served) / Math.max(1, guests));
}

/** Rough score at 18:00, enough to carry a bad day into the night. */
function roughMood(crowding: number, litter: number, queues: number): number {
  return 72 - Math.min(12, crowding * 30) - Math.min(8, litter * 11) - Math.min(8, queues * 30);
}
