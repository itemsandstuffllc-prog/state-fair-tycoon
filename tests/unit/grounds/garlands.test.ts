import { describe, expect, it } from 'vitest';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import { FURNISH, Quiet, furnish, standIn } from '../../../src/grounds/furnish.ts';
import { drawGarlands, garlandLights, garlandsOf } from '../../../src/grounds/garlands.ts';
import { groundLayers } from '../../../src/grounds/ground.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import { plantMidway } from '../../../src/grounds/midway-fill.ts';
import { fillMidway } from '../../../src/grounds/midway.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { nearestOn } from '../../../src/grounds/shapes.ts';
import { gradesOn } from '../../../src/grounds/stands.ts';
import { cutsOf, lotsWorn, sow, wearField } from '../../../src/grounds/wear.ts';
import ground from '../../../src/grounds/materials.ts?raw';
import world from '../../../src/grounds/world.ts?raw';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const fairAt = (start: 'today' | 'rundown') => {
  const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start }), worn = start === 'rundown', gradeOf = gradesOn(day.lots.onLot), walks = new Walks(map, gradeOf), things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, gradeOf));
  standIn(walks.ground, things);
  const booths = fillMidway(map, walks, things, worn), fill = plantMidway(map, walks, things, booths, worn);
  return { worn, walks, fill, gradeOf, more: garlandsOf(map, walks, fill, worn) };
};
const today = fairAt('today'), rundown = fairAt('rundown'), S = FURNISH.garlands;
/** The spots along a string, half a metre apart. */
const along = (a: Point, b: Point): Point[] => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); return Array.from({ length: n + 1 }, (_, k): Point => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); };

describe('the strings of bulbs for High', () => {
  it('hang along the food street on both sides and inside the gate, fewer at a run-down fair, and the same every time', () => {
    const { line } = map.foodSpine, gate = map.gates.find((g) => g.main)!.at, ways = today.more.hung.spans.map(({ from, to }) => along(today.more.posts[from]!, today.more.posts[to]!)), middle = (w: Point[]): Point => w[w.length >> 1]!;
    for (const side of [-1, 1]) expect(ways.filter((w) => { const m = middle(w), { at, along: d, distance } = nearestOn(m, line); return distance < 30 && ((m[0] - at[0]) * d[1] - (m[1] - at[1]) * d[0]) * side > 0; }).length).toBeGreaterThan(8);
    expect(ways.filter((w) => Math.hypot(middle(w)[0] - gate[0], middle(w)[1] - gate[1]) < S.gate).length).toBeGreaterThan(4);
    expect(rundown.more.hung.spans.length).toBeLessThan(today.more.hung.spans.length * 0.7);
    // On the same posts too, since a run-down fair has fewer of them anyway.
    expect(rundown.more.hung.spans.length).toBeLessThan(garlandsOf(map, rundown.walks, rundown.fill, false).hung.spans.length * 0.8); expect(garlandsOf(map, today.walks, today.fill, false)).toEqual(today.more);
    const had = new Set(today.fill.hung.spans.map(({ from, to }) => `${from} ${to}`)); expect(today.more.hung.spans.some(({ from, to }) => had.has(`${from} ${to}`))).toBe(false);
  });
  it('stay clear of the chairlift, and off every stand whose name they would hide', () => {
    const lifts = map.landmarks.flatMap((l) => (l.line ? [l.line] : [])), stands = map.foodLots.flatMap((r) => standsOf(r, map)); expect(lifts.length).toBeGreaterThan(0);
    for (const { more } of [today, rundown]) for (const { from, to } of more.hung.spans) for (const p of along(more.posts[from]!, more.posts[to]!)) { for (const l of lifts) expect(nearestOn(p, l).distance).toBeGreaterThan(3.1); for (const s of stands) expect(Math.hypot(s.x - p[0], s.z - p[1])).toBeGreaterThan(4.5); }
  });
  it('have their own poles only where nobody walks', () => { for (const { more, walks } of [today, rundown]) { const quiet = new Quiet(walks, map, CROWD.ground.body, false), own = more.posts.slice(more.posts.length - more.own); for (const p of own) expect(quiet.free(p, S.room)).toBe(true); if (more === today.more) expect(own.length).toBeGreaterThan(5); } });
  it('cost few triangles and no draw call, throw a softer light than older strings, and show from High up', () => {
    const p = newParts(); drawGarlands(p, today.more, false); expect(p.glow.triangles).toBeGreaterThan(5000); expect(p.solid.triangles + p.glow.triangles).toBeLessThan(45_000);
    for (const l of garlandLights(today.more, false)) expect(l.power).toBeLessThanOrEqual(FURNISH.strings.light.power * 0.6);
    expect(world).toContain('kitGeometry(plain, fine, high)'); expect(world).toContain('detail > 1 ? Infinity : detail ? this.fill.medium : this.fill.large');
  });
});

describe('the grass on the paving', () => {
  const bytesOf = ({ worn, fill, walks, gradeOf }: typeof today) => { const w = wearField(map, groundLayers(map), { worn, lots: lotsWorn(map, gradeOf), trees: [] }), before = w.bytes.slice(), cuts = cutsOf(walks, fill.open); sow(map, w.bytes, fill, cuts, worn); return { ...w, before, cuts }; };
  const all = [today, rundown].map((f) => ({ f, w: bytesOf(f) })), cell = (w: { columns: number; rows: number }, x: number, z: number): number => (Math.floor(z + w.rows / 2) * w.columns + Math.floor(x + w.columns / 2)) * 4;
  it('is part of the ground: the paving gives way to it in the middle of every lawn, and nowhere else', () => {
    for (const { f, w } of all) {
      const lawns = [...f.fill.open, ...f.fill.grass]; for (const d of lawns) if (d.r > 2.5) expect(w.bytes[cell(w, d.x, d.z)]!).toBeLessThan(40);
      for (let i = 0; i < w.bytes.length; i += 4) if (w.bytes[i] !== w.before[i]) { const x = ((i / 4) % w.columns) + 0.5 - w.columns / 2, z = Math.floor(i / 4 / w.columns) + 0.5 - w.rows / 2; if (!lawns.some((d) => Math.hypot(d.x - x, d.z - z) < d.r + 4)) throw new Error(`grass at ${x} ${z}`); }
    }
  });
  it('has an edge that fades over some metres, so the picture of the ground can fray it', () => { const { f, w } = all[0]!; const soft = f.fill.open.filter((d) => d.r > 3).filter((d) => [0, 1, 2, 3].some((k) => { const v = w.bytes[cell(w, d.x + Math.sin(k * 1.57) * (d.r + 0.5), d.z + Math.cos(k * 1.57) * (d.r + 0.5))]!; return v > 40 && v < 215; })); expect(soft.length).toBeGreaterThan(100); });
  it('is trodden bare where the ways of people cross it, more and drier at a run-down fair', () => {
    const [a, b] = all as [(typeof all)[0], (typeof all)[0]]; for (const { f, w } of all) { expect(w.cuts.length).toBeGreaterThan(40);
      // Deep enough for the shader to show earth in the middle of a track.
      const deep = f.fill.open.filter((d) => d.r > 3 && w.cuts.some((c) => nearestOn([d.x, d.z], c).distance < 0.5)); expect(deep.length).toBeGreaterThan(5); expect(deep.filter((d) => w.bytes[cell(w, d.x, d.z) + 1]! > 130).length / deep.length).toBeGreaterThan(0.8); for (const [p, q] of w.cuts) expect(f.fill.open.some((d) => nearestOn([d.x, d.z], [p, q]).distance < d.r)).toBe(true); }
    const mean = ({ f, w }: (typeof all)[0], k: number): number => f.fill.open.reduce((n, d) => n + w.bytes[cell(w, d.x, d.z) + k]!, 0) / f.fill.open.length; expect(mean(b, 1)).toBeGreaterThan(mean(a, 1)); expect(mean(b, 3)).toBeGreaterThan(mean(a, 3) + 80);
  });
  it('replaces the flat green rounds, which are drawn no more', () => { expect(world).toContain('drawFillFine(fine, { ...fill, open: [] }, worn)'); expect(ground).toContain('if (loose && edge < .5 || kind == 3 && edge < .46) discard;'); });
});
