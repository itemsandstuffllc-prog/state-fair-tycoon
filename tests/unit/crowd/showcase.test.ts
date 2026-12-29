import { describe, expect, it } from 'vitest';
import { Crowd, nearAdults } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import type { Person } from '../../../src/crowd/looks.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { plainBricksOf, showcasesOf } from '../../../src/grounds/showcase-plan.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, hall = showcasesOf(map)[0]!, gallery = plainBricksOf(map)[0]!, all = [...hall.standing, ...gallery.standing];
const seenAt = ([x, z]: Point, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: height / 2 / Math.sin(0.698), height });
const crowds = ((): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' }); day.open(3); for (let h = 0; h < 14; h++) day.goTo(h + 1); return day.crowds; })();
const run = (crowd: Crowd, from: number, to: number, seen: Seen, each: () => void, step = 0.1): void => { for (let t = from * HOUR; t <= to * HOUR; t += step) { crowd.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen); crowd.show(seen); each(); } };
const tables = walks.places.find((p) => p.id === `${hall.id}-tables`)!;

describe('the showcase hall and the gallery', () => {
  it('have solid things before them, and a plaza that is free to walk on', () => {
    for (const s of all) expect(walks.ground.roomAt(s.at[0], s.at[1]), s.kind).toBeLessThan(0.3);
    for (const ring of [hall.terrace, hall.steps]) { const m: Point = [ring.reduce((n, p) => n + p[0], 0) / 4, ring.reduce((n, p) => n + p[1], 0) / 4]; expect(walks.ground.roomAt(m[0], m[1])).toBe(0); }
    // Ground of the plaza that nothing stands on has room for a party.
    const xs = hall.plaza.map((p) => p[0]), zs = hall.plaza.map((p) => p[1]);
    let free = 0, n = 0;
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 2) for (let z = Math.min(...zs); z < Math.max(...zs); z += 2) if (inside([x, z], hall.plaza) && !all.some((s) => Math.hypot(s.at[0] - x, s.at[1] - z) < s.r + 1.5) && [hall.terrace, hall.steps, map.buildings.find((b) => b.id === hall.id)!.polygon].every((r) => nearestOn([x, z], closed(r)).distance > 1.8 && !inside([x, z], r))) { n++; if (walks.ground.roomAt(x, z) > 0.8 && (walks.ground.isPaved(x, z) || nearestOn([x, z], closed(hall.plaza)).distance < 1)) free++; }
    expect(n).toBeGreaterThan(200); expect(free).toBe(n);
  });
  it('have no way through any of them', () => {
    walks.links.forEach((list, a) => { const p = walks.knots[a]!; for (const l of list) { const q = walks.knots[l.to]!; for (const s of all) expect(nearestOn(s.at, [[p.x, p.z], [q.x, q.z]]).distance, s.kind).toBeGreaterThan(s.r); } });
  });
  it('are gone into by the door that is drawn, and by no other', () => {
    for (const h of [hall, gallery]) {
      const doors = walks.places.filter((p) => p.kind === 'hall' && p.id.startsWith(`${h.id}-`)), { x, z, turn } = h.frame;
      expect(doors).toHaveLength(1);
      const d = doors[0]!.at;
      expect((d.x - x) * Math.sin(turn) + (d.z - z) * Math.cos(turn)).toBeCloseTo(CROWD.places.door, 6); expect(Math.abs((d.x - x) * Math.cos(turn) - (d.z - z) * Math.sin(turn))).toBeLessThan(1e-6);
      // Whoever stands there looks at the wall.
      expect(Math.sin(d.turn - turn - Math.PI)).toBeCloseTo(0, 6); expect(Math.cos(d.turn - turn)).toBeCloseTo(-1, 6);
    }
  });
  it('have seats at the outer benches under the umbrella, each with a way round it on both sides', () => {
    const u = hall.standing.find((s) => s.kind === 'umbrella')!;
    expect(tables.slots).toHaveLength(8);
    tables.slots.forEach((s, i) => {
      expect(s.seat).toBeGreaterThan(0.4); expect(Math.hypot(s.x - u.at[0], s.z - u.at[1])).toBeLessThan(u.r);
      for (const o of tables.slots.slice(i + 1)) expect(Math.hypot(s.x - o.x, s.z - o.z)).toBeGreaterThan(0.8);
      for (const way of s.ways!) way.slice(0, -1).forEach((p, k) => { expect(walks.ground.roomAt(p[0], p[1])).toBeGreaterThan(CROWD.ground.body - 0.1); if (k) expect(Math.hypot(p[0] - way[k - 1]![0], p[1] - way[k - 1]![1])).toBeLessThan(2.6); });
    });
  });
  it('see guests who walk round what stands there, cross the plaza to the door, and sit at the tables', () => {
    const door = walks.places.find((p) => p.id === `${hall.id}-1`)!, crossed = new Set<number>(), came = new Set<number>(), sat = new Set<number>();
    let within = 0, steps = 0;
    // Three crowds: in one alone it can be that nobody sits down in these hours.
    for (const seed of [1, 2, 3]) { const crowd = new Crowd(walks, CROWD.levels.high, seed, () => folkMaker(seed)); run(crowd, 3, 4.6, seenAt([hall.frame.x + 6, hall.frame.z], 90), () => {
      const { pose, move, seat, count } = crowd.figures, own = new Map(crowd.parties.flatMap((p) => p.folk.map((f) => [f, p] as const)));
      for (let i = 0; i < count; i++) {
        const x = pose[i * 4]!, z = pose[i * 4 + 1]!, p = own.get(move[i * 4 + 3]!)!;
        steps++;
        if (p.place === tables && p.doing === 'stay') { if (seat[i]! > 0.4) sat.add(seed * 1e6 + p.id); continue; }
        if (all.some((s) => Math.hypot(s.at[0] - x, s.at[1] - z) < s.r - 0.15) || inside([x, z], hall.terrace)) within++;
        if (inside([x, z], hall.plaza) && Math.hypot(x - door.at.x, z - door.at.z) > 12) { crossed.add(seed * 1e6 + p.id); if (p.place === door) came.add(seed * 1e6 + p.id); }
      }
    }); }
    expect(steps).toBeGreaterThan(60_000); expect(within / steps).toBeLessThan(0.0005);
    expect(crossed.size).toBeGreaterThan(30); expect(came.size).toBeGreaterThan(15); expect(sat.size).toBeGreaterThanOrEqual(3);
  }, 90_000);
});

describe('a party that takes its spots', () => {
  const party = (ages: number[]): Person[] => ages.map((age) => ({ age }) as Person), slots = (points: Point[]) => points.map(([x, z]) => ({ x, z, turn: 0 }));
  it('has every child beside somebody grown up, also round a tree', () => {
    const tree = slots([[0, 1.6], [1.6, 0], [0, -1.6], [-1.6, 0]]), people = party([0, 2, 0]);
    // The spots 0, 1 and 3 in the order of the list would put a child right across from the adult.
    const got = nearAdults(tree, [0, 1, 3], people), at = (k: number): { x: number; z: number } => tree[got[k]!]!;
    expect([...got].sort()).toEqual([0, 1, 3]);
    for (const k of [0, 2]) expect(Math.hypot(at(k).x - at(1).x, at(k).z - at(1).z)).toBeLessThan(2.3);
  });
  it('keeps the order of the spots where that is as near', () => { const row = slots([[0, 0], [0.6, 0], [1.2, 0], [1.8, 0]]); expect(nearAdults(row, [0, 1, 2], party([0, 2, 0]))).toEqual([0, 1, 2]); expect(nearAdults(row, [1, 2, 3], party([2, 2, 2]))).toEqual([1, 2, 3]); });
  it('does so at every place where people stay, through a Saturday', () => {
    const seen = seenAt([-10, 80], 112);
    for (const [seed, from] of [[1, 3], [2, 5], [3, 8]] as const) {
      const crowd = new Crowd(walks, CROWD.levels.high, seed, () => folkMaker(seed)), inner = crowd as unknown as { x: Float32Array; z: Float32Array; shown: Uint8Array };
      let kids = 0, far = 0;
      run(crowd, from, from + 0.3, seen, () => { for (const p of crowd.parties) { if (!p.children) continue; const grown = p.folk.filter((f, k) => p.people[k]!.age > 0 && inner.shown[f]); if (grown.length) p.folk.forEach((f, k) => { if (p.people[k]!.age > 0 || !inner.shown[f]) return; kids++; if (Math.min(...grown.map((g) => Math.hypot(inner.x[f]! - inner.x[g]!, inner.z[f]! - inner.z[g]!))) > 2.7) far++; }); } });
      expect(kids).toBeGreaterThan(5000); expect(far / kids, `${seed} ${from}`).toBeLessThan(0.0005);
    }
  }, 60_000);
});
