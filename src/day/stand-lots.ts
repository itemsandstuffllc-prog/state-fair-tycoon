import type { FairState, LotKind } from '@sim/core/types.ts';
import { TIERS } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
// Only this one list is imported. The rest of the file holds real names, and the build leaves out what is not imported.
import { food_stands } from '../../assets/data/ohio/names.json';
import { CROWD } from '../crowd/settings.ts';
import map from '../grounds/map.json';
import { random } from '../grounds/shapes.ts';
import type { Grade } from '../grounds/stands.ts';
import { DAY } from './settings.ts';

// Where every food stand of the fair stands, and what it is called. The simulation gives a stand a kind of lot, a food and a grade. Which lot of that kind it
// has, and which of the names that sell its food at its grade, is drawn here from the fair's own seed. Nothing else goes into it, so the same fair is always laid
// out the same way, whatever the level, the plan or the day.

/** The simulation's zone that a zone of the map is counted in, or -1. */
export const zoneOf = (id: string | null | undefined): number => { const i = DAY.zones.indexOf(id ?? ''); return i >= 0 ? i : (CROWD.zones as Record<string, number>)[id ?? ''] ?? -1; };

/** One place for a food stand on the map. */
export interface StandLot {
  /** Its place in the count of the outdoor lots as the page draws them, from 0, or null for one in a hall. The card on the lot has one more. */
  index: number | null;
  /** The row it is in, by its id and in words, and the simulation's zone. */
  row: string; place: string; zone: number;
  /** The map's kind of lot. */
  kind: string;
  /** The hall it is in, by the id of the building, or null outdoors. */
  building: string | null;
}

/** A stand of the fair with its lot, its name and what decides its look. */
export interface PlacedStand {
  id: number;
  /** What it is called, and the words on its sign. */
  name: string; sign: string;
  /** False for a stand that no name was left for. It is called by its food and has a plain sign. */
  named: boolean;
  /** What it sells, and whether that is a drink, a meal or a snack: 0, 1 or 2. */
  food: string; category: number;
  grade: Grade;
  /** Null when the map has no lot of its kind left. */
  lot: StandLot | null;
}

/** All stands of a fair in the simulation's order, and what stands on each outdoor lot, or null on an empty one. */
export interface StandLots { stands: readonly PlacedStand[]; onLot: readonly (PlacedStand | null)[] }

/** The map's word for each of the simulation's kinds of lot. */
const KINDS: Record<LotKind, string> = { prime: 'prime', back: 'back-row', hall: 'indoor' };

let count = 0;
/** Every lot for a food stand, in the order of the map. */
export const LOTS: readonly StandLot[] = map.foodLots.flatMap((row) => Array.from({ length: row.count }, (): StandLot => {
  const building = 'building' in row ? row.building ?? null : null;
  return { index: building === null ? count++ : null, row: row.id, place: row.name, zone: zoneOf(row.zone), kind: row.kind, building };
}));

/** The list in an order drawn from a seed, always the same. */
function shuffled<A>(list: readonly A[], seed: number): A[] {
  const next = random(seed), out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** What each stand is called by its food alone, with a number when others sell the same. */
export function plainNames(vendors: FairState['vendors']): string[] {
  const seen = new Map<number, number>();
  return vendors.map((v) => {
    const food = capital(T.items.list[v.item]![0] as string), number = (seen.get(v.item) ?? 0) + 1;
    seen.set(v.item, number);
    return vendors.filter((w) => w.item === v.item).length > 1 ? `${food} ${number}` : food;
  });
}

/** Gives every stand of a fair a lot, a name and a sign. Stands take their turns in the simulation's order, and each takes the first free lot of its kind that has no neighbour with the same food, or else the first free one. */
export function placeStands({ seed, vendors }: Pick<FairState, 'seed' | 'vendors'>): StandLots {
  const { order, names } = DAY.lots, plain = plainNames(vendors), onLot: (PlacedStand | null)[] = Array<null>(count).fill(null);
  const free = new Map(Object.values(KINDS).map((kind, i) => [kind, shuffled(LOTS.filter((l) => l.kind === kind), seed * order + i)]));
  const left = new Map<string, typeof food_stands>();
  const nameFor = (food: string, grade: number): (typeof food_stands)[number] | undefined => {
    const key = `${food} ${grade}`;
    if (!left.has(key)) left.set(key, shuffled(food_stands.filter((n) => n.item === food && n.grade === grade), seed * names + left.size));
    return left.get(key)!.shift();
  };
  const beside = (l: StandLot, food: string): boolean => l.index !== null && [l.index - 1, l.index + 1].some((i) => onLot[i]?.lot?.row === l.row && onLot[i]?.food === food);
  const stands = vendors.map((v, i): PlacedStand => {
    const food = T.items.list[v.item]![0] as string, grade = (TIERS.indexOf(v.tier) + 1) as Grade, called = nameFor(food, grade), lots = free.get(KINDS[v.lot])!;
    const lot = lots.find((l) => !beside(l, food)) ?? lots[0] ?? null, stand = { id: v.id, name: called?.name ?? plain[i]!, sign: called?.sign ?? food.toUpperCase(), named: called !== undefined, food, category: v.category, grade, lot };
    if (lot) lots.splice(lots.indexOf(lot), 1);
    if (lot?.index != null) onLot[lot.index] = stand;
    return stand;
  });
  return { stands, onLot };
}
