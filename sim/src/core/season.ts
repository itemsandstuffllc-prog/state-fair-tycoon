import { TUNABLES as T } from '../tunables.ts';
import { depositsPaid } from './acts.ts';
import { stream, sum } from './rng.ts';
import { seasonContexts } from './context.ts';
import { beginDay, dayOver, fairGatePrice, finishDay, playThrough, spareRoom } from './day.ts';
import type { DayInputs, DayState } from './day.ts';
import { smallChildChoice } from './rides.ts';
import { cardRules, shiftedVisits } from './themes.ts';
import { parcelEffects } from './policy.ts';
import { TIERS, foodMarkets, hookupsRented, meanQuality, settle } from './vendors.ts';
import { isDealDay } from './events.ts';
import { todaysGrounds } from './grounds.ts';
import { hallRent } from './halls.ts';
import { butterCost } from './butter.ts';
import { portableRent } from './restrooms.ts';
import { laterBooks } from './later.ts';
import { addDamage, atNight, atOpening, maintenancePeople, openShakedown, openingDraw } from './shakedown.ts';
import { STANDARD, levelOf } from './levels.ts';
import { overCharge } from './overcharge.ts';
import { gamesShare, stallSeason, stayShut } from './games.ts';
import { afterClosing, coverOf, curfewName, curfewQuiet, nightChances, openNights, ruleCosts, shortZones } from './nights.ts';
import type { FairNights } from './nights.ts';
import { siteEffects } from './site.ts';
import type { SiteEffects } from './site.ts';
import type { ParcelEffects } from './policy.ts';
import type { FoodMarkets } from './vendors.ts';
import { sponsorIncome } from './sponsors.ts';
import type { CostLines, DayContext, DayResult, FairState, NightFind, Policy, SeasonResult, Shakedown } from './types.ts';

/** A season under way. Plain data, like DayState, so a game can save between days. */
export interface SeasonState {
  contexts: DayContext[]; summer: string;
  market: FoodMarkets; dealMarket: FoodMarkets; parcels: ParcelEffects; site: SiteEffects;
  /** Share of each day's draw that moves to discount days. */
  moved: number[];
  accident: boolean; accidentDay: number;
  /** Share of tomorrow's demand lost to bad press. */
  press: number;
  days: DayResult[];
  /** The faults of opening week. Left out while `balance.shakedown` is off. */
  shake?: Shakedown;
  /** What the nights need to know, and mess that nobody has cleared yet. Left out while `balance.nights` is off. */
  nights?: FairNights;
}

/** Opens a season: markets, weather and the season's luck are settled, and no day has been played. */
export function beginSeason(state: FairState, p: Policy, forced?: DayContext[]): SeasonState {
  const drawn = seasonContexts(state.seed, state.year);
  const contexts = forced ?? drawn.days;
  const market = foodMarkets(state, p);
  // The passing trade on a deal day favors smaller stands, so those days split sales differently.
  const dealMarket = p.dealDays.length > 0 ? foodMarkets(state, p, true) : market;
  const e = parcelEffects(state);
  const site = siteEffects(state, p);

  // A serious ride accident is rare. It shuts the midway the next day and scars the fair's name.
  const luck = stream(state.seed, 'accident', state.year);
  const accident = luck() < T.midway.accidentPerSeason * (1 + T.midway.accidentWearFactor * Math.max(0, state.wear - T.midway.startWear));
  const accidentDay = Math.floor(luck() * contexts.length);

  // Part of a discount day's crowd would have come on another day.
  const weights = contexts.map((c) => T.demand.dayOfWeek[c.dow]! * (c.day === 0 ? openingDraw(state) : 1));
  const usual = T.demand.baseDraw * state.reputation * state.novelty * site.draw;
  const moved = p.calendar.some((c) => c !== null)
    ? shiftedVisits(p, weights, smallChildChoice(state.rides), (d) => spareRoom(usual * weights[d]!, p, e, T.themes.crowdedOut), cardRules(state)) : weights.map(() => 0);
  if (state.balance.shakedown && T.shakedown.crowd.back > 0) {
    const more = T.shakedown.crowd.back * comingBack(state, contexts[0]!, (s, c) => beginDay(s, p, isDealDay(p, 0) ? dealMarket : market, e, c, site)) / sum(weights.slice(1));
    for (let d = 1; d < moved.length; d++) moved[d]! -= more;
  }
  return { contexts, summer: drawn.summer, market, dealMarket, parcels: e, site, moved, accident, accidentDay, press: 0, days: [], ...(state.balance.shakedown ? { shake: openShakedown(state, p) } : {}), ...(state.balance.nights ? { nights: openNights(state) } : {}) };
}

/**
 * Addendum 9: everybody who would have come on today's opening day and stays away from the smaller one, in days of an ordinary weight of 1.
 * They come later, spread over the other days as those days usually draw. People who would have come only for the concert are in it, and come as
 * ordinary guests: the hall's tickets for that night stay unsold. Counted in ordinary weather, so the days they come on bring their own.
 */
function comingBack(state: FairState, opening: DayContext, open: (state: FairState, ctx: DayContext) => DayState): number {
  const plain: DayContext = { ...opening, weather: 'normal', washout: false, demandNoise: 1, concertNoise: 1, press: 0, shifted: 0 }, balance = { ...state.balance };
  delete balance.shakedown;
  const small = open(state, plain).inputs, usual = open({ ...state, balance }, plain).inputs, C = T.concerts;
  const visits = (d: DayInputs) => sum(d.want) + d.concertOnly, lost = visits(usual) - visits(small);
  // The hall's crowd brings its own friends. What is left of the difference is the ordinary crowd, which gives the visits in a day of weight 1.
  const each = usual.tickets > 0 ? C.ownDraw + C.companions : C.companions + T.acts.freeOwnDraw;
  const crowd = lost - (usual.hallGuests - small.hallGuests) * each, weight = (T.demand.openingDay - openingDraw(state)) * T.demand.dayOfWeek[opening.dow]!;
  return crowd > 0 ? (lost * weight) / crowd : 0;
}

/** Opens the next day of a season at 9:00. Step it with advanceHour, then hand it to closeDay. */
export function openDay(state: FairState, p: Policy, season: SeasonState): DayState {
  const c = season.contexts[season.days.length];
  if (!c) throw new Error('every day of this season has been played');
  const ctx = { ...c, press: season.press, shifted: season.moved[c.day] ?? 0 };
  return beginDay(state, p, isDealDay(p, c.day) ? season.dealMarket : season.market, season.parcels, ctx, season.site, season.shake && atOpening(season.shake, c.day), season.nights?.mess);
}

/** Books a finished day, its night and what the morning finds, and carries its press into the next one. Returns the season a day later. `found` can set what a night brings, for a test. */
export function closeDay(season: SeasonState, day: DayState, found?: (day: number) => NightFind[]): SeasonState {
  if (!dayOver(day)) throw new Error('play every hour before closing the day');
  const { accident, accidentDay } = season;
  let d = finishDay(day);
  if (accident && d.day === accidentDay + 1) d = { ...d, contribution: d.contribution - d.rides * T.midway.fairShare, rides: 0, rideUnits: 0, ridesHourly: d.ridesHourly.map(() => 0), rideAttempts: 0, rideLost: [0, 0, 0], rideWaits: d.rideWaits.map((r) => r.map(() => 0)), smallWaits: d.smallWaits.map(() => 0), satisfaction: d.satisfaction - d.satisfactionLines.rideQueue, satisfactionLines: { ...d.satisfactionLines, rideQueue: 0 } };
  // The stalls are the carnival's too, and stay shut on the day its rides do.
  if (accident && d.day === accidentDay + 1 && d.games) d = { ...d, contribution: d.contribution - gamesShare(d.games), games: stayShut(d.games) };
  let press = season.press * T.demand.pressDecay;
  for (const i of d.incidents) press += i.kind === 'brawl' ? T.incidents.brawlPress : i.kind === 'panic' ? T.incidents.panicPress : 0;
  if (accident && d.day === accidentDay) press += T.midway.accidentReputation;
  const level = day.inputs.level ?? STANDARD;
  const evening = day.now.watch && season.nights ? { ...day.now.watch, peak: day.now.peakTension, quiet: curfewQuiet(day.inputs.teens, day.now.closeHour) } : null;
  let nights = season.nights, finds: NightFind[] = [];
  if (nights && evening) {
    finds = found ? found(d.day) : afterClosing(nights, d.day, evening, day.inputs.policy, level);
    d = { ...d, contribution: d.contribution - sum(finds.map((f) => f.cost)), overnight: { chance: 1 - nightChances(evening, day.inputs.policy, level).reduce((none, c) => none * (1 - c), 1), cover: coverOf(evening), short: shortZones(evening), finds } };
    nights = { ...nights, mess: day.now.mess!.left + T.nights.mess.hours * finds.filter((f) => f.kind === 'mess').length };
  }
  const later = nights ? { nights } : {};
  if (!day.now.shake) return { ...season, ...later, press: Math.min(0.4, press), days: [...season.days, d] };
  // The night after: overtime on the first one, and whatever is open may set off another.
  let shake = atNight(day.now.shake, d.day, maintenancePeople(day.now.staff.maintenance, day.inputs.site.staff), level);
  const paid = shake.spent.overtime - day.now.shake.spent.overtime;
  if (paid > 0) d = { ...d, contribution: d.contribution - paid, shakedown: { ...d.shakedown!, cost: d.shakedown!.cost + paid } };
  // The last morning finds the fair closed, so nothing waits for a crew.
  if (nights && finds.length > 0 && d.day + 1 < season.contexts.length) shake = addDamage(shake, finds, d.day + 1, nights.restrooms, level);
  return { ...season, ...later, press: Math.min(0.4, press), days: [...season.days, d], shake };
}

/** Plays the 12 days and settles the books. Does not change the state. */
export function simulateSeason(state: FairState, p: Policy, forced?: DayContext[]): SeasonResult {
  let season = beginSeason(state, p, forced);
  while (season.days.length < season.contexts.length) season = closeDay(season, playThrough(openDay(state, p, season)));
  return finishSeason(state, p, season);
}

/** Settles the books once every day has been played. */
export function finishSeason(state: FairState, p: Policy, season: SeasonState): SeasonResult {
  const { days, market, parcels: e, site, accident, shake } = season;
  if (days.length < season.contexts.length) throw new Error('the season is not over');
  const M = T.money;
  const total = (f: (d: DayResult) => number) => sum(days.map(f));
  const visitors = total((d) => d.visitors);
  const foodSpend = total((d) => sum(d.food[0]!) + sum(d.food[1]!));
  const rideSpend = total((d) => d.rides);
  const settlements = settle(state, p, days);
  const deposits = depositsPaid(state, p);
  const usedHookups = hookupsRented(state, p);

  const worth = fairGatePrice(state, p, market.offer), over = state.balance.overcharge ? overCharge(p.gatePrice, worth, levelOf(state)) : 0;
  const extras = laterBooks(state, p, days);
  const finds = days.flatMap((d) => (d.overnight?.finds ?? []).map((f) => ({ day: d.day, ...f }))), nights = season.nights ? { nights: new Set(finds.map((f) => f.day)).size, cost: sum(finds.map((f) => f.cost)), finds } : null;
  const games = state.balance.games ? stallSeason(days) : null;
  const revenue: SeasonResult['revenue'] = {
    gate: total((d) => d.gate),
    parking: total((d) => d.parking),
    foodCommission: sum(settlements.map((s) => s.commission)),
    // Outdoor merchandise thins out on a neglected site. Indoor rent follows the booths let.
    boothRent: (M.outdoorBooths * M.outdoorBoothFeet * M.outdoorRentPerFoot * site.trade
      + (state.live ? hallRent(state.booths, p.boothRent) : M.indoorBooths * M.indoorRent)) * Math.min(1.05, state.reputation),
    rainGear: total((d) => d.rainGear) * T.weather.rainGearShare,
    midwayShare: rideSpend * T.midway.fairShare,
    concerts: total((d) => d.concertRevenue),
    sponsorship: state.live ? sponsorIncome(state.deals) : M.sponsorship * (1 + M.sponsorshipRepWeight * (state.reputation - 1)),
    rentals: M.rentals * site.rentals,
    camping: e.camping * Math.min(1.1, state.reputation),
    rvFees: usedHookups * p.rvFee,
    ownStands: total((d) => d.ownSales),
    chairlift: total((d) => d.grounds?.chairlift?.sales ?? 0),
    dairy: total((d) => d.grounds?.dairy?.sales ?? 0),
    ...(extras ? { extras: sum(Object.values(extras.income)) } : {}),
    ...(games ? { games: gamesShare(games) } : {}),
  };
  const seasonHours = T.staff.wage * T.staff.hoursPerDay * T.calendar.seasonDays;
  const P = T.policies;
  const costs: CostLines = {
    wages: site.staff * seasonHours * (T.staff.gate * p.staff.gate + T.staff.sanitation * p.staff.sanitation + T.staff.maintenance * p.staff.maintenance + T.staff.other)
      // Today's fair has always had its restroom attendants among these, and with the rule of Addendum 16 they have a line of their own.
      - (todaysGrounds(state) ? T.todaysGrounds.onPayroll * seasonHours : 0),
    security: total((d) => d.securityCost) + T.security.fixed * site.cost,
    sanitation: M.sanitationFixed * site.cost + visitors * M.sanitationPerGuest,
    entertainment: M.freeStages * site.cost + total((d) => d.concertCost) + deposits.lost,
    buses: total((d) => d.busCost),
    utilities: M.utilitiesFixed * site.cost + visitors * M.utilitiesPerGuest,
    marketing: p.marketing,
    insurance: M.insurance * site.cost,
    overhead: M.overhead * site.cost,
    premiums: M.premiums * site.cost,
    cooling: total((d) => d.coolingCost) + sum(p.cooling) * T.cooling.setup,
    policies: (p.bagChecks ? P.bagCheckCost : 0) + (p.cameras ? P.cameraCost : 0) + (p.lights ? P.lightsCost : 0)
      + (nights ? ruleCosts(p) : p.chaperone ? P.chaperoneGateCost : 0) + total((d) => d.activityCost),
    incidents: total((d) => d.incidentCost + d.heatCost) + (accident ? T.midway.accidentCost : 0) + (nights?.cost ?? 0),
    parcelUpkeep: e.upkeep,
    ownStands: total((d) => d.ownCost) + market.ownStands * T.ownStands.setup,
    show: total((d) => d.showCost),
    themes: total((d) => d.themeCost),
    restrooms: state.parts.restrooms ? total((d) => d.grounds?.restrooms?.attendantCost ?? 0) + portableRent(p) : 0,
    chairlift: total((d) => d.grounds?.chairlift?.crewCost ?? 0),
    butter: state.parts.butter ? butterCost(state.butterAge) : 0,
    dairy: site.grounds?.dairy ? total((d) => d.grounds?.dairy?.cost ?? 0) + T.ownStands.setup : 0,
    carnival: state.live && state.balance.carnivalGuarantee ? T.balance.carnival.guarantee[state.carnival as 0] : 0,
    ...(extras ? { extras: sum(Object.values(extras.costs)) } : {}),
    ...(shake ? { shakedown: sum(Object.values(shake.spent)) } : {}),
  };
  const totalRevenue = sum(Object.values(revenue));
  const totalCost = sum(Object.values(costs));
  return {
    year: state.year, summer: season.summer, days, visitors,
    satisfaction: visitors > 0 ? total((d) => d.satisfaction * d.visitors) / visitors : 0,
    foodSpend, rideSpend, revenue, costs, totalRevenue, totalCost, net: totalRevenue - totalCost,
    vendorCount: state.vendors.length,
    iconicCount: state.vendors.filter((v) => v.tier === 'iconic').length,
    grades: TIERS.map((t) => state.vendors.filter((v) => v.tier === t).length),
    itemCount: market.items,
    vendorQuality: meanQuality(state.vendors),
    settlements, incidents: days.flatMap((d) => d.incidents), accident,
    reputationHit: total((d) => d.incidentReputation) + (accident ? T.midway.accidentReputation : 0) + (nights ? curfewName(p) : 0),
    prepaid: deposits.credit,
    ...(extras ? { extras } : {}),
    ...(shake ? { shakedown: { faults: shake.faults, openFriday: shake.openFriday, clean: shake.clean === true, spent: shake.spent } } : {}),
    ...(over > 0 ? { overcharge: { price: p.gatePrice, worth, over } } : {}),
    ...(nights ? { nights } : {}),
    ...(games ? { games } : {}),
  };
}
