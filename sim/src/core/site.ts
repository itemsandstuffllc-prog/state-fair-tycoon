import { TUNABLES as T } from '../tunables.ts';
import { clamp, sum } from './rng.ts';
import { hallEffect } from './halls.ts';
import type { HallEffect } from './halls.ts';
import { lineupIndex, rideMultipliers, smallChildChoice } from './rides.ts';
import { linePlan } from './lines.ts';
import type { LinePlan } from './lines.ts';
import { clutter } from './sponsors.ts';
import { groundsPlan } from './grounds.ts';
import type { GroundsPlan } from './grounds.ts';
import { closedRestrooms } from './restrooms.ts';
import { laterEffects } from './later.ts';
import type { LaterEffects } from './later.ts';
import type { FairState, LotKind, Policy, ProjectId, Works } from './types.ts';

const S = T.site;
const KINDS: LotKind[] = ['prime', 'hall', 'back'];

/** Season-long effects of the state of the grounds. All of them are neutral while the new systems are off. */
export interface SiteEffects {
  draw: number;
  comfort: number;
  /** Fixed costs against today's fair. */
  cost: number;
  /** How far outdoor merchants fill the grounds, against today's fair. */
  trade: number;
  /** Seasonal staff on the ground against today's 800. */
  staff: number;
  rentals: number;
  /** Landmark satisfaction multiplier, and points lost to sponsor clutter. */
  landmarks: number;
  clutter: number;
  /** Ride spending multiplier by segment. */
  rides: number[];
  /** Satisfaction a family loses when small children have too little to ride. */
  familyRides: number;
  hall: HallEffect;
  /** Satisfaction lost to too many pop-ups, and the share of the food bonus cap that is left. */
  shabby: number;
  foodCap: number;
  /** Satisfaction from the fair's own stands. */
  ownStands: number;
  /** Who wants which rides, and what each ride can take. Null while ride lines are off. */
  lines: LinePlan | null;
  /** Restrooms, the chairlift, the butter display, the dairy counter and shade. Null while all of them are off. */
  grounds: GroundsPlan | null;
  /** What Addendum 8 does this season. Left out when nothing from it is in use. */
  extras?: LaterEffects;
}

/** Share of the real fair that is open, from lots, booths, landmarks and the carnival. */
export function openShare(state: FairState, w: Record<keyof typeof S.weights, number> = S.weights): number {
  const lots = sum(KINDS.map((k) => state.lots[k])) / sum(KINDS.map((k) => T.vendors.openingLots[k]));
  return w.lots * lots + w.booths * (T.halls.booths[state.hallStage]! / T.money.indoorBooths) + w.landmarks * state.landmarks
    + w.carnival * Math.min(1, state.rides.length / T.rides.contracts[2].rides);
}

/** Works out the season-long effects of the grounds and the player's plan. */
export function siteEffects(state: FairState, p: Policy): SiteEffects {
  const O = T.ownStands, n = ownStandCount(p);
  const ownStands = O.localBonus[0] * Math.min(1, n * O.localBonus[1]) + O.cheapBonus * n * clamp(1 - p.ownStandPrice, 0, 1);
  const lines = state.rideLines ? linePlan(state.rides) : null, x = laterEffects(state, p);
  const extras = x ? { extras: x } : {}, grounds = groundsPlan(state, p, x);
  if (!state.live) {
    return { lines, grounds, draw: 1 - (state.grudge ?? 0), comfort: 1, cost: 1, trade: 1, staff: 1, rentals: 1, landmarks: 1, clutter: 0, rides: [1, 1, 1, 1], familyRides: 0, hall: hallEffect(state), shabby: 0, foodCap: 1, ownStands, ...extras };
  }
  const open = openShare(state);
  const booths = T.halls.booths[state.hallStage]! / T.money.indoorBooths;
  const popups = state.vendors.filter((v) => v.tier === 'popup').length / Math.max(1, state.vendors.length);
  const G = T.grades, F = T.rides.familyPenalty, B = T.balance.cost;
  const cost = S.costFloor + S.costSite * open + S.costCrowd * state.crowdIndex ** S.costCrowdPower;
  return {
    draw: lineupIndex(state.rides) ** S.ridePull * booths ** S.hallPull * (1 - S.landmarkPull * (1 - state.landmarks)) * (1 - state.shunned) * (1 - (state.grudge ?? 0)),
    comfort: S.comfortFloor + (1 - S.comfortFloor) * open,
    cost: state.balance.costCurve ? Math.max(B.least, B.floor + B.site * openShare(state, B.weights) + B.crowd * state.crowdIndex ** B.power) : cost,
    // Merchants go by how lively the grounds are, not by what they cost to run.
    trade: Math.min(1, cost),
    staff: S.staffFloor + (1 - S.staffFloor) * state.crowdIndex,
    rentals: S.rentalsFloor + (1 - S.rentalsFloor) * booths,
    landmarks: state.landmarks,
    clutter: clutter(state.deals, state.parts.butter),
    rides: rideMultipliers(state.rides),
    familyRides: clamp(F[0] * (1 - smallChildChoice(state.rides)), 0, F[1]),
    hall: hallEffect(state),
    shabby: clamp(G.shabby[0] * (popups - G.shabbyFrom), 0, G.shabby[1]),
    foodCap: 1 - (G.foodCapCut * Math.max(0, popups - G.shabbyFrom)) / (1 - G.shabbyFrom),
    ownStands, lines, grounds, ...extras,
  };
}

export const ownStandCount = (p: Policy): number => clamp(Math.round(p.ownStands), 0, T.ownStands.most);

export const closedLots = (state: Pick<FairState, 'lots'>): number => sum(KINDS.map((k) => T.vendors.openingLots[k] - state.lots[k]));

export const NO_WORKS: Works = { lots: 0, projects: [] };

/** Which closed lots a repair order reopens. Prime, hall and back lots come back in proportion. */
function lotOrder(state: Pick<FairState, 'lots'>, count: number): LotKind[] {
  const lots = { ...state.lots };
  const out: LotKind[] = [];
  for (let i = 0; i < Math.min(count, closedLots(state)); i++) {
    const k = KINDS.filter((x) => lots[x] < T.vendors.openingLots[x])
      .reduce((a, b) => (lots[b] / T.vendors.openingLots[b] < lots[a] / T.vendors.openingLots[a] ? b : a));
    lots[k]++;
    out.push(k);
  }
  return out;
}

export const lotRepairCost = (state: Pick<FairState, 'lots'>, count: number): number =>
  sum(lotOrder(state, count).map((k) => T.projects.lotRepair[k]));
export const projectPrice = (id: ProjectId): number => T.projects.list.find((x) => x.id === id)!.price;

/** Winter building work. Anything the fair cannot pay for, or cannot start yet, is skipped. */
export function applyWorks(state: FairState, works: Works): Pick<FairState, 'cash' | 'lots' | 'hallStage' | 'landmarks' | 'projects' | 'restrooms' | 'trees'> {
  let { hallStage, landmarks, cash } = state;
  const projects = [...state.projects];
  for (const id of works.projects) {
    const def = T.projects.list.find((x) => x.id === id)!;
    if (cash < def.price || projects.includes(id)) continue;
    if ('hallStage' in def && def.hallStage !== hallStage + 1) continue;
    cash -= def.price;
    projects.push(id);
    if ('hallStage' in def) hallStage = def.hallStage;
    if ('landmarks' in def) landmarks = Math.min(1, landmarks + def.landmarks);
  }
  const lots = { ...state.lots };
  for (const k of lotOrder(state, works.lots)) {
    if (cash < T.projects.lotRepair[k]) break;
    cash -= T.projects.lotRepair[k];
    lots[k]++;
  }
  // Restroom buildings and trees come last, by zone.
  const R = T.restrooms, open = [...state.restrooms.open], built = [...state.restrooms.built], trees = [...state.trees];
  if (state.parts.restrooms) {
    const shut = closedRestrooms(state);
    shut.forEach((n, z) => {
      for (let i = 0; i < Math.min(n, works.reopenRestrooms?.[z] ?? 0) && cash >= R.repair; i++) { cash -= R.repair; open[z]!++; }
      for (let i = 0; i < (works.buildRestrooms?.[z] ?? 0) && built[z]! < R.mostNew && cash >= R.build; i++) { cash -= R.build; open[z]!++; built[z]!++; }
    });
  }
  const spot = works.plantTrees;
  if (state.parts.shade && spot !== undefined && T.zones.indoor[spot as 0] === false && !trees.some((t) => t.zone === spot) && cash >= T.shade.trees.price) {
    cash -= T.shade.trees.price;
    trees.push({ zone: spot, planted: state.year + 1 });
  }
  return { lots, hallStage, landmarks, projects, cash, restrooms: { open, built }, trees };
}
