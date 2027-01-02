import { BufferAttribute, BufferGeometry, Color, Mesh, Points, ShaderMaterial } from 'three';
import { newParts } from './buildings.ts';
import type { Parts } from './buildings.ts';
import data from './cooling.json';
import { FURNISH } from './furnish.ts';
import { kitGeometry, material, shared } from './materials.ts';
import type { CoolSpot } from './midway-fill.ts';
import { random } from './shapes.ts';

// The cooling stations of the plan, on the spots that the midway has for them. A spot with a station has a misting tent, which only has mist on a day that the station runs.
// One without is a place to rest, with flowers. The benches are there either way and belong to the scenery (see midway-fill.ts).

/** Sizes, colours and the mist of a cooling station. They live in cooling.json. */
export const COOLING = data;
/** What the plan and the day say: how many stations each zone has, and whether they run today. */
export interface Stations { set: readonly number[]; run: boolean }
/** What a spot shows. */
export type CoolState = 'none' | 'off' | 'on';

/** What a spot shows for these stations. */
export const stateOf = ({ zone, nth }: CoolSpot, { set, run }: Stations): CoolState => (nth >= (set[zone] ?? 0) ? 'none' : run ? 'on' : 'off');

/** Draws what stands in the middle of a spot and over it. */
export function drawSpot(p: Parts, { x, z, turn }: CoolSpot, state: CoolState, worn: boolean): void {
  const { tent: T, water: W, flowers: F, colors: C } = data, m = p.solid, B = FURNISH.colors, [cloth, second] = worn ? C.worn : C.cloth;
  m.at(x, 0, z, turn, () => {
    if (state === 'none') {
      m.round(F.r, F.r, F.high, 0, 0, 0, C.stone, 10); m.round(F.r * 0.85, F.r * 0.85, 0.03, 0, F.high, 0, C.soil, 10);
      for (let k = 0; k < 7; k++) { const a = k * 0.9, r = F.r * (k ? 0.55 : 0); m.round(0.3, 0.14, 0.34, Math.sin(a) * r, F.high, Math.cos(a) * r, worn && k % 2 ? B.tuft[k % B.tuft.length]! : B.leaf[k % B.leaf.length]!, 5); if (!worn || k % 3 === 0) m.box(0.2, 0.16, 0.2, Math.sin(a + 0.4) * F.r * 0.6, F.high + 0.24, Math.cos(a + 0.4) * F.r * 0.6, B.bloom[k % B.bloom.length]!); }
      return;
    }
    for (const a of [-T.post, T.post]) for (const b of [-T.post, T.post]) m.box(T.thick, T.high, T.thick, a, 0, b, C.post);
    // The top is open all round, with a pipe under its edge that the mist comes from.
    m.at(0, 0, 0, Math.PI / 8, () => m.round(T.wide, 0, T.rise, 0, T.high, 0, [cloth!, second!], 16));
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
      m.box(T.post * 2, T.rim, 0.06, 0, T.high - T.rim, T.post, second!); m.box(T.post * 2, T.pipe, T.pipe, 0, T.high - T.rim - T.pipe, T.post - 0.1, C.pipe);
      for (let j = 0; j < T.nozzles; j++) m.box(0.07, 0.12, 0.07, ((j + 0.5) / T.nozzles - 0.5) * T.post * 2, T.high - T.rim - T.pipe - 0.1, T.post - 0.1, C.pipe);
    });
    // A tank of free water on a stand with cups beside it, on two sides, so that one of them is in sight from every side.
    for (const side of [1, -1]) m.at(W.beside * side, 0, W.off * side, side > 0 ? 0 : Math.PI, () => {
      m.box(1, W.foot, 0.7, 0, 0, 0, C.foot); m.round(W.r, W.r, W.high, -0.12, W.foot, 0, C.tank, 10); m.round(W.r * 1.08, W.r * 0.6, 0.12, -0.12, W.foot + W.high, 0, C.lid, 10); m.box(0.08, 0.08, 0.14, -0.12, W.foot + 0.14, W.r, C.lid);
      for (const s of [-0.15, 0.1]) m.round(W.cup * 0.8, W.cup, 0.16, 0.36, W.foot, s, C.cup, 6);
    });
  });
}

/** The tents and their mist, as two meshes. What is drawn only changes when what the spots show does. */
export class Cooling {
  readonly tents: Mesh;
  readonly mist: Points;
  readonly spots: readonly CoolSpot[];
  private readonly worn: boolean;
  private readonly own = { uTime: { value: 0 }, uPixels: shared.pixels, uNight: shared.night, uColor: { value: new Color(data.mist.color) } };
  private key = '';
  private states: CoolState[] = [];

  constructor(spots: readonly CoolSpot[], worn: boolean) {
    this.spots = spots; this.worn = worn;
    const f = (v: number): string => v.toFixed(3), { size, fall, drift, power, night } = data.mist;
    this.tents = new Mesh(new BufferGeometry(), material('mixed'));
    this.tents.castShadow = this.tents.receiveShadow = true;
    this.mist = new Points(new BufferGeometry(), new ShaderMaterial({
      uniforms: this.own, transparent: true, depthWrite: false,
      // Each puff comes out at the edge of the top, sinks and drifts away from it a little, grows and is gone. It comes and goes softly.
      vertexShader: `attribute vec4 seed; uniform float uTime, uPixels; varying float vShow;
void main() { float t = fract(uTime / seed.x + seed.y); vec3 p = position + vec3(sin(seed.z) * t * ${f(drift)}, -t * ${f(fall)}, cos(seed.z) * t * ${f(drift)}) + vec3(sin(uTime * .3 + seed.z), 0., cos(uTime * .26 + seed.z)) * .15;
vShow = smoothstep(0., .25, t) * (1. - smoothstep(.45, 1., t)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = ${f(size)} * (.5 + .7 * t) * seed.w * uPixels; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uNight; varying float vShow; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uColor * mix(1., ${f(night)}, uNight), ${f(power)} * vShow * pow(max(0., 1. - r), 1.5));\n#include <colorspace_fragment>\n}`,
    }));
    this.mist.renderOrder = 8;
    this.tents.frustumCulled = this.mist.frustumCulled = false;
    this.mist.visible = false;
  }

  /** Shows the stations of a plan and a day. True when that changed anything. */
  show(now: Stations): boolean {
    const states = this.spots.map((s) => stateOf(s, now)), key = states.join();
    if (key === this.key) return false;
    this.key = key; this.states = states;
    const parts = newParts(), next = random(data.seed), on = this.spots.filter((_, i) => states[i] === 'on'), { drops, life: [short, long] } = data.mist, { wide, high, rim } = data.tent, at: number[] = [], seed: number[] = [];
    this.spots.forEach((s, i) => drawSpot(parts, s, states[i]!, this.worn));
    for (const { x, z } of on) for (let k = 0; k < drops; k++) { const a = (k / drops) * 2 * Math.PI; at.push(x + Math.sin(a) * wide, high - rim / 2, z + Math.cos(a) * wide); seed.push(short! + next() * (long! - short!), next(), a, 0.7 + next() * 0.6); }
    this.tents.geometry.dispose(); this.mist.geometry.dispose();
    this.tents.geometry = kitGeometry(parts);
    this.mist.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('seed', new BufferAttribute(new Float32Array(seed), 4));
    return true;
  }

  /** Moves the mist to a second. There is none with motion off, and none at low. */
  pose(seconds: number, still: boolean, low: boolean): void { this.mist.visible = !still && !low && this.states.includes('on'); this.own.uTime.value = seconds % 10_000; }

  /** What the spot under a point of the ground shows, or null where there is none. */
  at(x: number, z: number, r: number): CoolState | null { const i = this.spots.findIndex((s) => Math.hypot(s.x - x, s.z - z) < r); return i < 0 ? null : this.states[i] ?? null; }
}
