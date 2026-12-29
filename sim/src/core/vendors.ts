import { TUNABLES as T } from '../tunables.ts';
import { clamp, normal, pick, stream, sum } from './rng.ts';
import type { Rng } from './rng.ts';
import { houseRules } from './balance.ts';
import { dealDepth, isDealDay } from './events.ts';
import { ITEM_COUNT, hasDeal, itemsOf, varietyEffect } from './items.ts';
import type { VarietyEffect } from './items.ts';
import { parcelEffects } from './policy.ts';
import { dairyPlan } from './dairy.ts';
import { ownStandCount } from './site.ts';
import type { DayResult, FairState, LotKind, Policy, Tier, Vendor, VendorSettlement, WinterReport } from './types.ts';

const V = T.vendors;
export const side = (v: Pick<Vendor, 'lot'>): number => (v.lot === 'hall' ? 1 : 0);
export const needsHookup = (tier: Tier): boolean => tier === 'established' || tier === 'iconic';
/** Grades 1 to 4. */
export const TIERS: readonly Tier[] = ['popup', 'local', 'established', 'iconic'];

export function rateFor(v: Pick<Vendor, 'lot' | 'discount'>, p: Policy): number {
  const offset = v.lot === 'hall' ? V.hallOffset : v.lot === 'prime' ? p.primeOffset : 0;
  return clamp(p.commission + offset - v.discount, p.rateFloor ?? V.minRate, 0.6);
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
    reservation: clamp(rm + normal(rng) * rs, V.reservationRange[0], V.reservationRange[1]),
    discount: 0, normalGross: 0, trend: 1, hasHookup: false, item: itemsOf(category)[0]!, streak: 0,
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
  dealItems(vendors);
  const perWeight = [0, 1].map((s) => [0, 1, 2].map((c) => {
    const w = sum(vendors.filter((v) => side(v) === s && v.category === c).map((v) => v.weight));
    return V.normalSales[s as 0 | 1][c as 0 | 1 | 2] / Math.max(w, 0.1);
  }));
  for (const v of vendors) v.normalGross = v.weight * perWeight[side(v)]![v.category]!;
  assignHookups(vendors, T.rv.hookups);
  return { vendors, perWeight, quality: meanQuality(vendors) };
}

/** Hands out items in turn, so each category is spread as evenly as its count allows. */
export function dealItems(vendors: Vendor[], allowed?: readonly number[]): void {
  const next = [0, 0, 0];
  for (const v of vendors) { const items = itemsOf(v.category, allowed); v.item = items[next[v.category]!++ % items.length]!; }
}

/** The neglected fair's stands: mostly pop-ups, some plain trailers in the better spots, and only a few kinds of food. */
export function rundownVendors(seed: number, perWeight: number[][]): Vendor[] {
  const R = T.starts.rundown;
  const rng = stream(seed, 'rundown', 0);
  const lots: LotKind[] = [...Array<LotKind>(R.lots.prime).fill('prime'), ...Array<LotKind>(R.lots.hall).fill('hall'), ...Array<LotKind>(R.lots.back).fill('back')];
  const vendors = lots.map((lot, i) => {
    const tier: Tier = i < lots.length - R.popups ? 'local' : 'popup';
    const pattern = V.categoryPattern[tier];
    return newVendor(rng, i, tier, pattern[i % pattern.length]!, lot, 0);
  });
  dealItems(vendors, R.items);
  for (const v of vendors) v.normalGross = v.weight * perWeight[side(v)]![v.category]!;
  return vendors;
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
  /** The fair's own stands, and their share of outdoor sales by category. */
  ownStands: number;
  ownShare: number[];
  /** Kinds of food on sale. */
  items: number;
}

export function foodMarkets(state: FairState, policy: Policy, deal = false): FoodMarkets {
  const p = houseRules(state, policy);
  const zero = () => [[0, 0, 0], [0, 0, 0]];
  const capacity = zero(), num = zero(), den = zero(), fee = zero();
  let iconic = 0, pw = 0, w = 0, qw = 0, stands = 0;
  const variety = varietyEffect(state);
  const own = [0, 0, 0], split = zero();
  for (const v of state.vendors) {
    const s = side(v), c = v.category;
    const rate = rateFor(v, p), price = menuPrice(v, rate);
    const pull = v.weight * price ** (1 - V.unitElasticity);
    capacity[s]![c]! += V.capacityPerHour[v.tier] * V.categorySpeed[c as 0 | 1 | 2] * (s === 1 ? V.hallSpeed : 1) * price;
    num[s]![c]! += pull;
    den[s]![c]! += v.weight;
    // The split between stands also depends on what each one sells.
    const cut = pullOf(v, p, variety, deal);
    split[s]![c]! += cut;
    fee[s]![c]! += cut * rate;
    qw += v.weight * v.quality;
    stands += v.tier === 'popup' ? T.grades.popupOffer : 1;
    pw += price * v.weight;
    w += v.weight;
    if (v.tier === 'iconic') iconic++;
  }
  const lots = V.openingLots.back + V.openingLots.prime + V.openingLots.hall;
  let ownWeight = 0; // left out of the menu price index, since cheap own stands have their own satisfaction line
  const O = T.ownStands, count = ownStandCount(p), plain = [...num[0]!];
  for (let i = 0; i < count; i++) {
    const c = O.categories[i % O.categories.length]!;
    const price = Math.max(O.minPrice, p.ownStandPrice);
    const pull = O.weight * price ** (1 - V.unitElasticity);
    // A low price mostly moves sales away from private stands. Only part of it is new spending.
    num[0]![c]! += O.weight * (1 + O.newDemand * (price ** (1 - V.unitElasticity) - 1));
    den[0]![c]! += O.weight;
    // Compared at the average stand's pull, so an own stand at market price takes the same cut as a private one its size.
    const usual = split[0]![c]! > 0 ? split[0]![c]! / Math.max(0.001, plain[c]!) : 1;
    own[c]! += pull * usual;
    capacity[0]![c]! += O.capacityPerHour * V.categorySpeed[c as 0 | 1 | 2] * price;
    ownWeight += O.weight;
    qw += O.weight * O.quality;
    stands++;
  }
  own.forEach((x, c) => { split[0]![c]! += x; });
  const filled = Math.max(0.05, stands / lots);
  const offer = filled ** V.varietyPower * Math.max(0.05, (w + ownWeight > 0 ? qw / (w + ownWeight) : 0) / state.openingQuality) ** V.qualityPower * variety.offer;
  const div = (a: number[][], b: number[][]) => a.map((r, s) => r.map((x, c) => (b[s]![c]! > 0 ? x / b[s]![c]! : 0)));
  return {
    capacity, spend: div(num, den).map((r) => r.map((x, c) => x * variety.category[c]!)), offer, priceIndex: w > 0 ? pw / w : 1, iconic,
    blendedRate: div(fee, split), ownStands: count, ownShare: own.map((x, c) => (x > 0 ? x / split[0]![c]! : 0)), items: variety.distinct,
  };
}

/** Relative pull of one stand in the split of its market's sales. */
function pullOf(v: Vendor, p: Policy, variety: VarietyEffect, deal: boolean): number {
  return v.weight * menuPrice(v, rateFor(v, p)) ** (1 - V.unitElasticity) * variety.pull(v) * (deal ? T.dealDay.passing[v.tier] : 1);
}

/** Splits the season's private market sales over vendors. Gross always equals commission plus what the vendor keeps. */
export function settle(state: FairState, policy: Policy, days: DayResult[]): VendorSettlement[] {
  const p = houseRules(state, policy);
  const variety = varietyEffect(state);
  const gross = state.vendors.map(() => 0), onDeal = state.vendors.map(() => 0);
  for (const deal of [false, true]) {
    const group = days.filter((d) => isDealDay(p, d.day) === deal);
    if (group.length === 0) continue;
    const market = foodMarkets(state, p, deal);
    const totals = [[0, 0, 0], [0, 0, 0]], pulls = [[0, 0, 0], [0, 0, 0]];
    for (const d of group) for (let s = 0; s < 2; s++) for (let c = 0; c < 3; c++) totals[s]![c]! += d.food[s]![c]!;
    const pull = state.vendors.map((v) => pullOf(v, p, variety, deal));
    state.vendors.forEach((v, i) => { pulls[side(v)]![v.category]! += pull[i]!; });
    state.vendors.forEach((v, i) => {
      const s = side(v), c = v.category, priv = s === 0 ? 1 - market.ownShare[c]! : 1;
      const share = (totals[s]![c]! * priv * pull[i]!) / pulls[s]![c]!;
      gross[i]! += share;
      if (deal) onDeal[i]! += share;
    });
  }
  const thin = T.dealDay.thinMargin * dealDepth(p.dealPrice);
  // Addendum 11: how often each stand was broken into on the nights after these days.
  const broken = days.flatMap((d) => d.overnight?.finds ?? []).filter((f) => f.kind === 'stand').map((f) => f.stand);
  return state.vendors.map((v, i) => {
    const commission = gross[i]! * rateFor(v, p);
    return { id: v.id, gross: gross[i]!, commission, take: gross[i]! - commission, dealCost: onDeal[i]! * thin, ...(broken.includes(v.id) ? { broken: broken.filter((id) => id === v.id).length } : {}) };
  });
}

/** Season-wide reasons to leave that do not show in a vendor's own books. */
export interface Grievances { /** Extra chance to quit by category, from the fair's own cheap stands. */ undercut: number[]; /** The same for drink stands indoors, from a cheap dairy counter. */ undercutHall: number; exclusive: boolean; /** Deal days past the tolerated number, deeper ones counting more. */ dealsOver: number }

/** The fair's own cheap stands and an exclusive drink deal sour the vendors who compete with them. So do too many deal days. */
export function grievances(state: FairState, p: Policy): Grievances {
  const undercut = [0, 0, 0];
  for (let i = 0; i < ownStandCount(p); i++) undercut[T.ownStands.categories[i % T.ownStands.categories.length]!]! += T.ownStands.undercut * clamp(1 - p.ownStandPrice, 0, 1);
  const dairy = state.parts.dairy ? dairyPlan(state, p) : null;
  return { undercut, undercutHall: dairy ? T.ownStands.undercut * clamp(1 - dairy.price, 0, 1) : 0, exclusive: hasDeal(state, 'drinks'), dealsOver: Math.max(0, new Set(p.dealDays).size - T.dealDay.tolerated) * dealDepth(p.dealPrice) };
}

/**
 * How likely a vendor is to quit this winter, given its smoothed sales (`trend`) and what deal portions cost it. The winter decision
 * and the mood readout both use this. A vendor with no hookup can also leave for that reason alone, which is not counted here.
 * `broken` is how often the stand was broken into this season.
 */
export function quitOdds(v: Vendor, p: Policy, dealCost: number, g: Grievances, broken = 0): { chance: number; countered: boolean; discount: number } {
  let discount = v.discount, countered = false;
  const judge = () => {
    const rate = rateFor({ lot: v.lot, discount }, p);
    return takeHome(v, v.trend * v.normalGross, rate, menuPrice(v, rate), p.rvFee) / (v.reservation * v.normalGross) - dealCost / (v.reservation * v.normalGross);
  };
  let ratio = judge();
  let extra = needsHookup(v.tier) && v.hasHookup ? T.rv.feeLeave * Math.max(0, p.rvFee - T.rv.fee) / 1000 : 0;
  if (ratio < V.counterBand) {
    countered = true;
    const accept = p.acceptCounters === 'all' || (p.acceptCounters === 'iconic' && v.tier === 'iconic');
    if (accept && discount < 2 * V.counterCut) {
      discount += V.counterCut;
      ratio = judge();
    } else extra += V.refusedExtraLeave;
  }
  extra += T.dealDay.leave[v.tier] * g.dealsOver;
  if (side(v) === 0) extra += g.undercut[v.category]!;
  else if (v.category === 0) extra += g.undercutHall;
  if (g.exclusive && v.category === 0) extra += T.sponsors.exclusiveLeave;
  extra += T.nights.stand.leave * broken;
  return { chance: clamp(V.baseAttrition + extra + 1 / (1 + Math.exp(-V.leaveSteepness * (1 - ratio))), 0, 1), countered, discount };
}

/** Winter: every vendor returns, counters or leaves, then outside applicants fill the empty lots. */
export function winterVendors(state: FairState, policy: Policy, settlements: VendorSettlement[]): { vendors: Vendor[]; nextId: number; report: WinterReport; newcomers: number } {
  const p = houseRules(state, policy);
  const rng = stream(state.seed, 'winter', state.year);
  const hookups = hookupCount({ ...state, year: state.year + 1 }, p);
  const pool = state.vendors.map((v) => ({ ...v }));
  assignHookups(pool, hookups);
  const report: WinterReport = {
    returned: 0, left: 0, countered: 0, applicants: 0, hired: 0, hiredQuality: 0, applicantQuality: 0, bigReturnRate: 1, leftIconic: 0,
    climbed: 0, returnByCategory: [1, 1, 1], returnByGrade: [1, 1, 1, 1], actsDropped: 0,
    ...(state.balance.nights ? { brokenLeft: 0 } : {}),
  };
  const stay: Vendor[] = [];
  let big = 0, bigStayed = 0;
  const byCategory = [0, 0, 0], stayedByCategory = [0, 0, 0];
  const gripes = grievances(state, p);
  const byGrade = [0, 0, 0, 0], stayedByGrade = [0, 0, 0, 0];
  for (let i = 0; i < pool.length; i++) {
    const v = pool[i]!;
    const roll = rng(), hookRoll = rng();
    v.trend = V.memory * (settlements[i]!.gross / v.normalGross) + (1 - V.memory) * v.trend;
    const { dealCost, broken } = settlements[i]!, { chance: leave, countered, discount } = quitOdds(v, p, dealCost, gripes, broken);
    if (countered) report.countered++;
    v.discount = discount;
    const stranded = needsHookup(v.tier) && !v.hasHookup && hookRoll < T.rv.noHookupLeave;
    const goes = roll < leave || stranded;
    if (broken && goes && !stranded && roll >= quitOdds(v, p, dealCost, gripes).chance) report.brokenLeft!++;
    if (needsHookup(v.tier)) { big++; if (!goes) bigStayed++; }
    byCategory[v.category]!++;
    byGrade[TIERS.indexOf(v.tier)]!++;
    if (!goes) stayedByGrade[TIERS.indexOf(v.tier)]!++;
    if (!goes) stayedByCategory[v.category]!++;
    if (goes) { report.left++; if (v.tier === 'iconic') report.leftIconic++; } else { report.returned++; stay.push(v); }
  }
  report.bigReturnRate = big ? bigStayed / big : 1;
  report.returnByCategory = byCategory.map((n, c) => (n ? stayedByCategory[c]! / n : 1));
  report.returnByGrade = byGrade.map((n, g) => (n ? stayedByGrade[g]! / n : 1));
  if (state.live) report.climbed = climb(state, p, stay, pool, settlements, hookups, report);

  // Open lots by kind, best first.
  const e = parcelEffects({ ...state, year: state.year + 1 });
  // The fair's own stands sit on outdoor lots, prime ones first.
  const own = ownStandCount(p);
  const outdoor = state.lots.prime + state.lots.back + e.foodLots;
  // With no lot free, an own stand takes the spot of the weakest private one.
  for (let over = stay.filter((v) => side(v) === 0).length + own - outdoor; own > 0 && over > 0; over--) {
    const weakest = stay.filter((v) => side(v) === 0).reduce((a, b) => (b.quality * b.weight < a.quality * a.weight ? b : a));
    stay.splice(stay.indexOf(weakest), 1);
  }
  const open = (kind: LotKind, n: number) => Math.max(0, n - stay.filter((v) => v.lot === kind).length);
  const primeOpen = open('prime', state.lots.prime + e.foodLots), backOpen = open('back', state.lots.back);
  const onPrime = Math.min(own, primeOpen);
  const lots: LotKind[] = [
    ...Array<LotKind>(primeOpen - onPrime).fill('prime'),
    ...Array<LotKind>(open('hall', state.lots.hall)).fill('hall'),
    ...Array<LotKind>(Math.max(0, backOpen - (own - onPrime))).fill('back'),
  ];
  if (state.live) return hireByGrade(state, p, settlements, { stay, lots, hookups, report, qualityShift: V.applicantQualityShift + e.applicantQuality });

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
    if (v.tier === 'iconic' && signatureFull(state, stay, hired)) { report.signatureFull = (report.signatureFull ?? 0) + 1; continue; }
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

/** True when the signature limit is on and every signature spot is taken. */
const signatureFull = (state: FairState, ...groups: Vendor[][]): boolean =>
  state.balance.signatureLimit && groups.flat().filter((v) => v.tier === 'iconic').length >= V.maxIconic;

/** Moves vendors that earned well two seasons running up one grade. Returns how many climbed. */
function climb(state: FairState, p: Policy, stay: Vendor[], pool: Vendor[], settlements: VendorSettlement[], hookups: number, report: WinterReport): number {
  const G = T.grades;
  const books = new Map(pool.map((v, i) => [v.id, settlements[i]!]));
  let free = hookups - stay.filter((v) => needsHookup(v.tier)).length;
  let climbed = 0;
  for (const v of stay) {
    // One stream per vendor and year, so one vendor's luck does not depend on the rest.
    const r = stream(state.seed, 'climb', state.year, v.id);
    const roll = r(), rate = rateFor(v, p);
    const book = books.get(v.id)!;
    const take = (takeHome(v, book.gross, rate, menuPrice(v, rate), p.rvFee) - book.dealCost) / (G.normalTake * v.normalGross);
    v.streak = take >= G.goodYear ? v.streak + 1 : 0;
    const grade = TIERS.indexOf(v.tier);
    if (grade >= TIERS.length - 1 || v.streak < G.streak) continue;
    const to = TIERS[grade + 1]!;
    if (to === 'iconic' && signatureFull(state, stay)) { report.signatureFull = (report.signatureFull ?? 0) + 1; continue; }
    if (needsHookup(to) && !needsHookup(v.tier) && free <= 0) continue;
    const chance = G.climb[grade as 0] * clamp((take - G.goodYear) / G.climbSpan, 0, 1) * Math.exp(-G.climbFee * Math.max(0, p.commission - V.defaultCommission));
    if (roll >= chance) continue;
    if (needsHookup(to) && !needsHookup(v.tier)) free--;
    v.tier = to;
    v.quality = clamp(v.quality + G.qualityStep * Math.max(0, V.quality[to][0] - v.quality), 0, 1);
    v.weight = V.weight[to] * V.lotWeight[v.lot];
    v.reservation = clamp(V.reservation[to][0] + normal(r) * V.reservation[to][1], V.reservationRange[0], V.reservationRange[1]);
    v.normalGross = v.weight * state.salesPerWeight[side(v)]![v.category]!;
    v.trend = 1;
    v.streak = 0;
    climbed++;
  }
  return climbed;
}

/** Chance of each grade among outside applicants. */
export function applicantGrades(reputation: number, fee: number, salesIndex: number): number[] {
  const G = T.grades, gap = fee - V.defaultCommission, rep = reputation - T.reputation.min;
  const iconic = fee > V.applicantIconicMaxFee ? 0
    : V.applicantIconicChance * clamp((reputation - V.applicantIconicRep) / (1 - V.applicantIconicRep), 0, 2);
  const popup = clamp(G.popupShare - G.popupRep * rep - G.popupSales * (salesIndex - 1) + G.popupFee * gap, G.popupRange[0], G.popupRange[1]);
  const polished = clamp(G.polishedShare + G.polishedRep * rep - G.polishedFee * gap, 0, G.popupRange[1]);
  const rest = (1 - iconic) * (1 - popup);
  return [(1 - iconic) * popup, rest * (1 - polished), rest * polished, iconic];
}

/** The live version of winter hiring: applicants come in grades and each sells one item. */
function hireByGrade(state: FairState, p: Policy, settlements: VendorSettlement[], w: {
  stay: Vendor[]; lots: LotKind[]; hookups: number; report: WinterReport; qualityShift: number;
}): { vendors: Vendor[]; nextId: number; report: WinterReport; newcomers: number } {
  const G = T.grades, a = stream(state.seed, 'applicants', state.year);
  const feeGap = p.commission - V.defaultCommission;
  const salesIndex = sum(settlements.map((s) => s.gross)) / Math.max(1, sum(state.vendors.map((v) => v.normalGross)));
  const shares = applicantGrades(state.reputation, p.commission, salesIndex);
  const regular = Math.round(V.applicants * state.reputation ** V.applicantRepPower
    * Math.exp(-V.applicantFeeSlope * feeGap) * Math.max(0.2, 1 - T.rv.applicantFeeSlope * (p.rvFee - T.rv.fee)));
  const applicants: Vendor[] = [];
  const total = Math.min(regular + G.extraApplicants, 200);
  for (let i = 0; i < total; i++) {
    const grade = pick(a, shares), category = pick(a, G.applicantItems);
    const v = newVendor(a, state.nextVendorId + i, i < regular ? TIERS[grade]! : 'popup', category, 'back', w.qualityShift - V.applicantQualitySlope * feeGap);
    const items = itemsOf(category);
    v.item = items[Math.floor(a() * items.length)]!;
    applicants.push(v);
  }
  w.report.applicants = applicants.length;
  w.report.applicantQuality = meanQuality(applicants);

  const stay = [...w.stay];
  const counts = Array<number>(ITEM_COUNT).fill(0);
  for (const v of stay) counts[v.item]!++;
  const lots = [...w.lots];
  let free = w.hookups - stay.filter((v) => needsHookup(v.tier)).length;
  // Judged on quality and size, plus something for a food the fair is short of when the player asks for variety.
  const worth = (v: Vendor) => v.quality * Math.sqrt(v.weight) + (p.favorVariety ? T.items.curation / (1 + counts[v.item]!) : 0);
  const waiting = [...applicants];
  const hired: Vendor[] = [];
  while (waiting.length > 0) {
    let best = 0;
    for (let i = 1; i < waiting.length; i++) if (worth(waiting[i]!) > worth(waiting[best]!)) best = i;
    const v = waiting.splice(best, 1)[0]!;
    if (needsHookup(v.tier) && free <= 0) continue;
    if (v.tier === 'iconic' && signatureFull(state, stay, hired)) { w.report.signatureFull = (w.report.signatureFull ?? 0) + 1; continue; }
    let lot = lots.shift();
    if (!lot) {
      // No free lot. A better applicant can take over a pop-up's spot if the fair allows it.
      if (!p.replacePopups || v.tier === 'popup') continue;
      const weakest = stay.reduce<Vendor | null>((m, x) => (x.tier === 'popup' && (!m || x.quality < m.quality) ? x : m), null);
      if (!weakest) continue;
      stay.splice(stay.indexOf(weakest), 1);
      counts[weakest.item]!--;
      lot = weakest.lot;
    }
    if (needsHookup(v.tier)) free--;
    v.lot = lot;
    v.weight = V.weight[v.tier] * V.lotWeight[lot];
    v.normalGross = v.weight * state.salesPerWeight[side(v)]![v.category]!;
    counts[v.item]!++;
    hired.push(v);
  }
  w.report.hired = hired.length;
  w.report.hiredQuality = meanQuality(hired);
  const vendors = [...stay, ...hired];
  assignHookups(vendors, w.hookups);
  return { vendors, nextId: state.nextVendorId + applicants.length, report: w.report, newcomers: hired.length };
}
