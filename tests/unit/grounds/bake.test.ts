import { AnimationClip, Bone, BufferAttribute, BufferGeometry, Group, MeshBasicMaterial, QuaternionKeyframeTrack, Skeleton, SkinnedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import baked from '../../../src/grounds/models.json';
import recipes from '../../../tools/models/models.json';
import { ALLOWED, bake, clipOf, evenly, poseAt, readObj } from '../../../tools/models/bake.ts';
import type { Baked, Soup } from '../../../tools/models/bake.ts';

const models = baked.models as unknown as Record<string, Baked>, listed = { ...recipes.animals, ...recipes.things } as Record<string, { length: number; parts: Record<string, string> }>;
/** The points of one pose in metres. */
const pointsOf = (m: Baked, pose: number): number[] => m.poses[pose]!.points.map((v, i) => (v + (pose ? m.poses[0]!.points[i]! : 0)) * baked.unit);
const axis = (points: readonly number[], k: number): number[] => points.filter((_, i) => i % 3 === k);
const span = (v: readonly number[]): number => Math.max(...v) - Math.min(...v);

/** A small animal made here: a body triangle, and a head triangle on a bone that the idle clip nods. It looks along +z and stands 5 above the ground. */
function toy(): { root: Group; clips: AnimationClip[] } {
  const g = new BufferGeometry(), at = [0, 5, -100, 20, 5, -100, 0, 45, 0, 0, 45, 0, 20, 45, 100, 0, 45, 100];
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array([0, 0, 0, 1, 1, 1].flatMap((b) => [b, 0, 0, 0])), 4));
  g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(at.slice(0, 6).flatMap(() => [1, 0, 0, 0])), 4));
  g.addGroup(0, 3, 0); g.addGroup(3, 3, 1);
  const body = new Bone(), head = new Bone(), mesh = new SkinnedMesh(g, [new MeshBasicMaterial({ name: 'White' }), new MeshBasicMaterial({ name: 'Black' })]), root = new Group();
  body.name = 'Body'; head.name = 'Head'; head.position.set(0, 45, 0); body.add(head); mesh.add(body); root.add(mesh); root.updateMatrixWorld(true);
  mesh.bind(new Skeleton([body, head]));
  const s = Math.sin(0.25), nod = (name: string): AnimationClip => new AnimationClip(name, 2, [new QuaternionKeyframeTrack('Head.quaternion', [0, 1, 2], [0, 0, 0, 1, s, 0, 0, Math.cos(0.25), 0, 0, 0, 1])]);
  return { root, clips: ['Idle', 'Death', 'Jump', 'Run', 'WalkSlow'].map((n) => nod(`Armature|${n}`)) };
}
const recipe = { length: 2, unit: 0.002, parts: { White: 'coat', Black: 'dark' } };

describe('the bake', () => {
  it('takes no pose from a clip that is not allowed', () => {
    const { root, clips } = toy();
    expect(ALLOWED).toEqual(['Idle', 'WalkSlow']);
    for (const name of ['Death', 'Jump', 'Run', 'Walk']) { expect(() => clipOf(clips, name)).toThrow(/may not/); expect(() => poseAt(root, clips, { name, clip: name, at: 0 })).toThrow(/may not/); expect(() => evenly(clips, name, 8)).toThrow(/may not/); }
    expect(evenly(clips, 'WalkSlow', 8).map((m) => m.at)).toEqual([0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75]);
  });
  it('moves the corners with the bones, at a moment of the clip and with a turn on top', () => {
    const { root, clips } = toy(), nose = (s: Soup): number[] => s.points.slice(-3);
    expect(nose(poseAt(root, clips, { name: 'a', clip: 'Idle', at: 0 }))[1]).toBeCloseTo(45);
    expect(nose(poseAt(root, clips, { name: 'b', clip: 'Idle', at: 1 }))[1]).toBeCloseTo(45 - 100 * Math.sin(0.5));
    const low = nose(poseAt(root, clips, { name: 'c', clip: 'Idle', at: 0, bend: { Head: [30, 0, 0] } })), side = nose(poseAt(root, clips, { name: 'd', clip: 'Idle', at: 0, bend: { Head: [0, 30, 0] } }));
    expect(low[1]).toBeCloseTo(-5); expect(side[0]).toBeCloseTo(50); expect(side[1]).toBeCloseTo(45);
    // One pose leaves nothing behind for the next.
    expect(nose(poseAt(root, clips, { name: 'a', clip: 'Idle', at: 0 }))[1]).toBeCloseTo(45);
  });
  it('scales to the length asked for, stands every pose on the ground, and shares corners', () => {
    const { root, clips } = toy(), moments = [{ name: 'a', clip: 'Idle', at: 0 }, { name: 'b', clip: 'Idle', at: 0, bend: { Body: [10, 0, 0] } }], m = bake(moments.map((moment) => ({ moment, soup: poseAt(root, clips, moment) })), recipe);
    expect(span(axis(m.poses[0]!.points, 2)) * 0.002).toBeCloseTo(2, 2);
    for (const k of [0, 1]) expect(Math.min(...axis(m.poses[k]!.points.map((v, i) => v + (k ? m.poses[0]!.points[i]! : 0)), 1))).toBe(0);
    expect(m.parts).toEqual({ coat: [0, 1, 2], dark: [2, 3, 4] });
    expect(m.poses[0]!.points.length).toBe(15);
  });
  it('gives part of a part its own name, and stops at a material it does not know', () => {
    const { root, clips } = toy(), moment = { name: 'a', clip: 'Idle', at: 0 }, poses = [{ moment, soup: poseAt(root, clips, moment) }];
    expect(Object.keys(bake(poses, { ...recipe, splits: [{ from: 'dark', to: 'snout', low: [null, null, -0.1] }] }).parts)).toEqual(['coat', 'snout']);
    expect(() => bake(poses, { ...recipe, parts: { White: 'coat' } })).toThrow(/Black/);
  });
  it('reads corners, faces and materials from an OBJ file and nothing else', () => {
    const soup = readObj('mtllib x.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvn 0 0 1\nusemtl a\nf 1//1 2//1 3//1 4//1\nusemtl b\nf -4 -3 -2\n');
    expect(soup.materials).toEqual(['a', 'a', 'b']);
    expect(soup.points.slice(9, 18)).toEqual([0, 0, 0, 1, 1, 0, 0, 1, 0]);
    expect(() => readObj('v 0 0 0\nf 1 2 3')).toThrow(/not there/);
  });
});

describe('the baked models', () => {
  it('are the ones asked for, at their lengths, with their feet on the ground in every pose', () => {
    expect(Object.keys(models)).toEqual(Object.keys(listed));
    for (const [name, m] of Object.entries(models)) {
      expect(m.length, name).toBe(listed[name]!.length);
      expect(span(axis(pointsOf(m, 0), 2)), name).toBeCloseTo(m.length, 2);
      m.poses.forEach((p, k) => expect(Math.min(...axis(pointsOf(m, k), 1)), `${name} ${p.name}`).toBe(0));
    }
    const tall = (name: string): number => span(axis(pointsOf(models[name]!, 0), 1));
    expect(tall('llama')).toBeGreaterThan(tall('sheep') * 1.4);
  });
  it('hold no pose from a clip that is not allowed', () => {
    for (const [name, m] of Object.entries(models)) for (const p of m.poses) if (name !== 'cart') expect(ALLOWED, name).toContain(p.clip);
    expect(JSON.stringify(baked)).not.toMatch(/death|jump|run/i);
    for (const name of ['cow', 'horse']) expect(models[name]!.poses.filter((p) => p.clip === 'WalkSlow')).toHaveLength(8);
  });
  it('have no more triangles than their sources, all with corners that exist, in whole numbers', () => {
    for (const [name, m] of Object.entries(models)) {
      const ids = Object.values(m.parts).flat(), corners = m.poses[0]!.points.length / 3;
      expect(ids.length / 3, name).toBeLessThanOrEqual(m.source);
      expect(ids.every((i) => i >= 0 && i < corners), name).toBe(true);
      expect(m.poses.every((p) => p.points.length === corners * 3 && p.points.every(Number.isInteger)), name).toBe(true);
    }
  });
  it('have standing poses that can be told apart', () => {
    for (const [name, m] of Object.entries(models)) {
      const still = m.poses.filter((p) => p.clip === 'Idle');
      if (name === 'cart') continue;
      expect(still.length, name).toBeGreaterThanOrEqual(3);
      // The furthest any corner moves, against the length of the animal.
      for (const p of still.slice(1)) expect((Math.max(...p.points.map(Math.abs)) * baked.unit) / m.length, `${name} ${p.name}`).toBeGreaterThan(0.06);
    }
  });
});
