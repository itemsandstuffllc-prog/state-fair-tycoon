import type { BalanceSwitch, CardId, ThemeCard } from './core/types.ts';

/**
 * Every number the simulation uses.
 *
 * Comment convention:
 *   ANCHOR (source)  a published real-world figure, taken from the project's research notes.
 *   DERIVED          arithmetic on an anchor.
 *   spec             a value given in SPEC.md.
 *   design choice    invented for the game and tuned against the targets in SPEC.md.
 *
 * Array orders used throughout:
 *   segments: families, adults, seniors, teens
 *   zones:    Gate Plaza, Food Row, Midway, Kiddieland and Park, Barns and Exhibits, Concert Hall
 *   hours:    14 values, 9:00 through 22:00 (each covers the hour that starts then)
 *   food:     drinks and frozen, meals, snacks and sweets
 *   rides:    thrill, family, kiddie
 */
export const TUNABLES = {
  calendar: {
    seasonDays: 12, // ANCHOR (Ohio State Fair, 2024 to 2026 dates)
    hours: 14, // spec: 9:00 to 23:00
    firstHour: 9, // spec
    nightStart: 9, // hour index of 18:00. ANCHOR (Ohio minors rule starts at 6 p.m.)
    exhibitsClose: 12, // hour index of 21:00. ANCHOR (Ohio 2026 exhibit building hours)
  },

  demand: {
    baseDraw: 70_300, // design choice, calibrated so the season mean lands in 1.00M to 1.05M
    // Mon..Sun. Spec start values, softened from Minnesota 2026 dailies (FOX 9) toward Ohio's 1.4x peak.
    dayOfWeek: [1.0, 1.0, 1.0, 1.0, 1.25, 1.55, 1.35],
    openingDay: 1.1, // spec
    dailyNoiseSd: 0.03, // design choice
    // Price factor: ln f = -a*x - b*x^2, where x = price / fair price - 1 (b only when x > 0).
    gateLinear: 0.26, // design choice: with gateQuad, +25% price costs about 9% of attendance (spec)
    gateQuad: 0.46, // design choice
    parkingLinear: 0.075, // design choice, per +100% of the default parking price
    parkingQuad: 0.07, // design choice
    iconicPull: 0.0035, // design choice: demand gained or lost per iconic vendor versus the opening roster
    foodPull: 0.18, // design choice: demand elasticity to the food offer index
    marketingPull: 0.045, // design choice: demand per log unit of marketing spend
    constructionPenalty: 0.02, // ANCHOR (Ohio 2024 and 2025: about -2% per rebuild year)
    pressDecay: 0.6, // design choice: share of bad press left the next day
  },

  weather: {
    kinds: ['fine', 'normal', 'hot', 'rain', 'storm'],
    // Daily odds by kind of summer. design choice for central Ohio, late July to early August.
    summers: [
      { name: 'kind', weight: 0.25, odds: [0.46, 0.33, 0.12, 0.07, 0.02] },
      { name: 'typical', weight: 0.5, odds: [0.33, 0.31, 0.19, 0.12, 0.05] },
      { name: 'rough', weight: 0.25, odds: [0.18, 0.23, 0.26, 0.2, 0.13] },
    ],
    persistence: 0.3, // design choice: chance that today repeats yesterday
    demand: {
      fine: 1.05, // design choice, "adds a little"
      normal: 1.0,
      hot: 0.88, // ANCHOR (Minnesota 1994 to 2024: 90F days about 13% lower, Axios). 0.88 is 16% under a fine day, 12% under a normal one
      rain: 0.95, // ANCHOR (Ohio 2022: rainy run about 5% lower)
      storm: 0.75, // design choice, before the closed hours are taken off
    },
    stormStart: [3, 11], // design choice: closure starts between 12:00 and 20:00
    stormHours: [2, 5], // design choice
    washoutShare: 0.25, // design choice: storms that wreck most of the day (Wisconsin 2025 lost a Sunday)
    washoutDemand: 0.3, // design choice
    stormLeave: 0.65, // design choice: share of guests who go home when a storm closes the grounds
    // Spend per guest-hour by weather: drinks, meals, snacks. design choice.
    foodMood: {
      fine: [1.0, 1.0, 1.0], normal: [0.98, 1.0, 1.0], hot: [1.5, 0.98, 1.0], rain: [0.78, 1.04, 0.97], storm: [0.8, 1.0, 0.95],
    },
    rideMood: { fine: 1.0, normal: 1.0, hot: 0.9, rain: 0.55, storm: 0.7 }, // design choice, storms also close rides outright
    // Share of each outdoor zone's crowd that moves indoors. design choice.
    indoorShift: { fine: 0, normal: 0, hot: 0.09, rain: 0.28, storm: 0.2 },
    hotShiftHours: [2, 9], // design choice: 11:00 to 18:00
    hotMiddayArrivals: 0.82, // design choice: arrivals from 11:00 to 17:00 on a hot day, rest move to the ends
    heatExit: 0.2, // design choice: extra leaving rate in the heat of the day with no relief
    rainGearPerHead: { fine: 0, normal: 0, hot: 0, rain: 0.8, storm: 0.7 }, // dollars, design choice
    rainGearShare: 0.25, // design choice within Minnesota's 15% to 40% range for novelties
  },

  access: {
    carShare: 0.72, // design choice: rest come by bus, on foot, by drop-off, or camp
    guestsPerCar: 2.8, // spec
    onSiteSpaces: 16_200, // design choice: total capacity is not published. Set so good Saturdays bind
    turnover: 1.9, // design choice
    retrySpillover: 0.3, // design choice: turned-away drivers who still find a way in
    paidCarShare: 0.72, // design choice: rest are exhibitor, staff, vendor and pass-holder cars
    parkAndRide: {
      lotCost: 20_500, // design choice: buses, drivers and lot rent per lot per day
      riderCapacity: 5_500, // design choice: guests per lot per day
      shiftShare: 0.022, // design choice: share of car guests who switch per lot
      inducedBase: 0.017, // design choice: new visits per lot, share of demand, on an easy parking day
      inducedFull: 0.034, // design choice: extra share once the on-site lots are nearly full
      hassleStart: 0.6, // design choice: lot use where parking hassle begins
      secondLotYield: 0.55, // design choice: a second lot finds fewer new guests
      satisfactionToll: 1.5, // design choice: points lost per rider (weighted by rider share)
    },
  },

  segments: {
    names: ['families', 'adults', 'seniors', 'teens'],
    share: [0.42, 0.33, 0.11, 0.14], // design choice
    // Arrival curves by hour. design choice; each row is normalised in code.
    arrival: [
      [9, 13, 15, 13, 11, 9, 8, 7, 6, 4, 2.5, 1, 0.3, 0],
      [4, 7, 9, 10, 9, 8, 8, 9, 11, 11, 8, 4, 1.5, 0.3],
      [14, 18, 17, 13, 10, 8, 6, 5, 4, 2, 1, 0.4, 0, 0],
      [2, 4, 6, 8, 9, 10, 10, 11, 13, 13, 8, 4, 1.5, 0.3],
    ],
    stay: [5.2, 4.8, 4.2, 5.0], // hours, design choice
    // Dollars wanted per guest-hour at default prices: drinks, meals, snacks. design choice, tuned to $9 a head.
    foodPerHour: [
      [0.52, 0.89, 0.6],
      [0.78, 1.28, 0.64],
      [0.4, 0.78, 0.42],
      [0.6, 0.8, 0.62],
    ],
    ridesPerHour: [1.04, 0.48, 0.08, 2.6], // dollars per guest-hour, design choice, tuned to $3.20 a head
    priceSensitivity: [1.15, 0.9, 1.1, 1.0], // design choice, weights on the price factor (mean about 1)
    // Satisfaction weights: crowding, queues, heat, price. design choice.
    crowdWeight: [1.15, 0.85, 1.35, 0.6],
    queueWeight: [1.2, 0.9, 1.2, 0.7],
    heatWeight: [1.1, 0.8, 1.7, 0.6],
    priceWeight: [1.25, 0.8, 1.1, 0.9],
    unsupervisedEvening: 0.55, // design choice: share of teens without an adult after 18:00
    // Where each segment spends its time. design choice, rows normalised in code.
    zoneDay: [
      [0.12, 0.18, 0.15, 0.27, 0.26, 0.02],
      [0.12, 0.24, 0.16, 0.08, 0.34, 0.06],
      [0.14, 0.2, 0.02, 0.12, 0.48, 0.04],
      [0.1, 0.2, 0.44, 0.08, 0.14, 0.04],
    ],
    zoneNight: [
      [0.12, 0.2, 0.26, 0.26, 0.1, 0.06],
      [0.12, 0.27, 0.27, 0.05, 0.12, 0.17],
      [0.16, 0.22, 0.06, 0.12, 0.26, 0.18],
      [0.1, 0.2, 0.53, 0.06, 0.03, 0.08],
    ],
  },

  // Hourly appetite: drinks, meals, snacks. design choice. Lunch peaks 11:30 to 13:30, dinner 17:30 to 19:30 (spec).
  appetite: [
    [0.7, 0.8, 0.95, 1.1, 1.15, 1.15, 1.15, 1.1, 1.05, 1.05, 1.05, 1.0, 0.9, 0.7],
    [0.4, 0.45, 1.25, 2.35, 1.35, 0.55, 0.45, 0.55, 1.35, 2.2, 1.45, 0.65, 0.4, 0.2],
    [0.5, 0.7, 0.85, 0.9, 1.05, 1.2, 1.25, 1.15, 0.95, 0.95, 1.1, 1.15, 1.05, 0.7],
  ],

  zones: {
    names: ['Gate Plaza', 'Food Row', 'Midway', 'Kiddieland and Park', 'Barns and Exhibits', 'Concert Hall'],
    indoor: [false, false, false, false, true, true], // spec
    comfort: [5_600, 8_600, 8_800, 6_800, 11_500, 6_500], // guests, design choice
    lighting: [0.85, 0.75, 0.7, 0.55, 0.7, 0.8], // 0 to 1, design choice
    foodAppeal: [0.95, 1.9, 1.15, 0.95, 0.36, 0.36], // design choice: food spend weight while in the zone
  },

  prices: {
    adultGate: 13, // ANCHOR (Ohio 2026)
    youthSeniorRatio: 10 / 13, // ANCHOR (Ohio 2026: $10 youth and senior)
    advanceRatio: 9 / 13, // ANCHOR (Ohio 2026: $9 advance)
    passPerVisitRatio: 7.5 / 13, // DERIVED: between the 2026 three-day ($8) and twelve-day ($7) per-visit prices
    parking: 10, // ANCHOR (Ohio 2026)
    wristband: 38, // ANCHOR (Ohio 2026)
    // Share of visits by ticket type: full gate, advance, pass, free. design choice, tuned to the yield target.
    ticketMix: [
      [0.31, 0.28, 0.13, 0.28], // families: free under-6s and military included
      [0.35, 0.31, 0.13, 0.21],
      [0.36, 0.3, 0.15, 0.19],
      [0.37, 0.31, 0.13, 0.19],
    ],
    reducedShare: [0.4, 0.0, 1.0, 0.0], // design choice: share of the segment paying the youth or senior price
    wristbandLinear: 1.0, // design choice: ride volume falls about 1% per 1% price rise
    wristbandQuad: 0.35, // design choice
  },

  vendors: {
    // Opening roster of 134 food locations. ANCHOR for the total (Ohio 2025); the splits are design choices.
    openingLots: { back: 80, prime: 40, hall: 14 },
    tierCount: { popup: 0, local: 50, established: 70, iconic: 14 }, // design choice
    // Opening category pattern, repeated through each tier. design choice (0 drinks, 1 meals, 2 snacks).
    categoryPattern: { popup: [1, 2, 0], local: [1, 2, 0, 2, 1, 0], established: [1, 0, 1, 2, 1, 0, 1, 2], iconic: [1, 2, 0, 1, 2, 1, 2] },
    weight: { popup: 0.36, local: 0.5, established: 1.15, iconic: 1.9 }, // relative sales, design choice
    capacityPerHour: { popup: 520, local: 585, established: 1_420, iconic: 2_180 }, // dollars per hour, design choice
    categorySpeed: [1.35, 1.0, 1.2], // drinks and snacks are quicker to serve than meals, design choice
    hallSpeed: 1.5, // design choice: counter service in the food halls
    quality: { popup: [0.44, 0.08], local: [0.56, 0.12], established: [0.63, 0.1], iconic: [0.88, 0.05] }, // mean, sd. design choice
    lotWeight: { back: 0.88, prime: 1.25, hall: 1.0 }, // sales by frontage, design choice
    defaultCommission: 0.15, // ANCHOR (Ohio 2026 outdoor food)
    hallOffset: 0.025, // ANCHOR (Ohio 2026 MarketPlace food court pays 17.5%; other halls 12.5% to 22%)
    primeOffset: 0, // ANCHOR (Ohio charges one outdoor rate); the player can raise it
    marginBeforeFee: 0.35, // ANCHOR (Minnesota vendor interviews, about 2018: 20% left at a 15% fee)
    variableCost: 0.45, // design choice: with fixedCost it adds to 65% of gross
    fixedCost: 0.2, // design choice: share of a normal year's gross, owed whatever the weather
    passThrough: 0.55, // design choice: share of a fee change that reaches menu prices
    unitElasticity: 1.75, // design choice: units sold fall this much per 1% menu price rise
    // What a normal season sells in each market, dollars: [outdoor, indoor] by drinks, meals, snacks.
    // DERIVED from this model's own calibration run (npm run calibrate prints it). Used as "a normal year".
    normalSales: [[2_330_000, 3_700_000, 2_180_000], [305_000, 520_000, 290_000]],
    // Reservation take-home as a share of the vendor's normal gross: mean, sd. design choice.
    reservation: { popup: [0.035, 0.01], local: [0.085, 0.022], established: [0.065, 0.02], iconic: [0.125, 0.02] },
    reservationRange: [0.03, 0.18], // design choice: limits on any one vendor's demand
    memory: 0.65, // design choice: weight of last season versus older seasons
    baseAttrition: 0.02, // design choice, keeps unchanged-terms returns above 95% (ANCHOR: Indiana)
    leaveSteepness: 8, // design choice
    counterBand: 1.25, // design choice: a vendor below this multiple of its reservation asks for better terms
    counterCut: 0.025, // design choice: points it asks for
    refusedExtraLeave: 0.06, // design choice
    minRate: 0.08, // design choice
    maxIconic: 20, // design choice, Addendum 7 H2: signature spots. Used only with the `signatureLimit` switch on
    applicants: 65, // design choice: outside applicants in a normal winter at a 15% fee
    applicantRepPower: 3, // design choice
    applicantFeeSlope: 5, // design choice: exp(-slope * (fee - 15%))
    applicantQualityShift: -0.09, // design choice: newcomers are less proven than the vendors already there
    applicantQualitySlope: 0.9, // design choice: mean quality lost per 1.00 of fee
    applicantLocalShare: 0.62, // design choice at 15%, falls with the fee
    applicantLocalSlope: 3.0, // design choice
    applicantIconicChance: 0.02, // design choice: per applicant at reputation 1.0, scaled by applicantIconicRep
    applicantIconicRep: 0.9, // design choice: iconic stands ignore a fair at or below this reputation
    applicantIconicMaxFee: 0.175, // design choice: and any fair charging more than this
    noveltyPerNewcomer: 0.0003, // design choice, counted for the first noveltyNewcomers each winter
    noveltyNewcomers: 8, // design choice
    varietyPower: 0.45, // design choice: food offer index from filled lots
    qualityPower: 0.7, // design choice: food offer index from average quality
    offerToSpend: 0.65, // design choice: how strongly the offer index moves spend per head
    queuePatience: 0.35, // design choice: share of an unserved line still waiting the next hour
  },

  rv: {
    hookups: 90, // design choice: Ohio offers vendor camping, but no count is published
    fee: 600, // ANCHOR (Ohio 2026: vendor camping flat $600)
    spacesPerHookup: 3, // design choice: guest parking spaces used by one RV pad
    noHookupLeave: 0.5, // design choice: chance an established or iconic vendor quits with no hookup
    offsiteCost: 2_600, // design choice: lodging bill for a vendor who stays without one
    applicantFeeSlope: 0.00012, // design choice: applicant pool lost per dollar of fee above $600
    feeLeave: 0.03, // design choice: extra chance that an established or iconic vendor quits per $1,000 of fee above $600
    otherDemand: 70, // design choice: merchandise and carnival crews who rent spare hookups at the $600 fee
  },

  cooling: {
    setup: 6_000, // design choice: per station per season
    dailyCost: 2_000, // design choice: per station per operating day
    guestsPerStation: 7_000, // design choice: zone crowd that one station serves in full
    maxRelief: 0.85, // design choice
    drinkLoss: 0.07, // design choice: drink sales lost in a fully served zone to free water
    illnessPer100k: 3, // design choice: expected heat events per 100,000 guests on a hot day with no relief
    illnessCost: 6_000, // design choice: medical response, refunds, goodwill
    illnessSatisfaction: 0.35, // design choice
  },

  midway: {
    fairShare: 0.35, // ANCHOR (Orange County Fair contract; Ohio's share is unpublished)
    baseDowntime: 0.05, // design choice
    wearDowntime: 0.12, // design choice: extra downtime at full wear
    wearPerSeason: 0.22, // design choice
    inspectionRestore: 0.22, // design choice: wear removed at maintenance level 1.0
    startWear: 0.35, // design choice
    accidentPerSeason: 0.004, // design choice, before wear
    accidentWearFactor: 4, // design choice
    accidentReputation: 0.13, // ANCHOR (Ohio 2017: attendance 13% below 2016)
    accidentCost: 350_000, // design choice
  },

  // Addendum 14: the game stalls that the carnival brings along. Acts only with `balance.games` on. Every number here is a design choice, overseer's proposal of
  // December 30, 2026, which the designer can change. The stalls at today's fair are the ones the page draws, in the order in which it draws them.
  // Addendum 15 set those marked with it anew, or added them, after the designer said on December 31 that the stalls "should get full probably" and that two of the same game
  // "could get different sales, maybe placement if they're getting more foot traffic past them". Those are design choices too, the simulation job's proposal.
  games: {
    // Overseer's proposal: the stalls of the biggest carnival, by ride area, and the simulation's zone each area is in. A smaller carnival brings the first of each list
    areas: [
      { id: 'midway-main', zone: 2, stalls: ['water-race', 'balloons', 'bottles', 'three-games', 'duck-pond', 'star-toss'] },
      { id: 'midway-small', zone: 2, stalls: ['pony-dash', 'balloons', 'prize-patch'] },
      { id: 'little-acorn-land', zone: 3, stalls: ['duck-pond', 'star-toss', 'bottles', 'pony-dash'] },
    ],
    // Addendum 15: the foot traffic past each stall, 1 for a usual one, from where the page draws it: the main walk nearby, a row of food stands in front, the way to the
    // wristband hut and the biggest ride beside it. `node src/runners/foot_traffic.ts` works them out from the map. Run it again when a stall moves
    traffic: {
      'midway-main-1': 1.25, // the north end of Firefly Avenue, in the front row, by the big wheel and near a wristband hut: the busiest place of the Midway
      'midway-main-2': 0.8, // the south end, right by a wristband hut, but behind the avenue's food stands
      'midway-main-3': 0.7, // behind the same food stands, one place further from the hut
      'midway-main-4': 0.55, // behind them too, further in, with no ride close by
      'midway-main-5': 0.55, // the last of that hidden row and the furthest from the hut. A show tent beside it helps a little
      'midway-main-6': 1.15, // the very north end, in the front row, by the big wheel
      'midway-small-1': 1.15, // the front row across the avenue, the closest of the three to the walk, by the fun house
      'midway-small-2': 1.1, // the middle of that row
      'midway-small-3': 1.05, // the end of that row, furthest from the walk and from a ride
      'little-acorn-land-1': 1.25, // where Snack Street bends round the children's rides, right at its edge
      'little-acorn-land-2': 1.1, // right at the edge of the street too, but far from the hut
      'little-acorn-land-3': 1.25, // the way in to the children's rides: at the edge of the street and near the hut
      'little-acorn-land-4': 0.75, // set back from the street and far from the hut
    },
    tryNext: 0.5, // Addendum 15: of the guests who find a stall full, the share that tries one other stall of the zone with room. The rest walk on
    // Overseer's proposal, every number of every kind. `price` is dollars a play. `places` is how many play at once and `minutes` how long a round takes with the next
    // players stepping up, so a stall takes places x 60 / minutes plays an hour at most. `prizes` is what the prizes cost as a share of sales. `crew` is people, paid
    // the seasonal wage for every hour the stall is staffed. `pull` is how much of the wish to play it gets against the other stalls of its zone: families, adults,
    // seniors, teens. Addendum 15 made most rounds longer and two stalls smaller, so that they fill up. A round counts from one to the next: calling the players in, taking the
    // money, the game and the prize. The water race and the pony dash keep the places that the page draws as lanes.
    kinds: {
      'water-race': { price: 5, places: 10, minutes: 8, prizes: 0.18, crew: 2, pull: [1.3, 0.9, 0.6, 1.2] }, // minutes 4 before Addendum 15: the bench is called full before a race. Everybody starts together and one of them wins, so a full bench plays for one prize
      balloons: { price: 5, places: 4, minutes: 3.5, prizes: 0.2, crew: 1, pull: [0.8, 1.1, 0.7, 1.2] }, // minutes 2 before Addendum 15
      bottles: { price: 5, places: 3, minutes: 4.5, prizes: 0.35, crew: 1, pull: [0.5, 1.3, 0.6, 1.3] }, // minutes 5 and pull 0.6, 1.1, 0.6, 1.1 before Addendum 15: the big prize draws grown-ups and teens, so it is full first. The slow game with the big prize: every shelf has to be set up again
      'three-games': { price: 5, places: 3, minutes: 3, prizes: 0.22, crew: 2, pull: [0.9, 1, 0.8, 1.2] }, // places 6 before Addendum 15, now one player at each of the three small games under its roof
      'duck-pond': { price: 4, places: 8, minutes: 6, prizes: 0.35, crew: 1, pull: [1.6, 0.4, 0.7, 0.5] }, // minutes 3 and pull 1.6, 0.2, 0.7, 0.1 before Addendum 15. Small children play it and take their time, somebody older plays along, and there is a prize every time
      'star-toss': { price: 2, places: 6, minutes: 2, prizes: 0.12, crew: 1, pull: [1, 1, 1, 1.2] }, // minutes 1.5 before Addendum 15. The quick cheap game, rarely full, so it takes many who found another stall full
      'pony-dash': { price: 4, places: 7, minutes: 8, prizes: 0.18, crew: 1, pull: [1.4, 0.7, 0.9, 0.8] }, // minutes 4 before Addendum 15, as the water race
      'prize-patch': { price: 5, places: 3, minutes: 3, prizes: 0.4, crew: 1, pull: [1, 0.5, 0.9, 0.5] }, // places 4 and minutes 1.5 before Addendum 15: choosing the prize takes a while. A pulled peg says which prize, so nobody goes without one
    },
    // Plays a guest in the zone wants in an hour of the day with all of today's stalls there, by segment. Set anew for Addendum 15: 0.016, 0.016, 0.007 and 0.03 before
    rate: [0.04, 0.043, 0.018, 0.079],
    // That wish by the hour from 9:00, the same shape for everybody. More in the evening. Addendum 15 made the evening busier: 1.4, 1.6, 1.7, 1.7 and 1.5 from 18:00 before
    byHour: [0.6, 0.8, 1, 1, 1, 1, 1, 1, 1.1, 1.5, 1.8, 2, 2, 1.6],
    // Overseer's proposal: and by the day's weather. A storm that closes the grounds stops all of it for as long as it lasts
    byWeather: { fine: 1, normal: 1, hot: 1, rain: 0.5, storm: 0.7 },
  },

  concerts: {
    seats: 10_200, // ANCHOR (Celeste Center)
    ownDraw: 0.7, // design choice: share of ticket holders who would not have come otherwise
    companions: 0.42, // design choice: friends and family per ticket who come along and pay the gate
    drawSd: 0.1, // design choice
    freshNights: 10, // design choice: more ticketed nights than this split the same audience
    dilution: 0.7, // design choice: how fast extra nights thin each crowd
    arrivalHours: [7, 8, 9, 10], // 16:00 to 19:00, design choice
    // Defaults total about 57,000 tickets over ten nights. ANCHOR (Ohio 2022: 10 concerts, nearly 54,000 buyers)
    tiers: {
      none: { cost: 0, price: 0, draw: 0, show: 0 },
      local: { cost: 62_000, price: 20, draw: 3_000, show: 0.5 }, // design choice
      mid: { cost: 199_000, price: 36, draw: 5_550, show: 1.0 }, // design choice
      top: { cost: 575_000, price: 56, draw: 9_900, show: 1.6 }, // design choice
    },
    grandstandSeats: 6_000, // design choice: extra seats from the grandstand parcel
    grandstandDraw: 1.18, // design choice
  },

  staff: {
    wage: 11.3, // ANCHOR (Ohio 2026)
    hoursPerDay: 8, // ANCHOR (fact file wage estimate)
    gate: 270, sanitation: 230, maintenance: 90, other: 210, // total 800: ANCHOR (LSC). The split is a design choice
    gatePerHour: 14_500, // design choice: guests screened per hour at level 1.0
    gateNeed: 0.75, // design choice: a line forms above this share of throughput
    bagCheckSlowdown: 0.15, // design choice
    littering: 0.105, // design choice: litter added per hour at comfort density
    cleaning: 0.085, // design choice: litter removed per hour at sanitation level 1.0
  },

  money: {
    sponsorship: 500_000, // design choice
    sponsorshipRepWeight: 0.6, // design choice
    rentals: 2_200_000, // design choice, net of event costs. Iowa interim events earned $3.1M gross in FY2025
    outdoorBooths: 180, // design choice
    outdoorBoothFeet: 10, // design choice
    outdoorRentPerFoot: 130, // ANCHOR (Ohio 2026)
    indoorBooths: 220, // design choice
    indoorRent: 1_150, // ANCHOR range $900 to $1,500 (Ohio 2026)
    overhead: 6_790_000, // DERIVED: agency payroll $7.66M (FY2024 audit) less about $0.87M seasonal wages
    utilitiesFixed: 2_900_000, // design choice: about half of the agency's $2.75M utilities + $3.17M maintenance
    utilitiesPerGuest: 0.75, // design choice
    sanitationFixed: 160_000, // design choice
    sanitationPerGuest: 0.2, // design choice
    freeStages: 640_000, // design choice
    marketing: 425_000, // ANCHOR (Ohio 2022 and 2025)
    insurance: 580_000, // design choice
    premiums: 480_000, // design choice: about 3% of expenses, as at Minnesota FY2024
  },

  security: {
    hourlyRate: 66, // design choice: loaded cost of an officer or deputy
    fixed: 220_000, // design choice: command post, medics, radios. Paid even with no officers
    dayOfficers: 44, // design choice
    nightOfficers: [12, 15, 26, 8, 9, 12], // design choice, by zone, same every night by default
    dayNeedPerThousand: 1.15, // design choice: daytime officers per 1,000 guests on the grounds
    dayGapTension: 14, // design choice: tension at 18:00 after a day with no patrols
    dayGapSatisfaction: 4, // design choice: points lost with no daytime patrols
    needPerThousand: 3.2, // design choice: officers per 1,000 guests that count as full coverage
  },

  tension: {
    start: 10, // design choice
    heatCarry: 9, // design choice: added at 18:00 after a hot day
    moodCarry: 0.5, // design choice: per satisfaction point below 65
    teen: 111, // design choice: per hour at one unsupervised teen per comfort slot
    crowd: 9, // design choice: per hour per unit of density above crowdStart
    crowdStart: 0.8, // design choice
    litter: 6, // design choice
    dark: 13, // design choice: after 21:00, scaled by missing light and density
    queue: 4, // design choice
    beerShare: 0.2, // design choice: share of evening drink sales that is beer
    beer: 3.5, // design choice: per hour from 20:00 while beer is sold
    calm: 6, // design choice: natural cooling per hour
    officers: 17, // design choice: cooling per hour at full coverage
    officersMax: 1.25, // design choice: coverage beyond this adds nothing
    cameras: 2.5, // design choice
    lightsUpgrade: 0.2, // design choice: added lighting level
    activityTeens: 0.22, // design choice: unsupervised teens drawn into the late activity
    moodSd: 0.28, // design choice: night to night luck in the teen term
    amber: 40, // spec
    red: 70, // spec
  },

  incidents: {
    hourly: 0.5, // design choice: chance per hour in an uncovered zone at tension 100
    atRed: 0.5, // design choice: share of that chance right at the red line
    mix: { vandalism: 0.45, brawl: 0.46, panic: 0.09 }, // design choice
    bagCheckSerious: 0.6, // design choice: multiplier on brawl and panic odds with screening
    vandalismCost: [8_000, 30_000], // design choice
    brawlRefund: 85_000, // design choice
    panicRefund: 330_000, // design choice
    brawlReputation: 0.015, // design choice
    panicReputation: 0.06, // design choice
    vandalismReputation: 0.002, // design choice
    brawlPress: 0.04, // design choice: next-day demand loss
    panicPress: 0.12, // design choice
    brawlLeave: 0.35, // design choice: share of the zone's guests who go home
    coolTo: 35, // design choice: tension after police respond
  },

  policies: {
    bagCheckCost: 190_000, // DERIVED: Minnesota spent about 20% of its safety budget on detectors (FOX 9, 2020)
    cameraCost: 45_000, // design choice, per season
    lightsCost: 25_000, // design choice, per season
    activityCostPerNight: 5_000, // design choice
    chaperoneCut: 0.6, // spec: unsupervised teens cut by about 60%
    chaperoneConverted: 0.25, // design choice: of those, share who come back with an adult
    chaperoneGateCost: 45_000, // design choice: ID checks, per season
    chaperoneFamilyDrop: 0.01, // design choice: families turned away or put off after 18:00
    complaints: { bagChecks: 3, chaperone: 9, earlyClose: 5 }, // per 10,000 evening guests, design choice
    complaintToSatisfaction: 0.02, // design choice
  },

  promotions: {
    freeMorningNew: 0.07, // design choice: extra visits, share of the day's demand
    freeMorningEligible: 0.35, // design choice: share of morning visitors in the groups let in free
    freeMorningShift: 0.07, // design choice: later visitors who move to the free window
    freeMorningHours: 3, // design choice: 9:00 to 12:00
  },

  satisfaction: {
    start: 60, // design choice. Pairs below are [slope, cap], all design choices
    crowding: [22, 12],
    gateQueue: [20, 8],
    foodQueue: [18, 8],
    litter: [11, 8],
    heat: [5, 8], // flat hit on a hot day before relief
    price: [38, 14], // per unit of gate price above fair value
    menuPrice: [55, 8], // per unit of menu price above normal
    menuPriceBonusCap: 2.5, // most that cheap menus can add
    fullLots: [15, 5], // per unit of on-site lot use above fullLotsStart
    fullLotsStart: 0.85,
    parkingPrice: [6, 8], // per +100% of parking price
    rides: [30, 5], // per unit of downtime
    incidents: { vandalism: 1, brawl: 6, panic: 14, cap: 18 },
    landmarks: 7, // butter cow, gondola, Smokey Bear
    shows: [2.4, 5], // per show point
    food: [5, 14, 8], // base, slope on the food offer index, cap
    clean: [5, 5],
    fineDay: 1.5,
    reference: 73.4, // the season score that holds reputation at 1.0
  },

  reputation: {
    min: 0.8, max: 1.2, // spec
    perPoint: 0.014, // design choice: target reputation per satisfaction point
    adjust: 0.5, // design choice: share of the gap closed each winter
    shunPer: 1.25, // design choice: crowd lost per unit that the target falls below `min`. Without it a fair on the floor has nothing to lose
  },

  novelty: {
    decay: 0.005, // design choice: a fair with nothing new slips a little each year
    min: 0.93, max: 1.12, // design choice
  },

  // What guests think the adult gate is worth, as a multiple of $13. design choice
  fairValue: {
    food: 0.35, shows: 0.06, novelty: 0.8,
    defaultShow: 0.842, // mean show points per day in the default line-up
  },

  loan: {
    principal: 2_000_000, // spec
    rate: 0.08, // spec
    years: 5, // spec
    startCash: 600_000, // design choice
    restructurePenalty: 0.1, // design choice: added to the balance after a first miss
    restructureExtraYears: 1, // design choice
    parcelSaleShare: 0.7, // design choice
    missesAllowed: 1, // spec: a second miss ends the run
    stormDays: 3, // design choice, Addendum 7 H3: storm days in a season that let one payment wait. Used only with the `stormClause` switch on
  },

  // Names are placeholders. All prices and effects are design choices unless marked.
  parcels: [
    { id: 'armory', name: 'Armory Lot', price: 180_000, upkeep: 6_000, build: 0, novelty: 0,
      effect: 'More on-site parking', spaces: 850 }, // spaces: ANCHOR (Ohio turned an armory into 850 spaces in 2024)
    { id: 'campground', name: 'Bluebell Campground', price: 1_350_000, upkeep: 45_000, build: 1, novelty: 0.004,
      effect: 'Camping income', camping: 340_000 },
    { id: 'shuttle', name: 'North Shuttle Lot', price: 260_000, upkeep: 12_000, build: 0, novelty: 0,
      effect: 'Park-and-ride buses cost less and carry more', busDiscount: 0.35, busCapacity: 2_500 },
    { id: 'southmidway', name: 'South Midway', price: 1_600_000, upkeep: 90_000, build: 1, novelty: 0.022,
      effect: 'More rides and Midway room, busier nights', rideBoost: 0.14, midwayComfort: 3_000, teenPull: 0.06 },
    { id: 'frontage', name: 'Firefly Food Frontage', price: 900_000, upkeep: 40_000, build: 1, novelty: 0.012,
      effect: 'Sixteen more prime food lots', foodLots: 16 },
    { id: 'grandstand', name: 'Grandstand Field', price: 2_400_000, upkeep: 120_000, build: 1, novelty: 0.015,
      effect: 'Bigger concert crowds', grandstand: true },
    { id: 'farm', name: 'Discovery Farm', price: 1_100_000, upkeep: 60_000, build: 1, novelty: 0.024,
      effect: 'Family draw and happier guests', satisfaction: 1.2 },
    { id: 'village', name: 'Vendor Village', price: 350_000, upkeep: 14_000, build: 0, novelty: 0,
      effect: 'Forty more RV hookups, better applicants, vendor lot moves off guest parking', hookups: 40, applicantQuality: 0.05, freesVendorLot: true },
  ],

  // ---------------------------------------------------------------------------------------------
  // Addendum 2. Everything below is neutral in the `today` start unless its systems are switched on.
  // ---------------------------------------------------------------------------------------------

  starts: {
    default: 'rundown', // spec: the game's default start
    todayVisitors: 1_027_000, // DERIVED: this model's own mean season in the `today` start
    rundown: {
      reputation: 0.8, // spec: starts at its floor
      lots: { back: 40, prime: 20, hall: 7 }, // spec: about half of the 134 food lots
      popups: 45, // design choice: of the 67 stands, so 67% are grade 1. The rest are grade 2
      items: [0, 1, 6, 7, 8, 14, 15, 17], // design choice: the few items a neglected fair still has
      hallStage: 0, // spec: one hall open at half its booths
      landmarks: 0.4, // design choice: condition, 1.0 is fully restored
      carnival: 0, // spec: a budget outfit
      crowdIndex: 0.6, // design choice: payroll is sized for a crowd about 60% of today's
      wear: 0.5, // design choice: older rides
      rideMix: [0.3, 0.27, 0.43], // design choice: heavy on small rides
      sponsors: ['midway', 'packages'], // design choice: the only takers at a neglected fair
      // Opening settings a new manager inherits. design choice.
      gatePrice: 10,
      marketing: 250_000,
      rvHookups: 20,
      officerScale: 0.6,
      concerts: ['local', 'none', 'local', 'mid', 'local', 'none', 'none', 'local', 'none', 'local', 'mid', 'none'],
    },
  },

  // What it costs to run a smaller, partly closed fair. Fixed cost factor = floor + site x open share + crowd x crowd index^power.
  site: {
    costFloor: 0, // design choice
    costSite: 0.42, // design choice: share that follows what is open
    costCrowd: 0.58, // design choice: share that follows the size of the crowd
    costCrowdPower: 2, // design choice
    staffFloor: 0.25, // design choice: share of the 800 seasonal staff needed whatever the crowd
    crowdFall: 0.15, // design choice: payroll grows at once with the crowd and shrinks this fast
    weights: { lots: 0.35, booths: 0.25, landmarks: 0.15, carnival: 0.25 }, // design choice: open share
    rentalsFloor: 0.35, // design choice: share of offseason rentals that needs no exhibit hall
    comfortFloor: 0.8, // design choice: room to move with nothing repaired
    landmarkPull: 0.04, // design choice: demand lost with every landmark in ruins
    hallPull: 0.03, // design choice: demand elasticity to booths open
    ridePull: 0.05, // design choice: demand elasticity to the ride lineup
  },

  // Capital projects. All prices are design choices, set below the cost of most parcels.
  projects: {
    lotRepair: { back: 4_000, prime: 8_000, hall: 6_000 }, // per closed lot
    list: [
      { id: 'dairy', name: 'Butter cow hall restoration', price: 60_000, landmarks: 0.2 },
      { id: 'chairlift', name: 'Chairlift overhaul', price: 90_000, landmarks: 0.2 },
      { id: 'park', name: 'Nature park restoration', price: 70_000, landmarks: 0.2 },
      { id: 'hall1', name: 'Finish the first exhibit hall', price: 80_000, hallStage: 1 },
      { id: 'hall2', name: 'Reopen the second exhibit hall', price: 160_000, hallStage: 2 },
      { id: 'hall3', name: 'Reopen the third exhibit hall', price: 160_000, hallStage: 3 },
    ],
  },

  // Vendor grades: popup is 1, local 2, established 3, iconic 4 (spec).
  grades: {
    popupOffer: 0.35, // design choice: a pop-up adds this share of a full stand to the food offer
    shabbyFrom: 0.25, // design choice: share of grade 1 stands where the fair starts to look shabby
    shabby: [5, 2.5], // design choice: satisfaction lost per unit of share above that, cap
    foodCapCut: 0.6, // design choice: share of the food bonus cap lost if every stand were grade 1
    goodYear: 1.05, // design choice: take-home against a normal year at 15% that counts as earning well
    normalTake: 0.2, // DERIVED: 35% margin less a 15% fee
    streak: 2, // spec: good seasons in a row before a step up
    climb: [0.8, 0.85, 0.95], // design choice: yearly chance to step up from grade 1, 2, 3 once the streak is met
    climbSpan: 0.35, // design choice: take-home above goodYear, in normal years, that gives the full chance
    climbFee: 7, // design choice: exp(-slope * (fee - 15%)), less money to reinvest
    qualityStep: 0.6, // design choice: share of the gap to the next grade's average quality closed by a step up
    // Outside applicants by grade when the systems are on. design choice.
    applicantItems: [0.3, 0.42, 0.28], // drinks, meals, snacks, as for the original applicants
    popupRange: [0.03, 0.95], // design choice: limits on any grade share
    popupShare: 0.6, // at reputation 0.8, a 15% fee and normal sales
    popupRep: 3.5, // fewer per unit of reputation
    popupSales: 0.12, // fewer per unit of sales per stand above normal
    popupFee: 2.5, // more per unit of fee above 15%
    polishedShare: 0.25, // grade 3 share of the rest at reputation 0.8
    polishedRep: 1.0,
    polishedFee: 3.0,
    extraApplicants: 22, // pop-ups that turn up on top of the normal pool, whatever the fair's name
  },

  // Food items: name, category (0 drinks and frozen, 1 meals, 2 snacks and sweets). The list is a design choice.
  // Lemonade, fries and food on a stick are among Ohio's real top sellers in 2026 (Top state fairs rides and vendors.md).
  items: {
    list: [
      ['lemonade', 0], ['soda and slushes', 0], ['ice cream', 0], ['milkshakes', 0], ['beer and wine', 0], ['iced coffee and tea', 0],
      ['corn dogs', 1], ['burgers', 1], ['pizza', 1], ['barbecue', 1], ['sausages', 1], ['chicken', 1], ['tacos', 1], ['gyros', 1],
      ['fries', 2], ['funnel cakes', 2], ['kettle corn', 2], ['cotton candy', 2], ['donuts', 2], ['cheese curds', 2], ['cream puffs', 2],
    ],
    duplicate: 0.72, // design choice: n stands of one item draw n^0.72 as much as one
    spread: 0.16, // design choice: how strongly a bunched list cuts a category's spending
    offerPower: 0.09, // design choice: food offer index from the share of items on sale
    newBump: 0.18, // design choice: extra draw of an item in its first year
    newFade: 0.5, // design choice: share of the bump left each later year
    curation: 0.25, // design choice: how much a missing item counts when the fair picks for variety
  },

  rides: {
    classes: ['thrill', 'family', 'kiddie'],
    // ANCHOR: 22 thrill, 12 family, 14 kiddie and 7 untagged of 55 (ohio_rides.csv, ohio_north_carolina.md). The untagged seven are
    // classed by height limit as 2 thrill, 2 family and 3 kiddie (design choice). The rides themselves are in src/data/ohio_rides.ts.
    today: [24, 14, 17],
    // Heights in each segment: inches, share of the riders. Families are part small children, part older children, part parents. design choice.
    heights: [[[40, 0.45], [50, 0.3], [66, 0.25]], [[67, 1]], [[65, 1]], [[64, 1]]],
    lowLimit: 42, // design choice: riders shorter than this count as small children
    familyPenalty: [9, 4], // design choice: satisfaction lost per unit of missing choice for small children, cap (weighted by family share)
    // What each segment comes for: thrill, family, kiddie. design choice.
    taste: [[0.15, 0.35, 0.5], [0.65, 0.3, 0.05], [0.1, 0.7, 0.2], [0.8, 0.18, 0.02]],
    depth: 0.42, // design choice: spend follows class strength to this power
    duplicate: 0.4, // design choice: a second copy draws this share of the first, a third the square of it
    ageLoss: 0.025, // design choice: appeal lost per year of age
    ageFloor: 0.4, // design choice
    newBump: 0.3, // design choice
    newFade: 0.5, // design choice
    arrivalAge: 2, // design choice: a carnival swaps in nearly new rides
    // Carnival contracts: rides, how many are swapped each winter, share of today's crowd it wants to see first, opening ages. design choice.
    contracts: [
      { name: 'budget', rides: 26, swaps: 1, crowd: 0, copies: 6, age: 16 },
      { name: 'regional', rides: 40, swaps: 3, crowd: 0.6, copies: 2, age: 9 },
      { name: 'major', rides: 55, swaps: 5, crowd: 0.75, copies: 0, age: 7 },
    ],
  },

  halls: {
    booths: [50, 100, 160, 220], // design choice: booths open at each stage. 220 is the `today` count above
    /**
     * Booth categories. Rents sit in the ANCHOR range of $900 to $1,500 (Ohio 2026) and average $1,150 over the default mix.
     * Appeal, push and hold run 0 to 1. Pool is the most booths that ever apply. All design choices.
     * Every category has the same saturation share and the same annoyance per booth past it.
     */
    categories: [
      { id: 'home', name: 'Home improvement', rent: 1_450, appeal: 0.25, push: 0.8, hold: 0.3, saturation: 0.2, pool: 80 },
      { id: 'insurance', name: 'Insurance and financial', rent: 1_400, appeal: 0.1, push: 0.85, hold: 0.2, saturation: 0.2, pool: 80 },
      { id: 'outreach', name: 'Outreach: churches, causes, parties', rent: 900, appeal: 0.3, push: 0.5, hold: 0.3, saturation: 0.2, pool: 80 },
      { id: 'cookware', name: 'Cookware demos', rent: 1_300, appeal: 0.6, push: 0.55, hold: 0.9, saturation: 0.2, pool: 70 },
      { id: 'cleaning', name: 'Cleaning products', rent: 1_200, appeal: 0.45, push: 0.6, hold: 0.6, saturation: 0.2, pool: 70 },
      { id: 'gadgets', name: 'As-seen-on-TV gadgets', rent: 1_300, appeal: 0.55, push: 0.65, hold: 0.6, saturation: 0.2, pool: 90 },
      { id: 'candy', name: 'Bulk candy', rent: 1_000, appeal: 0.85, push: 0.1, hold: 0.4, saturation: 0.2, pool: 50 },
      { id: 'crafts', name: 'Crafts and local makers', rent: 900, appeal: 0.9, push: 0.1, hold: 0.7, saturation: 0.2, pool: 80 },
      { id: 'health', name: 'Health and massage', rent: 1_100, appeal: 0.5, push: 0.5, hold: 0.5, saturation: 0.2, pool: 60 },
      { id: 'public', name: 'Public agencies and schools', rent: 900, appeal: 0.65, push: 0.1, hold: 0.6, saturation: 0.2, pool: 60 },
    ],
    /**
     * Addendum 7 H7, used only with the `hallsByCrowd` switch on: how much families, adults, seniors and teens like each category, in the
     * order above, and how rain changes that. At today's crowd the averages match `appeal`. Tastes are by age group, as for rides. Rent,
     * pushiness and saturation do not depend on who comes. design choice.
     */
    crowd: [
      { likes: [0.2, 0.35, 0.2, 0.05], rain: 1 }, // home improvement
      { likes: [0.1, 0.12, 0.1, 0], rain: 1 }, // insurance and financial
      { likes: [0.3, 0.3, 0.35, 0.2], rain: 1 }, // outreach
      { likes: [0.35, 0.7, 1, 0.25], rain: 1.4 }, // cookware demos: somewhere to stand and watch while it pours
      { likes: [0.3, 0.5, 0.75, 0.2], rain: 1.3 }, // cleaning products
      { likes: [0.65, 0.6, 0.2, 0.7], rain: 1.6 }, // gadgets
      { likes: [1, 0.8, 0.5, 1], rain: 0.75 }, // bulk candy
      { likes: [0.75, 1, 1, 0.6], rain: 1 }, // crafts and local makers
      { likes: [0.1, 0.7, 1, 0.2], rain: 1.4 }, // health and massage: a seat indoors
      { likes: [1, 0.45, 0.4, 0.4], rain: 0.65 }, // public agencies and schools
    ],
    todayMix: [28, 22, 24, 20, 18, 24, 20, 28, 18, 18], // design choice, 220 booths
    pushCost: 0.5, // design choice: points of appeal undone by full pushiness
    points: 10, // design choice: satisfaction per unit of hall score for a guest who spends the whole day indoors
    annoyance: 30, // design choice: the same per unit of share past saturation, for every category
    sizePower: 0.4, // design choice: a small hall is less of a day out
    holdPull: 0.25, // design choice: how far demos slow departures of guests who are indoors
    rentSlope: 1.6, // design choice: applicants lost per +100% rent over market
    vacancy: 1.0, // design choice, Addendum 7 H5: share of booths left empty per +100% rent over market, for every category. Used only with the `rentVacancy` switch on
    applicantPower: 2, // design choice: applicants follow reputation x crowd to this power
  },

  ownStands: {
    categories: [1, 0, 1, 2], // design choice: what each new stand sells
    weight: 1.45, // design choice: relative sales, as a grade 3 stand on a prime lot
    quality: 0.75, // design choice
    capacityPerHour: 1_420, // design choice, as a grade 3 stand
    minPrice: 0.05, // design choice: floor that keeps the stock formula finite
    stock: 0.35, // design choice: food cost as a share of market-price sales
    laborPerDay: 3_750, // design choice
    setup: 4_800, // design choice, per stand per season
    newDemand: 0.35, // design choice: share of the sales won by a low price that is new spending. The rest comes from private stands
    localBonus: [0.7, 0.25], // design choice: satisfaction from local products at full effect, share reached per stand
    cheapBonus: 0.35, // design choice: satisfaction per stand at a price of zero
    most: 8, // design choice
    undercut: 0.09, // design choice: extra chance a rival in the category quits, per stand, at a price of zero
  },

  sponsors: {
    /**
     * Assets and what each earns a year at today's crowd and name. The five marked `opening` total $500,000.
     * ANCHOR for the kinds of asset only: Ohio's 2026 map has a lottery-sponsored chairlift and a soft-drink-sponsored midway
     * (ohio_north_carolina.md). Ohio's sponsorship income is unpublished. Iowa reported $1.8M in FY2025. Values are design choices.
     */
    assets: [
      { id: 'midway', name: 'Midway naming rights', value: 120_000, zone: 2, opening: true },
      { id: 'chairlift', name: 'Chairlift naming rights', value: 60_000, zone: 3, opening: true },
      { id: 'hall', name: 'Concert hall naming rights', value: 110_000, zone: 5, opening: true },
      { id: 'days', name: 'A sponsor for each day', value: 90_000, zone: -1, opening: true },
      { id: 'packages', name: 'Booth and banner packages', value: 120_000, zone: 4, opening: true },
      { id: 'stages', name: 'Free stage naming rights', value: 55_000, zone: 1, opening: false },
      { id: 'gates', name: 'Gate naming rights', value: 50_000, zone: 0, opening: false },
      { id: 'kids', name: "Kids' area naming rights", value: 45_000, zone: 3, opening: false },
      { id: 'drinks', name: 'Official soft drink (exclusive)', value: 130_000, zone: -1, opening: false },
      { id: 'drones', name: 'Drone show sponsor (needs a booked show)', value: 45_000, zone: -1, opening: false }, // Addendum 3
    ],
    crowdPower: 1.0, // design choice: offers follow the crowd
    repPower: 1.6, // design choice
    moodPer: 0.008, // design choice: per satisfaction point from the reference score
    moodRange: [0.75, 1.15], // design choice
    interest: 0.99, // design choice: chance a sponsor bids for an asset at today's crowd and name
    interestPower: 0.9, // design choice: that chance follows crowd x reputation to this power
    noiseSd: 0.06, // design choice
    termDiscount: [1, 0.96, 0.93], // design choice: yearly pay on a one, two or three year deal
    incidentHere: 0.28, // design choice: cut to the next offer after a fight or panic in the asset's own zone
    incidentElsewhere: 0.1, // design choice: cut for any other asset
    incidentInterest: 0.05, // design choice: chance of a bid lost after a serious incident
    accidentCut: 0.25, // design choice: cut everywhere after a ride accident
    crowdedShare: 0.75, // design choice: share of naming value sold before the fair feels like an ad
    clutter: [6, 1.5], // design choice: landmark points lost per unit of share past that, cap
    exclusiveSpend: 0.05, // design choice: drink sales lost under an exclusive
    exclusiveItems: 2, // design choice: drink items that leave the menu
    exclusiveLeave: 0.07, // design choice: extra chance a drink vendor quits
  },

  // ---------------------------------------------------------------------------------------------
  // Addendum 3. Off by default: no deal days and no closing show.
  // ---------------------------------------------------------------------------------------------

  // ANCHOR for the idea and the default price: Ohio 2026 ran a $3 item at every food vendor on both Thursdays
  // (ohio_food_vendors.csv, 64 vendors and 102 items). No sales figures are published, so the effects are design choices.
  dealDay: {
    defaultPrice: 3, // ANCHOR (Ohio 2026)
    prices: [2, 5], // spec: lowest and highest deal price a player can set
    itemPrice: 8, // design choice: average price of a normal food purchase
    maxDepth: 1.3, // design choice
    lift: 0.078, // design choice: extra visits at $3 for a group of average price sensitivity
    sensitivityPower: 1.5, // design choice: the price-sensitive groups respond most
    freshDays: 2, // design choice: deal days a season before the draw thins
    fade: 0.85, // design choice
    share: 0.36, // design choice: share of purchases made at the deal price
    moreItems: 0.29, // design choice: extra purchases per head at $3 with every kind of food on sale
    varietyWeight: 0.4, // design choice: how much of that depends on variety
    effort: 0.45, // design choice: kitchen time saved by a smaller portion, against its smaller price
    // On a day already near its parking cap the draw mostly replaces full-price guests. Lot use where that starts, and where it is complete.
    crowdedOut: [0.68, 0.97], // design choice
    taste: 1.9, // design choice: satisfaction from trying more stands, with every kind of food on sale
    thinMargin: 0.075, // design choice: extra cost per dollar sold on a deal day at $3
    passing: { popup: 1.3, local: 1.15, established: 0.98, iconic: 0.86 }, // design choice: who gains from the passing trade
    tolerated: 2, // spec: a couple of deal days are fine
    leave: { popup: 0, local: 0.004, established: 0.012, iconic: 0.022 }, // design choice: extra chance to quit per day past that at $3
  },

  // The closing show. Every number is a design choice. No figure for cost or effect was found in the research.
  show: {
    hour: 13, // spec: 22:00
    cost: { fireworks: 12_000, drones: 30_000 }, // design choice, the spec's starting points, kept
    cancelShare: 0.5, // spec
    droneWind: 0.05, // design choice: extra chance that wind grounds the drones
    exitCrewCost: 2_500, // design choice: traffic and parking crew at full strength, per show night
    stay: 0.56, // design choice: share of those leaving in the three hours before who stay on
    stayFrom: 10, // spec: 19:00, three hours before
    arrivals: [0.035, 0.13], // design choice: extra evening arrivals, Sunday to Thursday and Friday to Saturday
    arrivalsFrom: 9, // design choice: 18:00
    freshNights: 4, // design choice: nights a season before the pull fades
    fade: 0.5, // design choice
    showSpend: 0.6, // design choice: food and ride spending in the show hour, while people watch
    bonus: [15, 4], // design choice: satisfaction per unit of the day's guests who see it, cap
    letdown: 3, // design choice: the same, lost when a show is cancelled
    viewing: [3, 0], // design choice: people gather in the park and the gate plaza
    gather: 0.25, // design choice: share of other outdoor zones that moves there for the show
    exitBase: 9_000, // design choice: guests the exits clear without a queue and with no crew
    exitCrew: 28_000, // design choice: extra guests cleared with a full crew
    leanCrew: 0.25, // design choice: what the experiments call lean exit staffing
    exitQueue: [5, 4], // design choice: satisfaction lost per unit of overload at the exits, cap
    pressureFrom: 11, // design choice: 20:00
    pressure: 3, // design choice: tension per hour at comfort density on a show night
    noise: { fireworks: 40, drones: 0 }, // design choice: complaints from livestock exhibitors and neighbours, per show
  },

  // ---------------------------------------------------------------------------------------------
  // Addendum 4. Off by default: no cards on the calendar.
  // ---------------------------------------------------------------------------------------------

  themes: {
    shifted: 0.3, // design choice: share of a discount day's extra visits that come from other days of the season
    repeat: 0.6, // design choice: draw and goodwill of each further use of a card in a season
    goodwillCap: 9, // design choice: satisfaction points a season of themed days can add, summed over its days
    crowdedOut: [0.8, 1.0], // design choice: parking use where a card starts to replace full-price guests, and where it does so fully
    kidsFrom: 0.6, // design choice: small-child ride index at which Kids Day draws nobody
    kidsMost: 1.4, // design choice
    /**
     * The cards. Prices and dates follow Ohio's 2026 special days where one exists (ANCHOR: ohio_daily_events_2026.md and SPEC.md).
     * No attendance by day is published, so every effect is a design choice.
     * lift: extra visits by segment. pays: gate paid against normal, by segment (0 is free). arrive: positive is later, negative earlier.
     */
    cards: {
      senior: { // ANCHOR: free senior ticket on a Tuesday. Lift and goodwill are unchanged from the original senior day
        name: 'Senior Day', discount: true, cost: 0, goodwill: 1.5, lift: [0, 0, 0.75, 0], pays: [1, 1, 0, 1],
        bring: { from: 2, to: 1, per: 0.25 }, heatRisk: 1.42,
      },
      freeMorning: { // the original free morning, see `promotions`
        name: 'Free Morning', discount: true, cost: 0, goodwill: 1.5, lift: [0, 0, 0, 0], pays: [1, 1, 1, 1], freeMorning: true,
      },
      seniorMorning: { // the two original promotions on one day, kept for experiment 8
        name: 'Senior Day with a free morning', discount: true, cost: 0, goodwill: 1.5, lift: [0, 0, 0.75, 0], pays: [1, 1, 0, 1],
        bring: { from: 2, to: 1, per: 0.25 }, heatRisk: 1.42, freeMorning: true,
      },
      family: { // ANCHOR: $10 adults, children 12 and under free, $20 wristbands until 17:00, on a Monday
        name: 'Family Discount Day', discount: true, cost: 3_000, goodwill: 1.2, lift: [0.27, -0.01, -0.01, 0.01], pays: [0.7, 0.88, 0.95, 0.92],
        rides: { price: 20 / 38, from: 0, to: 8, segments: [0, 1, 2, 3] }, leaveEarly: 0.12,
      },
      veterans: { // ANCHOR: free with ID on the first Sunday
        name: 'Veterans and Military Day', discount: true, cost: 5_000, goodwill: 2.5, lift: [0.03, 0.09, 0.03, -0.02], pays: [0.98, 0.93, 0.9, 1],
        calm: { teens: 0.15, presence: 1.7 },
      },
      college: { // ANCHOR: $10 with a student ID on the second Thursday
        name: 'College Student Day', discount: true, cost: 3_000, goodwill: 0.8, lift: [0, 0.2, 0, 0], pays: [1, 0.87, 1, 0.98],
        arrive: 0.13, eveningFood: 1.04, beer: 1.4, latePressure: 1,
      },
      kids: { // ANCHOR: $2 rides at the kids' attractions from 11:00 to 14:00 on opening day
        name: 'Kids Day', discount: true, cost: 6_000, goodwill: 1, lift: [0.13, 0, 0, 0], pays: [0.98, 1, 1, 1], needsKiddieRides: true,
        rides: { price: 0.6, from: 2, to: 5, segments: [0] },
      },
      sensory: { // ANCHOR: quieter rides from 9:00 to 14:00 on the first Thursday
        name: 'Sensory Friendly Morning', discount: false, cost: 2_500, goodwill: 1.2, lift: [0.008, 0, 0, 0], pays: [1, 1, 1, 1],
        quietRides: { to: 5, spend: 0.93 },
      },
      charity: { // ANCHOR: a donation brings a buy-one-get-one ticket on the second Friday
        name: 'Charity Drive Day', discount: true, cost: 3_000, goodwill: 1.6, lift: [0.13, 0.12, 0.08, 0.1], pays: [0.87, 0.87, 0.9, 0.88],
      },
      cause: { // ANCHOR: awareness and sponsor days with no discount on a Friday and both Saturdays
        name: 'Cause Day', discount: false, cost: 1_000, goodwill: 0.5, lift: [0, 0, 0, 0], pays: [1, 1, 1, 1],
      },
    },
    /**
     * Addendum 13, only with `balance.calendar`: what takes the place of the numbers above, so that a card on its best weekday does not lose money in its first
     * season. All are design choices. Most cards bring the guests they always did and cut the price less, because a guest who pays little also costs money to
     * host, in that season and in the next. A card that is not here was level already. Beside these numbers the rule counts a card's extra guests on a
     * weekday's crowd, so that a Saturday brings no more of them than a Tuesday, and thins them past six themed days in a season. `levels.themes` says how much of all this a level gets.
     */
    now: {
      freshDays: 6, // themed days a season before each one is less of an event
      fade: 0.1, // as for deal days and shows: past those, each brings (freshDays / days) to this power of its guests. The gentlest in steps of 0.05 that leaves twelve themed days clearly under the best six. Without it they earned $5,000 more at today's fair
      cards: {
        family: { pays: [0.9, 0.95, 0.98, 0.97] }, // were 0.7, 0.88, 0.95 and 0.92, which lost $30,000 at the run-down fair and $61,000 at today's on a Monday
        senior: { bring: { from: 2, to: 1, per: 1.5 } }, // was 0.25: paying guests for each extra senior. Free stays free, so somebody has to come along who pays. It lost $24,000 and $52,000
        freeMorning: { morning: { more: 0.07, free: 0.23 } }, // free was 0.35, `promotions.freeMorningEligible`. It lost $12,000 and $23,000. `more` is as it was
        charity: { pays: [0.91, 0.91, 0.93, 0.92] }, // were 0.87, 0.87, 0.9 and 0.88. It lost $10,000 and $14,000
        kids: { cost: 1_000 }, // was 6,000. The run-down fair has too few rides for small children to win that back
        veterans: { cost: 2_000, pays: [0.99, 0.95, 0.92, 1] }, // were 5,000, and 0.98, 0.93, 0.9 and 1. It lost $6,000 at both
        cause: { lift: [0.003, 0.003, 0.003, 0.003] }, // was 0: the people behind the cause come too, about as many as pay for the booths. With nobody it cost the same on every day, a Saturday too
      } as Partial<Record<CardId, Partial<ThemeCard>>>,
    },
    // ANCHOR: Ohio 2026, one card for each named day (the first Thursday also had a kids' day). null is an unnamed day.
    ohio2026: ['kids', 'sensory', 'cause', 'cause', 'veterans', 'family', 'senior', null, 'college', 'charity', 'cause', null],
  },

  // ---------------------------------------------------------------------------------------------
  // Addendum 5. None of it acts in the `today` start with the later systems neutral.
  // ---------------------------------------------------------------------------------------------

  // E1. What a player can do between two hours. The changes themselves reuse the settings above.
  midday: {
    closeLeave: 0.25, // design choice: share of a zone's guests who go home when the player closes it early, below a fight's 0.35
  },

  // E3. Vendor mood, a readout of the winter decision to come. Nothing here changes an outcome.
  mood: {
    unhappyBelow: 86, // design choice: mood under which a vendor counts as unhappy, so a chance of leaving above about one in seven
    bands: [40, 65, 86], // design choice: under these a vendor is ready to leave, unhappy, uneasy. The rest are settled
    smallestGroup: 3, // design choice: a grade with fewer stands than this does not speak up
    // design choice: share of a grade that has to be unhappy for each warning, in order
    warnings: [['note', 0.28], ['letter', 0.5], ['complaint', 0.65]],
    groups: ['the pop-up stands', 'the trailer owners', 'the established operators', 'the signature stands'], // placeholders
    settle: 1, // design choice: how far a vendor counts on normal trade for the days still to come. 0 would project today's pace
    weatherExcuse: 0.5, // design choice: share of the points lost to weather that nobody blames on the fair
    reactStep: 0.025, // design choice: how much the reacting manager lowers commission for each warning
  },

  // E4. Concert acts. The roster is in src/data/acts.ts. Used only when the policy has a bill.
  acts: {
    pricePower: 2.5, // design choice: with no limit on seats, ticket income peaks at an act's reference price. Higher is a sharper peak
    night: [0.94, 1, 1, 1.02, 1.1, 1.15, 0.97], // Mon..Sun, design choice: ticket demand by night, a Tuesday is the reference
    nightWeight: { local: 1, regional: 0.9, national: 0.6, headliner: 0.2 }, // design choice: fans of a big name come on any night
    weather: { fine: 1, normal: 1, hot: 0.99, rain: 0.97, storm: 0.9 }, // design choice, storm as for the original tiers
    // Who buys the tickets, by segment: families, adults, seniors, teens. design choice. This is all an audience is.
    audiences: {
      'kids and families': [0.74, 0.16, 0.04, 0.06],
      'teens and young adults': [0.06, 0.42, 0, 0.52],
      adults: [0.1, 0.74, 0.06, 0.1],
      'older adults': [0.04, 0.38, 0.54, 0.04],
    },
    show: { local: 0.5, regional: 0.95, national: 1.25, headliner: 1.6 }, // design choice: show points, on the original scale of 0.5, 1.0 and 1.6
    freeOwnDraw: 0.35, // design choice: share of a free show's crowd that came to the fair for it. The rest were there anyway
    buzz: 0.0000006, // design choice, small on purpose: lift in every day's demand per ticket of draw above buzzFrom
    buzzFrom: 6_000, // design choice
    buzzCap: 0.02, // design choice
    freshStars: 2, // design choice: headliners a season before they share the same fans and wallets
    starFade: 0.2, // design choice
    deposit: 0.5, // spec: half in winter
  },

  // E2. Ride capacity and lines. Riders an hour by kind of ride are in src/data/ohio_rides.ts.
  // Real prices: $1 a credit and at least 3 credits a ride in 2022, a $38 wristband in 2026. Capacities are not published.
  lines: {
    wristbandRides: 12, // design choice: rides a wristband holder takes, so about $3.17 each at $38
    payPerRide: 4.5, // design choice around the ANCHOR of at least 3 credits a ride at $1 (Ohio 2022)
    wristbandShare: [0.6, 0.4, 0.1, 0.65], // design choice: share of ride spending that is wristbands, by segment
    bands: [42, 55], // design choice: under 42 inches is a small child, under 55 an older child
    patience: [25, 35, 45], // design choice: minutes guests will wait: small children, older children, everyone else
    repairHours: 2, // design choice: hours to fix a ride at maintenance level 1.0
    ordinaryAge: 7, // design choice: the major contract's opening age, where a ride breaks as often as the Midway's wear implies
    frailPerYear: 0.09, // design choice: more breakdowns per year of age past that, fewer for newer rides
    frailLeast: 0.4, // design choice
    satisfaction: [7, 5], // design choice: points lost per hour in ride lines per visitor, cap
    test: { oldRidesReputation: 0.756 }, // used by experiment 38 only: the reputation that draws 75% of today's crowd to the old rides
  },

  // ---------------------------------------------------------------------------------------------
  // Addendum 6. None of it acts in the `today` start with the later systems neutral. Each part has its own switch in FairState.parts.
  // Addendum 16 counts restrooms and shade there too, behind `balance.todaysGrounds`.
  // ---------------------------------------------------------------------------------------------

  grounds: {
    neglected: 0.5, // spec for the butter display (its lift is halved), the same for the other landmarks: condition before their project is done
  },

  // F1. Building counts by zone are in src/data/ohio_restrooms.ts. Visit rates, fixture counts and prices are not published.
  restrooms: {
    // Visits per guest-hour: families, adults, seniors, teens. design choice. The gaps between groups come only from age: small children
    // and older adults go more often.
    visitsPerHour: [0.3, 0.22, 0.32, 0.2],
    afterMeal: 0.2, // design choice: more visits in an hour, per unit of meal appetite above 1 in the hour before
    beerVisits: 0.2, // design choice: visits per dollar of evening beer sold
    fixtures: 16, // design choice: fixtures in one building
    visitsPerFixture: 27, // design choice: visits one fixture serves in an hour
    visitsPerPortable: 20, // design choice: a unit is one fixture, and slower to use
    accessibleShare: 0.05, // ANCHOR (U.S. Access Board guide to the ADA standards: at least 5% of the single-user units in each cluster)
    walk: 1.5, // design choice: minutes to a neighboring zone, counted as waiting
    walkRounds: 3, // design choice: times the overflow looks again for a neighbor with room
    patience: 12, // design choice: minutes a guest will stand in line
    goHome: 0.15, // design choice: share of those who give up who leave the fair. The rest hold on or go later
    weight: [1.3, 0.85, 1, 0.7], // design choice: how much each segment minds. Families the most (spec)
    lines: [14, 5], // design choice: satisfaction lost per hour of waiting per visitor, cap
    condition: [4.5, 5], // design choice: satisfaction lost when every building used is as bad as it can be, cap
    portablePenalty: 2.5, // design choice: satisfaction lost if every visit were to a portable unit, however clean
    wear: 0.45, // design choice: condition lost in an hour with every fixture busy
    restore: 0.37, // design choice: condition a full complement of attendants restores in an hour
    attendantsPerBuilding: 2, // design choice. Paid the seasonal wage for the usual shift
    unitRent: 600, // design choice: one portable unit for the season, with daily service
    accessibleRent: 950, // design choice
    repair: 10_000, // design choice: to reopen one closed building
    build: 150_000, // design choice: a new building
    mostNew: 2, // spec: new buildings in any one zone
    test: { portables: [20, 0, 30, 25, 30, 20] }, // used by experiment 47 only: enough units to clear the run-down fair's lines
  },

  // F2. ANCHOR for the prices, the hours and the two stations (Ohio 2026 rides page). Capacity and ridership are not published.
  chairlift: {
    oneWay: 5, roundTrip: 8, // ANCHOR (Ohio 2026: $5 one way, $8 round trip, apart from the wristband. A one-way ticket was $3 in 2024)
    lastHour: 13, // ANCHOR (Ohio 2026: runs 9:00 to 22:00), as an hour index
    stations: [3, 0], // ANCHOR (Kiddieland and near the Cardinal Gate)
    fullCrew: 5, // spec: at each station
    leastCrew: 2, // spec: with fewer at either station it cannot run
    perMissing: 0.2, // design choice: share of a station's capacity lost for each attendant short
    capacity: 450, // design choice: riders an hour each way, a two-seat chair every 16 seconds
    perGuestHour: 0.0118, // design choice: tickets wanted per guest-hour at the 2026 prices
    pricePower: 2, // design choice: ticket income peaks at the 2026 price when chairs are no limit. Higher is a sharper peak
    roundShare: 0.45, // design choice: buyers who choose the round trip at the 2026 prices
    roundMost: 0.9, // design choice
    weather: { fine: 1.05, normal: 1, hot: 0.95, rain: 0.35, storm: 0.4 }, // design choice. None at all while a storm closes the grounds (spec)
    patience: 20, // design choice: minutes a guest will wait for a chair
    wornCapacity: 0.6, // design choice: capacity lost at condition 0, so 30% before the chairlift project
    wornDemand: 0.7, // design choice: the same for demand, so 35%
  },

  // F3. ANCHOR for the habit only: Ohio's display has a new theme every year and a presenting group on its wall. Its cost is not published.
  butter: {
    keepCost: 15_000, // design choice: the cow, the calf and last year's scene
    newCost: 60_000, // design choice: extra for a new scene
    lift: 0.03, // design choice: extra visits on opening day
    fade: 0.7, // design choice: share of the lift left each day after
    points: 0.4, // design choice: added to the landmark bonus all season
    stale: [0.25, 0.75], // design choice: landmark points lost per season from the third year of one theme, cap
    normalBarnsHours: 976_600, // DERIVED: guest-hours in Barns and Exhibits in this model's mean `today` season
    sponsor: { id: 'butter', name: 'Presenter of the butter display', value: 40_000, zone: 4, opening: false }, // design choice, one more B6 asset
  },

  // F4. ANCHOR for the idea: Ohio's dairy building sells ice cream and milk beside the display (designer's note). New York's 25 cent milk
  // bar poured nearly 300,000 cups in 2026. Stock share, labor, setup and the effect of a low price are those of `ownStands`.
  dairy: {
    visits: [0.05, 0.036, 0.075, 0.018], // design choice: guests who come to see the display, per guest-hour, by segment
    visitWeather: { fine: 1, normal: 1, hot: 1.35, rain: 1.1, storm: 1 }, // design choice: a cool room draws more people in heat, a dry one in rain (A1)
    themeLift: 0.25, // design choice: more visits to the display on opening day of a new theme, fading with it
    spend: 0.64, // design choice: dollars at the counter for each person at the display
    capacityPerHour: 4_500, // design choice: a long counter that only scoops and pours
  },

  // F5. ANCHOR: none. The designer's photos show the real nature park in deep shade with long benches.
  shade: {
    value: [0.35, 0.25, 0.2, 0.9], // design choice: depth of the shade in the outdoor zones, 0 to 1
    places: [700, 500, 300, 4_500], // design choice: places to rest in it
    seek: 0.3, // design choice: share of outdoor guests who look for shade in a hot hour
    relief: 0.8, // design choice: heat relief for a guest resting in the deepest shade, a little under a cooling station's
    restSpend: 0.65, // design choice: food and ride spending of a guest while resting, against one who is not
    neglectedPlaces: 0.5, // spec: the park's places before its project is done
    trees: { price: 15_000, seasons: 8, value: 0.06, places: 300 }, // design choice: one zone planted, and what it adds each season after the first
  },

  // ---------------------------------------------------------------------------------------------
  // Addendum 7. Fixes from design/balance/balance-audit.md, each behind its own switch in FairState.balance.
  // ---------------------------------------------------------------------------------------------

  balance: {
    /** Switches a new fair starts with. Empty until the designer picks. Name one here to make it part of the game. */
    on: [] as readonly BalanceSwitch[],
    // H1. Takes the place of the running cost settings in `site`. Everything not listed here stays as it is there.
    cost: {
      floor: -0.1759, // design choice: keeps the run-down fair's opening cost where it was
      site: 0.30, // design choice: was 0.42
      crowd: 0.77, // design choice: was 0.58, and squared
      power: 1, // design choice: a straight line, so every visitor costs the same to host
      least: 0.25, // design choice: no fair runs on less than this share of today's fixed costs
      // design choice: open share for running costs. They add up to 0.78 on purpose, which is the profit a full rebuild was missing
      weights: { lots: 0.25, booths: 0.25, landmarks: 0.03, carnival: 0.25 },
    },
    commissionFloor: 0.10, // design choice, H2: lowest commission the player can set, and lowest rate any vendor pays
    // H4. design choice: officers on duty at night per 100,000 visitors wanted that day for the chaperone rule to work in full
    chaperoneOfficers: 35,
    // H8. By contract: budget, regional, major.
    carnival: {
      guarantee: [0, 40_000, 100_000], // design choice: what the fair promises the carnival each year. Real contracts are private
      keep: 0.95, // design choice: a carnival leaves after a season with less than this share of the crowd it asked to see first
    },
    // H9. Takes the place of `cooling.guestsPerStation`.
    cooling: {
      guestsPerStation: 3_000, // design choice: guests in a zone that one station serves in full in an hour. It was 7,000, more than almost any zone holds
      staff: 4, // design choice: people on each station, at the seasonal wage, on the days it runs
    },
    // H6. The loan warning tries the plan on this many poor summers, drawn from their own seeds. A readout, so no outcome depends on it.
    warning: { summer: 'rough', seasons: 8, firstSeed: 900_001 }, // design choice
  },

  // Addendum 8: things to buy, giving back, and the next fair. Nothing here acts until a manager buys it or pledges it.
  // "Addendum 8" means the number is in design/balance/addendum-8-things-to-buy.md. "Set here" means the addendum gives the effect only
  // in words, and a modest number was chosen for it.
  later: {
    unlock: { price: 5_000_000, cash: 5_000_000, name: 0.95 }, // design choice, Addendum 8: price of the next fair, money in the bank and name it asks for. The name was 1.10 until December 28, 2026: nobody reached it, and the game must not be impossible to beat (Part 8 of the report)
    projects: {
      glasshouse: { name: 'Butterfly house glasshouse', price: 450_000, winters: 1, crowdLoss: false, upkeep: 40_000 }, // design choice, Addendum 8
      square: { name: 'Town Square', price: 900_000, winters: 1, crowdLoss: true, upkeep: 35_000 }, // design choice, Addendum 8
      stage: { name: 'Town Square stage', price: 1_200_000, winters: 1, crowdLoss: true, upkeep: 50_000 }, // design choice, Addendum 8
      deck: { name: 'Parking deck', price: 2_500_000, winters: 1, crowdLoss: true, upkeep: 110_000 }, // design choice, Addendum 8
      showcase: { name: 'Hometown Showcase with food hall', price: 3_500_000, winters: 2, crowdLoss: true, upkeep: 180_000 }, // design choice, Addendum 8
    },
    glasshouse: {
      minutes: 6, // design choice, Addendum 8: longer stay of a family that visits the park
      parkShare: 0.5, // design choice, set here: share of families who visit the park in a day
      satisfaction: 0.3, // design choice, Addendum 8
      shelter: 150, // design choice, Addendum 8: guests out of the rain
      fee: 2, // design choice, Addendum 8: optional entry price
      feeVisits: 0.5, // design choice, Addendum 8: share of visits left when it charges. Its other effects follow the visits
      visitMinutes: 15, openHours: 12, // design choice, set here: with 150 inside at once this is at most 7,200 visits a day
      wants: [0.5, 0.1, 0.2, 0.1], // design choice, set here: share of each guest group that would go in for free
    },
    square: {
      zone: 3, // design choice, set here: Kiddieland and Park, until Town Square has a zone of its own
      stations: 1, // design choice, Addendum 8: cooling stations' worth of misting, at no running cost
      minutes: 8, // design choice, set here: longer stay, averaged over all families
      carousel: 78_000, // DERIVED: Ohio's 2026 carousel, about 26,000 rides at $3 (CONCEPT.md, fixed landmarks). Ticket sales a season at today's crowd
      carouselCrew: 3, // design choice, set here
    },
    stage: {
      zone: 3, // design choice, set here: beside Town Square
      satisfaction: 0.4, // design choice, set here: more acts by day
      comfort: 0.1, // design choice, set here: the crowd spreads out, as extra room in its zone
      calm: 0.1, // design choice, set here: how much more slowly tension builds in its zone at night. A little under the staffed program
    },
    deck: { spaces: 2_400 }, // design choice, Addendum 8
    showcase: {
      zone: 4, // design choice, set here: with the other halls
      stations: 2, // design choice, Addendum 8: cooling on a hot day
      shelter: 260, // the real hall's capacity, Addendum 8
      air: 3_000, // design choice, Addendum 8: air conditioning for each day the fair is open
      name: 0.005, // design choice, set here: added to the fair's name each winter by the history show
      spots: 6, // design choice, Addendum 8
      rate: 0.2, // design choice, set here: opening commission. Other Ohio halls charge 12.5% to 22%
      best: { from: 0.15, slope: 6 }, // design choice, set here: share of the spots a grade 4 kitchen takes, 1 up to 15% and 0.06 less for each point above
      empty: { from: 0.25, slope: 5 }, // design choice, set here: share of spots left empty, 0.05 for each point above 25%
      fineDay: 1.06, // DERIVED: sales per visitor on a fine day against the season's average (13_sales_by_weather.csv)
      outdoorLoss: { fine: 0, normal: 0.04, hot: 0.165, rain: 0.36, storm: 0.765 }, // DERIVED: what an outdoor stand loses against a fine day, same table
      keeps: 0.25, // design choice, Addendum 8: in rain or heat the hall loses this share of what an outdoor stand loses. On other days it loses the same
      taken: 0.5, // design choice, set here: share of the hall's sales that other stands would have made
    },
    rides: {
      most: 4, // design choice, Addendum 8
      upkeep: 0.08, // design choice, Addendum 8: share of the price each year, with inspections and repairs
      // Prices: Addendum 8 for the carousel and the wheel, the two between are set here. Sales a season at today's crowd are the real carousel's
      // $78,000 on a $350,000 ride, scaled by price. Crew and draw are set here. All design choices but the carousel's sales.
      list: {
        carousel: { name: "Children's carousel", price: 350_000, sales: 78_000, crew: 3, draw: 0 },
        swings: { name: 'Swing tower', price: 500_000, sales: 111_000, crew: 3, draw: 0 },
        coaster: { name: 'Family coaster', price: 850_000, sales: 189_000, crew: 5, draw: 0 },
        wheel: { name: 'Big wheel', price: 1_200_000, sales: 267_000, crew: 6, draw: 0.003 },
      },
      taken: 0.5, // design choice, set here: share of its sales that the carnival's rides would have made
      crewHours: 14, // design choice, set here: paid hours a day for each place on the crew
    },
    buses: { price: 600_000, upkeep: 60_000, lotCost: 9_000 }, // design choice, Addendum 8
    office: { cost: 120_000, halls: [150_000, 90_000, 90_000], showcase: 250_000 }, // design choice, Addendum 8: the office, and rent by hall. The range $40,000 to $150,000 is the addendum's, the split by booths is set here
    pledges: {
      fade: 0.5, // design choice, set here: share of a lift left in the first season it is not paid. After that it is gone
      prizes: {
        cost: [50_000, 150_000, 300_000], draw: [0.01, 0.025, 0.04], // design choice, Addendum 8: by size
        days: [0, 1, 5, 6, 7, 8], // design choice, set here: barn days, the six quiet weekdays on which most judging happens
        satisfaction: [1, 2, 3], // design choice, set here: points for a guest who spends the whole day in the barns and halls
      },
      scholarships: { cost: 100_000, climb: 0.1, years: 3, top: 0.05 }, // cost, years and top: Addendum 8. Climb is set here: extra share of the gap to a better name closed each winter
      community: { tickets: 20_000, fresh: 0.5, draw: 0.01 }, // tickets and draw: Addendum 8. Fresh is set here: share of ticket holders who would not have come that day
      bonus: { cost: 80_000, service: 0.05, shows: 0.02, satisfaction: 0.5 }, // Addendum 8, but for `shows`, set here: extra staff on the ground because fewer fail to show
      evening: { cost: 60_000, calm: 0.12 }, // design choice, Addendum 8: supervision only. Tension builds this much more slowly in its zone, whoever is there
      trees: { cost: 40_000, sooner: 1, places: 0.1 }, // design choice, Addendum 8
    },
    parade: {
      cost: 9_000, // design choice, Addendum 8: a day
      zone: 1, // Food Row, the main food street, Addendum 8
      watchers: 0.1, // design choice, Addendum 8: share of guests who go to the route
      slow: 0.1, // design choice, set here: room lost on the route in its hour, for a walkway that is slow for twenty minutes
      elsewhere: 0.05, // design choice, Addendum 8: sales lost by other stands while it passes
      floats: 6, floatPay: 15_000, // design choice, Addendum 8: at most six, and pay for a full season. A shorter run of parades pays in proportion, set here
      // hour: 0 is 9:00. route: extra sales on the route in the hour before and the hour after. All Addendum 8 but the last three of dusk and `early`.
      times: {
        morning: { hour: 2, route: 0.04, satisfaction: 0.5, early: 0.04, linger: 1, lingerFrom: 0, ease: 0 }, // early, set here: 4% more family and senior arrivals before noon, which makes about 3% over everyone. They come earlier, not extra
        afternoon: { hour: 5, route: 0.1, satisfaction: 1, early: 0, linger: 1, lingerFrom: 0, ease: 0 },
        dusk: { hour: 11, route: 0.05, satisfaction: 1, early: 0, linger: 0.85, lingerFrom: 8, ease: 4 }, // set here: 20:00. From 17:00 families leave at 0.85 of the usual rate, which is about twenty minutes longer for a family there at 17:00. Ease is tension taken off the route in that hour
      },
    },
    insurance: { premium: 90_000, withClause: 60_000, pays: 250_000, days: 3 }, // design choice, Addendum 8
  },

  // Addendum 9: opening Wednesday as a shakedown day. Acts only with `balance.shakedown` on. Everything here is a design choice: "Addendum 9"
  // marks a number from the proposal, "decided" one the designer has settled, and "set here" one that the addendum gives only in words.
  shakedown: {
    crowd: { name: [0.8, 1.2], share: [0.7, 0.9], back: 1 }, // name and share: decided December 28, 2026: opening crowd against an ordinary Wednesday, by the fair's name. back: share of those who stay away that comes on a later day of the season instead, decided by the designer on December 28, 2026. It was 0 at first. Counted against today's opening day, which draws `demand.openingDay` of an ordinary Wednesday, by his second answer of that evening
    rundownOpen: 0.41, // DERIVED: openShare of the run-down start. The count of faults runs from here to a fair with everything open
    count: { rundown: [6, 8], good: [2, 3] }, // Addendum 9: fewest and most faults before anything new
    newChance: 0.05, // chance of one more for each ride, stand or building that is new this season, decided by the designer on December 28, 2026. It was 0.2 at first
    /**
     * shows: the hour at which guests first meet it, 0 is 9:00. That faults turn up this way was decided December 28, 2026. The hours are set here.
     * hours: a crew's work on it, fewest and most, decided by the designer on December 28, 2026, about 2.5 times the first numbers, which stand beside each. trade: who can fix it, null when it ends by itself. early: a walk on Tuesday can find it, set here.
     */
    faults: {
      ride: { shows: 2, hours: [5, 5], trade: 'inspector', early: true }, // decided, was 2. 11:00, the midway opens and one ride has no sign-off
      late: { shows: 1, hours: [0, 0], trade: null, early: false }, // 10:00, the first hungry guests find an empty pitch
      check: { shows: 2, hours: [3, 3], trade: 'cleaning', early: true }, // decided, was 1. 11:00, the health check before the lunch rush
      noshow: { shows: 0, hours: [0, 0], trade: null, early: false }, // 9:00, the first shift is short
      water: { shows: 1, hours: [5, 5], trade: 'maintenance', early: true }, // decided, was 2. 10:00, the restroom is used for the first time
      readers: { shows: 0, hours: [3, 3], trade: 'maintenance', early: true }, // decided, was 1. 9:00, the first sale at the gate
      generator: { shows: 11, hours: [3, 6], trade: 'maintenance', early: true }, // decided, was 1 to 3. 20:00, the lights come on at dusk
    },
    // That these three cost something of their own was decided on December 28, 2026. The numbers are set here, so that each one left alone through opening
    // Wednesday costs a run-down fair $1,500 to $5,000. The first two cost double over the weekend like everything else.
    unpaid: 20, // guests an hour who get in without paying at a gate whose card readers are down. It depends on the clerk with the cash box and not on the crowd
    portables: 120, // dollars an hour for portable units outside a restroom without water
    cover: 250, // dollars an hour for agency workers in the place of a no-show. Less if staff from another department fill the gap
    lateOpens: 4, // Addendum 9: a late stand opens at 13:00
    short: 0.15, // Addendum 9: share of one department missing after a no-show
    callIn: 1_500, // Addendum 9: bonus that fills the gap an hour later, and ends the agency's bill
    crewSize: 45, // set here: maintenance staff on the ground for each crew, so the run-down fair has one and a full-size fair two
    crews: { cleaning: 1, inspector: 1 }, // Addendum 9 for the inspector, set here for the cleaners
    overtime: { price: 4_000, hours: 4 }, // Addendum 9: Wednesday night, for every crew
    gates: 4, // set here: entrances the crowd is spread over. Card readers go down at one of them
    row: 0.2, // set here: share of the rides on one generator
    lost: 0.8, // set here: share of the buying at a shut ride or stand that is lost. The rest goes to another. This and `row` are set so that an ignored list costs a run-down weekend the 3% to 6% the addendum asks for
    second: 0.3, // Addendum 9: chance each night that an open fault sets off another of its kind. Once at most for each fault, set here
    friday: 2, monday: 5, // days of the season: a fault open at 9:00 on the first stays until 9:00 on the second
    weekend: { times: 2, points: 0.5 }, // Addendum 9: an open fault costs double from Friday to Sunday, and this many points on Saturday and Sunday
    clean: { points: 1, name: 0.005 }, // Addendum 9: an empty list on Friday, points on Saturday and Sunday and on the name when the season ends
    // Asked for by the designer on December 28, 2026. Price, share and hours are set here.
    walk: { from: 2, price: 2_500, share: 0.5, hours: 3 }, // first season it is on offer, what it costs, share of what can be found that it finds, and each crew's hours from 6:00 on opening day
    // An outside inspector, paid by the ride. That it is in, its price and the 25% were decided by the designer on December 28, 2026. 10% was the other choice, see table 80b.
    inspection: { perRide: 150, fewer: 0.25 }, // price for each ride, and how many fewer breakdowns through the first Sunday
  },

  // Addendum 10: overcharging, a price over what the fair is worth. Acts only with `balance.overcharge` on. The designer decided on December 29, 2026 that it "should
  // hurt more", in the first season and over six. Every number here is a design choice of that addendum.
  overcharge: {
    grace: 0.3, // design choice, Addendum 10: dollars over the worth that nobody minds. A price rounded to 50 cents can be 25 cents off, so an honest manager never meets the rule. The other 5 keep what the rule takes at 50 cents over under $25,000
    steeper: 0.203, // design choice, Addendum 10: extra slope of the price curve past the grace, on top of `demand.gateLinear`. The gentlest that leaves a quarter over at the run-down fair a third of the first-season gain it had. Any steeper and one season of overcharging is harder to recover from
    trusted: 0.95, // design choice, Addendum 10: name at which guests forgive a high admission price for the season, the same as the next fair asks for. The extra slope is whole at `reputation.min` and none here. A healthy fair already pays with its name
    grudge: 0.04, // design choice, Addendum 10: share of the public that stays away for each unit of the name that its floor swallowed because of the price. Small on purpose, about 2 guests in 1,000 for a quarter over: more, and one season of overcharging costs over $0.5M in six
    kept: 0.7, // design choice, Addendum 10: how much of that is left a year later, so a third of it is still there after three winters. `shunned` halves each year
  },

  // Addendum 11: theft and damage after closing, an hour for the chaperone rule, and a teen curfew. Acts only with `balance.nights` on. Asked for by the
  // designer on December 29, 2026. Every number here is a design choice of that addendum.
  nights: {
    rate: 0.043, // chance of a find in a zone for each officer it was short of on a calm evening, before the shares below
    thin: 3, // how the share of the needed officers that was missing counts: over 1, so the first gaps cost little and half the officers cost less than half of what none do
    least: 0.01, // the part of the chance with none that is left with full cover
    calm: 20, // tension up to which an evening adds nothing. From here to `tension.red` it adds in a straight line
    restless: 0.5, // what a zone that reached the red level adds to its chance, as a share of it
    lights: 0.4, // share of the chance that better lighting takes off
    cameras: 0.65, // share of what is left that cameras take off
    most: 2, // things found on one morning, at most. What was likeliest to happen comes first
    kinds: { stand: 0.4, damage: 0.35, mess: 0.25 }, // how often each of the three is what is found
    stand: { loss: [14_000, 38_000], share: 0.5, leave: 0.15 }, // what the stand lost, fewest and most, the share the fair pays, and how much likelier the stand is to leave in the winter
    damage: { bill: [12_000, 34_000] }, // repair bill, fewest and most. What the thing costs while it is out of use is the list's own
    mess: { cost: 4_000, hours: 4, cleaners: 0.1, points: 4 }, // cleaners' pay, hours at a normal crew until it is gone, share of the crew that is on it, and points off for guests who are there meanwhile
    hours: [9, 11, 12], // the hours a rule about teens can begin: 18:00, 20:00, 21:00
    curfew: {
      gateCost: 55_000, // checks at the gates for a season from 18:00. A later hour costs its part of the evening, as for the chaperone rule
      before: 2, // hours before it in which people already think twice about coming
      late: 0.25, // share of the teens arriving in those hours who do not come
      away: 0.03, // share of the families arriving from then on who do not come
      leave: 0.03, // share of the families on the grounds who go home with their teens at the hour
      tickets: 0.25, // share of the teens' concert tickets that are not sold, with the whole evening closed to them
      complaints: 15, // for every 10,000 evening guests, from 18:00
      name: 0.002, // off the fair's name for each season it is used
      // Share of the chance of a find that a curfew in force takes off the night after it, for each of the three hours above: fewer people are left on the
      // grounds at closing. Asked for by the designer on December 30, 2026, so that a 9 PM curfew about breaks even at a fair in trouble. 0.85 is what
      // that takes at the run-down fair with half the night officers: with 0.65, as much as cameras take, it still loses $0.4M over six seasons. The two
      // earlier hours are set above it. Table 87 has the results
      quiet: [0.95, 0.9, 0.85],
    },
  },

  // Addendum 12: the three difficulty levels a fair can be started on. Asked for by the designer on December 30, 2026. This is the whole of each level: a
  // level changes these numbers and no rule. Every number says how it changes one from above, so `standard` is today's game: it adds nothing and multiplies
  // by one. What a number is for stands beside it under `easy`, and why it has its value on the level that uses it. All are design choices of that
  // addendum, measured in tables 90 to 96.
  levels: {
    easy: {
      moreMisses: 1, // missed loan payments forgiven on top of `loan.missesAllowed`. The designer's: a third miss ends the run and not the second
      interest: 0, // added to `loan.rate`
      // Times what adds to the tension of a zone in an evening hour. What calms it stays. The designer's "calmer evenings". It was 0.8 for the morning of December
      // 30, 2026, and with that a fair with no security ended its first season $43,000 above a well run one. He took "slightly less calm evenings" that afternoon:
      // with 0.85 the two are level. 0.9 leaves too few calmer nights to notice, 17% fewer restless ones at today's fair with half the officers
      unrest: 0.85,
      breakdowns: 0.75, // times the share of the time that rides are down. The designer's "fewer breakdowns": a quarter less. Each tenth less is worth about $0.23M over six seasons at the run-down fair, and nothing in the aims asks for more than this
      repairHours: 1, // times the hours a crew needs for a fault of opening week or for damage found in the morning, in whole hours
      repairBill: 1, // times the bill for damage found in the morning, `nights.damage`
      finds: 0.5, // times the chance of a find after closing, `nights.rate`. The designer's "fewer finds". Half is set here, so that a thin plan can be learned from
      room: 0.7, // dollars over what the fair is worth that nobody minds, on top of `overcharge.grace`. The designer's "more room". A dollar in all is set here, two steps of the price
      trusted: 0, // added to the name at which guests forgive a high price for the season, `overcharge.trusted`
      stayHome: 1, // times how steeply guests stay home for a price past the grace, `overcharge.steeper`
      themes: 1, // how much of `themes.now` the theme cards get, from 0 for none of it to 1 for all
    },
    standard: { moreMisses: 0, interest: 0, unrest: 1, breakdowns: 1, repairHours: 1, repairBill: 1, finds: 1, room: 0, trusted: 0, stayHome: 1, themes: 1 },
    hard: {
      moreMisses: 0,
      interest: 0.04, // the designer's "higher interest": 12% a year and not 8%, which is $54,000 more in each of the five payments
      unrest: 1.3, // his "more unrest". A manager with enough officers hardly notices, and one with too few does
      breakdowns: 1.4, // his "more pain from stuff breaking": how often. With 1.5 they alone made up over half of the runs that hard adds to those the lender ends
      repairHours: 1.2, // the same: how long it is shut. 6 hours for 5 and 4 for 3. With 1.4 only about half the lists at a run-down fair were empty by Friday, against four in five on standard
      repairBill: 1.5, // the same: what it costs, $18,000 to $51,000
      finds: 1.5, // his "thin security costs more after closing"
      room: 0,
      trusted: 0.35, // his "overcharging hurts in the first season": to 1.3, over the best name there is, so no name makes guests forgive it
      // The designer, on the afternoon of December 30, 2026: a price a tenth over the worth should lose money on hard in the first season too, and not only over
      // six. The gentlest in steps of 0.1 with which it loses at least $5,000 at both fairs (table 95): $8,000 at the run-down one and $26,000 at today's. With 2.7
      // it is $1,000 at the run-down fair. It was 2.1 that morning, set so that a quarter over lost money, and a tenth over still gained $40,000 and $51,000
      stayHome: 2.8,
      themes: 0,
    },
  },
  // Addendum 17: what stands in for a number above, behind `balance.levelsAgain`. The older runs keep the ones above, so their tables stay as they are. What the
  // designer asked for on December 31, 2026 is told beside each. The values are design choices of that addendum, measured in tables 137 to 141.
  levelsAgain: {
    // "Overcharging bites harder again at the run-down fair": a quarter over has to lose money over six seasons in the game's own twelve forecast fairs, and about
    // $1.0M at 200 seeds. 1.1 loses $0.02M in the twelve, which is level, and 1.3 loses $1.26M at 200 seeds. A bigger `overcharge.grudge` can do it too, but it would change
    // easy, and it acts only on a fair whose name is at its floor, so the first season would stay as it was
    standard: { stayHome: 1.2 },
    hard: {
      stayHome: 2.9, // the designer's own number: a price a tenth over has to lose at least $5,000 in the first season at both fairs
      // The lender should end about 1 run in 4 at the run-down fair and 60 to 68% at today's, and the run-down fair should reach the next one in about 40% of runs.
      // Interest is felt at the run-down fair and hardly at today's. Breakdowns are felt at both, and hold back the name that the next fair asks for. `unrest` stays at
      // 1.3: with 1.5 a high price pays again at today's fair, because a smaller crowd has calmer evenings
      interest: 0.06, // 14% a year, where it was 12%
      breakdowns: 1.8, // rides are down 80% more of the time than on standard, where it was 40%
    },
  },

  // ---------------------------------------------------------------------------------------------
  // Addendum 16. The designer, on December 31, 2026, asked whether restrooms and shade should count at today's fair too: "Yes". They count by the rules and numbers
  // of `restrooms` and `shade` above, behind `balance.todaysGrounds`. Everything here is a design choice, overseer's job of December 31.
  // ---------------------------------------------------------------------------------------------
  todaysGrounds: {
    parts: ['restrooms', 'shade'], // the two he was asked about. The chairlift, the butter display and the dairy counter stay as they were
    // Buildings shut, by zone. None: today's fair does well, so all 23 of the map in src/data/ohio_restrooms.ts are open. At the run-down fair 8 are shut.
    // A building's state is not a number of its own: every one starts each day clean, and use and attendants do the rest.
    // Its shade needs no number here. `shade.value` and `shade.places` are today's already, and with the park in good order all 4,500 of its places count.
    shut: [0, 0, 0, 0, 0, 0],
    // The fair was tuned to real figures before its restrooms and shade counted, so it had both already. The designer, on December 31, 2026: correct it for that first.
    onPayroll: 46, // attendants a day who were among the staff all along: a full crew for 23 buildings. Their wages come off the line `wages`, and the line `restrooms` has whoever works there now
    startsAt: 1.2, // points on top of `satisfaction.start`, as many as the two new lines and the shade take from the balanced manager's first season on standard, so that a fair that was right stays right
    // What the managers do about it. `units` is portable units by zone, in the steps of five that the page has. `attendants` is people a day, on Monday to Friday and
    // at weekends. 46 make a full crew for 23 buildings. `trees` is the zones to plant, one a winter in this order, once `reserve` and the next loan payment are covered.
    plans: {
      // Sensible, and also the plan of the manager with no security. Units go where no building stands, on Food Row and the Midway, and a few to Kiddieland: with 40 one
      // guest in 206 goes home over the lines, with 45 one in 220. A full crew, and nine more at weekends, where it raises the score the most. 55 on weekdays too would
      // bring him about $0.1M over six seasons and take $6,000 from the first.
      // Then trees in the three zones with thin shade. The reserve is the one he keeps for land.
      balanced: { units: [0, 20, 20, 5, 0, 0], attendants: { week: 46, weekend: 55 }, trees: [1, 0, 2], reserve: 800_000 },
      // Thrifty: ten units, the full crew and nobody more, no trees. With 37 people on weekdays he saves $7,000 a season and is
      // about $0.3M behind over six, through the fair's name (100 seeds).
      cautious: { units: [0, 5, 5, 0, 0, 0], attendants: { week: 46, weekend: 46 }, trees: [], reserve: 0 },
      // Stingy: he pays for none of it.
      greedy: { units: [0, 0, 0, 0, 0, 0], attendants: { week: 0, weekend: 0 }, trees: [], reserve: 0 },
    },
  },
} as const;
