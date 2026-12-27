import { TUNABLES as T } from '../tunables.ts';
import { stream, sum } from './rng.ts';
import { seasonContexts } from './context.ts';
import { simulateDay } from './day.ts';
import { parcelEffects } from './policy.ts';
import { foodMarkets, hookupsRented, meanQuality, settle } from './vendors.ts';
import type { CostLines, DayContext, DayResult, FairState, Policy, RevenueLines, SeasonResult } from './types.ts';

/** Plays the 12 days and settles the books. Does not change the state. */
export function simulateSeason(state: FairState, p: Policy, forced?: DayContext[]): SeasonResult {
  const drawn = seasonContexts(state.seed, state.year);
  const contexts = forced ?? drawn.days;
  const market = foodMarkets(state, p);
  const e = parcelEffects(state);
  const days: DayResult[] = [];
  const M = T.money;

  // A serious ride accident is rare. It shuts the midway the next day and scars the fair's name.
  const luck = stream(state.seed, 'accident', state.year);
  const accident = luck() < T.midway.accidentPerSeason * (1 + T.midway.accidentWearFactor * Math.max(0, state.wear - T.midway.startWear));
  const accidentDay = Math.floor(luck() * contexts.length);

  let press = 0;
  for (const c of contexts) {
    let d = simulateDay(state, p, market, e, { ...c, press });
    if (accident && c.day === accidentDay + 1) d = { ...d, contribution: d.contribution - d.rides * T.midway.fairShare, rides: 0 };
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
    boothRent: (M.outdoorBooths * M.outdoorBoothFeet * M.outdoorRentPerFoot + M.indoorBooths * M.indoorRent) * Math.min(1.05, state.reputation),
    rainGear: total((d) => d.rainGear) * T.weather.rainGearShare,
    midwayShare: rideSpend * T.midway.fairShare,
    concerts: total((d) => d.concertRevenue),
    sponsorship: M.sponsorship * (1 + M.sponsorshipRepWeight * (state.reputation - 1)),
    rentals: M.rentals,
    camping: e.camping * Math.min(1.1, state.reputation),
    rvFees: usedHookups * p.rvFee,
  };
  const seasonHours = T.staff.wage * T.staff.hoursPerDay * T.calendar.seasonDays;
  const P = T.policies;
  const costs: CostLines = {
    wages: seasonHours * (T.staff.gate * p.staff.gate + T.staff.sanitation * p.staff.sanitation + T.staff.maintenance * p.staff.maintenance + T.staff.other),
    security: total((d) => d.securityCost) + T.security.fixed,
    sanitation: M.sanitationFixed + visitors * M.sanitationPerGuest,
    entertainment: M.freeStages + total((d) => d.concertCost),
    buses: total((d) => d.busCost),
    utilities: M.utilitiesFixed + visitors * M.utilitiesPerGuest,
    marketing: p.marketing,
    insurance: M.insurance,
    overhead: M.overhead,
    premiums: M.premiums,
    cooling: total((d) => d.coolingCost) + sum(p.cooling) * T.cooling.setup,
    policies: (p.bagChecks ? P.bagCheckCost : 0) + (p.cameras ? P.cameraCost : 0) + (p.lights ? P.lightsCost : 0)
      + (p.chaperone ? P.chaperoneGateCost : 0) + total((d) => d.activityCost),
    incidents: total((d) => d.incidentCost + d.heatCost) + (accident ? T.midway.accidentCost : 0),
    parcelUpkeep: e.upkeep,
  };
  const totalRevenue = sum(Object.values(revenue));
  const totalCost = sum(Object.values(costs));
  return {
    year: state.year, summer: drawn.summer, days, visitors,
    satisfaction: visitors > 0 ? total((d) => d.satisfaction * d.visitors) / visitors : 0,
    foodSpend, rideSpend, revenue, costs, totalRevenue, totalCost, net: totalRevenue - totalCost,
    vendorCount: state.vendors.length,
    iconicCount: state.vendors.filter((v) => v.tier === 'iconic').length,
    vendorQuality: meanQuality(state.vendors),
    settlements, incidents: days.flatMap((d) => d.incidents), accident,
    reputationHit: total((d) => d.incidentReputation) + (accident ? T.midway.accidentReputation : 0),
  };
}
