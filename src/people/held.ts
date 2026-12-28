import { InstancedBufferAttribute, InstancedMesh, DynamicDrawUsage, Quaternion, Vector3, Vector4 } from 'three';
import type { DataTexture } from 'three';
import { geometryOf } from '../grounds/materials.ts';
import { Model } from '../grounds/model.ts';
import { pose } from './bones.ts';
import { BONES, PEOPLE, buildOf, clipNumber, firstMoment, frameOf } from './library.ts';
import { CROWD } from './settings.ts';
import { floored, heldMaterial } from './skin.ts';
import type { Common } from './skin.ts';

// What people have in the hand while they drink or look at a phone. The clips move the hand, and nobody would drink from nothing.

/** One thing that is held: its mesh, and the lists that say for each copy where its person is and what they play. */
export interface Held { mesh: InstancedMesh; matrix: InstancedBufferAttribute; play: InstancedBufferAttribute; many: number }
interface Thing { along: number; palm: number; parts?: { low: number; high: number; tall: number; from: number; color: string }[]; box?: number[]; color?: string; face?: string }

/** The number of the right hand. */
const HAND = 17;

/** Makes the things that clips call for, by the number of the clip. They share the floor under the light of the people of a crowd. A cup is made of round parts, one over the other, a phone is a flat box with a bright face. */
export function heldThings(bones: DataTexture, common: Common): Map<number, Held> {
  return new Map(Object.entries(CROWD.held as unknown as Record<string, Thing>).map(([name, t]) => {
    const clip = clipNumber(name), m = new Model();
    for (const p of t.parts ?? []) m.round(p.low, p.high, p.tall, 0, p.from, 0, p.color, 9);
    if (t.box) { const [w, h, d] = t.box as [number, number, number]; m.box(w, h, d, 0, -h / 2, 0, t.color!); m.quad([w * 0.44, -h * 0.44, -d * 0.6], [-w * 0.44, -h * 0.44, -d * 0.6], [-w * 0.44, h * 0.44, -d * 0.6], [w * 0.44, h * 0.44, -d * 0.6], t.face!); }
    // How the hand is as the clip begins tells how a thing must sit in it: a cup upright, a phone tipped toward the eyes.
    const ways = [0, 1].map((build) => {
      const who = PEOPLE.findIndex((_, i) => buildOf(i) === build), frame = frameOf(who), now: number[] = [];
      pose(frame, firstMoment(who, clip), 0, now);
      const turn = new Quaternion(...(now.slice(HAND * 8 + 4, HAND * 8 + 8) as [number, number, number, number])), reach = new Vector3(frame.places[HAND * 3]! - frame.places[(HAND - 1) * 3]!, frame.places[HAND * 3 + 1]! - frame.places[(HAND - 1) * 3 + 1]!, frame.places[HAND * 3 + 2]! - frame.places[(HAND - 1) * 3 + 2]!).normalize();
      // At rest the arm hangs out and down, and the palm looks down and in.
      const palm = new Vector3(-reach.y, reach.x, 0).normalize(), tip = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), t.box ? 0.9 : 0), grip = turn.invert().multiply(tip);
      return { hold: reach.multiplyScalar(t.along).addScaledVector(palm, t.palm), grip: new Vector4(grip.x, grip.y, grip.z, grip.w) };
    });
    const geometry = geometryOf([m]), mesh = new InstancedMesh(geometry, floored(heldMaterial(bones, HAND, ways.map((w) => w.hold), ways.map((w) => w.grip)), common), 0), matrix = new InstancedBufferAttribute(new Float32Array(32 * 16), 16).setUsage(DynamicDrawUsage), play = new InstancedBufferAttribute(new Float32Array(32 * 4), 4).setUsage(DynamicDrawUsage);
    if (HAND >= BONES) throw new Error('there is no such hand');
    mesh.instanceMatrix = matrix; geometry.setAttribute('play', play);
    mesh.frustumCulled = false; mesh.receiveShadow = true;
    return [clip, { mesh, matrix, play, many: 0 }];
  }));
}
