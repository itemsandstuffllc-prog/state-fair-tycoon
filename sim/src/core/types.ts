export type Weather = 'fine' | 'normal' | 'hot' | 'rain' | 'storm';
/** Grades 1 to 4 in order: pop-up, plain trailer, polished trailer, signature stand. */
export type Tier = 'popup' | 'local' | 'established' | 'iconic';
export type LotKind = 'back' | 'prime' | 'hall';
export type ConcertTier = 'none' | 'local' | 'mid' | 'top';
export type IncidentKind = 'vandalism' | 'brawl' | 'panic';
export type ParcelId = 'armory' | 'campground' | 'shuttle' | 'southmidway' | 'frontage' | 'grandstand' | 'farm' | 'village';

export type StartKind = 'today' | 'rundown';
/** Addendum 12: how hard a fair is, picked when it is started and kept for its whole run. */
export type Level = 'easy' | 'standard' | 'hard';
/** The numbers of a level, see `levels` in the tunables. */
export type LevelNumber = 'moreMisses' | 'interest' | 'unrest' | 'breakdowns' | 'repairHours' | 'repairBill' | 'finds' | 'room' | 'trusted' | 'stayHome' | 'themes';
export type LevelNumbers = Readonly<Record<LevelNumber, number>>;
export type ProjectId = 'dairy' | 'chairlift' | 'park' | 'hall1' | 'hall2' | 'hall3';
export type AssetId = 'midway' | 'chairlift' | 'hall' | 'days' | 'packages' | 'stages' | 'gates' | 'kids' | 'drinks' | 'drones' | 'butter';
export type ShowKind = 'none' | 'fireworks' | 'drones';

/** Everything the player decides before a season. */
export interface Policy {
  gatePrice: number;
  parkingPrice: number;
  wristband: number;
  commission: number;
  primeOffset: number;
  /** Whose winter counter-offers the fair accepts. */
  acceptCounters: 'none' | 'iconic' | 'all';
  staff: { gate: number; sanitation: number; maintenance: number };
  marketing: number;
  security: {
    dayOfficers: number;
    /** Officers per zone from 18:00. */
    night: number[];
    /** Night multiplier for Mon to Thu, Fri, Sat, Sun. */
    byDay: [number, number, number, number];
  };
  lights: boolean;
  cameras: boolean;
  lateActivity: boolean;
  bagChecks: boolean;
  chaperone: boolean;
  /** Hour index at which the grounds close. 14 is 23:00. */
  closeHour: number;
  /** Hour index at which beer sales stop. */
  beerCutoff: number;
  /** Park-and-ride lots running on each of the 12 days. */
  parkAndRide: number[];
  concerts: ConcertTier[];
  /** Cooling stations per zone, and whether they only run on hot days. */
  cooling: number[];
  coolingHotDaysOnly: boolean;
  rvHookups: number;
  rvFee: number;
  sellParcelOnMiss: boolean;
  prepayLoan: boolean;
  // Addendum 2. These act only while the new systems are on (FairState.live).
  /** Pick newcomers for items the fair does not have yet. */
  favorVariety: boolean;
  /** Give a pop-up's lot to a better applicant when no lot is free. */
  replacePopups: boolean;
  /** Best carnival contract to ask for: 0 budget, 1 regional, 2 major. */
  carnival: number;
  /** Wanted share of thrill, family and kiddie rides. Null keeps the current mix. */
  rideMix: number[] | null;
  /** Wanted share of booths by category. Null keeps the default mix. */
  boothMix: number[] | null;
  /** Booth rent against market. */
  boothRent: number;
  /** Food stands the fair runs itself, and their menu price against market. */
  ownStands: number;
  ownStandPrice: number;
  /** Sponsorable assets on offer in winter, and the length of new deals. */
  sponsorAssets: AssetId[];
  sponsorYears: 1 | 2 | 3;
  // Addendum 3. Off by default.
  /** Days (0 to 11) on which every food vendor sells a small portion at the deal price. */
  dealDays: number[];
  dealPrice: number;
  /** Closing show at 22:00 on the listed days. */
  show: ShowKind;
  showDays: number[];
  /** Traffic and parking crew on show nights. 0 is none, 1 is a full crew. */
  exitStaff: number;
  // Addendum 4. Empty by default.
  /** One theme card or none for each of the 12 days. */
  calendar: (CardId | null)[];
  // Addendum 5. Null by default.
  /** An act and a ticket price, or nothing, for each of the 12 nights. Null keeps the three original tiers in `concerts`. */
  bill: (Booking | null)[] | null;
  // Addendum 6. Each acts only while its part is on (FairState.parts).
  /** Portable restroom units rented for the season, by zone. The model makes one in twenty an accessible unit. */
  portables: number[];
  /** Restroom attendants on each of the 12 days. 0 is none, 1 is a full complement for the buildings that are open. */
  attendants: number[];
  chairlift: ChairliftPlan;
  /** Winter: pay for a new butter display theme for the coming fair. False keeps last year's. */
  newButterTheme: boolean;
  /** The counter inside the dairy building, and its price against market. */
  dairy: { open: boolean; price: number };
  // Addendum 7. Filled in by the house rules (core/balance.ts), never by the player.
  /** Lowest rate any vendor pays. Left out, it is `vendors.minRate`. */
  rateFloor?: number;
  // Addendum 8. Left out until the manager uses any of it.
  extras?: ExtrasPlan;
  // Addendum 9. Acts only with `balance.shakedown` on. Left out, crews fix faults in the order they show and nothing extra is paid.
  shakedown?: ShakedownPlan;
  // Addendum 11. Both act only with `balance.nights` on, and take an hour index from `nights.hours`: 9, 11 or 12 for 18:00, 20:00 or 21:00.
  /** The hour from which the chaperone rule holds. Left out, 18:00. */
  chaperoneHour?: number;
  /** The hour from which no teen is on the grounds. Left out or null, there is no curfew. At or before the chaperone rule's hour, it takes that rule's place. */
  curfew?: number | null;
}

/** How a manager deals with opening week under Addendum 9. Anything left out is the plain choice. */
export interface ShakedownPlan {
  /** False leaves every fault alone. */
  crews?: boolean;
  /** Pay for four more hours from every crew on Wednesday night, if anything is still open. */
  overtime?: boolean;
  /** Pay the call-in bonus whenever part of a department does not turn up. */
  callIn?: boolean;
  /** Walk the grounds on Tuesday. From the second season on. */
  walk?: boolean;
  /** Have every ride inspected before opening. */
  inspection?: boolean;
  /** Orders written down ahead, each carried out at the top of its hour. A day played by hand can be played again from them. */
  orders?: ({ day: number; hour: number } & FaultOrders)[];
}

export type FaultKind = 'ride' | 'late' | 'check' | 'noshow' | 'water' | 'readers' | 'generator';
export type StaffDepartment = 'gate' | 'sanitation' | 'maintenance';

/** One thing that is not ready. */
export interface Fault {
  id: number; kind: FaultKind;
  /** Which one of its kind, 0 to 1, and the department that is short. */
  where: number; dept: StaffDepartment;
  /** When guests first meet it. */
  day: number; hour: number;
  /** Crew hours it still needs. */
  work: number;
  /** True once a guest has met it, and once the walk-through or the inspection has found it. */
  shown: boolean; known: boolean;
  started: boolean;
  /** The day and hour from which it is gone. Day -1 is before the gates opened. */
  fixed: { day: number; hour: number } | null;
  /** The fault that set it off. */
  from: number | null;
  /** Dollars it has cost the fair so far, and in the last hour played: what it took plus what guests did not spend. An estimate for rides and stands. */
  cost: number; lately: number;
  /** Addendum 11: damage found in the morning. It sets nothing off and does not count against a clean list. Left out for every other fault. */
  overnight?: true;
}

/** The faults of a season so far, and what the player has decided about them. Plain data. */
export interface Shakedown {
  seed: number; year: number; plan: ShakedownPlan;
  faults: Fault[];
  /** Faults the player wants done first, and no-shows the bonus is paid for, by id. */
  first: number[]; called: number[]; overtime: boolean;
  /** Whether the list was empty at 9:00 on Friday, null before then, and how many were open. */
  clean: boolean | null; openFriday: number;
  rides: number; stands: number; inspected: boolean;
  spent: { overtime: number; callIn: number; walk: number; inspection: number; /** Agency workers for a no-show. */ cover: number; /** Portable units for a restroom without water. */ portables: number };
}

/** What the player can order between two hours. Each takes hold at the next hour. Faults that nobody knows about yet are passed over. */
export interface FaultOrders {
  /** The whole order in which crews take the faults, by id. Faults left out follow in the order they showed. */
  first?: number[];
  /** Faults a crew goes to now, by id. They go to the front of the present order. */
  send?: number[];
  /** No-shows to pay the call-in bonus for, by id. */
  callIn?: number[];
  /** Overtime on Wednesday night, or not after all. */
  overtime?: boolean;
}

export type FaultTrade = 'maintenance' | 'cleaning' | 'inspector';
/** An hour of the season. Hour 0 is 9:00 and hour 14 is 23:00. Day -1 is before the gates opened. */
export interface FaultTime { day: number; hour: number }

/** One fault as the player may see it. */
export interface FaultView {
  id: number; kind: FaultKind;
  /** The zone it is in, 0 to 5, or null when it is in no one place, and a number from 0 to 1 that never changes, to pick one ride, stand or gate by. */
  zone: number | null; where: number;
  /** The department that is short, for a no-show only. */
  dept: StaffDepartment | null;
  /** When guests met it, or null while only the Tuesday walk-through or the inspection has found it. */
  showed: FaultTime | null;
  /** Found before guests met it. */
  early: boolean;
  /** waiting: nobody is on it. working: a crew is on it in the coming hour. called: the bonus is paid and people are on their way. alone: it ends by itself. done: gone. */
  state: 'waiting' | 'working' | 'called' | 'alone' | 'done';
  /** Who can fix it, or null when it ends by itself. */
  trade: FaultTrade | null;
  /** Crew hours still to go. */
  work: number;
  /** When it was gone, or will be if nothing else turns up and no order changes. */
  done: FaultTime;
  /** Dollars so far and in the last hour played. An estimate for rides and stands. */
  cost: number; lately: number;
  /** The fault that set it off. */
  from: number | null;
  /** Damage found in the morning. Left out for every other fault. */
  overnight?: true;
}

/** Addendum 11: the three kinds of thing found in the morning. */
export type NightKind = 'stand' | 'damage' | 'mess';
/** One thing found in the morning: what and where. Nothing says who did it, because the simulation does not know. */
export interface NightFind {
  zone: number; kind: NightKind;
  /** What the fair pays for it: its share of a stand's loss, the repair bill, or the cleaners. */
  cost: number;
  /** The stand that was broken into, by its id. */
  stand?: number;
  /** What was damaged, and a number from 0 to 1 that never changes, to pick one ride or building by. */
  what?: 'ride' | 'building'; where?: number;
}
/** A zone that had too few officers in the evening, and the share of those it needed that was missing: over 0, and 1 with none there. */
export interface ShortZone { zone: number; share: number }
/**
 * The night after a day: how likely it was that something would be found, 0 to 1, the share of the needed officers who were there in the evening, the
 * zones that were short of theirs, whether or not anything was found there, and what was found.
 */
export interface Overnight { chance: number; cover: number; short: ShortZone[]; finds: NightFind[] }

/** A crew and the fault it works on in the coming hour, or null when it has nothing to do. */
export interface CrewView { trade: FaultTrade; crew: number; fault: number | null }

/** What a manager can pay for before the gates open on day one. */
export interface OpeningOffers {
  walk: { price: number; /** The first season it is on offer. */ from: number; can: boolean; booked: boolean };
  inspection: { price: number; can: boolean; booked: boolean };
}

/** Everything a fault list may show at one moment. Nothing in it tells of a fault that has not turned up. */
export interface FaultBoard {
  /** The next hour to play. */
  day: number; hour: number;
  /** In the order they turned up, the ones that are done as well. */
  faults: FaultView[];
  crews: CrewView[];
  /** True from Friday to Sunday, when no crew works on the list and everything open costs double. */
  weekend: boolean;
  /** Whether the list was empty on Friday at 9:00. Null before then. */
  clean: boolean | null;
  overtime: { price: number; hours: number; can: boolean; booked: boolean; /** True once it has been paid. */ paid: boolean };
  /** The bonus for one no-show, and the ids it can still be paid for. */
  callIn: { price: number; can: number[] };
  /** Too late to book once a day is open, so `can` is always false here. */
  walk: OpeningOffers['walk']; inspection: OpeningOffers['inspection'];
  /** Dollars paid so far this season, by what for. */
  spent: Shakedown['spent'];
}

/** Things a fair opens with for the first time. */
export interface FreshThings { rides: number; stands: number; buildings: number }

/** The five building projects of Addendum 8. */
export type BigProjectId = 'glasshouse' | 'square' | 'stage' | 'deck' | 'showcase';
export type OwnRideId = 'carousel' | 'swings' | 'coaster' | 'wheel';
export type PledgeId = 'prizes' | 'scholarships' | 'community' | 'bonus' | 'evening' | 'trees';
export type ParadeTime = 'morning' | 'afternoon' | 'dusk';

/** What a manager pays for season by season under Addendum 8. Anything left out is not done. */
export interface ExtrasPlan {
  pledges?: {
    /** Prize money: size 1, 2 or 3. */
    prizes?: 1 | 2 | 3;
    scholarships?: boolean;
    /** The weekday that is free, 0 to 11. A Saturday or Sunday does not count. */
    community?: number;
    bonus?: boolean;
    /** The zone with the supervised evening program. */
    evening?: number;
    trees?: boolean;
  };
  /** A parade on the listed days. The afternoon one is the default. */
  parade?: { time: ParadeTime; days: number[]; floats: number };
  /** Charge to go into the glasshouse. */
  glassFee?: boolean;
  /** Commission in the food hall. */
  hallRate?: number;
  /** The events office, which rents out repaired halls outside fair season. */
  office?: boolean;
  insurance?: boolean;
}

/** What a fair owns or has pledged under Addendum 8. Left out of the state until there is something in it. */
export interface Purchases {
  projects: { id: BigProjectId; /** First season it is open. */ opensYear: number }[];
  rides: OwnRideId[];
  buses: boolean;
  /** For each pledge: the last season it was paid, seasons in a row up to then, and its size or zone. */
  pledges: Partial<Record<PledgeId, { last: number; run: number; size: number }>>;
  /** The season after which the next fair was unlocked. */
  unlocked: number | null;
  /** One-time money spent so far, the unlock left out. */
  spent: number;
}

/** What Addendum 8 adds to a day. */
export interface ExtrasDay {
  /** True when a parade ran. A storm at its hour calls it off, and the crew is still paid. */
  parade: boolean; paradeCost: number;
  /** Food sold on the parade route, and by every other stand. */
  routeFood: number; otherFood: number;
  glassVisits: number; glassSales: number;
  hallSales: number; hallCommission: number; /** Sales that other stands lost to the hall. */ hallTaken: number;
  air: number;
  /** Ticket sales of rides the fair owns. */
  rideSales: number;
  /** Gate income given up on the community day. */
  forgone: number;
}

/** A season's books for Addendum 8. Its two totals are the `extras` lines in revenue and costs. */
export interface ExtrasBooks {
  income: { hall: number; glasshouse: number; rides: number; floats: number; rentals: number; insurance: number };
  costs: { projects: number; air: number; rides: number; buses: number; pledges: number; parade: number; office: number; insurance: number };
  /** Gate income given up on the community day. Not a cost line: the gate line is lower by this much. */
  forgone: number;
  /** Pledges paid this season, with their size or zone. */
  pledged: Partial<Record<PledgeId, number>>;
}

/** Ticket prices, and the crew at the Kiddieland and Cardinal Gate stations on each of the 12 days. */
export interface ChairliftPlan { oneWay: number; roundTrip: number; crew: [number, number][] }

/** The five parts of Addendum 6, each with its own switch. */
export type GroundsPart = 'restrooms' | 'chairlift' | 'butter' | 'dairy' | 'shade';
export type GroundsParts = Record<GroundsPart, boolean>;

/** The nine balance switches of Addendum 7, `shakedown` from Addendum 9, `overcharge` from Addendum 10, `nights` from Addendum 11, `calendar` from Addendum 13, `games` from Addendum 14, `todaysGrounds` from Addendum 16 and `levelsAgain` from Addendum 17. All off by default. The game has a label for each. */
export type BalanceSwitch = 'costCurve' | 'signatureLimit' | 'stormClause' | 'chaperoneNeedsOfficers' | 'rentVacancy'
  | 'readouts' | 'hallsByCrowd' | 'carnivalGuarantee' | 'coolingCapacity' | 'shakedown' | 'overcharge' | 'nights' | 'calendar' | 'games' | 'todaysGrounds' | 'levelsAgain';
/** The nine of Addendum 7 are always there. `shakedown`, from Addendum 9, `overcharge`, from Addendum 10, `nights`, from Addendum 11, `calendar`, from Addendum 13, `games`, from Addendum 14, `todaysGrounds`, from Addendum 16, and `levelsAgain`, from Addendum 17, are left out while they are off. */
export type BalanceSwitches = Record<Exclude<BalanceSwitch, 'shakedown' | 'overcharge' | 'nights' | 'calendar' | 'games' | 'todaysGrounds' | 'levelsAgain'>, boolean> & { shakedown?: true; overcharge?: true; nights?: true; calendar?: true; games?: true; todaysGrounds?: true; levelsAgain?: true };

/** A price of 0 makes the show free with admission. */
export interface Booking { act: string; price: number }
export interface PaidBooking { day: number; act: string; /** Deposit paid last winter. */ paid: number }

export type CardId = 'senior' | 'freeMorning' | 'seniorMorning' | 'family' | 'veterans' | 'college' | 'kids' | 'sensory' | 'charity' | 'cause';

/** A themed day, as data. Hours are indexes, 0 is 9:00. Arrays are by segment. */
export interface ThemeCard {
  readonly name: string;
  /** True when it cuts prices, so part of its crowd comes from other days. */
  readonly discount: boolean;
  readonly cost: number;
  readonly goodwill: number;
  readonly lift: readonly number[];
  readonly pays: readonly number[];
  /** Paying guests who come along with the extra ones. */
  readonly bring?: { readonly from: number; readonly to: number; readonly per: number };
  /** The original free morning window. */
  readonly freeMorning?: boolean;
  /** Its extra visits and the share let in free, where they are not those of `promotions`. */
  readonly morning?: { readonly more: number; readonly free: number };
  /** Ride price against normal, for some segments and hours. */
  readonly rides?: { readonly price: number; readonly from: number; readonly to: number; readonly segments: readonly number[] };
  /** Rides without lights and sound: thrill riders spend a little less until that hour. */
  readonly quietRides?: { readonly to: number; readonly spend: number };
  readonly needsKiddieRides?: boolean;
  /** Tilts arrivals over the day. Positive is later. */
  readonly arrive?: number;
  /** Extra leaving rate of families from 17:00. */
  readonly leaveEarly?: number;
  /** Food spending after 18:00, and beer sales, against normal. */
  readonly eveningFood?: number;
  readonly beer?: number;
  /** Tension per hour from 20:00 at comfort density. */
  readonly latePressure?: number;
  /** Calmer nights: share fewer unsupervised teens, and tension eased per hour by a uniformed presence. */
  readonly calm?: { readonly teens: number; readonly presence: number };
  /** Heat illness risk against a normal crowd. */
  readonly heatRisk?: number;
}

/** Repairs ordered in winter. They finish before the next season. */
export interface Works {
  lots: number; projects: ProjectId[];
  /** Closed restroom buildings to reopen, and new ones to build, by zone. */
  reopenRestrooms?: number[]; buildRestrooms?: number[];
  /** An outdoor zone to plant with shade trees. */
  plantTrees?: number;
  // Addendum 8.
  /** Pay for the next fair, if its three conditions hold. Settled before anything else is bought. */
  unlock?: boolean;
  big?: BigProjectId[]; ownRides?: OwnRideId[]; buses?: boolean;
}

export interface Ride { cls: number; model: number; name: string; /** Riders an hour while it runs. */ perHour: number; /** Heights admitted, inches. */ min: number; max: number; age: number; /** Seasons since it joined this lineup, 99 for an old hand. */ since: number }

export interface Deal { asset: AssetId; amount: number; yearsLeft: number }

export interface Vendor {
  id: number;
  tier: Tier;
  category: number; // 0 drinks, 1 meals, 2 snacks
  lot: LotKind;
  quality: number;
  weight: number;
  /** Take-home it needs, as a share of its normal gross. */
  reservation: number;
  /** Points off the posted rate, won in winter talks. */
  discount: number;
  normalGross: number;
  /** Smoothed sales as a share of a normal year. */
  trend: number;
  hasHookup: boolean;
  /** Index into the item list. */
  item: number;
  /** Good seasons in a row. */
  streak: number;
}

export interface Loan {
  balance: number;
  payment: number;
  yearsLeft: number;
  misses: number;
  paidOffYear: number | null;
  /** Set once the storm clause has been used on this loan. */
  deferred?: boolean;
}

export interface FairState {
  seed: number;
  year: number; // 1-based, the season about to be played
  cash: number;
  reputation: number;
  novelty: number;
  wear: number;
  vendors: Vendor[];
  nextVendorId: number;
  openingQuality: number;
  /** Normal gross per unit of vendor weight, by [side][category]. */
  salesPerWeight: number[][];
  parcels: { id: ParcelId; opensYear: number }[];
  underConstruction: boolean;
  loan: Loan;
  fired: boolean;
  start: StartKind;
  /** True when grades, variety, lineup, halls and sponsor deals act. Off in the `today` start by default. */
  live: boolean;
  lots: Record<LotKind, number>;
  /** 0 to 3, how much exhibit hall space is open. */
  hallStage: number;
  /** Landmark condition, 0 to 1. */
  landmarks: number;
  projects: ProjectId[];
  /** Crowd the payroll is sized for, as a share of today's. */
  crowdIndex: number;
  carnival: number;
  /** Share of the public that stays away after seasons worse than the reputation floor can show. */
  shunned: number;
  rides: Ride[];
  /** Booths let, by category. */
  booths: number[];
  deals: Deal[];
  /** Seasons since each food item arrived, -1 when nobody sells it. */
  itemAge: number[];
  /** True when rides have an hourly capacity and lines (Addendum 5). Follows `live` unless set apart. */
  rideLines: boolean;
  /** Acts signed last winter with a deposit. Null before the first winter, and while the bill is not in use. */
  bookings: PaidBooking[] | null;
  /** Which parts of Addendum 6 act. They follow `live` unless set apart. */
  parts: GroundsParts;
  /** Restroom buildings open by zone, and how many of them the player had built. */
  restrooms: { open: number[]; built: number[] };
  /** Seasons the butter display's theme has already been shown: 0 is new this year. */
  butterAge: number;
  /** Shade trees by zone, with the first season they stood. */
  trees: { zone: number; planted: number }[];
  /** Which balance fixes of Addendum 7 act. */
  balance: BalanceSwitches;
  /** Addendum 8. Left out while nothing from it has been bought or pledged. */
  bought?: Purchases;
  /** Addendum 9: what is new this season. Only there with `balance.shakedown` on, from the second season. */
  fresh?: FreshThings;
  /** Addendum 10: share of the public that stays away because of overcharging in seasons past. Left out while there is none. Only with `balance.overcharge` on. */
  grudge?: number;
  /** Addendum 12: the level the fair was started on. Left out on standard. It never changes. */
  level?: Level;
  /** For experiments: only these numbers of the level act, and the rest are those of standard. The game never sets it. */
  levelOnly?: readonly LevelNumber[];
}

export interface DayContext {
  day: number; // 0 to 11
  dow: number; // 0 Monday to 6 Sunday
  weather: Weather;
  stormFrom: number; // hour index, 99 when no closure
  stormTo: number;
  washout: boolean;
  demandNoise: number;
  concertNoise: number;
  teenMood: number[];
  /** Uniform draw for the wind at show time. */
  wind: number;
  /** Uniform draws for incidents: [night hour][zone] pairs of (does it happen, which kind). */
  rolls: number[][];
  /** Demand share lost to bad press. */
  press: number;
  /** Demand share that moved to a discount day of the same season. */
  shifted: number;
}

export interface Incident { day: number; hour: number; zone: number; kind: IncidentKind; cost: number }

export type SatisfactionLine =
  | 'start' | 'landmarks' | 'shows' | 'food' | 'clean' | 'fineDay' | 'extras'
  | 'crowding' | 'gateQueue' | 'foodQueue' | 'litter' | 'heat' | 'price' | 'menuPrice'
  | 'parkingPrice' | 'fullLots' | 'rides' | 'patrols' | 'incidents' | 'busRide' | 'complaints'
  | 'shabby' | 'halls' | 'ownStands' | 'familyRides'
  | 'dealDay' | 'show' | 'exitQueue' | 'rideQueue';
/** Lines that are only there while restrooms are on. */
export type RestroomLine = 'restroomLines' | 'restroomCondition';
/** Points for a clean list or open faults on the first weekend. Only there with `balance.shakedown` on. */
export type FaultLine = 'faults';

/** What Addendum 6 adds to a day. A part that is off is null. */
export interface GroundsDay {
  /** Guests who left early because of the heat. */
  heatExits: number;
  restrooms: {
    visits: number;
    /** Minutes from needing a restroom to reaching one, by [zone][hour]: the walk to another zone plus the line. */
    waits: number[][];
    /** Guests who went home over it. */
    leftEarly: number;
    /** Average condition met by those who used a building, 0 to 1, and the share of all visits made to portable units. */
    condition: number; portableShare: number;
    attendantCost: number;
  } | null;
  chairlift: {
    /** Trips up or down the line, tickets sold, ticket sales, and sales lost to the line. */
    rides: number; tickets: number; sales: number; lost: number;
    waits: number[]; crewCost: number;
  } | null;
  dairy: { sales: number; cost: number; /** Sales that nearby private drink vendors lost to a low price. */ taken: number } | null;
  shade: {
    /** Hours guests spent resting in shade, and food and ride dollars an hour from those guests and from everyone else outdoors at the time. */
    restHours: number; restSpend: number; otherSpend: number;
  } | null;
}

export interface DayResult {
  day: number;
  dow: number;
  weather: Weather;
  visitors: number;
  bySegment: number[];
  turnedAway: number;
  capUsed: number;
  guestHours: number;
  hourlyCrowd: number[];
  eveningCrowd: number; // mean guests on the grounds, 18:00 to 23:00
  eveningUnsupervised: number;
  satisfaction: number;
  satisfactionLines: Record<SatisfactionLine, number> & Partial<Record<RestroomLine | FaultLine, number>>;
  /** Guest spending on food by [side][category]. */
  food: number[][];
  foodHourly: number[][]; // [category][hour]
  foodLost: number[]; // demand lost to queues by category
  mealQueueMinutes: number; // worst hour
  /** Food purchases, small portions included. */
  foodItems: number;
  rides: number;
  ridesHourly: number[];
  /** Ride spending at normal prices, a count of rides taken. */
  rideUnits: number;
  // Addendum 5. All zero while ride lines are off.
  /** Rides guests set out to take, and ride spending lost to lines by class: thrill, family, kiddie. */
  rideAttempts: number;
  rideLost: number[];
  /** Minutes in line by [class][hour], and by hour on the slowest rides for small children. */
  rideWaits: number[][];
  smallWaits: number[];
  /** Ride-hours lost to breakdowns. */
  rideOutages: number;
  /** Beer sold after 18:00, part of drink sales. */
  beer: number;
  /** Mean tension over the zones from 20:00. */
  lateTension: number;
  themeCost: number;
  rainGear: number;
  gate: number;
  parking: number;
  concertTickets: number;
  concertRevenue: number;
  concertCost: number;
  /** People in the hall. The same as tickets sold unless the show was free. */
  hallGuests: number;
  busCost: number;
  busRiders: number;
  securityCost: number;
  coolingCost: number;
  activityCost: number;
  variableCost: number;
  heatEvents: number;
  heatCost: number;
  incidents: Incident[];
  incidentCost: number;
  incidentReputation: number;
  peakTension: number[];
  complaints: number;
  /** Fair income from the day (commission at the day's blended rate) less the costs that depend on the day. */
  contribution: number;
  foodCommission: number;
  /** The fair's own stands: sales, and stock plus labor. */
  ownSales: number;
  ownCost: number;
  /** Share of guest-hours spent indoors. */
  indoorShare: number;
  show: 'none' | 'on' | 'cancelled';
  showCost: number;
  /** Left out altogether while every part of Addendum 6 is off. */
  grounds?: GroundsDay;
  /** How well the grounds were patrolled. Only there with the `readouts` switch on. */
  coverage?: Coverage;
  /** Only there when something from Addendum 8 is at work. */
  extras?: ExtrasDay;
  /** Faults guests have met so far, how many of all are fixed, how many are open at closing time, and what was paid today. Only there with `balance.shakedown` on. */
  shakedown?: { shown: number; fixed: number; open: number; cost: number; /** What each fault cost today, by id, as an estimate for rides and stands. */ faults: { id: number; kind: FaultKind; cost: number }[] };
  /** Addendum 11: the night that followed, and what was found the next morning. Its cost is in this day's contribution. Only there with `balance.nights` on. */
  overnight?: Overnight;
  /** Addendum 14: the books of every game stall for the day, in the order of `gameStalls`. Only there with `balance.games` on. */
  games?: StallDay[];
}

/** Addendum 14: the kinds of game stall and the ride areas they stand in, by the names the page uses. */
export type GameKind = 'water-race' | 'balloons' | 'bottles' | 'three-games' | 'duck-pond' | 'star-toss' | 'pony-dash' | 'prize-patch';
export type RideAreaId = 'midway-main' | 'midway-small' | 'little-acorn-land';
/** One game stall of a fair. `area` and `number` say which one the page draws: the first in its ride area is 1. `id` is the two together, as in midway-main-1. `zone` is the simulation's, 0 to 5. `traffic`, from Addendum 15, is the foot traffic past it, 1 for a usual stall. */
export interface GameStall { id: string; kind: GameKind; area: RideAreaId; number: number; zone: number; traffic: number }
/** A stall's books over any stretch of time, in plays and dollars: sales = prizes + crew + fairShare + keeps. `keeps` is the carnival's, and below zero when the stall did not earn its crew. */
export interface StallBooks { plays: number; sales: number; prizes: number; crew: number; fairShare: number; keeps: number }
/** How an hour went for a stall. open: it could be played. full: it took all the plays it can. storm: the grounds were closed for a storm, and the crew waited. shut: the grounds or its zone had closed, or the hour is still to come. */
export type StallHourState = 'open' | 'full' | 'storm' | 'shut';
export interface StallDay extends GameStall, StallBooks {
  /** Plays guests wanted when the stall was full, and walked on. */
  lost: number;
  /** Addendum 15: plays that were wanted here while it was full and were played at another stall of the zone, and plays by guests who had found another stall full. Those are in `plays`. */
  wentOn: number; cameOver: number;
  /** Hours it could be played, full ones among them, and hours it was full. */
  openHours: number; fullHours: number;
  /** The same day by the hour, 14 of each from 9:00. `stallHour` in core/games.ts gives the whole books of one hour. */
  byHour: { plays: number[]; lost: number[]; wentOn: number[]; cameOver: number[]; state: StallHourState[] };
}
export interface StallSeason extends GameStall, StallBooks { lost: number; wentOn: number; cameOver: number; openHours: number; fullHours: number }

/** Officers on duty against the most that can do any good. Nothing in the simulation reads it. */
export interface Coverage {
  /** By [zone][hour from 18:00]. `full` stops all incidents, and officers past `useful` add nothing. Zero when nobody is there. */
  officers: number[][]; full: number[][]; useful: number[][];
  /** The daytime patrol against the busiest hour before 18:00. */
  day: { officers: number; useful: number };
}

export interface RevenueLines {
  gate: number; parking: number; foodCommission: number; boothRent: number; rainGear: number; midwayShare: number;
  concerts: number; sponsorship: number; rentals: number; camping: number; rvFees: number;
  ownStands: number;
  chairlift: number; dairy: number;
  /** Everything Addendum 8 earns. Left out when none of it is in use. */
  extras?: number;
  /** The fair's share of the sales of the game stalls. Only there with `balance.games` on. */
  games?: number;
}
export interface CostLines {
  wages: number; security: number; sanitation: number; entertainment: number; buses: number; utilities: number;
  marketing: number; insurance: number; overhead: number; premiums: number; cooling: number; policies: number;
  incidents: number; parcelUpkeep: number;
  ownStands: number;
  show: number;
  themes: number;
  restrooms: number; chairlift: number; butter: number; dairy: number;
  /** The yearly guarantee to the carnival. Zero unless `carnivalGuarantee` is on. */
  carnival: number;
  /** Everything Addendum 8 costs in a season. One-time prices are not in it, like land. */
  extras?: number;
  /** Overtime, call-in bonuses, the walk-through and the ride inspection. Only there with `balance.shakedown` on. */
  shakedown?: number;
}

export interface VendorSettlement { id: number; gross: number; commission: number; take: number; /** Extra cost of deal portions, not part of the split. */ dealCost: number; /** Addendum 11: nights on which the stand was broken into. Left out when there was none. */ broken?: number }

export interface SeasonResult {
  year: number;
  summer: string;
  days: DayResult[];
  visitors: number;
  satisfaction: number;
  foodSpend: number;
  rideSpend: number;
  revenue: RevenueLines;
  costs: CostLines;
  totalRevenue: number;
  totalCost: number;
  /** Before loan service. */
  net: number;
  vendorCount: number;
  iconicCount: number;
  /** Stands at grade 1, 2, 3 and 4. */
  grades: number[];
  itemCount: number;
  vendorQuality: number;
  settlements: VendorSettlement[];
  incidents: Incident[];
  accident: boolean;
  reputationHit: number;
  /** Deposits for this season's acts that left the bank before it began. Counted in the costs, so given back to cash once. */
  prepaid: number;
  /** Only filled in for managers that read it. Nothing in the simulation uses it. */
  mood?: SeasonMood;
  extras?: ExtrasBooks;
  /** Addendum 9: how the list went. Only there with `balance.shakedown` on. */
  shakedown?: { faults: Fault[]; openFriday: number; clean: boolean; spent: Shakedown['spent'] };
  /** Addendum 10: the adult ticket's price, what guests thought it was worth, and how far over that it was past the grace, as a share of the worth. Only with `balance.overcharge` on and a price past the grace. */
  overcharge?: { price: number; worth: number; over: number };
  /** Addendum 11: nights with something found, everything that was, and what the fair paid for it, which is on the `incidents` cost line. Only with `balance.nights` on. */
  nights?: { nights: number; cost: number; finds: ({ day: number } & NightFind)[] };
  /** Addendum 14: the books of every game stall for the season, in the order of each day's `games`. Their `fairShare` adds up to `revenue.games`. Only with `balance.games` on. */
  games?: StallSeason[];
}

/** Why a vendor is unhappy. */
export type MoodCause = 'commission' | 'dealDays' | 'cheapStand' | 'noHookup' | 'longLines' | 'weather';

export interface VendorMood {
  id: number;
  tier: Tier;
  /** 0 to 100. 100 is sure to come back. */
  mood: number;
  /** Mood points each cause takes away on its own, largest first. Causes that take nothing are left out. */
  causes: { cause: MoodCause; points: number }[];
  /** Addendum 11: points lost because the stand was broken into. Left out when it was not. */
  broken?: number;
}

/** Warnings come in this order, one step a day at most. */
export type WarningKind = 'note' | 'letter' | 'complaint';
export interface MoodWarning {
  day: number;
  kind: WarningKind;
  /** The grade of stand it speaks for, 1 to 4, and what to call the group. */
  grade: number;
  from: string;
  /** Share of that grade that is unhappy. */
  unhappy: number;
  /** The two largest causes, largest first. */
  causes: [MoodCause, MoodCause];
}

export interface SeasonMood {
  /** After each day: average mood, and the share of unhappy vendors in each grade (0 for a grade with no stands). */
  days: { day: number; mood: number; unhappy: number[] }[];
  /** Every vendor at closing day. */
  vendors: VendorMood[];
  warnings: MoodWarning[];
  /** The settings that vendors were living with. */
  plan: { commission: number; dealDays: number[] };
}

export interface WinterReport {
  returned: number;
  left: number;
  countered: number;
  applicants: number;
  hired: number;
  hiredQuality: number;
  applicantQuality: number;
  /** Return rate of established and iconic vendors. */
  bigReturnRate: number;
  leftIconic: number;
  /** Vendors that moved up a grade. */
  climbed: number;
  /** Return rate of vendors by category: drinks, meals, snacks. */
  returnByCategory: number[];
  /** Return rate of vendors by grade. */
  returnByGrade: number[];
  /** Acts left unsigned because the deposit was out of reach. */
  actsDropped: number;
  /** Signature stands, or trailers ready to become one, turned down this winter because every signature spot is taken. Only with `signatureLimit` on. */
  signatureFull?: number;
  /** Addendum 11: stands that left and would have stayed had they not been broken into. Only with `balance.nights` on. */
  brokenLeft?: number;
}
