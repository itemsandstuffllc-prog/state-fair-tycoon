// Thins a body, and packs it into whole numbers. Reads no files.
import { Vector3 } from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { BONES, FINGERS, boneOf } from './fbx.ts';
import type { Body, Film, Pose } from './fbx.ts';
import { onSheet } from './picture.ts';
import type { Patch, Sheet } from './picture.ts';

/** A mesh with shared corners. Each corner has its place in metres, its place on the person's picture, and its two bones with the weight of the first. */
export interface Loose { points: Vector3[]; uvs: [number, number][]; bones: [number, number][]; first: number[]; faces: number[] }

/** Closes the hands a little, as they hang in a standing clip, since the game keeps no finger bones. Changes the body. */
export function easeHands(body: Body, film: Film): void {
  // A corner of a finger goes where its own bone goes, joint by joint out from the palm.
  const moved = new Map<string, (v: Vector3) => Vector3>();
  for (const side of ['L', 'R']) {
    const hand = boneOf(`${side}_Hand`), home = body.rest.turns[hand]!;
    for (const f of [0, 1, 2, 3, 4]) {
      let before: ((v: Vector3) => Vector3) | null = null;
      for (const j of ['', '1', '2']) {
        const name = `${side}_Finger${f}${j}`, own = body.fingers.get(name);
        if (!own) continue;
        // How the finger is turned against its hand in the clip, and so how far it has to turn from where it rests.
        const turn = home.clone().multiply(film.hands[0]![FINGERS.indexOf(name)]!).multiply(own.turn.clone().invert()), from = own.place, to: Vector3 = before ? before(from.clone()) : from.clone();
        const go = (v: Vector3): Vector3 => v.sub(from).applyQuaternion(turn).add(to);
        moved.set(name, go); before = go;
      }
    }
  }
  body.points.forEach((p, i) => { const go = moved.get(body.names[i]![0]!); if (go) go(p); });
}

/** Joins the corners that are the same, and drops what nobody should see: the inside of the mouth, the lashes, the lining of a long top, which would show through it when they sit, and, for a bare one, everything that is cut out with the opacity map, such as a fringe. */
export function joined(body: Body, sheet: Sheet, hidden: readonly { map: string; box: readonly [number, number, number, number] }[], bare = false): Loose {
  const m: Loose = { points: [], uvs: [], bones: [], first: [], faces: [] }, known = new Map<string, number>(), done = new Set<string>();
  body.maps.forEach((map, t) => {
    const at = [0, 1, 2].map((k) => t * 3 + k), inBox = hidden.some((h) => h.map === map && at.every((i) => { const u = body.uvs[i]![0], v = 1 - body.uvs[i]![1]; return u >= h.box[0] && u <= h.box[0] + h.box[2] && v >= h.box[1] && v <= h.box[1] + h.box[3]; }));
    if (inBox || (map === 'opacity' && (bare || at.some((i) => /Blink|Eye/.test(body.names[i]![0]!))))) return;
    // Some hair is there twice, once for each side. The game draws both sides of everything, so one will do.
    const place = at.map((i) => body.points[i]!.toArray().map((v) => Math.round(v * 5000)).join()).sort().join(' ');
    if (done.has(place)) return;
    done.add(place);
    const ids = at.map((i) => {
      const p = body.points[i]!, uv = onSheet(sheet, map, ...body.uvs[i]!), w = body.weights[i]!, key = `${p.toArray().map((v) => Math.round(v * 20000)).join()} ${uv.map((v) => Math.round(v * 8000)).join()} ${w.map(([b, x]) => `${b}:${x.toFixed(2)}`).join()}`, old = known.get(key);
      if (old !== undefined) return old;
      known.set(key, m.points.length);
      m.uvs.push(uv); m.bones.push([w[0]![0], w[1]?.[0] ?? w[0]![0]]); m.first.push(w[0]![1]);
      return m.points.push(p.clone()) - 1;
    });
    if (new Set(ids).size === 3) m.faces.push(...ids);
  });
  return m;
}

/** The same body with some cloth drawn in toward the limb by so many metres, such as trousers under a long shirt, so that it stays under what is worn over it when the legs move. Boxes are on the library's own maps, as in a person's cloth. */
export function drawnIn(m: Loose, sheet: Sheet, under: readonly { map: string; box: readonly [number, number, number, number]; by: number }[]): Loose {
  const slopes = normalsOf(m), fields = under.map(({ map, box: [u, v, w, h], by }) => ({ low: onSheet(sheet, map, u, 1 - v), high: onSheet(sheet, map, u + w, 1 - v - h), by }));
  return { ...m, points: m.points.map((p, i) => { const [u, v] = m.uvs[i]!, f = fields.find(({ low, high }) => u >= low[0] && u <= high[0] && v >= low[1] && v <= high[1]); return f ? p.clone().addScaledVector(slopes[i]!, -f.by) : p; }) };
}

/** The same body with about this many triangles. The seams of the picture hold as long as they can. */
export async function thinned(m: Loose, triangles: number): Promise<Loose> {
  await MeshoptSimplifier.ready;
  const points = Float32Array.from(m.points.flatMap((p) => p.toArray())), looks = Float32Array.from(m.points.flatMap((_, i) => [...normalsOf(m)[i]!.toArray(), ...m.uvs[i]!])), weights = [0.25, 0.25, 0.25, 0.6, 0.6];
  let [faces] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(m.faces), points, 3, looks, 5, weights, null, triangles * 3, 1);
  // Small bodies need the seams let go.
  if (faces.length > triangles * 3.3) [faces] = MeshoptSimplifier.simplifyWithAttributes(faces, points, 3, looks, 5, weights, null, triangles * 3, 1, ['Permissive']);
  return packed({ ...m, faces: [...faces] });
}

const cache = new WeakMap<Loose, Vector3[]>();
/** The slope at each corner, the same for corners in the same place, so that a seam in the picture does not show as an edge. */
export function normalsOf(m: Loose): Vector3[] {
  const old = cache.get(m);
  if (old) return old;
  const sums = new Map<string, Vector3>(), keys = m.points.map((p) => p.toArray().map((v) => Math.round(v * 5000)).join()), e = new Vector3(), f = new Vector3();
  for (let i = 0; i < m.faces.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => m.faces[i + k]!) as [number, number, number], n = new Vector3().crossVectors(e.subVectors(m.points[b]!, m.points[a]!), f.subVectors(m.points[c]!, m.points[a]!)); for (const k of [a, b, c]) { const s = sums.get(keys[k]!); if (s) s.add(n); else sums.set(keys[k]!, n.clone()); } }
  const out = keys.map((k) => (sums.get(k) ?? new Vector3(0, 1, 0)).clone().normalize());
  cache.set(m, out);
  return out;
}

/** The body with only the corners its triangles use, in the order they first use them. */
export function packed(m: Loose): Loose {
  const seat = new Map<number, number>(), out: Loose = { points: [], uvs: [], bones: [], first: [], faces: [] };
  for (const i of m.faces) { let s = seat.get(i); if (s === undefined) { seat.set(i, s = out.points.push(m.points[i]!) - 1); out.uvs.push(m.uvs[i]!); out.bones.push(m.bones[i]!); out.first.push(m.first[i]!); } out.faces.push(s); }
  return out;
}

/** What each triangle of a whole body is taken for before its colours are looked at: a top on the trunk and arms, a bottom on the hips and legs, nothing on the head, hands and feet. Pieces of the picture that hang together count as one, so a long shirt stays a shirt. */
export function patchesOf(body: Body, sheet: Sheet): { all: Patch[]; hands: Patch[] } {
  const n = body.maps.length, up = Array.from({ length: n }, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, first = new Map<string, number>();
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const i = t * 3 + k, key = `${body.maps[t]} ${body.uvs[i]!.map((v) => v.toFixed(4)).join()}`, old = first.get(key); if (old === undefined) first.set(key, t); else up[top(t)] = top(old); }
  const LEGS = new Set(['Thigh', 'Calf'].flatMap((b) => ['L', 'R'].map((s) => boneOf(`${s}_${b}`)))), ENDS = new Set(['Hand', 'Foot', 'Toe0'].flatMap((b) => ['L', 'R'].map((s) => boneOf(`${s}_${b}`)))), HANDS = new Set(['L', 'R'].map((s) => boneOf(`${s}_Hand`)));
  const legs = new Map<number, [number, number, number]>(), at = (t: number): [number, number][] => [0, 1, 2].map((k) => onSheet(sheet, body.maps[t]!, ...body.uvs[t * 3 + k]!));
  const main = (t: number): number => body.weights[t * 3]![0]![0];
  for (let t = 0; t < n; t++) { const c = legs.get(top(t)) ?? [0, 0, 0], uv = at(t), area = Math.abs((uv[1]![0] - uv[0]![0]) * (uv[2]![1] - uv[0]![1]) - (uv[2]![0] - uv[0]![0]) * (uv[1]![1] - uv[0]![1])); c[ENDS.has(main(t)) ? 2 : LEGS.has(main(t)) || main(t) === 0 ? 1 : 0] += area; legs.set(top(t), c); }
  const all: Patch[] = [], hands: Patch[] = [];
  for (let t = 0; t < n; t++) { const bone = main(t), [other, leg, end] = legs.get(top(t))!, kind = body.maps[t] !== 'body' || end > other + leg ? 0 : leg > other ? 2 : 1, patch = { at: at(t), kind }; all.push(patch); if (HANDS.has(bone) && body.maps[t] === 'body') hands.push(patch); }
  return { all, hands };
}

/** A body as whole numbers. Places only hold what differs from the corner before. A triangle's corner is counted back from the next one that has not been used, which is 0. */
export interface BakedBody { points: number[]; uvs: number[]; bones: number[]; first: number[]; faces: number[] }

/** Writes a body as whole numbers of a unit, and its places on the picture as whole numbers of a dot's quarter. */
export function written(m: Loose, unit: number, fine: number): BakedBody {
  const flat = m.points.map((p) => p.toArray().map((v) => Math.round(v / unit))), uv = m.uvs.map((p) => p.map((v) => Math.round(v * fine))), less = (list: number[][]): number[] => list.flatMap((p, i) => p.map((v, k) => v - (i ? list[i - 1]![k]! : 0))), faces: number[] = [];
  let next = 0;
  for (const i of m.faces) { faces.push(next - i); if (i === next) next++; }
  return { points: less(flat), uvs: less(uv), bones: m.bones.map(([a, b]) => a + b * BONES.length), first: m.first.map((w) => Math.round(w * 100)), faces };
}

/** Where a kept corner is in a pose, the two bones mixed by their weights. */
export function cornerIn(m: Loose, i: number, rest: Pose, now: Pose): Vector3 {
  const one = (b: number): Vector3 => m.points[i]!.clone().sub(rest.places[b]!).applyQuaternion(now.turns[b]!.clone().multiply(rest.turns[b]!.clone().invert())).add(now.places[b]!);
  return one(m.bones[i]![0]).lerp(one(m.bones[i]![1]), 1 - m.first[i]!);
}
