import { BufferAttribute, Mesh, MeshDepthMaterial, RGBADepthPacking } from 'three';
import type { BufferGeometry, MeshLambertMaterial } from 'three';
import type { View } from './camera.ts';
import { spotTurn } from './features.ts';
import type { GroundsMap, Point } from './map.ts';
import { geometryOf, material } from './materials.ts';
import type { Model } from './model.ts';
import { LIGHTS } from './lights.ts';
import data from './roofs.json';

// The roofs of the outdoor stages. They hide the performers from many sides, so the roof of the stage that a close view is on goes mostly see-through, and
// comes back when the view goes up or moves off. All roofs are one mesh, and every corner carries which stage it belongs to.

/**
 * When and how a stage roof fades. A roof opens when the narrow side of the screen shows no more than `open` metres and closes again past `shut`. The view is on a
 * stage when its middle is within `near` metres of it plus a `part` of what the narrow side shows, and stays on it for a little longer, by `hold`. The fade takes
 * `seconds`, and `least` of the roof stays to be seen. Markers within `clear` metres of the stage shrink away with it. At a kind of stage in `lift` the marker rises by so many metres while an act is on, since it would cover the performers. What `trees` holds is for stage-trees.ts.
 */
export const ROOFS = data;

/** Put behind a colour of a cover, this makes it a stage light: it stays when the roof fades, and at night it glows while the lights of its stage are up. */
export const LIT = 'fe';

/** A stage with a roof of its own: its name on the map, where it is, its kind, and which way it looks if it is not a building. */
export interface RoofedStage { id: string; at: Point; look: string; turn: number }

/** The stages that stand outdoors under a roof of their own. */
export const roofedStages = (map: GroundsMap): RoofedStage[] => map.stages.filter((s) => ['gazebo', 'amphitheater', 'timber-stage'].includes(s.look ?? '') || map.buildings.some((b) => b.id === s.building && b.kind === 'stage')).map((s) => ({ id: s.id, at: s.at, look: s.look ?? 'stage', turn: s.building ? 0 : spotTurn(map, s) }));

/** The stage nearest to a spot, by its place in the list. */
export function stageOf(stages: readonly RoofedStage[], x: number, z: number): number { let best = 0; stages.forEach((s, k) => { if (Math.hypot(s.at[0] - x, s.at[1] - z) < Math.hypot(stages[best]!.at[0] - x, stages[best]!.at[1] - z)) best = k; }); return best; }

/** The stage that a view is close to and on, by its place in the list, or -1. Was is the one it was on before, which it leaves a little later than it came. */
export function stageOn(stages: readonly RoofedStage[], { x, z, height }: View, aspect: number, was: number): number {
  if (stages.length === 0) return -1;
  const k = stageOf(stages, x, z), [a, b] = stages[k]!.at, same = k === was, shows = height * Math.min(1, aspect);
  return shows <= (same ? data.shut : data.open) && Math.hypot(a - x, b - z) <= (data.near + shows * data.part) * (same ? data.hold : 1) ? k : -1;
}

/** How far a roof has faded after some seconds more, from 0 for solid to 1. */
export function fadeStep(faded: number, on: boolean, seconds: number): number { const by = seconds / data.seconds; return on ? Math.min(1, faded + by) : Math.max(0, faded - by); }

/** How much of a roof, or of a tree with a least of its own, shows when it has faded this far. */
export const showOf = (faded: number, least = data.least): number => 1 - (1 - least) * faded * faded * (3 - 2 * faded);

/** The size of a marker at a spot, from 1 to 0, when the roofs have faded this far. */
export function markerSize(stages: readonly RoofedStage[], faded: readonly number[], [x, z]: Point): number { return stages.reduce((size, { at }, k) => (Math.hypot(at[0] - x, at[1] - z) <= data.clear ? Math.min(size, 1 - faded[k]! * faded[k]! * (3 - 2 * faded[k]!)) : size), 1); }

/** How far the marker at a spot is raised, in metres, when the lights of the stages are up this far: from 0 to the whole lift of the kind of stage that stands on that very spot. */
export function markerLift(stages: readonly RoofedStage[], up: readonly number[], [x, z]: Point): number { return stages.reduce((lift, { at, look }, k) => (Math.hypot(at[0] - x, at[1] - z) < 1 ? lift + (((data.lift as Record<string, number>)[look] ?? 0) * up[k]! * up[k]! * (3 - 2 * up[k]!)) : lift), 0); }

/** Where the marker at a spot stands when the lights of the stages are up this far: it steps ahead over the audience, by so many metres for the kind of stage that stands on that very spot. */
export function markerSpot(stages: readonly RoofedStage[], up: readonly number[], [x, z]: Point): Point {
  const k = stages.findIndex(({ at }) => Math.hypot(at[0] - x, at[1] - z) < 1), s = stages[k], by = s ? ((data.ahead as Record<string, number>)[s.look] ?? 0) * up[k]! * up[k]! * (3 - 2 * up[k]!) : 0;
  return by ? [x + Math.sin(s!.turn) * by, z + Math.cos(s!.turn) * by] : [x, z];
}

/** A material of the grounds of which only a part shows, told corner by corner: each belongs to one of so many things, by its `stage`, and show says how much of that one is seen. */
export function faint(kind: 'solid' | 'leaf', many: number, show: { value: number[] }): MeshLambertMaterial {
  const m = material(kind, kind === 'solid' ? { wet: true, paint: 'still' } : {}), plain = m.onBeforeCompile;
  m.transparent = true;
  m.onBeforeCompile = (shader, renderer) => {
    plain.call(m, shader, renderer);
    shader.uniforms.uShow = show;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute float stage; uniform float uShow[${many}]; varying float vShow;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvShow = uShow[int(stage + .5)];');
    // Lamps on the ground and on the stage light what is under a roof, not the roof itself.
    if (kind === 'solid') shader.fragmentShader = shader.fragmentShader.replace('smoothstep(16., 1., vWorld.y)', `smoothstep(${data.lit.toFixed(1)}, 1., vWorld.y)`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShow;').replace('#include <opaque_fragment>', 'diffuseColor.a = vShow;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `faint-${kind}-${many}`;
  return m;
}

/** The roofs of all stages in one draw call, and the stage lights that go up and down in another. */
export class StageRoofs {
  readonly meshes: readonly Mesh[];
  /** How far each roof has faded, from 0 for solid to 1. */
  readonly faded: number[];
  /** Which roofs throw a shadow, as a word that changes when one of them does. */
  shadows: string;
  private readonly stages: readonly RoofedStage[];
  private readonly show: { value: number[] };
  private readonly casts: { value: number[] };
  /** How far the lights of each stage are up. */
  private readonly up: { value: number[] };
  /** The stage that the view is on, or -1. */
  on = -1;

  /** Takes the roofs as they were drawn with everything else, in scene units. */
  constructor(stages: readonly RoofedStage[], roofs: Model) {
    const n = Math.max(1, stages.length);
    this.stages = stages; this.faded = stages.map(() => 0); this.shadows = '';
    this.show = { value: Array<number>(n).fill(1) }; this.casts = { value: Array<number>(n).fill(1) }; this.up = { value: Array<number>(n).fill(0) };
    const roof = new Mesh(this.shape(roofs, false), faint('solid', n, this.show)), lamps = new Mesh(this.shape(roofs, true), this.lamp(n));
    roof.castShadow = true;
    roof.customDepthMaterial = this.shade(n);
    this.meshes = [roof, lamps];
    for (const m of this.meshes) { m.receiveShadow = true; m.frustumCulled = false; }
    this.settle();
  }

  /** The roofs, or their lamps, with the stage that each corner belongs to. */
  private shape({ points, colors }: Model, lit: boolean): BufferGeometry {
    const own: number[] = [], paint: string[] = [], of: number[] = [];
    for (let i = 0; i < colors.length; i += 3) {
      if ((colors[i]!.length === 9) !== lit) continue;
      const p = points.slice(i * 3, i * 3 + 9), k = stageOf(this.stages, (p[0]! + p[3]! + p[6]!) / 3, (p[2]! + p[5]! + p[8]!) / 3);
      own.push(...p); paint.push(...colors.slice(i, i + 3).map((c) => c.slice(0, 7))); of.push(k, k, k);
    }
    const g = geometryOf([{ points: own, colors: paint }]);
    g.setAttribute('stage', new BufferAttribute(new Float32Array(of), 1));
    return g;
  }

  /** The glowing material for stage lights. At night they are dark but for a glimmer until the lights of their stage come up. */
  private lamp(n: number): MeshLambertMaterial {
    const m = material('glow'), plain = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      plain.call(m, shader, renderer);
      shader.uniforms.uUp = this.up;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute float stage; uniform float uUp[${n}]; varying float vUp;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = uUp[int(stage + .5)];');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <opaque_fragment>', `outgoingLight *= mix(1., mix(${LIGHTS.stage.dark.toFixed(3)}, 1., vUp), uNight);\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `stage-lamps-${n}`;
    return m;
  }

  /** What draws the roofs into the picture of the shadows. One that has faded is folded up into a point there. */
  private shade(n: number): MeshDepthMaterial {
    const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uCasts = this.casts;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute float stage; uniform float uCasts[${n}];`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= uCasts[int(stage + .5)];');
    };
    m.customProgramCacheKey = () => `stage-roofs-shade-${n}`;
    return m;
  }

  /** Lets some seconds go by with the view where it is. True while a roof is on its way. */
  watch(view: View, aspect: number, seconds: number): boolean {
    this.on = stageOn(this.stages, view, aspect, this.on);
    let moved = false;
    this.faded.forEach((f, k) => { const next = fadeStep(f, k === this.on, seconds); if (next !== f) { this.faded[k] = next; moved = true; } });
    if (moved) this.settle();
    return moved;
  }

  /** Tells the graphics card how far the roofs have faded. */
  private settle(): void {
    this.faded.forEach((f, k) => { this.show.value[k] = showOf(f); this.casts.value[k] = f > 0.5 ? 0 : 1; });
    this.shadows = this.casts.value.join();
    // Solid roofs come before every other thing that is see-through, as solid things do. A fading one comes after the shades of people, which lie under it.
    this.meshes[0]!.renderOrder = this.faded.some((f) => f > 0) ? 1 : -1;
  }

  /** Sets how far the lights of a stage are up. */
  setLights(stage: number, up: number): void { this.up.value[stage] = up; }

  /** How far a marker at a spot is raised now. */
  liftAt(at: Point): number { return markerLift(this.stages, this.up.value, at); }

  /** Where the marker of a spot stands now. */
  spotFor(at: Point): Point { return markerSpot(this.stages, this.up.value, at); }

  /** The size of a marker at a spot now. */
  markerAt(at: Point): number { return markerSize(this.stages, this.faded, at); }
}
