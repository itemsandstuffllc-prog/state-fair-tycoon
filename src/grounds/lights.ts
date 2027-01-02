import { BufferAttribute, BufferGeometry, ShaderMaterial, Vector3 } from 'three';
import type { DataTexture } from 'three';
import { actOn } from '../crowd/performers.ts';
import { DAY } from '../day/settings.ts';
import { lightField } from './ground.ts';
import type { Light } from './ground.ts';
import data from './lights.json';
import { slideOf } from './layout.ts';
import type { Ride } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { shared } from './materials.ts';
import { Model } from './model.ts';
import type { Vec } from './model.ts';
import { cableHeight } from './motion.ts';
import { CABINS, HUB } from './rides.ts';
import { slideHeight, slideAlong } from './features.ts';
import { lengthOf, pointAlong, turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

/**
 * The light strips on the rides: their colour sets, and how slowly they drift. The numbers live in lights.json: times in seconds.
 * And the stage lights: how long before an act they come up and after it go down, in hours of the fair's clock, how bright a lamp is when they are down, their
 * colour, and the pools of light on each kind of stage, in metres from its middle with the audience toward +z.
 */
export const LIGHTS = data;

/** The name of a set of colours. */
export type LightSet = keyof typeof data.sets;
const SETS = Object.keys(data.sets) as LightSet[];

/**
 * The colour of one part of a strip at a second, as red, green and blue from 0 to 1. A strip is counted off in steps. The colours drift
 * along it slowly and its brightness rises and falls in one soft wave, so nothing ever flashes.
 */
export function stripColor(set: LightSet, step: number, seconds: number): [number, number, number] {
  const list = data.sets[set], share = step / data.steps, u = ((((seconds / data.drift + share) % 1) + 1) % 1) * list.length, i = Math.floor(u) % list.length, part = u - Math.floor(u), a = list[i]!, b = list[(i + 1) % list.length]!;
  const light = 1 - data.dip * (0.5 - 0.5 * Math.cos(2 * Math.PI * (seconds / data.wave - share)));
  return [1, 3, 5].map((k) => { const from = parseInt(a.slice(k, k + 2), 16), to = parseInt(b.slice(k, k + 2), 16); return ((from + (to - from) * part) / 255) * light; }) as [number, number, number];
}

const colors = { value: SETS.flatMap(() => Array.from({ length: data.steps }, () => new Vector3(1, 1, 1))) };

/** Sets every strip's colours for a second. */
export function driftLights(seconds: number): void { SETS.forEach((set, k) => { for (let i = 0; i < data.steps; i++) colors.value[k * data.steps + i]!.set(...stripColor(set, i, seconds)); }); }

/** A glowing material for the strips. No real light comes from it. It fades in with the night. */
export function stripMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uColors: colors }, transparent: true, defines: { COUNT: colors.value.length },
    vertexShader: 'uniform vec3 uColors[COUNT]; attribute float slot; varying vec3 vLight; void main() { vLight = uColors[int(slot + .5)]; vec4 at = vec4(position, 1.);\n#ifdef USE_INSTANCING\nat = instanceMatrix * at;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * at; }',
    fragmentShader: 'uniform float uNight; varying vec3 vLight; void main() { gl_FragColor = vec4(vLight, uNight); }',
  });
}

/** Turns a model of strips into geometry. Its colours are marks: a set and a step. */
export function stripGeometry(m: Model): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(m.points), 3));
  g.setAttribute('slot', new BufferAttribute(new Float32Array(m.colors.map((c) => Number(c))), 1));
  return g;
}

const slot = (set: LightSet, step: number): string => String(SETS.indexOf(set) * data.steps + (((Math.round(step) % data.steps) + data.steps) % data.steps));

/** One strip along a line of points, with its colours running along it. Turns is how many times they run through on the way. */
export function strip(m: Model, points: readonly Vec[], set: LightSet, { turns = 1, start = 0, thick = data.thick } = {}): void {
  points.slice(1).forEach((b, i) => m.bar(points[i]!, b, thick, slot(set, start + ((i + 0.5) / (points.length - 1)) * data.steps * turns)));
}

/** Points along a straight line. */
const run = (a: Vec, b: Vec, parts: number): Vec[] => Array.from({ length: parts + 1 }, (_, i): Vec => { const t = i / parts; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; });

/** Points round a circle: lying flat at a height, or upright facing along z. */
const ring = (r: number, level: number, parts: number, upright = false): Vec[] => Array.from({ length: parts + 1 }, (_, i): Vec => { const a = (i / parts) * 2 * Math.PI, c = Math.cos(a) * r, s = Math.sin(a) * r; return upright ? [c, s, level] : [c, level, s]; });

/** The strips on the parts that turn, each round the ride's own middle, like the parts in rides.ts. */
const TURNING: Record<string, (m: Model) => void> = {
  wheel: (m) => {
    const r = CABINS.reach;
    for (const z of [-1.85, 1.85]) {
      strip(m, ring(r, z, 56, true), 'violet', { turns: 2, thick: 0.34 });
      strip(m, ring(r * 0.6, z, 36, true), 'aqua', { turns: 2 });
      for (let k = 0; k < CABINS.count; k++) { const a = (k / CABINS.count) * 2 * Math.PI; strip(m, run([Math.cos(a) * 1.2, Math.sin(a) * 1.2, z], [Math.cos(a) * r, Math.sin(a) * r, z], 7), k % 2 ? 'amber' : 'warm', { start: k * 3 }); }
    }
  },
  carousel: (m) => {
    strip(m, ring(8.45, 5.7, 32), 'violet', { turns: 2, thick: 0.3 });
    strip(m, ring(8.15, 4.55, 32), 'aqua', { turns: 2 });
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * Math.PI; strip(m, run([Math.sin(a) * 8.3, 5.85, Math.cos(a) * 8.3], [Math.sin(a) * 0.5, 9.05, Math.cos(a) * 0.5], 4), k % 2 ? 'amber' : 'warm', { start: k, thick: 0.18 }); }
  },
  swing: (m) => {
    strip(m, ring(6.6, 12.4, 28), 'amber', { turns: 2, thick: 0.3 });
    for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * Math.PI; strip(m, run([Math.sin(a) * 6.4, 12.55, Math.cos(a) * 6.4], [Math.sin(a) * 0.4, 14.4, Math.cos(a) * 0.4], 3), 'warm', { start: k, thick: 0.18 }); }
  },
  spinner: (m) => { for (let k = 0; k < 8; k++) { const t = (k / 8) * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t), y = k % 2 ? 3.4 : 2.2; strip(m, run([s, 3.95, c], [s * 7, y + 0.4, c * 7], 5), k % 2 ? 'aqua' : 'violet', { start: k * 2 }); strip(m, ring(1.5, 0, 8).map(([x, , z]): Vec => [s * 7 + x, y + 0.36, c * 7 + z]), k % 2 ? 'violet' : 'aqua', { start: k * 2, thick: 0.16 }); } },
};

/** The kinds of ride that carry strips on their moving part. */
export const LIT_TURNERS: readonly string[] = Object.keys(TURNING);

/** The strips for the moving part of a kind of ride. */
export function turningLights(kind: string): Model { const m = new Model(); TURNING[kind]?.(m); return m; }

/** The strips on the parts of each ride that stand still. */
const STANDING: Record<string, (m: Model) => void> = {
  wheel: (m) => { for (const z of [-1, 1]) for (const x of [-7, 7]) strip(m, run([x, 0.9, z * 3.6], [0, HUB.wheel, z * 2.4], 14), 'aqua', { turns: 1 }); for (const z of [-4.6, 4.6]) strip(m, run([-8, 0.9, z], [8, 0.9, z], 8), 'violet'); for (const x of [-8.1, 8.1]) strip(m, run([x, 0.9, -4.6], [x, 0.9, 4.6], 5), 'violet'); },
  // The full height of the mast, up all four corners.
  tower: (m) => {
    [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]].forEach(([x, z], k) => strip(m, run([x!, 0.8, z!], [x!, 36, z!], 32), 'rainbow', { turns: 2, start: k * 4, thick: 0.34 }));
    strip(m, ring(6.1, 0.8, 32), 'violet', { turns: 2, thick: 0.34 });
    strip(m, ring(3.4, 34.6, 20), 'aqua', { turns: 2 });
  },
  loop: (m) => { for (const z of [-1.3, 1.3]) strip(m, ring(9.4, z, 44, true).map(([x, y, w]): Vec => [x, y + HUB.loop, w]), z > 0 ? 'violet' : 'aqua', { turns: 2 }); },
  carousel: (m) => strip(m, ring(8.5, 0.6, 28), 'warm', { turns: 2, thick: 0.18 }),
  swing: (m) => strip(m, ring(5.1, 0.7, 20), 'aqua', { turns: 2 }),
  spinner: (m) => strip(m, ring(9.1, 0.8, 28), 'amber', { turns: 2 }),
  funhouse: (m) => { strip(m, [...run([-7.6, 5, 2.75], [7.6, 5, 2.75], 14), ...run([7.6, 8.1, 2.75], [-7.6, 8.1, 2.75], 14), [-7.6, 5, 2.75]], 'amber', { turns: 3 }); for (const x of [-7.1, 7.1]) strip(m, run([x, 0, 2.1], [x, 5, 2.1], 5), 'aqua'); },
  tents: (m) => { for (const x of [-6.6, 0, 6.6]) strip(m, [[x - 2.97, 3.05, -2.97], [x + 2.97, 3.05, -2.97], [x + 2.97, 3.05, 2.97], [x - 2.97, 3.05, 2.97], [x - 2.97, 3.05, -2.97]], 'warm', { thick: 0.18 }); },
};

/** Every strip that stays where it is: the rides' still parts, the giant slide's rails and top, and the chairlift's stations. */
export function standingLights(map: GroundsMap, rides: readonly Ride[]): Model {
  const m = new Model(), slide = slideOf(map), lift = map.landmarks.find((l) => l.line)?.line;
  for (const r of rides) { const kind = r.kind === 'small' ? 'carousel' : r.kind; m.at(r.at[0], 0, r.at[1], r.turn, () => STANDING[kind]?.(m), r.kind === 'small' ? 0.55 : 1); }
  if (slide) m.at(slide.x, 0, slide.z, slide.turn, () => {
    const { width, high, length } = STYLE.slide, back = -length / 2 + 2, top = high + 4.65;
    for (const s of [-1, 1]) {
      const x = s * (width / 2 + 0.15);
      strip(m, Array.from({ length: 31 }, (_, i): Vec => [x, slideHeight(i / 30) + 0.95, slideAlong(i / 30)]), 'aqua', { turns: 2, start: s * 4, thick: 0.32 });
      for (const q of [-2, 2]) strip(m, run([x, 0.3, back + q], [x, top, back + q], 12), 'violet', { turns: 1, thick: 0.3 });
    }
    const w = width / 2 + 0.2;
    strip(m, [[-w, top, back - 2.1], [w, top, back - 2.1], [w, top, back + 2.1], [-w, top, back + 2.1], [-w, top, back - 2.1]], 'amber', { turns: 1 });
  });
  if (lift) [0, lengthOf(lift)].forEach((d, i) => {
    const { at, along } = pointAlong(lift, d), y = cableHeight(d, lengthOf(lift)), out: Point = i ? along : [-along[0], -along[1]];
    m.at(at[0], 0, at[1], turnTo(out), () => {
      strip(m, [...run([-9, 1.4, -5], [-9, 1.4, 7], 6), ...run([-9, 1.4, 7], [9, 1.4, 7], 9), ...run([9, 1.4, 7], [9, 1.4, -12], 9)], 'aqua', { turns: 2 });
      strip(m, ring(STYLE.lift.apart + 0.1, y + 0.45, 20), 'amber', { turns: 1 });
      for (const x of [-9, 9]) strip(m, run([x, 1.4, 7], [x, 6, 7], 4), 'violet');
    });
  });
  return m;
}

/** How far the lights of a stage are up at an hour of the fair's clock, from 0 to 1. They come up just before an act, are full for all of it, and go down after it. The stage is told by its place in the network of ways. */
export function stageLight(place: number, clock: number): number {
  const { lead, tail } = data.stage, now = actOn(place, clock), soon = actOn(place, clock + lead), late = actOn(place, clock - tail);
  if (now) return 1;
  return Math.max(soon ? Math.min(1, soon.since / DAY.secondsPerHour / lead) : 0, late ? Math.min(1, late.left / DAY.secondsPerHour / tail) : 0);
}

/** A stage with lights of its own: its kind, where it stands and which way it looks. */
export interface LitStage { look: string; at: Point; turn: number }

/** The pools of light on a stage, in scene units. A stage of a kind without any gives none. */
export function stagePools({ look, at, turn }: LitStage): Light[] {
  const s = Math.sin(turn), c = Math.cos(turn), spots = (data.stage.spots as Record<string, { x: number; z: number; reach: number; power: number }[]>)[look] ?? [];
  return spots.map(({ x, z, reach, power }) => ({ at: [at[0] + x * c + z * s, at[1] - x * s + z * c], reach, power, color: data.stage.color as unknown as Light['color'] }));
}

/** Light that comes and goes on the picture of the night's lights, which every surface and everybody reads. Only the few dots round a stage are sent anew. */
export class StageLights {
  /** How far the lights of each stage are up. */
  readonly up: number[];
  private readonly picture: DataTexture;
  /** For each stage the dots it lights: where they are in the picture, what they hold without it, and how much its light leaves dark. */
  private readonly dots: { at: number; base: number; dark: number }[][];
  /** True once the graphics card has the whole picture. Until then a part of it would leave the rest black. */
  private sent = false;
  private readonly rows: { start: number; count: number }[][];

  /** Finds the dots of each stage on a picture that lies over grounds of this size. */
  constructor(stages: readonly LitStage[], picture: DataTexture, size: { width: number; height: number }) {
    const { width, height, data: bytes } = picture.image as { width: number; height: number; data: Uint8Array };
    picture.onUpdate = () => { this.sent = true; };
    this.picture = picture; this.up = stages.map(() => 0);
    this.dots = stages.map((stage) => { const own = lightField(stagePools(stage), size, width, height), dots: { at: number; base: number; dark: number }[] = []; own.forEach((v, at) => { if (v > 0 && at % 4 < 3) dots.push({ at, base: bytes[at]!, dark: 1 - v / 255.5 }); }); return dots; });
    this.rows = this.dots.map((dots) => { const rows = new Map<number, [number, number]>(); for (const { at } of dots) { const row = Math.floor(at / 4 / width), from = at - (at % 4), r = rows.get(row); rows.set(row, r ? [Math.min(r[0], from), Math.max(r[1], from + 4)] : [from, from + 4]); } return [...rows.values()].map(([start, end]) => ({ start, count: end - start })); });
  }

  /** Has the whole picture sent again, after something else has been drawn into it. */
  renew(): void { this.sent = false; this.picture.clearUpdateRanges(); this.picture.needsUpdate = true; }

  /** Takes over what else has been drawn into the picture since, and puts the stages that are lit on top again. */
  redraw(): void {
    const bytes = this.picture.image.data as Uint8Array;
    this.dots.forEach((dots, stage) => { for (const d of dots) { d.base = bytes[d.at]!; bytes[d.at] = Math.round(255 - (255 - d.base) * d.dark ** this.up[stage]!); } });
    this.renew();
  }

  /** Sets how far the lights of a stage are up. True when that changed anything. */
  set(stage: number, up: number): boolean {
    if (this.up[stage] === up) return false;
    this.up[stage] = up;
    const bytes = this.picture.image.data as Uint8Array;
    for (const { at, base, dark } of this.dots[stage]!) bytes[at] = Math.round(255 - (255 - base) * dark ** up);
    if (this.sent) for (const { start, count } of this.rows[stage]!) this.picture.addUpdateRange(start, count);
    this.picture.needsUpdate = true;
    return true;
  }
}
