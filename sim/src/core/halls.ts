import { TUNABLES as T } from '../tunables.ts';
import { clamp, sum } from './rng.ts';
import type { FairState, Policy, Weather } from './types.ts';

const H = T.halls;

/** Splits a whole number of places by shares, largest remainder first. */
export function apportion(shares: readonly number[], places: number): number[] {
  const total = sum(shares);
  if (total <= 0) return shares.map(() => 0);
  const exact = shares.map((s) => (s / total) * places);
  const out = exact.map((x) => Math.floor(x + 1e-9));
  const order = exact.map((x, i) => [x - out[i]!, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, left = places - sum(out); k < left; k++) out[order[k]![1]]!++;
  return out;
}

export const openBooths = (stage: number): number => H.booths[clamp(stage, 0, H.booths.length - 1)]!;

/** Appeal less pushiness, averaged over the booths that are let. */
function mixScore(booths: readonly number[]): number {
  const n = sum(booths);
  return n > 0 ? sum(booths.map((b, i) => b * (H.categories[i]!.appeal - H.pushCost * H.categories[i]!.push))) / n : 0;
}

/** Share of booths sitting past their category's saturation point. One rule for every category. */
export function overSaturation(booths: readonly number[]): number {
  const n = sum(booths);
  return n > 0 ? sum(booths.map((b, i) => Math.max(0, b / n - H.categories[i]!.saturation))) : 0;
}

export interface HallEffect {
  /** Satisfaction for a guest who spent the whole day in the exhibit halls, against the default mix. */
  perIndoor: number;
  /** Multiplier on the leaving rate of guests who are indoors. */
  leave: number;
  /** The booths let. Only with `hallsByCrowd` on, when each day is scored for the crowd that came. */
  booths?: number[];
}

/** What the booth mix does to guests. Zero for the default mix with every hall open. */
export function hallEffect(state: Pick<FairState, 'booths' | 'live'> & Partial<Pick<FairState, 'balance'>>): HallEffect {
  if (!state.live) return { perIndoor: 0, leave: 1 };
  const size = (sum(state.booths) / T.money.indoorBooths) ** H.sizePower;
  const hold = (booths: readonly number[]) => sum(booths.map((b, i) => b * H.categories[i]!.hold)) / Math.max(1, sum(booths));
  return {
    perIndoor: H.points * (mixScore(state.booths) * size - mixScore(H.todayMix)) - H.annoyance * overSaturation(state.booths),
    leave: clamp(1 - H.holdPull * (hold(state.booths) * size - hold(H.todayMix)), 0.7, 1.3),
    ...(state.balance?.hallsByCrowd ? { booths: state.booths } : {}),
  };
}

/** What a day's guests make of one booth in each category: liking less pushiness. `crowd` is guests by segment, in any unit. */
export function boothScores(crowd: readonly number[], weather: Weather): number[] {
  // Weighted by how much of its time each group spends in the exhibit halls.
  const inside = (sum(crowd) > 0 ? crowd : T.segments.share).map((n, s) => n * T.segments.zoneDay[s as 0][4]), all = sum(inside);
  const wet = weather === 'rain' || weather === 'storm';
  return H.crowd.map((c, i) => (sum(c.likes.map((x, s) => x * inside[s]!)) / all) * (wet ? c.rain : 1) - H.pushCost * H.categories[i]!.push);
}

/** With `hallsByCrowd` on: satisfaction for a guest who spent the whole day in the halls, for this crowd and weather, against the default mix. */
export function hallDay(booths: readonly number[], crowd: readonly number[], weather: Weather): number {
  const score = boothScores(crowd, weather), mean = (b: readonly number[]) => sum(b.map((n, i) => n * score[i]!)) / Math.max(1, sum(b));
  return H.points * (mean(booths) * (sum(booths) / T.money.indoorBooths) ** H.sizePower - mean(H.todayMix)) - H.annoyance * overSaturation(booths);
}

/** The booths a crowd likes best, stopping at the saturation share and at how many of each apply. */
export function bestMix(places: number, crowd: readonly number[], weather: Weather): number[] {
  const score = boothScores(crowd, weather), out = H.categories.map(() => 0);
  let left = places;
  for (const i of out.map((_, k) => k).sort((a, b) => score[b]! - score[a]!)) { out[i] = Math.min(left, H.categories[i]!.pool, Math.floor(H.categories[i]!.saturation * places)); left -= out[i]!; }
  return out;
}

/** Rent from indoor booths at market reputation. */
export const hallRent = (booths: readonly number[], level: number): number => level * sum(booths.map((b, i) => b * H.categories[i]!.rent));

/** Exhibitors who want in, by category. */
export function boothApplicants(reputation: number, crowd: number, rent: number): number[] {
  const interest = (reputation * Math.min(1.1, crowd)) ** H.applicantPower * clamp(1 - H.rentSlope * (rent - 1), 0, 1.3);
  return H.categories.map((c) => Math.floor(c.pool * interest));
}

/**
 * Winter: lets the open booths to applicants, following the player's mix. Booths nobody wants stay empty. With `vacancy` on, rent over
 * market also leaves the same share of every category empty.
 */
export function winterBooths(p: Policy, stage: number, reputation: number, crowd: number, vacancy = false): number[] {
  const applicants = boothApplicants(reputation, crowd, p.boothRent);
  const taken = vacancy ? clamp(1 - H.vacancy * Math.max(0, p.boothRent - 1), 0, 1) : 1;
  return apportion(p.boothMix ?? H.todayMix, openBooths(stage)).map((want, i) => Math.min(Math.round(want * taken), applicants[i]!));
}

/** The mix that chases rent: open booths go to the best payers, limited by how many of each apply. */
export function highestRentMix(booths: number, applicants: readonly number[] = H.categories.map((c) => c.pool)): number[] {
  const out = H.categories.map(() => 0);
  let left = booths;
  for (const i of H.categories.map((_, k) => k).sort((a, b) => H.categories[b]!.rent - H.categories[a]!.rent)) {
    out[i] = Math.min(left, applicants[i]!);
    left -= out[i]!;
  }
  return out;
}
