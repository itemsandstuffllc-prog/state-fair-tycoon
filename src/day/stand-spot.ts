import { readMap, sceneMap } from '../grounds/map.ts';
import data from '../grounds/map.json';
import { placesOf } from '../grounds/places.ts';
import type { Place } from '../grounds/places.ts';
import type { StallInfo } from './stalls.ts';
import type { StandInfo } from './stands.ts';

// Where to look for a food stand or a game stall on the grounds page, in the metres of the map, which the page's address speaks. It is the place that the search box of that page flies to.

const map = sceneMap(readMap(data)), { width, height } = map.bounds.frame;

const whole = (metres: number): number => Math.round(metres * 10) / 10;
/** A place of the page in the metres of the map. */
const onMap = (place: Place | undefined): { at: [number, number]; size: number } | null => (place ? { at: [whole(place.at[0] + width / 2), whole(height / 2 - place.at[1])], size: Math.ceil(place.size) } : null);

/** The middle of the view on a stand, or on the hall it is in, and how many metres of it show the stand well. Null for a stand that has no lot. */
export function spotOf({ id, name, sign, food, at }: Pick<StandInfo, 'id' | 'name' | 'sign' | 'food' | 'at'>): { at: [number, number]; size: number } | null {
  return onMap(placesOf(map, [{ id, name, sign, food, lot: at }]).find((p) => p.stand === id));
}

/** The same for a game stall, or null when the map has no place for it. */
export const stallSpot = ({ id, name }: Pick<StallInfo, 'id' | 'name'>): ReturnType<typeof onMap> => onMap(placesOf(map, [], [{ id, name }]).find((p) => p.stall === id));

/** An address of the grounds page that also looks at a spot. A narrow screen needs more height to show as much of it. */
export const lookingAt = (address: string, spot: { at: [number, number]; size: number }, aspect = 1): string => `${address}&${new URLSearchParams({ at: spot.at.join(), height: String(Math.round(spot.size * Math.max(1, 1 / aspect))) })}`;
