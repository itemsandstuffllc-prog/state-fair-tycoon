/// <reference types="node" />
// The livestock part of npm run models: every body and its movement to src/grounds/livestock.json, and a small picture for each realistic one to src/grounds/hides/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import type { Vector3 } from 'three';
import recipes from './bodies.json' with { type: 'json' };
import { readFbx, withBones } from './fbx.ts';
import type { Fleshed } from './fbx.ts';
import { bakeBody, bakeMotion } from './flesh.ts';
import type { BakedBody, BakedMotion, FleshUnits, Lighten } from './flesh.ts';
import { readGlb } from './glb.ts';
import { carried, centred, firmSoles, moverOf, plain, played, scoreOf } from './movement.ts';
import type { Manner, Roles } from './movement.ts';
import { ppmOf, readTga, smaller } from './picture.ts';

/** One body of the list: its file, its kind of skeleton, how much larger than life it is, and its picture or its paints. */
export interface BodyRecipe {
  file: string; rig: string; scale: number; like?: string; picture?: string; size?: number;
  clips?: string; manner?: Partial<Omit<Manner, 'graze'>> & { graze?: Partial<Manner['graze']> };
  paints?: Record<string, string[]>; splits?: { from: string; to: string; under?: number; beyond?: number }[];
}

// Node cannot write WebP by itself. Python's Pillow can, and is only needed for this.
const WRITE = 'import sys, io; from PIL import Image; Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1], "WEBP", quality=int(sys.argv[2]), method=6)';

/** Draws triangles together until about a share of them is left. */
export const lighten: Lighten = (faces, points, share) => {
  const [list] = MeshoptSimplifier.simplify(Uint32Array.from(faces.flat()), Float32Array.from(points.flatMap((p: Vector3) => p.toArray())), 3, Math.round(faces.length * share) * 3, 0.2, []);
  return threes(list);
};
const threes = (list: Uint32Array): [number, number, number][] => Array.from({ length: list.length / 3 }, (_, i) => [list[i * 3]!, list[i * 3 + 1]!, list[i * 3 + 2]!]);

/** The same triangles in an order that puts neighbours next to each other, which packs smaller and draws faster. */
function ordered(f: Fleshed): [number, number, number][] {
  const list = Uint32Array.from(f.faces.flat()), [remap] = MeshoptEncoder.reorderMesh(list, true, true), back = new Map([...remap].map((to, from) => [to, from]));
  // The list now counts corners in their new order.
  return threes(list.map((i) => back.get(i)!));
}

/** Gives the triangles that lie wholly under or beyond a line a paint of their own. Corners that others use too are copied. */
export function split(f: Fleshed, rules: NonNullable<BodyRecipe['splits']>): void {
  for (const { from, to, under = Infinity, beyond = -Infinity } of rules) {
    const copies = new Map<number, number>();
    for (const face of f.faces) {
      if (!face.every((i) => f.inks[i] === from && f.points[i]!.y < under && f.points[i]!.z > beyond)) continue;
      face.forEach((i, k) => { if (!copies.has(i)) { copies.set(i, f.points.length); f.points.push(f.points[i]!.clone()); f.uvs.push(f.uvs[i]!); f.holds.push(f.holds[i]!); f.inks.push(to); } face[k] = copies.get(i)!; });
    }
  }
}

const RIGS = recipes.rigs as unknown as Record<string, Roles>, MANNERS = recipes.manners as unknown as Record<string, Manner>, BODIES = recipes.bodies as unknown as Record<string, BodyRecipe>;

/** Everything about one body that is not yet whole numbers: its mesh, the bones that are kept, and its four clips. */
export function bodyOf(name: string, find: (name: string) => Buffer): { f: Fleshed; skin: ReturnType<typeof withBones>; homes: Vector3[]; head: number; takes: ReturnType<typeof carried>[]; motion: string } {
  const recipe = BODIES[name]!, lead = BODIES[recipe.like ?? name]!, roles = RIGS[recipe.rig]!, manner = { ...MANNERS[recipe.rig]!, ...lead.manner, graze: { ...MANNERS[recipe.rig]!.graze, ...lead.manner?.graze } };
  const f = readFbx(find(recipe.file), recipe.scale * 0.01), used = new Set(played(roles)), skin = withBones(f, (n) => used.has(plain(n, roles)));
  if (recipe.splits) split(f, recipe.splits);
  centred(f, roles);
  if (recipe.splits) skin.holds.push(...withBones(f, (n) => used.has(plain(n, roles))).holds.slice(skin.holds.length));
  firmSoles(f, skin.holds, skin.kept, roles);
  const mover = moverOf(f, skin.holds, skin.kept, roles, manner), pack = readGlb(find(lead.clips!)), from = RIGS[recipe.rig === 'winged' ? 'pack bird' : 'pack']!;
  const takes = ['Idle', 'Walk', 'Eat', 'Call'].map((clip) => carried(mover, scoreOf(pack, clip, from), clip, clip === 'Walk' ? manner.walk : undefined));
  return { f, skin, homes: mover.homes, head: mover.parts.head, takes, motion: recipe.like ?? name };
}

/** Bakes every body whose file can be found. */
export async function bakeLivestock(find: (name: string) => Buffer, units: FleshUnits, hides: URL): Promise<{ motions: Record<string, BakedMotion>; bodies: Record<string, BakedBody> }> {
  await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
  mkdirSync(hides, { recursive: true });
  const motions: Record<string, BakedMotion> = {}, bodies: Record<string, BakedBody> = {};
  let pictures = 0;
  for (const [name, recipe] of Object.entries(BODIES)) {
    const { f, skin, homes, head, takes, motion } = bodyOf(name, find), walk = takes[1]!, eat = takes[2]!;
    // Two bodies can only share a movement when their bones stand in the same places.
    if (recipe.like) homes.forEach((h, i) => { if (h.toArray().some((v, k) => Math.abs(v / units.unit - motions[motion]!.bones[i * 3 + k]!) > 3)) throw new Error(`${name} is not built like ${motion}`); });
    else motions[name] = bakeMotion(homes, takes, walk.speed, eat.graze, units);
    f.faces = ordered(f);
    const body = bodies[name] = bakeBody(f, skin, homes, takes, head, { motion, far: recipes.far, ...(recipe.paints ? { paints: recipe.paints } : {}) }, units, lighten);
    if (recipe.picture) {
      const file = new URL(`${name}.webp`, hides);
      execFileSync('python3', ['-I', '-c', WRITE, file.pathname, String(recipes.quality)], { input: ppmOf(smaller(readTga(find(recipe.picture)), recipe.size!)) });
      pictures += statSync(file).size;
    }
    console.log(`${name}: ${body.faces.length / 3} triangles, ${body.far.length / 3} from far, ${body.of.length} corners, ${homes.length} bones, share let go ${skin.lost.toFixed(2)}, room ${Object.values(body.room).join(' ')}, ${walk.speed.toFixed(2)} m/s, body ${takes.map((t) => (t.sink * 100).toFixed(0)).join('/')} cm down, feet miss ${(Math.max(...takes.map((t) => t.missed)) * 1000).toFixed(1)} mm, neck bends ${eat.bend.toFixed(0)}, chest ${eat.bow.toFixed(0)}, mouth at ${(eat.mouthAt * 100).toFixed(0)} cm`);
  }
  console.log(`Pictures: ${(pictures / 1024).toFixed(0)} kB.`);
  return { motions, bodies };
}
