import { TUNABLES as T } from '../tunables.ts';
import { clamp, normal, pick, stream, sum } from './rng.ts';
import type { Rng } from './rng.ts';
import { parcelEffects } from './policy.ts';
import type { DayResult, FairState, LotKind, Policy, Tier, Vendor, VendorSettlement, WinterReport } from './types.ts';

const V = T.vendors;
export const side = (v: Pick<Vendor, 'lot'>): number => (v.lot === 'hall' ? 1 : 0);
export const needsHookup = (tier: Tier): boolean => tier !== 'local';

export function rateFor(v: Pick<Vendor, 'lot' | 'discount'>, p: Policy): number {
  const offset = v.lot === 'hall' ? V.hallOffset : v.lot === 'prime' ? p.primeOffset : 0;
  return clamp(p.commission + offset - v.discount, V.minRate, 0.6);
}

/** Menu price against normal. Vendors pass part of any fee change into prices. */
export function menuPrice(v: Pick<Vendor, 'lot'>, rate: number): number {
  const normalRate = V.defaultCommission + (v.lot === 'hall' ? V.hallOffset : 0);
  return Math.max(0.8, 1 + (V.passThrough * (rate - normalRate)) / (1 - rate));
}

export function takeHome(v: Vendor, gross: number, rate: number, price: number, rvFee: number): number {
  const lodging = needsHookup(v.tier) ? (v.hasHookup ? rvFee : T.rv.offsiteCost) : 0;
  return gross * (1 - rate) - (V.variableCost * gross) / price - V.fixedCost * v.normalGross - lodging;
}

function newVendor(rng: Rng, id: number, tier: Tier, category: number, lot: LotKind, qualityShift: number): Vendor {
  const [qm, qs] = V.quality[tier];
  const [rm, rs] = V.reservation[tier];
  const quality = clamp(qm + qualityShift + normal(rng) * qs, 0.15, 1);
  return {
    id, tier, category, lot, quality,
    weight: V.weight[tier] * V.lotWeight[lot],
    reservation: clamp(rm + normal(rng) * rs, 0.03, 0.18),
    discount: 0, normalGross: 0, trend: 1, hasHookup: false,
  };
}

export function openingVendors(seed: number): { vendors: Vendor[]; perWeight: number[][]; quality: number } {
  const rng = stream(seed, 'vendors', 0);
  const vendors: Vendor[] = [];
  // Iconic stands hold prime lots, established operators take the rest of prime and the halls, locals fill the back rows.
  const plan: [Tier, LotKind, number][] = [
    ['iconic', 'prime', V.tierCount.iconic],
    ['established', 'prime', V.openingLots.prime - V.tierCount.iconic],
    ['established', 'hall', 10],
    ['established', 'back', V.tierCount.established - 10 - (V.openingLots.prime - V.tierCount.iconic)],
    ['local', 'hall', V.openingLots.hall - 10],
    ['local', 'back', V.tierCount.local - (V.openingLots.hall - 10)],
  ];
  for (const [tier, lot, n] of plan) {
    const pattern = V.categoryPattern[tier];
    for (let i = 0; i < n; i++) vendors.push(newVendor(rng, vendors.length, tier, pattern[i % pattern.length]!, lot, 0));
  }
  const perWeight = [0, 1].map((s) => [0, 1, 2].map((c) => {
    const w = sum(vendors.filter((v) => side(v) === s && v.category === c).map((v) => v.weight));
    return V.normalSales[s as 0 | 1][c as 0 | 1 | 2] / Math.max(w, 0.1);
  }));
  for (const v of vendors) v.normalGross = v.weight * perWeight[side(v)]![v.category]!;
  assignHookups(vendors, T.rv.hookups);
  return { vendors, perWeight, quality: meanQuality(vendors) };
}

export function meanQuality(vendors: Vendor[]): number {
  const w = sum(vendors.map((v) => v.weight));
  return w > 0 ? sum(vendors.map((v) => v.weight * v.quality)) / w : 0;
}

/** Iconic stands get hookups first, then established operators by quality. */
export function assignHookups(vendors: Vendor[], hookups: number): void {
  const order = vendors.filter((v) => needsHookup(v.tier))
    .sort((a, b) => (a.tier === b.tier ? b.quality - a.quality || a.id - b.id : a.tier === 'iconic' ? -1 : 1));
  for (const v of vendors) v.hasHookup = false;
  order.forEach((v, i) => { v.hasHookup = i < hookups; });
}

/** Hookups on offer. Nobody rents one that costs more than lodging off site. */
export const hookupCount = (state: FairState, p: Policy): number =>
  p.rvFee > T.rv.offsiteCost ? 0 : p.rvHookups + parcelEffects(state).hookups;

/** Hookups rented: food vendors first, then other crews while the price is right. */
export function hookupsRented(state: FairState, p: Policy): number {
  const total = hookupCount(state, p);
  const food = Math.min(total, state.vendors.filter((v) => needsHookup(v.tier)).length);
  const others = T.rv.otherDemand * clamp(1 - (p.rvFee - T.rv.fee) / (T.rv.offsiteCost - T.rv.fee), 0, 1.2);
  return food + Math.min(total - food, others);
}

/** Season-long description of the food offer, so the hourly loop never touches single vendors. */
export interface FoodMarkets {
  capacity: number[][]; // dollars per hour, [side][category]
  spend: number[][]; // spend multiplier from menu prices
  offer: number; // 1.0 is the opening roster
  priceIndex: number;
  iconic: number;
  blendedRate: number[][];
}

export function foodMarkets(state: FairState, p: Policy): FoodMarkets {
  const zero = () => [[0, 0, 0], [0, 0, 0]];
  const capacity = zero(), num = zero(), den = zero(), fee = zero();
  let iconic = 0, pw = 0, w = 0;
  for (const v of state.vendors) {
    const s = side(v), c = v.category;
    const rate = rateFor(v, p), price = menuPrice(v, rate);
    const pull = v.weight * price ** (1 - V.unitElasticity);
    capacity[s]![c]! += V.capacityPerHour[v.tier] * V.categorySpeed[c as 0 | 1 | 2] * (s === 1 ? V.hallSpeed : 1) * price;
    num[s]![c]! += pull;
    den[s]![c]! += v.weight;
    fee[s]![c]! += pull * rate;
    pw += price * v.weight;
    w += v.weight;
    if (v.tier === 'iconic') iconic++;
  }
  const lots = V.openingLots.back + V.openingLots.prime + V.openingLots.hall;
  const variety = Math.max(0.05, state.vendors.length / lots);
  const offer = variety ** V.varietyPower * Math.max(0.05, meanQuality(state.vendors) / state.openingQuality) ** V.qualityPower;
  const div = (a: number[][], b: number[][]) => a.map((r, s) => r.map((x, c) => (b[s]![c]! > 0 ? x / b[s]![c]! : 0)));
  return { capacity, spend: div(num, den), offer, priceIndex: w > 0 ? pw / w : 1, iconic, blendedRate: div(fee, num) };
}

/** Splits the season's market sales over vendors. Gross always equals commission plus what the vendor keeps. */
export function settle(state: FairState, p: Policy, days: DayResult[]): VendorSettlement[] {
  const totals = [[0, 0, 0], [0, 0, 0]];
  for (const d of days) for (let s = 0; s < 2; s++) for (let c = 0; c < 3; c++) totals[s]![c]! += d.food[s]![c]!;
  const pulls = [[0, 0, 0], [0, 0, 0]];
  const rows = state.vendors.map((v) => {
    const rate = rateFor(v, p);
    const pull = v.weight * menuPrice(v, rate) ** (1 - V.unitElasticity);
    pulls[side(v)]![v.category]! += pull;
    return { v, rate, pull };
  });
  return rows.map(({ v, rate, pull }) => {
    const gross = (totals[side(v)]![v.category]! * pull) / pulls[side(v)]![v.category]!;
    const commission = gross * rate;
    return { id: v.id, gross, commission, take: gross - commission };
  });
}

/** Winter: every vendor returns, counters or leaves, then outside applicants fill the empty lots. */
export function winterVendors(state: FairState, p: Policy, settlements: VendorSettlement[]): { vendors: Vendor[]; nextId: number; report: WinterReport; newcomers: number } {
  const rng = stream(state.seed, 'winter', state.year);
  const hookups = hookupCount({ ...state, year: state.year + 1 }, p);
  const pool = state.vendors.map((v) => ({ ...v }));
  assignHookups(pool, hookups);
  const report: WinterReport = {
    returned: 0, left: 0, countered: 0, applicants: 0, hired: 0, hiredQuality: 0, applicantQuality: 0, bigReturnRate: 1, leftIconic: 0,
  };
  const stay: Vendor[] = [];
  let big = 0, bigStayed = 0;
  for (let i = 0; i < pool.length; i++) {
    const v = pool[i]!;
    const roll = rng(), hookRoll = rng();
    v.trend = V.memory * (settlements[i]!.gross / v.normalGross) + (1 - V.memory) * v.trend;
    const judge = () => {
      const rate = rateFor(v, p);
      return takeHome(v, v.trend * v.normalGross, rate, menuPrice(v, rate), p.rvFee) / (v.reservation * v.normalGross);
    };
    let ratio = judge();
    let extra = needsHookup(v.tier) && v.hasHookup ? T.rv.feeLeave * Math.max(0, p.rvFee - T.rv.fee) / 1000 : 0;
    if (ratio < V.counterBand) {
      report.countered++;
      const accept = p.acceptCounters === 'all' || (p.acceptCounters === 'iconic' && v.tier === 'iconic');
      if (accept && v.discount < 2 * V.counterCut) {
        v.discount += V.counterCut;
        ratio = judge();
      } else extra += V.refusedExtraLeave;
    }
    const leave = clamp(V.baseAttrition + extra + 1 / (1 + Math.exp(-V.leaveSteepness * (1 - ratio))), 0, 1);
    const stranded = needsHookup(v.tier) && !v.hasHookup && hookRoll < T.rv.noHookupLeave;
    const goes = roll < leave || stranded;
    if (needsHookup(v.tier)) { big++; if (!goes) bigStayed++; }
    if (goes) { report.left++; if (v.tier === 'iconic') report.leftIconic++; } else { report.returned++; stay.push(v); }
  }
  report.bigReturnRate = big ? bigStayed / big : 1;

  // Open lots by kind, best first.
  const e = parcelEffects({ ...state, year: state.year + 1 });
  const open = (kind: LotKind, n: number) => Math.max(0, n - stay.filter((v) => v.lot === kind).length);
  const lots: LotKind[] = [
    ...Array<LotKind>(open('prime', V.openingLots.prime + e.foodLots)).fill('prime'),
    ...Array<LotKind>(open('hall', V.openingLots.hall)).fill('hall'),
    ...Array<LotKind>(open('back', V.openingLots.back)).fill('back'),
  ];

  const a = stream(state.seed, 'applicants', state.year);
  const feeGap = p.commission - V.defaultCommission;
  let freeHookups = hookups - stay.filter((v) => needsHookup(v.tier)).length;
  const count = Math.round(V.applicants * state.reputation ** V.applicantRepPower
    * Math.exp(-V.applicantFeeSlope * feeGap) * Math.max(0.2, 1 - T.rv.applicantFeeSlope * (p.rvFee - T.rv.fee)));
  const iconicChance = p.commission > V.applicantIconicMaxFee ? 0
    : V.applicantIconicChance * clamp((state.reputation - V.applicantIconicRep) / (1 - V.applicantIconicRep), 0, 2);
  const applicants: Vendor[] = [];
  for (let i = 0; i < Math.min(count, 200); i++) {
    const localShare = clamp(V.applicantLocalShare - V.applicantLocalSlope * feeGap, 0.2, 0.9);
    const r = a();
    const tier: Tier = r < iconicChance ? 'iconic' : a() < localShare ? 'local' : 'established';
    applicants.push(newVendor(a, state.nextVendorId + i, tier, pick(a, [0.3, 0.42, 0.28]), 'back', V.applicantQualityShift + e.applicantQuality - V.applicantQualitySlope * feeGap));
  }
  report.applicants = applicants.length;
  report.applicantQuality = meanQuality(applicants);
  applicants.sort((x, y) => y.quality * Math.sqrt(y.weight) - x.quality * Math.sqrt(x.weight) || x.id - y.id);
  const hired: Vendor[] = [];
  for (const v of applicants) {
    if (hired.length >= lots.length) break;
    if (needsHookup(v.tier)) { if (freeHookups <= 0) continue; freeHookups--; }
    v.lot = lots[hired.length]!;
    v.weight = V.weight[v.tier] * V.lotWeight[v.lot];
    v.normalGross = v.weight * state.salesPerWeight[side(v)]![v.category]!;
    hired.push(v);
  }
  report.hired = hired.length;
  report.hiredQuality = meanQuality(hired);
  const vendors = [...stay, ...hired];
  assignHookups(vendors, hookups);
  return { vendors, nextId: state.nextVendorId + applicants.length, report, newcomers: hired.length };
}
