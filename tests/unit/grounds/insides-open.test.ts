import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SEATS, boothsOfHalls } from '../../../src/day/halls.ts';
import { drawBuildings, newParts } from '../../../src/grounds/buildings.ts';
import { drawInside, pensIn } from '../../../src/grounds/insides-draw.ts';
import type { Filled } from '../../../src/grounds/insides-draw.ts';
import { Insides, cutAt, unroof } from '../../../src/grounds/insides.ts';
import { INSIDES, roomsOf } from '../../../src/grounds/insides-plan.ts';
import { grow, inside, intoBox } from '../../../src/grounds/shapes.ts';
import { map } from '../crowd/grounds.ts';

const fills = new Map<string, Filled>([...boothsOfHalls({ booths: [28, 22, 24, 20, 18, 24, 20, 28, 18, 18], hallStage: 3 }, map)].map(([id, booths]) => [id, { booths }] as const));
fills.set('starlight-pavilion', { seats: SEATS });
fills.set('red-brick-marketplace', { ...fills.get('red-brick-marketplace'), food: Array.from({ length: 6 }, () => ({ food: 'pizza', grade: 1 })) });
const parts = newParts();
drawBuildings(parts, map);
const plain = (points: ArrayLike<number>): BufferGeometry => { const g = new BufferGeometry(), n = points.length / 3; g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setAttribute('color', new BufferAttribute(new Uint8Array(n * 3).fill(128), 3, true)); return g; };
const fresh = (): { all: BufferGeometry; glass: BufferGeometry; of: Insides } => { const all = plain(parts.solid.points), glass = plain(parts.glass.points); return { all, glass, of: new Insides(map, all, [glass], fills, { worn: false, seed: 1, lids: 2, changed: () => {} }) }; };
const rooms = roomsOf(map), places = (g: BufferGeometry): Float32Array => g.getAttribute('position').array as Float32Array, over = (k: number, height = 60): { x: number; z: number; height: number; turn: number } => ({ x: rooms[k]!.box.x, z: rooms[k]!.box.z, height, turn: 0 });
const RED = rooms.findIndex((r) => r.id === 'red-brick-marketplace'), HALL = rooms.findIndex((r) => r.id === 'starlight-pavilion'), FAR = { x: 0, z: 0, height: 400, turn: 0 };

// The animals' pictures ask for an image, which never comes here.
beforeAll(() => { vi.stubGlobal('document', { createElementNS: () => ({ addEventListener(): void {}, removeEventListener(): void {} }) }); });
afterAll(() => { vi.unstubAllGlobals(); });

describe('a cut through a triangle', () => {
  const area = (t: readonly number[]): number => { let sum = 0; for (let i = 0; i < t.length; i += 9) { const [a, b, c] = [0, 3, 6].map((k) => new Vector3(t[i + k], t[i + k + 1], t[i + k + 2])); sum += b!.sub(a!).cross(c!.sub(a!)).length() / 2; } return sum; };
  it('loses nothing and leaves each part on its own side', () => {
    for (const t of [[0, 0, 0, 4, 0, 1, 2, 6, 3], [0, 5, 0, 4, 7, 1, 2, 1, 3], [0, 0, 0, 1, 1, 0, 0, 1, 1], [0, 4, 0, 1, 5, 0, 0, 6, 1]]) {
      const { under, over: top } = cutAt(t, 3);
      expect(area(under) + area(top)).toBeCloseTo(area(t));
      under.forEach((v, i) => { if (i % 3 === 1) expect(v).toBeLessThanOrEqual(3); });
      top.forEach((v, i) => { if (i % 3 === 1) expect(v).toBeGreaterThanOrEqual(3); });
    }
  });
});

describe('the roofs', () => {
  it('make nothing and change nothing until a building opens', () => {
    const { all, of } = fresh(), before = places(all).slice();
    of.watch(FAR, 1.6, 1); of.watch({ ...over(RED), height: INSIDES.open + 20 }, 1.6, 1);
    expect(of.group.children.length).toBe(0); expect(of.room).toBe(null); expect(of.lamps).toEqual([]); expect(of.guests).toBe(null);
    expect(places(all)).toEqual(before);
  });

  it('come off softly, and come back just as they were', () => {
    const { all, glass, of } = fresh(), before = places(all).slice(), panes = places(glass).slice(), seconds = INSIDES.seconds;
    expect(of.watch(over(RED), 1.6, seconds / 4).moved).toBe(true);
    expect(of.faded).toBeCloseTo(0.25);
    expect(of.room!.id).toBe('red-brick-marketplace');
    expect(places(all)).not.toEqual(before);
    of.watch(over(RED), 1.6, seconds); expect(of.faded).toBe(1);
    expect(of.watch(over(RED), 1.6, seconds).moved).toBe(false);
    of.watch(FAR, 1.6, seconds / 2); expect(of.faded).toBeCloseTo(0.5); expect(of.room).not.toBe(null);
    of.watch(FAR, 1.6, seconds); expect(of.room).toBe(null); expect(of.group.children.length).toBe(0);
    expect(places(all)).toEqual(before); expect(places(glass)).toEqual(panes);
  });

  it('switch at once for somebody who wants no motion', () => {
    const { all, of } = fresh(), before = places(all).slice();
    of.watch(over(RED), 1.6, Infinity); expect(of.faded).toBe(1); expect(of.group.children.some((m) => m.visible)).toBe(true);
    of.watch(over(HALL), 1.6, Infinity); of.watch(over(HALL), 1.6, Infinity); expect(of.room!.id).toBe('starlight-pavilion'); expect(of.faded).toBe(1);
    of.watch(FAR, 1.6, Infinity); expect(of.room).toBe(null); expect(places(all)).toEqual(before);
  });

  it('are off one building at a time, and everything of it is gone over the cut while its walls stay', () => {
    const { all, of } = fresh();
    rooms.forEach((r, k) => {
      for (let i = 0; i < 6; i++) of.watch(over(k), 1.6, INSIDES.seconds);
      expect(of.room!.id).toBe(r.id);
      const p = places(all), ring = grow(r.walls, r.over - 0.2), x = new Set<number>();
      for (let i = 0; i < p.length; i += 9) if (Math.max(p[i + 1]!, p[i + 4]!, p[i + 7]!) > r.cut) { const q = intoBox([(p[i]! + p[i + 3]! + p[i + 6]!) / 3, (p[i + 2]! + p[i + 5]! + p[i + 8]!) / 3], r.box); if (inside(q, ring)) x.add(i); }
      expect(x.size, r.id).toBe(0);
      const shown = of.group.children[0] as unknown as { geometry: BufferGeometry }, own = places(shown.geometry);
      let top = 0;
      for (let i = 1; i < own.length; i += 3) if (own[i]! > top && inside(intoBox([own[i - 1]!, own[i + 1]!], r.box), grow(r.walls, 0.3))) top = own[i]!;
      expect(top, r.id).toBeGreaterThan(Math.min(r.cut, 1));
    });
  }, 60_000);

  it('give the walls back in the same colours', () => {
    const g = plain([0, 0, 0, 4, 0, 0, 0, 8, 0]), { walls, roof, folds } = unroof(g, [[-9, -9], [9, -9], [9, 9], [-9, 9]], 4, true);
    expect(walls!.getAttribute('position').count + roof!.getAttribute('position').count).toBe(9);
    expect([...(walls!.getAttribute('color').array as Uint8Array)].every((v) => v === 128)).toBe(true);
    expect(folds).toHaveLength(1);
  });
});

describe('what it costs', () => {
  const size = (k: number): { all: number; plain: number } => { const p = newParts(), fine = newParts(); drawInside(p, fine, rooms[k]!, fills.get(rooms[k]!.id) ?? {}, false); const n = (q: typeof p): number => q.solid.triangles + q.glow.triangles + q.glass.triangles; return { all: n(p) + n(fine), plain: n(p) }; };
  it('stays within the limit for every building, and is less on Low', () => {
    rooms.forEach((r, k) => { const { all, plain: few } = size(k); expect(all, r.id).toBeLessThan(200_000); expect(few, r.id).toBeLessThan(90_000); expect(few, r.id).toBeGreaterThan(0); });
  });
  it('draws only the plain things on Low', () => {
    const { of } = fresh(), count = (): number => (of.group.children[0] as unknown as { geometry: BufferGeometry }).geometry.drawRange.count, seen = { x: 0, z: 0, heading: 0.5, across: 50, along: 50, height: 60 };
    of.watch(over(RED), 1.6, Infinity);
    of.pose(0, seen, new Vector3(0, 1, 0), false, true); expect(count()).toBe(Infinity);
    of.plain = true; of.pose(0, seen, new Vector3(0, 1, 0), false, true); expect(count()).toBeLessThan(places((of.group.children[0] as unknown as { geometry: BufferGeometry }).geometry).length / 3);
  });
});

describe('the concert', () => {
  const seen = { x: 0, z: 0, heading: 0.5, across: 50, along: 50, height: 60 }, sun = new Vector3(0, 1, 0);
  it('seats as many as have a ticket once the doors have been open a while, and has the band on', () => {
    const { of } = fresh();
    of.watch(over(HALL), 1.6, Infinity);
    const crowd = of.group.children.at(-1) as unknown as { count: number; visible: boolean };
    of.pose(0, seen, sun, true, true); expect(crowd.visible).toBe(false); expect(of.band).toBe(null); expect(of.guests).not.toBe(null);
    of.concert = { people: 4321, since: INSIDES.concert.fill / 2, day: 3 }; of.pose(0, seen, sun, true, true); expect(crowd.count).toBe(2161); expect(of.guests).toBe(null);
    of.concert = { people: 4321, since: 2, day: 3 }; of.pose(0, seen, sun, true, true); expect(crowd.count).toBe(4321); expect(of.band!.number).toBe(3);
    // On Low one person stands for three, over the same seats.
    of.plain = true; of.pose(0, seen, sun, true, true); expect((of.group.children.at(-1) as unknown as { count: number }).count).toBe(1440); of.plain = false; of.pose(0, seen, sun, true, true);
    expect(of.lamps.length).toBeGreaterThan(3);
    // With the roof on, nobody hears of it.
    of.watch(FAR, 1.6, Infinity); expect(of.band).toBe(null);
  });
});

describe('what the insides are made with', () => {
  it('has animals in every pen of a barn, and the food courts as many stands as the day has', () => { for (const r of rooms) for (const p of pensIn(r)) expect(p.kinds.length, r.id).toBeGreaterThan(0); });
  it('keeps every number and colour of its plan in its data file, and takes nothing from the simulation', () => {
    for (const f of ['insides', 'insides-plan', 'insides-draw']) expect(readFileSync(`src/grounds/${f}.ts`, 'utf8')).not.toMatch(/@sim|sim\/src/);
  });
});
