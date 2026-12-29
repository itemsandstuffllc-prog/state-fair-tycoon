import { BufferAttribute, BufferGeometry, Color, Mesh, ShaderMaterial, Vector2 } from 'three';
import type { View } from './camera.ts';
import data from './rain.json';
import { random } from './shapes.ts';

// The rain that falls between the camera and the ground: thin streaks in one mesh, moved on the graphics card. The camera looks from far off without
// perspective, so everything it sees slides by at the same rate when it moves. The streaks do too, and seem to hang over the ground and not over the screen.

/** How the rain and the wet ground look: how many streaks, how long and wide, how fast and slanted in rain and in a storm, how dark and shiny wet ground and roofs are, the glow of a storm's clouds, and the line round a chosen zone. They live in rain.json. */
export const RAIN = data;

const between = ([a, b]: readonly number[], t: number): number => a! + (b! - a!) * t;

/** How many of the streaks fall for a strength of rain from 0 to 1. */
export const dropsFor = (rain: number): number => Math.round(data.drops * Math.min(1, Math.max(0, rain)));

/** The rain as one mesh and one draw call. */
export class Rain {
  readonly mesh: Mesh;
  private readonly own = { uTime: { value: 0 }, uMove: { value: new Vector2() }, uSize: { value: new Vector2(1, 1) }, uSlant: { value: 0 }, uPower: { value: 0 }, uWide: { value: data.wide }, uColor: { value: new Color(data.color) } };

  constructor() {
    const next = random(data.seed), n = data.drops, seeds = new Float32Array(n * 16), corners = new Float32Array(n * 8), faces = new Uint16Array(n * 6), g = new BufferGeometry();
    for (let i = 0; i < n; i++) {
      const own = [next(), next(), next(), next()];
      for (let k = 0; k < 4; k++) { seeds.set(own, (i * 4 + k) * 4); corners.set([k % 2 ? 1 : -1, k > 1 ? 1 : 0], (i * 4 + k) * 2); }
      faces.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('seed', new BufferAttribute(seeds, 4));
    g.setAttribute('corner', new BufferAttribute(corners, 2));
    g.setIndex(new BufferAttribute(faces, 1));
    const f = (v: number): string => v.toFixed(4);
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: this.own, transparent: true, depthTest: false, depthWrite: false,
      // The picture is one high and as wide as the screen's shape. A streak that leaves it at the bottom comes in again at the top. Nearer ones are longer, faster and clearer.
      vertexShader: `attribute vec4 seed; attribute vec2 corner; uniform float uTime, uSlant, uWide; uniform vec2 uMove, uSize; varying float vShow;
void main() { float near = seed.z, long_ = mix(${f(data.long[0]!)}, ${f(data.long[1]!)}, near), fall = mix(${f(data.speed[0]!)}, ${f(data.speed[1]!)}, near), aspect = uSize.x / uSize.y, w = aspect + .3;
float y = fract(seed.y - uTime * fall - uMove.y) * 1.2 - .1, x = fract(seed.x - (uMove.x + uTime * fall * uSlant) / w) * w - .15; vec2 along = normalize(vec2(uSlant, 1.)), at = vec2(x, y) + along * corner.y * long_ + vec2(along.y, -along.x) * corner.x * uWide * (.6 + .6 * near) / uSize.y;
vShow = (1. - .85 * corner.y) * (.45 + .55 * near) * (.7 + .3 * seed.w); gl_Position = vec4(at.x / aspect * 2. - 1., at.y * 2. - 1., 0., 1.); }`,
      fragmentShader: 'uniform vec3 uColor; uniform float uPower; varying float vShow; void main() { gl_FragColor = vec4(uColor, uPower * vShow);\n#include <colorspace_fragment>\n}',
    }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    // After everything else that is see-through.
    this.mesh.renderOrder = 9;
  }

  /** Lets it rain this hard, from 0 to 1, over a view, at a second. The heading is the way the camera looks from, and night dims the streaks, which have no light of their own. */
  fall(rain: number, view: View, heading: number, pitch: number, screen: { width: number; height: number }, seconds: number, night: number): void {
    this.mesh.visible = rain > 0;
    if (rain <= 0) return;
    const u = this.own, span = view.height, s = Math.sin(heading), c = Math.cos(heading);
    u.uTime.value = seconds % 10_000;
    u.uMove.value.set((view.x * c - view.z * s) / span, (-(view.x * s + view.z * c) * Math.sin(pitch)) / span / 1.2);
    u.uSize.value.set(screen.width, screen.height);
    u.uSlant.value = between(data.slant, rain);
    u.uPower.value = between(data.power, rain) * (1 - 0.45 * night);
    this.mesh.geometry.setDrawRange(0, dropsFor(rain) * 6);
  }

  /** Gives back what the graphics card holds. */
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as ShaderMaterial).dispose(); }
}
