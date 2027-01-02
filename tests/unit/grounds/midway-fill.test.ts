import { createHash } from 'node:crypto';
import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Crowd } from '../../../src/crowd/crowd.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { FURNISH, furnish, standIn } from '../../../src/grounds/furnish.ts';
import { addLights, lightField } from '../../../src/grounds/ground.ts';
import type { Light } from '../../../src/grounds/ground.ts';
import { furnitureOf } from '../../../src/grounds/layout.ts';
import main from '../../../src/grounds/main.ts?raw';
import type { Point } from '../../../src/grounds/map.ts';
import { drawFillFine, drawFillPlain, fillLights, fillTrees, pathLayer } from '../../../src/grounds/midway-fill-draw.ts';
import { FILL, filledAreas, pathsOf, plantMidway, rideGround } from '../../../src/grounds/midway-fill.ts';
import type { Disc, Fill } from '../../../src/grounds/midway-fill.ts';
import { MIDWAY, fillMidway, railsOf } from '../../../src/grounds/midway.ts';
import { Movers } from '../../../src/grounds/movers.ts';
import { MOTION, STYLE } from '../../../src/grounds/style.ts';
import { targetsOf } from '../../../src/grounds/press.ts';
import { inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { gradesOn } from '../../../src/grounds/stands.ts';
import { lotsWorn } from '../../../src/grounds/wear.ts';
import worldCode from '../../../src/grounds/world.ts?raw';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, nearestThing, spotAt } from '../crowd/grounds.ts';

type Start = 'rundown' | 'today';
/** The least walk that is left round the scenery, in metres: two parties can pass there. */
const WALK = 4;
/** A fair with its midway filled as the page does it, and the network as it was before. */
function fairAt(start: Start, seed = 1) {
  const day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), worn = start === 'rundown', gradeOf = gradesOn(day.lots.onLot), walks = new Walks(map, gradeOf), things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, gradeOf));
  standIn(walks.ground, things);
  const booths = fillMidway(map, walks, things, worn), before = walks.links.map((l) => [...l]), far = new Map(walks.places.map((p) => [p.id, [...walks.farTo(p.knot)]])), fill = plantMidway(map, walks, things, booths, worn);
  return { worn, walks, things, booths, before, far, fill, gradeOf, discs: discsOf(fill) };
}
/** All that the crowd walks round, with the group it is in. */
const discsOf = ({ tents, trees, grass, tables, cool }: Fill): (Disc & { group: number })[] => [...tables.map((t) => ({ ...t, r: FILL.rooms.table })), ...cool.map((t) => ({ ...t, r: FILL.rooms.cool })), ...tents.map((t) => ({ ...t, r: FILL.rooms.tent })), ...trees.map((t) => ({ ...t, r: FILL.rooms.tree })), ...grass];
const today = fairAt('today'), run = fairAt('rundown'), both = [today, run], far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const groups = (f: typeof today): number => new Set(f.discs.map((d) => d.group)).size;

const areas = filledAreas(map);

describe('the scenery between the rides', () => {
  it('leaves a walk of four metres round every group: to the rides, the stalls, the booths, the furniture and the next group', () => {
    for (const { discs, booths, things } of both) for (const d of discs) {
      expect(nearestThing(d.x, d.z).far).toBe(2);
      for (const [i, r] of rideGround(map).entries()) if (furnitureOf(map).rides[i]!.kind !== 'funhouse') expect(far([d.x, d.z], [r.x, r.z]) - d.r - r.r).toBeGreaterThan(WALK);
      for (const b of booths) expect(far([d.x, d.z], [b.x, b.z]) - d.r - 1.4).toBeGreaterThan(WALK);
      for (const q of discs) if (q.group !== d.group) expect(far([d.x, d.z], [q.x, q.z]) - d.r - q.r).toBeGreaterThan(WALK);
      for (const k of Object.keys(things) as (keyof typeof things)[]) if (FURNISH.kinds[k].solid) for (const t of things[k]) expect(far([d.x, d.z], [t.x, t.z]) - d.r - FURNISH.kinds[k].room, k).toBeGreaterThan(WALK);
      // And to all that the map itself has, such as fences, stands and stalls: nothing solid within the walk on any side.
      for (let a = 0; a < 6.28; a += 0.4) for (const more of [1.5, 2.5, 3.7]) { const x = d.x + Math.sin(a) * (d.r + more), z = d.z + Math.cos(a) * (d.r + more); expect(nearestThing(x, z).far).toBeGreaterThan(0); }
    }
  });
  it('stands in no way, line, opening, door or kept spot', () => {
    for (const { discs, walks, fill } of both) for (const d of discs) {
      const at: Point = [d.x, d.z];
      expect(areas.some((a) => inside(at, a.polygon))).toBe(true);
      // The brick of the food street is the parade's way.
      expect(nearestOn(at, map.foodSpine.line).distance).toBeGreaterThan(d.r + STYLE.widths.brick / 2 + STYLE.widths.band);
      for (const w of map.walkways) expect(nearestOn(at, w.line).distance).toBeGreaterThan(d.r + (w.width ?? 9) / 2);
      for (const p of fill.paths) expect(nearestOn(at, p).distance).toBeGreaterThan(d.r + FILL.paths.wide / 2);
      for (const p of walks.places) { const k = walks.knots[p.knot]!; if (p.late || far([k.x, k.z], at) > 90) continue; expect(nearestOn(at, [[k.x, k.z], [p.at.x, p.at.z]]).distance, p.id).toBeGreaterThan(d.r + 1); for (const s of p.slots) expect(far([s.x, s.z], at), p.id).toBeGreaterThan(d.r + 1.5); }
      for (const { out, knot } of railsOf(walks)) { const to = walks.knots[knot]!; expect(nearestOn(at, [[out.x, out.z], [to.x, to.z]]).distance).toBeGreaterThan(d.r + 1); }
      walks.links.forEach((list, i) => { const a = walks.knots[i]!; if (far([a.x, a.z], at) < 50) for (const l of list) { const b = walks.knots[l.to]!; expect(nearestOn(at, [[a.x, a.z], [b.x, b.z]]).distance).toBeGreaterThan(d.r + l.room + CROWD.ground.body); } });
    }
  });
  it('is solid ground to the crowd, poles and all', () => {
    for (const { discs, walks, fill } of both) { for (const d of discs) for (let a = 0; a < 6.28; a += 0.7) expect(walks.ground.roomAt(d.x + Math.sin(a) * d.r * 0.85, d.z + Math.cos(a) * d.r * 0.85)).toBeLessThan(CROWD.ground.body); for (const p of fill.poles.slice(0, fill.held)) expect(discs.some((d) => far([d.x, d.z], p) < d.r)).toBe(true); }
  });
  it('leaves every ride, stall, stand and hall within reach of every gate, by a way hardly longer than before', () => {
    for (const { walks, far: old } of both) for (const p of walks.places.filter((q) => !q.late)) { const now = walks.farTo(p.knot), was = old.get(p.id)!; for (const door of walks.doors) { const k = door.knots[0]!; expect(Number.isFinite(now[k]), p.id).toBe(true); expect(now[k]!, `${p.id} from ${door.id}`).toBeLessThan(was[k]! + 90); } }
  });
  it('moves no knot and no place. Ways of the loose net go or get narrower, and new ones run along the paths, to the seats and over clear ground', () => {
    const plain = new Walks(map, today.gradeOf);
    expect(today.walks.knots.slice(0, plain.knots.length)).toEqual(plain.knots); expect(today.walks.places.slice(0, plain.places.length)).toEqual(plain.places);
    // All the new places are seats, each at the end of a way of its own that leads nowhere else. All other new knots are on a path.
    expect(today.walks.places.length).toBeGreaterThan(plain.places.length + 50);
    for (const { walks, before } of both) for (const p of walks.places) { expect(p.knot >= before.length, p.id).toBe(p.late !== undefined); expect(walks.through(p.knot), p.id).toBe(p.knot < walks.own); if (p.late) { expect(p.kind).toBe('shade'); expect(walks.links[p.knot]).toHaveLength(1); } }
    for (const { walks, before, fill } of both) { const seats = new Set(walks.places.flatMap((p) => (p.late ? [p.knot] : []))), paved = walks.knots.slice(before.length).filter((_, i) => !seats.has(before.length + i)); expect(paved.length).toBeGreaterThan(fill.paths.length / 2); for (const k of paved) expect(Math.min(...fill.paths.map((p) => nearestOn([k.x, k.z], p).distance))).toBeLessThan(0.01); }
    for (const { walks, before } of both) walks.links.slice(0, before.length).forEach((list, i) => { for (const l of list.filter((q) => q.to < before.length)) { const was = before[i]!.find((q) => q.to === l.to); if (!was || l.room < Math.min(was.room, CROWD.ground.beside)) { const a = walks.knots[i]!, b = walks.knots[l.to]!; expect(l.long).toBeLessThanOrEqual(CROWD.ground.cross); expect(walks.ground.roomAlong([a.x, a.z], [b.x, b.z])).toBeGreaterThan(0); continue; } expect(l.room).toBeLessThanOrEqual(was.room); expect(l.room).toBeGreaterThanOrEqual(Math.min(was.room, CROWD.ground.beside)); expect(walks.links[l.to]!.some((q) => q.to === i && Math.abs(q.room - l.room) < 1e-6)).toBe(true); } });
    for (const { walks } of both) { expect(walks.links.flat().length).toBeGreaterThan(today.before.flat().length * 0.75); for (const r of railsOf(walks)) expect(walks.links[r.knot]!.length).toBeGreaterThan(0); }
  });
  it('gives way only where nobody is cut off', () => {
    const walks = new Walks(map), at = walks.places.find((p) => p.kind === 'ride')!, k = walks.knots[at.knot]!, kept = walks.links.map((l) => [...l]);
    expect(walks.giveWay([{ x: k.x, z: k.z, r: 3 }])).toBe(false); expect(walks.links).toEqual(kept);
    // A ring of round things with nothing but a hole in it shuts in whoever is inside.
    const [x, z] = spotAt(236, 20), ring = Array.from({ length: 24 }, (_, i) => ({ x: x + Math.sin(i * 0.2618) * 26, z: z + Math.cos(i * 0.2618) * 26, r: 3.6 }));
    expect(walks.giveWay(ring)).toBe(false); expect(walks.links).toEqual(kept);
  });
  it('is the same every time the same fair is opened', () => { expect(fairAt('today').fill).toEqual(today.fill); expect(pathsOf(map)).toEqual(today.fill.paths); });
  it('fills every ride area at today\'s fair, and has about half at the run-down one', () => {
    for (const [id, least] of [['midway-main', 60], ['midway-small', 7], ['little-acorn-land', 20], ['food-spine', 50], ['main-gate', 8]] as const) expect(today.discs.filter((d) => inside([d.x, d.z], areas.find((a) => a.id === id)!.polygon)).length, id).toBeGreaterThan(least);
    expect(today.fill.tents.length).toBeGreaterThan(50); expect(run.fill.tents.length).toBeGreaterThan(15); expect(run.fill.tents.length).toBeLessThan(today.fill.tents.length * 0.6); expect(groups(today)).toBeGreaterThan(60);
    // It is 0.59 to 0.64 by the seed of the fair without the ways to the halls, and 0.63 to 0.65 with them.
    expect(groups(run)).toBeGreaterThan(groups(today) * 0.4); expect(groups(run)).toBeLessThan(groups(today) * 0.66);
    expect(run.fill.hung.spans.length).toBeLessThan(today.fill.hung.spans.length * 0.6); expect(run.fill.hung.spans.length).toBeGreaterThan(5); expect(run.fill.hung.dark.size).toBeGreaterThan(0); expect(today.fill.hung.dark.size).toBe(0);
  });
  it('has nothing to press, to search for or to visit', () => {
    const targets = targetsOf(map, today.gradeOf, []);
    for (const t of today.fill.tents) expect(targets.some((q) => inside([t.x, t.z], q.ring))).toBe(false);
    expect(main).toContain('const targets = targetsOf(map, gradeOf,'); expect(main).toContain('fill = plantMidway(map, walks, things, booths, worn);\n  world.dress(fill, ');
  });
});

describe('the lawns', () => {
  /** Whether a spot is on grass, with or without a kerb. */
  const green = (f: typeof today, [x, z]: Point, more = 0): boolean => [...f.fill.grass, ...f.fill.open].some((d) => Math.hypot(d.x - x, d.z - z) < d.r + more);
  it('take most of the bare paving that no path, line, stall or ride needs', () => {
    const rides = rideGround(map);
    for (const [f, least] of [[today, 0.5], [run, 0.25]] as const) {
      let bare = 0, grown = 0;
      for (const a of map.rideAreas) { const xs = a.polygon.map((p) => p[0]), zs = a.polygon.map((p) => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 2) for (let z = Math.min(...zs); z < Math.max(...zs); z += 2) {
        const at: Point = [x, z];
        // What is left after the walks: four metres round whatever stands, and the paths.
        if (!inside(at, a.polygon) || nearestThing(x, z).far < 2 || rides.some((r) => far(at, [r.x, r.z]) < r.r + 4) || f.fill.paths.some((p) => nearestOn(at, p).distance < FILL.paths.wide / 2 + 1) || [...f.fill.tents, ...f.fill.trees, ...f.fill.tables, ...f.fill.cool].some((t) => far(at, [t.x, t.z]) < 6) || f.walks.places.some((p) => !p.late && p.slots.some((s) => Math.abs(s.x - x) < 3 && Math.abs(s.z - z) < 3))) continue;
        bare++; if (green(f, at)) grown++;
      } }
      expect(bare).toBeGreaterThan(2000); expect(grown / bare).toBeGreaterThan(least);
    }
  });
  it('are larger than a round, and have a few trees', () => {
    const sizes = new Map<number, number>(); for (const d of today.fill.grass) sizes.set(d.group, (sizes.get(d.group) ?? 0) + 1);
    expect([...sizes.values()].filter((n) => n >= 3).length).toBeGreaterThan(7); expect(Math.max(...today.fill.grass.map((d) => d.r))).toBeGreaterThan(6);
    const trees = fillTrees(today.fill, false); for (const g of sizes.keys()) expect(trees.some((t) => today.fill.grass.some((d) => d.group === g && far([t.x, t.z], [d.x, d.z]) < d.r))).toBe(true);
    expect(trees.length).toBeLessThan(200);
  });
  it('without a kerb lie clear of the paths, the walkways, the lines and the doors', () => {
    for (const { fill, walks } of both) for (const d of fill.open) {
      const at: Point = [d.x, d.z];
      for (const p of fill.paths) expect(nearestOn(at, p).distance).toBeGreaterThan(d.r + FILL.paths.wide / 2);
      for (const w of map.walkways) expect(nearestOn(at, w.line).distance).toBeGreaterThan(d.r + (w.width ?? 9) / 2);
      for (const p of walks.places) if (!p.late) for (const s of p.slots) if (far([s.x, s.z], at) <= d.r) expect.fail(`${p.id} at ${at}`);
    }
  });
  it('are dry and patchy at the run-down fair, and about half as many', () => {
    const many = (f: typeof today): number => new Set(f.fill.grass.map((d) => d.group)).size; expect(many(run)).toBeLessThan(many(today) * 0.76); expect(many(run)).toBeGreaterThan(many(today) * 0.35);
    const draw = (f: typeof today) => { const p = newParts(); drawFillPlain(p, f.fill, f.worn); return p.solid.colors; }, tidy = draw(today), worn = draw(run);
    expect(worn).toContain(FILL.colors.dry); for (const c of FILL.colors.bare) { expect(worn).toContain(c); expect(tidy).not.toContain(c); } for (const c of FILL.colors.grass) { expect(tidy).toContain(c); expect(worn).not.toContain(c); }
  });
});

describe('the food street', () => {
  const { polygon, line } = map.foodSpine, on = <T extends { x: number; z: number }>(list: readonly T[]): T[] => list.filter((d) => inside([d.x, d.z], polygon)), lawns = (f: typeof today): number => new Set(on(f.fill.grass).map((d) => d.group)).size;
  it('has lawns, trees and tables on both sides of its brick, and about half as much of it at the run-down fair', () => {
    for (const side of [-1, 1]) { const here = [...on(today.fill.grass), ...on(today.fill.open)].filter((d) => { const { at, along } = nearestOn([d.x, d.z], line); return Math.sign((d.x - at[0]) * along[1] - (d.z - at[1]) * along[0]) === side; }); expect(new Set(here.map((d) => d.group)).size).toBeGreaterThan(12); }
    expect(lawns(today)).toBeGreaterThan(12); expect(on(today.fill.tables).length).toBeGreaterThan(16); expect(on(fillTrees(today.fill, false)).length).toBeGreaterThan(15);
    expect(lawns(run)).toBeGreaterThan(lawns(today) * 0.35); expect(lawns(run)).toBeLessThan(lawns(today) * 0.65); expect(on(run.fill.tables).length).toBeLessThan(on(today.fill.tables).length * 0.6);
  });
  it('has no game tents and no cooling spot, which a plan puts in the ride areas', () => { for (const f of both) { expect(on(f.fill.tents)).toEqual([]); expect(on(f.fill.cool)).toEqual([]); } });
  it('keeps all its grass off the brick, with a kerb or without', () => { for (const f of both) for (const d of on([...f.fill.grass, ...f.fill.open])) expect(nearestOn([d.x, d.z], line).distance - d.r).toBeGreaterThan(STYLE.widths.brick / 2 + STYLE.widths.band); });
  it('has no way in to a group of tables that leads through one of them, also where the middle of the group is out of reach', () => {
    // Every group of today's map can be reached by its middle. Here the net refuses that, and every other way in too, so that all that are thought of can be looked at.
    const f = fairAt('today'), walks = new Walks(map, f.gradeOf), things = furnish(map, walks, CROWD.ground.body, false, lotsWorn(map, f.gradeOf)), asked: { id: string; line: Point[]; outside: boolean }[] = [];
    standIn(walks.ground, things);
    const booths = fillMidway(map, walks, things, false), first = new Set<string>();
    walks.sit = (id, at, slots) => { for (const s of slots) for (const way of s.ways!) asked.push({ id, line: [[at.x, at.z], ...way], outside: first.has(id) }); first.add(id); return false; };
    const fill = plantMidway(map, walks, things, booths, false); let looked = 0;
    for (const { id, line, outside } of asked) if (outside && id.startsWith('picnic')) for (const t of fill.tables.filter((q) => `picnic-${q.group}` === id)) { looked++; expect(nearestOn([t.x, t.z], line.slice(0, 2)).distance, id).toBeGreaterThan(FILL.rooms.table - 1e-6); }
    expect(looked).toBeGreaterThan(50);
  });
  it('has more than a hundred seats, and a light on its lawns', () => {
    expect(today.walks.places.filter((p) => p.late).flatMap((p) => on(p.slots)).length).toBeGreaterThan(100);
    expect(today.fill.poles.filter((p) => inside(p, polygon)).length).toBeGreaterThan(20);
  });
  it('has no tree that reaches the chairs over it', () => { const lift = map.landmarks.find((l) => l.line)!.line!; for (const f of both) for (const t of fillTrees(f.fill, f.worn)) if (nearestOn([t.x, t.z], lift).distance < 6) expect((t.y ?? 0) + 7 * t.scale!).toBeLessThan(STYLE.lift.height - 0.7 - STYLE.lift.seat); });
});

describe('the seats for guests', () => {
  const late = (f: typeof today) => f.walks.places.filter((p) => p.late);
  it('are each on a bench or at a table that is drawn, and nobody has the same one', () => {
    for (const f of both) {
      const all = late(f).flatMap((p) => p.slots); expect(all.length).toBeGreaterThan(f.worn ? 250 : 450);
      for (const s of all) {
        expect(s.seat).toBeCloseTo(FILL.seat.high);
        // Half a metre to either side of the middle of a bench, or on one of the two benches of a table.
        const on = (t: { x: number; z: number; turn: number }): [number, number] => { const c = Math.cos(t.turn), k = Math.sin(t.turn); return [Math.abs((s.x - t.x) * c - (s.z - t.z) * k), Math.abs((s.x - t.x) * k + (s.z - t.z) * c)]; };
        expect(f.fill.benches.some((b) => { const [u, v] = on(b); return u < 0.7 && v < 0.05; }) || f.fill.tables.some((t) => { const [u, v] = on(t); return u < 0.7 && Math.abs(v - 0.82) < 0.05; })).toBe(true);
      }
      all.forEach((s, i) => { for (const q of all.slice(i + 1)) expect(far([s.x, s.z], [q.x, q.z])).toBeGreaterThan(0.8); });
      // Every table and every cooling spot has somebody who can come to it.
      for (const t of f.fill.tables) expect(late(f).some((p) => p.id === `picnic-${t.group}`)).toBe(true);
      for (const c of f.fill.cool) expect(late(f).some((p) => p.id === `cool-${c.zone}-${c.nth}`)).toBe(true);
    }
  });
  it('have a way to them, either way about, that leads through no table, bench or tent', () => {
    for (const f of both) for (const p of late(f)) for (const s of p.slots) for (const way of s.ways!) {
      const solid = [...f.fill.tables.map((t) => ({ ...t, r: 1.2 })), ...f.fill.tents.map((t) => ({ ...t, r: 3.8 })), ...f.fill.trees.map((t) => ({ ...t, r: 2 })), ...f.fill.cool.map((c) => ({ ...c, r: 2.5 })), ...f.fill.grass.map((g) => ({ ...g, r: g.r }))].filter((d) => far([d.x, d.z], [s.x, s.z]) < d.r + 14);
      way.forEach((at, k) => {
        const from = k ? way[k - 1]! : [p.at.x, p.at.z] as Point; expect(far(from, at)).toBeLessThan(7);
        for (const d of solid) expect(nearestOn([d.x, d.z], [from, at]).distance, `${p.id} ${k}`).toBeGreaterThan(d.r + 0.05);
      });
      expect(far(way.at(-1)!, [s.x, s.z])).toBeLessThan(2.4);
    }
  });
  it('are taken by guests on a dry evening, who sit only where a seat is, and by nobody in the rain', () => {
    const sat = (seed: number, day: number): { most: number; kinds: Set<string>; sky: string | null | undefined } => {
      const days = new DayController({ ...DEFAULT_SETTINGS, seed, start: 'today' }), H = DAY.secondsPerHour, crowd = new Crowd(today.walks, 6000, seed), [x, z] = spotAt(240, 60), view: Seen = { x, z, heading: 0.49, across: 300, along: 300, height: 160 }, kinds = new Set<string>(); let most = 0;
      days.open(day); for (let h = 0; h < 10; h++) days.goTo(h + 1);
      for (let t = 9 * H; t < 10 * H; t += 0.5) {
        crowd.advance(t / H, days.crowds.slice(0, 10), view);
        const { pose, seat, move, count } = crowd.show(view); let n = 0;
        for (let i = 0; i < count; i++) { if (seat[i]! < 0.3) continue; const p = crowd.parties.find((q) => q.folk.includes(move[i * 4 + 3]!))!; if (!p.place?.late) continue; n++; kinds.add(p.place.id.split('-')[0]!); expect(p.place.slots.some((s) => far([s.x, s.z], [pose[i * 4]!, pose[i * 4 + 1]!]) < 0.9)).toBe(true); }
        most = Math.max(most, n);
      }
      return { most, kinds, sky: days.crowds[9]!.sky };
    };
    const dry = sat(7, 3), wet = sat(3, 3);
    expect(dry.sky).not.toBe('rain'); expect(dry.most).toBeGreaterThan(60); expect(dry.kinds).toEqual(new Set(['picnic', 'lawn', 'cool']));
    expect(wet.sky).toBe('rain'); expect(wet.most).toBe(0);
  }, 120_000);
});

describe('the paved paths', () => {
  it('join all the rides of an area, from fence to fence, and run through none', () => {
    const rides = rideGround(map), paths = pathsOf(map);
    for (const area of map.rideAreas) {
      const mine = rides.filter((r) => inside([r.x, r.z], area.polygon)), ends = paths.map((p) => p.map((e) => mine.findIndex((r) => Math.abs(far(e, [r.x, r.z]) - r.r) < 0.6))).filter(([a, b]) => a! >= 0 && b! >= 0), got = new Set([0]);
      for (let n = 0; n < mine.length; n++) for (const [a, b] of ends) if (got.has(a!) || got.has(b!)) { got.add(a!); got.add(b!); }
      expect(got.size, area.id).toBe(mine.length);
    }
    for (const p of paths) for (const r of rides) expect(nearestOn([r.x, r.z], p).distance).toBeGreaterThan(r.r - 0.6);
  });
});

describe('a played hour', () => {
  /** The simulation's own numbers of six hours of day 3, as they were before there was a fence. */
  const SIM: Record<string, string> = { 'today 1': '2bf1cb35a7e8c192', 'today 6': 'b696eef42895d570', 'today 9': 'a46b8ef1285b1a06', 'rundown 1': '5f9a16e6c8dea976', 'rundown 6': '483848f37090dca8', 'rundown 9': '5f56001ca368794e' };
  // The last number is the hour from opening: 4 is the afternoon, 10 a busy evening.
  it.each([['today', 1, 236, 90, 4], ['today', 6, 220, 220, 4], ['today', 9, -130, 545, 4], ['today', 2, 240, 20, 10], ['rundown', 1, 236, 90, 4], ['rundown', 6, 100, -100, 4], ['rundown', 9, 230, 30, 10]] as const)('has nobody walk through a tent, a planter or a bed: %s, seed %i, round %i, %i, hour %i', (start, seed, east, south, hour) => {
    const [x, z] = spotAt(east, south);
    // A table is round for the crowd with some room to step out from its benches. Its own corners are nearer.
    const { walks, fill, discs } = start === 'today' ? today : run, day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), H = DAY.secondsPerHour, crowd = new Crowd(walks, 6000, seed), view: Seen = { x, z, heading: 0.49, across: 300, along: 300, height: 160 };
    day.open(3); for (let h = 0; h < 6; h++) day.goTo(h + 1);
    if (SIM[`${start} ${seed}`]) expect(createHash('sha256').update(JSON.stringify(day.crowds)).digest('hex').slice(0, 16)).toBe(SIM[`${start} ${seed}`]);
    for (let h = 6; h < hour + 1; h++) day.goTo(h + 1);
    const near = discs.filter((d) => far([d.x, d.z], [x, z]) < 230).map((d) => (d.r === FILL.rooms.table ? { ...d, r: 1.45 } : d)), tents = fill.tents.filter((d) => far([d.x, d.z], [x, z]) < 230);
    const coolAt = new Map(fill.cool.map((c) => [c.group, `cool-${c.zone}-${c.nth}`]));
    let seen = 0, close = 0, hit = 0;
    for (let t = hour * H; t < (hour + 1) * H; t += 0.5) {
      crowd.advance(t / H, day.crowds.slice(0, hour + 1), view);
      const { pose, move, count } = crowd.show(view), resting = new Map(crowd.parties.flatMap((p) => (p.place?.late && p.doing === 'stay' ? p.folk.map((f) => [f, p.place!.id] as const) : [])));
      for (let i = 0; i < count; i++) {
        const u = pose[i * 4]!, v = pose[i * 4 + 1]!, at = resting.get(move[i * 4 + 3]!); seen++;
        // Whoever sits at a table or a cooling spot, or is on the way to the seat, is inside that one and in nothing else.
        for (const d of near) { if (at && (at === `picnic-${d.group}` || at === coolAt.get(d.group))) continue; const off = Math.hypot(u - d.x, v - d.z) - d.r; if (off < 6) close++; if (off < -0.1) hit++; }
        for (const d of tents) { const c = Math.cos(d.turn), s = Math.sin(d.turn); if (Math.max(Math.abs((u - d.x) * c - (v - d.z) * s), Math.abs((u - d.x) * s + (v - d.z) * c)) < 2.7) hit++; }
      }
    }
    // By the seed one guest in the crowd of an hour is now and then pushed over the edge of a bed for a step or two.
    expect(seen).toBeGreaterThan(20000); expect(hit / seen).toBeLessThan(0.00001);
    // People still go by on the walks between the groups.
    expect(close / seen).toBeGreaterThan(0.01);
  }, 120_000);
});

describe('what it costs and when it is shown', () => {
  const drawn = ({ fill, worn }: typeof today) => { const plain = newParts(), fine = newParts(); drawFillPlain(plain, fill, worn); drawFillFine(fine, fill, worn); return { plain, fine, trees: fillTrees(fill, worn), path: pathLayer(fill, worn).model }; };
  it('stays inside the budget, in five draw calls: the last two are the grass on the lawns with a kerb and the names on the tents', () => {
    for (const f of both) { const { plain, fine, trees, path } = drawn(f); expect(fine.glass.triangles + fine.signs.triangles + fine.cover.triangles).toBe(0); expect(plain.solid.triangles + fine.solid.triangles + fine.glow.triangles + path.triangles + trees.length * 100).toBeLessThan(175_000); expect(plain.solid.triangles).toBeLessThan(60_000); }
    const dress = worldCode.slice(worldCode.indexOf('  dress('), worldCode.indexOf('  /** Puts in what waits')); expect(dress.match(/new Mesh\(|this\.copy\(|this\.add\(|this\.names\(/g)).toHaveLength(5);
  });
  it('shows at low what the crowd walks round, and the rest from medium up', () => {
    const level = worldCode.slice(worldCode.indexOf('  private level()'), worldCode.indexOf('  /** Turns one of the switches'));
    expect(level).toContain('this.fill.ground.visible = detail > 0;'); expect(worldCode).not.toContain('fill.lawns.visible'); expect(level).toContain('setDrawRange(0, detail > 1 ? Infinity : detail ? this.fill.medium : this.fill.large)'); expect(worldCode).toContain('kitGeometry(plain, fine, high)'); expect(worldCode).toContain('large: plain.solid.triangles * 3');
    // Something stands on every round piece of ground in the plain form, and nothing in it is a lamp.
    const { plain } = drawn(today), p = plain.solid.points; for (const d of today.discs) expect(p.some((v, i) => i % 3 === 0 && Math.hypot(v - d.x, p[i + 2]! - d.z) < d.r)).toBe(true);
    expect(plain.glow.triangles).toBe(0);
  });
  it('is bright at today\'s fair, and faded with bulbs out at the run-down one', () => {
    const tidy = drawn(today), worn = drawn({ ...today, worn: true });
    expect(tidy.plain.solid.colors).toContain(FILL.colors.post); expect(worn.plain.solid.colors).not.toContain(FILL.colors.post); expect(worn.fine.glow.triangles).toBeLessThan(tidy.fine.glow.triangles * 0.9); expect(worn.fine.solid.colors).toContain(FURNISH.colors.out); expect(tidy.fine.solid.colors).not.toContain(FURNISH.colors.out);
  });
  it('lights the walks between the rides at night', () => {
    const { frame } = map.bounds, columns = Math.ceil(frame.width / 2), rows = Math.ceil(frame.height / 2), lights = fillLights(today.fill, false), at = (x: number, z: number): number => (Math.floor((z + frame.height / 2) / 2) * columns + Math.floor((x + frame.width / 2) / 2)) * 4, lit = new Uint8Array(columns * rows * 4); addLights(lit, lights, frame, columns, rows);
    for (const t of today.fill.tents) expect(lit[at(t.x + 5, t.z)]!).toBeGreaterThan(20);
    // Added one by one they come out as they do together.
    const few: Light[] = lights.slice(0, 12), whole = lightField(few, frame, columns, rows), own = new Uint8Array(whole.length).map((_, i) => (i % 4 === 3 ? 255 : 0)); addLights(own, few, frame, columns, rows); let most = 0; whole.forEach((v, i) => { most = Math.max(most, Math.abs(v - own[i]!)); }); expect(most).toBeLessThanOrEqual(3);
    expect(MIDWAY.booths.light.reach).toBeGreaterThan(0);
  });
});

describe('the shade of the drop ride', () => {
  it('fades as the car goes up, and is gone well before the top', () => {
    const { rides } = furnitureOf(map), movers = new Movers(map, rides), shade = movers.meshes.at(-1) as InstancedMesh, car = movers.meshes.find((m) => m.count === rides.filter((r) => r.kind === 'tower').length && !m.castShadow)!, m = new Matrix4(), seen = new Set<string>();
    for (let t = 0; t < 30; t += 0.5) { movers.pose(t); car.getMatrixAt(0, m); const high = new Vector3().setFromMatrixPosition(m).y; shade.getMatrixAt(shade.count - rides.filter((r) => r.kind === 'tower').length, m); const dark = m.elements[5]!; expect(dark).toBeCloseTo(Math.max(0, 1 - high / MOTION.shadow.gone)); seen.add(high > MOTION.shadow.gone ? 'gone' : 'there'); }
    expect(seen.size).toBe(2); expect(MOTION.shadow.gone).toBeLessThan(MOTION.drop.high); expect(worldCode).toContain('customDepthMaterial = lowShade(STYLE.marquee.tower.y'); expect(STYLE.marquee.tower.y).toBeGreaterThan(36);
  });
});
