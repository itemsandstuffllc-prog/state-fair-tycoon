export type Weather = 'fine' | 'normal' | 'hot' | 'rain' | 'storm';
export type Tier = 'local' | 'established' | 'iconic';
export type LotKind = 'back' | 'prime' | 'hall';
export type ConcertTier = 'none' | 'local' | 'mid' | 'top';
export type IncidentKind = 'vandalism' | 'brawl' | 'panic';
export type ParcelId = 'armory' | 'campground' | 'shuttle' | 'southmidway' | 'frontage' | 'grandstand' | 'farm' | 'village';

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
  seniorDay: number | null;
  freeMorning: number | null;
  concerts: ConcertTier[];
  /** Cooling stations per zone, and whether they only run on hot days. */
  cooling: number[];
  coolingHotDaysOnly: boolean;
  rvHookups: number;
  rvFee: number;
  sellParcelOnMiss: boolean;
  prepayLoan: boolean;
}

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
}

export interface Loan {
  balance: number;
  payment: number;
  yearsLeft: number;
  misses: number;
  paidOffYear: number | null;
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
  /** Uniform draws for incidents: [night hour][zone] pairs of (does it happen, which kind). */
  rolls: number[][];
  /** Demand share lost to bad press. */
  press: number;
}

export interface Incident { day: number; hour: number; zone: number; kind: IncidentKind; cost: number }

export type SatisfactionLine =
  | 'start' | 'landmarks' | 'shows' | 'food' | 'clean' | 'fineDay' | 'extras'
  | 'crowding' | 'gateQueue' | 'foodQueue' | 'litter' | 'heat' | 'price' | 'menuPrice'
  | 'parkingPrice' | 'fullLots' | 'rides' | 'patrols' | 'incidents' | 'busRide' | 'complaints';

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
  satisfactionLines: Record<SatisfactionLine, number>;
  /** Guest spending on food by [side][category]. */
  food: number[][];
  foodHourly: number[][]; // [category][hour]
  foodLost: number[]; // demand lost to queues by category
  mealQueueMinutes: number; // worst hour
  rides: number;
  rainGear: number;
  gate: number;
  parking: number;
  concertTickets: number;
  concertRevenue: number;
  concertCost: number;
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
}

export interface RevenueLines {
  gate: number; parking: number; foodCommission: number; boothRent: number; rainGear: number; midwayShare: number;
  concerts: number; sponsorship: number; rentals: number; camping: number; rvFees: number;
}
export interface CostLines {
  wages: number; security: number; sanitation: number; entertainment: number; buses: number; utilities: number;
  marketing: number; insurance: number; overhead: number; premiums: number; cooling: number; policies: number;
  incidents: number; parcelUpkeep: number;
}

export interface VendorSettlement { id: number; gross: number; commission: number; take: number }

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
  vendorQuality: number;
  settlements: VendorSettlement[];
  incidents: Incident[];
  accident: boolean;
  reputationHit: number;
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
}
