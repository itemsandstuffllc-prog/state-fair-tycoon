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
    tierCount: { local: 50, established: 70, iconic: 14 }, // design choice
    // Opening category pattern, repeated through each tier. design choice (0 drinks, 1 meals, 2 snacks).
    categoryPattern: { local: [1, 2, 0, 2, 1, 0], established: [1, 0, 1, 2, 1, 0, 1, 2], iconic: [1, 2, 0, 1, 2, 1, 2] },
    weight: { local: 0.5, established: 1.15, iconic: 1.9 }, // relative sales, design choice
    capacityPerHour: { local: 585, established: 1_420, iconic: 2_180 }, // dollars per hour, design choice
    categorySpeed: [1.35, 1.0, 1.2], // drinks and snacks are quicker to serve than meals, design choice
    hallSpeed: 1.5, // design choice: counter service in the food halls
    quality: { local: [0.56, 0.12], established: [0.63, 0.1], iconic: [0.88, 0.05] }, // mean, sd. design choice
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
    reservation: { local: [0.085, 0.022], established: [0.065, 0.02], iconic: [0.125, 0.02] },
    memory: 0.65, // design choice: weight of last season versus older seasons
    baseAttrition: 0.02, // design choice, keeps unchanged-terms returns above 95% (ANCHOR: Indiana)
    leaveSteepness: 8, // design choice
    counterBand: 1.25, // design choice: a vendor below this multiple of its reservation asks for better terms
    counterCut: 0.025, // design choice: points it asks for
    refusedExtraLeave: 0.06, // design choice
    minRate: 0.08, // design choice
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
    seniorLift: 0.75, // design choice: extra seniors on a free senior day
    seniorCompanion: 0.25, // design choice: paying companions per extra senior
    freeMorningNew: 0.07, // design choice: extra visits, share of the day's demand
    freeMorningEligible: 0.35, // design choice: share of morning visitors in the groups let in free
    goodwill: 1.5, // design choice: satisfaction added on a promotion day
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
  },

  // Names are placeholders. All prices and effects are design choices unless marked.
  parcels: [
    { id: 'armory', name: 'Armory Lot', price: 180_000, upkeep: 6_000, build: 0, novelty: 0,
      effect: 'More on-site parking', spaces: 850 }, // spaces: ANCHOR (Ohio turned an armory into 850 spaces in 2024)
    { id: 'campground', name: 'Korbel Campground', price: 1_350_000, upkeep: 45_000, build: 1, novelty: 0.004,
      effect: 'Camping income', camping: 340_000 },
    { id: 'shuttle', name: 'North Shuttle Lot', price: 260_000, upkeep: 12_000, build: 0, novelty: 0,
      effect: 'Park-and-ride buses cost less and carry more', busDiscount: 0.35, busCapacity: 2_500 },
    { id: 'southmidway', name: 'South Midway', price: 1_600_000, upkeep: 90_000, build: 1, novelty: 0.022,
      effect: 'More rides and Midway room, busier nights', rideBoost: 0.14, midwayComfort: 3_000, teenPull: 0.06 },
    { id: 'frontage', name: 'Velma Food Frontage', price: 900_000, upkeep: 40_000, build: 1, novelty: 0.012,
      effect: 'Sixteen more prime food lots', foodLots: 16 },
    { id: 'grandstand', name: 'Grandstand Field', price: 2_400_000, upkeep: 120_000, build: 1, novelty: 0.015,
      effect: 'Bigger concert crowds', grandstand: true },
    { id: 'farm', name: 'Discovery Farm', price: 1_100_000, upkeep: 60_000, build: 1, novelty: 0.024,
      effect: 'Family draw and happier guests', satisfaction: 1.2 },
    { id: 'village', name: 'Vendor Village', price: 350_000, upkeep: 14_000, build: 0, novelty: 0,
      effect: 'Forty more RV hookups, better applicants, vendor lot moves off guest parking', hookups: 40, applicantQuality: 0.05, freesVendorLot: true },
  ],
} as const;
