// Turns an animal with blended corners and a set of clips into the game's own data. Reads no files.
import { Quaternion, Vector3 } from 'three';
import type { Fleshed, Pose, Take } from './fbx.ts';
import { withBones } from './fbx.ts';
import type { BakedAnimal, BakedClip } from './rig.ts';

/** How a set of bones moves: metres a second it goes forward in its walk, the bones' places at rest, its clips, and the seconds of the eating clip between which its mouth is down. Many bodies can share one. */
export interface BakedMotion { speed: number; bones: number[]; clips: Record<string, BakedClip>; graze: { from: number; to: number } }

/** One body: the motion it follows, and its corners at rest as differences from one to the next, with their two bones and the share of the first in hundredths. */
export interface BakedBody {
  motion: string; points: number[]; of: number[]; two: number[]; share: number[];
  /** Places on the body's own picture, in 2048ths, as differences. A body without a picture has a colour line for each corner instead. */
  uvs?: number[]; ink?: number[]; colors?: string[][];
  /** Three corners for each triangle, counted back from the next corner that no triangle has had yet, which is 0. Far makes the lighter body from the same corners, as differences. */
  faces: number[]; far: number[];
  /** The bone of a part that some animals go without. */
  extra?: number;
  /** The most room it takes in any frame of any clip, how far ahead its mouth is when it is down, and how high the mouth then is and how high at rest. Chest is how far ahead its legs and what else is as low come while it stands. */
  room: { back: number; front: number; side: number; high: number }; ahead: number; mouth: { down: number; up: number }; chest: number;
}
/** The units of the whole numbers and how many moments a second each clip keeps. */
export interface FleshUnits { unit: number; turn: number; rates: Record<string, number> }
/** Makes a mesh lighter: gives fewer triangles over the same corners. */
export type Lighten = (faces: readonly [number, number, number][], points: readonly Vector3[], share: number) => [number, number, number][];

const steps = (list: readonly number[], apart: number): number[] => list.map((n, i) => n - (list[i - apart] ?? 0)), short = (n: number): number => +n.toFixed(3);

/** Where a corner is in a pose. Its place is measured from the bones' homes. */
export function placed(p: Vector3, [a, b, share]: readonly [number, number, number], homes: readonly Vector3[], { turns, places }: Pose): Vector3 {
  const one = (k: number): Vector3 => p.clone().sub(homes[k]!).applyQuaternion(turns[k]!).add(places[k]!);
  return share > 0.999 ? one(a) : one(a).multiplyScalar(share).add(one(b).multiplyScalar(1 - share));
}

/** Bakes the clips of a set of bones. The poses hold the kept bones only. */
export function bakeMotion(homes: readonly Vector3[], takes: readonly Take[], speed: number, graze: BakedMotion['graze'], { unit, turn: fine, rates }: FleshUnits): BakedMotion {
  const clips = Object.fromEntries(takes.map((take) => {
    const frames = take.frames ?? Math.max(2, Math.round(take.seconds * rates[take.name]!) + 1), rows: number[][] = [];
    for (let f = 0; f < frames; f++) {
      const { turns, places } = take.at((take.seconds * f) / (frames - 1)), row: number[] = [];
      homes.forEach((_, b) => {
        const q = turns[b]!.clone().normalize(), before = rows.at(-1)?.slice(b * 7 + 3, b * 7 + 7) ?? [0, 0, 0, 1];
        // A turn and its opposite are the same. The one nearest the frame before keeps the runs smooth.
        if (q.x * before[0]! + q.y * before[1]! + q.z * before[2]! + q.w * before[3]! < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        row.push(...places[b]!.toArray().map((n) => Math.round(n / unit)), ...q.toArray().map((n) => Math.round(n / fine)));
      });
      rows.push(row);
    }
    return [take.name, { seconds: +take.seconds.toFixed(4), frames, moves: rows[0]!.flatMap((_, k) => steps(rows.map((r) => r[k]!), 1)) }];
  }));
  return { speed: +speed.toFixed(4), bones: homes.flatMap((h) => h.toArray().map((n) => Math.round(n / unit))), clips, graze: { from: short(graze.from), to: short(graze.to) } };
}

/** What a body needs beside its file: which motion it follows, how it is coloured, and the share of its triangles that make the lighter one. */
export interface Dress { motion: string; paints?: Readonly<Record<string, readonly string[]>>; far: number }

/** Bakes the mesh of a body. Head names the bone that carries the mouth. */
export function bakeBody(f: Fleshed, skin: ReturnType<typeof withBones>, homes: readonly Vector3[], takes: readonly Take[], head: number, dress: Dress, { unit }: FleshUnits, lighten: Lighten): BakedBody {
  const order: number[] = [], seat = new Map<number, number>(), faces: number[] = [], whole = (v: Vector3): number[] => v.toArray().map((n) => Math.round(n / unit));
  for (const i of f.faces.flat()) { const seen = seat.get(i); faces.push(seen === undefined ? 0 : order.length - seen); if (seen === undefined) seat.set(i, order.push(i) - 1); }
  const points = order.map((i) => f.points[i]!), holds = order.map((i) => skin.holds[i]!), room = { back: 0, front: 0, side: 0, high: 0 }, seated = f.faces.map((t) => t.map((i) => seat.get(i)!) as [number, number, number]);
  let low = Infinity, ahead = 0, up = Infinity, chest = 0;
  const knees = Math.max(...points.map((p) => p.y)) * 0.3;
  for (const take of takes) for (let t = 0; t <= 1; t += 1 / 24) {
    const pose = take.at(t * take.seconds);
    points.forEach((p, i) => {
      const v = placed(p, holds[i]!, homes, pose);
      room.back = Math.max(room.back, -v.z); room.front = Math.max(room.front, v.z); room.side = Math.max(room.side, Math.abs(v.x)); room.high = Math.max(room.high, v.y);
      if (take.name === 'Eat' && holds[i]![0] === head && v.y < low) { low = v.y; ahead = v.z; }
      if (take.name === 'Eat' && t === 0 && holds[i]![0] === head) up = Math.min(up, v.y);
      if (take.name !== 'Walk' && p.y < knees && holds[i]![0] !== head) chest = Math.max(chest, v.z);
    });
  }
  const skinned = dress.paints ? (() => { const names = [...new Set(f.inks)]; return { ink: order.map((i) => names.indexOf(f.inks[i]!)), colors: names.map((n) => { const c = dress.paints![n]; if (!c) throw new Error(`the paint ${n} has no colour`); return [...c]; }) }; })() : { uvs: steps(order.flatMap((i) => f.uvs[i]!.map((n) => Math.round(n * 2048))), 2) };
  return {
    motion: dress.motion, points: steps(points.flatMap(whole), 3), of: holds.map((h) => h[0]), two: holds.map((h) => h[1]), share: holds.map((h) => Math.round(h[2] * 100)), ...skinned,
    faces, far: steps(lighten(seated, points, dress.far).flat(), 1), room: { back: short(room.back), front: short(room.front), side: short(room.side), high: short(room.high) }, ahead: short(ahead), mouth: { down: short(low), up: short(up) }, chest: short(chest),
  };
}

/** Turns an animal whose corners each follow one bone, as tools/models/rig.ts bakes it, into a motion and a body of this kind. */
export function fromRigid(a: BakedAnimal, motion: string): { motion: BakedMotion; body: BakedBody } {
  const faces: number[] = [], last = [0, 0, 0];
  let next = 0;
  for (const back of a.faces) { faces.push(next - back); if (back === 0) next++; }
  // Its corners are kept from their own bones. Here they are kept from the ground.
  const points = a.points.map((n, i) => (last[i % 3]! += n) + a.bones[a.of[Math.floor(i / 3)]! * 3 + (i % 3)]!);
  return {
    motion: { speed: a.speed, bones: a.bones, clips: a.clips, graze: { from: a.graze.from, to: a.graze.to } },
    body: { motion, points: steps(points, 3), of: a.of, two: a.of, share: a.of.map(() => 100), ink: a.ink, colors: a.colors, faces: a.faces, far: steps(faces.slice(0, a.light), 1), ...(a.extra === undefined ? {} : { extra: a.extra }), room: a.room, ahead: a.graze.ahead, mouth: { down: 0, up: short(a.room.high * 0.35) }, chest: a.room.front },
  };
}

/** A pose in which nothing has moved. */
export const still = (homes: readonly Vector3[]): Pose => ({ turns: homes.map(() => new Quaternion()), places: homes.map((h) => h.clone()) });
