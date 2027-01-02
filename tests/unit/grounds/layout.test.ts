import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { roofTop } from '../../../src/grounds/buildings.ts';
import { groundLayers, lightField, mixColors } from '../../../src/grounds/ground.ts';
import { boothsOf, fencesOf, hutOnWay, lampsOf, mapSpots, ridesOf, servicesOf, slideOf, stallsOf, standOnWay, standsOf, takenGround, treeKinds, wayOut } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { markersOf, placesOf, searchPlaces } from '../../../src/grounds/places.ts';
import { stallName } from '../../../src/grounds/games.ts';
import { inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { plainGrade, standName } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), taken = takenGround(map), rides = ridesOf(map, taken), lamps = lampsOf(map, taken), planted = treeKinds(map, taken), trees = [...planted.oaks, ...planted.pines];
const outdoor = map.foodLots.filter((r) => r.line);

describe('laying out the grounds', () => {
  it('puts as many stands on each row as the map counts, off the buildings', () => {
    expect(outdoor.length).toBe(13);
    for (const row of outdoor) {
      const stands = standsOf(row, map);
      expect(stands.length, row.id).toBe(row.count);
      expect(stands.filter((s) => map.buildings.some((b) => inside([s.x, s.z], b.polygon))), row.id).toEqual([]);
    }
  });
  it('moves no food stand and no outdoor service, since the map already has them on clear ground', () => {
    for (const row of outdoor) {
      const spots = mapSpots(row, map);
      // The two rows that turn a corner step round it, by less than two metres.
      if (['little-acorn-land-edge', 'clocktower-square-paths'].includes(row.id)) standsOf(row, map).forEach((s, i) => { expect(Math.hypot(s.x - spots[i]!.at[0], s.z - spots[i]!.at[1]), `${row.id}, stand ${i + 1}`).toBeLessThan(2); expect([s.turn, s.scale]).toEqual([spots[i]!.turn, 1]); });
      else standsOf(row, map).forEach((s, i) => expect([s.x, s.z, s.turn, s.scale], `${row.id}, stand ${i + 1}`).toEqual([...spots[i]!.at, spots[i]!.turn, 1]));
    }
    for (const [i, s] of servicesOf(map).entries()) expect(s.at, s.id).toEqual(map.guestServices[i]!.at);
  });
  it('keeps every stand off the streets, the water and the other rows', () => {
    const all = outdoor.flatMap((row) => standsOf(row, map).map((s) => ({ ...s, row: row.id })));
    for (const s of all) {
      expect(Math.min(...map.bounds.streets.map((w) => nearestOn([s.x, s.z], w.line).distance)), s.row).toBeGreaterThan(STYLE.widths.street / 2 + Math.hypot(STANDS.room.wide, STANDS.room.deep) / 2);
      expect(map.water.some((w) => inside([s.x, s.z], w.polygon)), s.row).toBe(false);
      for (const q of all) if (q.row !== s.row) expect(Math.hypot(q.x - s.x, q.z - s.z), `${s.row} and ${q.row}`).toBeGreaterThan(STANDS.room.wide);
    }
  });
  it('knows a stand or a hut on a walkway, or too close to one, from one beside it', () => {
    const line: [number, number][] = [[0, -50], [0, 50]], small = { ...map, walkways: [{ id: 'way', name: 'Way', line }] }, edge = STYLE.widths.path / 2, east = Math.PI / 2;
    const stand = edge + STANDS.room.deep / 2, hut = edge + STYLE.services.room / 2;
    expect([0, stand, stand + 0.4].map((x) => standOnWay([x, 0], -east, small))).toEqual([true, true, false]);
    // Turned a little, one front corner reaches over the edge.
    expect(standOnWay([stand + 0.4, 0], -east + 0.4, small)).toBe(true);
    expect([0, hut, hut + 0.4].map((x) => hutOnWay([x, 0], small))).toEqual([true, true, false]);
  });
  it('faces both sides of the food street inward', () => {
    const [east, west] = ['east', 'west'].map((side) => standsOf(outdoor.find((r) => r.id === `snack-street-${side}-side`)!, map)[8]!);
    expect(Math.sin(east!.turn)).toBeLessThan(-0.9);
    expect(Math.sin(west!.turn)).toBeGreaterThan(0.9);
  });
  it('gives every market row its count, with no two booths in one spot', () => {
    for (const row of map.merchandise.filter((r) => r.line)) {
      const booths = boothsOf(row, map);
      expect(booths.length, row.id).toBe(row.count);
      booths.forEach((a, i) => booths.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z), row.id).toBeGreaterThan(2.5)));
    }
  });
  it('points the gates out of the grounds and the slide down to the north', () => {
    expect(wayOut(map.gates.find((g) => g.main)!, map)).toEqual([expect.closeTo(0), expect.closeTo(-1)]);
    expect(wayOut(map.gates.find((g) => g.id === 'gate-8')!, map)[1]).toBeCloseTo(1);
    expect(Math.cos(slideOf(map)!.turn)).toBeLessThan(-0.99);
  });
  it('keeps rides in their areas and apart, with a big wheel on the midway', () => {
    const room = STYLE.rideRoom as Record<string, number>;
    expect(rides.some((r) => r.kind === 'wheel')).toBe(true);
    rides.forEach((a, i) => { expect(map.rideAreas.some((r) => inside(a.at, r.polygon))).toBe(true); rides.slice(i + 1).forEach((b) => expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeGreaterThan(room[a.kind]! + room[b.kind]!)); });
  });
  it('plants no tree in a building, a pond, a ride area or on a walkway, and most of all in the nature park', () => {
    for (const { x, z } of trees) {
      expect([...map.buildings, ...map.water, ...map.rideAreas].some((f) => inside([x, z], f.polygon))).toBe(false);
      expect(Math.min(...map.walkways.map((w) => nearestOn([x, z], w.line).distance - (w.width ?? STYLE.widths.path) / 2))).toBeGreaterThan(0);
    }
    const count = (zone: string, piece: number): number => trees.filter((t) => inside([t.x, t.z], map.zones.find((z) => z.id === zone)!.polygons[piece]!)).length;
    expect(count('painted-pony-district', 1)).toBeGreaterThan(2 * count('painted-pony-district', 0));
  });
  it('comes out the same every time', () => {
    const again = takenGround(map);
    expect(ridesOf(map, again)).toEqual(rides);
    expect(lampsOf(map, again)).toEqual(lamps);
    expect(treeKinds(map, again)).toEqual(planted);
  });
  it('leaves the fence open at every gate and walkway', () => {
    const { fair } = fencesOf(map);
    expect(fair.length).toBeGreaterThan(500);
    for (const g of map.gates) expect(Math.min(...fair.map((p) => Math.hypot(p.x - g.at[0], p.z - g.at[1]))), g.id).toBeGreaterThan(g.main ? 35 : 8);
  });
});

describe('ground and light', () => {
  it('has a layer for every kind of ground and nothing above or below it', () => {
    const layers = groundLayers(map);
    expect(new Set(layers.map((l) => l.surface)).size).toBe(8);
    for (const l of layers) expect(l.model.points.every((v, i) => i % 3 !== 1 || v === 0)).toBe(true);
  });
  it('mixes colours', () => { expect(mixColors('#000000', '#ff8040', 0.5)).toBe('#804020'); });
  it('is brightest at a lamp and dark out of reach', () => {
    const cells = lightField([{ at: [0, 0], reach: 10, color: [1, 0.5, 0], power: 1 }], { width: 100, height: 100 }, 50, 50), at = (c: number, r: number): number => cells[(r * 50 + c) * 4]!;
    expect(at(25, 25)).toBeGreaterThan(at(28, 25)); expect(at(28, 25)).toBeGreaterThan(0); expect(at(40, 25)).toBe(0);
  });
});

describe('finding places', () => {
  const places = placesOf(map), names = (text: string): string[] => searchPlaces(places, text, 8).map((p) => p.name);
  it('lists every zone, building, gate and landmark by its display name', () => {
    for (const f of [...map.zones, ...map.buildings, ...map.gates, ...map.landmarks]) expect(places.some((p) => p.name === f.name), f.name).toBe(true);
  });
  it('puts the best match first, whatever the case and the accents', () => {
    expect(names('oak')[0]).toBe('Oakwood Coliseum');
    expect(names('CAFE')).toContain('Farm Breakfast Caf\u00e9');
    expect(names('gate 1')[0]).toBe('Gate 10');
    expect(names('corn')[0]).toBe('The Giant Ear of Corn');
    expect(names('corn')).toContain('Cornflower Street');
    expect(names('  ')).toEqual([]);
    expect(names('zzz')).toEqual([]);
  });
  it('finds every food stand and game stall by the name that is drawn on it, where it stands', () => {
    const drawn = map.foodLots.flatMap((row) => standsOf(row, map)), found = places.filter((p) => p.kind.startsWith('Food stand'));
    drawn.forEach((s, i) => { const sign = standName(i, plainGrade(), map.signs!.stands), p = found.find((q) => q.name.toUpperCase() === sign && q.at[0] === s.x && q.at[1] === s.z); expect(p, sign).toBeDefined(); });
    expect(found).toHaveLength(drawn.length);
    expect(names('lemon stop')[0]).toBe('Lemon Stop');
    for (const s of stallsOf(map)) expect(places.some((p) => p.kind.startsWith('Game stand') && p.name === stallName(s.kind, map.signs!.games)), s.kind).toBe(true);
    // Another grade has other signs, and the search goes by those.
    expect(placesOf(map, () => 4).some((p) => p.name.toUpperCase() === standName(0, 4, map.signs!.stands))).toBe(true);
  });
  it('marks each landmark, stage and attraction once, over the roof when it is indoors', () => {
    const marks = markersOf(map, roofTop, STYLE.markerHeights, 3), indoor = marks.find((m) => m.name === 'Fair Memories Room')!;
    expect(indoor.y).toBeGreaterThan(roofTop(map.buildings.find((b) => b.id === 'maple-hall')!));
    expect(marks.filter((m) => m.name === 'Starlight Pavilion').length).toBe(1);
    expect(marks.filter((m) => m.name === 'Treetop Glider').length).toBe(2);
  });
});
