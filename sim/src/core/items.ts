import { TUNABLES as T } from '../tunables.ts';
import { sum } from './rng.ts';
import type { AssetId, FairState, Vendor } from './types.ts';

const I = T.items;
export const ITEM_COUNT = I.list.length;
const byCategory = [0, 1, 2].map((c) => I.list.flatMap(([, k], i) => (k === c ? [i] : [])));

/** Items of a category, or only those on an allowed list. */
export const itemsOf = (category: number, allowed?: readonly number[]): number[] =>
  allowed ? byCategory[category]!.filter((i) => allowed.includes(i)) : byCategory[category]!;

/** Combined draw of a category's stands against the same number spread evenly over every item in it. 1 is a perfect spread. */
export function spreadIndex(counts: readonly number[], itemsInCategory: number): number {
  const n = sum(counts);
  if (n <= 0) return 1;
  const draw = (xs: readonly number[]) => sum(xs.filter((x) => x > 0).map((x) => x ** I.duplicate));
  const base = Math.floor(n / itemsInCategory), extra = n - base * itemsInCategory;
  return draw(counts) / draw(Array.from({ length: itemsInCategory }, (_, i) => base + (i < extra ? 1 : 0)));
}

/** Extra draw of an item that arrived this many seasons ago. */
export const newItemBump = (age: number): number => (age < 0 || age > 20 ? 0 : I.newBump * I.newFade ** age);

export interface VarietyEffect {
  /** Spending multiplier by category. */
  category: number[];
  /** Food offer multiplier. */
  offer: number;
  /** Relative pull of a vendor from what it sells. */
  pull: (v: Pick<Vendor, 'item'>) => number;
  distinct: number;
}

/** What the mix of food items does to sales. Neutral while the new systems are off. */
export function varietyEffect(state: FairState): VarietyEffect {
  const counts = Array<number>(ITEM_COUNT).fill(0);
  for (const v of state.vendors) counts[v.item]!++;
  const distinct = counts.filter((n) => n > 0).length;
  if (!state.live) return { category: [1, 1, 1], offer: 1, pull: () => 1, distinct };
  const exclusive = hasDeal(state, 'drinks');
  const category = byCategory.map((items, c) => {
    const n = sum(items.map((i) => counts[i]!));
    const bump = n > 0 ? sum(items.map((i) => counts[i]! * newItemBump(state.itemAge[i]!))) / n : 0;
    return spreadIndex(items.map((i) => counts[i]!), items.length) ** I.spread * (1 + bump) * (exclusive && c === 0 ? 1 - T.sponsors.exclusiveSpend : 1);
  });
  const onSale = Math.max(1, distinct - (exclusive ? T.sponsors.exclusiveItems : 0));
  return {
    category, distinct: onSale,
    offer: (onSale / ITEM_COUNT) ** I.offerPower,
    // Each stand's cut of its item's demand shrinks as copies appear.
    pull: (v) => counts[v.item]! ** (I.duplicate - 1) * (1 + newItemBump(state.itemAge[v.item]!)),
  };
}

export const hasDeal = (state: Pick<FairState, 'deals' | 'live'>, asset: AssetId): boolean => state.live && state.deals.some((d) => d.asset === asset);

/** Ages every item by a season and marks the ones that just arrived. */
export function nextItemAges(ages: readonly number[], vendors: readonly Vendor[]): number[] {
  return ages.map((a, i) => (!vendors.some((v) => v.item === i) ? -1 : a < 0 ? 0 : a + 1));
}
