import { BufferAttribute, BufferGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix3, Matrix4, OctahedronGeometry, Quaternion, SphereGeometry, BoxGeometry, Vector3 } from 'three';
import { THINGS } from '../crowd/looks.ts';

// The shapes of the people and of what they have with them, the same as in the 3D style test. Every corner carries which side it swings on, how high its joint is and
// which part of the body it belongs to: 0 skin, 1 hair, 2 long hair, 3 shirt, 4 sleeve, 5 forearm, 6 trousers, 7 lower leg, 8 shoe, 9 skirt, 10 hat crown,
// 11 cap bill, 12 brim, 13 cup. For things the three numbers are whether the corner takes the thing's colour, nothing, and which thing it is.

/** The number of an umbrella among the things people have with them. It is up only in the rain, and comes after those that belong to somebody. */
export const UMBRELLA = THINGS.length;

const BOX = new BoxGeometry(1, 1, 1);

/** Puts simple shapes together into one. */
class Shape {
  private readonly points: number[] = [];
  private readonly normals: number[] = [];
  private readonly shades: number[] = [];
  private readonly limbs: number[] = [];
  private readonly faces: number[] = [];
  /** The three numbers that the next corners carry. */
  limb: readonly [number, number, number] = [0, 0, 0];

  add(g: BufferGeometry, shade: number, [x, y, z]: readonly [number, number, number], [rx, ry, rz]: readonly [number, number, number] = [0, 0, 0], [sx, sy, sz]: readonly [number, number, number] = [1, 1, 1]): this {
    const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)), n = new Matrix3().getNormalMatrix(m), v = new Vector3(), first = this.points.length / 3, p = g.getAttribute('position'), q = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.points.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(n).normalize(); this.normals.push(v.x, v.y, v.z); this.shades.push(shade); this.limbs.push(...this.limb); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.faces.push(first + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.faces.push(first + i);
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, shade = 1, tip = 0): this { return this.add(BOX, shade, [x, y, z], [tip, 0, 0], [w, h, d]); }
  tube(top: number, bottom: number, h: number, x: number, y: number, z: number, sides: number, { shade = 1, lean = 0, tip = 0, open = true, flat = 1 } = {}): this { return this.add(new CylinderGeometry(top, bottom, h, sides, 1, open), shade, [x, y, z], [tip, 0, lean], [1, 1, flat]); }
  beam(a: readonly [number, number, number], b: readonly [number, number, number], thick: number, shade: number): this {
    const dy = b[1] - a[1], dz = b[2] - a[2], long = Math.hypot(dy, dz);
    return this.add(BOX, shade, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [Math.atan2(dz, dy), 0, 0], [thick, long, thick]);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry(), n = this.shades.length;
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.points), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: n * 3 }, (_, i) => this.shades[Math.floor(i / 3)]!)), 3));
    g.setAttribute('limb', new BufferAttribute(new Float32Array(this.limbs), 3));
    g.setIndex(this.faces);
    return g;
  }
}

/** A person in full, or in fewer triangles for the middle distance. Both take the same poses and clothes. */
export function bodyShape(full: boolean): BufferGeometry {
  const b = new Shape(), at = (side: number, joint: number, part: number): void => { b.limb = [side, joint, part]; }, leg = full ? 6 : 4, arm = full ? 5 : 3;
  for (const s of [-1, 1]) {
    at(s, 0.86, 6); b.tube(0.105, 0.082, 0.44, s * 0.1, 0.66, 0, leg);
    at(s, 0.86, 7); b.tube(0.08, 0.055, 0.42, s * 0.1, 0.25, 0, leg, { shade: 0.74 });
    if (full) { at(s, 0.86, 8); b.box(0.11, 0.08, 0.26, s * 0.1, 0.04, 0.05); }
    at(-s * 0.8, 1.4, 4); b.tube(0.068, 0.06, 0.27, s * 0.255, 1.27, 0, arm, { lean: s * 0.1 });
    at(-s * 0.8, 1.4, 5); b.tube(0.052, 0.042, 0.36, s * 0.285, 0.98, 0.01, arm, { lean: s * 0.06 });
  }
  at(0, 0, 3); b.tube(full ? 0.2 : 0.17, 0.17, 0.44, 0, 1.21, 0, full ? 8 : 6, { open: false, flat: 0.68 });
  at(0, 0, 6); b.tube(0.17, 0.185, 0.22, 0, 0.93, 0, full ? 8 : 5, { flat: 0.74 });
  at(0, 0, 0);
  if (full) { b.tube(0.06, 0.07, 0.13, 0, 1.47, 0, 5); b.add(new SphereGeometry(0.125, 7, 5), 1, [0, 1.62, 0], [0, 0, 0], [0.95, 1.18, 1]); } else b.add(new IcosahedronGeometry(0.13, 0), 1, [0, 1.62, 0], [0, 0, 0], [1, 1.15, 1]);
  at(0, 0, 1); b.add(new SphereGeometry(0.14, full ? 7 : 5, full ? 3 : 2, 0, 2 * Math.PI, 0, 1.62), 1, [0, 1.645, -0.022], [-0.32, 0, 0], [1, 1.12, 1.02]);
  if (full) { at(0, 0, 2); b.tube(0.125, 0.09, 0.3, 0, 1.5, -0.055, 6); }
  at(0, 0, 9); b.tube(0.165, 0.31, 0.46, 0, 0.8, 0, full ? 9 : 5);
  at(0, 0, 10); if (full) b.tube(0.105, 0.148, 0.12, 0, 1.745, -0.01, 8, { open: false }); else b.tube(0, 0.15, 0.16, 0, 1.76, 0, 5);
  if (full) { at(0, 0, 11); b.box(0.2, 0.025, 0.17, 0, 1.695, 0.18, 1, 0.12); }
  at(0, 0, 12); b.tube(0.14, 0.3, 0.05, 0, 1.695, 0, full ? 10 : 6);
  if (full) { at(-0.8, 1.4, 13); b.tube(0.05, 0.038, 0.14, 0.3, 0.8, 0.07, 6, { open: false, tip: 1.35 }); }
  return b.build();
}

/** A person from far off, a few pixels high: legs, a shirt and a head of hair, in as few triangles as show those colours. */
export function speckShape(): BufferGeometry {
  const b = new Shape();
  b.limb = [0, 0, 6]; b.tube(0.2, 0.14, 0.88, 0, 0.44, 0, 3);
  b.limb = [0, 0, 3]; b.tube(0.15, 0.25, 0.6, 0, 1.15, 0, 4, { flat: 0.8 });
  b.limb = [0, 0, 1]; b.add(new OctahedronGeometry(0.17, 0), 1, [0, 1.6, 0]);
  return b.build();
}

/** Everything people have with them, all in one shape. Each copy shows only its own. */
export function thingShape(): BufferGeometry {
  const b = new Shape(), at = (tint: number, kind: (typeof THINGS)[number]): void => { b.limb = [tint, 0, THINGS.indexOf(kind)]; };
  at(1, 'bag'); b.box(0.13, 0.28, 0.24, -0.27, 0.92, 0.02); b.box(0.03, 0.62, 0.03, -0.17, 1.3, 0.09, 0.8, 0.12);
  at(0, 'balloon'); b.box(0.015, 1.5, 0.015, 0.36, 1.75, 0.12, 0.9); at(1, 'balloon'); b.add(new SphereGeometry(0.24, 8, 6), 1, [0.42, 2.72, 0.12], [0, 0, 0], [1, 1.18, 1]); b.tube(0, 0.05, 0.07, 0.42, 2.42, 0.12, 5, { shade: 0.8 });
  at(1, 'stroller'); b.box(0.46, 0.34, 0.6, 0, 0.56, 0.86); b.add(new CylinderGeometry(0.28, 0.28, 0.47, 8, 1, false, 0, Math.PI), 0.88, [0, 0.76, 0.78], [0, 0, Math.PI / 2]);
  at(0, 'stroller'); b.add(new SphereGeometry(0.12, 6, 4), 0.42, [0, 0.86, 0.98]);
  for (const s of [-1, 1]) { b.beam([s * 0.22, 0.98, 0.32], [s * 0.22, 0.42, 0.72], 0.035, 0.09); b.beam([s * 0.22, 0.42, 0.6], [s * 0.22, 0.1, 1.12], 0.035, 0.09); for (const z of [0.55, 1.12]) b.tube(0.11, 0.11, 0.05, s * 0.25, 0.11, z, 7, { shade: 0.02, lean: Math.PI / 2, open: false }); }
  b.box(0.46, 0.04, 0.04, 0, 0.98, 0.32, 0.02);
  at(0, 'cane'); b.box(0.035, 0.86, 0.035, 0.36, 0.43, 0.2, 0.12, 0.06); b.box(0.035, 0.035, 0.16, 0.36, 0.87, 0.15, 0.12);
  // Up from the hand, a little inward, so that the roof of it is over the head.
  b.limb = [0, 0, UMBRELLA]; b.add(BOX, 0.12, [0.19, 1.5, 0.07], [-0.04, 0, 0.13], [0.026, 1.4, 0.026]);
  b.limb = [1, 0, UMBRELLA]; b.tube(0.07, 0.62, 0.24, 0.09, 2.13, 0.04, 8); b.tube(0, 0.07, 0.07, 0.09, 2.285, 0.04, 8, { shade: 0.8 });
  return b.build();
}
