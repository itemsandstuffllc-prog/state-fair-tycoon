import { TUNABLES as T } from '../tunables.ts';
import { OHIO_RIDES, RIDES_PER_HOUR } from '../data/ohio_rides.ts';
import { apportion } from './halls.ts';
import { sum } from './rng.ts';
import type { FairState, Policy, Ride } from './types.ts';

const R = T.rides;
const CLASSES = [0, 1, 2];
const KINDS = CLASSES.map((c) => OHIO_RIDES.filter((r) => r[1] === c));
/** Every height that appears in a segment. */
export const HEIGHTS = [...new Set(R.heights.flatMap((rows) => rows.map(([h]) => h as number)))];

/** A ride of a class, with the height limits of a real one of that class. `named` keeps the real name too. */
function rideOf(cls: number, index: number, model: number, age: number, since: number, named = false): Ride {
  const kind = KINDS[cls]![index % KINDS[cls]!.length]!;
  return { cls, model, name: named ? kind[0] : `${R.classes[cls]} ride ${model}`, min: kind[2], max: kind[3], perHour: RIDES_PER_HOUR[kind[5]], age, since };
}

/** Appeal of one ride before duplicates are counted. */
export function rideAppeal(r: Pick<Ride, 'age' | 'since'>): number {
  return Math.max(R.ageFloor, 1 - R.ageLoss * r.age) * (1 + (r.since > 20 ? 0 : R.newBump * R.newFade ** r.since));
}

export const canRide = (r: Pick<Ride, 'min' | 'max'>, height: number): boolean => height >= r.min && height <= r.max;

/** Total appeal of each class for guests of one height. The best copy of a model counts in full and each further copy much less. */
export function classAppeal(rides: readonly Ride[], height = 60): number[] {
  return CLASSES.map((cls) => {
    const models = new Map<number, number[]>();
    for (const r of rides) if (r.cls === cls && canRide(r, height)) models.set(r.model, [...(models.get(r.model) ?? []), rideAppeal(r)]);
    return sum([...models.values()].map((xs) => sum(xs.sort((a, b) => b - a).map((x, i) => x * R.duplicate ** i))));
  });
}

/** Builds a lineup with ages spread evenly around the mean. `copies` of the rides repeat a model already there. */
export function makeLineup(counts: readonly number[], age: number, copies = 0, fresh = 0, named = false): Ride[] {
  const rides: Ride[] = [];
  const dups = apportion(counts, copies);
  counts.forEach((n, cls) => {
    const distinct = n - Math.min(dups[cls]!, Math.floor(n / 2));
    for (let i = 0; i < n; i++) rides.push(rideOf(cls, i % distinct, cls * 1000 + (i % distinct), 0, 99, named));
  });
  rides.forEach((r, i) => { r.age = Math.max(1, age - 5 + ((i * 7) % 11)); });
  for (let i = 0; i < fresh; i++) { const r = rides[(i * 11) % rides.length]!; r.age = R.arrivalAge; r.since = 0; }
  return rides;
}

const MAJOR = R.contracts[2];
/** The `today` lineup: the real 2026 list. Ages are unpublished, so their spread is a design choice. */
export const todayLineup = (): Ride[] => makeLineup(R.today, MAJOR.age, MAJOR.copies, MAJOR.swaps, true);

const REFERENCE = new Map(HEIGHTS.map((h) => [h, classAppeal(todayLineup(), h)] as const));
/** Taste by class for one segment and height, leaving out classes today's lineup has nothing in for that height. */
const tasteAt = (segment: number, height: number): number[] => {
  const row = R.taste[segment as 0].map((w, k) => (REFERENCE.get(height)![k]! > 0 ? w : 0));
  return row.map((w) => w / sum(row));
};
/** Dollars each segment brings to the rides in a normal hour, used to weigh the segments. */
const SPEND = T.segments.share.map((s, i) => s * T.segments.ridesPerHour[i]!);

const strengthAt = (rides: readonly Ride[], segment: number, height: number): number => {
  const have = classAppeal(rides, height), ref = REFERENCE.get(height)!;
  return sum(tasteAt(segment, height).map((w, k) => (w > 0 ? w * (have[k]! / ref[k]!) ** R.depth : 0)));
};

/** What one segment wants from this lineup, by height and class. Adds up to its spending multiplier. */
export const wantsByHeight = (rides: readonly Ride[], segment: number): { height: number; byClass: number[] }[] =>
  R.heights[segment as 0].map(([height, share]) => {
    const have = classAppeal(rides, height), ref = REFERENCE.get(height)!;
    return { height, byClass: tasteAt(segment, height).map((w, k) => (w > 0 ? share * w * (have[k]! / ref[k]!) ** R.depth : 0)) };
  });

/** Ride spending multiplier per segment against today's lineup, given who is tall enough for what. */
export const rideMultipliers = (rides: readonly Ride[]): number[] =>
  R.heights.map((rows, s) => sum(rows.map(([h, share]) => share * strengthAt(rides, s, h))));

/** Choice of rides for small children against today's lineup. Below 1 they have less to do. */
export function smallChildChoice(rides: readonly Ride[]): number {
  const small = R.heights[0].filter(([h]) => h < R.lowLimit);
  return sum(small.map(([h, share]) => share * strengthAt(rides, 0, h))) / sum(small.map(([, share]) => share));
}

/** One number for the whole lineup. 1 is today's. */
export const lineupIndex = (rides: readonly Ride[]): number =>
  sum(rideMultipliers(rides).map((m, s) => m * SPEND[s]!)) / sum(SPEND);

/** The class mix that earns the most from this crowd for a given number of rides. */
export function matchedMix(): number[] {
  const raw = CLASSES.map((k) => {
    const want = sum(R.heights.map((rows, s) => SPEND[s]! * sum(rows.map(([h, share]) => share * tasteAt(s, h)[k]!))));
    return (want / R.today[k as 0] ** R.depth) ** (1 / (1 - R.depth));
  });
  return raw.map((x) => x / sum(raw));
}

/** Best contract on offer: capped by what the player asks for and by the crowd just seen. */
export function nextContract(state: FairState, p: Policy, crowd: number): number {
  let level = state.carnival;
  if (state.balance.carnivalGuarantee) {
    // One step down a year: the player asks for less, or the carnival saw too small a crowd to come back at that size.
    if (level > p.carnival || crowd < R.contracts[level]!.crowd * T.balance.carnival.keep) return Math.max(0, level - 1);
  }
  while (level < Math.min(p.carnival, R.contracts.length - 1) && crowd >= R.contracts[level + 1]!.crowd) level++;
  return level;
}

/** Winter: the carnival swaps out a few rides, fills new slots, and leans the mix the way the fair asks. */
export function winterRides(state: FairState, p: Policy, level: number): Ride[] {
  const c = R.contracts[level]!;
  const have = CLASSES.map((k) => state.rides.filter((r) => r.cls === k).length);
  // A bigger contract brings today's kind of mix unless the player asks for another.
  const target = apportion(p.rideMix ?? (level > state.carnival ? R.today : have), c.rides);
  const rides = state.rides.map((r) => ({ ...r, age: r.age + 1, since: Math.min(99, r.since + 1) }));
  // Crowded classes shrink first, then second copies go, then the oldest rides.
  const seen = new Set<number>(), copies = new Set<Ride>();
  for (const r of rides) if (seen.has(r.model)) copies.add(r); else seen.add(r.model);
  const order = [...rides].sort((a, b) => Number(copies.has(b)) - Number(copies.has(a)) || b.age - a.age);
  const gone = new Set<Ride>();
  // A smaller contract also takes the rides that no longer fit.
  for (let i = 0; i < c.swaps + Math.max(0, rides.length - c.rides); i++) {
    const heavy = CLASSES.reduce((a, b) => (have[b]! - target[b]! > have[a]! - target[a]! ? b : a));
    const drop = order.find((r) => !gone.has(r) && (have[heavy]! <= target[heavy]! || r.cls === heavy));
    if (!drop) break;
    gone.add(drop);
    have[drop.cls]!--;
  }
  const out = rides.filter((r) => !gone.has(r));
  for (let i = 0; out.length < c.rides; i++) {
    const cls = CLASSES.reduce((a, b) => (target[b]! - have[b]! > target[a]! - have[a]! ? b : a));
    out.push(rideOf(cls, have[cls]!, 10_000 * (state.year + 1) + i, R.arrivalAge, 0));
    have[cls]!++;
  }
  return out;
}
