import { TUNABLES as T } from '../tunables.ts';
import type { FairState, Policy } from './types.ts';

/** The settings a player finds on day one. */
export function defaultPolicy(): Policy {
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
    seniorDay: null,
    freeMorning: null,
    // Wed Thu Fri Sat Sun Mon Tue Wed Thu Fri Sat Sun
    concerts: ['mid', 'mid', 'mid', 'mid', 'local', 'none', 'mid', 'top', 'mid', 'mid', 'mid', 'none'],
    cooling: [0, 0, 0, 0, 0, 0],
    coolingHotDaysOnly: true,
    rvHookups: T.rv.hookups,
    rvFee: T.rv.fee,
    sellParcelOnMiss: true,
    prepayLoan: false,
  };
}

/** Combined effect of every parcel that is open this year. */
export interface ParcelEffects {
  spaces: number; camping: number; busDiscount: number; busCapacity: number; rideBoost: number; midwayComfort: number;
  teenPull: number; foodLots: number; grandstand: boolean; satisfaction: number; hookups: number; applicantQuality: number; freesVendorLot: boolean; upkeep: number;
}

export function parcelEffects(state: Pick<FairState, 'parcels' | 'year'>): ParcelEffects {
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
  return e;
}
