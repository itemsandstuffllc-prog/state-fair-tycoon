import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, LinearSRGBColorSpace, Points, ShaderMaterial, Vector2, Vector4 } from 'three';
import { EFFECTS } from './effects.ts';
import type { Copy } from './layout.ts';
import type { Point } from './map.ts';
import { shared } from './materials.ts';
import { lengthOf, pointAlong, random } from './shapes.ts';
import { foodSpot } from './fronts.ts';
import { standLook } from './stands.ts';
import type { Grade } from './stands.ts';
import { STANDS } from './style.ts';

// Smoke and steam over the food stands that serve, dust at the feet of people on dry dirt, and confetti over the parade as it goes down the food street. Who serves,
// who walks where and when the parade passes is told by the page, which has it from the simulation. All of it is one set of points, moved on the graphics card.

const P = EFFECTS.particles, { dust: D, confetti: C } = P, f = (v: number): string => v.toFixed(4);
const KINDS = ['grill', 'fryer', 'steam'] as const, DUST = 3, CONFETTI = 4;

/** What rises over a stand: the smoke of a grill, the thinner one of a fryer, or steam. */
export type Plume = (typeof KINDS)[number];

/** What a food sends up as it is made, or null for one that nobody cooks, such as a drink. */
export const plumeOf = (food: string): Plume | null => (P.cooks as Record<string, Plume>)[food] ?? null;

/** Where a stand's smoke comes out: over its roof, off to the side of its large food. Of the four ways in which it rises beside the food at all turns of the camera, it is the one with the most roof, and rather downwind, so that it does not blow over the food. A way that ends too near the food is only taken when there is no other. */
export function ventOf({ x, z, turn, scale = 1 }: Copy, index: number, grade: Grade): [number, number, number] {
  const look = standLook(index, grade), { at: [fx, , fz], edge: [x0, x1, z0, z1] } = foodSpot(look), { roof } = (STANDS.types as unknown as Record<string, { roof?: number }>)[look.type]!, { up, angle, reach, least, wind, pull } = P.vent, k = STANDS.scale * scale, s = Math.sin(turn), c = Math.cos(turn);
  const all = [0, 1, 2, 3].map((q) => { const a = (angle * Math.PI) / 180 + (q * Math.PI) / 2, e = Math.sin(a), n = Math.cos(a), u = e * c - n * s, v = e * s + n * c, far = Math.min((u > 0 ? x1 - fx : x0 - fx) / u, (v > 0 ? z1 - fz : z0 - fz) / v) * reach; return { u, v, far, worth: far * (1 + pull * (e * wind[0]! + n * wind[1]!)) }; }), long = all.filter((w) => w.far * k >= least), { u, v, far } = (long.length ? long : all).reduce((a, b) => (b.worth > a.worth ? b : a)), px = (fx + u * far) * k, pz = (fz + v * far) * k;
  return [x + px * c + pz * s, (roof ?? STANDS.types.trailer.roof) * k + up, z - px * s + pz * c];
}

/** Whether the ground at a place is bare dirt, by the picture of its wear: lawn that feet have worn through, or dirt over the paving. */
export function isDirt(wear: { data: Uint8Array; width: number; height: number }, x: number, z: number): boolean {
  const u = Math.floor(x + wear.width / 2), v = Math.floor(z + wear.height / 2);
  if (u < 0 || v < 0 || u >= wear.width || v >= wear.height) return false;
  const i = (v * wear.width + u) * 4;
  return wear.data[i + 1]! > 255 * (wear.data[i]! < 128 ? D.bare : D.overPaving);
}

/** Whether dust can rise: no rain, and nothing wet any more. */
export const dusty = (rain: number, wet: number): boolean => rain === 0 && wet === 0;

/** How much confetti is in the air at a share of the parade's hour, from 0 to 1. It starts and ends softly. */
export const confettiAt = (share: number | null): number => (share === null ? 0 : Math.min(1, share / C.ease, (1 - share) / C.ease));

/** The smoke, the steam, the dust and the confetti as one mesh. */
export class Particles {
  readonly mesh: Points;
  private readonly next = random(P.seed);
  private readonly stands: number;
  private readonly own = { uTime: { value: 0 }, uNight: shared.night, uPixels: shared.pixels, uNoise: shared.noise, uParty: { value: 0 }, uStreet: { value: new Vector4(0, 0, 0, 1) }, uOver: { value: new Vector2() }, uMany: { value: 1 } };
  /** The next place in the ring of dust, and how many puffs rise now. */
  private puff = 0;
  private owed = 0;
  private alive = -Infinity;
  private cooking = false;

  /** Makes room for the smoke of a number of stands, and lays the confetti over a street. */
  constructor(stands: number, street: readonly Point[]) {
    const most = Math.max(...KINDS.map((k) => P.plumes[k].each)), n = stands * most + D.most + C.count, place = new Float32Array(n * 3), seed = new Float32Array(n * 4), kind = new Float32Array(n * 2).fill(-1), g = new BufferGeometry(), long = lengthOf(street);
    this.stands = stands * most;
    const [a0, a1] = street[0]!, b0 = street.at(-1)!;
    if (long > 0) this.own.uStreet.value.set(a0, a1, (b0[0] - a0) / long, (b0[1] - a1) / long);
    for (let i = 0; i < n * 4; i++) seed[i] = this.next();
    for (let i = 0; i < C.count; i++) {
      const at = n - C.count + i, { at: [x, z], along: [a, b] } = pointAlong(street, this.next() * long), off = (this.next() * 2 - 1) * C.wide;
      place.set([x - b * off, 0, z + a * off], at * 3); kind[at * 2] = CONFETTI;
    }
    g.setAttribute('position', new BufferAttribute(place, 3).setUsage(DynamicDrawUsage)); g.setAttribute('seed', new BufferAttribute(seed, 4)); g.setAttribute('kind', new BufferAttribute(kind, 2).setUsage(DynamicDrawUsage));
    const raw = (hex: string): string => { const c = new Color().setStyle(hex, LinearSRGBColorSpace); return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`; }, HIDE = '{ gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }';
    this.mesh = new Points(g, new ShaderMaterial({
      uniforms: this.own, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 seed; attribute vec2 kind; uniform float uTime, uNight, uPixels, uParty, uMany; uniform vec4 uStreet; uniform vec2 uOver; varying vec4 vInk; varying vec2 vOwn;
void main() { int k = int(kind.x + .5); if (kind.x < -.5 || seed.w > uMany) ${HIDE} vec3 at = position, ink; float wide, power; vOwn = vec2(k == ${CONFETTI} ? 1. : 0., seed.y);
if (k < ${DUST}) { ${KINDS.map((name, i) => { const q = P.plumes[name]; return `${i ? 'else ' : ''}if (k == ${i}) { float t = fract(uTime / ${f(q.lasts)} * (.8 + .4 * seed.y) + seed.x); at += vec3(${f(q.drift)} * t * t + (seed.z - .5) * .5 + sin(uTime * .7 + seed.x * 40.) * .25 * t, ${f(q.rise)} * t, ${f(q.drift * 0.4)} * t * t + (seed.y - .5) * .5); wide = mix(${f(q.from)}, ${f(q.to)}, sqrt(t)); power = ${f(q.power)} * smoothstep(0., .12, t) * (1. - t * t); ink = ${raw(q.color)}; }`; }).join('\n')} }
else if (k == ${DUST}) { float t = (uTime - kind.y) / ${f(D.lasts)}; if (t < 0. || t >= 1.) ${HIDE} at += vec3((seed.x - .5) * t, .1 + ${f(D.rise)} * sqrt(t), (seed.z - .5) * t); wide = mix(${f(D.from)}, ${f(D.to)}, sqrt(t)); power = ${f(D.power)} * (1. - t); ink = ${raw(D.color)}; }
else { float on = dot(at.xz - uStreet.xy, uStreet.zw), here = uParty * smoothstep(uOver.x - ${f(C.edge)}, uOver.x, on) * smoothstep(uOver.y + ${f(C.edge)}, uOver.y, on); if (here <= 0.) ${HIDE} float t = fract(uTime / ${f(C.lasts)} * (.75 + .5 * seed.y) + seed.x); at += vec3(sin(uTime * 1.1 + seed.z * 50.) * ${f(C.sway)}, ${f(C.high)} * (1. - t), cos(uTime * .9 + seed.y * 50.) * ${f(C.sway)}); wide = ${f(C.size)} * (.55 + .45 * abs(sin(uTime * 2. + seed.z * 30.))); power = ${f(C.power)} * here * smoothstep(0., .1, t) * smoothstep(1., .94, t);
int c = int(seed.z * ${f(C.colors.length - 0.001)}); ink = ${C.colors.slice(0, -1).map((c, i) => `c == ${i} ? ${raw(c)} : `).join('')}${raw(C.colors.at(-1)!)}; }
gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); vInk = vec4(ink * mix(vec3(1.), vec3(1.12, .98, .8) * ${f(P.night)}, min(1., uNight * 1.6)), power * (k < ${DUST} ? mix(1., ${f(P.thin)}, min(1., uNight * 1.6)) : 1.)); gl_PointSize = clamp(wide * uPixels, k == ${CONFETTI} ? 1.6 : 1., 220.); }`,
      // Smoke has the soft noise in it, so that it is no row of plain dots. Confetti is small squares.
      fragmentShader: 'uniform sampler2D uNoise; varying vec4 vInk; varying vec2 vOwn; void main() { vec2 q = gl_PointCoord - .5; float a = vInk.a; if (vOwn.x < .5) { float d = 1. - min(1., length(q) * 2.); a *= d * d * (3. - 2. * d) * (.45 + 1.1 * smoothstep(.3, .75, texture2D(uNoise, q * .22 + vOwn.y * vec2(7.3, 3.1)).r)); a = min(a, .72); } gl_FragColor = vec4(vInk.rgb * (vOwn.x < .5 ? 1. - .34 * smoothstep(-.25, .4, q.y + q.x * .4) : 1.), a); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.mesh.renderOrder = 8;
  }

  /** Says which stands have something on the fire, by where it comes out and what it is. Nobody else has any smoke. */
  cook(list: readonly { at: readonly [number, number, number]; plume: Plume }[]): void {
    const { position, kind } = this.mesh.geometry.attributes as Record<string, BufferAttribute>;
    let i = 0;
    for (const { at, plume } of list) for (let k = 0; k < P.plumes[plume].each; k++, i++) { position!.setXYZ(i, ...(at as [number, number, number])); kind!.setX(i, KINDS.indexOf(plume)); }
    this.cooking = i > 0;
    for (; i < this.stands; i++) kind!.setX(i, -1);
    position!.addUpdateRange(0, this.stands * 3); kind!.addUpdateRange(0, this.stands * 2);
    position!.needsUpdate = kind!.needsUpdate = true;
  }

  /** Sets how much confetti is in the air, from 0 to 1, and over which piece of the street: from the tail of the parade to its head, in metres along it. */
  party(much: number, tail = 0, head = 0): void { this.own.uParty.value = much; this.own.uOver.value.set(tail, head); }

  /** Lets dust rise at the feet of some of those who walk, for a while of so many seconds. */
  tread(figures: { pose: Float32Array; speed: Float32Array; count: number }, wear: { data: Uint8Array; width: number; height: number }, now: number, passed: number): void {
    const { position, kind } = this.mesh.geometry.attributes as Record<string, BufferAttribute>;
    this.owed = Math.min(40, this.owed + figures.count * passed * D.rate);
    for (; this.owed >= 1; this.owed--) {
      const who = Math.floor(this.next() * figures.count), x = figures.pose[who * 4]!, z = figures.pose[who * 4 + 1]!;
      if (figures.speed[who]! < D.slowest || !isDirt(wear, x, z)) continue;
      const i = this.stands + this.puff;
      this.puff = (this.puff + 1) % D.most;
      position!.setXYZ(i, x, 0, z); kind!.setXY(i, DUST, now);
      position!.addUpdateRange(i * 3, 3); kind!.addUpdateRange(i * 2, 2);
      position!.needsUpdate = kind!.needsUpdate = true;
      this.alive = now;
    }
  }

  /** Brings everything to a second of the page, with this share of it all, from 0 to 1. It is left out while there is nothing to see. */
  show(seconds: number, much: number): void {
    this.own.uTime.value = seconds; this.own.uMany.value = much;
    this.mesh.visible = much > 0 && (this.cooking || this.own.uParty.value > 0 || (seconds >= this.alive && seconds - this.alive < D.lasts));
  }
}
