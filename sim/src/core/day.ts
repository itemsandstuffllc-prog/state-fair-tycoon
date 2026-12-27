import { TUNABLES as T } from '../tunables.ts';
import { clamp, sum } from './rng.ts';
import type { FoodMarkets } from './vendors.ts';
import type { ParcelEffects } from './policy.ts';
import type { DayContext, DayResult, FairState, Incident, IncidentKind, Policy, SatisfactionLine } from './types.ts';

const S = 4, Z = 6, H = T.calendar.hours, NIGHT = T.calendar.nightStart;
const normalise = (rows: readonly (readonly number[])[]) => rows.map((r) => { const t = sum(r); return r.map((x) => x / t); });
const ARRIVAL = normalise(T.segments.arrival);
const ZONE_DAY = normalise(T.segments.zoneDay);
const ZONE_NIGHT = normalise(T.segments.zoneNight);

const capped = (x: number, [slope, cap]: readonly [number, number]) => clamp(x * slope, 0, cap);
export const dayGroup = (dow: number): number => (dow === 4 ? 1 : dow === 5 ? 2 : dow === 6 ? 3 : 0);

/** What guests think the adult gate price should be. */
export function fairGatePrice(state: Pick<FairState, 'novelty'>, p: Policy, offer: number): number {
  const F = T.fairValue;
  const show = sum(p.concerts.map((c) => T.concerts.tiers[c].show)) / p.concerts.length;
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

/** Plays one day. Pure: the same inputs always give the same result. */
export function simulateDay(state: FairState, p: Policy, market: FoodMarkets, e: ParcelEffects, ctx: DayContext): DayResult {
  const D = T.demand, W = T.weather, A = T.access, PR = A.parkAndRide, seg = T.segments;
  const weather = ctx.weather;

  // --- Daily demand ---
  const fair = fairGatePrice(state, p, market.offer);
  const px = p.parkingPrice / T.prices.parking - 1;
  const parkingFactor = Math.exp(-(D.parkingLinear * px + (px > 0 ? D.parkingQuad * px * px : 0)));
  const draw = D.baseDraw * D.dayOfWeek[ctx.dow]! * (ctx.day === 0 ? D.openingDay : 1)
    * (ctx.washout ? W.washoutDemand : W.demand[weather])
    * state.reputation * state.novelty
    * Math.max(0.5, 1 + D.iconicPull * (market.iconic - T.vendors.tierCount.iconic)) * market.offer ** D.foodPull
    * (1 + D.marketingPull * Math.log(Math.max(0.05, p.marketing / T.money.marketing)))
    * (state.underConstruction ? 1 - D.constructionPenalty : 1)
    * parkingFactor * (1 - ctx.press) * ctx.demandNoise;
  const want: number[] = [];
  for (let s = 0; s < S; s++) {
    want.push(draw * seg.share[s]! * gatePriceFactor(p.gatePrice, fair, seg.priceSensitivity[s]!) * (s === 3 ? 1 + e.teenPull : 1));
  }
  const seniorDay = p.seniorDay === ctx.day;
  if (seniorDay) {
    const extra = want[2]! * T.promotions.seniorLift;
    want[2]! += extra;
    want[1]! += extra * T.promotions.seniorCompanion;
  }
  const freeMorning = p.freeMorning === ctx.day;
  const morningNew = freeMorning ? want.map((x) => x * T.promotions.freeMorningNew) : [0, 0, 0, 0];

  // --- Concert ---
  const act = T.concerts.tiers[p.concerts[ctx.day]!];
  const seats = T.concerts.seats + (e.grandstand ? T.concerts.grandstandSeats : 0);
  const nights = p.concerts.filter((c) => c !== 'none').length;
  const dilution = Math.min(1, T.concerts.freshNights / Math.max(1, nights)) ** T.concerts.dilution;
  const tickets = Math.min(seats, act.draw * dilution * ctx.concertNoise * Math.sqrt(state.reputation)
    * (e.grandstand ? T.concerts.grandstandDraw : 1) * (weather === 'storm' ? 0.9 : 1));
  const concertOnly = tickets * T.concerts.ownDraw;
  const mainDraw = sum(want);
  for (let s = 0; s < S; s++) want[s]! *= 1 + (tickets * T.concerts.companions) / Math.max(1, mainDraw);

  // --- Getting there ---
  const wanted = sum(want) + sum(morningNew);
  const landLost = e.freesVendorLot ? 0 : p.rvHookups;
  const spaces = Math.max(0, A.onSiteSpaces + e.spaces + T.rv.spacesPerHookup * (T.rv.hookups - landLost));
  const carCap = spaces * A.turnover * A.guestsPerCar;
  const lots = p.parkAndRide[ctx.day]!;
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
  const concertSeg = [0, concertOnly * 0.78, 0, concertOnly * 0.22];

  // --- Hours ---
  const hot = weather === 'hot';
  const crowd = [0, 0, 0, 0];
  const litter = Array<number>(Z).fill(0.1);
  const tension = Array<number>(Z).fill(0);
  const peakTension = Array<number>(Z).fill(0);
  const closed = Array<boolean>(Z).fill(false);
  const bySegment = [0, 0, 0, 0];
  const food = [[0, 0, 0], [0, 0, 0]];
  const foodHourly = [Array<number>(H).fill(0), Array<number>(H).fill(0), Array<number>(H).fill(0)];
  const backlog = [[0, 0, 0], [0, 0, 0]];
  const foodLost = [0, 0, 0];
  const hourlyCrowd = Array<number>(H).fill(0);
  const incidents: Incident[] = [];
  const zone = Array<number>(Z).fill(0), teenZone = Array<number>(Z).fill(0);
  const comfort = T.zones.comfort.map((c, z) => (z === 2 ? c + e.midwayComfort : c));
  const stationsOn = !p.coolingHotDaysOnly || hot;
  const gateCapacity = T.staff.gatePerHour * p.staff.gate * (p.bagChecks ? 1 - T.staff.bagCheckSlowdown : 1);
  const downtime = clamp(T.midway.baseDowntime + T.midway.wearDowntime * state.wear, 0, 0.6);
  const rideX = p.wristband / T.prices.wristband - 1;
  const ridePrice = (1 + rideX) * Math.exp(-(T.prices.wristbandLinear * rideX + T.prices.wristbandQuad * rideX * Math.abs(rideX)));
  const litterStart = p.staff.sanitation;
  const lighting = T.zones.lighting.map((l) => Math.min(1, l + (p.lights ? T.tension.lightsUpgrade : 0)));
  const officers = p.security.night.map((n) => n * p.security.byDay[dayGroup(ctx.dow)]!);
  let unsupervised = seg.unsupervisedEvening;
  let chaperoneStay = 1;
  if (p.lateActivity) unsupervised *= 1 - T.tension.activityTeens;
  if (p.chaperone) {
    const gone = unsupervised * T.policies.chaperoneCut * (1 - T.policies.chaperoneConverted);
    chaperoneStay = 1 - gone;
    unsupervised = (unsupervised * (1 - T.policies.chaperoneCut)) / chaperoneStay;
  }
  let dayPeak = 0, dayGap = 0;
  let closeHour = p.closeHour, guestHours = 0, rides = 0, freeEntry = 0;
  let crowdPain = 0, litterPain = 0, gateQueue = 0, foodQueue = 0, relief = 0, reliefWeight = 0, worstQueue = 0;
  let eveningCrowd = 0, eveningUnsup = 0, incidentCost = 0, incidentRep = 0;
  const seen: Record<IncidentKind, number> = { vandalism: 0, brawl: 0, panic: 0 };

  for (let h = 0; h < H; h++) {
    const night = h >= NIGHT;
    if (h >= closeHour) { crowd.fill(0); continue; }
    const stormNow = h >= ctx.stormFrom && h < ctx.stormTo;
    if (h === NIGHT && p.chaperone) {
      crowd[3]! *= chaperoneStay;
      crowd[0]! *= 1 - T.policies.chaperoneFamilyDrop;
    }

    // Arrivals
    let arriving = 0;
    if (!stormNow) {
      const heatShift = hot ? (h >= 2 && h < 8 ? W.hotMiddayArrivals : 1 + (1 - W.hotMiddayArrivals) * 1.25) : 1;
      for (let s = 0; s < S; s++) {
        let a = people[s]! * ARRIVAL[s]![h]! * heatShift;
        if (freeMorning) {
          if (h < T.promotions.freeMorningHours) {
            a += (people[s]! * T.promotions.freeMorningShift + mornings[s]!) / T.promotions.freeMorningHours;
            freeEntry += a * T.promotions.freeMorningEligible;
          } else a *= 1 - T.promotions.freeMorningShift;
        }
        if (night && s === 3 && p.chaperone) a *= chaperoneStay;
        if (night && s === 0 && p.chaperone) a *= 1 - T.policies.chaperoneFamilyDrop;
        if (h >= 7 && h <= 10) a += concertSeg[s]! / 4;
        crowd[s]! += a;
        bySegment[s]! += a;
        arriving += a;
      }
    } else if (h === ctx.stormFrom) {
      for (let s = 0; s < S; s++) crowd[s]! *= 1 - W.stormLeave;
    }
    const total = crowd[0]! + crowd[1]! + crowd[2]! + crowd[3]!;
    hourlyCrowd[h] = total;
    guestHours += total;
    if (!night) {
      dayPeak = Math.max(dayPeak, total);
      dayGap = 1 - Math.min(1, p.security.dayOfficers / Math.max(1, (dayPeak / 1000) * T.security.dayNeedPerThousand));
    }
    const lineAtGate = Math.max(0, arriving / gateCapacity - T.staff.gateNeed);
    gateQueue += lineAtGate * arriving;

    // Where everyone is
    zone.fill(0); teenZone.fill(0);
    const pref = night ? ZONE_NIGHT : ZONE_DAY;
    const hallPull = night ? (act.show > 0 ? 1.4 : 0.5) : 1;
    const barnsOpen = h < T.calendar.exhibitsClose ? 1 : 0.1;
    for (let s = 0; s < S; s++) {
      const row = pref[s]!;
      const norm = 1 + row[5]! * (hallPull - 1) + row[4]! * (barnsOpen - 1);
      for (let z = 0; z < Z; z++) {
        const n = (crowd[s]! * row[z]! * (z === 5 ? hallPull : z === 4 ? barnsOpen : 1)) / norm;
        zone[z]! += n;
        if (s === 3) teenZone[z] = n;
      }
    }
    let shift = stormNow ? 0.6 : W.indoorShift[weather];
    if (hot && !(h >= W.hotShiftHours[0] && h < W.hotShiftHours[1])) shift = 0;
    if (shift > 0) {
      const barnShare = h < T.calendar.exhibitsClose ? 0.75 : 0.15;
      for (let z = 0; z < 4; z++) {
        const moved = zone[z]! * shift;
        const teens = teenZone[z]! * shift;
        zone[z]! -= moved; teenZone[z]! -= teens;
        zone[4]! += moved * barnShare; zone[5]! += moved * (1 - barnShare);
        teenZone[4]! += teens * barnShare; teenZone[5]! += teens * (1 - barnShare);
      }
    }

    // Crowding, litter, relief from heat
    let hourRelief = 0;
    for (let z = 0; z < Z; z++) {
      const density = zone[z]! / comfort[z]!;
      crowdPain += Math.max(0, density - 1) * zone[z]!;
      litter[z] = clamp(litter[z]! + T.staff.littering * density - T.staff.cleaning * litterStart, 0, 1);
      litterPain += litter[z]! * zone[z]!;
      if (hot && zone[z]! > 0) hourRelief += zone[z]! * coolingRelief(p, z, zone[z]!, stationsOn);
    }
    if (total > 0) hourRelief /= total;
    relief += hourRelief * total; reliefWeight += total;

    // Food: demand by side and category, served up to kitchen capacity, the rest queues or walks off
    const spendingOpen = !stormNow;
    for (let sd = 0; sd < 2; sd++) {
      for (let c = 0; c < 3; c++) {
        let wantFood = 0;
        for (let z = sd === 0 ? 0 : 4; z < (sd === 0 ? 4 : 6); z++) {
          if (closed[z] || zone[z]! <= 0) continue;
          // Zones differ by who is in them; crowd mix is close enough to site-wide for spending.
          const free = c === 0 && hot ? 1 - T.cooling.drinkLoss * (coolingRelief(p, z, zone[z]!, stationsOn) / T.cooling.maxRelief) : 1;
          wantFood += zone[z]! * T.zones.foodAppeal[z]! * free;
        }
        if (total <= 0) { backlog[sd]![c] = 0; continue; }
        let appetite = 0;
        for (let s = 0; s < S; s++) appetite += crowd[s]! * seg.foodPerHour[s as 0][c as 0 | 1 | 2];
        const dry = c === 0 && h >= p.beerCutoff ? 1 - T.tension.beerShare : 1;
        const demand = wantFood * (appetite / total) * T.appetite[c as 0 | 1 | 2][h]! * W.foodMood[weather][c as 0 | 1 | 2]
          * market.spend[sd]![c]! * market.offer ** T.vendors.offerToSpend * (sd === 0 && !spendingOpen ? 0 : 1) * dry + backlog[sd]![c]!;
        const cap = market.capacity[sd]![c]! * (sd === 0 && !spendingOpen ? 0 : 1);
        const served = Math.min(demand, cap);
        const over = demand - served;
        backlog[sd]![c] = h + 1 < closeHour ? over * T.vendors.queuePatience : 0;
        foodLost[c]! += over - backlog[sd]![c]!;
        food[sd]![c]! += served;
        foodHourly[c]![h]! += served;
        if (cap > 0) {
          foodQueue += (over / cap) * served;
          if (c === 1) worstQueue = Math.max(worstQueue, (over / cap) * 60);
        }
      }
    }

    // Rides
    if (!stormNow && !closed[2]) {
      let r = 0;
      const outside = 1 - shift;
      for (let s = 0; s < S; s++) r += crowd[s]! * seg.ridesPerHour[s]!;
      rides += r * (1 + e.rideBoost) * ridePrice * (1 - downtime) * W.rideMood[weather] * (shift > 0 && !hot ? Math.sqrt(outside) : 1);
    }

    // Night tension
    if (night) {
      eveningCrowd += total / (H - NIGHT);
      eveningUnsup += (crowd[3]! * unsupervised) / (H - NIGHT);
      if (h === NIGHT) {
        const dayMood = roughMood(crowdPain / Math.max(1, guestHours), litterPain / Math.max(1, guestHours), foodQueue / Math.max(1, sum(food[0]!)));
        for (let z = 0; z < Z; z++) {
          tension[z] = T.tension.start + (hot ? T.tension.heatCarry * (1 - hourRelief) : 0) + dayGap * T.security.dayGapTension + Math.max(0, 65 - dayMood) * T.tension.moodCarry;
        }
      }
      if (!stormNow) {
        const K = T.tension;
        for (let z = 0; z < Z; z++) {
          if (closed[z]) { tension[z] = Math.min(tension[z]!, T.incidents.coolTo); continue; }
          const density = zone[z]! / comfort[z]!;
          const need = Math.max(1, (zone[z]! / 1000) * T.security.needPerThousand);
          const coverage = officers[z]! / need;
          const up = K.teen * ((teenZone[z]! * unsupervised) / comfort[z]!) * ctx.teenMood[z]!
            + K.crowd * Math.max(0, density - K.crowdStart)
            + (K.litter * litter[z]! + K.dark * (h >= 12 ? 1 - lighting[z]! : 0) + (h >= 11 && h < p.beerCutoff ? K.beer : 0)
              + K.queue * Math.min(1, foodQueue / Math.max(1, sum(food[0]!)) * 10)) * Math.min(1.5, density);
          const down = K.calm + K.officers * Math.min(K.officersMax, coverage) + (p.cameras ? K.cameras : 0);
          tension[z] = clamp(tension[z]! + up - down, 0, 100);
          peakTension[z] = Math.max(peakTension[z]!, tension[z]!);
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
          incidentCost += cost;
          incidentRep += kind === 'panic' ? I.panicReputation : kind === 'brawl' ? I.brawlReputation : I.vandalismReputation;
          seen[kind]++;
          tension[z] = I.coolTo;
          if (kind === 'brawl') {
            closed[z] = true;
            const gone = (zone[z]! * I.brawlLeave) / Math.max(1, total);
            for (let s = 0; s < S; s++) crowd[s]! *= 1 - gone;
          } else if (kind === 'panic') closeHour = h + 1;
        }
      }
    }

    // Departures
    const heatNow = hot && h >= W.hotShiftHours[0] && h < W.hotShiftHours[1];
    for (let s = 0; s < S; s++) {
      const rate = (1 / seg.stay[s]!) * (heatNow ? 1 + W.heatExit * seg.heatWeight[s]! * (1 - hourRelief) : 1);
      crowd[s]! *= Math.max(0, 1 - rate);
    }
  }

  // --- Money for the day ---
  const visitors = sum(bySegment);
  const reached = visitors / Math.max(1, sum(people) + sum(mornings) + concertOnly); // storms cut arrivals
  const overlap = Math.min(tickets - concertOnly, visitors);
  let gate = 0, paying = 0;
  for (let s = 0; s < S; s++) {
    const concertPeople = concertSeg[s]! * reached;
    const n = Math.max(0, bySegment[s]! - concertPeople);
    if (seniorDay && s === 2) continue;
    gate += n * YIELD[s]! * p.gatePrice;
    paying += n;
  }
  // Ticket holders who were coming anyway, and free-morning entries, do not pay at the gate.
  const meanYield = paying > 0 ? gate / paying : 0;
  gate = Math.max(0, gate - meanYield * Math.min(paying, overlap * reached + freeEntry));
  const parking = (parkedGuests / A.guestsPerCar) * reached * A.paidCarShare * p.parkingPrice;
  const concertRevenue = tickets * act.price;
  const foodTotal = sum(food[0]!) + sum(food[1]!);
  let foodCommission = 0;
  for (let sd = 0; sd < 2; sd++) for (let c = 0; c < 3; c++) foodCommission += food[sd]![c]! * market.blendedRate[sd]![c]!;
  const rainGear = visitors * W.rainGearPerHead[weather];
  const nightHours = Math.max(0, Math.min(H, closeHour) - NIGHT);
  const securityCost = T.security.hourlyRate * (p.security.dayOfficers * NIGHT + sum(officers) * nightHours);
  const busCost = lots * PR.lotCost * (1 - e.busDiscount);
  const stations = sum(p.cooling);
  const coolingCost = stationsOn ? stations * T.cooling.dailyCost : 0;
  const activityCost = p.lateActivity ? T.policies.activityCostPerNight : 0;
  const meanRelief = reliefWeight > 0 ? relief / reliefWeight : 0;
  const heatEvents = hot ? (T.cooling.illnessPer100k * visitors) / 100_000 * (1 - meanRelief) : 0;
  const heatCost = heatEvents * T.cooling.illnessCost;
  const variableCost = visitors * (T.money.utilitiesPerGuest + T.money.sanitationPerGuest);

  // --- Satisfaction ---
  const Q = T.satisfaction, gh = Math.max(1, guestHours);
  const mixOf = (w: readonly number[]) => visitors > 0 ? sum(bySegment.map((n, s) => n * w[s]!)) / visitors : 1;
  const eveningGuests = eveningCrowd * 2;
  const C = T.policies.complaints;
  const complaints = (eveningGuests / 10_000)
    * ((p.bagChecks ? C.bagChecks : 0) + (p.chaperone ? C.chaperone : 0) + (H - p.closeHour) * C.earlyClose);
  const litterMean = litterPain / gh;
  const lines: Record<SatisfactionLine, number> = {
    start: Q.start,
    landmarks: Q.landmarks,
    shows: capped(act.show, Q.shows),
    food: clamp(Q.food[0] + Q.food[1] * (market.offer - 1), 0, Q.food[2]),
    clean: capped(1 - 2.5 * litterMean, Q.clean),
    fineDay: weather === 'fine' ? Q.fineDay : 0,
    extras: e.satisfaction + (seniorDay || freeMorning ? T.promotions.goodwill : 0),
    crowding: -capped((crowdPain / gh) * mixOf(seg.crowdWeight), Q.crowding),
    gateQueue: -capped((gateQueue / Math.max(1, visitors)) * mixOf(seg.queueWeight), Q.gateQueue),
    foodQueue: -capped((foodQueue / Math.max(1, foodTotal)) * mixOf(seg.queueWeight), Q.foodQueue),
    litter: -capped(litterMean, Q.litter),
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
  };
  const satisfaction = clamp(sum(Object.values(lines)), 0, 100);

  const contribution = gate + parking + foodCommission + rides * T.midway.fairShare + concertRevenue + rainGear * W.rainGearShare
    - act.cost - busCost - securityCost - coolingCost - activityCost - variableCost - heatCost - incidentCost;

  return {
    day: ctx.day, dow: ctx.dow, weather, visitors, bySegment, turnedAway, capUsed: (cars - shifted) / Math.max(1, carCap),
    guestHours, hourlyCrowd, eveningCrowd, eveningUnsupervised: eveningUnsup, satisfaction, satisfactionLines: lines,
    food, foodHourly, foodLost, mealQueueMinutes: worstQueue, rides, rainGear, gate, parking,
    concertTickets: tickets, concertRevenue, concertCost: act.cost, busCost, busRiders, securityCost, coolingCost, activityCost,
    variableCost, heatEvents, heatCost, incidents, incidentCost, incidentReputation: incidentRep, peakTension, complaints,
    contribution, foodCommission,
  };
}

/** Share of the heat penalty removed in a zone. */
function coolingRelief(p: Policy, z: number, guests: number, on: boolean): number {
  const n = p.cooling[z]!;
  return !on || n <= 0 ? 0 : T.cooling.maxRelief * Math.min(1, (n * T.cooling.guestsPerStation) / Math.max(1, guests));
}

/** Rough score at 18:00, enough to carry a bad day into the night. */
function roughMood(crowding: number, litter: number, queues: number): number {
  return 72 - Math.min(12, crowding * 30) - Math.min(8, litter * 11) - Math.min(8, queues * 30);
}
