import { closedNames, isOpen, plainWords } from './real-names.ts';
import type { PlaceName } from './real-names.ts';
import { pullCloser } from './closer.ts';
import type { Closer } from './closer.ts';
import type { GroundsMap } from '../../src/grounds/map.ts';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Fields = { [key: string]: Json };

/** The parts of names.json the map needs. */
export interface NamesFile {
  fair_names: readonly { name: string; recommended: boolean }[]; places: readonly PlaceName[];
  food_stands?: readonly { sign: string; grade: number }[]; rides?: readonly { name: string; kind?: string; real?: string }[];
}

/** Words for signs that no other file holds: the restrooms and the game stalls. All are invented or plain English. */
export interface SignWords { restroom: readonly string[]; games: readonly { kind: string; name: string }[] }

/** The fields that are copied. Anything else in the source map is left behind, so a new note there cannot leak. */
const COPIED = new Set([
  'bounds', 'frame', 'width', 'height', 'site', 'gatedGrounds', 'streets', 'railroad', 'gates', 'zones', 'buildings', 'landmarks', 'rideAreas',
  'stages', 'attractions', 'water', 'foodSpine', 'walkways', 'transport', 'shuttles', 'rideShare', 'trolley', 'stops', 'parking', 'guestServices',
  'foodLots', 'merchandise', 'parcels', 'stations',
  'id', 'at', 'line', 'polygon', 'polygons', 'type', 'main', 'style', 'setting', 'kind', 'zone', 'nearZone', 'building', 'public', 'number', 'count', 'sides', 'loop',
]);

/** The fields that hold the id of another feature. */
const REFERENCES = new Set(['zone', 'nearZone', 'building', 'parking', 'sides']);

const slug = (text: string): string => plainWords(text.normalize('NFD').replace(/\p{M}/gu, '')).replaceAll(' ', '-');

/** Every run of one or two words in a text. */
function runs(text: string): string[] {
  const words = plainWords(text).split(' ');
  return words.flatMap((word, i) => (i + 1 < words.length ? [word, `${word} ${words[i + 1]}`] : [word]));
}

/** Every feature in the map: an object with an id and a nameKey. */
function features(value: Json): Fields[] {
  if (Array.isArray(value)) return value.flatMap(features);
  if (value === null || typeof value !== 'object') return [];
  const inner = Object.values(value).flatMap(features);
  return typeof value.id === 'string' && typeof value.nameKey === 'string' ? [value, ...inner] : inner;
}

/**
 * New ids for the features whose id spells out part of a real name. All other ids stay as they are.
 * A part is one or two words that stand in a closed name, and in no display name and no open name.
 */
export function replacedIds(map: Json, names: NamesFile): Map<string, string> {
  const all = features(map);
  const display = displayNames(names.places);
  const harmless = new Set(['building', ...names.places.flatMap((p) => runs(p.name)), ...names.places.filter(isOpen).flatMap((p) => runs(p.real))]);
  const telling = new Set(closedNames(names.places, all.map((f) => String(f.nameKey))).flatMap(runs).filter((run) => !harmless.has(run) && !/\b\d+\b/.test(run)));
  const exposed = all.filter((f) => runs(String(f.id)).some((run) => telling.has(run)));
  const taken = new Set(all.filter((f) => !exposed.includes(f)).map((f) => String(f.id)));
  const result = new Map<string, string>();
  for (const feature of exposed) {
    const base = slug(display(String(feature.nameKey)));
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
    taken.add(id);
    result.set(String(feature.id), id);
  }
  return result;
}

/** Looks up display names by real name, ignoring case. Throws when a name has no entry, so nothing real can slip through. */
export function displayNames(places: readonly PlaceName[]): (real: string) => string {
  const byReal = new Map(places.map((p) => [p.real.toLowerCase(), p.name]));
  return (real) => {
    const name = byReal.get(real.toLowerCase());
    if (name === undefined) throw new Error(`names.json has no display name for "${real}"`);
    return name;
  };
}

/** The compass direction riders face on a slide, read from the map's own words. */
export function facingOf(direction: Json | undefined): string | null {
  return typeof direction === 'string' ? /riders face (north|south|east|west)\b/.exec(direction)?.[1] ?? null : null;
}

/** The words the grounds view paints on its signs: the invented name of every food stand with its grade, the drop tower's name, the restrooms and the game stalls. */
export function signsOf(names: NamesFile, words: SignWords): object {
  const tower = names.rides?.find((r) => r.kind === 'drop tower');
  if (!names.food_stands?.length || !tower) throw new Error('names.json has no food stands or no drop tower');
  return { stands: names.food_stands.map(({ sign, grade }) => ({ sign, grade })), dropTower: tower.name, restroom: words.restroom, games: words.games };
}

/**
 * Makes the game's own map from the source map and the names file. Every nameKey becomes an invented name.
 * Notes, sources, legends and labels are dropped. Looks says which shape a feature is drawn with, by source id.
 * With the settings of closer.json, everything is pulled closer together than in the source map. Left out, the source's own distances stay.
 */
export function makeGameMap(source: object, names: NamesFile, looks: Readonly<Record<string, string>> = {}, words?: SignWords, closer?: Closer): object {
  const display = displayNames(names.places);
  const ids = replacedIds(source as Json, names);
  const swap = (id: Json): Json => (Array.isArray(id) ? id.map(swap) : typeof id === 'string' ? ids.get(id) ?? id : id);
  const copy = (value: Json): Json => {
    if (Array.isArray(value)) return value.map(copy);
    if (value === null || typeof value !== 'object') return value;
    const result: Fields = {};
    for (const [key, v] of Object.entries(value)) {
      if (key === 'nameKey') result.name = display(String(v));
      else if (key === 'id') result.id = swap(v);
      else if (REFERENCES.has(key) && (typeof v === 'string' || (Array.isArray(v) && typeof v[0] === 'string'))) result[key] = swap(v);
      else if (COPIED.has(key)) result[key] = copy(v);
    }
    const look = typeof value.id === 'string' ? looks[value.id] : undefined;
    if (look !== undefined) result.look = look;
    const faces = facingOf(value.direction);
    if (faces) result.faces = faces;
    return result;
  };
  const fair = names.fair_names.find((n) => n.recommended);
  if (!fair) throw new Error('no fair name is marked as recommended');
  const map = { fair: fair.name, ...(copy(source as Json) as Fields), ...(words ? { signs: signsOf(names, words) } : {}) };
  return closer ? pullCloser(map as unknown as GroundsMap, closer) : map;
}
