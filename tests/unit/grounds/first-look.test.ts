import { describe, expect, it } from 'vitest';
import { clampView, groundAt, homeView, pixelOf } from '../../../src/grounds/camera.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { furnish, standIn } from '../../../src/grounds/furnish.ts';
import { fillMidway } from '../../../src/grounds/midway.ts';
import { plantMidway } from '../../../src/grounds/midway-fill.ts';
import { lampWays, walkLamps } from '../../../src/grounds/walk-lamps.ts';
import { lotsWorn } from '../../../src/grounds/wear.ts';
import { gateTrees } from '../../../src/grounds/grove.ts';
import { furnitureOf } from '../../../src/grounds/layout.ts';
import data from '../../../src/grounds/map.json';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { inside, lengthOf, spread } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';

import { TUNABLES } from '@sim/tunables.ts';
import { MeshBasicMaterial } from 'three';
import { Walks } from '../../../src/crowd/walk.ts';
import { nobody } from '../../../src/crowd/numbers.ts';
import { seenBy } from '../../../src/grounds/camera.ts';
import { gatePlaza, trolleyRoute } from '../../../src/grounds/layout.ts';
import { lotsFull } from '../../../src/day/parking.ts';
import { PARKED, ParkedCars, parkedShape, stallsOfLots } from '../../../src/grounds/parked.ts';
import { closed, nearestOn } from '../../../src/grounds/shapes.ts';
import { plainGrade } from '../../../src/grounds/stands.ts';
import { MOTION } from '../../../src/grounds/style.ts';
import type { Stall } from '../../../src/grounds/parked.ts';

const map = sceneMap(readMap(data)), s = STYLE.camera, half = STYLE.gate.span / 2, gate = map.gates.find((g) => g.main)!.at, { frame } = map.bounds;
const SCREENS = [[1366, 820], [1920, 1080], [2560, 1440], [1024, 768], [844, 390], [390, 844], [360, 640]].map(([width, height]) => ({ width: width!, height: height! }));
const opening = (screen: { width: number; height: number }) => homeView(gate, half, screen, s);

describe('the first look at the fair', () => {
  it('has the whole main gate low in the picture and clear of the panel beside it, on every screen', () => {
    for (const screen of SCREENS) {
      const view = opening(screen), ends = [-half, half].map((d) => pixelOf(view, [gate[0] + d, 0, gate[1]], screen, s)), xs = ends.map((p) => p[0]), middle = pixelOf(view, [gate[0], 0, gate[1]], screen, s)[1] / screen.height, name = `${screen.width} by ${screen.height}`;
      expect(Math.min(...xs), name).toBeGreaterThan(screen.width > 900 ? 345 : 0); expect(Math.max(...xs), name).toBeLessThan(screen.width);
      expect(middle, name).toBeGreaterThan(0.5); expect(middle, name).toBeLessThan(0.82);
    }
  });
  it('shows more of the fair than of what lies outside it', () => {
    for (const screen of SCREENS) {
      const view = opening(screen); let fair = 0, all = 0;
      // What the panel on the left and the header cover is not counted.
      for (let x = screen.width > 900 ? s.home.panel : 10; x < screen.width; x += 20) for (let y = 70; y < screen.height * (screen.width > screen.height ? 0.9 : 0.6); y += 20) { all++; if (map.bounds.gatedGrounds.some((g) => inside(groundAt(view, [x, y], screen, s), g.polygon))) fair++; }
      expect(fair / all, `${screen.width} by ${screen.height}`).toBeGreaterThan(screen.height < 450 ? 0.4 : 0.5);
    }
  });
  it('is a view that the camera allows, so that Home goes to the very same one', () => {
    for (const screen of SCREENS) { const view = opening(screen), kept = clampView(view, { ...frame, aspect: screen.width / screen.height }, s); for (const k of ['x', 'z', 'height', 'turn'] as const) expect(kept[k]).toBeCloseTo(view[k], 9); }
  });
  it('has trees on the lawns behind the gate, clear of each other, of all that stands there and of everybody\'s way, and fewer at the run-down fair', () => {
    const { gate: G } = STYLE.trees, lawn = map.zones.find((z) => z.id === G.zone)!.polygons[G.polygon]!, { oaks, pines } = furnitureOf(map).trees, walks = new Walks(map, plainGrade), ways = JSON.stringify(walks.links), trees = gateTrees(map, walks, false);
    expect(trees.length).toBeGreaterThan(60);
    const all = [...oaks, ...pines, ...trees];
    for (const t of trees) {
      expect(inside([t.x, t.z], lawn)).toBe(true); expect(map.buildings.some((b) => inside([t.x, t.z], b.polygon))).toBe(false);
      for (const q of all) if (q !== t) expect(Math.hypot(q.x - t.x, q.z - t.z)).toBeGreaterThanOrEqual(G.gap);
    }
    walks.links.forEach((list, i) => list.forEach((l) => { const p = walks.knots[i]!, q = walks.knots[l.to]!; if (l.to > i && p.zone >= 0) for (const t of trees) if (Math.hypot(t.x - p.x, t.z - p.z) < 30) expect(nearestOn([t.x, t.z], [[p.x, p.z], [q.x, q.z]]).distance).toBeGreaterThan(0.8); }));
    // No way moves for them, and the crowd knows of their trunks.
    expect(JSON.stringify(walks.links)).toBe(ways); expect(walks.ground.roomAt(trees[0]!.x, trees[0]!.z)).toBeLessThanOrEqual(0.5);
    const old = gateTrees(map, new Walks(map, plainGrade), true); expect(old.length).toBeGreaterThan(20); expect(old.length).toBeLessThan(trees.length * 0.7);
  });
});

describe('the cars on the car parks', () => {
  const walks = new Walks(map, plainGrade), stalls = stallsOfLots(map, walks), LONG = { car: 4.4, pickup: 5, bus: 9.8 }, lots = map.parking.flatMap((p) => p.polygons);
  /** The corners of what stands on a stall. */
  const corners = (t: Stall): [number, number][] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const a = (u! * 1.9) / 2, b = (v! * LONG[t.kind]) / 2, c = Math.cos(t.turn), s = Math.sin(t.turn); return [t.x + a * c + b * s, t.z - a * s + b * c]; });

  it('stand on the painted lots, and off the streets, the lanes of the tractor and the shuttles, the gates and the brick', () => {
    expect(stalls.length).toBeGreaterThan(1500);
    const { half, spot } = gatePlaza(map), plaza = [spot(-half, -34), spot(half, -34), spot(half, 16), spot(-half, 16)], lane = trolleyRoute(map)!.line;
    for (const t of stalls) for (const p of corners(t)) {
      expect(lots.some((ring) => inside(p, ring))).toBe(true); expect(inside(p, plaza)).toBe(false);
      expect(nearestOn(p, lane).distance).toBeGreaterThan(MOTION.trolley.lane / 2 + 0.5);
      for (const s of map.bounds.streets) expect(nearestOn(p, s.line).distance).toBeGreaterThan(STYLE.widths.street / 2);
      for (const s of map.transport!.shuttles!) expect(nearestOn(p, s.line).distance).toBeGreaterThan(2);
    }
  });
  it('leave the aisles between the rows open and never touch each other', () => {
    for (const t of stalls) for (const [, z] of corners(t)) { const at = ((z % PARKED.stall.every) + PARKED.stall.every) % PARKED.stall.every; expect(at < PARKED.stall.deep * 2 + 0.4 || at > PARKED.stall.every - 0.4).toBe(true); }
    stalls.forEach((a, i) => stalls.slice(i + 1).forEach((b) => { if (Math.abs(a.x - b.x) < 2.2) expect(Math.abs(a.z - b.z)).toBeGreaterThan((LONG[a.kind] + LONG[b.kind]) / 2 - 0.35); }));
  });
  it('stand in nobody\'s way', () => {
    const lanes = walks.links.flatMap((list, i) => list.filter((l) => l.to > i).map((l) => ({ a: walks.knots[i]!, b: walks.knots[l.to]! }))).filter(({ a, b }) => [a, b].some((k) => lots.some((ring) => inside([k.x, k.z], ring) || nearestOn([k.x, k.z], closed(ring)).distance < 6)));
    for (const { a, b } of lanes) for (const t of stalls) if (Math.abs(t.x - a.x) + Math.abs(t.z - a.z) < 60) expect(Math.min(...[[t.x, t.z] as [number, number], ...corners(t)].map((p) => nearestOn(p, [[a.x, a.z], [b.x, b.z]]).distance))).toBeGreaterThan(0.6);
  });
  it('are of many colours, with pickups among them and a few buses side by side', () => {
    const buses = stalls.filter((t) => t.kind === 'bus'), share = stalls.filter((t) => t.kind === 'pickup').length / stalls.length;
    expect(buses).toHaveLength(PARKED.buses.many); expect(share).toBeGreaterThan(0.15); expect(share).toBeLessThan(0.35); expect(new Set(stalls.map((t) => t.color)).size).toBeGreaterThan(9);
    for (const b of buses) expect(Math.hypot(b.x - buses[0]!.x, b.z - buses[0]!.z)).toBeLessThan(60);
  });
  it('are as many as the simulation has guests who come by car, for the size of its lots', () => {
    const { carShare, guestsPerCar, onSiteSpaces } = TUNABLES.access, hour = (h: number, guests: number) => { const c = nobody(h); c.zones[0]![0] = guests; return c; }, fits = (onSiteSpaces * guestsPerCar) / carShare;
    expect(lotsFull([], 0)).toBe(0);
    // Before anybody has come there are the few of those who work here.
    const cars = new ParkedCars(stalls, new MeshBasicMaterial()); expect(cars.parked(0)).toBe(Math.round(stalls.length * PARKED.few)); expect(cars.parked(0)).toBeGreaterThan(50); expect(cars.parked(1)).toBe(stalls.length);
    expect(lotsFull([hour(0, fits / 4), hour(1, fits / 2)], 2)).toBeCloseTo(0.5, 9); expect(lotsFull([hour(0, fits / 4), hour(1, fits / 2)], 1.5)).toBeCloseTo(0.375, 9);
    expect(lotsFull([hour(0, fits * 2)], 1)).toBe(1); expect(lotsFull([hour(0, fits), nobody(1)], 2)).toBe(0);
  });
  it('are drawn only where they are in view, in three draw calls at most, and plain from far off and on Low', () => {
    const cars = new ParkedCars(stalls, new MeshBasicMaterial()), screen = { width: 1366, height: 820 }, at = (x: number, z: number, height: number) => seenBy({ x, z, height, turn: 2 }, screen, s), drawn = () => cars.meshes.reduce((n, m) => n + (m.visible ? m.count : 0), 0), corners = () => cars.meshes.map((m) => m.geometry.drawRange.count);
    expect(cars.meshes).toHaveLength(3);
    cars.show(at(0, 0, 54), 1, true); expect(drawn()).toBe(0);
    cars.show(at(gate[0], gate[1], 100), 1, true); const near = drawn(); expect(near).toBeGreaterThan(50); expect(near).toBeLessThan(stalls.length / 2);
    expect(corners()).toEqual([Infinity, Infinity, Infinity]);
    cars.show(at(gate[0], gate[1], 900), 1, true); expect(drawn()).toBe(stalls.length);
    const plain = corners(); expect(plain.every((n) => n < 130)).toBe(true);
    cars.show(at(gate[0], gate[1], 900), 0.5, true); expect(drawn()).toBe(cars.parked(0.5));
    cars.show(at(gate[0], gate[1], 100), 1, false); corners().forEach((n, i) => expect(n).toBeLessThan(plain[i]!));
    for (const kind of ['car', 'pickup', 'bus'] as const) expect(parkedShape(kind).model.triangles).toBeLessThan(75);
  });
});

describe('the lamps on the walks', () => {
  /** The grounds as the page lays them out, with the lamps that come last. */
  const laid = (worn: boolean) => {
    const walks = new Walks(map, plainGrade), things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, plainGrade));
    standIn(walks.ground, things);
    const fill = plantMidway(map, walks, things, fillMidway(map, walks, things, worn), worn), ways = JSON.stringify(walks.links), lamps = walkLamps(map, walks, fill, worn);
    return { walks, fill, lamps, still: JSON.stringify(walks.links) === ways };
  };
  const today = laid(false), old = laid(true), far = (p: readonly number[], list: readonly (readonly number[])[]): number => Math.min(...list.map((q) => Math.hypot(q[0]! - p[0]!, q[1]! - p[1]!)));
  const spots = (only: (p: readonly number[]) => boolean): [number, number][] => lampWays(map, today.fill).flatMap(({ line }) => spread(line, Math.ceil(lengthOf(line) / 3)).map((s): [number, number] => [s.at[0], s.at[1]])).filter(only);

  it('light the walks of the midway and the way in from the gate, which the older lamps left dark', () => {
    // By the gate the food stands take the place of a lamp or two, and have lights of their own.
    const { reach } = STYLE.lamps.walks, before = [...furnitureOf(map).lamps, ...today.fill.poles.slice(0, today.fill.held)], now = [...before, ...today.lamps.lit], plaza = (p: readonly number[]): boolean => Math.hypot(p[0]! - gate[0], p[1]! - gate[1]) < 90;
    for (const [name, where, most, least] of [['midway', (p: readonly number[]) => !plaza(p), 0.5, 0.7], ['gate', plaza, 0.65, 0.8]] as const) {
      const all = spots(where), lit = (list: readonly (readonly number[])[]): number => all.filter((p) => far(p, list) < reach * 0.7).length / all.length;
      expect(all.length, name).toBeGreaterThan(40); expect(lit(before), name).toBeLessThan(most); expect(lit(now), name).toBeGreaterThan(least);
    }
  });
  it('stand where nobody walks, apart from each other, so that the dark between their pools stays', () => {
    const { lit } = today.lamps;
    expect(today.still).toBe(true); expect(lit.length).toBeGreaterThan(60); expect(lit.length).toBeLessThan(320);
    lit.forEach((p, i) => { if (i) expect(far(p, lit.slice(0, i))).toBeGreaterThanOrEqual(STYLE.lamps.walks.apart); });
    today.walks.links.forEach((list, i) => list.forEach((l) => { const a = today.walks.knots[i]!, b = today.walks.knots[l.to]!; if (l.to > i) for (const p of lit) if (Math.hypot(p[0] - a.x, p[1] - a.z) < 30) expect(nearestOn(p, [[a.x, a.z], [b.x, b.z]]).distance).toBeGreaterThan(0.5); }));
    expect(today.walks.ground.roomAt(...lit[0]!)).toBeLessThanOrEqual(0.5);
  });
  it('are out in part at the run-down fair, and all lit at today\'s', () => { expect(today.lamps.out).toEqual([]); expect(old.lamps.out.length).toBeGreaterThan(old.lamps.lit.length * 0.3); for (const p of old.lamps.out) expect(far(p, old.lamps.lit)).toBeGreaterThan(5); });
});
