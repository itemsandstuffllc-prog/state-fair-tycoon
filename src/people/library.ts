import data from './people.json';
import { pose } from './bones.ts';
import type { Frame, Moment } from './bones.ts';

// The people's baked data, as tools/people writes it, turned into plain numbers. Nothing here needs a browser.

/** Which clips a body plays: those made for its build. */
export type SetName = 'm' | 'f';
interface BakedClip { seconds: number; frames: number; travel: number; leg: number; moves: number[] }
interface BakedBody { points: number[]; uvs: number[]; bones: number[]; first: number[]; faces: number[] }
interface Baked { set: SetName; child?: boolean; high: number; leg: number; mean: [number, number]; places: number[]; turns: number[]; lift: Record<string, number>; near: BakedBody; far: BakedBody; tiny: BakedBody }
const ALL = data.people as unknown as Record<string, Baked>, CLIPS = data.clips as unknown as Record<string, Record<SetName, BakedClip>>;

/** Everybody in the set, by the short names of their files. Their numbers are their places in this list. */
export const PEOPLE: readonly string[] = Object.keys(ALL);
const LIST = PEOPLE.map((p) => ALL[p]!);
/** True for the numbers of the children. */
export const isChild = (who: number): boolean => LIST[who]!.child === true;
/** Which build's clips a person plays: 0 or 1. */
export const buildOf = (who: number): number => (LIST[who]!.set === 'm' ? 0 : 1);
/** Every clip, by name. A clip's number is its place in this list. */
export const CLIP_NAMES: readonly string[] = Object.keys(CLIPS);
/** The number of a clip. Throws when there is none by that name. */
export function clipNumber(name: string): number { const i = CLIP_NAMES.indexOf(name); if (i < 0) throw new Error(`there is no clip named ${name}`); return i; }
/** True for the clips that go somewhere. */
export const isWalk: readonly boolean[] = CLIP_NAMES.map((n) => CLIPS[n]!.m.travel > 0);

/** The levels of detail, finest first. */
export const LEVELS = ['near', 'far', 'tiny'] as const;
/** One of the levels of detail. */
export type Level = (typeof LEVELS)[number];

/** How many bones everybody has. */
export const BONES = data.bones.length;
/** How many colour dots a bone takes in a frame of the picture: its place, and its turn. */
export const EACH = 2;

const starts: Record<SetName, number[]> = { m: [], f: [] }, totals = { m: 0, f: 0 };
for (const name of CLIP_NAMES) for (const set of ['m', 'f'] as const) { starts[set].push(totals[set]); totals[set] += CLIPS[name]![set].frames; }
/** How many frames the picture of the bones has. */
export const FRAMES = Math.max(totals.m, totals.f);

/** How long a clip takes a person, in seconds, at its own pace. */
export const secondsOf = (who: number, clip: number): number => CLIPS[CLIP_NAMES[clip]!]![LIST[who]!.set].seconds;
/** How fast a person goes when a walk plays at its own pace, in metres a second. It is what the clip travels in a round, made longer or shorter with the leg. A clip that stays in place gives 0. */
export function paceOf(who: number, clip: number): number { const p = LIST[who]!, c = CLIPS[CLIP_NAMES[clip]!]![p.set]; return (c.travel * p.leg) / c.leg / c.seconds; }
/** The walk whose own pace is nearest to a speed, for a person's build. */
export function walkFor(who: number, speed: number): number { let best = -1; isWalk.forEach((walks, clip) => { if (walks && (best < 0 || Math.abs(paceOf(who, clip) - speed) < Math.abs(paceOf(who, best) - speed))) best = clip; }); return best; }
/** How high a person's hips are as a clip begins, in metres. */
export function hipsOf(who: number, clip: number): number { const p = LIST[who]!, name = CLIP_NAMES[clip]!, c = CLIPS[name]![p.set]; return (c.moves[c.frames]! * data.unit * p.leg) / c.leg + p.lift[name]!; }
/** How tall a person is, in metres. */
export const tallOf = (who: number): number => LIST[who]!.high;
/** How bright the top and the bottom are in a person's picture, on the whole. A cloth that person does not wear gives 0. */
export const brightnessOf = (who: number): readonly [number, number] => LIST[who]!.mean;

/** The row of the picture for a second of a clip. A row between two is a mix of both. */
export function rowOf(who: number, clip: number, second: number): number {
  const { set } = LIST[who]!, { seconds, frames } = CLIPS[CLIP_NAMES[clip]!]![set];
  return starts[set][clip]! + Math.min(1, Math.max(0, second / seconds)) * (frames - 1);
}

/** The proportions of a person. */
export function frameOf(who: number): Frame { const p = LIST[who]!; return { places: p.places.map((v) => v * data.unit), turns: p.turns.map((v) => v * data.turn), from: data.bones, leg: p.leg }; }

/** Every bone of every person in every frame of every clip, as the graphics card reads them. A row for each frame, and in it the people side by side, each bone with its place in metres and its turn. One spare row at the end lets the last frame look one ahead. */
export function framePicture(): { width: number; height: number; values: Float32Array } {
  const across = BONES * EACH * 4, width = BONES * EACH * PEOPLE.length, height = FRAMES + 1, values = new Float32Array(width * height * 4), films = { m: unpack('m'), f: unpack('f') };
  LIST.forEach((p, who) => {
    const frame = frameOf(who), film = films[p.set];
    CLIP_NAMES.forEach((name, c) => { for (let f = 0; f < CLIPS[name]![p.set].frames; f++) { const row = starts[p.set][c]! + f; pose(frame, { hips: film[row]!, turns: film[row]!.subarray(3), leg: CLIPS[name]![p.set].leg }, p.lift[name]!, values, row * width * 4 + who * across); } });
    // The last row is there twice.
    const end = totals[p.set] * width * 4 + who * across;
    values.copyWithin(end, end - width * 4, end - width * 4 + across);
  });
  return { width, height, values };
}

/** The frames of all clips of one set, one after another: the hips' place and every bone's turn. */
function unpack(set: SetName): Float32Array[] {
  const each = 3 + BONES * 4;
  return CLIP_NAMES.flatMap((name) => {
    const { frames, moves } = CLIPS[name]![set], out = Array.from({ length: frames }, () => new Float32Array(each));
    for (let k = 0; k < each; k++) { let sum = 0; for (let f = 0; f < frames; f++) out[f]![k] = (sum += moves[k * frames + f]!) * (k < 3 ? data.unit : data.turn); }
    return out;
  });
}

/** The moment a clip begins, as a person's build has it. */
export function firstMoment(who: number, clip: number): Moment {
  const { frames, moves, leg } = CLIPS[CLIP_NAMES[clip]!]![LIST[who]!.set], first = (k: number): number => moves[k * frames]! * (k < 3 ? data.unit : data.turn);
  return { hips: [0, 1, 2].map(first), turns: Array.from({ length: BONES * 4 }, (_, k) => first(k + 3)), leg };
}

/** A body ready to draw: its corners in metres with their slopes, their places on the picture, their two bones, the weight of the first from 0 to 1, and the triangles. */
export interface Shape { points: Float32Array; normals: Float32Array; uvs: Float32Array; bones: Uint8Array; first: Float32Array; faces: Uint16Array }

/** Unpacks one person at one level of detail. */
export function shapeOf(who: number, level: Level): Shape {
  const b = LIST[who]![level], n = b.first.length, points = new Float32Array(n * 3), uvs = new Float32Array(n * 2), bones = new Uint8Array(n * 2), faces = new Uint16Array(b.faces.length), at = [0, 0, 0], uv = [0, 0];
  for (let i = 0; i < n * 3; i++) points[i] = (at[i % 3]! += b.points[i]!) * data.unit;
  for (let i = 0; i < n * 2; i++) uvs[i] = (uv[i % 2]! += b.uvs[i]!) / data.fine;
  b.bones.forEach((pair, i) => { bones[i * 2] = pair % BONES; bones[i * 2 + 1] = Math.floor(pair / BONES); });
  // A corner is counted back from the next one that no triangle has had yet, which is 0.
  let next = 0;
  b.faces.forEach((back, i) => { faces[i] = next - back; if (back === 0) next++; });
  return { points, normals: slopes(b.points, points, faces), uvs, bones, first: Float32Array.from(b.first, (w) => w / 100), faces };
}

/** The slope at each corner, the same for corners in the same place, so that a seam in the picture does not show. */
function slopes(moves: readonly number[], points: Float32Array, faces: Uint16Array): Float32Array {
  const n = points.length / 3, keys: number[] = [], sums = new Map<number, [number, number, number]>(), out = new Float32Array(n * 3), at = [0, 0, 0];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) at[k]! += moves[i * 3 + k]!; keys.push(((at[0]! + 4096) * 8192 + at[1]! + 4096) * 8192 + at[2]! + 4096); sums.set(keys[i]!, [0, 0, 0]); }
  const p = (i: number, k: number): number => points[i * 3 + k]!;
  for (let t = 0; t < faces.length; t += 3) {
    const a = faces[t]!, b = faces[t + 1]!, c = faces[t + 2]!, e = [0, 1, 2].map((k) => p(b, k) - p(a, k)) as [number, number, number], f = [0, 1, 2].map((k) => p(c, k) - p(a, k)) as [number, number, number];
    const v = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const i of [a, b, c]) { const s = sums.get(keys[i]!)!; for (let k = 0; k < 3; k++) s[k]! += v[k]!; }
  }
  keys.forEach((key, i) => { let s = sums.get(key)!, long = Math.hypot(...s);
    // Two sides that cancel each other out leave no slope. Then it is taken as facing out from the middle.
    if (long < 1e-9) { s = [p(i, 0), 0.02, p(i, 2)]; long = Math.hypot(...s); }
    for (let k = 0; k < 3; k++) out[i * 3 + k] = s[k]! / long; });
  return out;
}
