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
import { FILL, pathsOf, plantMidway, rideGround } from '../../../src/grounds/midway-fill.ts';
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
import { map, nearestThing } from '../crowd/grounds.ts';

type Start = 'rundown' | 'today';
/** A fair with its midway filled as the page does it, and the network as it was before. */
function fairAt(start: Start, seed = 1) {
  const day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), worn = start === 'rundown', gradeOf = gradesOn(day.lots.onLot), walks = new Walks(map, gradeOf), things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, gradeOf));
  standIn(walks.ground, things);
  const booths = fillMidway(map, walks, things, worn), before = walks.links.map((l) => [...l]), far = new Map(walks.places.map((p) => [p.id, [...walks.farTo(p.knot)]])), fill = plantMidway(map, walks, things, booths, worn);
  return { worn, walks, things, booths, before, far, fill, gradeOf, discs: discsOf(fill) };
}
/** All that the crowd walks round, with the group it is in. */
const discsOf = ({ tents, trees, grass }: Fill): (Disc & { group: number })[] => [...tents.map((t) => ({ ...t, r: FILL.rooms.tent })), ...trees.map((t) => ({ ...t, r: FILL.rooms.tree })), ...grass];
const today = fairAt('today'), run = fairAt('rundown'), both = [today, run], far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const groups = (f: typeof today): number => new Set(f.discs.map((d) => d.group)).size;

describe('the scenery between the rides', () => {
  it('leaves a walk of six metres round every group: to the rides, the stalls, the booths, the furniture and the next group', () => {
    for (const { discs, booths, things } of both) for (const d of discs) {
      expect(nearestThing(d.x, d.z).far).toBe(2);
      for (const [i, r] of rideGround(map).entries()) if (furnitureOf(map).rides[i]!.kind !== 'funhouse') expect(far([d.x, d.z], [r.x, r.z]) - d.r - r.r).toBeGreaterThan(6);
      for (const b of booths) expect(far([d.x, d.z], [b.x, b.z]) - d.r - 1.4).toBeGreaterThan(6);
      for (const q of discs) if (q.group !== d.group) expect(far([d.x, d.z], [q.x, q.z]) - d.r - q.r).toBeGreaterThan(6);
      for (const k of Object.keys(things) as (keyof typeof things)[]) if (FURNISH.kinds[k].solid) for (const t of things[k]) expect(far([d.x, d.z], [t.x, t.z]) - d.r - FURNISH.kinds[k].room, k).toBeGreaterThan(6);
      // And to all that the map itself has, such as fences, stands and stalls: nothing solid within the walk on any side.
      for (let a = 0; a < 6.28; a += 0.4) for (const more of [1.5, 3.5, 5.5]) { const x = d.x + Math.sin(a) * (d.r + more), z = d.z + Math.cos(a) * (d.r + more); expect(nearestThing(x, z).far).toBeGreaterThan(0); }
    }
  });
  it('stands in no way, line, opening, door or kept spot', () => {
    for (const { discs, walks, fill } of both) for (const d of discs) {
      const at: Point = [d.x, d.z];
      expect(map.rideAreas.some((a) => inside(at, a.polygon))).toBe(true);
      for (const w of map.walkways) expect(nearestOn(at, w.line).distance).toBeGreaterThan(d.r + (w.width ?? 9) / 2);
      for (const p of fill.paths) expect(nearestOn(at, p).distance).toBeGreaterThan(d.r + FILL.paths.wide / 2);
      for (const p of walks.places) { const k = walks.knots[p.knot]!; if (far([k.x, k.z], at) > 90) continue; expect(nearestOn(at, [[k.x, k.z], [p.at.x, p.at.z]]).distance, p.id).toBeGreaterThan(d.r + 1); for (const s of p.slots) expect(far([s.x, s.z], at), p.id).toBeGreaterThan(d.r + 1.5); }
      for (const { out, knot } of railsOf(walks)) { const to = walks.knots[knot]!; expect(nearestOn(at, [[out.x, out.z], [to.x, to.z]]).distance).toBeGreaterThan(d.r + 1); }
      walks.links.forEach((list, i) => { const a = walks.knots[i]!; if (far([a.x, a.z], at) < 50) for (const l of list) { const b = walks.knots[l.to]!; expect(nearestOn(at, [[a.x, a.z], [b.x, b.z]]).distance).toBeGreaterThan(d.r + l.room + CROWD.ground.body); } });
    }
  });
  it('is solid ground to the crowd, poles and all', () => {
    for (const { discs, walks, fill } of both) { for (const d of discs) for (let a = 0; a < 6.28; a += 0.7) expect(walks.ground.roomAt(d.x + Math.sin(a) * d.r * 0.85, d.z + Math.cos(a) * d.r * 0.85)).toBeLessThan(CROWD.ground.body); for (const p of fill.poles.slice(0, fill.held)) expect(discs.some((d) => far([d.x, d.z], p) < d.r)).toBe(true); }
  });
  it('leaves every ride, stall, stand and hall within reach of every gate, by a way hardly longer than before', () => {
    for (const { walks, far: old } of both) for (const p of walks.places) { const now = walks.farTo(p.knot), was = old.get(p.id)!; for (const door of walks.doors) { const k = door.knots[0]!; expect(Number.isFinite(now[k]), p.id).toBe(true); expect(now[k]!, `${p.id} from ${door.id}`).toBeLessThan(was[k]! + 90); } }
  });
  it('moves no knot and no place, and only takes ways of the loose net out or makes them narrower', () => {
    const plain = new Walks(map, today.gradeOf);
    expect(today.walks.knots).toEqual(plain.knots); expect(today.walks.places).toEqual(plain.places);
    for (const { walks, before } of both) walks.links.forEach((list, i) => { for (const l of list) { const was = before[i]!.find((q) => q.to === l.to)!; expect(l.room).toBeLessThanOrEqual(was.room); expect(l.room).toBeGreaterThanOrEqual(Math.min(was.room, CROWD.ground.beside)); expect(walks.links[l.to]!.some((q) => q.to === i && Math.abs(q.room - l.room) < 1e-6)).toBe(true); } });
    for (const { walks } of both) { expect(walks.links.flat().length).toBeGreaterThan(today.before.flat().length * 0.88); for (const r of railsOf(walks)) expect(walks.links[r.knot]!.length).toBeGreaterThan(0); }
  });
  it('gives way only where nobody is cut off', () => {
    const walks = new Walks(map), at = walks.places.find((p) => p.kind === 'ride')!, k = walks.knots[at.knot]!, kept = walks.links.map((l) => [...l]);
    expect(walks.giveWay([{ x: k.x, z: k.z, r: 3 }])).toBe(false); expect(walks.links).toEqual(kept);
    // A ring of round things with nothing but a hole in it shuts in whoever is inside.
    const [x, z] = [236, 20], ring = Array.from({ length: 24 }, (_, i) => ({ x: x + Math.sin(i * 0.2618) * 26, z: z + Math.cos(i * 0.2618) * 26, r: 3.6 }));
    expect(walks.giveWay(ring)).toBe(false); expect(walks.links).toEqual(kept);
  });
  it('is the same every time the same fair is opened', () => { expect(fairAt('today').fill).toEqual(today.fill); expect(pathsOf(map)).toEqual(today.fill.paths); });
  it('fills every ride area at today\'s fair, and has about half at the run-down one', () => {
    for (const a of map.rideAreas) expect(today.discs.filter((d) => inside([d.x, d.z], a.polygon)).length, a.id).toBeGreaterThan(12);
    expect(today.fill.tents.length).toBeGreaterThan(60); expect(groups(today)).toBeGreaterThan(60);
    expect(groups(run)).toBeGreaterThan(groups(today) * 0.4); expect(groups(run)).toBeLessThan(groups(today) * 0.6);
    expect(run.fill.hung.spans.length).toBeLessThan(today.fill.hung.spans.length * 0.6); expect(run.fill.hung.spans.length).toBeGreaterThan(5); expect(run.fill.hung.dark.size).toBeGreaterThan(0); expect(today.fill.hung.dark.size).toBe(0);
  });
  it('has nothing to press, to search for or to visit', () => {
    const targets = targetsOf(map, today.gradeOf, []);
    for (const t of today.fill.tents) expect(targets.some((q) => inside([t.x, t.z], q.ring))).toBe(false);
    expect(main).toContain('const targets = targetsOf(map, gradeOf,'); expect(main).toContain('world.dress(plantMidway(map, walks, things, booths, worn));');
  });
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
  it.each([['today', 1, 236, 90, 4], ['today', 6, 220, 220, 4], ['today', 9, -130, 545, 4], ['today', 2, 240, 20, 10], ['rundown', 1, 236, 90, 4], ['rundown', 6, 100, -100, 4], ['rundown', 9, 230, 30, 10]] as const)('has nobody walk through a tent, a planter or a bed: %s, seed %i, round %i, %i, hour %i', (start, seed, x, z, hour) => {
    const { walks, fill, discs } = start === 'today' ? today : run, day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), H = DAY.secondsPerHour, crowd = new Crowd(walks, 6000, seed), view: Seen = { x, z, heading: 0.49, across: 300, along: 300, height: 160 };
    day.open(3); for (let h = 0; h < 6; h++) day.goTo(h + 1);
    if (SIM[`${start} ${seed}`]) expect(createHash('sha256').update(JSON.stringify(day.crowds)).digest('hex').slice(0, 16)).toBe(SIM[`${start} ${seed}`]);
    for (let h = 6; h < hour + 1; h++) day.goTo(h + 1);
    const near = discs.filter((d) => far([d.x, d.z], [x, z]) < 230), tents = fill.tents.filter((d) => far([d.x, d.z], [x, z]) < 230);
    let seen = 0, close = 0, hit = 0;
    for (let t = hour * H; t < (hour + 1) * H; t += 0.5) {
      crowd.advance(t / H, day.crowds.slice(0, hour + 1), view);
      const { pose, count } = crowd.show(view);
      for (let i = 0; i < count; i++) {
        const u = pose[i * 4]!, v = pose[i * 4 + 1]!; seen++;
        for (const d of near) { const off = Math.hypot(u - d.x, v - d.z) - d.r; if (off < 6) close++; if (off < -0.1) hit++; }
        for (const d of tents) { const c = Math.cos(d.turn), s = Math.sin(d.turn); if (Math.max(Math.abs((u - d.x) * c - (v - d.z) * s), Math.abs((u - d.x) * s + (v - d.z) * c)) < 2.7) hit++; }
      }
    }
    expect(seen).toBeGreaterThan(20000); expect(hit).toBe(0);
    // People still go by on the walks between the groups.
    expect(close / seen).toBeGreaterThan(0.01);
  }, 120_000);
});

describe('what it costs and when it is shown', () => {
  const drawn = ({ fill, worn }: typeof today) => { const plain = newParts(), fine = newParts(); drawFillPlain(plain.solid, fill, worn); drawFillFine(fine, fill, worn); return { plain, fine, trees: fillTrees(fill, worn), path: pathLayer(fill, worn).model }; };
  it('stays inside the budget, in three draw calls', () => {
    for (const f of both) { const { plain, fine, trees, path } = drawn(f); expect(fine.glass.triangles + fine.signs.triangles + fine.cover.triangles).toBe(0); expect(plain.solid.triangles + fine.solid.triangles + fine.glow.triangles + path.triangles + trees.length * 100).toBeLessThan(100_000); expect(plain.solid.triangles).toBeLessThan(25_000); }
    const dress = worldCode.slice(worldCode.indexOf('  dress('), worldCode.indexOf('  /** Puts in what waits')); expect(dress.match(/new Mesh\(|this\.copy\(|this\.add\(/g)).toHaveLength(3);
  });
  it('shows at low what the crowd walks round, and the rest from medium up', () => {
    const level = worldCode.slice(worldCode.indexOf('  private level()'), worldCode.indexOf('  /** Turns one of the switches'));
    expect(level).toContain('this.fill.ground.visible = detail > 0;'); expect(level).toContain('setDrawRange(0, detail > 0 ? Infinity : this.fill.large)'); expect(worldCode).toContain('kitGeometry(plain, fine)'); expect(worldCode).toContain('large: plain.solid.triangles * 3');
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
