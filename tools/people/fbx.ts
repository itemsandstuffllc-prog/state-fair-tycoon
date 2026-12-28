// Reads the bodies and clips of the avatar library as plain data, with three.js's own FBX reader. It runs nothing it finds and opens no files.
import { Bone, Matrix4, Quaternion, SkinnedMesh, Vector3 } from 'three';
import type { AnimationClip, Group, Material, Object3D } from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

// The reader asks for a picture element for each colour map a file names. Nothing is ever loaded into it here.
const none = { addEventListener(): void {}, removeEventListener(): void {} };
const page = globalThis as unknown as { document?: unknown };

/** The bones the game keeps, each after the one it hangs from, and that one's number. The whole hand is one bone, and so is the head. */
export const BONES: readonly { name: string; from: number }[] = [
  { name: 'Pelvis', from: -1 }, { name: 'Spine', from: 0 }, { name: 'Spine1', from: 1 }, { name: 'Spine2', from: 2 }, { name: 'Neck', from: 3 }, { name: 'Head', from: 4 },
  ...['L', 'R'].flatMap((side, k) => [['Clavicle', 3], ['UpperArm', 6 + k * 8], ['Forearm', 7 + k * 8], ['Hand', 8 + k * 8], ['Thigh', 0], ['Calf', 10 + k * 8], ['Foot', 11 + k * 8], ['Toe0', 12 + k * 8]].map(([name, from]) => ({ name: `${side}_${name}`, from: from as number }))),
];
/** The number of a kept bone. Throws when there is none by that name. */
export function boneOf(name: string): number { const i = BONES.findIndex((b) => b.name === name); if (i < 0) throw new Error(`there is no bone named ${name}`); return i; }

/** The library's own name for a bone without the skeleton's name in front: Bip01_L_Hand and "Bip02 L Hand" are both L_Hand. */
export const plainName = (name: string): string => name.replace(/^Bip\d+[ _]?/, '').replaceAll(' ', '_');

/** The kept bone that a bone of the file belongs to: itself, or the nearest one above it. */
export function keptBone(bone: Object3D): number {
  for (let b: Object3D | null = bone; b; b = b.parent) { const i = BONES.findIndex((k) => k.name === plainName(b!.name)); if (i >= 0) return i; }
  return 0;
}

/** Where each kept bone is and how it is turned, in metres, as the file stands. */
export interface Pose { places: Vector3[]; turns: Quaternion[] }

/** One body: its rest pose, its corners in metres, the kept bones that move each corner with their weights, the place on its colour map, which map each triangle wears, the file's own bones for each corner, and where its finger bones rest. Three corners make a triangle. */
export interface Body { rest: Pose; points: Vector3[]; uvs: [number, number][]; weights: [number, number][][]; maps: string[]; names: string[][]; fingers: ReadonlyMap<string, { place: Vector3; turn: Quaternion }> }

function parse(bytes: Uint8Array): Group {
  page.document ??= { createElementNS: () => none };
  const g = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, '');
  g.updateMatrixWorld(true);
  return g;
}

/** The kept bones of a file, in the order of the list. Throws when one is missing. */
export function bonesIn(g: Object3D): Object3D[] {
  const all: Object3D[] = [];
  g.traverse((o) => { if (o instanceof Bone) all.push(o); });
  return BONES.map(({ name }) => { const b = all.find((o) => plainName(o.name) === name); if (!b) throw new Error(`the file has no bone named ${name}`); return b; });
}

const poseOf = (bones: readonly Object3D[]): Pose => ({ places: bones.map((b) => new Vector3().setFromMatrixPosition(b.matrixWorld).multiplyScalar(0.01)), turns: bones.map((b) => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(b.matrixWorld))) });

/** Reads one avatar. Throws when the file holds more or less than one body, or lacks a bone. */
export function readBody(bytes: Uint8Array): Body {
  const g = parse(bytes), found: SkinnedMesh[] = [];
  g.traverse((o) => { if (o instanceof SkinnedMesh) found.push(o); });
  if (found.length !== 1) throw new Error(`the file holds ${found.length} bodies`);
  const mesh = found[0]!, { position, uv, skinIndex, skinWeight } = mesh.geometry.attributes, count = position!.count, kept = mesh.skeleton.bones.map(keptBone), v = new Vector3(), points: Vector3[] = [], uvs: [number, number][] = [], weights: [number, number][][] = [], names: string[][] = [];
  if (mesh.geometry.index) throw new Error('the body shares its corners');
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(position!, i);
    mesh.applyBoneTransform(i, v);
    points.push(v.clone().applyMatrix4(mesh.matrixWorld).multiplyScalar(0.01));
    uvs.push([uv!.getX(i), uv!.getY(i)]);
    const mine = [0, 1, 2, 3].map((k) => [skinIndex!.getComponent(i, k), skinWeight!.getComponent(i, k)] as const).filter(([, w]) => w > 0);
    weights.push(twoWeights(mine.map(([b, w]) => [kept[b]!, w])));
    names.push(mine.sort((a, b) => b[1] - a[1]).map(([b]) => plainName(mesh.skeleton.bones[b]!.name)));
  }
  const maps: string[] = [], list = ([] as Material[]).concat(mesh.material);
  for (const { start, count: long, materialIndex } of mesh.geometry.groups.length ? mesh.geometry.groups : [{ start: 0, count, materialIndex: 0 }]) for (let t = start / 3; t < (start + long) / 3; t++) maps[t] = list[materialIndex!]!.name.replace(/^.*_/, '');
  const joints = mesh.skeleton.bones.filter((b) => FINGERS.includes(plainName(b.name))), stand = poseOf(joints);
  return { rest: poseOf(bonesIn(g)), points, uvs, weights, maps, names, fingers: new Map(joints.map((b, i) => [plainName(b.name), { place: stand.places[i]!, turn: stand.turns[i]! }])) };
}

/** The two bones that move a corner most, with weights that add up to one. A bone named twice counts once. */
export function twoWeights(all: readonly (readonly [number, number])[]): [number, number][] {
  const sum = new Map<number, number>();
  for (const [bone, w] of all) sum.set(bone, (sum.get(bone) ?? 0) + w);
  const two = [...sum].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 2), whole = two.reduce((n, [, w]) => n + w, 0);
  if (!(whole > 0)) throw new Error('a corner follows no bone');
  return two.map(([bone, w]) => [bone, w / whole]);
}

/** A clip as poses taken at even steps of time, the last at its end. */
export interface Film { seconds: number; poses: Pose[]; hands: Quaternion[][] }

/** The finger bones, in the order that Film.hands lists their turns, each against its own hand. */
export const FINGERS: readonly string[] = ['L', 'R'].flatMap((s) => [0, 1, 2, 3, 4].flatMap((f) => ['', '1', '2'].map((j) => `${s}_Finger${f}${j}`)));

/** Reads one clip and plays it, this many poses a second. */
export function readFilm(bytes: Uint8Array, rate: number): Film {
  const g = parse(bytes), clip = g.animations[0] as AnimationClip | undefined;
  if (!clip) throw new Error('the file holds no clip');
  const nodes = new Map<string, Object3D>(), bones = bonesIn(g), frames = Math.max(2, Math.round(clip.duration * rate) + 1), out: Film = { seconds: clip.duration, poses: [], hands: [] }, all: Object3D[] = [];
  g.traverse((o) => { if (!nodes.has(o.name)) nodes.set(o.name, o); all.push(o); });
  const fingers = FINGERS.map((f) => all.find((o) => plainName(o.name) === f)!), plays = clip.tracks.map((t) => { const cut = t.name.lastIndexOf('.'); return { node: nodes.get(t.name.slice(0, cut)), path: t.name.slice(cut + 1), play: (t as unknown as { createInterpolant(): { evaluate(s: number): number[] } }).createInterpolant() }; });
  for (let f = 0; f < frames; f++) {
    for (const { node, path, play } of plays) { if (!node) continue; const v = play.evaluate((clip.duration * f) / (frames - 1)); if (path === 'quaternion') node.quaternion.fromArray(v).normalize(); else if (path === 'position') node.position.fromArray(v); }
    g.updateMatrixWorld(true);
    out.poses.push(poseOf(bones));
    out.hands.push(fingers.map((o) => { const hand = bones[boneOf(plainName(o.name).slice(0, 2) + 'Hand')]!, a = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(hand.matrixWorld)), b = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(o.matrixWorld)); return a.invert().multiply(b); }));
  }
  return out;
}
