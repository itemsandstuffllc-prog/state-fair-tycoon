import { random } from '../grounds/shapes.ts';
import { CROWD } from './settings.ts';

// Who the people are: how old, how tall, what they wear, what they carry and how a party walks together. The looks are those of the 3D style test.
// Skin, hair, clothes and what somebody carries come from four random streams that know nothing of each other, of the party's kind or of where it goes.

/** Marks for what somebody wears, as the shader reads them. */
export const WEAR = { shorts: 1, dress: 2, longhair: 4, cap: 8, sun: 16, cowboy: 32, sleeves: 64, bare: 2048 } as const;
/** Things a person can have with them. */
export const THINGS = ['bag', 'balloon', 'stroller', 'cane'] as const;
export type Thing = (typeof THINGS)[number];

/** One person: an age (0 child, 1 teen, 2 adult, 3 older adult), colours as #rrggbb, a height and a width against the usual, marks for the clothes, and what is with them. */
export interface Person {
  age: number; skin: string; hair: string; top: string; legs: string; hat: string; wear: number; tall: number; wide: number;
  thing: Thing | null; tint: string;
  /** What the arms do: 1 pushes, 2 carries, 4 is a small child, 8 has a drink. */
  arms: number;
  /** Which side holds a hand, -1 or 1, and 0 for none. */
  hand: number;
  /** Where they walk in the party: metres to the right of its middle, and ahead of it. */
  right: number; ahead: number;
}

const { party: P, looks: L } = CROWD;
const pick = <T>(next: () => number, list: readonly T[]): T => list[Math.floor(next() * list.length)]!;

/** The ages in a party of a kind: families have children with them, seniors are older, and teens come together. */
function agesOf(kind: number, next: () => number): number[] {
  const sizes = P.sizes[kind]!;
  let at = next(), n = 1;
  for (const share of sizes) { if (at < share) break; at -= share; n++; }
  n = Math.min(4, n);
  if (kind === 0) { const grown = n > 2 && next() < 0.72 ? 2 : 1; return Array.from({ length: n }, (_, i) => (i < grown ? (next() < 0.1 ? 3 : 2) : next() < 0.82 ? 0 : 1)); }
  return Array<number>(n).fill(kind === 1 ? 2 : kind === 2 ? 3 : 1);
}

/** Makes a party of a kind. The same seed and number always give the same people. */
export function makeParty(seed: number, number: number, kind: number): Person[] {
  const stream = (k: number): (() => number) => random((Math.imul(seed, 7919) ^ Math.imul(number + 1, 40503)) + k * 7368787), B = stream(1), S = stream(2), H = stream(3), C = stream(4), X = stream(5), ages = agesOf(kind, B);
  const people = ages.map((age): Person => {
    const skin = pick(S, L.skin), dark = pick(H, L.hair), grey = pick(H, L.grey), greyed = H() < 0.8, long = H() < 0.42;
    const top = pick(C, L.tops), legs = pick(C, L.legs), any = pick(C, L.tops), cut = C(), half = C(), arm = C(), head = C(), kindOfHat = C(), high = C(), broad = C();
    let wear = long ? WEAR.longhair : 0, hat = any;
    if (cut < 0.17) wear |= WEAR.dress; else if (half < 0.56) wear |= WEAR.shorts;
    if (arm < 0.14) wear |= WEAR.bare; else if (arm > 0.93) wear |= WEAR.sleeves;
    const { cap, sun, cowboy } = L.hats;
    if (head < cap) wear |= WEAR.cap; else if (head < cap + sun) { wear |= WEAR.sun; hat = kindOfHat < 0.6 ? '#e4d2a0' : '#f1ead8'; } else if (head < cap + sun + cowboy) { wear |= WEAR.cowboy; hat = kindOfHat < 0.5 ? '#b08a5a' : '#4a3526'; }
    const tall = 1.06 * (age === 0 ? 0.52 + high * 0.3 : age === 1 ? 0.87 + high * 0.13 : age === 2 ? 0.93 + high * 0.16 : 0.88 + high * 0.13), wide = age === 0 ? 0.95 + broad * 0.25 : age === 1 ? 0.86 + broad * 0.24 : 0.88 + broad * 0.42;
    return { age, skin, hair: age === 3 && greyed ? grey : dark, top, legs, hat, wear, tall, wide, thing: null, tint: pick(X, L.things), arms: age === 0 ? 4 : 0, hand: 0, right: 0, ahead: 0 };
  });
  const small = people.some((p) => p.age === 0), pusher = small && X() < P.stroller ? people.find((p) => p.age > 1) : undefined;
  for (const p of people) {
    const a = X(), b = X(), c = X();
    if (p === pusher) { p.thing = 'stroller'; p.arms |= 1; } else if (p.age === 3 && a < P.cane) { p.thing = 'cane'; p.arms |= 2; } else if (b < P.balloon * (p.age === 0 ? 2.2 : 0.4)) { p.thing = 'balloon'; p.arms |= 2; } else if (p.age > 0 && a > 1 - P.bag) p.thing = 'bag';
    if (p.age > 0 && p.arms === 0 && c < P.cup) p.arms |= 8;
  }
  form(people);
  return people;
}

/** Puts a party in its walking order. Small children walk hand in hand with somebody grown, and nobody walks where the stroller is. */
function form(people: Person[]): void {
  const lead = people[0]!, n = people.length;
  if (n === 1) return;
  const rest = people.slice(1), row: Person[] = [lead];
  // Up to three side by side, a child next to somebody grown. A fourth walks behind.
  for (const p of rest) if (row.length < 3) { if (p.age === 0 && row.length === 2 && row[1]!.age === 0) row.unshift(p); else row.push(p); } else { p.right = 0.1; p.ahead = -P.behind; }
  let at = 0;
  row.forEach((p, i) => { if (i > 0) at += p.age === 0 || row[i - 1]!.age === 0 ? P.hand : P.side; p.right = at; });
  for (const p of row) { p.right -= at / 2; p.ahead = (p.right * 0.12) % 0.1; }
  row.forEach((p, i) => {
    const left = row[i - 1], right = row[i + 1];
    if (p.age !== 0) return;
    const by = left && left.age > 0 && left.thing !== 'stroller' ? left : right && right.age > 0 && right.thing !== 'stroller' ? right : null;
    if (!by || by.hand || p.thing || by.thing === 'balloon' || by.thing === 'cane') return;
    p.hand = by === left ? -1 : 1; by.hand = -p.hand;
  });
}
