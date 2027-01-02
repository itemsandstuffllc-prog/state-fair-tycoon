import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, Sphere, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { trolleyRoute } from './layout.ts';
import type { Ride } from './layout.ts';
import type { GroundsMap } from './map.ts';
import { LIT_TURNERS, stripGeometry, stripMaterial, turningLights } from './lights.ts';
import { kitGeometry, material, shadeMaterial } from './materials.ts';
import type { Parts } from './buildings.ts';
import { cableHeight, chairAt, chairCount, dropHeight, trolleyAt, turnAt } from './motion.ts';
import type { Pose } from './motion.ts';
import { CABINS, HUB, turner, turnersOf } from './rides.ts';
import type { Turner } from './rides.ts';
import { lengthOf } from './shapes.ts';
import { MOTION, STYLE } from './style.ts';
import { chair, liftWheel, tractor, wagon } from './vehicles.ts';

/** Where one copy is at a second. Spin is a turn about the axis it looks along, as a big wheel has. */
interface Place extends Pose { spin?: number; scale?: number }

/** One kind of moving thing: a mesh with a copy for each, and where each copy is at any second. */
interface Mover { mesh: InstancedMesh; at: (index: number, seconds: number) => Place }

/** A soft patch of shade under a moving thing: how wide and deep it is, and from what height up it is gone. */
interface Shade { size: readonly [number, number]; at: (seconds: number) => Pose; gone?: number }

/** How many corners a set of parts has in its geometry. */
export const cornersOf = (p: Parts): number => (p.solid.triangles + p.glow.triangles + p.glass.triangles) * 3;

/** Picks one of the two forms that lie one after the other in a shape: the plain one, or the fine one behind it. */
export function formOf(geometry: BufferGeometry, plain: number, fine: boolean): void { geometry.setDrawRange(fine ? plain : 0, fine ? Infinity : plain); }

/** Everything that moves. Each picture only sets where the copies are. No shape is ever built or sent again. */
export class Movers {
  /** The meshes to put in the scene. */
  readonly meshes: InstancedMesh[];
  /** The light strips on what turns. They are out of the picture by day. */
  readonly lights: InstancedMesh[] = [];
  /** The chairlift's two wheels, which stay where they are. */
  readonly wheels: { mesh: InstancedMesh; at: { x: number; z: number }[] } | null = null;
  private readonly movers: Mover[] = [];
  private readonly strips: Mover[] = [];
  private readonly shades: Shade[] = [];
  private readonly shade: InstancedMesh;
  private readonly spot = new Object3D();
  private posed = -1;
  private lit = false;
  private readonly glow: Material;
  private readonly worn: boolean;
  /** The shapes that have a plain and a fine form in one, the plain one first, and how many corners that has. */
  private readonly forms: { geometry: BufferGeometry; plain: number }[] = [];

  /** Builds the rides' moving parts, the chairlift, and the tractor with its wagon. In poor repair the rides have fewer bulbs. */
  constructor(map: GroundsMap, rides: readonly Ride[], glow: Material = stripMaterial(), worn = false) {
    this.glow = glow; this.worn = worn;
    this.spot.rotation.order = 'YXZ';
    const skin = material('mixed', { paint: 'moving' }), turners = turnersOf(map, rides);
    for (const kind of ['wheel', 'tower', 'carousel', 'swing', 'spinner', 'cups', 'loop', 'ducks', 'planes', 'trucks']) this.addRides(kind, turners.filter((t) => t.kind === kind), skin);
    const lift = map.landmarks.find((l) => l.line)?.line;
    if (lift) {
      const n = chairCount(lift), { canopies, apart } = STYLE.lift, length = lengthOf(lift);
      this.add(chair(), skin, n, (i, t) => chairAt(lift, i, n, t), (i) => [canopies[(i * 3 + (i >> 2)) % canopies.length]!, '#ffffff']);
      // The wheels turn with the cable.
      const ends = [lift[0]!, lift.at(-1)!];
      this.add(liftWheel(), skin, 2, (i, t) => ({ x: ends[i]![0], y: cableHeight(0, length), z: ends[i]![1], turn: -(t * MOTION.chairs.speed) / apart }));
      this.wheels = { mesh: this.movers.at(-1)!.mesh, at: ends.map(([x, z]) => ({ x, z })) };
      for (let i = 0; i < n; i++) this.shades.push({ size: [2.6, 2.2], at: (t) => { const p = chairAt(lift, i, n, t); return { ...p, y: p.y - 1.5 }; } });
    }
    const route = trolleyRoute(map);
    if (route) {
      const at = (behind: number) => (t: number): Pose => { const p = trolleyAt(route, t, behind); return { x: p.at[0], y: 0, z: p.at[1], turn: p.turn }; };
      for (const [shape, behind, size] of [[tractor(), 0, [3.6, 5.4]], [wagon(), MOTION.trolley.hitch, [4, 7.6]]] as const) { this.add(shape, skin, 1, (_, t) => at(behind)(t)); this.shades.push({ size, at: (t) => ({ ...at(behind)(t), y: 0.6 }) }); }
    }
    for (const t of turners.filter((q) => q.kind === 'tower')) this.shades.push({ size: [8, 8], gone: MOTION.shadow.gone, at: (s) => ({ x: t.at[0], y: dropHeight(s, t.share), z: t.at[1], turn: 0 }) });
    this.shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMaterial(MOTION.shadow.power), this.shades.length);
    this.meshes = [...this.movers.map((m) => m.mesh), this.shade];
    for (const mesh of [...this.meshes, ...this.lights]) { mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = mesh.boundingSphere !== null; }
  }

  private add(parts: Parts, skin: Material, count: number, at: Mover['at'], tints?: (index: number) => readonly [string, string], casts = false, fine?: Parts): void {
    const geometry = fine ? kitGeometry(parts, fine) : kitGeometry(parts), mesh = new InstancedMesh(geometry, skin, count), c = new Color();
    (['tintA', 'tintB'] as const).forEach((name, k) => {
      const values = new Float32Array(count * 3).fill(1);
      if (tints) for (let i = 0; i < count; i++) c.set(tints(i)[k]!).toArray(values, i * 3);
      geometry.setAttribute(name, new InstancedBufferAttribute(values, 3));
    });
    // The picture of the shadows is only drawn when the view moves. Round things keep the same shadow as they turn, so they may be in it. They do not take shadow, or their own would lie still on them.
    mesh.castShadow = casts;
    mesh.receiveShadow = !casts;
    this.movers.push({ mesh, at });
    if (fine) { this.forms.push({ geometry, plain: cornersOf(parts) }); formOf(geometry, cornersOf(parts), false); }
  }

  /** Shows the rides in their fine form or in their plain one. */
  near(fine: boolean): void { for (const { geometry, plain } of this.forms) formOf(geometry, plain, fine); }

  /** Leaves a mesh of rides out of the picture while none of them is in view. They never leave their places, so one round space holds them all. */
  private bound(mesh: InstancedMesh, list: readonly Turner[]): void {
    const spots = list.map((t) => new Vector3(t.at[0], HUB.wheel, t.at[1])), ball = new Sphere().setFromPoints(spots);
    ball.radius += STYLE.rideReach;
    mesh.boundingSphere = ball;
    mesh.frustumCulled = true;
  }

  private addRides(kind: string, list: readonly Turner[], skin: Material): void {
    if (list.length === 0) return;
    const first = this.movers.length, lit = this.strips.length;
    this.addRideParts(kind, list, skin);
    for (const m of [...this.movers.slice(first), ...this.strips.slice(lit)]) this.bound(m.mesh, list);
  }

  private addRideParts(kind: string, list: readonly Turner[], skin: Material): void {
    const upright = kind in HUB, middle = upright ? HUB[kind as keyof typeof HUB] : 0;
    const at: Mover['at'] = (i, t) => {
      const r = list[i]!, turn = turnAt(kind, t, r.share), y = kind === 'tower' ? dropHeight(t, r.share) : middle;
      return { x: r.at[0], y, z: r.at[1], turn: upright ? r.turn : r.turn + turn, spin: upright ? turn : 0, scale: r.scale };
    };
    const form = (k: string, fine: boolean): Parts => turner(k, { fine, worn: this.worn });
    this.add(form(kind, false), skin, list.length, at, (i) => [list[i]!.main, list[i]!.second], kind !== 'tower' && kind !== 'loop', form(kind, true));
    if (LIT_TURNERS.includes(kind)) {
      const mesh = new InstancedMesh(stripGeometry(turningLights(kind), this.worn), this.glow, list.length);
      mesh.visible = false;
      this.lights.push(mesh);
      this.strips.push({ mesh, at });
    }
    if (kind !== 'wheel') return;
    // The cabins go round with the wheel but always hang straight down.
    const { reach, count } = CABINS, colors = ['#c8402f', '#e0a92e', '#2f7f86', '#7b5aa0', '#3f8a55'];
    this.add(form('cabin', false), skin, list.length * count, (i, t) => {
      const r = list[Math.floor(i / count)]!, a = turnAt(kind, t, r.share) + ((i % count) / count) * 2 * Math.PI, out = Math.cos(a) * reach;
      return { x: r.at[0] + Math.cos(r.turn) * out, y: middle + Math.sin(a) * reach, z: r.at[1] - Math.sin(r.turn) * out, turn: r.turn };
    }, (i) => [colors[i % colors.length]!, '#ffffff'], false, form('cabin', true));
  }

  /** Turns the light strips on or off. While they are off they cost nothing. */
  light(on: boolean): void {
    if (on === this.lit) return;
    this.lit = on;
    for (const mesh of this.lights) mesh.visible = on;
    // They were not kept in step while they were off.
    this.posed = -1;
  }

  /** Puts everything where it is at a second. */
  pose(seconds: number): void {
    if (seconds === this.posed) return;
    this.posed = seconds;
    const o = this.spot;
    for (const { mesh, at } of this.lit ? [...this.movers, ...this.strips] : this.movers) {
      for (let i = 0; i < mesh.count; i++) {
        const p = at(i, seconds);
        o.position.set(p.x, p.y, p.z);
        o.rotation.set(0, p.turn, p.spin ?? 0);
        o.scale.setScalar(p.scale ?? 1);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    const [east, south] = MOTION.shadow.sun as [number, number];
    this.shades.forEach(({ size, at, gone }, i) => {
      const p = at(seconds);
      o.position.set(p.x + east * p.y, 0.07, p.z + south * p.y);
      o.rotation.set(0, p.turn, 0);
      // The patch is flat, so its height carries how dark it is.
      o.scale.set(size[0], gone ? Math.max(0, 1 - p.y / gone) : 1, size[1]);
      o.updateMatrix();
      this.shade.setMatrixAt(i, o.matrix);
    });
    this.shade.instanceMatrix.needsUpdate = true;
  }
}
