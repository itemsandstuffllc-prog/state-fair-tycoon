import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import livestock from '../../../src/grounds/livestock.json';
import { breedOf, BODIES, cornerAt, framePicture, hideOf, rowOf, secondsOf } from '../../../src/grounds/livestock.ts';
import recipes from '../../../tools/models/bodies.json';
import { readFbx, withBones } from '../../../tools/models/fbx.ts';
import { bakeMotion, fromRigid, placed } from '../../../tools/models/flesh.ts';
import type { BakedMotion } from '../../../tools/models/flesh.ts';
import { stand } from '../../../tools/models/legs.ts';
import type { Leg } from '../../../tools/models/legs.ts';
import { carried, moverOf, part } from '../../../tools/models/movement.ts';
import type { Deed, Manner, Roles, Score } from '../../../tools/models/movement.ts';
import { readTga, smaller } from '../../../tools/models/picture.ts';
import { split } from '../../../tools/models/bake-bodies.ts';

const motions = livestock.motions as unknown as Record<string, BakedMotion>, baked = livestock.bodies as unknown as Record<string, { motion: string }>, picture = framePicture(), CLIPS = ['Idle', 'Walk', 'Eat', 'Call'] as const;

/** A tiny FBX file as text: a square on three bones, one corner of which follows all three, and a clip that must be left alone. */
const toyFbx = (): Uint8Array => {
  const eye = '1,0,0,0,0,1,0,0,0,0,1,0,', at = (x: number, y: number, z: number): string => `${eye}${x},${y},${z},1`, list = (name: string, v: string): string => `${name}: *${v.split(',').length} {\n a: ${v}\n}`;
  const bones = [[20, 'toy Pelvis', '0,1,0', [0, 1, 2, 3], [1, 0.5, 0.2, 1]], [21, 'toy Head', '0,2,0', [1, 2], [0.5, 0.5]], [22, 'toy Eye', '0,0.5,0', [2], [0.3]]] as const, homes = [at(0, 1, 0), at(0, 3, 0), at(0, 3.5, 0)];
  const model = (id: number, name: string, kind: string, place: string): string => `Model: ${id}, "Model::${name}", "${kind}" {\n Version: 232\n Properties70: {\n P: "Lcl Translation", "Lcl Translation", "", "A",${place}\n }\n}\n`;
  const text = `; FBX 7.4.0 project file
FBXHeaderExtension: {
 FBXHeaderVersion: 1003
 FBXVersion: 7400
}
Objects: {
Geometry: 10, "Geometry::Toy", "Mesh" {
${list('Vertices', '0,0,0,1,0,0,1,1,0,0,1,0')}
${list('PolygonVertexIndex', '0,1,2,-4')}
 LayerElementUV: 0 {
 Name: "UV"
 MappingInformationType: "ByPolygonVertex"
 ReferenceInformationType: "IndexToDirect"
${list('UV', '0,0,1,0,1,1,0,1')}
${list('UVIndex', '0,1,2,3')}
 }
}
Material: 12, "Material::hide", "" {
 ShadingModel: "lambert"
}
${model(11, 'Toy', 'Mesh', '0,0,0')}${bones.map(([id, name, place]) => model(id, name, 'LimbNode', place)).join('')}Deformer: 30, "Deformer::Skin", "Skin" {
 Version: 101
}
${bones.map(([id, , , ids, weights], i) => `Deformer: ${id + 20}, "SubDeformer::${id}", "Cluster" {\n Version: 100\n${list('Indexes', ids.join())}\n${list('Weights', weights.join())}\n${list('Transform', at(0, 0, 0))}\n${list('TransformLink', homes[i]!)}\n}\n`).join('')}AnimationStack: 50, "AnimStack::Death", "" {
}
AnimationLayer: 51, "AnimLayer::Base", "" {
}
}
Connections: {
 C: "OO",11,0
 C: "OO",10,11
 C: "OO",12,11
 C: "OO",20,0
 C: "OO",21,20
 C: "OO",22,21
 C: "OO",30,10
${bones.map(([id]) => ` C: "OO",${id + 20},30\n C: "OO",${id},${id + 20}`).join('\n')}
 C: "OO",51,50
}
`;
  // The reader tells what belongs to what by the tabs in front.
  let deep = 0;
  return new TextEncoder().encode(text.split('\n').map((line) => { const words = line.trim(); if (words.startsWith('}')) deep--; const out = '\t'.repeat(deep) + words; if (words.endsWith('{')) deep++; return out; }).join('\n'));
};

describe('reading an FBX animal', () => {
  const f = readFbx(toyFbx(), 0.5);
  it('gets its corners, its places on the picture and its bones, all to scale', () => {
    expect(f.faces).toHaveLength(2); expect(f.points).toHaveLength(4);
    expect(f.points.map((p) => p.toArray())).toContainEqual([0.5, 0.5, 0]);
    expect(f.uvs[f.points.findIndex((p) => p.x > 0.4 && p.y > 0.4)]).toEqual([1, 1]);
    expect(f.bones.names).toEqual(['toy_Pelvis', 'toy_Head', 'toy_Eye']); expect(f.bones.up).toEqual([-1, 0, 1]);
    expect(f.bones.homes.map((h) => h.y)).toEqual([0.5, 1.5, 1.75]);
  });
  it('gives nothing of the clips a file holds', () => { expect(Object.keys(f).sort()).toEqual(['bones', 'faces', 'holds', 'inks', 'points', 'uvs']); });
  it('leaves each corner two bones whose shares sum to one, and hands on what a dropped bone held', () => {
    const skin = withBones(f, (n) => n !== 'toy_Eye'), corner = f.points.findIndex((p) => p.x > 0.4 && p.y > 0.4);
    // The names are in order, so the head comes first. It takes over the eye's share.
    expect(skin.kept).toEqual([1, 0]);
    expect(skin.holds[corner]![0]).toBe(0); expect(skin.holds[corner]![1]).toBe(1); expect(skin.holds[corner]![2]).toBeCloseTo(0.8);
    expect(skin.lost).toBeCloseTo(0);
    const all = withBones(f, () => true);
    expect(all.lost).toBeCloseTo(0.2);
    for (const [a, b, share] of all.holds) { expect(share).toBeGreaterThanOrEqual(0.5); expect(share).toBeLessThanOrEqual(1); if (a === b) expect(share).toBe(1); }
  });
  it('gives triangles under a line a paint of their own, and leaves the rest', () => {
    const g = readFbx(toyFbx(), 1);
    split(g, [{ from: 'hide', to: 'hooves', under: 5 }]);
    expect(g.faces.flat().every((i) => g.inks[i] === 'hooves')).toBe(true);
    split(g, [{ from: 'hooves', to: 'snout', under: 0.5 }]);
    expect(g.inks).not.toContain('snout');
  });
});

describe('the pictures', () => {
  it('are read from a TGA file, whichever way up it is', () => {
    const head = (down: number, kind = 2): number[] => [0, 0, kind, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 24, down], dots = [3, 2, 1, 30, 20, 10];
    expect([...readTga(Uint8Array.from([...head(32), ...dots])).dots]).toEqual([1, 2, 3, 10, 20, 30]);
    expect([...readTga(Uint8Array.from([...head(0), ...dots])).dots]).toEqual([10, 20, 30, 1, 2, 3]);
    expect([...readTga(Uint8Array.from([...head(32, 10), 129, 3, 2, 1])).dots]).toEqual([1, 2, 3, 1, 2, 3]);
    expect(() => readTga(Uint8Array.from([...head(0), 1, 2]))).toThrow(/too soon/);
  });
  it('keep their colour when made smaller, with no black from round the hide', () => {
    const size = 8, dots = new Uint8Array(size * size * 3);
    for (let y = 2; y < 6; y++) for (let x = 3; x < 6; x++) dots.set([200, 100, 50], (y * size + x) * 3);
    const small = smaller({ width: size, height: size, dots }, 4);
    expect(small.width).toBe(4);
    for (let i = 0; i < 16; i++) expect([...small.dots.subarray(i * 3, i * 3 + 3)]).toEqual([200, 100, 50]);
  });
});

const leg: Leg = { joints: [new Vector3(0.2, 1.15, 0), new Vector3(0.2, 0.8, 0.1), new Vector3(0.14, 0.46, -0.1), new Vector3(0.14, 0.12, -0.1)], folds: [1, -1], share: [1, 1] };
describe('a leg', () => {
  it('puts its foot where it is sent, with every bone as long as before', () => {
    for (const [y, z] of [[0.12, -0.1], [0.12, 0.25], [0.12, -0.45], [0.3, 0.1], [0.25, -0.3]] as const) {
      const hip = new Vector3(0.2, 1.1, 0), foot = new Vector3(0.14, y, z), s = stand(leg, hip, foot);
      expect(s.missed).toBeLessThan(1e-6); expect(s.joints[0]!.distanceTo(hip)).toBe(0);
      leg.joints.slice(1).forEach((j, i) => expect(s.joints[i + 1]!.distanceTo(s.joints[i]!)).toBeCloseTo(j.distanceTo(leg.joints[i]!), 9));
    }
  });
  it('folds the right way: the knee ahead of the line from hip to foot, and the hock behind it', () => {
    const s = stand(leg, new Vector3(0.2, 1, 0), new Vector3(0.14, 0.2, -0.05)), across = (p: Vector3): number => { const [a, , , b] = s.joints as [Vector3, Vector3, Vector3, Vector3], t = (a.y - p.y) / (a.y - b.y); return p.z - (a.z + (b.z - a.z) * t); };
    expect(across(s.joints[1]!)).toBeGreaterThan(0.05); expect(across(s.joints[2]!)).toBeLessThan(-0.03);
  });
  it('says how far it missed a place that is out of reach', () => { expect(stand(leg, new Vector3(0, 1.1, 0), new Vector3(0, -2, 0)).missed).toBeGreaterThan(1); });
});

describe('carrying a clip over', () => {
  const names = ['Pelvis', 'Spine', 'Neck', 'Head', 'Thigh', 'Calf', 'Foot', 'Toe'], homes = [new Vector3(0, 1.2, 0), new Vector3(0, 1.2, 0.5), new Vector3(0, 1.2, 0.8), new Vector3(0, 1.4, 1.1), ...leg.joints];
  const f = { points: [new Vector3(0, 1.2, 1.5), new Vector3(0.14, 0, -0.1), new Vector3(0.14, 0, 0.05)], uvs: [], inks: [], holds: [], faces: [], bones: { names, up: [-1, 0, 1, 2, 0, 4, 5, 6], homes } }, holds = [[3, 3, 1], [7, 7, 1], [7, 7, 1]] as const;
  const roles: Roles = { sole: 0.01, pelvis: 'Pelvis', spine: ['Spine'], neck: ['Neck'], head: 'Head', ears: [], tail: [], legs: [{ pair: 'back', side: 'L', bones: ['Thigh', 'Calf', 'Foot'], foot: 'Toe', folds: [1, -1], share: [1, 1] }] };
  const manner: Manner = { stride: 1.2, lift: 1, walk: 1.5, back: 0.7, neck: 0.8, tail: 1, blade: 0, graze: { face: 40, neck: [1], most: 110, chest: 10, stop: 0.03, sway: 0, nibble: 0, peck: 0 } }, mover = moverOf(f, holds, names.map((_, i) => i), roles, manner);
  const nod = (a: number): Quaternion => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a);
  /** A foot that is down for two thirds of a second, going back, and in the air for the last. */
  const walk: Score = { seconds: 1, graze: { from: 0, to: 0 }, at: (t): Deed => { const u = t % 1, air = (u - 2 / 3) * 3, off = u < 2 / 3 ? new Vector3(0, 0, 0.2 - 0.6 * u) : new Vector3(0, Math.sin(air * Math.PI) * 0.12, -0.2 + 0.4 * air); return { rise: new Vector3(0, -0.02, 0), hips: nod(0.04), back: nod(-0.03 * Math.sin(t * 6)), neck: nod(0.2 * Math.sin(t * 6)), head: nod(0.1), ears: [], tail: [], wings: [], steps: new Map([['backL', { off, tilt: 0.3 }]]), down: 0 }; } };
  it('keeps the length of every bone, in the air and on the ground', () => {
    const take = carried(mover, walk, 'Walk', 1.5);
    for (let t = 0; t < 1.5; t += 0.07) { const { places } = take.at(t); f.bones.up.forEach((up, i) => { if (up >= 0 && i !== 4) expect(places[i]!.distanceTo(places[up]!)).toBeCloseTo(homes[i]!.distanceTo(homes[up]!), 3); }); }
    expect(take.missed).toBeLessThan(0.002);
  });
  it('goes as fast as its planted foot goes back', () => {
    const take = carried(mover, walk, 'Walk', 1.5), z = (t: number): number => take.at(t).places[7]!.z;
    // 0.4 of the hip's height a stride of 1.2, in two thirds of a second and a half.
    expect(take.speed).toBeCloseTo((0.4 * 1.15 * 1.2) / 1, 3);
    for (let t = 0.05; t < 0.9; t += 0.1) expect(z(t) - z(t + 0.05)).toBeCloseTo(take.speed * 0.05, 3);
    expect(Math.min(...Array.from({ length: 40 }, (_, i) => take.at((i / 40) * 1.5)).flatMap((p) => f.points.slice(1).map((c) => placed(c, [7, 7, 1], homes, p).y)))).toBeGreaterThan(-0.002);
  });
  it('brings the mouth down to the ground, and no further', () => {
    const eat: Score = { ...walk, at: (t) => ({ ...walk.at(0), rise: new Vector3(), hips: new Quaternion(), back: new Quaternion(), neck: new Quaternion(), head: new Quaternion(), steps: new Map([['backL', { off: new Vector3(), tilt: 0 }]]), down: Math.sin(t * Math.PI) }) }, take = carried(mover, eat, 'Eat'), low = Array.from({ length: 41 }, (_, i) => placed(f.points[0]!, [3, 3, 1], homes, take.at(i / 40)).y);
    expect(Math.min(...low)).toBeGreaterThan(-0.01); expect(low[0]).toBeCloseTo(1.2, 2);
    // This neck is too short for the ground, and says so.
    expect(Math.min(...low)).toBeCloseTo(take.mouthAt, 2); expect(take.bend).toBeLessThanOrEqual(110);
  });
  it('takes a share of a turn', () => { expect(part(nod(0.8), 0.25).angleTo(nod(0.2))).toBeLessThan(1e-6); expect(part(new Quaternion(-nod(0.8).x, 0, 0, -nod(0.8).w), 0.5).angleTo(nod(0.4))).toBeLessThan(1e-6); });
  it('writes a clip that reads back the same', () => {
    const take = carried(mover, walk, 'Walk', 1.5), m = bakeMotion(homes, [take], take.speed, take.graze, { unit: 0.001, turn: 0.0005, rates: { Walk: 20 } }), { frames, moves } = m.clips.Walk!;
    expect(frames).toBe(31);
    let y = 0;
    for (let i = 0; i <= 10; i++) y += moves[(7 * 7 + 1) * frames + i]!;
    expect(y / 1000).toBeCloseTo(take.at(0.5).places[7]!.y, 2);
  });
});

describe('a rigid animal in the new form', () => {
  it('has its corners where they were', () => {
    const { body } = fromRigid({ speed: 1, bones: [0, 0, 0, 0, 100, 0], colors: [['#ffffff']], points: [1, 0, 0, 0, 0, 5, 3, 0, 0], of: [0, 1, 1], ink: [0, 0, 0], faces: [0, 0, 0, 3, 2, 1], light: 3, room: { back: 0, front: 0, side: 0, high: 0 }, graze: { from: 0, to: 1, ahead: 2 }, clips: {} }, 'x');
    const at: number[] = []; body.points.forEach((n, i) => at.push(n + (at[i - 3] ?? 0)));
    expect(at).toEqual([1, 0, 0, 1, 100, 5, 4, 100, 5]); expect(body.far).toEqual([0, 1, 1]); expect(body.share).toEqual([100, 100, 100]);
  });
});

describe('the baked livestock', () => {
  it('is what the lists ask for, and holds the four calm clips and no others', () => {
    expect(BODIES).toEqual([...Object.keys(recipes.bodies), 'rabbit']);
    for (const [name, m] of Object.entries(motions)) { expect(Object.keys(m.clips), name).toEqual([...CLIPS]); for (const c of Object.values(m.clips)) expect(c.moves.length).toBe((m.bones.length / 3) * 7 * c.frames); }
    expect(JSON.stringify(livestock)).not.toMatch(/death|hit\b|run|gallop|jump/i);
  });
  it('has corners that follow bones that exist, on the picture, with a far body of about a fifth', () => {
    for (const body of BODIES) {
      const h = hideOf(body), bones = motions[baked[body]!.motion]!.bones.length / 3;
      expect([...h.of, ...h.two].every((b) => b < bones), body).toBe(true); expect(h.share.every((s) => s >= 0.5 && s <= 1)).toBe(true);
      if (h.uvs) { expect(h.uvs.length).toBe(h.of.length * 2); expect(h.uvs.every((u) => u >= -0.001 && u <= 1.001)).toBe(true); }
      if (body !== 'rabbit') { expect(h.far / h.full, body).toBeGreaterThan(0.12); expect(h.far / h.full).toBeLessThan(0.26); }
      expect(h.slopes.every(Number.isFinite)).toBe(true);
    }
  });
  it('never sets a foot down where it slides: a planted sole stays put as the animal goes forward', () => {
    for (const body of BODIES) {
      const h = hideOf(body), m = motions[baked[body]!.motion]!, { speed } = breedOf(body), { frames, seconds } = m.clips.Walk!, start = rowOf(body, 'Walk', 0);
      const at = (i: number, f: number): [number, number, number] => cornerAt(h, picture, i, start + f), idle = rowOf(body, 'Idle', 0), low = h.of.reduce<number[]>((list, _, i) => (cornerAt(h, picture, i, idle)[1] < 0.012 ? [...list, i] : list), []);
      let planted = 0;
      for (const i of low) {
        const path = Array.from({ length: frames }, (_, f) => at(i, f)), least = Math.min(...path.map((p) => p[1]));
        for (let f = 1; f < frames; f++) { const [a, b] = [path[f - 1]!, path[f]!]; if (a[1] > least + 0.0025 || b[1] > least + 0.0025) continue; planted++; expect(Math.abs(b[2] + speed * (seconds / (frames - 1)) - a[2]), `${body} corner ${i} frame ${f}`).toBeLessThan(0.006); }
      }
      expect(planted, body).toBeGreaterThan(20);
    }
  });
  it('stands and eats with its feet still', () => {
    for (const body of BODIES) {
      const h = hideOf(body), soles = h.of.reduce<number[]>((list, _, i) => (cornerAt(h, picture, i, rowOf(body, 'Idle', 0))[1] < 0.02 ? [...list, i] : list), []);
      for (const clip of ['Idle', 'Eat', 'Call'] as const) for (const i of soles) { const a = cornerAt(h, picture, i, rowOf(body, clip, 0)); for (const t of [0.2, 0.45, 0.7, 1]) { const b = cornerAt(h, picture, i, rowOf(body, clip, secondsOf(body, clip) * t)); expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), `${body} ${clip}`).toBeLessThan(0.02); } }
    }
  });
});
