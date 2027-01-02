import { describe, expect, it } from 'vitest';
import source from '../../../assets/data/ohio/map.json';
import names from '../../../assets/data/ohio/names.json';
import looks from '../../../tools/map/looks.json';
import closer from '../../../tools/map/closer.json';
import words from '../../../tools/map/signs.json';
import { withGateStands } from '../../../tools/map/gate-stands.ts';
import { withHallPaths } from '../../../tools/map/hall-paths.ts';
import { displayNames, facingOf, makeGameMap, replacedIds } from '../../../tools/map/game-map.ts';
import { readMap } from '../../../src/grounds/map.ts';
import { closedNames, findNames, isOpen, nameKeys, plainWords } from '../../../tools/map/real-names.ts';

// What is in the repo and in dist/, as text. The bundler reads the files, so the test needs no file access of its own.
const saved = import.meta.glob<string>('/src/grounds/map.json', { query: '?raw', import: 'default', eager: true })['/src/grounds/map.json'];
const built = import.meta.glob<string>('/dist/**/*.{html,js,css,json}', { query: '?raw', import: 'default', eager: true });

const places = names.places as { real: string; name: string; generic?: boolean }[];
// Rides taken from the real roster carry their real name too. The run-down set is invented outright and has none.
const rides = (names.rides as { real?: string; name: string; generic?: boolean }[]).filter((ride): ride is { real: string; name: string; generic?: boolean } => typeof ride.real === 'string');
// Plain words the simulation uses for its zones are let through. The map still shows invented names for those places.
const plain = new Set((names.plain_words.words as string[]).map(plainWords));
const closed = closedNames([...places, ...rides], nameKeys(source)).filter((name) => !plain.has(name));

const smallNames = {
  fair_names: [{ name: 'Other Fair', recommended: false }, { name: 'Test Fair', recommended: true }],
  places: [{ real: 'SMITH HALL', name: 'Oak Hall' }, { real: 'GATE 2', name: 'Gate 2', generic: true }, { real: 'Smithville Zone', name: 'North Side' }],
};
const smallMap = {
  about: { title: 'Smith Hall plan' },
  zones: [{ id: 'smithville', nameKey: 'Smithville Zone', polygons: [[[0, 0], [1, 0], [1, 1]]], note: 'Smith said so' }],
  buildings: [{ id: 'smith-hall', nameKey: 'Smith Hall', label: 'Smith', zone: 'smithville', kind: 'hall', polygon: [[0, 0], [2, 0], [2, 1]], tracedPolygon: [[9, 9]] }],
  gates: [{ id: 'gate-2', nameKey: 'GATE 2', source: 'map', legend: 'x-1', at: [1, 1] }],
};

describe('making the game map', () => {
  it('swaps in display names, drops the notes and points references at the new ids', () => {
    expect(makeGameMap(smallMap, smallNames, { 'smith-hall': 'cream-hall' })).toEqual({
      fair: 'Test Fair',
      zones: [{ id: 'north-side', name: 'North Side', polygons: [[[0, 0], [1, 0], [1, 1]]] }],
      buildings: [{ id: 'oak-hall', name: 'Oak Hall', zone: 'north-side', kind: 'hall', polygon: [[0, 0], [2, 0], [2, 1]], look: 'cream-hall' }],
      gates: [{ id: 'gate-2', name: 'Gate 2', at: [1, 1] }],
    });
  });
  it('looks names up ignoring case and stops on a name it does not know', () => {
    expect(displayNames(smallNames.places)('smith hall')).toBe('Oak Hall');
    expect(() => makeGameMap({ gates: [{ id: 'g', nameKey: 'Jones Gate' }] }, smallNames)).toThrow(/Jones Gate/);
  });
  it('keeps every id that gives nothing away, and gives no id twice', () => {
    const swapped = replacedIds(source as never, names as never);
    for (const id of ['gate-1', 'gate-8', 'gate-plaza', 'food-spine', 'midway-main', 'giant-slide', 'first-aid-building', 'pond-large']) expect(swapped.has(id), id).toBe(false);
    for (const id of ['kasich-hall', 'kiddieland', 'ffa-building', 'street-korbel', 'gate-17th-avenue']) expect(swapped.has(id), id).toBe(true);
    const ids = [...JSON.stringify(makeGameMap(source, names, looks)).matchAll(/"id":"([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('carries the invented words for the signs, and nothing else from the names file', () => {
    const { signs } = makeGameMap(source, names, looks, words) as { signs: { stands: object[]; dropTower: string; games: { name: string }[] } };
    expect(signs.stands).toEqual(names.food_stands.map(({ sign, grade }) => ({ sign, grade })));
    expect((names.rides as { name: string }[]).some((r) => r.name === signs.dropTower)).toBe(true);
    expect(signs.games).toHaveLength(4);
    expect(findNames(JSON.stringify(signs), closed)).toEqual([]);
  });
  it('reads which way the slide faces', () => {
    expect(facingOf('top at the south end; riders face north going down')).toBe('north');
    expect(facingOf(undefined)).toBeNull();
  });
  it('has the saved file up to date with the map and the names', () => {
    expect(saved?.trim(), 'run npm run map').toBe(JSON.stringify(withHallPaths(withGateStands(readMap(makeGameMap(source, names, looks, words, closer))))));
  });
});

describe('real names', () => {
  it('finds a name as whole words, whatever the case and the punctuation', () => {
    expect(findNames('id:"smith-hall"', ['smith hall'])).toEqual(['smith hall']);
    expect(findNames('Smithy Hall', ['smith hall'])).toEqual([]);
    expect(closedNames(smallNames.places, ['Jones Barn'])).toEqual(['smith hall', 'smithville zone', 'jones barn']);
  });
  it('lets through only plain English and names the project made up itself', () => {
    const own = places.filter((p) => isOpen(p) && !p.generic).map((p) => p.real);
    expect(own).toEqual(['South Midway', 'Discovery Farm', 'Grandstand Field', 'North Shuttle Lot', 'Vendor Village', 'Armory Lot']);
  });
  it('are not in the game map', () => {
    expect(closed.length).toBeGreaterThan(100);
    expect(findNames(saved ?? '', closed)).toEqual([]);
  });
  // The build itself runs the same check, so a fresh copy of the repo without dist/ is covered there.
  it('cover every ride taken from the real roster, each with an invented name that differs', () => {
    expect(rides).toHaveLength(55);
    for (const ride of rides) expect(ride.name.toLowerCase(), ride.real).not.toBe(ride.real.toLowerCase());
  });

  it.skipIf(Object.keys(built).length === 0)('are not in the built site, the simulation included', () => {
    for (const [file, text] of Object.entries(built)) expect(findNames(text, closed), file).toEqual([]);
  });
});
