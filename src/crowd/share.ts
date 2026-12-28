import { KINDS, nobody, ZONES } from './numbers.ts';
import type { HourCrowd } from './numbers.ts';
import { CROWD } from './settings.ts';

const S = CROWD.share;

/** How many people are drawn for a true crowd, when at most `most` may be. A small day is drawn a little fuller than its share, so that a quiet day does not look empty. It never goes over the most. */
export const drawnFor = (guests: number, most: number): number => (guests <= 0 ? 0 : most * Math.min(1, guests / S.full) ** S.bend);

/** How many people of each kind to draw in each zone. */
export interface Wanted { zones: number[][]; /** People drawn for each true guest. */ rate: number; total: number }

/** The people to draw part of the way from one hour's crowd to the next: each zone in proportion to its true crowd, with a few in every open zone, so that none looks dead. */
export function wantedAt(before: HourCrowd | undefined, after: HourCrowd | undefined, share: number, most: number): Wanted {
  if (!after) return { zones: nobody(0).zones, rate: 0, total: 0 };
  const from = before ?? nobody(after.hour - 1), zones = after.zones.map((row, z) => row.map((n, k) => from.zones[z]![k]! + (n - from.zones[z]![k]!) * share)), guests = zones.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0), drawn = drawnFor(guests, most);
  if (guests <= 0) return { zones, rate: 0, total: 0 };
  const rate = drawn / guests, least = S.floor * most * Math.min(1, drawn / (S.floor * most * ZONES * 2)), mix = Array.from({ length: KINDS }, (_, k) => zones.reduce((n, row) => n + row[k]!, 0) / guests);
  const out = zones.map((row, z) => {
    const mine = row.reduce((a, b) => a + b, 0), goal = after.closed[z] ? mine * rate : Math.max(mine * rate, least);
    // A zone that is raised to the floor and has nobody of its own gets the mix of the whole fair.
    return row.map((n, k) => (mine > 0 ? (n / mine) * goal : mix[k]! * goal));
  });
  // What the floor added is taken from the zones above it, so that the whole never goes over.
  const total = out.reduce((n, row) => n + row.reduce((a, b) => a + b, 0), 0), over = Math.max(0, total - drawn), spare = out.map((row) => Math.max(0, row.reduce((a, b) => a + b, 0) - least)), room = spare.reduce((a, b) => a + b, 0);
  const cut = out.map((row, z) => { const mine = row.reduce((a, b) => a + b, 0), k = mine > 0 && room > 0 ? 1 - (over * spare[z]!) / room / mine : 1; return row.map((n) => n * k); });
  return { zones: cut, rate, total: Math.min(total, drawn) };
}

/** The share of the arrivals that comes in at each way in: the bus takes the simulation's own share, the tractor its part of the main gate's, and the gates the rest. The shares add up to 1. */
export function arrivalShares(doors: readonly { id: string; kind: 'gate' | 'bus' | 'tractor'; share: number }[], bus: number): number[] {
  const main = doors.find((d) => d.kind === 'gate')?.id, gates = doors.reduce((n, d) => n + (d.kind === 'gate' ? d.share : 0), 0), mainShare = doors.reduce((n, d) => n + (d.kind === 'gate' && d.id === main ? d.share : 0), 0), foot = doors.some((d) => d.kind === 'bus') ? 1 - bus : 1, towed = doors.some((d) => d.kind === 'tractor') ? CROWD.tractor : 0;
  return doors.map((d) => (d.kind === 'bus' ? bus : d.kind === 'tractor' ? (foot * mainShare * towed) / gates : (foot * d.share * (d.id === main ? 1 - towed : 1)) / gates));
}

/** How many people of each kind to let in during an hour. As many go home as the simulation says went home, at the same share as everybody else is drawn, and the rest of the change is people coming in. */
export function comingIn(before: HourCrowd | undefined, after: HourCrowd | undefined, most: number): number[] {
  if (!after) return Array<number>(KINDS).fill(0);
  const now = wantedAt(before, after, 1, most), was = before ? wantedAt(undefined, before, 1, most).zones : nobody(0).zones, of = (zones: number[][], k: number): number => zones.reduce((n, row) => n + row[k]!, 0);
  return after.arrivals.map((came, k) => { const left = Math.max(0, came - of(after.zones, k) + (before ? of(before.zones, k) : 0)); return came > 0 ? Math.max(0, of(now.zones, k) - of(was, k) + left * now.rate) : 0; });
}
