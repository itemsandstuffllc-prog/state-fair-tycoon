import data from './livestock.json';

// The animals' baked data, as tools/models writes it, turned into plain numbers. Nothing here needs a browser.
// A body is a mesh with its coat. A motion is a set of bones with its clips. Bodies of the same build share one motion.

/** One clip as it is baked. */
interface BakedClip { seconds: number; frames: number; moves: number[] }
/** One motion and one body as they are baked. The words are explained in tools/models/flesh.ts. */
interface BakedMotion { speed: number; bones: number[]; clips: Record<string, BakedClip>; graze: { from: number; to: number } }
interface BakedBody { motion: string; points: number[]; of: number[]; two: number[]; share: number[]; uvs?: number[]; ink?: number[]; colors?: string[][]; faces: number[]; far: number[]; room: { back: number; front: number; side: number; high: number }; ahead: number; mouth: { down: number; up: number }; chest: number }
const MOTIONS = data.motions as unknown as Record<string, BakedMotion>, ALL = data.bodies as unknown as Record<string, BakedBody>;

/** The clips an animal can play. */
export type ClipName = 'Idle' | 'Walk' | 'Eat' | 'Call';
/** Every body there is, in order. */
export const BODIES: readonly string[] = Object.keys(ALL);
/** How many numbers a bone takes in each frame of the picture: a place and a turn, four each. */
const EACH = 8;
/** The most bones any motion has. The picture is this wide for all of them. */
export const BONES = Math.max(...Object.values(MOTIONS).map((m) => m.bones.length / 3));

const motionOf = (body: string): BakedMotion => MOTIONS[ALL[body]!.motion]!;
/** What is known of a body before it is drawn: how fast it walks, the room it takes, when and where its mouth is down while it eats, how high its mouth is then and at rest, and how far ahead its legs and chest come. */
export interface Breed { speed: number; room: BakedBody['room']; graze: { from: number; to: number; ahead: number }; mouth: BakedBody['mouth']; chest: number }
const breeds = new Map(Object.entries(ALL).map(([name, b]): [string, Breed] => { const { speed, graze } = MOTIONS[b.motion]!; return [name, { speed, room: b.room, graze: { ...graze, ahead: b.ahead }, mouth: b.mouth, chest: b.chest }]; }));
/** The facts of one body. */
export const breedOf = (body: string): Breed => breeds.get(body)!;
/** How long a clip of a body takes, in seconds. */
export const secondsOf = (body: string, clip: ClipName): number => motionOf(body).clips[clip]!.seconds;

/** Where each clip of each motion starts in the picture, counted in frames, and how many frames there are in all. */
const starts = new Map<string, number>();
let total = 0;
for (const [name, m] of Object.entries(MOTIONS)) for (const [clip, c] of Object.entries(m.clips)) { starts.set(`${name} ${clip}`, total); total += c.frames; }
/** How many frames the picture of the bones has. */
export const FRAMES = total;

/** The row of the picture for a second of a clip. A row between two is a mix of both. */
export function rowOf(body: string, clip: ClipName, second: number): number {
  const { seconds, frames } = motionOf(body).clips[clip]!;
  return starts.get(`${ALL[body]!.motion} ${clip}`)! + Math.min(1, Math.max(0, second / seconds)) * (frames - 1);
}

/** Every bone in every frame of every clip, as the graphics card reads them: a row for each frame, and for each bone its place in metres and its turn. One spare row at the end lets the last frame look one ahead. */
export function framePicture(): { width: number; height: number; values: Float32Array } {
  const width = BONES * 2, height = FRAMES + 1, values = new Float32Array(width * height * 4);
  for (const [name, m] of Object.entries(MOTIONS)) for (const [clip, { frames, moves }] of Object.entries(m.clips)) {
    const start = starts.get(`${name} ${clip}`)!;
    for (let k = 0; k * frames < moves.length; k++) {
      const bone = Math.floor(k / 7), part = k % 7, scale = part < 3 ? data.unit : data.turn;
      let sum = 0;
      for (let f = 0; f < frames; f++) values[(start + f) * width * 4 + bone * EACH + (part < 3 ? part : part + 1)] = (sum += moves[k * frames + f]!) * scale;
    }
  }
  return { width, height, values };
}

/** The corners of a body: each one's place from each of its two bones, the bones, the share of the first, its slope at rest, its place on the body's picture or its colour in each look, and the triangles. The far ones come after the full number of the near ones. */
export interface Hide { points: Float32Array; other: Float32Array; slopes: Float32Array; of: Uint8Array; two: Uint8Array; share: Float32Array; uvs: Float32Array | null; colors: string[][] | null; faces: Uint16Array; full: number; far: number }

/** The slope of the surface at each corner. Corners in the same place share one, so a coat shows no seam where its picture is cut. */
function slopesOf(at: Float32Array, faces: Uint16Array): Float32Array {
  const n = at.length / 3, first = new Map<string, number>(), same = Array.from({ length: n }, (_, i) => { const key = `${at[i * 3]} ${at[i * 3 + 1]} ${at[i * 3 + 2]}`; if (!first.has(key)) first.set(key, i); return first.get(key)!; }), sums = new Float32Array(n * 3), out = new Float32Array(n * 3);
  for (let t = 0; t < faces.length; t += 3) {
    const [a, b, c] = [faces[t]! * 3, faces[t + 1]! * 3, faces[t + 2]! * 3] as const, u = [0, 1, 2].map((k) => at[b + k]! - at[a + k]!) as [number, number, number], w = [0, 1, 2].map((k) => at[c + k]! - at[a + k]!) as [number, number, number], slope = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const i of [a, b, c]) slope.forEach((v, k) => { sums[same[i / 3]! * 3 + k]! += v; });
  }
  for (let i = 0; i < n; i++) { const from = same[i]! * 3, long = Math.hypot(sums[from]!, sums[from + 1]!, sums[from + 2]!) || 1; for (let k = 0; k < 3; k++) out[i * 3 + k] = sums[from + k]! / long; }
  return out;
}

/** Unpacks one body. */
export function hideOf(body: string): Hide {
  const b = ALL[body]!, homes = motionOf(body).bones, n = b.of.length, at = new Float32Array(n * 3), points = new Float32Array(n * 3), other = new Float32Array(n * 3), faces = new Uint16Array(b.faces.length + b.far.length), last = [0, 0, 0];
  for (let i = 0; i < n * 3; i++) { const v = (last[i % 3]! += b.points[i]!), c = Math.floor(i / 3); at[i] = v * data.unit; points[i] = (v - homes[b.of[c]! * 3 + (i % 3)]!) * data.unit; other[i] = (v - homes[b.two[c]! * 3 + (i % 3)]!) * data.unit; }
  // A corner is counted back from the next one that no triangle has had yet, which is 0.
  let next = 0, far = 0;
  b.faces.forEach((back, i) => { faces[i] = next - back; if (back === 0) next++; });
  b.far.forEach((step, i) => { faces[b.faces.length + i] = far += step; });
  const sums = [0, 0], uvs = b.uvs ? Float32Array.from(b.uvs, (step, i) => (sums[i % 2]! += step) / 2048) : null;
  return { points, other, slopes: slopesOf(at, faces.subarray(0, b.faces.length)), of: Uint8Array.from(b.of), two: Uint8Array.from(b.two), share: Float32Array.from(b.share, (s) => s / 100), uvs, colors: b.ink ? b.ink.map((i) => b.colors![i]!) : null, faces, full: b.faces.length, far: b.far.length };
}

/** Where a corner of an animal is in a row of the picture, before the animal is set down and turned. It is what the graphics card works out, done here for the tests. */
export function cornerAt(hide: Hide, picture: ReturnType<typeof framePicture>, corner: number, row: number): [number, number, number] {
  const by = (bone: number, from: Float32Array): [number, number, number] => {
    const at = (r: number): number[] => { const start = r * picture.width * 4 + bone * EACH; return [...picture.values.subarray(start, start + EACH)]; }, low = Math.floor(row), a = at(low), b = at(low + 1), m = a.map((v, i) => v + (b[i]! - v) * (row - low));
    const [x, y, z] = [0, 1, 2].map((k) => from[corner * 3 + k]!) as [number, number, number], long = Math.hypot(...m.slice(4)), [i, j, k, w] = m.slice(4).map((v) => v / long) as [number, number, number, number];
    const p = j * z - k * y + w * x, q = k * x - i * z + w * y, r = i * y - j * x + w * z;
    return [x + 2 * (j * r - k * q) + m[0]!, y + 2 * (k * p - i * r) + m[1]!, z + 2 * (i * q - j * p) + m[2]!];
  };
  const one = by(hide.of[corner]!, hide.points), two = by(hide.two[corner]!, hide.other), s = hide.share[corner]!;
  return [0, 1, 2].map((k) => one[k]! * s + two[k]! * (1 - s)) as [number, number, number];
}
