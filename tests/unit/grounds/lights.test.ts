import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { ridesOf, slideOf, takenGround } from '../../../src/grounds/layout.ts';
import { LIGHTS, LIT_TURNERS, standingLights, stripColor, stripGeometry, stripMaterial, turningLights } from '../../../src/grounds/lights.ts';
import type { LightSet } from '../../../src/grounds/lights.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { hazeAt } from '../../../src/grounds/materials.ts';
import materials from '../../../src/grounds/materials.ts?raw';
import { newParts } from '../../../src/grounds/buildings.ts';
import { EFFECTS } from '../../../src/grounds/effects.ts';
import { lightField, nightLights } from '../../../src/grounds/ground.ts';
import { FUNHOUSE, drawRideBase } from '../../../src/grounds/rides.ts';
import { MIDWAY } from '../../../src/grounds/midway.ts';
import world from '../../../src/grounds/world.ts?raw';
import { Movers } from '../../../src/grounds/movers.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), rides = ridesOf(map, takenGround(map)), sets = Object.keys(LIGHTS.sets) as LightSet[], sum = (c: readonly number[]): number => c.reduce((a, b) => a + b, 0);

describe('the colour of a light strip', () => {
  it('is the same at the same second, and has moved on a while later', () => {
    expect(stripColor('violet', 3, 20)).toEqual(stripColor('violet', 3, 20));
    expect(stripColor('violet', 3, 20)).not.toEqual(stripColor('violet', 3, 32));
  });
  it('starts on the first colour of its set', () => { stripColor('amber', 0, 0).forEach((v, i) => expect(v).toBeCloseTo(parseInt(LIGHTS.sets.amber[0]!.slice(1 + i * 2, 3 + i * 2), 16) / 255)); });
  it('drifts without a jump, never goes dark, and never pulses faster than once in two seconds', () => {
    expect(LIGHTS.wave).toBeGreaterThanOrEqual(2);
    for (const set of sets) for (const step of [0, 7, 15]) for (let t = 0; t < LIGHTS.drift + 2; t += 1 / 30) {
      const a = stripColor(set, step, t), b = stripColor(set, step, t + 1 / 30);
      a.forEach((v, i) => { expect(Math.abs(v - b[i]!)).toBeLessThan(0.02); expect(v).toBeLessThanOrEqual(1); expect(v).toBeGreaterThanOrEqual(0); });
      expect(sum(a)).toBeGreaterThan(0.9);
    }
  });
});

describe('where the strips run', () => {
  const still = standingLights(map, rides), near = (x: number, z: number, r: number): number[] => still.points.flatMap((v, i) => (i % 3 === 1 && Math.hypot(still.points[i - 1]! - x, still.points[i + 1]! - z) < r ? [v] : []));
  it('follow the full height of the drop tower', () => { const t = rides.find((r) => r.kind === 'tower')!, ys = near(t.at[0], t.at[1], 3); expect(Math.min(...ys)).toBeLessThan(1); expect(Math.max(...ys)).toBeGreaterThan(35); });
  it('follow the slide and both chairlift stations', () => {
    const slide = slideOf(map)!;
    expect(Math.max(...near(slide.x, slide.z, 22))).toBeGreaterThan(12);
    for (const s of map.landmarks.find((l) => l.line)!.line!) expect(near(s[0], s[1], 13).length).toBeGreaterThan(50);
  });
  it('stay on the ride they belong to', () => { for (const kind of LIT_TURNERS) { const m = turningLights(kind); expect(m.triangles, kind).toBeGreaterThan(50); expect(Math.max(...m.points.map(Math.abs)), kind).toBeLessThan(16); } });
  it('turn with their rides at night and are hidden by day', () => {
    const movers = new Movers(map, rides);
    movers.pose(10);
    expect(movers.lights.length).toBe(LIT_TURNERS.length);
    expect(movers.lights.every((m) => !m.visible)).toBe(true);
    movers.light(true);
    movers.pose(10);
    expect(movers.lights.every((m) => m.visible)).toBe(true);
    // The wheel is the first of the rides, and its strips are the first of the lights.
    expect([...movers.lights[0]!.instanceMatrix.array]).toEqual([...movers.meshes[0]!.instanceMatrix.array]);
  });
});

describe('the rows of bulbs', () => {
  const still = standingLights(map, rides), tidy = stripGeometry(still), worn = stripGeometry(still, true), cards = (g: typeof tidy): number => g.getAttribute('position').count / 6;
  it('run along every kind of ride, in the open or on what turns', () => {
    for (const kind of Object.keys(STYLE.rideRoom).filter((k) => rides.some((r) => r.kind === k))) { const one = rides.find((r) => r.kind === kind)!; expect(standingLights({ ...map, landmarks: [], attractions: [] }, [one]).triangles, kind).toBeGreaterThan(30); }
    // Warm white, pink and teal.
    const [r, g, b] = stripColor('violet', 0, 0), [q, s, t] = stripColor('aqua', 0, 0); expect(r).toBeGreaterThan(g * 2); expect(b).toBeGreaterThan(g); expect(s).toBeGreaterThan(q * 3); expect(t).toBeGreaterThan(q * 3);
  });
  it('cost two triangles a piece and keep their step from one piece to the next, so that no bulb is cut in two', () => {
    expect(cards(tidy)).toBe(still.triangles / 2);
    const card = tidy.getAttribute('card'), from = tidy.getAttribute('position'), to = tidy.getAttribute('far'); let on = 0;
    for (let i = 0; i + 6 < card.count; i += 6) {
      const long = Math.hypot(to.getX(i) - from.getX(i), to.getY(i) - from.getY(i), to.getZ(i) - from.getZ(i)); expect(card.getW(i) - card.getZ(i)).toBeCloseTo(long, 3);
      if (Math.hypot(to.getX(i) - from.getX(i + 6), to.getY(i) - from.getY(i + 6), to.getZ(i) - from.getZ(i + 6)) < 0.001) { on++; expect(card.getZ(i + 6)).toBeCloseTo(card.getW(i), 3); }
    }
    expect(on).toBeGreaterThan(cards(tidy) * 0.7);
  });
  it('have gaps and dead bulbs at a run-down fair, on the rides that turn too', () => {
    expect(cards(worn) / cards(tidy)).toBeGreaterThan(0.6); expect(cards(worn) / cards(tidy)).toBeLessThan(0.8);
    const count = (m: Movers): number => m.lights.reduce((n, l) => n + l.geometry.getAttribute('position').count, 0); expect(count(new Movers(map, rides, undefined, true))).toBeLessThan(count(new Movers(map, rides)) * 0.8);
    expect(world).toContain('new Movers(map, rides, strips, scene.worn)'); expect(world).toContain('stripGeometry(standingLights(map, rides), scene.worn)');
    expect(LIGHTS.bulbs.out).toBeGreaterThan(0.1); expect(stripMaterial().fragmentShader).toContain(`uWorn > 0. && fract(sin(one * 12.9898 + floor(vSlot + .5) * 4.137) * 43758.5453) < ${LIGHTS.bulbs.out.toFixed(3)}`);
  });
});

describe('the light on the ground at night', () => {
  const { width, height } = map.bounds.frame, columns = Math.ceil(width / 2), rows = Math.ceil(height / 2), field = lightField(nightLights(map, [], [], rides), { width, height }, columns, rows), { most, half } = EFFECTS.lamps.pool;
  /** How much of the lamps' light a spot gets, as the shader takes it. */
  const lit = ([x, z]: readonly [number, number]): number => { const i = (Math.floor((z + height / 2) / 2) * columns + Math.floor((x + width / 2) / 2)) * 4, much = (0.2126 * field[i]! + 0.7152 * field[i + 1]! + 0.0722 * field[i + 2]!) / 255; return (most * much ** 3) / (much ** 2 + half ** 2); };
  it('lies in a warm pool round each ride, with the dark of the night between two of them', () => {
    const midway = rides, room = (r: (typeof rides)[number]): number => (STYLE.rideRoom as Record<string, number>)[r.kind]!;
    for (const r of midway) { const i = (Math.floor((r.at[1] + height / 2) / 2) * columns + Math.floor((r.at[0] + width / 2) / 2)) * 4; expect(field[i]!, r.kind).toBeGreaterThan(field[i + 1]!); expect(field[i + 1]!).toBeGreaterThan(field[i + 2]!); expect(lit(r.at)).toBeGreaterThan(0.6); }
    // Out on the walks, clear of every ride by a few metres.
    const far: number[] = []; for (const r of midway) for (let a = 0; a < 12; a++) { const d = room(r) * 1.35, p = [r.at[0] + Math.sin(a / 2) * d, r.at[1] + Math.cos(a / 2) * d] as const; if (midway.every((q) => Math.hypot(q.at[0] - p[0], q.at[1] - p[1]) > room(q) * 1.3) && !map.buildings.some((b) => b.polygon.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < 40))) far.push(lit(p)); }
    expect(far.length).toBeGreaterThan(40); expect(Math.max(...far)).toBeLessThan(0.05);
  });
  it('counts for less where it is faint, at every level, and the shader says so', () => {
    const share = (much: number): number => (most * much ** 2) / (much ** 2 + half ** 2); expect(share(0.1)).toBeLessThan(0.1); expect(share(0.3)).toBeLessThan(0.6); expect(share(0.8)).toBeGreaterThan(1);
    for (const much of [0.1, 0.3, 0.5, 0.8]) expect(Math.abs(EFFECTS.lamps.pool.low * much - share(much))).toBeLessThan(0.15);
    expect(materials).toContain('return c * c.g * ${EFFECTS.lamps.pool.low.toFixed(3)};');
    expect(materials).toContain('return c * uGain.x * ${EFFECTS.lamps.pool.most.toFixed(3)} * much * much / (much * much + ${(EFFECTS.lamps.pool.half ** 2).toFixed(4)});');
  });
});

describe('the funhouse', () => {
  const p = newParts(); drawRideBase(p, 'funhouse'); const { points, colors } = p.solid;
  /** The colours that are seen on the wall of one side: of triangles that look that way, without the towers at its ends. */
  const seen = (x: number, z: number): Set<string> => { const list = new Set<string>(); for (let i = 0; i < colors.length; i += 3) { const v = (k: number, n: number): number => points[(i + k) * 3 + n]!, a = [0, 1, 2].map((n) => v(1, n) - v(0, n)), b = [0, 1, 2].map((n) => v(2, n) - v(0, n)), nx = a[1]! * b[2]! - a[2]! * b[1]!, ny = a[2]! * b[0]! - a[0]! * b[2]!, nz = a[0]! * b[1]! - a[1]! * b[0]!; if ((nx * x + nz * z) / Math.hypot(nx, ny, nz) > 0.9 && Math.abs((v(0, 0) + v(1, 0) + v(2, 0)) / 3 * z + ((v(0, 2) + v(1, 2) + v(2, 2)) / 3 + 1) * x) < (z ? 5 : 1.5) && ((v(0, 0) + v(1, 0) + v(2, 0)) * x + (v(0, 2) + v(1, 2) + v(2, 2)) * z) / 3 > (x ? FUNHOUSE.wide / 2 : z > 0 ? FUNHOUSE.front : -FUNHOUSE.back) - 0.01) list.add(colors[i]!); } return list; };
  it('is painted on all four sides, and has a striped roof with a ridge', () => {
    for (const [x, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) expect(seen(x, z).size, `${x} ${z}`).toBeGreaterThan(4);
    const top = Array.from({ length: points.length / 3 }, (_, i) => i).filter((i) => Math.abs(points[i * 3 + 1]! - FUNHOUSE.ridge - 0.1) < 0.01); expect(new Set(top.map((i) => colors[i])).size).toBe(2);
  });
  it('stays inside the ground that the crowd keeps off, where people could touch it', () => {
    const { wide, back, front } = MIDWAY.funhouse; for (let i = 0; i < points.length; i += 3) if (points[i + 1]! < 2.5) { expect(Math.abs(points[i]!)).toBeLessThanOrEqual(wide / 2 + 0.01); expect(points[i + 2]!).toBeGreaterThanOrEqual(back - 0.01); expect(points[i + 2]!).toBeLessThanOrEqual(front + 0.01); }
  });
});

describe('what stands at a few spots only', () => {
  it('is left out while none of them is near the picture: the midway\'s fences and booths, the cooling tents, the names of the market booths and the wheels of the chairlift', () => {
    const { wheels, meshes } = new Movers(map, rides), line = map.landmarks.find((l) => l.line)!.line!;
    expect(meshes).toContain(wheels!.mesh); expect(wheels!.at).toEqual([line[0], line.at(-1)].map((q) => ({ x: q![0], z: q![1] })));
    expect(world.match(/this\.local\.push\(/g)).toHaveLength(4); expect(world).toContain('mesh.visible = at.some((p) => inView(around, p, STYLE.far.local));'); expect(STYLE.far.local).toBeGreaterThanOrEqual(20);
  });
});

describe('the haze', () => {
  it('is clear close up, grows with the view and stops at its most', () => {
    expect(hazeAt(24)).toBe(0);
    expect(hazeAt(50)).toBeGreaterThan(0);
    expect(hazeAt(70)).toBeGreaterThan(hazeAt(50));
    expect(hazeAt(900)).toBe(STYLE.air.haze.most);
  });
});
