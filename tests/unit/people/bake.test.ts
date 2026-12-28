import { Bone, Group, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import data from '../../../src/people/people.json';
import recipes from '../../../tools/people/people.json';
import { drawnIn, packed, thinned, written } from '../../../tools/people/body.ts';
import type { Loose } from '../../../tools/people/body.ts';
import { ALLOWED, cutLoop, fileOf, inPlace, sampled, unlike, writtenClip } from '../../../tools/people/clips.ts';
import { BONES, FINGERS, bonesIn, keptBone, plainName, twoWeights } from '../../../tools/people/fbx.ts';
import type { Film, Pose } from '../../../tools/people/fbx.ts';
import { covered, filled, onSheet, paintPerson, readTga, wiped } from '../../../tools/people/picture.ts';
import type { Picture } from '../../../tools/people/picture.ts';

const FORBIDDEN = /drunk|injur|bruis|angry|nervous|cough|fight|punch|kick|shoot|gun|weapon|fall|die|dying|death|lying|lie_/i;

/** A skeleton as the library names it, with a finger and a face bone that the game does not keep. */
function skeleton(name: string, without = ''): Group {
  const g = new Group(), made: Bone[] = [];
  BONES.forEach((b, i) => { if (b.name === without) return; const bone = new Bone(); bone.name = `${name}_${b.name}`; made[i] = bone; (made[b.from] ?? g).add(bone); });
  const finger = new Bone(), eye = new Bone();
  finger.name = `${name}_L_Finger11`; eye.name = `${name}_LEye`;
  made[BONES.findIndex((b) => b.name === 'L_Hand')]?.add(finger); made[5]?.add(eye);
  return g;
}

/** A clip of a skeleton whose bones all sway together. Way is how far it goes. */
function film(seconds: number, way: number, sway: (t: number) => number): Film {
  const n = Math.round(seconds * 30);
  return { seconds, hands: [], poses: Array.from({ length: n + 1 }, (_, i): Pose => { const t = i / n, q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), sway(t)); return { places: BONES.map((_b, k) => new Vector3(0, 1 - k * 0.04, way * t)), turns: BONES.map(() => q.clone()) }; }) };
}

describe('the reader of the avatars', () => {
  it('finds every bone, whatever number the skeleton has', () => {
    for (const name of ['Bip01', 'Bip02']) expect(bonesIn(skeleton(name)).map((b) => plainName(b.name))).toEqual(BONES.map((b) => b.name));
    expect(BONES).toHaveLength(22);
    BONES.forEach((b, i) => expect(b.from).toBeLessThan(i));
  });
  it('refuses a file that lacks one', () => { expect(() => bonesIn(skeleton('Bip01', 'R_Calf'))).toThrow(/R_Calf/); });
  it('gives fingers to the hand and the face to the head', () => {
    const all: Bone[] = [];
    skeleton('Bip01').traverse((o) => { if (o instanceof Bone) all.push(o); });
    const of = (n: string): string => BONES[keptBone(all.find((b) => b.name.endsWith(n))!)]!.name;
    expect([of('Finger11'), of('LEye'), of('L_Toe0')]).toEqual(['L_Hand', 'Head', 'L_Toe0']);
    expect(FINGERS).toHaveLength(30);
  });
  it('keeps the two heaviest bones, with weights that add up to one', () => {
    const two = twoWeights([[4, 0.3], [9, 0.2], [4, 0.1], [7, 0.4]]);
    expect(two.map(([b]) => b)).toEqual([4, 7]);
    expect(two[0]![1] + two[1]![1]).toBeCloseTo(1, 12);
    expect(twoWeights([[3, 0.5]])).toEqual([[3, 1]]);
    expect(() => twoWeights([])).toThrow(/no bone/);
  });
});

describe('the clips', () => {
  it('come only from the list, and a forbidden one is refused by name', () => {
    expect(fileOf('walk_stroll_01', 'f')).toBe('f_walk_stroll_01.max.fbx');
    for (const name of ['walk_drunk_01', 'idle_injured_01', 'gestic_talk_angry_01', 'idle_nervous_01', 'walk_stroll_03', 'cough_01']) expect(() => fileOf(name, 'm')).toThrow(/may not be baked/);
    for (const name of ALLOWED) expect(name).not.toMatch(FORBIDDEN);
    expect(Object.keys(recipes.clips).filter((c) => !ALLOWED.includes(c))).toEqual([]);
    expect(Object.keys(data.clips).filter((c) => !ALLOWED.includes(c))).toEqual([]);
    expect(Object.keys(data.clips).join()).not.toMatch(FORBIDDEN);
  });
  it('that walk stay in place, and end as they begin', () => {
    // The end is a little off the start, as captured walks are.
    const loop = inPlace(film(1.2, 1.4, (t) => Math.sin(t * 2 * Math.PI) * 0.4 + t * 0.05));
    expect(loop.travel).toBeCloseTo(1.4, 9);
    expect(unlike(loop.poses[0]!, loop.poses.at(-1)!)).toBeLessThan(1e-6);
    for (const p of loop.poses) expect(Math.abs(p.places[0]!.z)).toBeLessThan(1e-9);
  });
  it('that drift to one side are refused', () => { const f = film(1, 1, () => 0); f.poses.at(-1)!.places[0]!.x = 0.4; expect(() => inPlace(f)).toThrow(/straight/); });
  it('that are long are cut where the end is most like the start', () => {
    const loop = cutLoop(film(20, 0, (t) => Math.sin(t * 2 * Math.PI * 4) * 0.5), 4, 7);
    expect(loop.seconds).toBeCloseTo(5, 1);
    expect(unlike(loop.poses[0]!, loop.poses.at(-1)!)).toBeLessThan(1e-6);
  });
  it('keep their first and last pose when fewer are taken', () => { const a = inPlace(film(1, 1, (t) => Math.sin(t * 6.283))), b = sampled(a, 20); expect(b.poses).toHaveLength(21); expect(unlike(a.poses[5]!, sampled(a, 30).poses[5]!)).toBeLessThan(1e-6); });
  it('are written as whole numbers that add up again', () => {
    const c = writtenClip(sampled(inPlace(film(1, 1, (t) => Math.sin(t * 6.283))), 10), 0.001, 0.0001);
    expect(c.frames).toBe(11);
    expect(c.moves.every(Number.isInteger)).toBe(true);
    expect(c.moves.slice(c.frames, c.frames * 2).reduce((a, b) => a + b, 0)).toBe(1000);
  });
});

describe('cloth under a long top', () => {
  it('is drawn in by what the list says, and nothing else moves', () => {
    // A flat patch that faces up, half of it inside the box.
    const m: Loose = { points: [[0, 0, 0], [0, 0, 1], [1, 0, 0], [5, 0, 0], [5, 0, 1], [6, 0, 0]].map((p) => new Vector3(...p)), uvs: [[0.1, 0.1], [0.1, 0.2], [0.2, 0.1], [0.8, 0.1], [0.8, 0.2], [0.9, 0.1]], bones: [], first: [], faces: [0, 1, 2, 3, 4, 5] }, sheet = { size: 512, maps: { body: [0, 0, 512, 512] as const } };
    const out = drawnIn(m, sheet, [{ map: 'body', box: [0, 0, 0.5, 0.5], by: 0.02 }]);
    expect(out.points.map((p) => +p.y.toFixed(6))).toEqual([-0.02, -0.02, -0.02, 0, 0, 0]);
    expect(m.points.every((p) => p.y === 0)).toBe(true);
    expect(drawnIn(m, sheet, []).points).toEqual(m.points);
  });
});

describe('a thinned body', () => {
  // A ball of 1,520 triangles.
  const ball: Loose = { points: [], uvs: [], bones: [], first: [], faces: [] }, n = 20, m = 40;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const a = (i / m) * 2 * Math.PI, b = (j / n) * Math.PI; ball.points.push(new Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a))); ball.uvs.push([i / m, j / n]); ball.bones.push([0, 1]); ball.first.push(0.7); }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; if (j) ball.faces.push(a, a + 1, b); if (j < n - 1) ball.faces.push(a + 1, b + 1, b); }
  it('has about the triangles asked for, and only the corners it uses', async () => {
    const t = await thinned(ball, 300);
    expect(t.faces.length / 3).toBeGreaterThan(200);
    expect(t.faces.length / 3).toBeLessThan(335);
    expect(new Set(t.faces).size).toBe(t.points.length);
  });
  it('is written in whole numbers, new corners as 0', () => { const w = written(packed(ball), 0.001, 2048); expect([...w.points, ...w.uvs, ...w.bones, ...w.first, ...w.faces].every(Number.isInteger)).toBe(true); expect(w.faces.filter((f) => f === 0)).toHaveLength(w.first.length); });
});

describe('the pictures', () => {
  const plain = (size: number, color: (x: number, y: number) => number[]): Picture => { const each = color(0, 0).length, dots = new Uint8Array(size * size * each); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) dots.set(color(x, y), (y * size + x) * each); return { width: size, height: size, each, dots }; };
  it('are read from a TGA the right way up and in the right order of colours', () => {
    const file = new Uint8Array(18 + 12); file[2] = 2; file[12] = 2; file[14] = 2; file[16] = 24;
    file.set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 18);
    expect([...readTga(file).dots]).toEqual([9, 8, 7, 12, 11, 10, 3, 2, 1, 6, 5, 4]);
    file[2] = 10;
    expect(() => readTga(file)).toThrow(/cannot be read/);
  });
  it('have a place for every map', () => { const sheet = { size: 100, maps: { body: [0, 0, 100, 60] as const } }; expect(onSheet(sheet, 'body', 0.5, 1)).toEqual([0.5, 0]); expect(onSheet(sheet, 'body', 0, 0)).toEqual([0, 0.6]); expect(() => onSheet(sheet, 'tail', 0, 0)).toThrow(/no room/); });
  it('fill the empty ground with what is near', () => { const size = 8, dots = new Float32Array(64).fill(0), known = new Float32Array(64); dots[0] = 5; known[0] = 1; expect([...filled(dots, 1, known, size)].every((v) => Math.abs(v - 5) < 1e-5)).toBe(true); });
  it('lose a label that is painted over', () => { const p = plain(20, (x, y) => (x > 7 && x < 12 && y > 7 && y < 12 ? [255, 255, 255] : [40, 50, 60])); wiped(p, [0.35, 0.35, 0.3, 0.3]); expect(new Set(p.dots)).toEqual(new Set([40, 50, 60])); });
  it('tell cloth from skin, and keep what is said by hand', () => {
    const sheet = { size: 32, maps: { body: [0, 0, 32, 32] as const } }, skin = [210, 160, 130], cloth = [40, 60, 150], map = (): Picture => plain(64, (x) => (x < 32 ? skin : cloth)), quad = (x0: number, x1: number, y0: number, y1: number, kind: number) => [{ at: [[x0, y0], [x1, y0], [x1, y1]] as const, kind }, { at: [[x0, y0], [x1, y1], [x0, y1]] as const, kind }];
    const patches = [...quad(0, 1, 0.25, 1, 1)], hands = quad(0, 0.4, 0, 0.2, 0), at = (p: Picture, x: number, y: number): number[] => [...p.dots.subarray((y * p.width + x) * 3, (y * p.width + x) * 3 + 3)], done = paintPerson(sheet, { body: map() }, patches, hands, {});
    expect(at(done.marks, 3, 10)[0]).toBeLessThan(30);
    expect(at(done.marks, 12, 10)[0]).toBeGreaterThan(225);
    expect(done.mean[0]).toBeGreaterThan(0.03); expect(done.mean[0]).toBeLessThan(0.06); expect(done.mean[1]).toBe(0);
    const forced = paintPerson(sheet, { body: map() }, patches, hands, { force: [{ map: 'body', box: [0.5, 0, 0.5, 1], kind: 0 }] });
    expect(at(forced.marks, 12, 10)[0]).toBeLessThan(30);
    expect(covered(patches, 32)[0]).toBe(255);
  });
});
