import { TUNABLES as T } from '../tunables.ts';
import { clamp, normal, stream, sum } from './rng.ts';
import { barnsCrowd } from './butter.ts';
import { landmarkCondition } from './landmarks.ts';
import type { AssetId, Deal, FairState, Policy, SeasonResult } from './types.ts';

const S = T.sponsors;
type Asset = { readonly id: AssetId; readonly name: string; readonly value: number; readonly zone: number; readonly opening: boolean };
/** What the fair can sell. The butter display is on the list only while that part is on. It comes last, so the luck of the others does not change. */
export const assetsOf = (butter: boolean): readonly Asset[] => (butter ? [...S.assets, T.butter.sponsor] : S.assets);

/** What sponsors look at: last season's crowd, mood and trouble. */
export type SponsorView = Pick<SeasonResult, 'visitors' | 'satisfaction' | 'accident'> & { incidents: { kind: string; zone: number }[]; days?: SeasonResult['days'] };

const isSerious = (i: { kind: string }) => i.kind !== 'vandalism';

/** Next year's offer for one asset on a one-year deal, before luck. */
export function assetOffer(asset: Asset, reputation: number, seen: SponsorView, condition = 1): number {
  // The display's presenter pays for the crowd in its own hall and for the state of the landmark.
  const crowd = asset.id === 'butter' && seen.days?.length ? barnsCrowd(seen.days) * condition : seen.visitors / T.starts.todayVisitors;
  const mood = clamp(1 + S.moodPer * (seen.satisfaction - T.satisfaction.reference), S.moodRange[0], S.moodRange[1]);
  const trouble = seen.incidents.filter(isSerious);
  const cut = trouble.some((i) => i.zone === asset.zone) ? S.incidentHere : trouble.length > 0 ? S.incidentElsewhere : 0;
  return asset.value * crowd ** S.crowdPower * reputation ** S.repPower * mood * (1 - cut) * (seen.accident ? 1 - S.accidentCut : 1);
}

/** Chance that anyone bids for an asset. */
export function bidChance(reputation: number, seen: SponsorView): number {
  const crowd = seen.visitors / T.starts.todayVisitors;
  return clamp(S.interest * (crowd * reputation) ** S.interestPower - (seen.incidents.some(isSerious) ? S.incidentInterest : 0), 0, S.interest);
}

/** Winter: running deals carry on at their agreed price, and sponsors bid for the free assets the fair puts up. */
export function winterDeals(state: Pick<FairState, 'seed' | 'year' | 'deals'> & Partial<Pick<FairState, 'parts' | 'projects'>>, p: Policy, reputation: number, seen: SponsorView): Deal[] {
  const running = state.deals.filter((d) => d.yearsLeft > 1).map((d) => ({ ...d, yearsLeft: d.yearsLeft - 1 }));
  const chance = bidChance(reputation, seen);
  const signed: Deal[] = [];
  assetsOf(state.parts?.butter ?? false).forEach((asset, i) => {
    // One stream per asset and year, so luck does not depend on what else is for sale.
    const r = stream(state.seed, 'sponsor', state.year, i);
    const roll = r(), luck = Math.max(0.7, 1 + normal(r) * S.noiseSd);
    if (asset.id === 'drones' && (p.show !== 'drones' || p.showDays.length === 0)) return;
    if (!p.sponsorAssets.includes(asset.id) || running.some((d) => d.asset === asset.id) || roll >= chance) return;
    signed.push({ asset: asset.id, amount: assetOffer(asset, reputation, seen, landmarkCondition({ projects: state.projects ?? [] }, 'dairy')) * luck * S.termDiscount[p.sponsorYears - 1]!, yearsLeft: p.sponsorYears });
  });
  return [...running, ...signed];
}

/** Deals in force on day one, at list value for the fair's opening crowd and name. */
export function openingDeals(assets: readonly AssetId[], crowd: number, reputation: number, years: 1 | 2 | 3 = 1): Deal[] {
  return S.assets.filter((a) => assets.includes(a.id)).map((a) => ({
    asset: a.id, yearsLeft: years, amount: a.value * crowd ** S.crowdPower * reputation ** S.repPower * S.termDiscount[years - 1]!,
  }));
}

export const sponsorIncome = (deals: readonly Deal[]): number => sum(deals.map((d) => d.amount));

/** Landmark points lost once too much of the grounds carries a sponsor's name. */
export function clutter(deals: readonly Deal[], butter = false): number {
  const naming = assetsOf(butter).filter((a) => a.zone >= 0 && a.id !== 'packages');
  const sold = sum(naming.filter((a) => deals.some((d) => d.asset === a.id)).map((a) => a.value)) / sum(naming.map((a) => a.value));
  return clamp(S.clutter[0] * (sold - S.crowdedShare), 0, S.clutter[1]);
}
