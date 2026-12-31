import type { FaultView } from '@sim/core/types.ts';
import map from '../grounds/map.json';
import { plainGrade, spokenSign, standName } from '../grounds/stands.ts';
import { STYLE } from '../grounds/style.ts';
import words from './faults.json';
import { DAY } from './settings.ts';
import { zoneOf } from './stand-lots.ts';
import type { PlacedStand, StandLots } from './stand-lots.ts';

const fill = (text: string, name: string): string => text.replace('{name}', name);
const eachZone = <T>(list: (zone: number) => T[]): T[][] => DAY.zones.map((_, zone) => list(zone));

/** The rides that stand on the midway, in the order the map lays them out. Game tents are no rides. */
export const RIDES: readonly string[] = map.rideAreas.filter((a) => a.zone === 'midway').flatMap((a) => (STYLE.rides as Record<string, string[]>)[a.id] ?? []).flatMap((kind) => (words.rides as Record<string, string>)[kind] ?? []);

/** The gates that people walk in by, where tickets are sold. */
export const GATES: readonly string[] = map.gates.filter((g) => g.type === 'walking').map((g) => g.name);

/** The outdoor food stands of each zone at a fair, in the order of the map. */
export const standsInZones = ({ onLot }: Pick<StandLots, 'onLot'>): PlacedStand[][] => eachZone((zone) => onLot.filter((s) => s !== null && s.lot?.zone === zone) as PlacedStand[]);

let number = 0;
const drawn = map.foodLots.filter((r) => r.kind !== 'indoor').flatMap((r) => Array.from({ length: r.count }, () => ({ zone: zoneOf(r.zone), name: spokenSign(standName(number++, plainGrade(), map.signs.stands)) })));

/** The stands of each zone as the page draws them for no fair of its own, with every lot full. */
export const STANDS_IN: readonly (readonly { name: string }[])[] = eachZone((zone) => drawn.filter((s) => s.zone === zone));

/** The restrooms of each zone, by the building they are in. */
export const RESTROOMS: readonly (readonly string[])[] = eachZone((zone) => [...new Set(map.guestServices.filter((s) => s.kind === 'restroom' && zoneOf(s.zone) === zone).map((s) => {
  const inside = map.buildings.find((b) => b.id === ('building' in s ? s.building : null))?.name;
  return !inside ? words.hut : /^restrooms?$/i.test(inside) ? words.block : fill(words.restroom, inside);
}))]);

/** One of a list by the simulation's number from 0 to 1, always the same. */
const nth = <T>(list: readonly T[], where: number): T | undefined => list[Math.min(list.length - 1, Math.floor(where * list.length))];

/** The stand that is named for a fault, of those that stand in its zone, or undefined for a fault of another kind and in a zone without any. */
export const standFor = <S extends { name: string }>(f: Pick<FaultView, 'kind' | 'zone' | 'where'>, stands: readonly (readonly S[])[]): S | undefined => ((f.kind === 'late' || f.kind === 'check') && f.zone !== null ? nth(stands[f.zone]!, f.where) : undefined);

/**
 * One thing to name for a fault, in the middle of a sentence: a ride, a stand, a restroom or a gate that stands on the map. The simulation knows
 * how many are out of order and not which, so its number from 0 to 1 picks one, always the same. Plain words where the map has nothing to name.
 * A stand whose own name begins with The does not get a second one.
 * `stands` are those of the fair by zone.
 */
export function placeOf(f: Pick<FaultView, 'kind' | 'zone' | 'where' | 'dept'>, stands: readonly (readonly { name: string }[])[] = STANDS_IN): string {
  if (f.kind === 'noshow') return words.missing[f.dept ?? 'gate'];
  const stand = standFor(f, stands), list = f.kind === 'ride' ? RIDES : f.kind === 'readers' ? GATES.map((g) => fill(words.gate, g)) : f.kind === 'water' && f.zone !== null ? RESTROOMS[f.zone]! : [];
  return stand ? fill(words.stand, stand.name.replace(/^The /, '')) : nth(list, f.where) ?? words.kinds[f.kind].any;
}
