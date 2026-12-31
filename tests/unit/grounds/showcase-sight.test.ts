import { describe, expect, it } from 'vitest';
import seats from '../../../src/crowd/crowd.json';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { lightField } from '../../../src/grounds/ground.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Vec } from '../../../src/grounds/model.ts';
import { drawPlainBrick, drawShowcase } from '../../../src/grounds/showcase.ts';
import { SHOWCASE as S, inFront, plainBricksOf, showcaseLights, showcasesOf } from '../../../src/grounds/showcase-plan.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { HEADINGS, PITCH, hits, near, toCamera } from './sight.ts';

const map = sceneMap(readMap(data)), site = showcasesOf(map)[0]!, { frame, side } = site, hall = newParts(), brick = newParts(), gallery = map.buildings.find((b) => b.id === 'willow-art-gallery')!, plain = plainBricksOf(map)[0]!;
drawShowcase(hall, site);
drawPlainBrick(brick, gallery, plain);
const everything = [...hall.solid.points, ...hall.glass.points, ...hall.glow.points];

describe('the cafe terrace from the camera', () => {
  const { terrace: t, canopies: c, cafe } = S, w = frame.wide / 2, wall = frame.turn + (side * Math.PI) / 2, showing = HEADINGS.filter((h) => Math.cos(h - wall) > 0.3);
  /** The rim and the middle of every table's top, and the seats of its three stools. */
  const tables = cafe.along.flatMap((k, i) => cafe.out.map((z, j) => {
    const at = (across: number, out: number, up: number): Vec => { const [x, y] = inFront(frame, side * (w + z + out), -(k + (j ? 0.7 : 0) + side * across * side)); return [x, t.high + up, y]; };
    return { top: [0, 1, 2, 3, 4, 5].map((n) => at(Math.cos(n * 1.047) * cafe.table * 0.9, Math.sin(n * 1.047) * cafe.table * 0.9, 0.82)), stools: [0, 1, 2].map((n) => { const a = n * 2.1 + i; return at(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.5); }) };
  }));
  const [near0, far] = [c.near, c.far], panes = near(hall.glass.points, inFront(frame, side * (w + (near0 + far) / 2), -(t.from + t.to) / 2), 13).filter((_, i, all) => { const k = i - (i % 9); return [1, 4, 7].every((n) => all[k + n]! >= Math.min(...c.spring) - 0.01); });
  const posts = near(hall.solid.points, inFront(frame, side * (w + 5), -(t.from + t.to) / 2), 16);
  it('is shown by two of the quarter turns', () => { expect(showing).toHaveLength(2); expect(panes.length).toBeGreaterThan(0); });
  it('has every table and stool clear of the panes of all three canopies', () => { for (const h of showing) tables.forEach(({ top, stools }, n) => { for (const p of [...top, ...stools]) expect(hits(panes, p, toCamera(h)), `table ${n} at ${h.toFixed(2)}`).toEqual([]); }); });
  it('shows most of the tables past their own shades, the hoops and the posts, and a good part of each', () => {
    for (const h of showing) { const seen = tables.map(({ top, stools }) => [...top, ...stools].filter((p) => hits(posts, p, toCamera(h)).length === 0).length); expect(Math.min(...seen)).toBeGreaterThanOrEqual(4); expect(seen.reduce((n, v) => n + v, 0) / seen.length).toBeGreaterThan(6); }
  });
  it('keeps three canopies that still cover the ground by the wall, on the posts of the plan', () => { expect(c.cover).toBeGreaterThan(c.near + 1); expect(c.cover).toBeLessThan(c.far); expect(site.standing.filter((s) => s.kind === 'canopy post')).toHaveLength(12); });
});

describe('the plaza umbrella from the camera', () => {
  const at = site.standing.find((s) => s.kind === 'umbrella')!.at, { tables, off, shade } = S.umbrella, { bench, seat, apart } = seats.places.tables, about = near(everything, at, 6);
  it('shows whoever sits under it, from every quarter turn', () => {
    for (const h of HEADINGS) for (let i = 0; i < tables * 2; i++) {
      const a = frame.turn + (Math.floor(i / 2) + 0.5) * ((2 * Math.PI) / tables), r = off + bench, u = (i % 2 ? 0.5 : -0.5) * apart, x = at[0] + Math.sin(a) * r + Math.cos(a) * u, z = at[1] + Math.cos(a) * r - Math.sin(a) * u;
      const seen = [0.25, 0.45, 0.65, 0.85].filter((up) => hits(about, [x, seat + up, z], toCamera(h)).length === 0).length;
      expect(seen, `seat ${i} at ${h.toFixed(2)}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('still reads as a large shade over the middle of the tables, well over everybody', () => { expect(shade.r).toBeGreaterThan(2); expect(shade.high).toBeGreaterThan(3); expect(S.umbrella.r).toBe(4.8); });
});

describe('the gallery from the camera', () => {
  const v = brick.glass.points, solids = brick.solid.points, walls = new Map<string, Vec[]>();
  // Every window is two triangles that face out. The door and its light are left out.
  for (let i = 0; i < v.length; i += 18) {
    const q = [0, 3, 6, 15].map((k) => v.slice(i + k, i + k + 3) as unknown as Vec), mid: Vec = [(q[0]![0] + q[2]![0]) / 2, (q[0]![1] + q[2]![1]) / 2, (q[0]![2] + q[2]![2]) / 2];
    if (Math.hypot(mid[0] - plain.frame.x, mid[2] - plain.frame.z) < 3) continue;
    const turn = Math.round((Math.atan2(-(q[1]![2] - q[0]![2]), q[1]![0] - q[0]![0]) * 2) / Math.PI) * (Math.PI / 2);
    for (const c of q) walls.set(String(turn), [...(walls.get(String(turn)) ?? []), c.map((n, k) => n + (mid[k]! - n) * 0.12) as unknown as Vec]);
  }
  it('shows its windows whole on every wall that looks at the camera, clear of the roof edge', () => {
    let shown = 0;
    for (const h of HEADINGS) for (const [turn, spots] of walls) { if (Math.cos(h - Number(turn)) < 0.3) continue; shown++; const hidden = spots.filter((p) => hits(solids, p, toCamera(h)).length > 0).length; expect(hidden / spots.length, `${turn} at ${h.toFixed(2)}`).toBeLessThan(0.08); }
    expect(shown).toBeGreaterThanOrEqual(6);
  });
  it('gives them more than half the height of the wall, with a pale frame', () => { const { low, high, wide } = S.plainBrick.panes; expect((high - low) / 6).toBeGreaterThan(0.5); expect(wide).toBeGreaterThan(2); expect(brick.solid.colors).toContain(S.plainBrick.frame.color); });
});

describe('the planting bed at night', () => {
  const bed = site.standing.find((s) => s.kind === 'bed')!, { width, height } = map.bounds.frame, size = { width, height }, w = Math.ceil(width / 2), h = Math.ceil(height / 2), all = showcaseLights(map), own = all.find((l) => Math.hypot(l.at[0] - bed.at[0], l.at[1] - bed.at[1]) < 0.5)!;
  it('has light of its own that ends at the pale ring round it, so no other pool changes', () => {
    expect(own.reach).toBeLessThanOrEqual(S.bed.r + S.bed.ring);
    const now = lightField(all, size, w, h), before = lightField(all.filter((l) => l !== own), size, w, h); let lit = 0;
    now.forEach((v, i) => { if (v === before[i]) return; lit++; const p = i >> 2; expect(Math.hypot(((p % w) + 0.5) * (width / w) - width / 2 - bed.at[0], (Math.floor(p / w) + 0.5) * (height / h) - height / 2 - bed.at[1])).toBeLessThan(S.bed.r + S.bed.ring); });
    expect(lit).toBeGreaterThan(20);
    for (const l of all) if (l !== own) expect(Math.hypot(l.at[0] - bed.at[0], l.at[1] - bed.at[1])).toBeGreaterThan(own.reach);
  });
});

describe('the name on the information post', () => {
  it('has letters that can be read at the zoom the page opens with', () => {
    const { board } = S.post, tall = (board.high / 2) * 0.72 * Math.cos(PITCH), dots = 900 / STYLE.camera.home.height;
    expect(tall * dots).toBeGreaterThan(5.5);
    // It hangs over people's heads, clear of the umbrella and the lamps.
    expect(board.y).toBeGreaterThan(2.3);
    const post = site.standing.find((s) => s.kind === 'post')!;
    for (const s of site.standing) if (s !== post) expect(Math.hypot(s.at[0] - post.at[0], s.at[1] - post.at[1])).toBeGreaterThan(board.wide / 2 + 1);
  });
});
