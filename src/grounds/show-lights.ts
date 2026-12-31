import { AddEquation, AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DstColorFactor, LinearSRGBColorSpace, Mesh, OneFactor, Points, ShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor } from 'three';
import type { View } from './camera.ts';
import { SHOW, burstLight, climbLight, fit } from './show.ts';
import type { ClosingShow } from './show.ts';
import { random } from './shapes.ts';

// Draws the closing show. The camera looks down on the grounds from far off, so no fixed place in the sky would be in sight from everywhere. The show hangs in
// the view, as the rain does, and the ground slides by under it. The sparks or the drones are one set of points, and the glow on the ground is one mesh.

type Spot = readonly [number, number];
type Stroke = { color: number; line?: readonly (readonly number[])[]; oval?: readonly number[] };

const { sparks: K, glow: G, burst: B, place: P, drones: D, alive: SLOTS } = SHOW, OVAL = 48, f = (v: number): string => v.toFixed(4);

/** A colour as it is written, since the shaders here give the screen their colours as they are. */
const raw = (hex: string): Color => new Color().setStyle(hex, LinearSRGBColorSpace);

/** How many points the fireworks take, in full or with fewer. */
export const sparkCount = (few: boolean): number => (few ? K.few : K.most) * K.tail * SLOTS + K.climbers * SLOTS;

/** The points of a stroke: those of its line, or some round its oval, which is given as its middle and its two half widths. */
function pathOf({ line, oval }: Stroke): Spot[] {
  if (line) return line.map(([x, y]) => [x!, y!]);
  const [x, y, a, b] = oval as [number, number, number, number];
  return Array.from({ length: OVAL + 1 }, (_, i): Spot => { const t = (i / OVAL) * 2 * Math.PI; return [x + a * Math.sin(t), y + b * Math.cos(t)]; });
}

/** Some places spread evenly over the strokes of a shape, each with its colour. */
function spread(strokes: readonly Stroke[], count: number): [number, number, number][] {
  const bits = strokes.flatMap((s) => { const path = pathOf(s); return path.slice(1).map((b, i) => ({ a: path[i]!, b, color: s.color, long: Math.hypot(b[0] - path[i]![0], b[1] - path[i]![1]) })); });
  const whole = bits.reduce((sum, b) => sum + b.long, 0);
  let k = 0, gone = 0;
  return Array.from({ length: count }, (_, i) => {
    const at = ((i + 0.5) * whole) / count;
    while (k < bits.length - 1 && gone + bits[k]!.long < at) gone += bits[k++]!.long;
    const { a, b, color, long } = bits[k]!, t = (at - gone) / long;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, color];
  });
}

/** The places of every drone, on the ground and in each shape, as across, up and colour. The first half of them make each shape by themselves. In each half they are given out from left to right, so that few cross on the way. */
export function dronePlaces(): [number, number, number][][] {
  const { most, few, ground, size, middle } = D, columns = most / ground.rows, fromLeft = (a: readonly number[], b: readonly number[]): number => a[0]! - b[0]! || a[1]! - b[1]!;
  const halves = (all: [number, number, number][]): [number, number, number][] => [0, 1].flatMap((half) => all.filter((_, i) => i % 2 === half).sort(fromLeft));
  if (few * 2 !== most) throw new Error('the fewer drones have to be half of all');
  const rows = Array.from({ length: most }, (_, i): [number, number, number] => { const row = i % ground.rows, column = Math.floor(i / ground.rows); return [((column / (columns - 1)) * 2 - 1) * (ground.wide / size), (ground.low - middle + (row / (ground.rows - 1)) * ground.deep) / size, SHOW.drones.colors.length - 1]; });
  return [halves(rows), ...D.shapes.map(({ strokes }) => halves(spread(strokes, most)))];
}

/** Directions spread evenly over a ball, so that any first part of them is spread evenly too. */
function directions(count: number): number[][] {
  const next = random(K.seed);
  return Array.from({ length: count }, (_, i) => { const y = 1 - 2 * ((i * 0.7548776662 + 0.5) % 1), a = 2 * Math.PI * ((i * 0.5698402909 + 0.5) % 1), r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a), next()]; });
}

const geometry = (count: number, parts: Record<string, [Float32Array, number]>): BufferGeometry => {
  const g = new BufferGeometry();
  for (const [name, [values, size]] of Object.entries(parts)) g.setAttribute(name, new BufferAttribute(values, size));
  g.setDrawRange(0, count);
  return g;
};
/** The soft round dot that every light of the show is. */
const DOT = 'varying vec3 vLight; void main() { float d = 1. - min(1., length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vLight * d * d, 1.); }', HIDE = 'gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.;';

/** The closing show as it is drawn: the sparks, the drones and the glow on the ground, all left out while there is no show. */
export class ShowLights {
  readonly meshes: readonly (Points | Mesh)[];
  private readonly sparks: Points;
  private readonly drones: Points;
  private readonly glow: Mesh;
  /** Where each burst is and how old, how it looks, and its colour. */
  private readonly bursts = Array.from({ length: SLOTS }, () => new Vector4());
  private readonly looks = Array.from({ length: SLOTS }, () => new Vector4());
  private readonly tints = Array.from({ length: SLOTS }, () => new Color());
  private readonly colors = SHOW.colors.map(raw);
  /** The shape of the screen, its height in dots, and how big the show is drawn. */
  private readonly own = { uBurst: { value: this.bursts }, uLook: { value: this.looks }, uTint: { value: this.tints }, uScreen: { value: new Vector2(1, 1) }, uFit: { value: 1 }, uAcross: { value: new Vector3() }, uLight: { value: 0 }, uAt: { value: new Float32Array(D.shapes.length + 1) }, uColors: { value: D.colors.map(raw) } };

  constructor() {
    const dirs = directions(K.most), points: number[] = [], own: number[] = [];
    // The rockets come first, then the sparks one after another in every burst, so that fewer sparks are a first part of them all.
    for (let s = 0; s < SLOTS; s++) for (let i = 0; i < K.climbers; i++) { points.push(0, 0, 0); own.push(s, i / K.climbers, -1); }
    for (const [x, y, z, w] of dirs) for (let s = 0; s < SLOTS; s++) for (let i = 0; i < K.tail; i++) { points.push(x!, y!, z!); own.push(s, i / K.tail, w!); }
    // A spark lights up only as it leaves the middle, or all of them together would make one bright spot there.
    const common = `uniform vec4 uBurst[${SLOTS}], uLook[${SLOTS}]; uniform vec3 uTint[${SLOTS}]; uniform vec2 uScreen; uniform vec3 uAcross; uniform float uFit;
/** Where a burst opens on the screen, counted from its middle. */
vec2 opens(vec2 b) { return vec2(b.x * uAcross.x, uAcross.y + b.y * uAcross.z); }
`;
    this.sparks = this.points(geometry(sparkCount(false), { position: [new Float32Array(points), 3], own: [new Float32Array(own), 3] }), `${common}attribute vec3 own; varying vec3 vLight;
void main() { int k = int(own.x + .5); vec4 b = uBurst[k], look = uLook[k]; float back = own.y, light = (1. - back) * (1. - back), size = ${f(K.dot)}; vec2 at = opens(b.xy);
if (own.z < 0.) { float a = max(0., b.w - back * ${f(K.climbers * K.climbLag)}) / ${f(B.climb)}, up = 1. - (1. - a) * (1. - a); at.y -= (1. - up) * ${f(P.drop)} * uFit; light *= look.w * ${f(B.trail)}; }
else { float now = max(0., b.w - ${f(B.climb)}), a = max(0., now - back * ${f(K.tail * K.lag)} * (1. + ${f(K.longer)} * now)), open = 1. - exp(-${f(K.open)} * a); vec3 flat_ = vec3(normalize(position.xz + 1e-4), 0.) * vec3(1., .5, 0.) + vec3(position.z, position.x, 0.) * .06;
vec3 way = position * (.82 + .18 * own.z); if (look.y > .5) way = own.z < ${f(K.inner)} ? position * .5 : flat_;
at += (way.xy * open - vec2(0., look.x * a * a / (1. + .25 * a))) * b.z * uFit; light *= look.z * (.7 + .3 * own.z) * smoothstep(0., ${f(K.clear)}, open); size *= 1. - .35 * back; }
if (light < .004) { ${HIDE} return; }
vLight = mix(uTint[k], vec3(1., .96, .88), own.z < 0. ? .5 : .45 * exp(-1.6 * max(0., b.w - ${f(B.climb)}))) * light * ${f(K.power)}; gl_Position = vec4(at.x / uScreen.x * 2., at.y * 2., 0., 1.); gl_PointSize = max(2.2, size * mix(uFit, 1., .25) * uScreen.y); }`);
    const places = dronePlaces(), parts: Record<string, [Float32Array, number]> = Object.fromEntries(places.map((own, i) => [i === 0 ? 'position' : `at${i}`, [new Float32Array(own.flat()), 3]]));
    this.drones = this.points(geometry(D.most, parts), `uniform vec2 uScreen; uniform float uFit, uLight, uAt[${places.length}]; uniform vec3 uColors[${D.colors.length}]; ${places.slice(1).map((_, i) => `attribute vec3 at${i + 1}; `).join('')}varying vec3 vLight;
void main() { if (uLight < .004) { ${HIDE} return; } vec2 at = vec2(0.); vec3 ink = vec3(0.);
${places.map((_, i) => { const p = i === 0 ? 'position' : `at${i}`; return `at += ${p}.xy * uAt[${i}]; ink += uColors[int(${p}.z + .5)] * uAt[${i}];`; }).join('\n')}
at = (at * ${f(D.size)} + vec2(0., ${f(D.middle)})) * uFit; vLight = ink * uLight * ${f(D.power)}; gl_Position = vec4(at.x / uScreen.x * 2., at.y * 2., 0., 1.); gl_PointSize = max(2.6, ${f(D.dot)} * mix(uFit, 1., .25) * uScreen.y); }`);

    const quads = new Float32Array(SLOTS * 12), index: number[] = [];
    for (let s = 0; s < SLOTS; s++) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y], i) => quads.set([x!, y!, s], (s * 4 + i) * 3)); index.push(...[0, 1, 2, 2, 1, 3].map((i) => s * 4 + i)); }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(quads, 3));
    g.setIndex(index);
    // What lies there gets a share more of its own light, so the dark stays dark and nothing turns white.
    this.glow = new Mesh(g, new ShaderMaterial({
      uniforms: this.own, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      vertexShader: `${common}varying vec2 q; varying vec3 vGlow; void main() { int k = int(position.z + .5); q = position.xy; vGlow = uTint[k] * uLook[k].z * ${f(G.power)}; vec2 at = opens(uBurst[k].xy) - vec2(0., ${f(P.drop)} * uFit) + q * vec2(1., ${f(G.flat)}) * ${f(G.wide)} * uFit; gl_Position = uLook[k].z > 0. ? vec4(at.x / uScreen.x * 2., at.y * 2., 0., 1.) : vec4(2., 2., 2., 1.); }`,
      fragmentShader: 'varying vec2 q; varying vec3 vGlow; void main() { float d = max(0., 1. - dot(q, q)); gl_FragColor = vec4(vGlow * d * d, 1.); }',
    }));
    this.meshes = [this.glow, this.sparks, this.drones];
    // The glow lies on everything else, and the lights are in front of it.
    this.meshes.forEach((m, i) => { m.frustumCulled = false; m.visible = false; m.renderOrder = i === 0 ? 10 : 11; });
  }

  private points(g: BufferGeometry, vertexShader: string): Points {
    return new Points(g, new ShaderMaterial({ uniforms: this.own, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, vertexShader, fragmentShader: DOT }));
  }

  /** Takes over the show as it stands, with fewer points when asked. */
  show({ kind, live, light, weights }: ClosingShow, few: boolean): void {
    const fire = kind === 'fireworks', { own } = this;
    this.sparks.visible = this.glow.visible = fire;
    this.drones.visible = kind === 'drones';
    if (fire) {
      this.sparks.geometry.setDrawRange(0, sparkCount(few));
      for (let i = 0; i < SLOTS; i++) {
        const { burst, age } = live[i]!, look = this.looks[i]!;
        if (!burst) { look.set(0, 0, 0, 0); continue; }
        const { ring, droop } = SHOW.kinds[burst.kind]!;
        // Across and up are turned into places on the screen when it is drawn.
        this.bursts[i]!.set(burst.x, burst.y, burst.size, age);
        look.set(droop, ring, burstLight(age), climbLight(age));
        this.tints[i]!.copy(this.colors[burst.color]!);
      }
    } else if (kind) { this.drones.geometry.setDrawRange(0, few ? D.few : D.most); own.uLight.value = light; own.uAt.value.set(weights); }
  }

  /** Fits the show to a view and a screen, whose height is given in dots too. */
  place(view: View, aspect: number, dots: number): void {
    const { own } = this, size = fit(view.height, aspect), near = Math.min(1, SHOW.far.from / view.height);
    own.uScreen.value.set(aspect, dots);
    own.uFit.value = size;
    own.uAcross.value.set(P.wide * aspect * near, P.low * size, (P.high - P.low) * size);
  }

  /** Gives back what the graphics card holds. */
  dispose(): void { for (const m of this.meshes) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); } }
}
