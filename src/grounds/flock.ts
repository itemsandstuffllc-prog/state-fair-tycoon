import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry } from 'three';
import type { Vector3 } from 'three';
import { Herd } from './herd.ts';
import type { Beast } from './herd.ts';
import { BREEDS, breedOf, framePicture, hideOf } from './livestock.ts';
import { bonesTexture, hideGeometry, material, shadeMaterial, shared } from './materials.ts';
import { FARM } from './pens.ts';
import type { Pen } from './pens.ts';
import { MOTION } from './style.ts';

/** What part of the grounds a picture shows: its middle, half its size on the ground, the way the camera stands, and how high the view is. */
export interface Seen { x: number; z: number; heading: number; across: number; along: number; height: number }

/** True when something this big at a place may be in the picture. */
export function inView({ x, z, heading, across, along }: Seen, at: { x: number; z: number }, size: number): boolean {
  const dx = at.x - x, dz = at.z - z, s = Math.sin(heading), c = Math.cos(heading);
  return Math.abs(dx * c - dz * s) < across + size && Math.abs(dx * s + dz * c) < along + size;
}

/** True when a pen can be seen into. Those under a roof are hidden by it from behind. */
export const facesCamera = (pen: Pick<Pen, 'turn' | 'yard'>, heading: number): boolean => pen.yard || Math.cos(pen.turn - heading) > FARM.hidden;

/** The living animals as the page draws them: one mesh for each kind, and one for the soft shade under all of them. Only those that can be seen are sent to the graphics card. */
export class Flock {
  /** The meshes to put in the scene. */
  readonly meshes: InstancedMesh[];
  /** What the animals do. */
  readonly herd: Herd;
  private readonly pens: readonly Pen[];
  private readonly kinds: { mesh: InstancedMesh; play: InstancedBufferAttribute; beasts: Beast[]; full: number; light: number }[];
  private readonly shade: InstancedMesh;
  private readonly spot = new Object3D();

  /** Builds the animals of these pens from a seed. */
  constructor(pens: readonly Pen[], seed?: number) {
    this.pens = pens;
    this.herd = new Herd(pens, seed);
    shared.bones.value ??= bonesTexture(framePicture());
    const skin = material('beast');
    this.kinds = BREEDS.flatMap((kind) => {
      const beasts = this.herd.beasts.filter((b) => b.kind === kind);
      if (beasts.length === 0) return [];
      const hide = hideOf(kind), geometry = hideGeometry(hide), play = new InstancedBufferAttribute(new Float32Array(beasts.length * 4), 4), mesh = new InstancedMesh(geometry, skin, beasts.length);
      play.setUsage(DynamicDrawUsage);
      geometry.setAttribute('play', play);
      // The picture of the shadows does not follow what moves, so they are not in it. The soft shade goes with them instead.
      mesh.receiveShadow = true;
      return [{ mesh, play, beasts, full: hide.faces.length, light: hide.light }];
    });
    this.shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMaterial(MOTION.shadow.power), this.herd.beasts.length);
    this.meshes = [...this.kinds.map((k) => k.mesh), this.shade];
    for (const m of this.meshes) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; }
  }

  /** Puts every animal that can be seen where it is at a second. Nothing is sent and nothing drawn for the rest. Sun is where the sun stands, one long. Still holds each in a pose. */
  pose(seconds: number, seen: Seen, sun: Vector3, night: boolean, still: boolean, light = false): void {
    this.herd.advance(seconds, night);
    const o = this.spot, { wide, long, lean, most } = FARM.shade, open = this.pens.map((p) => facesCamera(p, seen.heading) && inView(seen, p, Math.hypot(p.wide, p.deep) / 2 + 2)), slant = Math.min(most, lean * Math.hypot(sun.x, sun.z) / Math.max(0.2, sun.y)), way = Math.hypot(sun.x, sun.z) || 1;
    let patches = 0;
    for (const k of this.kinds) {
      let n = 0;
      for (const b of k.beasts) {
        if (!open[b.pen]) continue;
        const { x, y, z, turn, first, second, mix } = this.herd.show(b, still), { back, front, side, high } = breedOf(b.kind).room, s = b.scale, middle = ((front - back) / 2) * s;
        o.position.set(x, y, z);
        o.rotation.set(0, turn, 0);
        o.scale.setScalar(s);
        o.updateMatrix();
        k.mesh.setMatrixAt(n, o.matrix);
        k.play.setXYZW(n, first, second, mix, b.look + (b.bell ? 4 : 0));
        n++;
        // The shade lies away from the sun, further the lower the sun stands.
        o.position.set(x + Math.sin(turn) * middle - (sun.x / way) * slant * high * s * 0.5, y + 0.045, z + Math.cos(turn) * middle - (sun.z / way) * slant * high * s * 0.5);
        o.scale.set(side * wide * s, 1, (front + back) * long * s);
        o.updateMatrix();
        this.shade.setMatrixAt(patches++, o.matrix);
      }
      k.mesh.count = n;
      k.mesh.visible = n > 0;
      k.mesh.geometry.setDrawRange(0, light || seen.height > FARM.light.above ? k.light : k.full);
      k.mesh.instanceMatrix.needsUpdate = k.play.needsUpdate = n > 0;
    }
    this.shade.count = patches;
    this.shade.visible = patches > 0;
    this.shade.instanceMatrix.needsUpdate = patches > 0;
  }

  /** Takes all of them out of the picture. */
  hide(): void { for (const m of this.meshes) m.visible = false; }

  /** Gives back what the graphics card holds. */
  dispose(): void { for (const m of this.meshes) { m.geometry.dispose(); m.dispose(); } }
}
