import { random } from '../grounds/shapes.ts';
import type { Guest } from './guests.ts';
import { isChild } from './library.ts';
import { CROWD } from './settings.ts';

// Who goes about with whom. The guests are drawn first, and this only sorts them: adults go alone, in twos or in small groups, and every child
// joins an adult. What a party does is drawn afterwards, and knows only how many are in it.

/** The guests of a party by their numbers, adults first, and where each stands in it: how far to the right and how far ahead of its middle. */
export interface Party { members: number[]; places: [number, number][]; children: number; reach: number }

/** Sorts guests into parties. The same guests and seed give the same parties. */
export function partiesOf(guests: readonly Guest[], seed: number): Party[] {
  const next = random(seed * 31 + 5), { adults: mix, sameFamily, children: most } = CROWD.parties, grown: number[] = [], young: number[] = [], groups: { members: number[]; children: number }[] = [];
  guests.forEach((g, i) => (isChild(g.who) ? young : grown).push(i));
  for (let i = 0; i < grown.length;) {
    let pick = next(), size = 1;
    while (size < mix.length && (pick -= mix[size - 1]!) > 0) size++;
    groups.push({ members: grown.slice(i, i + size), children: 0 });
    i += size;
  }
  // With nobody grown up in a tiny draw, there is nobody to walk with.
  if (groups.length === 0) return [];
  // Families are taken evenly from the parties of one and two. A child joins the family before, or starts the next.
  const homes = groups.filter((g) => g.members.length < 3), open = homes.length ? homes : groups, step = Math.max(1, Math.floor(open.length / Math.max(1, young.length)));
  let at = -step;
  for (const child of young) {
    const family = open[at];
    if (!(family && family.children > 0 && family.children < most && next() < sameFamily)) at += step;
    const home = open[((at % open.length) + open.length) % open.length]!;
    home.members.push(child); home.children++;
  }
  return groups.map(({ members, children }) => { const places = placesIn(members.length - children, children, next); return { members, children, places, reach: reachOf(places) }; });
}

/** How far a party reaches from its middle, with the bodies of its members. */
export const reachOf = (places: readonly (readonly [number, number])[]): number => Math.max(...places.map(([u, v]) => Math.hypot(u, v))) + CROWD.parties.body;

/** Where the members of a walking party are: up to three abreast, children just ahead of the adults, or beside a lone one. */
function placesIn(adults: number, children: number, next: () => number): [number, number][] {
  const { side, row, stagger } = CROWD.parties, all = adults + children, rows = all <= 3 ? [all] : adults <= 3 ? [adults, ...split(children)] : split(all), out: [number, number][] = [];
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * side, r * row + (next() - 0.5) * stagger]); });
  const u = out.reduce((s, p) => s + p[0], 0) / all, v = out.reduce((s, p) => s + p[1], 0) / all;
  return out.map((p) => [p[0] - u, p[1] - v]);
}

/** Rows of at most three. */
function split(n: number): number[] { const out: number[] = []; for (let left = n; left > 0; left -= 3) out.push(Math.min(3, left)); return out; }

/** Where the members are when they stand and talk: round a ring, all facing its middle. A lone one stands on the spot. */
export function ringOf(many: number): { place: [number, number]; turn: number }[] {
  const r = many < 2 ? 0 : Math.max(0.42, (many * 0.72) / (2 * Math.PI));
  return Array.from({ length: many }, (_, i) => { const a = (i / many) * 2 * Math.PI; return { place: [Math.sin(a) * r, Math.cos(a) * r], turn: a + Math.PI }; });
}
