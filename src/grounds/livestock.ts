import data from './livestock.json';

// The animals' baked data, as tools/models writes it, turned into plain numbers. Nothing here needs a browser.

/** One clip as it is baked. */
interface BakedClip { seconds: number; frames: number; moves: number[] }
/** One animal as it is baked. The words are explained in tools/models/rig.ts. */
interface Baked {
  speed: number; bones: number[]; extra?: number; colors: string[][]; points: number[]; of: number[]; ink: number[]; faces: number[]; light: number;
  room: { back: number; front: number; side: number; high: number }; graze: { from: number; to: number; ahead: number }; clips: Record<string, BakedClip>;
}
const ALL = data.animals as unknown as Record<string, Baked>;

/** The clips an animal can play. */
export type ClipName = 'Idle' | 'Walk' | 'Eat' | 'Call';
/** Every kind of animal in the pack that the game uses, in order. */
export const BREEDS: readonly string[] = Object.keys(ALL);
/** How many looks each kind has: one for each palette. */
export const LOOKS = 3;
/** How many numbers a bone takes in each frame of the picture: a place and a turn, four each. */
const EACH = 8;
/** The most bones any kind has. The picture is this wide for all of them. */
export const BONES = Math.max(...Object.values(ALL).map((a) => a.bones.length / 3));

/** What is known of a kind before it is drawn: how fast it walks, the room it takes, and when and where its mouth is down while it eats. */
export type Breed = Pick<Baked, 'speed' | 'room' | 'graze'>;
/** The facts of one kind. */
export const breedOf = (kind: string): Breed => ALL[kind]!;
/** How long a clip of a kind takes, in seconds. */
export const secondsOf = (kind: string, clip: ClipName): number => ALL[kind]!.clips[clip]!.seconds;

/** Where each clip of each kind starts in the picture, counted in frames, and how many frames there are in all. */
const starts = new Map<string, number>();
let total = 0;
for (const [kind, a] of Object.entries(ALL)) for (const [clip, c] of Object.entries(a.clips)) { starts.set(`${kind} ${clip}`, total); total += c.frames; }
/** How many frames the picture of the bones has. */
export const FRAMES = total;

/** The row of the picture for a second of a clip. A row between two is a mix of both. */
export function rowOf(kind: string, clip: ClipName, second: number): number {
  const { seconds, frames } = ALL[kind]!.clips[clip]!;
  return starts.get(`${kind} ${clip}`)! + Math.min(1, Math.max(0, second / seconds)) * (frames - 1);
}

/** Every bone in every frame of every clip, as the graphics card reads them: a row for each frame, and for each bone its place in metres and its turn. One spare row at the end lets the last frame look one ahead. */
export function framePicture(): { width: number; height: number; values: Float32Array } {
  const width = BONES * 2, height = FRAMES + 1, values = new Float32Array(width * height * 4);
  for (const [kind, a] of Object.entries(ALL)) for (const [clip, { frames, moves }] of Object.entries(a.clips)) {
    const start = starts.get(`${kind} ${clip}`)!;
    for (let k = 0; k * frames < moves.length; k++) {
      const bone = Math.floor(k / 7), part = k % 7, scale = part < 3 ? data.unit : data.turn;
      let sum = 0;
      for (let f = 0; f < frames; f++) values[(start + f) * width * 4 + bone * EACH + (part < 3 ? part : part + 1)] = (sum += moves[k * frames + f]!) * scale;
    }
  }
  return { width, height, values };
}

/** The corners of a kind: each one's place from its own bone, its bone, its colour in each look, and the triangles. The first light numbers of the triangles make the lighter animal. */
export interface Hide { points: Float32Array; of: Uint8Array; colors: string[][]; faces: Uint16Array; light: number; extra: number }

/** Unpacks one kind. */
export function hideOf(kind: string): Hide {
  const a = ALL[kind]!, n = a.of.length, points = new Float32Array(n * 3), faces = new Uint16Array(a.faces.length), last = [0, 0, 0];
  for (let i = 0; i < n * 3; i++) points[i] = (last[i % 3]! += a.points[i]!) * data.unit;
  // A corner is counted back from the next one that no triangle has had yet, which is 0.
  let next = 0;
  a.faces.forEach((back, i) => { faces[i] = next - back; if (back === 0) next++; });
  return { points, of: Uint8Array.from(a.of), colors: a.ink.map((i) => a.colors[i]!), faces, light: a.light, extra: a.extra ?? -1 };
}

/** Where a corner of an animal is in a row of the picture, before the animal is set down and turned. It is what the graphics card works out, done here for the tests. */
export function cornerAt(hide: Hide, picture: ReturnType<typeof framePicture>, corner: number, row: number): [number, number, number] {
  const at = (r: number): number[] => { const from = r * picture.width * 4 + hide.of[corner]! * EACH; return [...picture.values.subarray(from, from + EACH)]; }, low = Math.floor(row), a = at(low), b = at(low + 1), m = a.map((v, i) => v + (b[i]! - v) * (row - low));
  const [x, y, z] = [0, 1, 2].map((k) => hide.points[corner * 3 + k]!) as [number, number, number], long = Math.hypot(...m.slice(4)), [i, j, k, w] = m.slice(4).map((v) => v / long) as [number, number, number, number];
  const p = j * z - k * y + w * x, q = k * x - i * z + w * y, r = i * y - j * x + w * z;
  return [x + 2 * (j * r - k * q) + m[0]!, y + 2 * (k * p - i * r) + m[1]!, z + 2 * (i * q - j * p) + m[2]!];
}
