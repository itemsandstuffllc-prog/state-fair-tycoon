import { BufferAttribute, BufferGeometry, Color, Mesh } from 'three';
import { headingOf } from './camera.ts';
import type { CameraSettings } from './camera.ts';
import { COPIES } from './features.ts';
import type { Copy } from './layout.ts';
import { geometryOf, rounded } from './materials.ts';
import { ROOFS, faint, fadeStep, showOf } from './roofs.ts';
import type { RoofedStage } from './roofs.ts';

// The trees that stand between the view and an open stage. They fade with its roof to a ghost of a tree, and come back with it. All other trees, and these too
// as long as they are whole, are the page's own copies. While one is on its way or faded it is drawn here instead, so nothing changes from further off.

const { trees: T } = ROOFS;

/** The two kinds of tree. */
export type TreeKind = keyof typeof T.crowns;
/** A tree that can come in the way of a stage: its kind and its place in the list of its kind, and the stage. */
export interface StageTree { kind: TreeKind; index: number; tree: Copy; stage: number }

/**
 * True when a tree covers some of a stage or its audience for a camera that stands in a direction and looks down by so many degrees. The page's camera sees
 * everything along the same slope, so this is the same wherever the view is. The ground to keep clear is a circle round the stage, or a little ahead of it, which is an oval on the
 * screen, and the crown is a ball.
 */
export function inTheWay(kind: TreeKind, tree: Copy, stage: RoofedStage, heading: number, pitch: number): boolean {
  const { mid, wide } = T.crowns[kind], size = tree.scale ?? 1, slope = (pitch * Math.PI) / 180, s = Math.sin(heading), c = Math.cos(heading), ahead = (T.ahead as Record<string, number>)[stage.look] ?? 0, dx = tree.x - stage.at[0] - Math.sin(stage.turn) * ahead, dz = tree.z - stage.at[1] - Math.cos(stage.turn) * ahead;
  const right = dx * c - dz * s, up = mid * size * (tree.tall ?? 1) * Math.cos(slope) - (dx * s + dz * c) * Math.sin(slope), around = (T.around as Record<string, number>)[stage.look] ?? 0;
  return Math.hypot(right / (around + wide * size), up / (around * Math.sin(slope) + wide * size)) < 1;
}

/** Every tree that is in the way of a stage from one of the four sides or more. */
export function treesInTheWay(stages: readonly RoofedStage[], trees: Readonly<Record<TreeKind, readonly Copy[]>>, s: CameraSettings): StageTree[] {
  return stages.flatMap((stage, k) => (['oak', 'pine'] as const).flatMap((kind) => trees[kind].flatMap((tree, index): StageTree[] => ([0, 1, 2, 3].some((turn) => inTheWay(kind, tree, stage, headingOf({ x: 0, z: 0, height: 0, turn }, s), s.pitch)) ? [{ kind, index, tree, stage: k }] : []))));
}

/** The trees round the stages while they fade, in one draw call, and in none while all are whole. */
export class StageTrees {
  readonly mesh: Mesh;
  readonly trees: readonly StageTree[];
  /** How far each tree has faded, from 0 for whole to 1. */
  readonly faded: number[];
  private readonly stages: readonly RoofedStage[];
  private readonly camera: CameraSettings;
  private readonly show: { value: number[] };

  /** Picks the trees out of all of the grounds. */
  constructor(stages: readonly RoofedStage[], trees: Readonly<Record<TreeKind, readonly Copy[]>>, camera: CameraSettings) {
    this.stages = stages; this.camera = camera;
    this.trees = treesInTheWay(stages, trees, camera);
    this.faded = this.trees.map(() => 0);
    this.show = { value: Array<number>(Math.max(1, this.trees.length)).fill(1) };
    this.mesh = new Mesh(this.shape(), faint('leaf', this.show.value.length, this.show));
    // The ghost of a tree keeps its whole shadow, which shows where it stands. So the picture of the shadows does not change when it fades.
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
  }

  /** All the trees in one shape, just as the page's copies stand. */
  private shape(): BufferGeometry {
    const points: number[] = [], colors: string[] = [], of: number[] = [], tints: number[] = [], ink = new Color();
    this.trees.forEach(({ kind, tree }, k) => {
      const m = COPIES[kind](), c = Math.cos(tree.turn), s = Math.sin(tree.turn), size = tree.scale ?? 1, high = size * (tree.tall ?? 1);
      for (let i = 0; i < m.points.length; i += 3) { const x = m.points[i]! * size, z = m.points[i + 2]! * size; points.push(tree.x + x * c + z * s, m.points[i + 1]! * high + (tree.y ?? 0), tree.z - x * s + z * c); }
      ink.set(tree.color ?? '#ffffff');
      for (const color of m.colors) { colors.push(color); of.push(k); tints.push(ink.r, ink.g, ink.b); }
    });
    const g = rounded(geometryOf([{ points, colors }])), plain = g.getAttribute('color'), paint = new Float32Array(colors.length * 3);
    for (let i = 0; i < colors.length; i++) paint.set([plain.getX(i) * tints[i * 3]!, plain.getY(i) * tints[i * 3 + 1]!, plain.getZ(i) * tints[i * 3 + 2]!], i * 3);
    g.setAttribute('color', new BufferAttribute(paint, 3));
    g.setAttribute('stage', new BufferAttribute(new Float32Array(of), 1));
    return g;
  }

  /** Lets some seconds go by while the view is on a stage, or on none with -1, and turned by so many quarters. Swap is told of each tree that begins to fade, or is whole again. True while one is on its way. */
  watch(on: number, turn: number, seconds: number, swap: (tree: StageTree, ghost: boolean) => void): boolean {
    let moved = false;
    // Half way through a turn of the view the trees of the next side take over.
    const heading = headingOf({ x: 0, z: 0, height: 0, turn: Math.round(turn) }, this.camera);
    this.trees.forEach((t, k) => {
      const was = this.faded[k]!, next = fadeStep(was, t.stage === on && inTheWay(t.kind, t.tree, this.stages[t.stage]!, heading, this.camera.pitch), seconds);
      if (next === was) return;
      this.faded[k] = next; moved = true;
      this.show.value[k] = showOf(next, T.least);
      if (was === 0 || next === 0) swap(t, next > 0);
    });
    if (moved) this.mesh.visible = this.faded.some((f) => f > 0);
    return moved;
  }
}
