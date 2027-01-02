import { Color, DataTexture, DynamicDrawUsage, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, PlaneGeometry, RGBAFormat, Vector2, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import type { Seen } from './camera.ts';
import { material, personShade, shared } from './materials.ts';
import { UMBRELLA, bodyShape, speckShape, thingShape } from './body.ts';
import { BROLLIES } from '../crowd/brolly.ts';
import type { Crowd } from '../crowd/crowd.ts';
import type { Parade, Passing } from '../crowd/parade.ts';
import { THINGS } from '../crowd/looks.ts';
import { CROWD } from '../crowd/settings.ts';
import type { Level } from '../crowd/settings.ts';

const D = CROWD.draw, ROW = 128, ink = new Color();

/** A colour as one number that the shader takes apart again. */
const packed = (hex: string): number => ink.set(hex).getHex();

/** How much of a shape shows at a view height: all of it before the first number, none of it after the second. */
export function shareAt(height: number, [from, to]: readonly number[]): number { return Math.min(1, Math.max(0, (to! - height) / (to! - from!))); }

/** How the people are drawn from a view height: how much of the pixels go to the full shape, to the middle one and to the speck. They add up to 1. */
export function detailAt(height: number, level: Level): { full: number; middle: number; speck: number } {
  const k = D.small[level], full = shareAt(height / k, D.full), near = shareAt(height / k, D.middle);
  return { full: Math.min(full, near), middle: near - Math.min(full, near), speck: 1 - near };
}

/** How much larger than life people are drawn from far off, so that somebody never gets smaller than a few pixels. */
export const sizeAt = (pixelsPerMetre: number): number => Math.min(D.most, Math.max(1, D.least / (1.7 * pixelsPerMetre)));

/** A way to draw the people of a crowd: the realistic ones, or those built in code. */
export interface Guests {
  readonly crowd: Crowd;
  /** The meshes to put in the scene. */
  readonly meshes: Mesh[];
  /** Puts everybody who can be seen where they are. Seconds are those of the day's clock, and real those of the page, which do not run faster when the day does. */
  update(seen: Seen, pixels: number, sun: Vector3, still: boolean, seconds: number, real?: number): void;
  /** Has the people of the parade march and ride where it is now, or go home. Left out where they cannot be drawn: then the parade brings plain figures of its own. */
  march?(parade: Parade | null, now: Passing | null): void;
  /** Gives back what the graphics card holds. */
  dispose(): void;
}

/** The people built in code, as the page draws them: three shapes for near, middle and far, one for what they carry and one for their shade. Whoever is out of the picture is not sent to the graphics card. */
export class People implements Guests {
  readonly crowd: Crowd;
  /** The meshes to put in the scene. */
  readonly meshes: Mesh[];
  private readonly level: Level;
  private readonly bodies: { mesh: Mesh; turn: { value: Vector2 } }[];
  private readonly things: Mesh;
  private readonly shade: Mesh;
  private readonly thingTurn = { value: new Vector2(0, 1) };
  private readonly sun = { value: new Vector3(0, 1, 0) };
  private readonly pose: InstancedBufferAttribute;
  private readonly move: InstancedBufferAttribute;
  private readonly thingPose: InstancedBufferAttribute;
  private readonly thingMove: InstancedBufferAttribute;
  private readonly shadePose: InstancedBufferAttribute;
  private readonly shadeMove: InstancedBufferAttribute;
  private readonly looks: DataTexture;
  private readonly known: (object | null)[];
  private seenLooks = -1;

  /** Makes room for all the people a crowd may have. */
  constructor(crowd: Crowd, level: Level) {
    this.crowd = crowd; this.level = level;
    const { most } = crowd, spare = Math.ceil(most * 0.4), list = (array: Float32Array): InstancedBufferAttribute => { const a = new InstancedBufferAttribute(array, 4); a.setUsage(DynamicDrawUsage); return a; };
    this.pose = list(crowd.figures.pose); this.move = list(crowd.figures.move);
    this.thingPose = list(new Float32Array(spare * 4)); this.thingMove = list(new Float32Array(spare * 4));
    // Strollers throw a shade of their own.
    this.shadePose = list(new Float32Array((most + spare) * 4)); this.shadeMove = list(new Float32Array((most + spare) * 4));
    this.looks = new DataTexture(new Float32Array(ROW * 2 * Math.ceil((most + 1) / ROW) * 4), ROW * 2, Math.ceil((most + 1) / ROW), RGBAFormat, FloatType);
    this.looks.magFilter = this.looks.minFilter = NearestFilter;
    this.looks.image.data!.set([0, 0, 0, 0, 0.62, 1.5, 0, 0], most * 8);
    this.known = Array<object | null>(most).fill(null);
    shared.looks.value = this.looks;
    const copies = (g: BufferGeometry, pose: InstancedBufferAttribute, move: InstancedBufferAttribute): InstancedBufferGeometry => { const o = new InstancedBufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) o.setAttribute(name, a); o.setIndex(g.index); o.setAttribute('pose', pose); o.setAttribute('move', move); return o; };
    const mesh = (g: InstancedBufferGeometry, m: Material): Mesh => { const o = new Mesh(g, m); o.frustumCulled = false; o.visible = false; return o; };
    this.bodies = [bodyShape(true), bodyShape(false), speckShape()].map((shape) => { const turn = { value: new Vector2(0, 1) }, o = mesh(copies(shape, this.pose, this.move), material('guest', { turn })); o.receiveShadow = true; return { mesh: o, turn }; });
    this.things = mesh(copies(thingShape(), this.thingPose, this.thingMove), material('thing', { turn: this.thingTurn }));
    this.things.receiveShadow = true;
    this.shade = mesh(copies(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), this.shadePose, this.shadeMove), personShade(D.shade, this.sun));
    this.meshes = [...this.bodies.map((b) => b.mesh), this.things, this.shade];
  }

  /** Puts everybody who can be seen where they are. The sun is where it stands, one long, and pixels is how many of them a metre takes. Held still, nobody is in the middle of a move. */
  update(seen: Seen, pixels: number, sun: Vector3, still: boolean, seconds: number): void {
    const { crowd } = this, { count, pose, move, brolly } = crowd.show(seen, still), detail = detailAt(seen.height, this.level), big = sizeAt(pixels);
    this.dress();
    shared.clock.value = still ? 0 : seconds % 4096; shared.big.value = big;
    this.sun.value.copy(sun);
    let from = 0;
    [detail.full, detail.middle, detail.speck].forEach((share, i) => {
      const { mesh, turn } = this.bodies[i]!;
      mesh.visible = count > 0 && share > 0;
      turn.value.set(from <= 0 ? -1 : from, from + share >= 0.999 ? 2 : from + share);
      from += share;
      (mesh.geometry as InstancedBufferGeometry).instanceCount = count;
    });
    send(this.pose, count); send(this.move, count);
    const carried = shareAt(seen.height / D.small[this.level], D.things), tp = this.thingPose.array as Float32Array, tm = this.thingMove.array as Float32Array, sp = this.shadePose.array as Float32Array, sm = this.shadeMove.array as Float32Array, room = this.thingPose.count;
    let n = 0, s = count;
    // Far off the shade is as big as the speck, so it is drawn at every height.
    sp.set(pose.subarray(0, count * 4)); sm.set(move.subarray(0, count * 4));
    if (carried > 0) for (let i = 0; i < count && n < room; i++) {
      const k = i * 4, who = crowd.who[move[k + 3]!]!, up = brolly[i]!;
      if (up) { const j = n++ * 4; tp[j] = pose[k]!; tp[j + 1] = pose[k + 1]!; tp[j + 2] = pose[k + 2]!; tp[j + 3] = 0; tm[j] = who.tall; tm[j + 1] = UMBRELLA; tm[j + 2] = tintOf(BROLLIES[up - 1]!); tm[j + 3] = 0; if (who.thing !== 'stroller' || n >= room) continue; }
      if (!who.thing) continue;
      const j = n++ * 4;
      tp[j] = pose[k]!; tp[j + 1] = pose[k + 1]!; tp[j + 2] = pose[k + 2]!; tp[j + 3] = 0;
      tm[j] = who.tall; tm[j + 1] = THINGS.indexOf(who.thing); tm[j + 2] = tintOf(who.tint); tm[j + 3] = 0;
      if (who.thing === 'stroller') { const q = s++ * 4; sp[q] = pose[k]! + Math.sin(pose[k + 2]!) * 0.8; sp[q + 1] = pose[k + 1]! + Math.cos(pose[k + 2]!) * 0.8; sp[q + 2] = pose[k + 2]!; sm[q + 3] = crowd.most; }
    }
    this.things.visible = n > 0;
    this.thingTurn.value.set(-1, carried >= 1 ? 2 : carried);
    (this.things.geometry as InstancedBufferGeometry).instanceCount = n;
    send(this.thingPose, n); send(this.thingMove, n);
    this.shade.visible = s > 0;
    (this.shade.geometry as InstancedBufferGeometry).instanceCount = s;
    send(this.shadePose, s); send(this.shadeMove, s);
  }

  /** Writes down the looks of whoever is new. */
  private dress(): void {
    const { crowd } = this;
    if (crowd.looks === this.seenLooks) return;
    this.seenLooks = crowd.looks;
    const data = this.looks.image.data as Float32Array;
    crowd.who.forEach((who, i) => {
      if (!who || this.known[i] === who) return;
      this.known[i] = who;
      data.set([tintOf(who.skin), tintOf(who.hair), tintOf(who.top), tintOf(who.legs), who.tall, who.wide, who.wear, tintOf(who.hat)], i * 8);
      this.looks.needsUpdate = true;
    });
  }

  /** Gives back what the graphics card holds. */
  dispose(): void { for (const m of this.meshes) { m.geometry.dispose(); (m.material as Material).dispose(); } this.looks.dispose(); }
}

const tints = new Map<string, number>();
/** A colour as one number, worked out once. */
function tintOf(hex: string): number { let n = tints.get(hex); if (n === undefined) { n = packed(hex); tints.set(hex, n); } return n; }

/** Sends the first copies of a list to the graphics card, and no more than that. */
function send(a: InstancedBufferAttribute, count: number): void { if (count === 0) return; a.clearUpdateRanges(); a.addUpdateRange(0, count * 4); a.needsUpdate = true; }
