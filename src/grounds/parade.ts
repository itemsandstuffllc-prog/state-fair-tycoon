import { Group, InstancedMesh, Mesh, Object3D, PlaneGeometry, Points, Vector2, Vector4 } from 'three';
import type { Material, Vector3 } from 'three';
import { PARADE } from '../crowd/parade.ts';
import type { Parade, Passing, Street } from '../crowd/parade.ts';
import { newParts } from './buildings.ts';
import { WHEEL, drawParade, floatWheel, floatWings } from './floats.ts';
import { bulbGlows, glowGeometry } from './halos.ts';
import { haloMaterial, kitGeometry, material, shadeMaterial } from './materials.ts';
import { MOTION } from './style.ts';

// The parade as it is drawn: one piece for all floats and all that its people carry, since the street is straight, one for a wheel and one for wings that
// move, one for the soft glow of its bulbs and one for its shade. At both ends of the brick it comes out of thin air and goes back into it over a few metres.

/** How many metres before and after the brick the parade takes to come and go. */
const EDGE = 7;

/** The paint of the floats. It is the fair's own, and lets a float come and go at the ends of the brick, a grain at a time. After dark it is lit by its own bulbs, since the lamps of the map stand still. */
function floatPaint({ from, along, long }: Street): Material {
  const m = material('mixed', { paint: 'moving' }), plain = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    plain(shader, renderer);
    Object.assign(shader.uniforms, { uStreet: { value: new Vector4(...from, ...along) }, uBrick: { value: new Vector2(long, EDGE) } });
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uStreet; uniform vec2 uBrick;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat on = dot(vWorld.xz - uStreet.xy, uStreet.zw); if (min(on + uBrick.y, uBrick.x + uBrick.y - on) / uBrick.y < .02 + fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;')
      .replace('#include <opaque_fragment>', 'if (part == 0) outgoingLight += diffuseColor.rgb * vec3(.62, .47, .27) * uNight * smoothstep(5.5, 1., vWorld.y);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `${key}-parade`;
  return m;
}

/** The floats of one parade, and all that its people have with them. */
export class Floats {
  /** What to put in the scene. Its own forward is the way the parade goes, and its middle is at the parade's head. */
  readonly group = new Group();
  /** What lies flat or only glows, which still water does not show. */
  readonly flat: readonly Object3D[];
  private readonly parade: Parade;
  private readonly glows: Points;
  /** How far behind the head each glow is, front first. */
  private readonly behind: number[];
  private readonly shade: InstancedMesh;
  private readonly wheel: Mesh | null = null;
  private readonly wings: Mesh | null = null;
  private readonly spot = new Object3D();

  /** Builds a parade for a street. Its people are drawn with it, in code, where the page has no others for it. */
  constructor(parade: Parade, street: Street, worn: boolean, bodies: boolean) {
    this.parade = parade;
    const kit = newParts(), paint = floatPaint(street), add = (parts: ReturnType<typeof newParts>): Mesh => { const mesh = new Mesh(kitGeometry(parts), paint); mesh.receiveShadow = true; this.group.add(mesh); return mesh; };
    drawParade(kit, parade, worn, bodies);
    add(kit);
    for (const { design, back } of parade.floats) {
      if (design === 'wheel') { this.wheel = add(floatWheel(worn)); this.wheel.position.set(0, PARADE.float.deck + WHEEL.hub, -back); }
      if (design === 'butterfly') { this.wings = add(floatWings(worn)); this.wings.position.set(0, PARADE.float.deck + 2.1, -back); }
    }
    const glows = bulbGlows(kit.glow).sort((a, b) => b.at[2] - a.at[2]);
    this.behind = glows.map((g) => -g.at[2]);
    this.glows = new Points(glowGeometry(glows), haloMaterial());
    this.shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMaterial(MOTION.shadow.power * 1.5), parade.floats.length * 2);
    this.glows.frustumCulled = this.shade.frustumCulled = false;
    this.flat = [this.glows, this.shade];
    this.group.add(...this.flat);
    this.group.rotation.y = street.turn;
    this.group.visible = false;
  }

  /** Puts the parade where it is now, or takes it off the street. Seconds are the page's own, for what turns. Sun is where it stands, one long, and lit says whether the bulbs glow. */
  show(now: Passing | null, seconds: number, sun: Vector3, lit: boolean): void {
    const { group, glows, behind, shade, spot, parade } = this;
    group.visible = now !== null;
    if (!now) return;
    const { from, along, long, turn } = now.street, on = (back: number): boolean => now.head - back > 0 && now.head - back < long;
    group.position.set(from[0] + along[0] * now.head, 0, from[1] + along[1] * now.head);
    if (this.wheel) this.wheel.rotation.x = seconds * 0.7;
    // The wings beat: as they rise they look narrower from above, and higher.
    if (this.wings) { const up = Math.sin(seconds * 2.6) * 0.5 + 0.5; this.wings.scale.set(1 - up * 0.3, 0.75 + up * 0.75, 1); }
    const start = behind.findIndex(on);
    glows.visible = lit && start >= 0;
    glows.geometry.setDrawRange(Math.max(0, start), behind.filter(on).length);
    // The shade lies away from the sun, by about as far as a float is high.
    const lean = Math.min(2.2, 1.1 / Math.max(0.3, sun.y)), x = -sun.x * lean, z = -sun.z * lean, c = Math.cos(turn), s = Math.sin(turn);
    let n = 0;
    for (const { back } of parade.floats) for (const [off, wide, deep] of [[0, 4.9, 8.6], [5.4, 2.9, 5]] as const) {
      if (!on(back - off)) continue;
      spot.position.set(x * c - z * s, 0.06, off - back + x * s + z * c); spot.scale.set(wide, 1, deep); spot.updateMatrix();
      shade.setMatrixAt(n++, spot.matrix);
    }
    shade.count = n; shade.visible = n > 0; shade.instanceMatrix.needsUpdate = true;
  }

  /** Gives back what the graphics card holds. */
  dispose(): void { for (const o of this.group.children as (Mesh | Points)[]) { o.geometry.dispose(); (o.material as Material).dispose(); } this.shade.dispose(); }
}
