// Turns a modeled animal with bones, or a plain OBJ model, into still poses made of whole numbers. Reads no files, so the tests can run it.
import { AnimationMixer, Euler, MathUtils, Quaternion, Vector3 } from 'three';
import type { AnimationClip, Material, Object3D, SkinnedMesh } from 'three';

/** The only clips a pose may come from. */
export const ALLOWED: readonly string[] = ['Idle', 'WalkSlow'];

/** A moment to bake: a clip and a second in it, with extra turns for some bones, in degrees about x, y and z. */
export interface Moment { name: string; clip: string; at: number; bend?: Record<string, readonly number[]> }

/** Loose triangles: three numbers for each corner, and a material name for each triangle. */
export interface Soup { points: number[]; materials: string[] }

/** A rule that gives some triangles of a part a name of their own: those that lie wholly inside a box, in metres. Null leaves a side open. */
export interface Split { from: string; to: string; low?: readonly (number | null)[]; high?: readonly (number | null)[] }

/** One baked model. The first pose has whole points. Every other pose has only what differs from the first. All points are whole numbers of the file's unit. */
export interface Baked { length: number; source: number; parts: Record<string, number[]>; poses: { name: string; clip: string; at: number; points: number[] }[] }

/** What to make: the length in metres, the unit of the whole numbers, a turn about the up axis in degrees, and a part name for each material. */
export interface Recipe { length: number; unit: number; turn?: number; parts: Readonly<Record<string, string>>; splits?: readonly Split[] }

/** Finds a clip by its plain name. Throws for a clip that is not allowed, whether the file has it or not. */
export function clipOf(clips: readonly AnimationClip[], name: string): AnimationClip {
  if (!ALLOWED.includes(name)) throw new Error(`the clip ${name} may not be baked`);
  const clip = clips.find((c) => c.name.split('|').at(-1) === name);
  if (!clip) throw new Error(`there is no clip named ${name}`);
  return clip;
}

/** Evenly spaced moments of one clip, from its start to just before it comes round again. */
export function evenly(clips: readonly AnimationClip[], name: string, count: number): Moment[] {
  const { duration } = clipOf(clips, name);
  return Array.from({ length: count }, (_, i) => ({ name: `${name} ${i + 1}`, clip: name, at: +((duration * i) / count).toFixed(3) }));
}

/** Poses a skinned mesh at a moment and gives every triangle where its corners then are. */
export function poseAt(root: Object3D, clips: readonly AnimationClip[], moment: Moment): Soup {
  const mixer = new AnimationMixer(root), out: Soup = { points: [], materials: [] }, v = new Vector3();
  mixer.clipAction(clipOf(clips, moment.clip)).play();
  mixer.setTime(moment.at);
  for (const [name, turn] of Object.entries(moment.bend ?? {})) {
    const bone = root.getObjectByName(name);
    if (!bone) throw new Error(`there is no bone named ${name}`);
    // The turn is about the model's own axes, so x always nods and y always looks aside, whichever way the bone was built.
    root.updateMatrixWorld(true);
    const [x = 0, y = 0, z = 0] = turn.map((d) => MathUtils.degToRad(d)), own = bone.parent!.getWorldQuaternion(new Quaternion()).premultiply(root.getWorldQuaternion(new Quaternion()).invert());
    bone.quaternion.premultiply(own.clone().invert().multiply(new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))).multiply(own));
  }
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    mesh.skeleton.update();
    const g = mesh.geometry, count = g.index?.count ?? g.getAttribute('position').count, list = ([] as Material[]).concat(mesh.material), groups = g.groups.length ? g.groups : [{ start: 0, count, materialIndex: 0 }];
    for (const { start, count: n, materialIndex } of groups) for (let i = start; i < start + n; i++) {
      mesh.getVertexPosition(g.index ? g.index.getX(i) : i, v).applyMatrix4(mesh.matrixWorld);
      out.points.push(v.x, v.y, v.z);
      if ((i - start) % 3 === 0) out.materials.push(list[materialIndex ?? 0]!.name);
    }
  });
  mixer.stopAllAction();
  mixer.uncacheRoot(root);
  return out;
}

/** Reads the corners, faces and material names of an OBJ file. Faces with more than three corners are cut into triangles. Nothing else in the file is used. */
export function readObj(text: string): Soup {
  const corners: number[][] = [], out: Soup = { points: [], materials: [] };
  let material = '';
  for (const line of text.split('\n')) {
    const [word, ...rest] = line.trim().split(/\s+/);
    if (word === 'v') corners.push(rest.slice(0, 3).map(Number));
    else if (word === 'usemtl') material = rest[0] ?? '';
    else if (word === 'f') {
      const face = rest.map((r) => { const n = parseInt(r, 10), at = corners[n < 0 ? corners.length + n : n - 1]; if (!at || !at.every(Number.isFinite)) throw new Error(`a face asks for a corner that is not there: ${r}`); return at; });
      for (let i = 1; i + 1 < face.length; i++) { out.points.push(...face[0]!, ...face[i]!, ...face[i + 1]!); out.materials.push(material); }
    }
  }
  return out;
}

/** Scales poses to metres by the first one, stands each on the ground, shares their corners and names their parts. Every pose must have the same triangles. */
export function bake(poses: readonly { moment: Moment; soup: Soup }[], recipe: Recipe): Baked {
  const a = MathUtils.degToRad(recipe.turn ?? 0), c = Math.cos(a), s = Math.sin(a), first = poses[0]!.soup, axis = (p: readonly number[], k: number): number[] => p.filter((_, i) => i % 3 === k);
  const turned = poses.map(({ soup }) => { const out: number[] = []; for (let i = 0; i < soup.points.length; i += 3) { const x = soup.points[i]!, z = soup.points[i + 2]!; out.push(x * c + z * s, soup.points[i + 1]!, z * c - x * s); } return out; });
  const xs = axis(turned[0]!, 0), zs = axis(turned[0]!, 2), least = (v: readonly number[]): number => v.reduce((p, q) => Math.min(p, q)), most = (v: readonly number[]): number => v.reduce((p, q) => Math.max(p, q));
  const scale = recipe.length / (most(zs) - least(zs)) / recipe.unit, middle = [(least(xs) + most(xs)) / 2, 0, (least(zs) + most(zs)) / 2];
  const whole = turned.map((points) => { const floor = least(axis(points, 1)); return points.map((v, i) => Math.round((v - (i % 3 === 1 ? floor : middle[i % 3]!)) * scale)); });
  // Corners are shared when they are in the same place in every pose.
  const known = new Map<string, number>(), shared: number[] = [], parts: Record<string, number[]> = {}, metres = (corner: number): number[] => [0, 1, 2].map((k) => whole[0]![corner * 3 + k]! * recipe.unit);
  first.materials.forEach((material, t) => {
    const ids = [0, 1, 2].map((k) => {
      const at = t * 3 + k, key = whole.map((p) => p.slice(at * 3, at * 3 + 3).join()).join('|'), old = known.get(key);
      if (old !== undefined) return old;
      known.set(key, shared.length);
      return shared.push(at) - 1;
    });
    if (new Set(ids).size < 3) return;
    let part = recipe.parts[material];
    if (!part) throw new Error(`the material ${material} has no part name`);
    for (const split of recipe.splits ?? []) if (split.from === part && [0, 1, 2].every((k) => metres(t * 3 + k).every((v, i) => v >= (split.low?.[i] ?? -Infinity) && v <= (split.high?.[i] ?? Infinity)))) { part = split.to; break; }
    (parts[part] ??= []).push(...ids);
  });
  return {
    length: recipe.length, source: first.materials.length, parts,
    poses: poses.map(({ moment: { name, clip, at } }, n) => ({ name, clip, at, points: shared.flatMap((i) => [0, 1, 2].map((k) => whole[n]![i * 3 + k]! - (n ? whole[0]![i * 3 + k]! : 0))) })),
  };
}
