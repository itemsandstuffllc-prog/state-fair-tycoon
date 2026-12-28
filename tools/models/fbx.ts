// Reads an animal with bones and blended corners from an FBX file, as plain data. It opens no files and runs nothing it finds, so the tests can use it.
import { Vector3 } from 'three';
import type { Material, Object3D, Quaternion, SkinnedMesh } from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

/** Where every bone is at one moment: how far it has turned from its rest, seen from outside, and its place. */
export interface Pose { turns: Quaternion[]; places: Vector3[] }
/** A clip that can be asked for its pose at any second. Frames is how many moments of it to keep, when that is not left to the common rate. */
export interface Take { name: string; seconds: number; frames?: number; at: (second: number) => Pose }
/** The bones of an animal at rest: their names, the number of each one's parent (or -1), and their places. */
export interface Bones { names: string[]; up: number[]; homes: Vector3[] }
/** An animal as read: its corners at rest, each with a place on the picture, a paint name and up to four bones with their shares, its triangles and its bones. The clips a file may hold are left where they are. */
export interface Fleshed { points: Vector3[]; uvs: [number, number][]; inks: string[]; holds: { bone: number; share: number }[][]; faces: [number, number, number][]; bones: Bones }

/** Runs something while pictures cannot be opened: the reader makes an empty one for each picture a file names, and Node has none of its own. */
function withoutPictures<T>(make: () => T): T {
  const world = globalThis as { document?: unknown }, had = 'document' in world, old = world.document;
  world.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
  try { return make(); } finally { if (had) world.document = old; else delete world.document; }
}

/** Reads an FBX file with one skinned mesh. Everything is multiplied by scale. */
export function readFbx(bytes: Uint8Array, scale: number): Fleshed {
  const root = withoutPictures(() => new FBXLoader().parse(new Uint8Array(bytes).buffer, '')) as Object3D;
  let mesh: SkinnedMesh | undefined;
  root.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) { if (mesh) throw new Error('there is more than one mesh'); mesh = o as SkinnedMesh; } });
  if (!mesh) throw new Error('there is no mesh with bones');
  root.updateMatrixWorld(true);
  const { bones, boneInverses } = mesh.skeleton, g = mesh.geometry, at = g.getAttribute('position'), uv = g.getAttribute('uv'), index = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight');
  const homes = boneInverses.map((b) => new Vector3().setFromMatrixPosition(b.clone().invert()).multiplyScalar(scale)), ids = new Map(bones.map((b, i) => [b as Object3D, i]));
  const up = bones.map((b) => { for (let p = b.parent; p; p = p.parent) { const i = ids.get(p); if (i !== undefined) return i; } return -1; });
  const out: Fleshed = { points: [], uvs: [], inks: [], holds: [], faces: [], bones: { names: bones.map((b) => b.name), up, homes } }, known = new Map<string, number>(), v = new Vector3();
  const list = ([] as Material[]).concat(mesh.material), count = g.index?.count ?? at.count, groups = g.groups.length ? g.groups : [{ start: 0, count, materialIndex: 0 }];
  for (const { start, count: n, materialIndex } of groups) for (let i = start; i < start + n; i += 3) {
    const face = [0, 1, 2].map((k) => {
      const c = g.index ? g.index.getX(i + k) : i + k, ink = list[materialIndex ?? 0]!.name, place: [number, number] = uv ? [uv.getX(c), uv.getY(c)] : [0, 0], sums = new Map<number, number>();
      v.fromBufferAttribute(at, c).applyMatrix4(mesh!.bindMatrix).multiplyScalar(scale);
      for (let j = 0; j < 4; j++) { const w = weight.getComponent(c, j), b = index.getComponent(c, j); if (w > 0) sums.set(b, (sums.get(b) ?? 0) + w); }
      const holds = [...sums].map(([bone, share]) => ({ bone, share })).sort((a, b) => b.share - a.share || a.bone - b.bone), key = `${v.toArray().map((x) => Math.round(x * 20000)).join()} ${place.map((x) => Math.round(x * 8192)).join()} ${ink} ${holds.map((h) => `${h.bone}:${h.share.toFixed(2)}`).join()}`, old = known.get(key);
      if (old !== undefined) return old;
      known.set(key, out.points.length);
      out.uvs.push(place); out.inks.push(ink); out.holds.push(holds);
      return out.points.push(v.clone()) - 1;
    }) as [number, number, number];
    if (new Set(face).size === 3) out.faces.push(face);
  }
  return out;
}

/** Keeps some of the bones. What a dropped bone held goes to the nearest bone above it that is kept, or to the topmost kept one. Each corner then follows its two heaviest bones, whose shares sum to one. The kept bones come in the order of their names, since two files of the same animal may list them differently. Gives the largest share that was let go. */
export function withBones(f: Fleshed, keep: (name: string) => boolean): { holds: [number, number, number][]; kept: number[]; lost: number } {
  const kept = f.bones.names.flatMap((n, i) => (keep(n) ? [i] : [])).sort((a, b) => (f.bones.names[a]! < f.bones.names[b]! ? -1 : 1)), slot = new Map(kept.map((b, i) => [b, i])), above = (b: number): boolean => { for (let p = f.bones.up[b]!; p >= 0; p = f.bones.up[p]!) if (slot.has(p)) return true; return false; }, top = Math.max(0, kept.findIndex((b) => !above(b))), over = f.bones.names.map((_, i) => { for (let b = i; b >= 0; b = f.bones.up[b]!) if (slot.has(b)) return slot.get(b)!; return top; });
  let lost = 0;
  const holds = f.holds.map((list): [number, number, number] => {
    const sums = new Map<number, number>();
    let whole = 0;
    for (const { bone, share } of list) { sums.set(over[bone]!, (sums.get(over[bone]!) ?? 0) + share); whole += share; }
    const [a, b] = [...sums].sort((p, q) => q[1] - p[1] || p[0] - q[0]), two = a![1] + (b?.[1] ?? 0);
    lost = Math.max(lost, 1 - two / whole);
    return [a![0], b?.[0] ?? a![0], a![1] / two];
  });
  return { holds, kept, lost };
}
