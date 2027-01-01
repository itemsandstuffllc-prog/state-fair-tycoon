import { TUNABLES as T } from '../tunables.ts';
import { bookActs } from './acts.ts';
import { someSwitches } from './balance.ts';
import { clamp } from './rng.ts';
import { levelOf, loanRate } from './levels.ts';
import { apportion, openBooths, winterBooths } from './halls.ts';
import { nextItemAges } from './items.ts';
import { defaultPolicy } from './policy.ts';
import { makeLineup, nextContract, todayLineup, winterRides } from './rides.ts';
import { freshThings } from './shakedown.ts';
import { NO_WORKS, applyWorks } from './site.ts';
import { grudgeAfter } from './overcharge.ts';
import { openingDeals, winterDeals } from './sponsors.ts';
import { openingVendors, rundownVendors, winterVendors } from './vendors.ts';
import { someParts, todaysGrounds } from './grounds.ts';
import { nameEffects, payUnlock, winterPurchases } from './later.ts';
import { RESTROOMS_CLOSED, RESTROOM_BUILDINGS } from '../data/ohio_restrooms.ts';
import type { BalanceSwitch, FairState, GroundsPart, Level, LevelNumber, Loan, ParcelId, Policy, SeasonResult, StartKind, WinterReport, Works } from './types.ts';

export function annuity(balance: number, rate: number, years: number): number {
  return years <= 0 ? balance : (balance * rate) / (1 - (1 + rate) ** -years);
}

/**
 * A fresh fair. `rundown` is the game's default start. `today` is the calibration reference, with the new systems
 * (grades, variety, lineup, halls, sponsor deals) held neutral unless `live` is set. Ride lines and the parts of Addendum 6
 * follow `live` unless set apart. `grounds` takes true, false or a list of parts. `balance` does the same for the fixes of Addendum 7,
 * which are off unless named. `level` is the difficulty of Addendum 12, for the whole run. `levelOnly` lets an experiment play only some of its numbers.
 */
export function newFair(seed: number, start: StartKind = T.starts.default, live = start === 'rundown', rideLines = live, grounds: boolean | readonly GroundsPart[] = live, balance: boolean | readonly BalanceSwitch[] = T.balance.on, level: Level = 'standard', levelOnly?: readonly LevelNumber[]): FairState {
  const marked = { ...(level === 'standard' ? {} : { level }), ...(levelOnly ? { levelOnly } : {}) };
  const rules = someSwitches(balance), played = { ...marked, balance: rules };
  levelOf(played); // a name that is no level stops here
  const opening = openingVendors(seed);
  const L = T.loan, R = T.starts.rundown, rate = loanRate(played);
  const base: FairState = {
    seed, year: 1, cash: L.startCash, reputation: 1, novelty: 1, wear: T.midway.startWear,
    vendors: opening.vendors, nextVendorId: opening.vendors.length, openingQuality: opening.quality, salesPerWeight: opening.perWeight,
    parcels: [], underConstruction: false,
    loan: { balance: L.principal, payment: annuity(L.principal, rate, L.years), yearsLeft: L.years, misses: 0, paidOffYear: null },
    fired: false,
    start, live, lots: { ...T.vendors.openingLots }, hallStage: T.halls.booths.length - 1, landmarks: 1, projects: T.projects.list.map((x) => x.id),
    crowdIndex: 1, carnival: T.rides.contracts.length - 1, shunned: 0, rides: todayLineup(), booths: [...T.halls.todayMix],
    deals: openingDeals(defaultPolicy().sponsorAssets, 1, 1), itemAge: T.items.list.map(() => 99), rideLines, bookings: null,
    // The display's theme is in its second year at the start, which neither adds nor takes away.
    parts: someParts(grounds), restrooms: { open: [...RESTROOM_BUILDINGS], built: RESTROOM_BUILDINGS.map(() => 0) }, butterAge: 1, trees: [], balance: rules, ...marked,
  };
  if (start === 'today') {
    if (!todaysGrounds(base)) return base;
    // Addendum 16: restrooms and shade count here too, by the rules of the run-down fair. The other parts stay as they were asked for.
    const G = T.todaysGrounds;
    return { ...base, parts: { ...base.parts, ...Object.fromEntries(G.parts.map((k) => [k, true])) }, restrooms: { open: RESTROOM_BUILDINGS.map((n, z) => n - G.shut[z]!), built: [...base.restrooms.built] } };
  }
  const vendors = rundownVendors(seed, opening.perWeight);
  const c = T.rides.contracts[R.carnival];
  return {
    ...base, reputation: R.reputation, wear: R.wear, vendors, nextVendorId: vendors.length,
    lots: { ...R.lots }, hallStage: R.hallStage, landmarks: R.landmarks, projects: [], crowdIndex: R.crowdIndex, carnival: R.carnival,
    rides: makeLineup(apportion(R.rideMix, c.rides), c.age, c.copies), booths: apportion(T.halls.todayMix, openBooths(R.hallStage)),
    restrooms: { open: RESTROOM_BUILDINGS.map((n, z) => n - RESTROOMS_CLOSED[z]!), built: RESTROOM_BUILDINGS.map(() => 0) },
    deals: openingDeals(R.sponsors, R.crowdIndex, R.reputation),
    itemAge: T.items.list.map((_, i) => (vendors.some((v) => v.item === i) ? 99 : -1)),
  };
}

/** Closing day: bank the season, pay the lender, and deal with a missed payment. */
export function collectLoan(state: FairState, season: SeasonResult, p: Policy): { state: FairState; missed: boolean; paid: number; sold: ParcelId | null } {
  const L = T.loan, rate = loanRate(state);
  let cash = state.cash + season.net + season.prepaid;
  let parcels = state.parcels;
  const loan: Loan = { ...state.loan };
  let sold: ParcelId | null = null;

  if (loan.balance <= 0 && cash >= 0) return { state: { ...state, cash }, missed: false, paid: 0, sold };

  const owed = loan.balance * (1 + rate);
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
      delete loan.deferred;
    }
    return { state: { ...state, cash: cash - paid, loan }, missed: false, paid, sold };
  }

  // Storm clause: after a stormy season the unpaid part waits a year at the normal rate. No miss, no penalty, no land sale. Once a loan.
  if (state.balance.stormClause && loan.balance > 0 && !loan.deferred && season.days.filter((d) => d.weather === 'storm').length >= L.stormDays) {
    const paid = clamp(cash, 0, due);
    loan.balance = owed - paid + Math.max(0, -cash);
    loan.payment = annuity(loan.balance, rate, Math.max(1, loan.yearsLeft)); // the delayed year is added at the end
    loan.deferred = true;
    return { state: { ...state, cash: Math.max(0, cash - paid), loan }, missed: false, paid, sold };
  }

  // Missed. The first miss rolls the shortfall into a new, costlier loan and a second ends the run. On easy the second is forgiven as well.
  loan.misses++;
  if (loan.misses > L.missesAllowed + levelOf(state).moreMisses) return { state: { ...state, cash, loan, fired: true }, missed: true, paid: 0, sold };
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
  loan.payment = annuity(loan.balance, rate, loan.yearsLeft);
  loan.paidOffYear = null;
  return { state: { ...state, cash, loan, parcels }, missed: true, paid, sold };
}

export const priceOf = (id: ParcelId): number => T.parcels.find((x) => x.id === id)!.price;

/** Winter: reputation settles, repairs and land are paid for, vendors decide on next year's terms, rides, booths and sponsors are signed. */
export function winter(played: FairState, season: SeasonResult, next: Policy, buy: ParcelId[], works: Works = NO_WORKS): { state: FairState; report: WinterReport } {
  // The next fair is settled on closing day, before the winter's bills.
  const state = payUnlock(played, works);
  const R = T.reputation, N = T.novelty, M = T.midway;
  const target = 1 + R.perPoint * (season.satisfaction - T.satisfaction.reference);
  const name = nameEffects(state, season), adjust = R.adjust + (target > state.reputation ? name.climb : 0);
  // Where the name would stand if it had no floor.
  const unheld = state.reputation + adjust * (target - state.reputation) - season.reputationHit + name.add + (season.shakedown?.clean ? T.shakedown.clean.name : 0);
  const reputation = clamp(unheld, R.min, R.max + name.top);
  const grudge = state.balance.overcharge ? grudgeAfter(state.grudge ?? 0, season.overcharge?.over ?? 0, unheld) : 0;

  // Acts are signed before anything is built.
  const signed = bookActs(next, state.cash);
  const { cash: left, ...built } = applyWorks({ ...state, cash: signed.cash }, works);
  // Projects, rides and buses come after repairs and before land.
  const later = winterPurchases({ ...state, cash: left }, season, works);
  let cash = later.cash;
  const parcels = [...state.parcels];
  let building = false;
  for (const id of buy) {
    const def = T.parcels.find((x) => x.id === id)!;
    if (cash < def.price || parcels.some((x) => x.id === id)) continue;
    cash -= def.price;
    parcels.push({ id, opensYear: state.year + 1 + def.build });
    if (def.build > 0) building = true;
  }
  const v = winterVendors({ ...state, ...built, reputation, parcels }, next, season.settlements);
  let novelty = state.novelty - N.decay + Math.min(v.newcomers, T.vendors.noveltyNewcomers) * T.vendors.noveltyPerNewcomer;
  for (const o of parcels) if (o.opensYear === state.year + 1) novelty += T.parcels.find((x) => x.id === o.id)!.novelty;

  // Payroll grows at once with the crowd and shrinks slowly.
  const crowd = season.visitors / T.starts.todayVisitors, seen = state.balance.costCurve ? crowd : Math.min(1, crowd);
  const carnival = nextContract(state, next, crowd);
  const live = state.live ? {
    crowdIndex: seen > state.crowdIndex ? seen : state.crowdIndex - T.site.crowdFall * (state.crowdIndex - seen),
    shunned: Math.max(0, state.shunned + R.adjust * (Math.max(0, R.min - target) * R.shunPer - state.shunned)),
    carnival, rides: winterRides(state, next, carnival), booths: winterBooths(next, built.hallStage, reputation, crowd, state.balance.rentVacancy),
    deals: winterDeals(state, next, reputation, season), itemAge: nextItemAges(state.itemAge, v.vendors),
  } : {};

  const opened: FairState = {
    ...state, ...built, ...live, bookings: signed.bookings, cash, reputation, parcels, underConstruction: building,
    year: state.year + 1,
    novelty: clamp(novelty, N.min, N.max),
    wear: clamp(state.wear + M.wearPerSeason - M.inspectionRestore * next.staff.maintenance, 0, 1),
    vendors: v.vendors, nextVendorId: v.nextId,
    ...(later.bought ? { bought: later.bought } : {}),
    butterAge: !state.parts.butter ? state.butterAge : next.newButterTheme ? 0 : state.butterAge + 1,
  };
  if (grudge > 0) opened.grudge = grudge; else delete opened.grudge;
  return { report: { ...v.report, actsDropped: signed.dropped }, state: state.balance.shakedown ? { ...opened, fresh: freshThings(state, opened) } : opened };
}
