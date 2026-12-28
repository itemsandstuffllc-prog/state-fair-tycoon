// Gives a skeleton its clips: carries them over from another skeleton, bone role by bone role, and sets the feet, or makes them on the bones. Reads no files.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Fleshed, Pose, Take } from './fbx.ts';
import type { Rigged } from './glb.ts';
import { stand } from './legs.ts';
import type { Leg } from './legs.ts';
import { clipOf, nodesAt } from './rig.ts';

/** Which bone plays which part in a skeleton. A list runs from the body outward. Bones that a skeleton lacks are passed over. What lies lower than the sole, in metres, follows the foot and nothing else, so it stays flat on the ground. One that tips goes nose down from the hips, as a bird does, and others from the chest. */
export interface Roles {
  prefix?: string; sole: number; pelvis: string; tips?: boolean; spine: string[]; neck: string[]; head: string; jaw?: string; ears: string[]; tail: string[]; wings?: string[];
  legs: { pair: 'back' | 'front'; side: 'L' | 'R'; blade?: string; bones: string[]; foot: string; folds: number[]; share: number[]; lift?: number[] }[];
}
/** How a body moves, beyond what its roles say. Angles are in degrees. */
export interface Manner {
  /** A turn that some bones always have, nose down being more. A tail that sticks out at rest hangs by it. */
  rest?: Record<string, number>;
  /** How long a step is against the clip's own, for legs of this length, how high the feet come, and how long one round of the walk takes. */
  stride: number; lift: number; walk: number;
  /** How much of the clip's turns the back, the neck and the tail take. */
  back: number; neck: number; tail: number;
  /** How far the shoulder blade follows the leg. */
  blade: number;
  /** The head's turn when the mouth is down, how the neck's bones share its bend, the most the whole neck may bend, the most the chest may come down to help, and how high above the ground the mouth stops, in metres. While it is down the head sways to the sides and nibbles, both in degrees, or comes up a share of the way between pecks. */
  graze: { face: number; neck: number[]; most: number; chest: number; stop: number; sway: number; nibble: number; peck: number };
}

/** The bones of a skeleton by their parts, as numbers, or -1. */
interface Parts { pelvis: number; tips: boolean; spine: number[]; neck: number[]; head: number; jaw: number; ears: number[]; tail: number[]; wings: number[]; legs: { pair: string; side: string; blade: number; bones: number[]; foot: number; leg: Leg; lift: number[] }[] }

const rad = (d: number): number => (d * Math.PI) / 180, SIDE = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0), NONE = new Quaternion();
const nod = (angle: number): Quaternion => new Quaternion().setFromAxisAngle(SIDE, angle), look = (angle: number): Quaternion => new Quaternion().setFromAxisAngle(UP, angle);
/** A share of a turn. More than all of it goes on the same way. */
export function part(q: Quaternion, share: number): Quaternion { const w = Math.min(1, Math.max(-1, q.w)), s = w < 0 ? -1 : 1, half = Math.acos(w * s), long = Math.sqrt(Math.max(0, 1 - w * w)); return long < 1e-7 ? new Quaternion() : new Quaternion().setFromAxisAngle(new Vector3(q.x, q.y, q.z).multiplyScalar(s / long), 2 * half * share); }

/** The plain name of a bone, without the animal's own name in front. */
export const plain = (name: string, roles: Roles): string => name.replace(new RegExp(roles.prefix ?? '^$'), '');
/** Every bone name that has a part to play. */
export const played = (r: Roles): string[] => [r.pelvis, ...r.spine, ...r.neck, r.head, ...(r.jaw ? [r.jaw] : []), ...r.ears, ...r.tail, ...(r.wings ?? []), ...r.legs.flatMap((l) => [...(l.blade ? [l.blade] : []), ...l.bones, l.foot])];

/** Finds the bones of each part. */
export function partsOf(names: readonly string[], homes: readonly Vector3[], r: Roles): Parts {
  const find = (n: string | undefined): number => names.findIndex((m) => plain(m, r) === n), some = (list: readonly string[] = []): number[] => list.map(find).filter((i) => i >= 0), must = (n: string): number => { const i = find(n); if (i < 0) throw new Error(`there is no bone named ${n}`); return i; };
  return {
    pelvis: must(r.pelvis), tips: r.tips === true, spine: some(r.spine), neck: some(r.neck), head: must(r.head), jaw: find(r.jaw), ears: some(r.ears), tail: some(r.tail), wings: some(r.wings),
    legs: r.legs.map((l) => { const bones = l.bones.map(must), foot = must(l.foot); return { pair: l.pair, side: l.side, blade: find(l.blade), bones, foot, lift: l.lift ?? [], leg: { joints: [...bones, foot].map((i) => homes[i]!), folds: l.folds, share: l.share } }; }),
  };
}

/** What a clip does, told by parts, so that any skeleton can do the same. Turns are from each part to the one before it. Steps are how far each foot is from where it rests, against the height of the hip. */
export interface Deed { rise: Vector3; hips: Quaternion; back: Quaternion; neck: Quaternion; head: Quaternion; ears: Quaternion[]; tail: Quaternion[]; wings: Quaternion[]; steps: Map<string, { off: Vector3; tilt: number }>; down: number }
/** A clip told by parts. */
export interface Score { seconds: number; at: (second: number) => Deed; graze: { from: number; to: number } }

/** Reads one clip of the bought pack as a score. */
export function scoreOf(file: Rigged, name: string, roles: Roles): Score {
  const clip = clipOf(file.clips, name), names = file.joints.map((j) => file.nodes[j]!.name), binds = names.map((_, i) => new Matrix4().fromArray(file.binds, i * 16)), homes = binds.map((b) => new Vector3().setFromMatrixPosition(b.clone().invert())), p = partsOf(names, homes, roles), tall = p.legs[0]!.leg.joints[0]!.y;
  // The corners of the head, to know when the mouth is down.
  const face = file.meshes.filter((m) => m.skinned).flatMap((m) => Array.from({ length: m.points.length / 3 }, (_, i) => i).filter((i) => m.joints[i * 4] === p.head).map((i) => new Vector3().fromArray(m.points, i * 3)));
  const poseAt = (second: number): { turns: Quaternion[]; places: Vector3[]; low: number } => {
    const nodes = nodesAt(file, clip, second), moves = binds.map((b, i) => nodes[file.joints[i]!]!.clone().multiply(b)), turns = moves.map((m) => { const q = new Quaternion(); m.decompose(new Vector3(), q, new Vector3()); return q; });
    return { turns, places: moves.map((m, i) => homes[i]!.clone().applyMatrix4(m)), low: Math.min(...face.map((v) => v.clone().applyMatrix4(moves[p.head]!).y)) };
  };
  const count = 48, lows = Array.from({ length: count + 1 }, (_, i) => poseAt((clip.seconds * i) / count).low), high = lows[0]!, least = Math.min(...lows), depth = lows.map((l) => (name === 'Eat' && high > least ? Math.max(0, (high - l) / (high - least)) : 0)), deep = depth.flatMap((d, i) => (d > 0.75 ? [i] : []));
  const between = (a: number, b: number, t: Quaternion[]): Quaternion => t[a]!.clone().invert().multiply(t[b]!);
  return {
    seconds: clip.seconds, graze: { from: ((deep[0] ?? 0) * clip.seconds) / count, to: ((deep.at(-1) ?? 0) * clip.seconds) / count },
    at: (second) => {
      const { turns, places } = poseAt(second), chest = p.spine.at(-1)!, neck = p.neck.at(-1)!, x = Math.min(count - 1e-6, (second / clip.seconds) * count), i = Math.floor(x);
      return {
        rise: places[p.pelvis]!.clone().sub(homes[p.pelvis]!).divideScalar(tall), hips: turns[p.pelvis]!, back: between(p.pelvis, chest, turns), neck: between(chest, neck, turns), head: between(neck, p.head, turns),
        ears: p.ears.map((e) => between(p.head, e, turns)), tail: p.tail.map((t, k) => between(k ? p.tail[k - 1]! : p.pelvis, t, turns)), wings: p.wings.map((w) => between(chest, w, turns)),
        steps: new Map(p.legs.map((l) => { const f = new Vector3(0, 0, 1).applyQuaternion(turns[l.foot]!); return [`${l.pair}${l.side}`, { off: places[l.foot]!.clone().sub(homes[l.foot]!).divideScalar(tall), tilt: Math.atan2(-f.y, f.z) }]; })),
        down: depth[i]! + (depth[i + 1]! - depth[i]!) * (x - i),
      };
    },
  };
}

/** A body that can be moved: its bones, their parts, its manner, and corners of its head and of its feet, to know where they are. */
export interface Mover { homes: Vector3[]; parts: Parts; manner: Manner; face: Vector3[]; soles: Map<number, Vector3[]>; rest: number[] }

/** Makes a mover from a body whose bones have been chosen. */
export function moverOf(f: Fleshed, holds: readonly (readonly [number, number, number])[], kept: readonly number[], roles: Roles, manner: Manner): Mover {
  const names = kept.map((i) => f.bones.names[i]!), homes = kept.map((i) => f.bones.homes[i]!), parts = partsOf(names, homes, roles), of = (bone: number): Vector3[] => f.points.filter((_, i) => holds[i]![0] === bone && holds[i]![2] > 0.5);
  const soles = new Map(parts.legs.map((l) => { const all = of(l.foot), low = Math.min(...all.map((p) => p.y)); return [l.foot, all.filter((p) => p.y < low + 0.05 * homes[l.bones[0]!]!.y)]; }));
  return { homes, parts, manner, face: [...of(parts.head), ...(parts.jaw >= 0 ? of(parts.jaw) : [])], soles, rest: names.map((n) => rad(manner.rest?.[plain(n, roles)] ?? 0)) };
}

/** Sets a body in one pose of a score. Down is how far the mouth is on its way to the ground, and reach how much the neck bends for all of that way. Sink lowers the body so its legs can reach. */
function pose(m: Mover, d: Deed, { down, reach, bow, sink, most, sway = 0, nibble = 0 }: { sway?: number; nibble?: number; down: number; reach: number; bow: number; sink: number; most: number }): Pose & { missed: number } {
  const { homes, parts: p, manner, rest } = m, turns = homes.map(() => new Quaternion()), places = homes.map((h) => h.clone()), tall = p.legs[0]!.leg.joints[0]!.y, set = new Set<number>();
  const hang = (bone: number, from: number, by: Quaternion): void => { turns[bone] = turns[from]!.clone().multiply(nod(rest[bone]!)).multiply(by); places[bone] = homes[bone]!.clone().sub(homes[from]!).applyQuaternion(turns[from]!).add(places[from]!); set.add(bone); };
  const g = manner.graze, chest = bow * down, bend = reach * down;
  const calm = manner.back * (1 - down);
  turns[p.pelvis] = part(d.hips, calm).multiply(nod(p.tips ? chest : 0));
  places[p.pelvis] = homes[p.pelvis]!.clone().addScaledVector(d.rise, tall * calm).add(new Vector3(0, -sink, 0));
  set.add(p.pelvis);
  let from = p.pelvis;
  for (const b of p.spine) { hang(b, from, part(d.back, calm / p.spine.length).multiply(nod(p.tips ? 0 : chest / p.spine.length))); from = b; }
  const trunk = from, aside = look((rad(g.sway) * sway * down) / p.neck.length), sum = g.neck.slice(0, p.neck.length).reduce((a, b) => a + b, 0);
  // While the mouth is down the clip's own turns of the neck give way, all but the looks to the side.
  const own = (q: Quaternion, share: number): Quaternion => part(q, share * (1 - down));
  p.neck.forEach((b, i) => { hang(b, from, own(d.neck, manner.neck / p.neck.length).multiply(aside).multiply(nod((bend * g.neck[i]!) / sum))); from = b; });
  hang(p.head, from, own(d.head, manner.neck).multiply(nod((rad(g.face) - reach - bow + rad(g.nibble) * nibble) * down)).multiply(look(down * 2 * Math.asin(Math.max(-1, Math.min(1, d.head.y))))));
  if (p.jaw >= 0) hang(p.jaw, p.head, NONE);
  p.ears.forEach((b, i) => hang(b, p.head, d.ears[i] ?? NONE));
  p.tail.forEach((b, i) => { hang(b, i ? p.tail[i - 1]! : p.pelvis, part(d.tail[i ? 1 : 0] ?? NONE, manner.tail / (i ? p.tail.length - 1 : 1))); });
  p.wings.forEach((b, i) => hang(b, trunk, d.wings[i] ?? NONE));
  let missed = 0;
  for (const { pair, side, blade, bones, foot, leg, lift } of p.legs) {
    const { off, tilt } = d.steps.get(`${pair}${side}`)!, to = homes[foot]!.clone().add(new Vector3(off.x * tall, Math.max(0, off.y) * tall * manner.lift, off.z * tall * manner.stride)), up = most > 0 ? Math.max(0, off.y) / most : 0, lean = -Math.atan((to.z - homes[foot]!.z) / tall) * manner.blade;
    if (blade >= 0) hang(blade, trunk, nod(lean));
    const holder = blade >= 0 ? blade : pair === 'front' ? trunk : p.pelvis, hip = homes[bones[0]!]!.clone().sub(homes[holder]!).applyQuaternion(turns[holder]!).add(places[holder]!), tip = nod(tilt * up);
    // A foot that tips may not go into the ground.
    const deep = Math.min(0, ...(m.soles.get(foot) ?? []).map((s) => s.clone().sub(homes[foot]!).applyQuaternion(tip).y + to.y));
    if (up > 0) to.y -= deep;
    const s = stand(leg, hip, to, lift.map((a) => rad(a) * up));
    bones.forEach((b, i) => { turns[b] = s.turns[i]!; places[b] = s.joints[i]!; set.add(b); });
    turns[foot] = tip; places[foot] = s.joints.at(-1)!; set.add(foot);
    missed = Math.max(missed, s.missed);
  }
  if (set.size !== homes.length) throw new Error('a bone has no part to play');
  return { turns, places, missed };
}

/** The lowest point of the head in a pose. */
const mouth = (m: Mover, { turns, places }: Pose): number => Math.min(...m.face.map((v) => v.clone().sub(m.homes[m.parts.head]!).applyQuaternion(turns[m.parts.head]!).add(places[m.parts.head]!).y));

/** Makes a clip for a body from a score: its turns carried over, its feet set, its body as low as its legs need, and in the eating clip its mouth brought down to the ground. Gives the walking speed too, and how far the neck had to bend. */
export function carried(m: Mover, score: Score, name: string, seconds = score.seconds): Take & { speed: number; sink: number; bend: number; bow: number; mouthAt: number; missed: number; graze: { from: number; to: number } } {
  const pace = seconds / score.seconds, deeds = Array.from({ length: 61 }, (_, i) => score.at((score.seconds * i) / 60)), most = Math.max(...deeds.flatMap((d) => [...d.steps.values()].map((s) => s.off.y))), high = most > 0.004 ? most : 0;
  let sink = 0, bend = 0, bow = 0, mouthAt = 0;
  if (name === 'Eat') {
    const bottom = deeds.reduce((a, b) => (b.down > a.down ? b : a));
    // The neck bends no further than it must. If all it may do is not enough, the chest comes down too, a little at a time.
    let least = Infinity;
    for (let c = 0; c <= m.manner.graze.chest && least > m.manner.graze.stop; c++) for (let n = 0; n <= m.manner.graze.most && least > m.manner.graze.stop; n += 0.5) {
      const low = mouth(m, pose(m, bottom, { down: 1, reach: rad(n), bow: rad(c), sink: 0, most: 0 }));
      if (low < least - 0.001) { least = low; bend = rad(n); bow = rad(c); }
    }
    mouthAt = least;
  }
  const { from, to } = score.graze;
  const at = (d: Deed, second = 0): ReturnType<typeof pose> => {
    // What the head does while it is down comes back to where it began, so it can go on for as long as the animal eats.
    const t = Math.PI * 2 * Math.min(1, Math.max(0, (second - from) / (to - from || 1))), eating = name === 'Eat';
    return pose(m, d, { down: d.down * (eating ? 1 - m.manner.graze.peck * (0.5 - 0.5 * Math.cos(t * 3)) : 1), reach: bend, bow, sink, most: high, ...(eating ? { sway: Math.sin(t), nibble: -(0.5 - 0.5 * Math.cos(t * 4)) } : {}) });
  };
  // The body comes down until every foot can be where it should.
  for (let k = 0; k < 40 && Math.max(...deeds.map((d) => at(d).missed)) > 0.0015; k++) sink += 0.004 * m.homes[m.parts.pelvis]!.y;
  const tall = m.parts.legs[0]!.leg.joints[0]!.y, front = deeds.map((d) => d.steps.get('backL')!.off).slice(0, 40);
  // While a foot is down it goes back at the walking speed.
  const planted = front.flatMap((o, i) => (i > 0 && o.y < 1e-3 && front[i - 1]!.y < 1e-3 ? [front[i - 1]!.z - o.z] : [])).sort((a, b) => a - b), speed = name === 'Walk' ? ((planted[planted.length >> 1]! * tall * m.manner.stride) / seconds) * 60 : 0;
  // Feet come down on the frames the clip was made with, so a walk keeps those.
  return { name, seconds, ...(name === 'Walk' ? { frames: Math.round(score.seconds * 30) + 1 } : {}), at: (second) => at(score.at(second / pace), second / pace), speed, sink, bend: (bend * 180) / Math.PI, bow: (bow * 180) / Math.PI, mouthAt, missed: Math.max(...deeds.map((d) => at(d).missed)), graze: { from: score.graze.from * pace, to: score.graze.to * pace } };
}

/** Lets everything lower than the sole follow the nearest foot alone. */
export function firmSoles(f: Fleshed, holds: [number, number, number][], kept: readonly number[], roles: Roles): void {
  const feet = kept.flatMap((i, slot) => (roles.legs.some((l) => l.foot === plain(f.bones.names[i]!, roles)) ? [{ slot, home: f.bones.homes[i]! }] : []));
  f.points.forEach((p, i) => { if (p.y >= roles.sole) return; const { slot } = feet.reduce((a, b) => (b.home.distanceTo(p) < a.home.distanceTo(p) ? b : a)); holds[i] = [slot, slot, 1]; });
}

/** Moves a body so that it stands on the ground, with the middle between its feet where it is. */
export function centred(f: Fleshed, roles: Roles): void {
  const { names, homes } = f.bones, feet = roles.legs.map((l) => homes[names.findIndex((n) => plain(n, roles) === l.foot)]!.z), middle = (Math.min(...feet) + Math.max(...feet)) / 2, floor = Math.min(...f.points.map((p) => p.y));
  for (const v of [...f.points, ...homes]) { v.z -= middle; v.y -= floor; }
}
