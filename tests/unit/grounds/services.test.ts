import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { boothsOf, dropOffOf, fencesOf, servicesOf, standsOf, takenGround, trolleyRoute, wayOut, withPlots } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { onLoop } from '../../../src/grounds/motion.ts';
import { placesOf, searchPlaces } from '../../../src/grounds/places.ts';
import { drawServices, serviceMarks } from '../../../src/grounds/services.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const bare = sceneMap(readMap(data)), map = withPlots(bare), services = servicesOf(map);

describe('guest services', () => {
  it('places everything the map lists, indoors or in a hut of its own', () => {
    expect(services.map((s) => s.id)).toEqual(map.guestServices.map((s) => s.id));
    for (const s of services) expect(s.indoors, s.id).toBe(s.building !== undefined);
  });
  it('keeps each hut off the walkways, the buildings, the stands, the booths and the other huts, near its spot on the map', () => {
    const huts = services.filter((s) => !s.indoors), r = STYLE.services.room / 2, stands = [...map.foodLots.flatMap((f) => standsOf(f, map)), ...map.merchandise.flatMap((f) => boothsOf(f, map))];
    expect(huts.length).toBeGreaterThan(15);
    huts.forEach((h, i) => {
      expect(Math.min(...map.walkways.map((w) => nearestOn(h.at, w.line).distance)), h.id).toBeGreaterThanOrEqual(STYLE.widths.path / 2 + r);
      expect(map.buildings.some((b) => inside(h.at, b.polygon) || nearestOn(h.at, closed(b.polygon)).distance < r), h.id).toBe(false);
      for (const s of stands) expect(Math.hypot(s.x - h.at[0], s.z - h.at[1]), h.id).toBeGreaterThan(r);
      for (const q of huts.slice(i + 1)) expect(Math.hypot(q.at[0] - h.at[0], q.at[1] - h.at[1]), h.id).toBeGreaterThan(r * 2 - 0.01);
      const from = map.guestServices.find((g) => g.id === h.id)!.at;
      expect(Math.hypot(from[0] - h.at[0], from[1] - h.at[1]), h.id).toBeLessThan(30);
    });
  });
  it('draws a hut for every kind', () => {
    for (const s of services.filter((q) => !q.indoors)) { const p = newParts(); drawServices(p, map, [s]); expect(p.solid.triangles, s.kind).toBeGreaterThan(20); }
  });
  it('marks each one with its name, and the bus stop and the tractor\'s stop', () => {
    const marks = serviceMarks(map, services, () => 10);
    expect(marks.length).toBe(services.length + 2);
    expect(marks.every((m) => m.name !== '')).toBe(true);
  });
  it('lets each be found, and tells two with the same name apart', () => {
    const places = placesOf(map), found = searchPlaces(places, 'restrooms', 40).filter((p) => p.kind.startsWith('Guest service'));
    for (const s of map.guestServices) expect(places.some((p) => p.name === s.name && p.kind.startsWith('Guest service')), s.id).toBe(true);
    for (const s of services.filter((q) => !q.indoors)) expect(places.some((p) => p.id === s.id), s.id).toBe(true);
    expect(found.length).toBeGreaterThan(12);
    expect(new Set(found.map((p) => p.kind)).size).toBe(found.length);
  });
  it('names two alike huts by the same hall by two different buildings', () => {
    const hut = map.guestServices.find((s) => s.kind === 'restroom' && !s.building)!, twin = { ...hut, id: 'twin' }, two = placesOf({ ...map, guestServices: [...map.guestServices, twin] }).filter((p) => p.name === hut.name && p.kind.includes(', near '));
    expect(two.some((p) => p.id === 'twin')).toBe(true); expect(new Set(two.map((p) => p.kind)).size).toBe(two.length);
  });
});

describe('plots of land', () => {
  it('finds ground for a plot that has no outline, inside the site and clear of everything', () => {
    const missing = bare.parcels.filter((p) => !p.polygon);
    expect(missing.map((p) => p.id)).toEqual(['armory-lot']);
    for (const { id } of missing) {
      const plot = map.parcels.find((p) => p.id === id)!.polygon!, others = [...map.buildings, ...map.water, ...map.rideAreas, ...map.parcels.filter((p) => p.id !== id && p.polygon).map((p) => ({ polygon: p.polygon! })), ...map.parking.flatMap((p) => p.polygons.map((polygon) => ({ polygon })))];
      for (const p of plot) { expect(inside(p, map.bounds.site.polygon)).toBe(true); expect(others.some((o) => inside(p, o.polygon))).toBe(false); }
      for (const o of others) expect(o.polygon.some((p) => inside(p, plot))).toBe(false);
      for (const w of [...map.walkways, ...map.bounds.streets]) for (const p of plot) expect(nearestOn(p, w.line).distance).toBeGreaterThan(8);
    }
  });
  it('leaves the plots that have an outline alone, and fences every plot', () => {
    for (const p of bare.parcels) if (p.polygon) expect(map.parcels.find((q) => q.id === p.id)).toBe(p);
    const { plots } = fencesOf(map);
    for (const p of map.parcels) expect(plots.filter((f) => nearestOn([f.x, f.z], closed(p.polygon!)).distance < 0.5).length, p.id).toBeGreaterThan(10);
  });
});

describe('getting to the gate', () => {
  const gate = map.gates.find((g) => g.main)!, out = wayOut(gate, map);
  it('runs the tractor on the map\'s route, clear of the gate and the buildings, and stops it in front of the gate', () => {
    const route = trolleyRoute(map)!, stop = onLoop(route.line, route.stop), { deep } = STYLE.gate;
    expect(Math.abs(stop.at[0] - gate.at[0])).toBeLessThan(10);
    for (const p of route.line) { if (Math.abs(p[0] - gate.at[0]) < STYLE.gate.span / 2 + 5) expect((p[0] - gate.at[0]) * out[0] + (p[1] - gate.at[1]) * out[1]).toBeGreaterThan(deep / 2 + 3); expect(map.buildings.some((b) => inside(p, b.polygon))).toBe(false); }
  });
  it('puts the bus stop where the shuttle from the lot outside the fence comes in', () => {
    const stop = dropOffOf(map)!;
    expect(stop.id).toBe('history-shuttle-stop-1');
    expect(map.bounds.gatedGrounds.some((g) => inside(stop.at, g.polygon))).toBe(true);
    expect(map.walkways.every((w) => nearestOn(stop.at, w.line).distance > STYLE.widths.path)).toBe(true);
  });
  it('keeps trees and lamps off the route and the stop', () => {
    const taken = takenGround(map), route = trolleyRoute(map)!;
    expect(route.line.some((p) => taken.free(p))).toBe(false);
    expect(taken.free(dropOffOf(map)!.at)).toBe(false);
  });
});
