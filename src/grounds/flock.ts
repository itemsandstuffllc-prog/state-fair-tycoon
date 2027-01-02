import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry } from 'three';
import type { Vector3 } from 'three';
import { inView } from './camera.ts';
import type { Seen } from './camera.ts';
import { Herd } from './herd.ts';
import type { Beast } from './herd.ts';
import type { LivingSetting } from './cast.ts';
import { hideMaterial } from './hides.ts';
import { BODIES, breedOf, framePicture, hideOf } from './livestock.ts';
import { bonesTexture, hideGeometry, shadeMaterial, shared } from './materials.ts';
import { FARM } from './pens.ts';
import type { Pen } from './pens.ts';
import { MOTION } from './style.ts';

/** True when a pen can be seen into. Those under a roof are hidden by it from behind. */
export const facesCamera = (pen: Pick<Pen, 'turn' | 'yard'>, heading: number): boolean => pen.yard || Math.cos(pen.turn - heading) > FARM.hidden;

/** The living animals as the page draws them: one mesh for each body, and one for the soft shade under all of them. Only those that can be seen are sent to the graphics card. */
export class Flock {
  /** The meshes to put in the scene. */
  readonly meshes: InstancedMesh[];
  /** What the animals do. */
  readonly herd: Herd;
  /** The barn whose roof is off, by its id. Its pens can be seen into from every side. */
  open: string | null = null;
  private readonly pens: readonly Pen[];
  private readonly kinds: { mesh: InstancedMesh; play: InstancedBufferAttribute; beasts: Beast[]; full: number; far: number; ready: () => boolean }[];
  private readonly shade: InstancedMesh;
  private readonly spot = new Object3D();

  /** Builds the animals of these pens from a seed, played by the bodies of a setting. Changed is called when a picture has come and there is more to draw. */
  constructor(pens: readonly Pen[], seed?: number, setting: LivingSetting = 'realistic', changed: () => void = () => {}) {
    this.pens = pens;
    this.herd = new Herd(pens, seed, setting);
    shared.bones.value ??= bonesTexture(framePicture());
    this.kinds = BODIES.flatMap((body) => {
      const beasts = this.herd.beasts.filter((b) => b.body === body);
      if (beasts.length === 0) return [];
      const hide = hideOf(body), skin = hideMaterial(body, hide.uvs !== null, changed), geometry = hideGeometry(hide), play = new InstancedBufferAttribute(new Float32Array(beasts.length * 4), 4), mesh = new InstancedMesh(geometry, skin.material, beasts.length);
      play.setUsage(DynamicDrawUsage);
      geometry.setAttribute('play', play);
      // The picture of the shadows does not follow what moves, so they are not in it. The soft shade goes with them instead.
      mesh.receiveShadow = true;
      return [{ mesh, play, beasts, full: hide.full, far: hide.far, ready: skin.ready }];
    });
    this.shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMaterial(MOTION.shadow.power), this.herd.beasts.length);
    this.meshes = [...this.kinds.map((k) => k.mesh), this.shade];
    for (const m of this.meshes) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; }
  }

  /** Puts every animal that can be seen where it is at a second. Nothing is sent and nothing drawn for the rest. Sun is where the sun stands, one long. Still holds each in a pose. */
  pose(seconds: number, seen: Seen, sun: Vector3, night: boolean, still: boolean): void {
    this.herd.advance(seconds, night);
    const o = this.spot, { wide, long, lean, most } = FARM.shade, open = this.pens.map((p) => (p.barn === this.open || facesCamera(p, seen.heading)) && inView(seen, p, Math.hypot(p.wide, p.deep) / 2 + 2)), slant = Math.min(most, lean * Math.hypot(sun.x, sun.z) / Math.max(0.2, sun.y)), way = Math.hypot(sun.x, sun.z) || 1;
    let patches = 0;
    for (const k of this.kinds) {
      let n = 0;
      for (const b of k.beasts) {
        if (!open[b.pen]) continue;
        const { x, y, z, turn, first, second, mix } = this.herd.show(b, still), { back, front, side, high } = breedOf(b.body).room, s = b.scale, middle = ((front - back) / 2) * s;
        o.position.set(x, y, z);
        o.rotation.set(0, turn, 0);
        o.scale.setScalar(s);
        o.updateMatrix();
        k.mesh.setMatrixAt(n, o.matrix);
        k.play.setXYZW(n, first, second, mix, b.look);
        n++;
        // The shade lies away from the sun, further the lower the sun stands.
        o.position.set(x + Math.sin(turn) * middle - (sun.x / way) * slant * high * s * 0.5, y + 0.045, z + Math.cos(turn) * middle - (sun.z / way) * slant * high * s * 0.5);
        o.scale.set(side * wide * s, 1, (front + back) * long * s);
        o.updateMatrix();
        this.shade.setMatrixAt(patches++, o.matrix);
      }
      k.mesh.count = n;
      // A body whose picture has not come yet waits for it.
      k.mesh.visible = n > 0 && k.ready();
      if (seen.height > FARM.light.above) k.mesh.geometry.setDrawRange(k.full, k.far); else k.mesh.geometry.setDrawRange(0, k.full);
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
