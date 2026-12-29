import type { Material, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { drawBuildings, newParts } from '../../../src/grounds/buildings.ts';
import { drawSpots } from '../../../src/grounds/features.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import data from '../../../src/grounds/map.json';
import { ROOFS, StageRoofs, fadeStep, markerSize, roofedStages, showOf, stageOn, stageOf } from '../../../src/grounds/roofs.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), stages = roofedStages(map), parts = newParts();
drawBuildings(parts, map); drawSpots(parts, map);
const view = (k: number, height: number, off = 0): { x: number; z: number; height: number; turn: number } => ({ x: stages[k]!.at[0] + off, z: stages[k]!.at[1], height, turn: 0 }), WIDE = 1.55, HOME = STYLE.camera.home.height;

describe('the stages with a roof', () => {
  it('are the four outdoor ones, and their roofs are drawn apart from the rest', () => {
    expect(stages.map((s) => s.id).sort()).toEqual(['clocktower-amphitheater', 'redbird-stage-2', 'stage-gazebo', 'timber-amphitheater']);
    const of = Array.from({ length: parts.cover.triangles }, (_, i) => { const p = parts.cover.points, mid = (n: number): number => (p[i * 9 + n]! + p[i * 9 + n + 3]! + p[i * 9 + n + 6]!) / 3; return { k: stageOf(stages, mid(0), mid(2)), x: mid(0), z: mid(2), y: Math.min(p[i * 9 + 1]!, p[i * 9 + 4]!, p[i * 9 + 7]!) }; });
    expect(new Set(of.map((t) => t.k)).size).toBe(4);
    // Every piece belongs to a stage it stands over, and none reaches down to where somebody stands, but for a back wall.
    for (const t of of) expect(Math.hypot(t.x - stages[t.k]!.at[0], t.z - stages[t.k]!.at[1])).toBeLessThan(ROOFS.clear + 2);
    for (const t of of) if (stages[t.k]!.id !== 'redbird-stage-2') expect(t.y).toBeGreaterThan(3.9);
  });
});

describe('the fade of a roof', () => {
  it('is nothing from the usual height and from far, at any stage and in any window', () => {
    stages.forEach((_, k) => { for (const h of [HOME, HOME * 1.5, 400, 1500]) for (const was of [-1, k]) expect(stageOn(stages, view(k, h), WIDE, was)).toBe(-1); expect(stageOn(stages, view(k, HOME / STYLE.camera.zoomStep), WIDE, -1)).toBe(-1); });
    expect(showOf(0)).toBe(1);
  });
  it('is whole within the close range, and at the height that the search box flies to', () => {
    stages.forEach((_, k) => { for (const h of [STYLE.camera.closest, 36, 50, 70]) expect(stageOn(stages, view(k, h), WIDE, -1)).toBe(k); });
    // An upright phone shows as much across at more than twice the height.
    expect(stageOn(stages, view(0, 70 / 0.46), 0.46, -1)).toBe(0); expect(stageOn(stages, view(0, HOME * 1.15 / 0.46), 0.46, -1)).toBe(-1);
    expect(showOf(1)).toBeCloseTo(ROOFS.least, 9);
  });
  it('leaves alone a stage that the view is not on', () => {
    stages.forEach((_, k) => { expect(stageOn(stages, view(k, 30, 60), WIDE, k)).not.toBe(k); expect(stageOn(stages, view(k, 70, 80), WIDE, k)).not.toBe(k); });
    const roofs = new StageRoofs(stages, parts.cover);
    roofs.watch(view(0, 30), WIDE, 9);
    expect(roofs.faded).toEqual([1, 0, 0, 0]);
  });
  it('does not flicker at the edge of the range', () => {
    const between = (ROOFS.open + ROOFS.shut) / 2;
    expect(stageOn(stages, view(1, between), WIDE, -1)).toBe(-1); expect(stageOn(stages, view(1, between), WIDE, 1)).toBe(1);
  });
  it('takes the time in the data file, there and back, and never steps', () => {
    const roofs = new StageRoofs(stages, parts.cover), dt = 1 / 60, run = (height: number): number => { let n = 0, last = showOf(roofs.faded[2]!); while (roofs.watch(view(2, height), WIDE, dt) && n < 1000) { n++; const now = showOf(roofs.faded[2]!); expect(Math.abs(now - last)).toBeLessThan(0.08); expect(height < 50 ? now <= last : now >= last).toBe(true); last = now; } return n * dt; };
    expect(run(30)).toBeCloseTo(ROOFS.seconds, 1); expect(roofs.faded[2]).toBe(1);
    expect(run(HOME)).toBeCloseTo(ROOFS.seconds, 1); expect(roofs.faded[2]).toBe(0);
    expect(roofs.watch(view(2, HOME), WIDE, dt)).toBe(false);
    expect(fadeStep(0.4, true, 0)).toBe(0.4);
  });
  it('leaves the stage lights, which are the only other thing in the cover', () => {
    const [roof, lamps] = new StageRoofs(stages, parts.cover).meshes as [Mesh, Mesh], count = (m: Mesh): number => m.geometry.getAttribute('position').count / 3, look = (k: number): string => stages[k]!.look;
    expect(count(roof) + count(lamps)).toBe(parts.cover.triangles);
    expect([...new Set(lamps.geometry.getAttribute('stage').array)].map(look).sort()).toEqual(['amphitheater', 'gazebo', 'timber-stage']);
    expect((lamps.material as Material).transparent).toBe(false); expect(roof.castShadow).toBe(true); expect(lamps.castShadow).toBe(false);
  });
  it('takes the shadow of a roof away once, half way', () => {
    const roofs = new StageRoofs(stages, parts.cover);
    let changes = 0, before = roofs.shadows;
    for (let i = 0; i < 60; i++) { roofs.watch(view(3, 30), WIDE, 1 / 60); if (roofs.shadows !== before) { changes++; before = roofs.shadows; expect(roofs.faded[3]).toBeGreaterThan(0.45); expect(roofs.faded[3]).toBeLessThan(0.6); } }
    expect(changes).toBe(1);
  });
});

describe('the markers over a stage', () => {
  it('shrink away with the roof, and no others do', () => {
    const at = stages[0]!.at, faded = [0, 0.5, 1].map((f) => markerSize(stages, [f, 0, 0, 0], at));
    expect(faded[0]).toBe(1); expect(faded[1]).toBeGreaterThan(0); expect(faded[1]).toBeLessThan(1); expect(faded[2]).toBe(0);
    expect(markerSize(stages, [1, 1, 1, 1], [at[0] + ROOFS.clear + 1, at[1]])).toBe(1);
  });
});
