// The arithmetic of one leg: folds its joints and swings it so that its foot comes to a place. Bones keep their lengths. Reads no files.
import { Quaternion, Vector3 } from 'three';

/** A leg at rest: its joints from the hip down to the foot, and for each joint between them which way it folds. 1 folds the part below it back, and -1 forward. */
export interface Leg { joints: Vector3[]; folds: number[]; share: number[] }
/** How a leg stands: how far each of its bones has turned from its rest, from the top one down, where its joints then are, and by how much its foot missed the place it was sent to. */
export interface Stand { turns: Quaternion[]; joints: Vector3[]; missed: number }

const SIDE = new Vector3(1, 0, 0);
/** The least and the most the joints fold beyond their rest, in radians. */
const LEAST = -0.5, MOST = 2.4;

/** Stands a leg with its hip at one place and its foot at another. Extra folds some joints by an angle of their own, as a horse folds its wrist while the foot is in the air. The other folding is found so that the length fits. */
export function stand({ joints, folds, share }: Leg, hip: Vector3, foot: Vector3, extra: readonly number[] = []): Stand {
  const bones = joints.slice(1).map((j, i) => j.clone().sub(joints[i]!)), way = foot.clone().sub(hip), far = way.length();
  const fold = (by: number): { turns: Quaternion[]; end: Vector3 } => {
    let angle = 0;
    const end = new Vector3(), turns = bones.map((b, i) => { if (i > 0) angle += folds[i - 1]! * (share[i - 1]! * by + (extra[i - 1] ?? 0)); const q = new Quaternion().setFromAxisAngle(SIDE, angle); end.add(b.clone().applyQuaternion(q)); return q; });
    return { turns, end };
  };
  // The leg is longest where its joints are straight. From there on it only gets shorter as they fold.
  let low = LEAST, long = -1;
  for (let a = LEAST; a <= 0.6; a += 0.02) { const l = fold(a).end.length(); if (l > long) { long = l; low = a; } }
  let high = MOST;
  for (let k = 0; k < 40; k++) { const mid = (low + high) / 2; if (fold(mid).end.length() > far) low = mid; else high = mid; }
  const { turns, end } = fold((low + high) / 2), swing = new Quaternion().setFromUnitVectors(end.clone().normalize(), way.clone().normalize()), at = [hip.clone()];
  const whole = turns.map((q, i) => { const t = swing.clone().multiply(q); at.push(at[i]!.clone().add(bones[i]!.clone().applyQuaternion(t))); return t; });
  return { turns: whole, joints: at, missed: at.at(-1)!.distanceTo(foot) };
}
