import { TUNABLES as T } from '../tunables.ts';
import { stream, sum } from './rng.ts';
import { seasonContexts } from './context.ts';
import { simulateDay, spareRoom } from './day.ts';
import { smallChildChoice } from './rides.ts';
import { shiftedVisits } from './themes.ts';
import { parcelEffects } from './policy.ts';
import { TIERS, foodMarkets, hookupsRented, meanQuality, settle } from './vendors.ts';
import { isDealDay } from './events.ts';
import { hallRent } from './halls.ts';
import { siteEffects } from './site.ts';
import { sponsorIncome } from './sponsors.ts';
import type { CostLines, DayContext, DayResult, FairState, Policy, RevenueLines, SeasonResult } from './types.ts';

/** Plays the 12 days and settles the books. Does not change the state. */
export function simulateSeason(state: FairState, p: Policy, forced?: DayContext[]): SeasonResult {
  const drawn = seasonContexts(state.seed, state.year);
  const contexts = forced ?? drawn.days;
  const market = foodMarkets(state, p);
  // The passing trade on a deal day favors smaller stands, so those days split sales differently.
  const dealMarket = p.dealDays.length > 0 ? foodMarkets(state, p, true) : market;
  const e = parcelEffects(state);
  const site = siteEffects(state, p);
  const days: DayResult[] = [];
  const M = T.money;

  // A serious ride accident is rare. It shuts the midway the next day and scars the fair's name.
  const luck = stream(state.seed, 'accident', state.year);
  const accident = luck() < T.midway.accidentPerSeason * (1 + T.midway.accidentWearFactor * Math.max(0, state.wear - T.midway.startWear));
  const accidentDay = Math.floor(luck() * contexts.length);

  // Part of a discount day's crowd would have come on another day.
  const weights = contexts.map((c) => T.demand.dayOfWeek[c.dow]! * (c.day === 0 ? T.demand.openingDay : 1));
  const usual = T.demand.baseDraw * state.reputation * state.novelty * site.draw;
  const moved = p.calendar.some((c) => c !== null)
    ? shiftedVisits(p, weights, smallChildChoice(state.rides), (d) => spareRoom(usual * weights[d]!, p, e, T.themes.crowdedOut)) : weights.map(() => 0);

  let press = 0;
  for (const c of contexts) {
    let d = simulateDay(state, p, isDealDay(p, c.day) ? dealMarket : market, e, { ...c, press, shifted: moved[c.day] ?? 0 }, site);
    if (accident && c.day === accidentDay + 1) d = { ...d, contribution: d.contribution - d.rides * T.midway.fairShare, rides: 0, rideUnits: 0, ridesHourly: d.ridesHourly.map(() => 0) };
    days.push(d);
    press *= T.demand.pressDecay;
    for (const i of d.incidents) press += i.kind === 'brawl' ? T.incidents.brawlPress : i.kind === 'panic' ? T.incidents.panicPress : 0;
    if (accident && c.day === accidentDay) press += T.midway.accidentReputation;
    press = Math.min(0.4, press);
  }

  const total = (f: (d: DayResult) => number) => sum(days.map(f));
  const visitors = total((d) => d.visitors);
  const foodSpend = total((d) => sum(d.food[0]!) + sum(d.food[1]!));
  const rideSpend = total((d) => d.rides);
  const settlements = settle(state, p, days);
  const usedHookups = hookupsRented(state, p);

  const revenue: RevenueLines = {
    gate: total((d) => d.gate),
    parking: total((d) => d.parking),
    foodCommission: sum(settlements.map((s) => s.commission)),
    // Outdoor merchandise thins out on a neglected site. Indoor rent follows the booths let.
    boothRent: (M.outdoorBooths * M.outdoorBoothFeet * M.outdoorRentPerFoot * (state.live ? Math.min(1, site.cost) : 1)
      + (state.live ? hallRent(state.booths, p.boothRent) : M.indoorBooths * M.indoorRent)) * Math.min(1.05, state.reputation),
    rainGear: total((d) => d.rainGear) * T.weather.rainGearShare,
    midwayShare: rideSpend * T.midway.fairShare,
    concerts: total((d) => d.concertRevenue),
    sponsorship: state.live ? sponsorIncome(state.deals) : M.sponsorship * (1 + M.sponsorshipRepWeight * (state.reputation - 1)),
    rentals: M.rentals * site.rentals,
    camping: e.camping * Math.min(1.1, state.reputation),
    rvFees: usedHookups * p.rvFee,
    ownStands: total((d) => d.ownSales),
  };
  const seasonHours = T.staff.wage * T.staff.hoursPerDay * T.calendar.seasonDays;
  const P = T.policies;
  const costs: CostLines = {
    wages: site.staff * seasonHours * (T.staff.gate * p.staff.gate + T.staff.sanitation * p.staff.sanitation + T.staff.maintenance * p.staff.maintenance + T.staff.other),
    security: total((d) => d.securityCost) + T.security.fixed * site.cost,
    sanitation: M.sanitationFixed * site.cost + visitors * M.sanitationPerGuest,
    entertainment: M.freeStages * site.cost + total((d) => d.concertCost),
    buses: total((d) => d.busCost),
    utilities: M.utilitiesFixed * site.cost + visitors * M.utilitiesPerGuest,
    marketing: p.marketing,
    insurance: M.insurance * site.cost,
    overhead: M.overhead * site.cost,
    premiums: M.premiums * site.cost,
    cooling: total((d) => d.coolingCost) + sum(p.cooling) * T.cooling.setup,
    policies: (p.bagChecks ? P.bagCheckCost : 0) + (p.cameras ? P.cameraCost : 0) + (p.lights ? P.lightsCost : 0)
      + (p.chaperone ? P.chaperoneGateCost : 0) + total((d) => d.activityCost),
    incidents: total((d) => d.incidentCost + d.heatCost) + (accident ? T.midway.accidentCost : 0),
    parcelUpkeep: e.upkeep,
    ownStands: total((d) => d.ownCost) + market.ownStands * T.ownStands.setup,
    show: total((d) => d.showCost),
    themes: total((d) => d.themeCost),
  };
  const totalRevenue = sum(Object.values(revenue));
  const totalCost = sum(Object.values(costs));
  return {
    year: state.year, summer: drawn.summer, days, visitors,
    satisfaction: visitors > 0 ? total((d) => d.satisfaction * d.visitors) / visitors : 0,
    foodSpend, rideSpend, revenue, costs, totalRevenue, totalCost, net: totalRevenue - totalCost,
    vendorCount: state.vendors.length,
    iconicCount: state.vendors.filter((v) => v.tier === 'iconic').length,
    grades: TIERS.map((t) => state.vendors.filter((v) => v.tier === t).length),
    itemCount: market.items,
    vendorQuality: meanQuality(state.vendors),
    settlements, incidents: days.flatMap((d) => d.incidents), accident,
    reputationHit: total((d) => d.incidentReputation) + (accident ? T.midway.accidentReputation : 0),
  };
}
