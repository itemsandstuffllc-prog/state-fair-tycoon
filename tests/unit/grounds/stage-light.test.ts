import { DataTexture } from 'three';
import { describe, expect, it } from 'vitest';
import { actOn, castAt } from '../../../src/crowd/performers.ts';
import { spotTurn } from '../../../src/grounds/features.ts';
import { headingOf } from '../../../src/grounds/camera.ts';
import { furnitureOf } from '../../../src/grounds/layout.ts';
import { LIGHTS, StageLights, stageLight, stagePools } from '../../../src/grounds/lights.ts';
import { ROOFS, fadeStep, roofedStages, showOf } from '../../../src/grounds/roofs.ts';
import { StageTrees, inTheWay } from '../../../src/grounds/stage-trees.ts';
import type { StageTree } from '../../../src/grounds/stage-trees.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { map, walks } from '../crowd/grounds.ts';

const stages = roofedStages(map), { oaks, pines } = furnitureOf(map).trees, s = STYLE.camera, trees = (): StageTrees => new StageTrees(stages, { oak: oaks, pine: pines }, s), none = (): void => {};
const timber = stages.findIndex((q) => q.look === 'timber-stage'), DT = 1 / 60;

describe('the trees round an open stage', () => {
  it('are in the way from one side only, before the stage and close to it', () => {
    const stage = { ...stages[timber]!, look: 'gazebo' }, a = headingOf({ x: 0, z: 0, height: 0, turn: 0 }, s), at = (out: number, side = 0): { x: number; z: number; turn: number } => ({ x: stage.at[0] + Math.sin(a) * out + Math.cos(a) * side, z: stage.at[1] + Math.cos(a) * out - Math.sin(a) * side, turn: 0 });
    expect(inTheWay('oak', at(12), stage, a, s.pitch)).toBe(true);
    // Behind the audience's ground, far before it, or off to a side, it hides nobody.
    for (const t of [at(-16), at(32), at(0, 22), at(0, -22)]) expect(inTheWay('oak', t, stage, a, s.pitch)).toBe(false);
    expect(inTheWay('oak', at(-16), stage, a + Math.PI, s.pitch)).toBe(true);
  });
  it('are a few, never the park', () => {
    const { trees: list } = trees();
    expect(list.length).toBeGreaterThan(5); expect(list.length).toBeLessThan(40);
    stages.forEach((_, k) => { for (const turn of [0, 1, 2, 3]) { const heading = headingOf({ x: 0, z: 0, height: 0, turn }, s); expect(list.filter((t) => t.stage === k && inTheWay(t.kind, t.tree, stages[k]!, heading, s.pitch)).length).toBeLessThan(13); } });
  });
  it('are whole while no stage is open, or another one is', () => {
    const t = trees();
    expect(t.watch(-1, 0, 9, none)).toBe(false); expect(t.mesh.visible).toBe(false);
    t.watch(stages.findIndex((q) => q.look === 'gazebo'), 0, 9, none);
    t.trees.forEach((q, i) => { if (q.stage === timber) expect(t.faded[i]).toBe(0); });
  });
  it('fade in step with the roof, never by a jump, and come back', () => {
    const t = trees(), heading = headingOf({ x: 0, z: 0, height: 0, turn: 0 }, s), told: string[] = [], swap = (q: StageTree, ghost: boolean): void => { told.push(`${q.kind}${q.index} ${ghost}`); };
    let roof = 0;
    for (const open of [true, false]) {
      for (let i = 0; i < 40; i++) {
        const was = [...t.faded];
        t.watch(open ? timber : -1, 0, DT, swap); roof = fadeStep(roof, open, DT);
        t.trees.forEach((q, k) => { const way = q.stage === timber && inTheWay(q.kind, q.tree, stages[timber]!, heading, s.pitch); expect(t.faded[k]).toBeCloseTo(way ? roof : 0, 9); expect(Math.abs(showOf(t.faded[k]!, ROOFS.trees.least) - showOf(was[k]!, ROOFS.trees.least))).toBeLessThan(0.08); });
      }
      expect(t.mesh.visible).toBe(open);
    }
    // Each is swapped for its ghost once, and back once.
    expect(told.filter((w) => w.endsWith('true')).length).toBe(told.length / 2); expect(new Set(told).size).toBe(told.length);
  });
  it('change sides once when the view turns', () => {
    const t = trees();
    t.watch(timber, 0, 9, none);
    const before = [...t.faded];
    expect(t.watch(timber, 0.4, DT, none)).toBe(false);
    expect(t.watch(timber, 1, 9, none)).toBe(true); expect(t.faded).not.toEqual(before);
  });
});

describe('the lights of a stage', () => {
  const { lead, tail } = LIGHTS.stage, places = walks.places.flatMap((p, i) => (p.deck ? [{ p, i }] : []));
  it('are full for a whole act, come up just before and go down just after, and are off between', () => {
    for (const { i } of places) for (let h = 0; h < 14; h += 0.01) {
      const up = stageLight(i, h), on = actOn(i, h) !== null, near = actOn(i, h + lead) !== null || actOn(i, h - tail) !== null;
      if (on) expect(up).toBe(1); else if (!near) expect(up).toBe(0); else { expect(up).toBeGreaterThanOrEqual(0); expect(up).toBeLessThanOrEqual(1); }
    }
  });
  it('never step', () => { for (const { i } of places) { let last = stageLight(i, 0); for (let h = 0; h < 14; h += 0.0005) { const up = stageLight(i, h); expect(Math.abs(up - last)).toBeLessThan(0.02); last = up; } } });
  it('fall on the theater, the gazebo and the timber stage, on the performers and not on the back rows', () => {
    const lit = stages.filter((q) => stagePools(q).length); expect(lit.map((q) => q.look).sort()).toEqual(['amphitheater', 'gazebo', 'timber-stage']);
    for (const { p, i } of places) {
      const stage = stages.find((q) => q.id === p.id)!, pools = stagePools(stage), light = (x: number, z: number): number => pools.reduce((sum, l) => sum + l.power * Math.max(0, 1 - Math.hypot(l.at[0] - x, l.at[1] - z) / l.reach) ** 2, 0);
      if (!pools.length) continue;
      for (let h = 0; h < 14; h += 0.1) for (const q of castAt(p.deck!, i, h, 3)) if (q.speed === 0) expect(light(q.x, q.z), p.id).toBeGreaterThan(0.6);
      expect(light(p.deck!.x + Math.sin(p.deck!.turn) * 16, p.deck!.z + Math.cos(p.deck!.turn) * 16)).toBe(0);
    }
  });
  it('are put on the picture of the lights and taken off again without a trace', () => {
    const size = { width: map.bounds.frame.width, height: map.bounds.frame.height }, w = Math.ceil(size.width / 2), h = Math.ceil(size.height / 2), bytes = new Uint8Array(w * h * 4).fill(40), picture = new DataTexture(bytes, w, h), lights = new StageLights(stages.map((q) => ({ ...q, turn: 0 })), picture, size), before = bytes.slice(), k = stages.findIndex((q) => q.look === 'gazebo');
    expect(lights.set(k, 0)).toBe(false); expect(lights.set(k, 1)).toBe(true);
    const lit = bytes.reduce((n, v, i) => n + (v !== before[i] ? 1 : 0), 0);
    expect(lit).toBeGreaterThan(50); expect(lit).toBeLessThan(500); expect(bytes.every((v, i) => v >= before[i]!)).toBe(true);
    // The first time all of it goes to the graphics card, and after that only that much.
    expect(picture.updateRanges).toHaveLength(0);
    picture.onUpdate!(picture); lights.set(k, 0.5);
    expect(picture.updateRanges.length).toBeGreaterThan(0);
    // Only that much is sent to the graphics card.
    expect(picture.updateRanges.reduce((n, r) => n + r.count, 0)).toBeLessThan(700);
    lights.set(k, 0); expect(bytes.every((v, i) => v === before[i])).toBe(true);
  });
});

describe('the timber stage', () => {
  it('looks at its audience, with the pond at its back', () => {
    const { deck } = walks.places.find((p) => p.id === 'timber-amphitheater')!, turn = spotTurn(map, map.stages.find((q) => q.id === 'timber-amphitheater')!);
    expect(Math.cos(turn - deck!.turn)).toBeGreaterThan(0.97);
  });
});
