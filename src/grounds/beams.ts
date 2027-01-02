import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, LinearSRGBColorSpace, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { Light } from '../day/light.ts';
import { EFFECTS } from './effects.ts';
import type { Copy } from './layout.ts';
import { stagePools } from './lights.ts';
import type { LitStage } from './lights.ts';
import type { Point } from './map.ts';
import { shared } from './materials.ts';
import { random } from './shapes.ts';

// Light that shows in the air: a soft cone under every lamp after dark, shafts through the trees while the sun stands low, and beams on a stage while an act is
// on. Each is one flat piece that turns toward the camera, and all of them are one draw call. They are still, so nothing flickers.

const B = EFFECTS.beams, LAMP = 0, SUN = 1, STAGE = 2, f = (v: number): string => v.toFixed(4);
type Spot = readonly [number, number, number];

/** One beam: what it belongs to, where it starts and ends, how wide it is at both, and for a stage its place in the list. A shaft of the sun has no end of its own: that follows the sun. */
export interface Beam { kind: number; from: Spot; to: Spot; wide: readonly [number, number]; of: number }

/** The cones under the lamps that are lit. */
export const lampBeams = (lamps: readonly Point[], high: number): Beam[] => lamps.map(([x, z]) => ({ kind: LAMP, from: [x, high, z], to: [x, 0, z], wide: [B.lamp.from, B.lamp.to], of: 0 }));

/** The shafts of the sun, some for each tree, which start in its crown. */
export function treeBeams(trees: readonly Copy[]): Beam[] {
  const next = random(EFFECTS.particles.seed + 1), { each, from, to } = B.sun;
  return trees.flatMap((t) => { const k = t.scale ?? 1; return Array.from({ length: each }, (): Beam => { const at: Spot = [t.x + (next() - 0.5) * 3.4 * k, (t.y ?? 0) + (3.2 + next() * 2) * k * (t.tall ?? 1), t.z + (next() - 0.5) * 3.4 * k]; return { kind: SUN, from: at, to: at, wide: [from * k, to * k * (0.6 + 0.8 * next())], of: 0 }; }); });
}

/** The beams of the stages: two to each pool of light on the floor, from in front of the stage and above it. */
export function stageBeams(stages: readonly LitStage[]): Beam[] {
  const { high, out, apart, from, to } = B.stage;
  return stages.flatMap((stage, of) => { const s = Math.sin(stage.turn), c = Math.cos(stage.turn); return stagePools(stage).flatMap(({ at: [x, z] }) => [-1, 1].map((side): Beam => ({ kind: STAGE, from: [x + side * apart * c + out * s, high, z - side * apart * s + out * c], to: [x, 1, z], wide: [from, to], of }))); });
}

/** How strong the shafts of the sun are in a light, from 0 to 1: only by day, while the sun stands low and no cloud is before it. */
export function lowSun({ night, from: [, up], shadow }: Light): number {
  const [least, most] = B.sun.low as [number, number], t = Math.min(1, Math.max(0, (most - up) / (most - least)));
  return (1 - night) ** 3 * t * t * (3 - 2 * t) * shadow * shadow;
}

/** All the beams as one mesh. */
export class Beams {
  readonly mesh: Mesh;
  private beams: readonly Beam[];
  private readonly ups: number[];
  private readonly own;

  /** Takes the beams of the lamps, the trees and a number of stages. */
  constructor(beams: readonly Beam[], stages: number) {
    const raw = (hex: string): Color => new Color().setStyle(hex, LinearSRGBColorSpace);
    this.beams = beams;
    this.ups = Array<number>(Math.max(1, stages)).fill(0);
    this.own = { uNight: shared.night, uWet: shared.wet, uLow: { value: 0 }, uFrom: { value: new Vector3(0, 1, 0) }, uSun: { value: new Color() }, uLamp: { value: raw(B.lamp.color) }, uStage: { value: raw(B.stage.color) }, uUp: { value: this.ups } };
    this.mesh = new Mesh(this.geometry(), new ShaderMaterial({
      uniforms: this.own, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      // The fourth number of a corner is how far along the beam it is, and the sign says on which side.
      vertexShader: `attribute vec3 to; attribute vec4 own; uniform float uNight, uWet, uLow, uUp[${this.ups.length}]; uniform vec3 uFrom, uSun, uLamp, uStage; varying vec3 vLight; varying vec2 vAcross; varying float vAlong;
void main() { int kind = int(own.x + .5); float t = abs(own.w) - 1., power = 0.; vec3 end = to;
if (kind == ${LAMP}) { power = uNight * ${f(B.lamp.power)} * (1. + ${f(B.wet)} * uWet); vLight = uLamp; }
else if (kind == ${SUN}) { power = uLow * ${f(B.sun.power)}; vLight = uSun; end = position - uFrom * min(${f(B.sun.long)}, position.y / max(.05, uFrom.y)); }
else { power = uUp[int(own.y + .5)] * max(.35, uNight) * ${f(B.stage.power)}; vLight = uStage; }
if (power < .003) { gl_Position = vec4(2., 2., 2., 1.); return; }
vec3 look = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), side = normalize(cross(end - position, look)); float half_ = own.z; vec3 at = mix(position, end, t) + side * sign(own.w) * half_;
vLight *= power; vAcross = vec2(sign(own.w) * half_, half_); vAlong = t; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`,
      fragmentShader: 'varying vec3 vLight; varying vec2 vAcross; varying float vAlong; void main() { float u = vAcross.x / vAcross.y, edge = 1. - u * u; gl_FragColor = vec4(vLight * edge * edge * smoothstep(0., .08, vAlong) * (1. - .75 * vAlong) * smoothstep(1., .8, vAlong), 1.); }',
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }

  private geometry(): BufferGeometry {
    const n = this.beams.length, from = new Float32Array(n * 12), to = new Float32Array(n * 12), own = new Float32Array(n * 16), faces = new Uint32Array(n * 6), g = new BufferGeometry();
    this.beams.forEach((b, i) => {
      [-1, 1, -2, 2].forEach((corner, k) => { const at = i * 4 + k; from.set(b.from, at * 3); to.set(b.to, at * 3); own.set([b.kind, b.of, b.wide[k > 1 ? 1 : 0]!, corner], at * 4); });
      faces.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
    });
    g.setAttribute('position', new BufferAttribute(from, 3)); g.setAttribute('to', new BufferAttribute(to, 3)); g.setAttribute('own', new BufferAttribute(own, 4)); g.setIndex(new BufferAttribute(faces, 1));
    return g;
  }

  /** Puts in more beams, for what comes later. */
  add(more: readonly Beam[]): void { this.beams = [...this.beams, ...more]; this.mesh.geometry.dispose(); this.mesh.geometry = this.geometry(); }

  /** Takes over a light: where the sun stands, its colour and how low it is. */
  light(light: Light): void { this.own.uLow.value = lowSun(light); this.own.uFrom.value.set(...light.from); this.own.uSun.value.setRGB(...light.sun, LinearSRGBColorSpace); }

  /** Sets how far the lights of a stage are up. */
  stage(k: number, up: number): void { this.ups[k] = up; }
}
