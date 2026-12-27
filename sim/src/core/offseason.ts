import { TUNABLES as T } from '../tunables.ts';
import { clamp } from './rng.ts';
import { openingVendors, winterVendors } from './vendors.ts';
import type { FairState, Loan, ParcelId, Policy, SeasonResult, WinterReport } from './types.ts';

export function annuity(balance: number, rate: number, years: number): number {
  return years <= 0 ? balance : (balance * rate) / (1 - (1 + rate) ** -years);
}

export function newFair(seed: number): FairState {
  const { vendors, perWeight, quality } = openingVendors(seed);
  const L = T.loan;
  return {
    seed, year: 1, cash: L.startCash, reputation: 1, novelty: 1, wear: T.midway.startWear,
    vendors, nextVendorId: vendors.length, openingQuality: quality, salesPerWeight: perWeight,
    parcels: [], underConstruction: false,
    loan: { balance: L.principal, payment: annuity(L.principal, L.rate, L.years), yearsLeft: L.years, misses: 0, paidOffYear: null },
    fired: false,
  };
}

/** Closing day: bank the season, pay the lender, and deal with a missed payment. */
export function collectLoan(state: FairState, season: SeasonResult, p: Policy): { state: FairState; missed: boolean; paid: number; sold: ParcelId | null } {
  const L = T.loan;
  let cash = state.cash + season.net;
  let parcels = state.parcels;
  const loan: Loan = { ...state.loan };
  let sold: ParcelId | null = null;

  if (loan.balance <= 0 && cash >= 0) return { state: { ...state, cash }, missed: false, paid: 0, sold };

  const owed = loan.balance * (1 + L.rate);
  const due = loan.balance > 0 ? Math.min(loan.payment, owed) : 0;
  if (cash >= due) {
    let paid = due;
    if (p.prepayLoan && cash - owed >= T.loan.startCash) paid = owed;
    loan.balance = owed - paid;
    loan.yearsLeft--;
    if (loan.balance < 1) {
      loan.balance = 0;
      loan.payment = 0;
      loan.yearsLeft = 0;
      loan.paidOffYear = state.year;
      loan.misses = 0; // a cleared loan wipes the slate
    }
    return { state: { ...state, cash: cash - paid, loan }, missed: false, paid, sold };
  }

  // Missed. A second miss ends the run. The first rolls the shortfall into a new, dearer loan.
  loan.misses++;
  if (loan.misses > L.missesAllowed) return { state: { ...state, cash, loan, fired: true }, missed: true, paid: 0, sold };
  if (p.sellParcelOnMiss && parcels.length > 0) {
    const best = [...parcels].sort((a, b) => priceOf(b.id) - priceOf(a.id))[0]!;
    parcels = parcels.filter((x) => x !== best);
    cash += priceOf(best.id) * L.parcelSaleShare;
    sold = best.id;
  }
  const paid = clamp(cash, 0, due);
  loan.balance = (owed - paid + Math.max(0, -cash)) * (1 + L.restructurePenalty);
  cash = Math.max(0, cash - paid);
  loan.yearsLeft = Math.max(1, loan.yearsLeft - 1) + L.restructureExtraYears;
  loan.payment = annuity(loan.balance, L.rate, loan.yearsLeft);
  loan.paidOffYear = null;
  return { state: { ...state, cash, loan, parcels }, missed: true, paid, sold };
}

export const priceOf = (id: ParcelId): number => T.parcels.find((x) => x.id === id)!.price;

/** Winter: reputation settles, vendors decide on next year's terms, land is bought, rides are inspected. */
export function winter(state: FairState, season: SeasonResult, next: Policy, buy: ParcelId[]): { state: FairState; report: WinterReport } {
  const R = T.reputation, N = T.novelty, M = T.midway;
  const target = 1 + R.perPoint * (season.satisfaction - T.satisfaction.reference);
  const reputation = clamp(state.reputation + R.adjust * (target - state.reputation) - season.reputationHit, R.min, R.max);

  let cash = state.cash;
  const parcels = [...state.parcels];
  let building = false;
  for (const id of buy) {
    const def = T.parcels.find((x) => x.id === id)!;
    if (cash < def.price || parcels.some((x) => x.id === id)) continue;
    cash -= def.price;
    parcels.push({ id, opensYear: state.year + 1 + def.build });
    if (def.build > 0) building = true;
  }
  const v = winterVendors({ ...state, reputation, parcels }, next, season.settlements);
  let novelty = state.novelty - N.decay + Math.min(v.newcomers, T.vendors.noveltyNewcomers) * T.vendors.noveltyPerNewcomer;
  for (const o of parcels) if (o.opensYear === state.year + 1) novelty += T.parcels.find((x) => x.id === o.id)!.novelty;

  return {
    report: v.report,
    state: {
      ...state, cash, reputation, parcels, underConstruction: building,
      year: state.year + 1,
      novelty: clamp(novelty, N.min, N.max),
      wear: clamp(state.wear + M.wearPerSeason - M.inspectionRestore * next.staff.maintenance, 0, 1),
      vendors: v.vendors, nextVendorId: v.nextId,
    },
  };
}
