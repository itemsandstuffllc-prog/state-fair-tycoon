import { deflateSync } from 'node:zlib';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import baked from '../../../src/grounds/models.json';
import livestock from '../../../src/grounds/livestock.json';
import recipes from '../../../tools/models/models.json';
import { bake, readObj } from '../../../tools/models/bake.ts';
import { readGlb, readPng } from '../../../tools/models/glb.ts';
import type { Picture } from '../../../tools/models/glb.ts';
import { ALLOWED, bakeAnimal, clipOf, colorAt, nodesAt, thinned } from '../../../tools/models/rig.ts';
import type { BakedAnimal } from '../../../tools/models/rig.ts';

const animals = livestock.animals as unknown as Record<string, BakedAnimal>, KINDS = ['cow', 'pig', 'sheep', 'goat', 'horse', 'donkey', 'alpaca', 'rabbit', 'chicken', 'duck', 'goose'];
/** Adds up a run of differences. Each number is what it differs from the one this many places before. */
const summed = (list: readonly number[], apart = 1): number[] => { const out: number[] = []; list.forEach((n, i) => out.push(n + (out[i - apart] ?? 0))); return out; };
/** One number of one bone through a whole clip, in the file's units. */
const run = (a: BakedAnimal, clip: string, bone: number, k: number): number[] => { const { frames, moves } = a.clips[clip]!, from = (bone * 7 + k) * frames; return summed(moves.slice(from, from + frames)); };

/** A small animal made here as a GLB file: a body on the root bone, a head that the clips nod, and a bell under the neck. It looks along +z. */
function toyGlb(names: readonly string[] = ['Idle', 'Walk', 'Eat', 'Call', 'Run', 'Hit', 'Death'], weight = 1): Uint8Array {
  const parts: Buffer[] = [], bufferViews: object[] = [], accessors: object[] = [];
  let long = 0;
  const put = (values: number[], type: string, each: number, componentType = 5126): number => {
    const data = Buffer.from(componentType === 5126 ? new Float32Array(values).buffer : componentType === 5123 ? new Uint16Array([...values, ...(values.length % 2 ? [0] : [])]).buffer : new Uint8Array(values).buffer);
    parts.push(data); bufferViews.push({ buffer: 0, byteOffset: long, byteLength: data.length }); long += data.length;
    return accessors.push({ bufferView: bufferViews.length - 1, componentType, count: values.length / each, type }) - 1;
  };
  // Two triangles: the body at the ground and the head a metre up. The body wears the first cell and the head the last.
  const POSITION = put([0, 0, -1, 0.5, 0, -1, 0, 1, 0, 0, 1, 0, 0.5, 1, 1, 0, 1, 1], 'VEC3', 3), TEXCOORD_0 = put([0.1, 0.1, 0.2, 0.2, 0.1, 0.2, 0.9, 0.9, 0.8, 0.9, 0.9, 0.8], 'VEC2', 2);
  const JOINTS_0 = put([0, 0, 0, 1, 1, 1].flatMap((b) => [b, 0, 0, 0]), 'VEC4', 4, 5121), WEIGHTS_0 = put(Array.from({ length: 6 }, () => [weight, 1 - weight, 0, 0]).flat(), 'VEC4', 4), indices = put([0, 1, 2, 3, 4, 5], 'SCALAR', 1, 5123);
  const bell = { POSITION: put([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0], 'VEC3', 3), TEXCOORD_0: put([0.6, 0.1, 0.6, 0.1, 0.6, 0.1], 'VEC2', 2) }, bellFaces = put([0, 1, 2], 'SCALAR', 1, 5123);
  const lift = (y: number, z = 0): number[] => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, -z, 1], inverseBindMatrices = put([...lift(0), ...lift(1), ...lift(0.8, 0.2)], 'MAT4', 16);
  const input = put([0, 1, 2], 'SCALAR', 1), output = put([0, 0, 0, 1, Math.sin(0.25), 0, 0, Math.cos(0.25), 0, 0, 0, 1], 'VEC4', 4);
  const json = JSON.stringify({
    asset: { version: '2.0' }, accessors, bufferViews, buffers: [{ byteLength: long }], skins: [{ joints: [0, 1, 2], inverseBindMatrices }],
    nodes: [{ name: 'Root', children: [1, 2] }, { name: 'Head', translation: [0, 1, 0] }, { name: 'Prop_Bell', translation: [0, 0.8, 0.2], children: [4] }, { name: 'Toy', mesh: 0, skin: 0 }, { name: 'Bell', mesh: 1 }],
    meshes: [{ name: 'Toy', primitives: [{ attributes: { POSITION, TEXCOORD_0, JOINTS_0, WEIGHTS_0 }, indices }] }, { name: 'Bell', primitives: [{ attributes: bell, indices: bellFaces }] }],
    animations: names.map((name) => ({ name, channels: [{ sampler: 0, target: { node: 1, path: 'rotation' } }], samplers: [{ input, output, interpolation: 'LINEAR' }] })),
  }), text = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4)), body = Buffer.concat(parts), head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + body.length, text.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4));
  [body.length, 0x004e4942].forEach((n, i) => mid.writeUInt32LE(n, i * 4));
  return new Uint8Array(Buffer.concat([head, text, mid, body]));
}
/** A palette of two by two cells, four dots wide. */
const palette = (colors: readonly number[][]): Picture => ({ width: 4, height: 4, dots: new Uint8Array(Array.from({ length: 16 }, (_, i) => colors[(i % 4 >> 1) + (i >> 3) * 2]!).flat()) });
const looks = [palette([[10, 20, 30], [0, 0, 1], [0, 0, 2], [40, 50, 60]]), palette([[11, 21, 31], [0, 0, 1], [0, 0, 2], [41, 51, 61]])], units = { unit: 0.001, turn: 0.0005, slack: 0.0012, small: 0.05, keep: [] as string[], legs: 'Leg', rates: { Idle: 10, Walk: 10, Eat: 10, Call: 10 } };
const toy = (): BakedAnimal => bakeAnimal(readGlb(toyGlb()), looks, { scale: 2, speed: 0.3, extra: 'Prop_Bell' }, units);

describe('reading the pack\'s files', () => {
  it('reads the bones, the corners and the clips of a GLB file, and refuses anything else', () => {
    const file = readGlb(toyGlb());
    expect(file.joints.map((j) => file.nodes[j]!.name)).toEqual(['Root', 'Head', 'Prop_Bell']);
    expect(file.meshes.map((m) => [m.name, m.skinned, m.faces.length])).toEqual([['Toy', true, 6], ['Bell', false, 3]]);
    expect(file.clips.map((c) => [c.name, c.seconds])).toContainEqual(['Walk', 2]);
    expect(() => readGlb(new Uint8Array(40))).toThrow(/not a GLB/);
  });
  it('moves a bone the way its clip says, between two moments too', () => {
    const file = readGlb(toyGlb()), nose = (second: number): Vector3 => new Vector3(0, 0, 1).applyMatrix4(nodesAt(file, clipOf(file.clips, 'Idle'), second)[1]!);
    expect(nose(0).toArray()).toEqual([0, 1, 1]);
    expect(nose(1).y).toBeCloseTo(1 - Math.sin(0.5));
    expect(nose(0.5).y).toBeCloseTo(1 - Math.sin(0.25));
  });
  it('reads the dots of a PNG, with every kind of row filter', () => {
    const rows = [[0, 9, 8, 7, 1, 2, 3], [1, 5, 5, 5, 1, 1, 1], [2, 1, 1, 1, 1, 1, 1], [3, 0, 0, 0, 0, 0, 0], [4, 2, 2, 2, 2, 2, 2]], data = deflateSync(Buffer.from(rows.flat())), chunk = (name: string, body: Buffer): Buffer => { const n = Buffer.alloc(4); n.writeUInt32BE(body.length); return Buffer.concat([n, Buffer.from(name), body, Buffer.alloc(4)]); };
    const size = Buffer.from([0, 0, 0, 2, 0, 0, 0, 5, 8, 2, 0, 0, 0]), p = readPng(new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', size), chunk('IDAT', data), chunk('IEND', Buffer.alloc(0))])));
    expect([...p.dots]).toEqual([9, 8, 7, 1, 2, 3, 5, 5, 5, 6, 6, 6, 6, 6, 6, 7, 7, 7, 3, 3, 3, 5, 5, 5, 5, 5, 5, 7, 7, 7]);
  });
});

describe('baking an animal', () => {
  it('takes only the clips that are allowed, and stops when one is missing', () => {
    const { clips } = readGlb(toyGlb());
    expect(ALLOWED).toEqual(['Idle', 'Walk', 'Eat', 'Call']);
    for (const name of ['Run', 'Gallop', 'Hit', 'Death']) expect(() => clipOf(clips, name)).toThrow(/may not/);
    expect(Object.keys(toy().clips)).toEqual(ALLOWED);
    expect(() => bakeAnimal(readGlb(toyGlb(['Idle', 'Walk', 'Eat'])), looks, { scale: 1, speed: 1 }, units)).toThrow(/no clip named Call/);
  });
  it('takes a corner\'s colour from the right cell of each palette', () => {
    expect(colorAt(looks[0]!, 0.1, 0.1)).toBe('#0a141e');
    expect(colorAt(looks[1]!, 0.9, 0.9)).toBe('#29333d');
    expect(colorAt(looks[0]!, 0.6, 0.1)).toBe('#000001');
    expect(colorAt(looks[0]!, 0.1, 0.6)).toBe('#000002');
    const a = toy();
    expect(a.colors).toEqual([['#0a141e', '#0b151f'], ['#28323c', '#29333d'], ['#000001', '#000001']]);
    expect(a.ink).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
  });
  it('keeps the bones, puts the bell last, and scales places and speed alike', () => {
    const a = toy();
    expect(a.extra).toBe(2);
    expect(a.of).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
    expect(a.bones).toEqual([0, 0, 0, 0, 2000, 0, 0, 1600, 400]);
    expect(a.speed).toBeCloseTo(0.6);
    expect(summed(a.points, 3).slice(0, 9)).toEqual([0, 0, -2000, 1000, 0, -2000, 0, 2000, 0]);
    // The head's corners are told from the head's own bone.
    expect(summed(a.points, 3).slice(9, 18)).toEqual([0, 0, 0, 1000, 0, 2000, 0, 0, 2000]);
    expect(a.room.front).toBeCloseTo(2);
    expect(a.room.back).toBeCloseTo(2);
  });
  it('samples the bones along the clip, and finds when the head is down', () => {
    const a = toy(), nod = run(a, 'Eat', 1, 3);
    expect(nod).toHaveLength(21);
    expect(nod[0]).toBe(0);
    expect(nod[10]! * units.turn).toBeCloseTo(Math.sin(0.25), 3);
    expect(nod[20]).toBe(0);
    expect(a.graze.from).toBeGreaterThan(0.3); expect(a.graze.from).toBeLessThan(1);
    expect(a.graze.to).toBeCloseTo(2 - a.graze.from, 1);
  });
  it('will not take a corner that follows two bones', () => { expect(() => bakeAnimal(readGlb(toyGlb(undefined, 0.5)), looks, { scale: 1, speed: 1 }, units)).toThrow(/more than one bone/); });
  it('draws flat triangles together and keeps the shape', () => {
    const n = 8, points = Array.from({ length: (n + 1) ** 2 }, (_, i) => { const x = (i % (n + 1)) / 100; return new Vector3(x, Math.floor(i / (n + 1)) / 100, Math.max(0, x - 0.04)); }), faces: [number, number, number][] = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * (n + 1) + x; faces.push([i, i + 1, i + n + 2], [i, i + n + 2, i + n + 1]); }
    const size = (list: readonly (readonly [number, number, number])[]): number => list.reduce((sum, [a, b, c]) => sum + points[b]!.clone().sub(points[a]!).cross(points[c]!.clone().sub(points[a]!)).length() / 2, 0), out = thinned(points, faces, 0.0005);
    // Two flat halves with a fold between them need no more than two triangles each.
    expect(out.length).toBeLessThanOrEqual(6); expect(out.length).toBeGreaterThanOrEqual(4);
    expect(size(out)).toBeCloseTo(size(faces), 6);
    const heap = [new Vector3(0, 0, 0), new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)], sharp: [number, number, number][] = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
    expect(thinned(heap, sharp, 0.0012)).toEqual(sharp);
  });
});

describe('the baked animals', () => {
  it('are the eleven asked for, and no dog, fox or cat', () => { expect(Object.keys(animals)).toEqual(KINDS); });
  it('hold the four calm clips and nothing of the others', () => {
    for (const [name, a] of Object.entries(animals)) expect(Object.keys(a.clips), name).toEqual(ALLOWED);
    expect(JSON.stringify(livestock)).not.toMatch(/death|hit|run|gallop/i);
  });
  it('have every bone in every frame of every clip', () => {
    for (const [name, a] of Object.entries(animals)) {
      const bones = a.bones.length / 3;
      expect(bones, name).toBe(['chicken', 'duck', 'goose'].includes(name) ? 16 : name === 'cow' ? 23 : 22);
      for (const c of Object.values(a.clips)) { expect(c.moves.length, name).toBe(bones * 7 * c.frames); expect(c.moves.every(Number.isInteger)).toBe(true); }
      // A clip that goes round ends where it starts.
      for (const clip of ['Idle', 'Walk']) for (let k = 0; k < bones * 7; k += 7) { const x = run(a, clip, k / 7, 2); expect(Math.abs(x.at(-1)! - x[0]!), `${name} ${clip}`).toBeLessThanOrEqual(2); }
    }
  });
  it('have corners, bones and colours that exist, in three looks', () => {
    for (const [name, a] of Object.entries(animals)) {
      const n = a.of.length;
      expect(a.points.length, name).toBe(n * 3); expect(a.ink.length).toBe(n);
      expect(a.of.every((b) => b >= 0 && b < a.bones.length / 3)).toBe(true);
      expect(a.ink.every((i) => i >= 0 && i < a.colors.length)).toBe(true);
      expect(a.colors.every((c) => c.length === 3 && c.every((q) => /^#[0-9a-f]{6}$/.test(q)))).toBe(true);
      expect(new Set([0, 1, 2].map((k) => a.colors.map((c) => c[k]).join())).size, name).toBe(3);
      expect(a.light % 3).toBe(0); expect(a.light).toBeLessThan(a.faces.length); expect(a.faces.length / 3).toBeLessThanOrEqual(3200);
    }
  });
  it('walk at the pack\'s own speed for their size, and their planted feet go back at just that speed', () => {
    const list = recipes.livestock.animals as Record<string, { scale: number; speed: number }>;
    for (const [name, a] of Object.entries(animals)) {
      expect(a.speed, name).toBeCloseTo(list[name]!.scale * list[name]!.speed, 3);
      const { frames, seconds } = a.clips.Walk!, step = seconds / (frames - 1);
      // Feet are the bones nearest the ground. While one is at its lowest it is planted.
      const feet = a.bones.flatMap((_, i) => (i % 3 === 1 && i > 3 ? [{ bone: (i - 1) / 3, y: a.bones[i]! }] : [])).sort((p, q) => p.y - q.y).slice(0, 2);
      for (const { bone } of feet) {
        const y = run(a, 'Walk', bone, 1), z = run(a, 'Walk', bone, 2), least = Math.min(...y), back = y.flatMap((h, f) => (f && h <= least + 1 && y[f - 1]! <= least + 1 ? [(z[f - 1]! - z[f]!) * livestock.unit / step] : [])).sort((p, q) => p - q);
        expect(back.length, name).toBeGreaterThan(2);
        expect(Math.abs(back[back.length >> 1]! / a.speed - 1), `${name} bone ${bone}`).toBeLessThan(0.06);
      }
    }
  });
});

const models = baked.models as unknown as Record<string, { length: number; source: number; parts: Record<string, number[]>; poses: { name: string; points: number[] }[] }>;
describe('the golf cart', () => {
  it('is the only still model left, at its length, with its wheels on the ground', () => {
    expect(Object.keys(models)).toEqual(['cart']);
    const { poses, length, parts, source } = models.cart!, axis = (k: number): number[] => poses[0]!.points.filter((_, i) => i % 3 === k).map((v) => v * baked.unit), ids = Object.values(parts).flat();
    expect(Math.max(...axis(2)) - Math.min(...axis(2))).toBeCloseTo(recipes.things.cart.length, 2);
    expect(length).toBe(recipes.things.cart.length);
    expect(Math.min(...axis(1))).toBe(0);
    expect(ids.length / 3).toBeLessThanOrEqual(source);
    expect(ids.every((i) => i >= 0 && i < axis(0).length)).toBe(true);
  });
  it('comes from an OBJ file, of which only corners, faces and materials are read', () => {
    const soup = readObj('mtllib x.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvn 0 0 1\nusemtl a\nf 1//1 2//1 3//1 4//1\nusemtl b\nf -4 -3 -2\n');
    expect(soup.materials).toEqual(['a', 'a', 'b']);
    expect(soup.points.slice(9, 18)).toEqual([0, 0, 0, 1, 1, 0, 0, 1, 0]);
    expect(() => readObj('v 0 0 0\nf 1 2 3')).toThrow(/not there/);
  });
  it('is scaled, stood on the ground and cut into named parts, and stops at a material it does not know', () => {
    const soup = { points: [0, 5, -1, 2, 5, -1, 0, 6, 0, 0, 6, 0, 2, 6, 1, 0, 6, 1], materials: ['White', 'Black'] }, moment = { name: 'parked' }, recipe = { length: 4, unit: 0.01, parts: { White: 'coat', Black: 'dark' } };
    const m = bake([{ moment, soup }], recipe);
    expect(m.parts).toEqual({ coat: [0, 1, 2], dark: [2, 3, 4] });
    expect(Math.max(...m.poses[0]!.points)).toBe(200);
    expect(Object.keys(bake([{ moment, soup }], { ...recipe, splits: [{ from: 'dark', to: 'roof', low: [null, 1.9, null] }] }).parts)).toEqual(['coat', 'roof']);
    expect(() => bake([{ moment, soup }], { ...recipe, parts: { White: 'coat' } })).toThrow(/Black/);
  });
});
