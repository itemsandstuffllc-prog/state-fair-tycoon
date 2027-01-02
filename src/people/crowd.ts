import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, PlaneGeometry } from 'three';
import type { DataTexture, Material, ShaderMaterial, Texture, Vector3 } from 'three';
import { inView } from '../grounds/camera.ts';
import type { Seen } from '../grounds/camera.ts';
import type { Guest } from './guests.ts';
import { LEVELS, PEOPLE, buildOf, framePicture, isWalk, paceOf, rowOf, secondsOf, shapeOf, tallOf } from './library.ts';
import type { Level } from './library.ts';
import { shared } from '../grounds/materials.ts';
import { heldThings } from './held.ts';
import type { Held } from './held.ts';
import { afar } from './afar.ts';
import { CROWD } from './settings.ts';
import { SIDE, TOGETHER, bonesTexture, commonOf, geometryOf, light, pictureAt, shadeMaterial, skinOf } from './skin.ts';

// HOW TO USE THE CROWD
//
//   const wardrobe = await openWardrobe();              once: loads the pictures and the clips
//   const crowd = new Crowd(wardrobe);                  then put crowd.meshes in the scene
//
//   crowd.enter(i, guestOf(seed, i));                   guest number i comes in: which person they are, their size, and the colours of their top and bottom
//   crowd.put(i, x, z, turn, clip, speed);              where they are, which way they face, what they do, and how fast they go
//   crowd.hide(i);                                      they are somewhere out of sight, until they are put again
//   crowd.leave(i);                                     they are gone, and the number is free again
//
//   crowd.advance(seconds);                             every picture: lets time run in everybody's clip
//   crowd.draw(seen, sun);                              every picture: sends whoever is in view to the graphics card
//   crowd.draw(seen, sun, { big, shares });             the same, with a say in how much larger than life they are, and with a part of the people at each level of detail
//   crowd.shadeOf(x, z, tall);                          before a draw: a shade for a thing that somebody has with them
//
// Places are in metres. Turn is in radians about the up axis: 0 faces south, toward +z, and a quarter turn faces east, toward +x.
// Clip is a number from clipNumber('walk_stroll_01'). All the names are in CLIP_NAMES. A change of clip blends over by itself.
// Speed is in metres a second, and only matters for walks: the steps keep up with it, so no foot slides. walkFor in library.ts finds the walk that suits a speed.
// Call put only when something about a guest has changed. Whoever is not put again stays where they are and goes on with their clip.
//
// WHO A GUEST IS is a rule of the game, and comes only from guestOf. It is drawn from the whole set, evenly, from the seed and the guest's number and nothing else.
// Never choose a person, or anything a guest does, by how a person looks. A child walks with an adult, and that is the one exception.

const addresses = import.meta.glob<string>('./pictures/*.webp', { query: '?url&no-inline', import: 'default', eager: true });
const addressOf = (name: string): string => { const a = addresses[`./pictures/${name}.webp`]; if (!a) throw new Error(`there is no picture named ${name}`); return a; };

/** What every crowd shares: the pictures of the people and the bones of all clips. */
export interface Wardrobe { pictures: Texture[]; marks: Texture[]; bones: DataTexture }

/** Loads the people's pictures, which are files of the build, and sets up their bones. */
export async function openWardrobe(): Promise<Wardrobe> {
  const [pictures, marks] = await Promise.all([Promise.all(PEOPLE.map((p) => pictureAt(addressOf(p), true))), Promise.all(PEOPLE.map((p) => pictureAt(addressOf(`${p}-marks`), false)))]);
  return { pictures, marks, bones: bonesTexture(framePicture()) };
}

/** The level of detail for a height of the view, in metres. */
export const levelAt = (height: number): Level => (height > CROWD.detail.tiny ? 'tiny' : height > CROWD.detail.far ? 'far' : 'near');

/** How many of the people each level of detail draws, finest first, as shares that add up to 1. */
export type Shares = readonly [near: number, far: number, tiny: number];

/** People of the set who are drawn together at one level of detail, next to each other in its list: their mesh, and the lists that it reads: where each copy is, and what it plays and wears, with which of the people it is. */
interface Kind { mesh: InstancedMesh; matrix: InstancedBufferAttribute; play: InstancedBufferAttribute; many: number }
/** One guest: who they are, where they are, their clip with its second and its pace, the clip before, and how far they have gone over from it, from 0 to 1. */
interface Shown { guest: Guest; x: number; high: number; floor: number; z: number; turn: number; clip: number; second: number; rate: number; was: number; before: number; mix: number }

/** How many kinds there are at each level of detail. */
const GROUPS = Math.ceil(PEOPLE.length / TOGETHER);

const list = (room: number, each: number): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(room * each), each).setUsage(DynamicDrawUsage);

/** A crowd of people on the graphics card: one draw call for every few people of the set (crowd.json, together), however many copies there are, one for the shade of all of them, and one for each thing they hold. */
export class Crowd {
  /** The meshes to put in the scene. They stay the same however the crowd changes. */
  readonly meshes: InstancedMesh[] = [];
  /** How many people the last picture shows. */
  shown = 0;
  /** True to give every guest the clothes colours they drew, false for the colours of the pictures. */
  dyed = true;
  private readonly people: (Shown | undefined)[] = [];
  /** The kinds of the finest level first, then those of the next. */
  private readonly kinds: Kind[];
  private readonly shade: InstancedMesh;
  /** The colours of the cloth and the floor under the light, for everybody and for what they carry. */
  readonly common = commonOf();
  /** Things that throw a shade in the next picture: where they are and how high. */
  private readonly things: number[] = [];
  /** What some clips put in the hand, by the clip's number. */
  private readonly held: Map<number, Held>;

  /** Sets up an empty crowd. */
  constructor({ pictures, marks, bones }: Wardrobe) {
    this.kinds = LEVELS.flatMap((level) => Array.from({ length: GROUPS }, (_, k): Kind => {
      const people = PEOPLE.flatMap((_p, who) => (Math.floor(who / TOGETHER) === k ? [who] : []));
      const mesh = new InstancedMesh(geometryOf(people.map((who) => shapeOf(who, level))), skinOf(people, bones, pictures, marks, this.common), 0), kind: Kind = { mesh, matrix: list(1, 16), play: list(1, 4), many: 0 };
      // The picture of the shadows does not follow what moves. A shade of their own goes with them instead.
      mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false;
      this.widen(kind, 64);
      this.meshes.push(mesh);
      return kind;
    }));
    this.shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMaterial(), 0);
    this.shade.instanceMatrix = list(64, 16);
    this.shade.frustumCulled = false;
    this.held = heldThings(bones, this.common);
    this.meshes.push(this.shade, ...[...this.held.values()].map((h) => h.mesh));
  }

  /** The mesh that draws a person of the set at a level of detail. */
  meshOf(who: number, level: Level): InstancedMesh { return this.kinds[LEVELS.indexOf(level) * GROUPS + Math.floor(who / TOGETHER)]!.mesh; }
  /** What draws the shade of everybody. */
  get shades(): InstancedMesh { return this.shade; }

  /** Makes room for more copies in one mesh. */
  private widen(kind: Kind, room: number): void {
    const { mesh, matrix, play } = kind;
    kind.matrix = list(room, 16); kind.play = list(room, 4);
    kind.matrix.array.set(matrix.array); kind.play.array.set(play.array);
    mesh.instanceMatrix = kind.matrix; mesh.geometry.setAttribute('play', kind.play);
  }

  /** Lets a guest in under a number, or changes who has it. They are not seen until they are put somewhere. */
  enter(i: number, guest: Guest): void { this.people[i] = { guest, x: 0, high: 0, floor: 0, z: 0, turn: 0, clip: -1, second: 0, rate: 1, was: 0, before: 0, mix: 1 }; }

  /** Takes a guest out. */
  leave(i: number): void { this.people[i] = undefined; }

  /** Leaves a guest out of the picture until they are put somewhere again. Then they are in the middle of what they do. */
  hide(i: number): void { const p = this.people[i]; if (p) p.clip = -1; }

  /** Adds the shade of a thing this high, for the next picture only. */
  shadeOf(x: number, z: number, tall: number): void { this.things.push(x, z, tall); }

  /** Says where a guest is, in metres, which way they face, which clip they play, and how fast they go, in metres a second. High is how far off the ground they are, for benches and stages, and floor is how high the floor is that their shade falls on, for stages. */
  put(i: number, x: number, z: number, turn: number, clip: number, speed: number, high = 0, floor = 0): void {
    const p = this.people[i];
    if (!p) throw new Error(`nobody has entered as guest ${i}`);
    const { who, size, start } = p.guest, old = p.clip;
    p.x = x; p.z = z; p.turn = turn; p.high = high; p.floor = floor;
    p.rate = isWalk[clip] ? speed / (paceOf(who, clip) * size) : 1;
    if (old === clip) return;
    if (old < 0) { p.was = clip; p.mix = 1; } else if (p.mix >= 0.5) { p.was = old; p.before = p.second; p.mix = 0; }
    p.clip = clip;
    // Everybody starts a clip at a moment of their own. From one walk to another the step carries on.
    const long = secondsOf(who, clip);
    p.second = old >= 0 && isWalk[old] && isWalk[clip] ? (p.second / secondsOf(who, old)) * long : start * long;
  }

  /** Lets some seconds go by in everybody's clip. */
  advance(seconds: number): void {
    for (const p of this.people) {
      if (!p || p.clip < 0) continue;
      const { who } = p.guest;
      p.second = (p.second + seconds * p.rate) % secondsOf(who, p.clip);
      if (p.mix < 1) { p.mix = Math.min(1, p.mix + seconds / CROWD.fade); p.before = (p.before + seconds) % secondsOf(who, p.was); }
    }
  }

  /** Sends everybody who can be seen to the graphics card, at the level of detail that fits the height of the view, or at the shares given. Sun is where the sun stands, one long. Big is how much larger than life they are drawn; left out, it is what the height asks for. How wide they are drawn, their shade, clothes and light follow the height too, the same for everybody: see afar.ts. */
  draw(seen: Seen, sun: Vector3, { big = afar(seen.height).tall, shares = LEVELS.map((l) => (l === levelAt(seen.height) ? 1 : 0)) as unknown as Shares }: { big?: number; shares?: Shares } = {}): void {
    const { wide, lean, most, seated } = CROWD.shade, close = shares[0] + shares[1] > 0, flat = Math.hypot(sun.x, sun.z) || 1, slant = Math.min(most, (lean * flat) / Math.max(0.2, sun.y)), sa = -sun.x / flat, ca = -sun.z / flat;
    const far = afar(seen.height, shared.night.value);
    light(this.common, far);
    // From high up a crowd is mostly shade, so there it is paler.
    const { pale, power } = CROWD.shade, up = Math.min(1, Math.max(0, (seen.height - pale.from) / (pale.to - pale.from)));
    (this.shade.material as ShaderMaterial).uniforms.uPower!.value = Math.min(1, power * far.shade * (1 - up * (1 - pale.least)));
    let n = 0;
    for (const k of this.kinds) k.many = 0;
    for (const h of this.held.values()) h.many = 0;
    const room = this.people.length + this.things.length / 3;
    if (this.shade.instanceMatrix.count < room) this.shade.instanceMatrix = list(room * 2, 16);
    const shades = this.shade.instanceMatrix.array as Float32Array;
    const lay = (x: number, z: number, far: number, w: number, floor = 0): void => { const l = far / 0.84, h = n++ * 16, mid = far / 2; shades[h] = ca * w; shades[h + 2] = -sa * w; shades[h + 5] = 1; shades[h + 8] = sa * l; shades[h + 10] = ca * l; shades[h + 12] = x + sa * mid; shades[h + 13] = floor + 0.02; shades[h + 14] = z + ca * mid; shades[h + 15] = 1; };
    for (const p of this.people) {
      if (!p || p.clip < 0 || !inView(seen, p, 2.4 * big)) continue;
      // Between two levels of detail the people of each mesh go over at a height of their own, so nobody is ever drawn twice and no draw call is added.
      const turn = ((Math.floor(p.guest.who / TOGETHER) + 0.5) * 0.618034) % 1, level = turn < shares[0] ? 0 : turn < shares[0] + shares[1] || shares[2] <= 0 ? 1 : 2;
      const { who, top, bottom } = p.guest, size = p.guest.size * big, broad = size * far.wide, k = this.kinds[level * GROUPS + Math.floor(who / TOGETHER)]!, m = k.many++;
      if (m >= k.play.count) this.widen(k, m * 2);
      const s = Math.sin(p.turn) * broad, c = Math.cos(p.turn) * broad, o = m * 16, a = k.matrix.array as Float32Array, q = k.play.array as Float32Array, t = p.mix, row = rowOf(who, p.clip, p.second);
      a[o] = c; a[o + 2] = -s; a[o + 5] = size; a[o + 8] = s; a[o + 10] = c; a[o + 12] = p.x; a[o + 13] = p.high; a[o + 14] = p.z; a[o + 15] = 1;
      q[m * 4] = t < 1 ? rowOf(who, p.was, p.before) : row; q[m * 4 + 1] = row; q[m * 4 + 2] = t * t * (3 - 2 * t); q[m * 4 + 3] = (who % TOGETHER) * SIDE + (this.dyed ? top * 64 + bottom + 1 : 0);
      const thing = close ? this.held.get(p.clip) : undefined;
      if (thing) {
        if (thing.many >= thing.play.count) { const { matrix, play } = thing; thing.matrix = list(thing.many * 2, 16); thing.play = list(thing.many * 2, 4); thing.matrix.array.set(matrix.array); thing.play.array.set(play.array); thing.mesh.instanceMatrix = thing.matrix; thing.mesh.geometry.setAttribute('play', thing.play); }
        const h = thing.many++, own = thing.play.array as Float32Array;
        (thing.matrix.array as Float32Array).set(a.subarray(o, o + 16), h * 16);
        own.set(q.subarray(m * 4, m * 4 + 3), h * 4); own[h * 4 + 3] = who + buildOf(who) * 500;
      }
      // The shade runs from the feet away from the sun, as long as the person is tall and the sun is low. The patch is a little longer at both ends.
      lay(p.x, p.z, tallOf(who) * size * slant * (p.high !== p.floor ? seated : 1), wide * broad, p.floor);
    }
    this.shown = n;
    for (let i = 0; i < this.things.length; i += 3) lay(this.things[i]!, this.things[i + 1]!, this.things[i + 2]! * slant, wide * big);
    this.things.length = 0;
    for (const k of this.kinds) {
      k.mesh.visible = k.many > 0; k.mesh.count = k.many;
      if (k.many) { send(k.matrix, k.many); send(k.play, k.many); }
    }
    for (const h of this.held.values()) { h.mesh.count = h.many; h.mesh.visible = h.many > 0; if (h.many) { send(h.matrix, h.many); send(h.play, h.many); } }
    this.shade.count = n;
    this.shade.visible = n > 0;
    if (n) send(this.shade.instanceMatrix, n);
  }

  /** Gives back what the graphics card holds, but for the wardrobe. */
  dispose(): void { for (const m of this.meshes) { m.geometry.dispose(); m.dispose(); (m.material as Material).dispose(); } }
}

/** Marks the first copies in a list to be sent. */
function send(l: InstancedBufferAttribute, many: number): void { l.clearUpdateRanges(); l.addUpdateRange(0, many * l.itemSize); l.needsUpdate = true; }
