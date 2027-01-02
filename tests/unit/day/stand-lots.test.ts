import { describe, expect, it } from 'vitest';
import { TUNABLES as T } from '@sim/tunables.ts';
import { TIERS } from '@sim/core/vendors.ts';
import names from '../../../assets/data/ohio/names.json';
import foods from '../../../src/grounds/foods.json';
import { foodOf } from '../../../src/grounds/foods.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import data from '../../../src/grounds/map.json';
import { STANDS_IN, placeOf, standsInZones } from '../../../src/day/fault-places.ts';
import { LOTS, placeStands } from '../../../src/day/stand-lots.ts';
import type { StandLots } from '../../../src/day/stand-lots.ts';
import { openFair } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const FAIRS = ['rundown', 'today'] as const, LEVELS = ['easy', 'standard', 'hard'] as const, SEEDS = [1, 2, 3, 7, 40, 1234];
const fair = (more: Partial<Settings> = {}) => openFair({ ...DEFAULT_SETTINGS, seed: 1, ...more });
const KIND = { prime: 'prime', back: 'back-row', hall: 'indoor' } as const;
const count = <T,>(list: readonly T[], is: (x: T) => boolean): number => list.filter(is).length;

describe('the lots of the map', () => {
  it('are 134: 40 of the best, 80 in the back rows and 14 in the halls, as many of each as the simulation counts', () => {
    expect(LOTS).toHaveLength(134);
    for (const kind of ['prime', 'back', 'hall'] as const) expect(count(LOTS, (l) => l.kind === KIND[kind]), kind).toBe(T.vendors.openingLots[kind]);
  });
  it('are counted outdoors as the page draws them, and carry the number on their cards', () => {
    const map = sceneMap(readMap(data)), drawn = map.foodLots.flatMap((row) => standsOf(row, map).map(() => row.id)), outside = LOTS.filter((l) => l.index !== null);
    expect(outside.map((l) => l.row)).toEqual(drawn);
    expect(outside.map((l) => l.index)).toEqual(drawn.map((_, i) => i));
    for (const l of LOTS) if (l.index === null) expect(data.buildings.some((b) => b.id === l.building), l.row).toBe(true); else expect(l.building).toBeNull();
  });
});

describe('every stand of the fair on a lot of its own', () => {
  for (const start of FAIRS) it(`gives each stand of the ${start} fair one lot of its kind, on every level and seed`, () => {
    for (const level of LEVELS) for (const seed of SEEDS) {
      const opening = fair({ start, level, seed }), { stands, onLot } = placeStands(opening);
      expect(stands.map((s) => s.id)).toEqual(opening.vendors.map((v) => v.id));
      const used = stands.map((s) => s.lot!);
      expect(used.every(Boolean)).toBe(true);
      expect(new Set(used).size).toBe(stands.length);
      stands.forEach((s, i) => {
        const v = opening.vendors[i]!;
        expect(s.lot!.kind).toBe(KIND[v.lot]);
        expect(s.grade).toBe(TIERS.indexOf(v.tier) + 1);
        expect(s.food).toBe(T.items.list[v.item]![0]);
        expect(s.category).toBe(v.category);
        if (s.lot!.index !== null) expect(onLot[s.lot!.index]).toBe(s);
      });
      expect(onLot).toHaveLength(120);
      expect(count(onLot, (s) => s === null)).toBe(start === 'today' ? 0 : 60);
    }
  });
  it('gives a stand the same lot, name and look every time, whatever the level and the plan', () => {
    for (const start of FAIRS) for (const seed of SEEDS) for (const level of LEVELS) expect(placeStands(fair({ start, seed, level, plan: { commission: 0.2 } }))).toEqual(placeStands(fair({ start, seed })));
  });
  it('lays another fair out another way', () => { const lay = (seed: number): (number | null)[] => placeStands(fair({ seed })).stands.map((s) => s.lot!.index); expect(lay(1)).not.toEqual(lay(2)); });
  it('spreads the gaps of the run-down fair over the rows, and puts no two of a food side by side where there is room not to', () => {
    for (const seed of SEEDS) {
      const { onLot } = placeStands(fair({ seed })), rows = [...new Set(LOTS.filter((l) => l.index !== null).map((l) => l.row))];
      for (const row of rows) { const mine = LOTS.filter((l) => l.row === row), full = count(mine, (l) => onLot[l.index!] !== null); if (mine.length >= 12) { expect(full, row).toBeGreaterThan(0); expect(full, row).toBeLessThan(mine.length); } }
      for (const l of LOTS) if (l.index !== null) { const next = LOTS[l.index + 1]!; if (next.row === l.row) expect(onLot[l.index]?.food ?? 'none', String(l.index)).not.toBe(onLot[next.index!]?.food ?? 'nobody'); }
    }
  });
  it('lists a stand without a lot when the map has none left of its kind, and still names it', () => {
    const opening = fair({ start: 'today' }), more = { ...opening, vendors: [...opening.vendors, { ...opening.vendors.find((v) => v.lot === 'hall')!, id: 999 }] }, { stands } = placeStands(more);
    expect(stands.filter((s) => s.lot === null)).toHaveLength(1);
    expect(stands.find((s) => s.lot === null)!.name).not.toBe('');
  });
});

describe('the name and the sign of a stand', () => {
  const known = new Map(names.food_stands.map((n) => [n.name, n]));
  // The file names every stand of an ordinary fair, so a fair with each stand many times over is what runs out of names.
  const most = Math.max(...names.food_stands.map((n) => count(names.food_stands, (o) => o.item === n.item && o.grade === n.grade)));
  const crowded = FAIRS.map((start): StandLots => { const opening = fair({ start }); return placeStands({ ...opening, vendors: Array.from({ length: most + 1 }, (_, k) => opening.vendors.map((v) => ({ ...v, id: v.id + k * 1000 }))).flat() }); });
  const every = [...FAIRS.flatMap((start) => SEEDS.map((seed): StandLots => placeStands(fair({ start, seed })))), ...crowded];
  it('come from the names file and sell what the stand sells, at its grade', () => {
    for (const { stands } of every) for (const s of stands) if (s.named) { const n = known.get(s.name)!; expect([n.sign, n.item, n.grade]).toEqual([s.sign, s.food, s.grade]); }
  });
  it('are used once each, and until none is left for the food and the grade', () => {
    for (const { stands } of every) {
      expect(new Set(stands.map((s) => s.name)).size).toBe(stands.length);
      for (const s of stands) if (!s.named) expect(count(stands, (o) => o.named && o.food === s.food && o.grade === s.grade), s.name).toBe(count(names.food_stands, (n) => n.item === s.food && n.grade === s.grade));
    }
  });
  it('fall back to what it sells with its number, and a sign with just the food', () => {
    const plain = every.flatMap(({ stands }) => stands.filter((s) => !s.named));
    expect(plain.length).toBeGreaterThan(0);
    for (const s of plain) { expect(s.name.toLowerCase()).toMatch(new RegExp(`^${s.food}( \\d+)?$`)); expect(s.sign).toBe(s.food.toUpperCase()); }
  });
  it('show the food on the stand that it sells', () => {
    // Two signs speak of a thing of their own, and have its picture.
    const OWN = ['APPLE CART', 'TWIST AND SALT'];
    expect(Object.keys(foods.items).sort()).toEqual(T.items.list.map(([food]) => food as string).sort());
    for (const [food] of T.items.list) for (const n of names.food_stands) if (n.item === food && !OWN.includes(n.sign)) expect(foodOf(n.sign), n.sign).toBe(foodOf(food as string));
  });
});

describe('the stands that the To fix list names', () => {
  it('are those that stand in the zone at this fair, by the names on the map', () => {
    for (const start of FAIRS) {
      const lots = placeStands(fair({ start })), zones = standsInZones(lots);
      expect(zones.flat()).toHaveLength(start === 'today' ? 120 : 60);
      zones.forEach((list, zone) => list.forEach((s) => { expect(s.lot!.zone).toBe(zone); }));
      const at = { kind: 'late', zone: 1, where: 0, dept: null } as const;
      expect(placeOf(at, zones)).toBe(`the ${zones[1]![0]!.name.replace(/^The /, '')} stand`);
      for (let zone = 0; zone < 4; zone++) for (let i = 0; i < 40; i++) expect(placeOf({ ...at, zone, where: i / 40 }, zones)).not.toMatch(/the the /i);
      // Since food stands stand behind the main gate, its zone has some to name too.
      expect(zones[0]!.length).toBeGreaterThan(5); expect(placeOf({ ...at, zone: 0 }, zones)).toBe(`the ${zones[0]![0]!.name.replace(/^The /, '')} stand`);
    }
    expect(STANDS_IN.flat()).toHaveLength(120);
  });
});
