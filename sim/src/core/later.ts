/**
 * Addendum 8 in one place: the next fair, building projects, pledges, the parade, owned rides and buses, rentals and rain insurance.
 * A fair that has bought and pledged nothing gets `undefined` from `laterEffects`, and every other file then does what it did before.
 */
import { TUNABLES as T } from '../tunables.ts';
import { clamp, sum } from './rng.ts';
import type {
  BigProjectId, DayContext, DayResult, ExtrasBooks, ExtrasDay, FairState, OwnRideId, ParadeTime, PledgeId, Policy, Purchases, SeasonResult, Weather, Works,
} from './types.ts';

const L = T.later;
export const BIG_PROJECTS = Object.keys(L.projects) as BigProjectId[];
export const OWN_RIDES = Object.keys(L.rides.list) as OwnRideId[];
export const PLEDGES: readonly PledgeId[] = ['prizes', 'scholarships', 'community', 'bonus', 'evening', 'trees'];

/** An empty shopping basket. */
export const noPurchases = (): Purchases => ({ projects: [], rides: [], buses: false, pledges: {}, unlocked: null, spent: 0 });

/** The three conditions for the next fair, checked on closing day after the loan payment. */
export interface UnlockCheck { loan: boolean; name: boolean; cash: boolean; ready: boolean }

/** Does this fair meet the conditions for the next one? */
export function unlockCheck(state: Pick<FairState, 'loan' | 'reputation' | 'cash' | 'fired' | 'bought'>): UnlockCheck {
  const loan = state.loan.balance <= 0, name = state.reputation >= L.unlock.name, cash = state.cash >= L.unlock.cash;
  return { loan, name, cash, ready: loan && name && cash && !state.fired && (state.bought?.unlocked ?? null) === null };
}

/** True once a project has opened. */
export const isOpen = (state: Pick<FairState, 'bought' | 'year'>, id: BigProjectId): boolean =>
  state.bought?.projects.some((x) => x.id === id && x.opensYear <= state.year) ?? false;

/** Pledges a plan pays for, with their size or zone. A community day has to be a weekday. */
export function pledged(p: Policy): Partial<Record<PledgeId, number>> {
  const w = p.extras?.pledges, out: Partial<Record<PledgeId, number>> = {};
  if (!w) return out;
  if (w.prizes) out.prizes = w.prizes;
  if (w.scholarships) out.scholarships = 1;
  if (w.community !== undefined && w.community >= 0 && w.community < T.calendar.seasonDays && (w.community + 2) % 7 < 5) out.community = w.community;
  if (w.bonus) out.bonus = 1;
  if (w.evening !== undefined) out.evening = w.evening;
  if (w.trees) out.trees = 1;
  return out;
}

/** How strong a pledge's lift is in a season, 0 to 1, and its size: full while it is paid, part of it the season after, then nothing. */
export function pledgeLift(state: Pick<FairState, 'bought' | 'year'>, p: Policy, id: PledgeId): { lift: number; size: number } {
  const now = pledged(p)[id], past = state.bought?.pledges[id];
  if (now !== undefined) return { lift: 1, size: now };
  return past && past.last === state.year - 1 ? { lift: L.pledges.fade, size: past.size } : { lift: 0, size: 0 };
}

/** The part of a season's crowd that last year's community day brought. It comes a year late and fades a year late. */
function communityDraw(state: Pick<FairState, 'bought' | 'year'>): number {
  const past = state.bought?.pledges.community;
  if (!past) return 0;
  const age = state.year - past.last;
  return L.pledges.community.draw * (age === 1 ? 1 : age === 2 ? L.pledges.fade : 0);
}

/** Kitchens in the food hall at a commission rate: spots with a grade 4 kitchen and spots with a grade 3 one. The rest stand empty. */
export function hallKitchens(rate: number): { best: number; good: number } {
  const S = L.showcase, filled = Math.round(S.spots * clamp(1 - S.empty.slope * (rate - S.empty.from), 0, 1));
  const best = Math.min(filled, Math.round(S.spots * clamp(1 - S.best.slope * (rate - S.best.from), 0, 1)));
  return { best, good: filled - best };
}

/** Season-long effects of everything bought or pledged. Neutral values where a thing is missing. */
export interface LaterEffects {
  /** Demand against the same fair without it, over the season and on each day. */
  draw: number; dayDraw: number[];
  /** Something big is being built, so the season loses the usual share of its crowd. */
  building: boolean;
  /** Extra hours a family stays. */
  familyStay: number;
  /** By zone: room against normal, cooling stations' worth of free cooling, and how fast tension builds against normal. */
  comfort: number[]; stations: number[]; pressure: number[];
  /** Serving and gate speed, and staff on the ground, against normal. */
  service: number; staff: number;
  /** Satisfaction points, and the same for a guest who spends the whole day in the barns and halls. */
  points: number; barnPoints: number;
  /** Guests out of the rain. */
  shelter: number;
  parade: { time: ParadeTime; days: number[] } | null;
  community: number | null;
  /** Most visits a day to the glasshouse, and its price. */
  glass: { fee: number } | null;
  /** The food hall: what its kitchens sell on a fine day at today's average crowd, its rate and its air conditioning. */
  hall: { fineSales: number; rate: number; air: number } | null;
  /** Ticket sales of owned rides for each visitor. */
  rideSales: number;
  /** Seasons sooner that trees grow, and extra shaded places in the park. */
  treesSooner: number; parkPlaces: number;
}

/** Works out what Addendum 8 does this season. Undefined when nothing has been bought and nothing is planned. */
export function laterEffects(state: FairState, p: Policy): LaterEffects | undefined {
  const own = state.bought, plan = p.extras;
  if (!own && !plan) return undefined;
  const open = (id: BigProjectId) => isOpen(state, id), P = L.pledges, zones = T.zones.names.length;
  const comfort = Array<number>(zones).fill(1), stations = Array<number>(zones).fill(0), pressure = Array<number>(zones).fill(1);
  const dayDraw = Array<number>(T.calendar.seasonDays).fill(1);
  let familyStay = 0, points = 0, shelter = 0, draw = 1 + communityDraw(state), barnPoints = 0, rideSales = 0;

  // Projects
  const G = L.glasshouse, glass = open('glasshouse') ? { fee: plan?.glassFee ? G.fee : 0 } : null;
  if (glass) {
    const visits = glass.fee > 0 ? G.feeVisits : 1;
    familyStay += (G.minutes / 60) * G.parkShare * visits;
    points += G.satisfaction * visits;
    shelter += G.shelter;
  }
  if (open('square')) {
    familyStay += L.square.minutes / 60;
    stations[L.square.zone]! += L.square.stations;
    rideSales += L.square.carousel;
  }
  if (open('stage')) {
    points += L.stage.satisfaction;
    comfort[L.stage.zone]! *= 1 + L.stage.comfort;
    pressure[L.stage.zone]! *= 1 - L.stage.calm;
  }
  let hall: LaterEffects['hall'] = null;
  if (open('showcase')) {
    const S = L.showcase, V = T.vendors, rate = clamp(plan?.hallRate ?? S.rate, 0, 0.6), { best, good } = hallKitchens(rate);
    stations[S.zone]! += S.stations;
    shelter += S.shelter;
    // A stand's sales in a normal year at this fair, averaged over drinks, meals and snacks on a prime lot.
    const year = (tier: 'established' | 'iconic') => (V.weight[tier] * V.lotWeight.prime * sum(state.salesPerWeight[0]!)) / 3;
    hall = { fineSales: ((best * year('iconic') + good * year('established')) / T.calendar.seasonDays) * S.fineDay, rate, air: S.air };
  }
  // Rides the fair owns
  for (const id of own?.rides ?? []) { rideSales += L.rides.list[id].sales; draw *= 1 + L.rides.list[id].draw; }

  // Pledges
  const prizes = pledgeLift(state, p, 'prizes'), bonus = pledgeLift(state, p, 'bonus'), evening = pledgeLift(state, p, 'evening'), trees = pledgeLift(state, p, 'trees');
  if (prizes.lift > 0) {
    for (const d of P.prizes.days) dayDraw[d]! *= 1 + P.prizes.draw[(prizes.size - 1) as 0] * prizes.lift;
    barnPoints += P.prizes.satisfaction[(prizes.size - 1) as 0] * prizes.lift;
  }
  points += P.bonus.satisfaction * bonus.lift;
  // Supervision only: it slows whatever is building in its zone and never asks who is there.
  if (evening.lift > 0) pressure[evening.size]! *= 1 - P.evening.calm * evening.lift;

  return {
    draw, dayDraw, building: own?.projects.some((x) => L.projects[x.id].crowdLoss && state.year <= x.opensYear) ?? false,
    familyStay, comfort, stations, pressure, service: 1 + P.bonus.service * bonus.lift, staff: 1 + P.bonus.shows * bonus.lift,
    points, barnPoints, shelter, parade: plan?.parade ? { time: plan.parade.time, days: [...plan.parade.days] } : null,
    community: pledged(p).community ?? null, glass, hall, rideSales: rideSales / T.starts.todayVisitors,
    treesSooner: P.trees.sooner * trees.lift, parkPlaces: 1 + P.trees.places * trees.lift,
  };
}

type Times = (typeof L.parade.times)[ParadeTime];
/** Today's parade, or null when none is planned. A storm at its hour, or an early close, calls it off. */
export function paradeToday(x: LaterEffects | undefined, ctx: DayContext, closeHour: number): Times | null {
  if (!x?.parade || !x.parade.days.includes(ctx.day)) return null;
  const t = L.parade.times[x.parade.time];
  return (t.hour >= ctx.stormFrom && t.hour < ctx.stormTo) || t.hour >= closeHour ? null : t;
}

/** Sales in a zone and hour against the same hour with no parade. */
export function paradeSales(t: Times | null, zone: number, h: number): number {
  if (!t) return 1;
  if (zone === L.parade.zone) return h === t.hour - 1 || h === t.hour + 1 ? 1 + t.route : 1;
  return h === t.hour ? 1 - L.parade.elsewhere : 1;
}

/** Food hall sales on a day, from the crowd a fine day would have brought. */
export function hallDaySales(fineSales: number, fineCrowd: number, weather: Weather): number {
  const S = L.showcase, loss = S.outdoorLoss[weather] * (weather === 'hot' || weather === 'rain' ? S.keeps : 1);
  return fineSales * (fineCrowd / (T.starts.todayVisitors / T.calendar.seasonDays)) * (1 - loss);
}

/** Visits to the glasshouse in a day. It holds so many at once, and a price turns half of them away. */
export function glassVisits(fee: number, bySegment: readonly number[]): number {
  const G = L.glasshouse, most = (G.shelter * G.openHours * 60) / G.visitMinutes;
  return Math.min(most, sum(bySegment.map((n, s) => n * G.wants[s as 0]))) * (fee > 0 ? G.feeVisits : 1);
}

/** Crew pay for a season on rides the fair owns. */
const crewPay = (crew: number): number => crew * L.rides.crewHours * T.staff.wage * T.calendar.seasonDays;

/** Rent from repaired halls outside fair season, before the office is paid. Nothing until three halls are repaired. */
export function hallRentals(state: Pick<FairState, 'bought' | 'year' | 'hallStage'>): number {
  if (state.hallStage < L.office.halls.length) return 0;
  return sum(L.office.halls) + (isOpen(state, 'showcase') ? L.office.showcase : 0);
}

/** Rain insurance for the days of a season: a sum for each Saturday or Sunday on which a storm closed the grounds, for so many days. */
export function insurancePays(days: readonly Pick<DayResult, 'dow' | 'weather'>[]): number {
  return L.insurance.pays * Math.min(L.insurance.days, days.filter((d) => d.dow >= 5 && d.weather === 'storm').length);
}

export const premium = (state: Pick<FairState, 'balance'>): number => (state.balance.stormClause ? L.insurance.withClause : L.insurance.premium);

/** The yearly price of one pledge. The community day has none, because its price is the gate it gives up. */
export function pledgeCost(id: PledgeId, size: number): number {
  const P = L.pledges;
  return id === 'prizes' ? P.prizes.cost[(size - 1) as 0] : id === 'community' ? 0 : P[id].cost;
}

/** Books a season of Addendum 8. Undefined when none of it was in use. */
export function laterBooks(state: FairState, p: Policy, days: readonly DayResult[]): ExtrasBooks | undefined {
  const own = state.bought, plan = p.extras;
  if (!own && !plan) return undefined;
  const total = (f: (d: ExtrasDay) => number) => sum(days.map((d) => (d.extras ? f(d.extras) : 0)));
  const paid = pledged(p), office = plan?.office === true && state.hallStage >= L.office.halls.length;
  const open = (own?.projects ?? []).filter((x) => x.opensYear <= state.year);
  const parades = plan?.parade ? new Set(plan.parade.days).size : 0, floats = plan?.parade ? clamp(Math.round(plan.parade.floats), 0, L.parade.floats) : 0;
  return {
    income: {
      hall: total((d) => d.hallCommission), glasshouse: total((d) => d.glassSales), rides: total((d) => d.rideSales),
      floats: (floats * L.parade.floatPay * parades) / T.calendar.seasonDays,
      rentals: office ? hallRentals(state) : 0, insurance: plan?.insurance ? insurancePays(days) : 0,
    },
    costs: {
      projects: sum(open.map((x) => L.projects[x.id].upkeep + (x.id === 'square' ? crewPay(L.square.carouselCrew) : 0))),
      air: total((d) => d.air),
      rides: sum((own?.rides ?? []).map((id) => L.rides.upkeep * L.rides.list[id].price + crewPay(L.rides.list[id].crew))),
      buses: own?.buses ? L.buses.upkeep : 0,
      pledges: sum((Object.keys(paid) as PledgeId[]).map((id) => pledgeCost(id, paid[id]!))),
      parade: total((d) => d.paradeCost), office: office ? L.office.cost : 0, insurance: plan?.insurance ? premium(state) : 0,
    },
    forgone: total((d) => d.forgone), pledged: paid,
  };
}

/** What the history show and the scholarships do to the fair's name over a winter. All zero without them. */
export function nameEffects(state: FairState, season: SeasonResult): { climb: number; top: number; add: number } {
  const S = L.pledges.scholarships, past = state.bought?.pledges.scholarships, paid = season.extras?.pledged.scholarships !== undefined;
  const run = paid ? (past?.last === state.year - 1 ? past.run : 0) + 1 : past?.last === state.year - 1 ? past.run : 0;
  const lift = paid ? 1 : run > 0 ? L.pledges.fade : 0;
  return { climb: S.climb * lift, top: run >= S.years ? S.top * lift : 0, add: isOpen(state, 'showcase') ? L.showcase.name : 0 };
}

/** Winter: notes the pledges just paid, then pays for the next fair and for purchases as far as the money goes. */
export function winterPurchases(state: FairState, season: SeasonResult, works: Works): { cash: number; bought: Purchases | undefined } {
  const paid = season.extras?.pledged ?? {}, wants = works.unlock || works.big?.length || works.ownRides?.length || works.buses;
  if (!state.bought && !wants && Object.keys(paid).length === 0) return { cash: state.cash, bought: undefined };
  const own = structuredClone(state.bought ?? noPurchases());
  for (const id of PLEDGES) {
    const size = paid[id], past = own.pledges[id];
    if (size !== undefined) own.pledges[id] = { last: state.year, run: past?.last === state.year - 1 ? past.run + 1 : 1, size };
  }
  let cash = state.cash;
  const pay = (price: number): boolean => { if (cash < price) return false; cash -= price; own.spent += price; return true; };
  for (const id of works.big ?? []) {
    if (!own.projects.some((x) => x.id === id) && pay(L.projects[id].price)) own.projects.push({ id, opensYear: state.year + L.projects[id].winters });
  }
  for (const id of works.ownRides ?? []) if (!own.rides.includes(id) && own.rides.length < L.rides.most && pay(L.rides.list[id].price)) own.rides.push(id);
  if (works.buses && !own.buses && pay(L.buses.price)) own.buses = true;
  return { cash, bought: own };
}

/** Pays for the next fair if the manager asks and the conditions hold. Nothing carries over: the money is simply gone. */
export function payUnlock(state: FairState, works: Works): FairState {
  if (!works.unlock || !unlockCheck(state).ready) return state;
  return { ...state, cash: state.cash - L.unlock.price, bought: { ...(state.bought ?? noPurchases()), unlocked: state.year } };
}
