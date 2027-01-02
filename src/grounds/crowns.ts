import { Color, InstancedMesh, Object3D } from 'three';
import type { BufferGeometry, Material } from 'three';
import { inView } from './camera.ts';
import type { Seen } from './camera.ts';
import data from './crowns.json';
import { mixColors } from './ground.ts';
import type { Copy } from './layout.ts';
import { geometryOf, rounded } from './materials.ts';
import { Model } from './model.ts';

// Rounder crowns for the leaf trees that are in view close up: many uneven tufts round the plain crown, with loose leaves along their outline.
// The plain trees stay where they are inside, and throw the shadow. So nothing has to be swapped, and below High there are only those.

/** The measures of the round crowns. They live in crowns.json. */
export const CROWNS = data;

/** One round crown, round the foot of its tree. Its light comes half from each lobe and half from the crown as a whole, so that it reads as one soft mass. */
export function crownShape(): BufferGeometry {
  const m = new Model(), { each, size: leaf, out: [near, far] } = data.leaves as typeof data.leaves & { out: [number, number] }, { many, size: [least, most], wide, high, low, top, rough, tall } = data.tufts as typeof data.tufts & { size: [number, number] };
  // The tufts go round in a spiral from the top down, which spreads them evenly.
  for (let i = 0; i < many; i++) { const t = (i + 0.5) / many, up = 1 - 1.5 * t, out = Math.sqrt(Math.max(0, 1 - up * up)), a = i * 2.39996, r = least + ((most - least) * ((i * 7) % many)) / many, x = Math.cos(a) * out * wide, y = data.middle + up * high, z = Math.sin(a) * out * wide;
    m.ball(r, x, y, z, mixColors(low, top, (up + 1) / 2), { tall, rough, fine: true });
    for (let j = 0; j < each; j++) {
      const k = i * each + j, v = 1 - (1.5 * (j + 0.5)) / each, q = Math.sqrt(1 - v * v), b = k * 2.39996 + i, n = [Math.cos(b) * q, v, Math.sin(b) * q] as const, d = r * (near + (far - near) * ((k * 0.618) % 1)), turn = k * 1.7;
      // A leaf lies square to the way out of its tuft, turned at random.
      const u = [-Math.sin(b), 0, Math.cos(b)] as const, w = [-Math.cos(b) * v, q, -Math.sin(b) * v] as const, at = (t: number): [number, number, number] => [x + n[0] * d + (u[0] * Math.cos(t) + w[0] * Math.sin(t)) * leaf, y + n[1] * d * tall + (u[1] * Math.cos(t) + w[1] * Math.sin(t)) * leaf, z + n[2] * d + (u[2] * Math.cos(t) + w[2] * Math.sin(t)) * leaf];
      m.tri(at(turn), at(turn - 1.8), at(turn - 3.8), mixColors(low, top, Math.min(1, (up + 1) / 2 + ((k * 0.37) % 1) * 0.5)));
    }
  }
  const g = rounded(geometryOf([m])), at = g.getAttribute('position'), n = g.getAttribute('normal');
  for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i) - data.middle + 0.6, z = at.getZ(i), l = Math.hypot(x, y, z) || 1, v = [n.getX(i) + (x / l) * data.soft, n.getY(i) + (y / l) * data.soft, n.getZ(i) + (z / l) * data.soft] as const, k = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / k, v[1] / k, v[2] / k); }
  return g;
}

/** The round crowns of the trees in view, in one draw call, and in none from far off. */
export class Crowns {
  readonly mesh: InstancedMesh;
  private trees: readonly Copy[] = [];
  private shown = '';

  /** They are made of the same material as the trees. */
  constructor(leaf: Material) {
    this.mesh = new InstancedMesh(crownShape(), leaf, data.most);
    this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.count = 0;
    this.mesh.setColorAt(0, new Color());
  }

  /** Adds trees. */
  add(trees: readonly Copy[]): void { this.trees = [...this.trees, ...trees]; this.shown = ''; }

  /** Puts the crowns on the trees that are seen, the nearest to the middle first where there are too many. */
  show(seen: Seen, on: boolean): void {
    const close = on && seen.height < data.near;
    this.mesh.visible = close;
    if (!close) return;
    const all = this.trees.map((t, i) => ({ t, i, far: Math.hypot(t.x - seen.x, t.z - seen.z) })).filter(({ t }) => inView(seen, t, 8 * (t.scale ?? 1))).sort((a, b) => a.far - b.far).slice(0, data.most), key = all.map((q) => q.i).sort((a, b) => a - b).join();
    if (key === this.shown) return;
    this.shown = key;
    const o = new Object3D(), c = new Color();
    all.forEach(({ t }, k) => { o.position.set(t.x, t.y ?? 0, t.z); o.rotation.set(0, t.turn, 0); o.scale.setScalar(t.scale ?? 1); o.scale.y *= t.tall ?? 1; o.updateMatrix(); this.mesh.setMatrixAt(k, o.matrix); this.mesh.setColorAt(k, c.set(t.color ?? '#ffffff')); });
    this.mesh.count = all.length;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true;
  }
}
