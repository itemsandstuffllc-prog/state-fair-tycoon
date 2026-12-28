// Turns the library's clips into loops for the game. Reads no files.
import { Quaternion, Vector3 } from 'three';
import { boneOf } from './fbx.ts';
import type { Film, Pose } from './fbx.ts';

/** The only clips that may be baked, without the m_ or f_ in front. */
export const ALLOWED: readonly string[] = ['walk_stroll_01', 'walk_stroll_02', 'walk_slow_01', 'walk_neutral_01', 'idle_breathe_01', 'idle_look_around_01', 'idle_neutral_01', 'gestic_talk_relaxed_01', 'gestic_talk_neutral_01', 'cheer_01', 'claphands_01', 'drink_drinking', 'cell_phone_textmessage', 'wave_01', 'sit_table_idle_neutral_01'];

/** The name of a clip's file. Throws for a clip that is not on the list. */
export function fileOf(clip: string, set: 'm' | 'f'): string {
  if (!ALLOWED.includes(clip)) throw new Error(`the clip ${clip} may not be baked`);
  return `${set}_${clip}.max.fbx`;
}

/** A clip that ends as it begins. Travel is how far it goes in one round, in metres, and is taken out of the poses. */
export interface Loop { seconds: number; travel: number; poses: Pose[] }

/** How unlike two poses are: the turns of all bones, and the hips' places. */
export function unlike(a: Pose, b: Pose): number { return a.turns.reduce((n, q, i) => n + q.angleTo(b.turns[i]!), 0) + a.places[0]!.distanceTo(b.places[0]!) * 10; }

const mixed = (a: Pose, b: Pose, t: number): Pose => ({ places: a.places.map((p, i) => p.clone().lerp(b.places[i]!, t)), turns: a.turns.map((q, i) => q.clone().slerp(b.turns[i]!, t)) });

/** Makes a clip that travels stay in place: the steady part of the way is taken out, the sway of the hips stays. What little the end differs from the start is spread over the round. */
export function inPlace(film: Film): Loop {
  const first = film.poses[0]!, last = film.poses.at(-1)!, gone = last.places[0]!.clone().sub(first.places[0]!).setY(0), n = film.poses.length - 1;
  if (Math.abs(gone.x) > Math.abs(gone.z) * 0.05) throw new Error('the clip does not walk straight ahead');
  const still = film.poses.map((p, i): Pose => ({ places: p.places.map((v) => v.clone().addScaledVector(gone, -i / n)), turns: p.turns })), end = still.at(-1)!, start = still[0]!;
  const poses = still.map((p, i): Pose => { const t = i / n; return { places: p.places.map((v, b) => v.clone().add(start.places[b]!.clone().sub(end.places[b]!).multiplyScalar(t))), turns: p.turns.map((q, b) => new Quaternion().slerp(start.turns[b]!.clone().multiply(end.turns[b]!.clone().invert()), t).multiply(q)) }; });
  return { seconds: film.seconds, travel: gone.z, poses };
}

/** Cuts a loop out of a clip that stays in place. A short clip is kept whole. Of a long one, the stretch that ends most like it begins is taken, within the seconds given, and its last moments go over into those before its start. */
export function cutLoop(film: Film, least: number, most: number, within: readonly [number, number] = [0, film.seconds], blend = 0.5): Loop {
  const step = film.seconds / (film.poses.length - 1), poses = film.poses, soft = Math.round(blend / step), from = Math.round(within[0] / step), to = Math.min(poses.length - 1, Math.round(within[1] / step));
  if (film.seconds <= most) return inPlaceStill(film);
  let best = Infinity, a = 0, b = 0;
  for (let i = Math.max(from, soft); i < to; i++) for (let j = i + Math.round(least / step); j <= Math.min(to, i + Math.round(most / step)); j++) { const d = unlike(poses[i]!, poses[j]!); if (d < best) { best = d; a = i; b = j; } }
  if (best === Infinity) throw new Error('no loop fits in the seconds given');
  const out = poses.slice(a, b + 1).map((p, k) => { const left = b - a - k, t = left >= soft ? 0 : 1 - left / soft; return t === 0 ? p : mixed(p, poses[a - left]!, t * t * (3 - 2 * t)); });
  return { seconds: (b - a) * step, travel: 0, poses: out };
}

/** A whole clip that stays in place, its end brought to its start. */
function inPlaceStill(film: Film): Loop {
  const n = film.poses.length - 1, first = film.poses[0]!, soft = Math.min(n, Math.round((0.5 * n) / film.seconds));
  return { seconds: film.seconds, travel: 0, poses: film.poses.map((p, i) => (i <= n - soft ? p : mixed(p, first, (i - n + soft) / soft))) };
}

/** Fewer poses of a loop, this many a second, evenly spread. */
export function sampled(loop: Loop, rate: number): Loop {
  const n = Math.max(2, Math.round(loop.seconds * rate)), m = loop.poses.length - 1;
  return { ...loop, poses: Array.from({ length: n + 1 }, (_, i) => { const t = (i * m) / n, k = Math.min(m - 1, Math.floor(t)); return mixed(loop.poses[k]!, loop.poses[k + 1]!, t - k); }) };
}

/** How the bones are held otherwise than in the library: by name, how many degrees each is tipped back, and lowered at the outside. */
export type Bearing = Readonly<Record<string, { back?: number; down?: number }>>;

/** A loop held more upright. Heads look straight ahead in the library, but the game looks down on everybody, and from there they seem bowed. */
export function upright(loop: Loop, bearing: Bearing): Loop {
  const turns = Object.entries(bearing).map(([name, { back = 0, down = 0 }]) => ({ bone: boneOf(name), turn: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (-back * Math.PI) / 180).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (down * (name[0] === 'L' ? -1 : 1) * Math.PI) / 180)) }));
  return { ...loop, poses: loop.poses.map((p) => ({ places: p.places, turns: p.turns.map((q, b) => { const t = turns.find((x) => x.bone === b); return t ? t.turn.clone().multiply(q) : q; }) })) };
}

/** The leg of whoever a clip was made on: from hip to knee to ankle, in metres. */
export function legOf(p: Pose): number { const at = (n: string): Vector3 => p.places[boneOf(n)]!; return at('L_Thigh').distanceTo(at('L_Calf')) + at('L_Calf').distanceTo(at('L_Foot')); }

/** A loop as whole numbers: the hips' place and every bone's turn, each as a run along the frames that only holds what differs from the frame before. */
export interface BakedClip { seconds: number; frames: number; travel: number; leg: number; moves: number[] }

/** Writes a loop as whole numbers of these units. */
export function writtenClip(loop: Loop, unit: number, fine: number): BakedClip {
  const rows: number[][] = [];
  for (const p of loop.poses) {
    const before = rows.at(-1), row = p.places[0]!.toArray().map((v) => Math.round(v / unit));
    p.turns.forEach((q, b) => {
      const v = q.toArray(), was = before?.slice(3 + b * 4, 7 + b * 4) ?? [0, 0, 0, 1], sign = v.reduce((n, x, k) => n + x * was[k]!, 0) < 0 ? -1 : 1;
      row.push(...v.map((x) => Math.round((x * sign) / fine)));
    });
    rows.push(row);
  }
  return { seconds: +loop.seconds.toFixed(4), frames: rows.length, travel: +loop.travel.toFixed(4), leg: +legOf(loop.poses[0]!).toFixed(4), moves: rows[0]!.flatMap((_, k) => rows.map((r, f) => r[k]! - (f ? rows[f - 1]![k]! : 0))) };
}
