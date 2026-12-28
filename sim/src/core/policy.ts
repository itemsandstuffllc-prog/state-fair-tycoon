import { TUNABLES as T } from '../tunables.ts';
import type { AssetId, FairState, Policy, StartKind } from './types.ts';

/** The settings a player finds on day one. The run-down fair opens with a lower gate, fewer shows and a smaller crew. */
export function defaultPolicy(start: StartKind = 'today'): Policy {
  const p = todayPolicy();
  if (start === 'today') return p;
  const R = T.starts.rundown;
  p.gatePrice = R.gatePrice;
  p.marketing = R.marketing;
  p.concerts = [...R.concerts];
  p.rvHookups = R.rvHookups;
  p.carnival = R.carnival;
  p.security.dayOfficers = Math.round(p.security.dayOfficers * R.officerScale);
  p.security.night = p.security.night.map((n) => Math.round(n * R.officerScale));
  return p;
}

function todayPolicy(): Policy {
  return {
    gatePrice: T.prices.adultGate,
    parkingPrice: T.prices.parking,
    wristband: T.prices.wristband,
    commission: T.vendors.defaultCommission,
    primeOffset: T.vendors.primeOffset,
    acceptCounters: 'iconic',
    staff: { gate: 1, sanitation: 1, maintenance: 1 },
    marketing: T.money.marketing,
    security: { dayOfficers: T.security.dayOfficers, night: [...T.security.nightOfficers], byDay: [1, 1, 1, 1] },
    lights: false,
    cameras: false,
    lateActivity: false,
    bagChecks: false,
    chaperone: false,
    closeHour: 14,
    beerCutoff: 13,
    parkAndRide: Array(12).fill(0),
    // Wed Thu Fri Sat Sun Mon Tue Wed Thu Fri Sat Sun
    concerts: ['mid', 'mid', 'mid', 'mid', 'local', 'none', 'mid', 'top', 'mid', 'mid', 'mid', 'none'],
    cooling: [0, 0, 0, 0, 0, 0],
    coolingHotDaysOnly: true,
    rvHookups: T.rv.hookups,
    rvFee: T.rv.fee,
    sellParcelOnMiss: true,
    prepayLoan: false,
    favorVariety: false,
    replacePopups: false,
    carnival: 2,
    rideMix: null,
    boothMix: null,
    boothRent: 1,
    ownStands: 0,
    ownStandPrice: 1,
    sponsorAssets: T.sponsors.assets.filter((a) => a.opening).map((a): AssetId => a.id),
    sponsorYears: 1,
    dealDays: [],
    dealPrice: T.dealDay.defaultPrice,
    show: 'none',
    showDays: [],
    exitStaff: 1,
    calendar: Array(12).fill(null),
    bill: null,
    portables: [0, 0, 0, 0, 0, 0],
    attendants: Array(12).fill(1),
    chairlift: { oneWay: T.chairlift.oneWay, roundTrip: T.chairlift.roundTrip, crew: Array.from({ length: 12 }, () => [T.chairlift.fullCrew, T.chairlift.fullCrew]) },
    newButterTheme: false,
    dairy: { open: true, price: 1 },
  };
}

/** Combined effect of every parcel that is open this year. */
export interface ParcelEffects {
  spaces: number; camping: number; busDiscount: number; busCapacity: number; rideBoost: number; midwayComfort: number;
  teenPull: number; foodLots: number; grandstand: boolean; satisfaction: number; hookups: number; applicantQuality: number; freesVendorLot: boolean; upkeep: number;
}

export function parcelEffects(state: Pick<FairState, 'parcels' | 'year' | 'bought'>): ParcelEffects {
  const e: ParcelEffects = {
    spaces: 0, camping: 0, busDiscount: 0, busCapacity: 0, rideBoost: 0, midwayComfort: 0, teenPull: 0, foodLots: 0,
    grandstand: false, satisfaction: 0, hookups: 0, applicantQuality: 0, freesVendorLot: false, upkeep: 0,
  };
  for (const owned of state.parcels) {
    const def = T.parcels.find((p) => p.id === owned.id)!;
    e.upkeep += def.upkeep;
    if (owned.opensYear > state.year) continue;
    if ('spaces' in def) e.spaces += def.spaces;
    if ('camping' in def) e.camping += def.camping;
    if ('busDiscount' in def) { e.busDiscount += def.busDiscount; e.busCapacity += def.busCapacity; }
    if ('rideBoost' in def) { e.rideBoost += def.rideBoost; e.midwayComfort += def.midwayComfort; e.teenPull += def.teenPull; }
    if ('foodLots' in def) e.foodLots += def.foodLots;
    if ('grandstand' in def) e.grandstand = true;
    if ('satisfaction' in def) e.satisfaction += def.satisfaction;
    if ('hookups' in def) { e.hookups += def.hookups; e.applicantQuality += def.applicantQuality; e.freesVendorLot = true; }
  }
  // Addendum 8: the parking deck, and buses the fair owns. The shuttle lot's saving is on hired buses, so the two do not add up.
  if (state.bought?.projects.some((x) => x.id === 'deck' && x.opensYear <= state.year)) e.spaces += T.later.deck.spaces;
  if (state.bought?.buses) e.busDiscount = Math.max(e.busDiscount, 1 - T.later.buses.lotCost / T.access.parkAndRide.lotCost);
  return e;
}
