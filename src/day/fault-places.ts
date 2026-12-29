import type { FaultView } from '@sim/core/types.ts';
import { CROWD } from '../crowd/settings.ts';
import map from '../grounds/map.json';
import { plainGrade, standName } from '../grounds/stands.ts';
import { STYLE } from '../grounds/style.ts';
import words from './faults.json';
import { DAY } from './settings.ts';

/** The simulation's zone that a zone of the map is counted in, or -1. */
const zoneOf = (id: string | null | undefined): number => { const i = DAY.zones.indexOf(id ?? ''); return i >= 0 ? i : (CROWD.zones as Record<string, number>)[id ?? ''] ?? -1; };
/** A name in capitals as it reads in a sentence: LEMON STOP as Lemon Stop. */
const spoken = (sign: string): string => sign.toLowerCase().replace(/(^|[\s&-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
const fill = (text: string, name: string): string => text.replace('{name}', name);
const eachZone = <T>(list: (zone: number) => T[]): T[][] => DAY.zones.map((_, zone) => list(zone));

/** The rides that stand on the midway, in the order the map lays them out. Game tents are no rides. */
export const RIDES: readonly string[] = map.rideAreas.filter((a) => a.zone === 'midway').flatMap((a) => (STYLE.rides as Record<string, string[]>)[a.id] ?? []).flatMap((kind) => (words.rides as Record<string, string>)[kind] ?? []);

/** The gates that people walk in by, where tickets are sold. */
export const GATES: readonly string[] = map.gates.filter((g) => g.type === 'walking').map((g) => g.name);

let number = 0;
const stands = map.foodLots.filter((r) => r.kind !== 'indoor').flatMap((r) => Array.from({ length: r.count }, () => ({ zone: zoneOf(r.zone), sign: standName(number++, plainGrade(), map.signs.stands) })));

/** The outdoor food stands of each zone, by the name on their signs. */
export const STANDS_IN: readonly (readonly string[])[] = eachZone((zone) => stands.filter((s) => s.zone === zone).map((s) => fill(words.stand, spoken(s.sign))));

/** The restrooms of each zone, by the building they are in. */
export const RESTROOMS: readonly (readonly string[])[] = eachZone((zone) => [...new Set(map.guestServices.filter((s) => s.kind === 'restroom' && zoneOf(s.zone) === zone).map((s) => {
  const inside = map.buildings.find((b) => b.id === ('building' in s ? s.building : null))?.name;
  return !inside ? words.hut : /^restrooms?$/i.test(inside) ? words.block : fill(words.restroom, inside);
}))]);

/**
 * One thing to name for a fault, in the middle of a sentence: a ride, a stand, a restroom or a gate that stands on the map. The simulation knows
 * how many are out of order and not which, so its number from 0 to 1 picks one, always the same. Plain words where the map has nothing to name.
 */
export function placeOf(f: Pick<FaultView, 'kind' | 'zone' | 'where' | 'dept'>): string {
  if (f.kind === 'noshow') return words.missing[f.dept ?? 'gate'];
  const list = f.kind === 'ride' ? RIDES : f.kind === 'readers' ? GATES.map((g) => fill(words.gate, g)) : f.zone === null || f.kind === 'generator' ? [] : (f.kind === 'water' ? RESTROOMS : STANDS_IN)[f.zone]!;
  return list[Math.min(list.length - 1, Math.floor(f.where * list.length))] ?? words.kinds[f.kind].any;
}
