/// <reference types="node" />
// Writes the baked models from the source files in some folders: npm run models -- <folder> <folder> ...
// The animals go to src/grounds/livestock.json with their pictures in src/grounds/hides/, and the things to src/grounds/models.json. A set whose files are not in the folders is left as it is.
// The pictures are written by Python's Pillow, so python3 with Pillow must be installed.
// The files are only read, as data. They are not in the repository, so this is not part of the build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { bakeLivestock } from './bake-bodies.ts';
import recipes from './bodies.json' with { type: 'json' };
import { bake, readObj } from './bake.ts';
import type { Split } from './bake.ts';
import { fromRigid } from './flesh.ts';
import { readGlb, readPng } from './glb.ts';
import { bakeAnimal } from './rig.ts';
import type { RigRecipe, RigUnits } from './rig.ts';

interface Thing { file: string; length: number; turn?: number; parts: Record<string, string>; splits?: Split[] }
interface Recipes { unit: number; livestock: RigUnits & { palettes: string[]; animals: Record<string, RigRecipe & { file: string }> }; things: Record<string, Thing> }

const folders = process.argv.slice(2), folder = folders.join(' and ');
if (folders.length === 0) { console.error('Say which folders hold the model files: npm run models -- <folder> <folder> ...'); process.exit(1); }
const list = JSON.parse(readFileSync(new URL('models.json', import.meta.url), 'utf8')) as Recipes;
const files = folders.flatMap((f) => readdirSync(resolve(f), { recursive: true, withFileTypes: true })).filter((f) => f.isFile());

/** The one file in the folder whose path ends like this. */
function find(name: string): Buffer {
  const found = files.map((f) => join(f.parentPath, f.name)).filter((p) => p.endsWith(`/${name}`));
  if (found.length !== 1) throw new Error(`${found.length} files are named ${name} in ${folder}`);
  return readFileSync(found[0]!);
}

/** Writes one set, and says how big it is. */
function write(name: string, data: object): void {
  const text = `${JSON.stringify(data)}\n`;
  writeFileSync(new URL(`../../src/grounds/${name}`, import.meta.url), text);
  console.log(`src/grounds/${name} written, ${(text.length / 1024).toFixed(0)} kB, ${(gzipSync(text).length / 1024).toFixed(0)} kB compressed.`);
}

const has = (all: { file: string }[]): boolean => all.some((e) => files.some((f) => join(f.parentPath, f.name).endsWith(`/${e.file}`))), { animals, palettes, ...units } = list.livestock;
if (has(Object.values(recipes.bodies))) {
  const looks = palettes.map((p) => readPng(find(p))), { motions, bodies } = await bakeLivestock(find, units, new URL('../../src/grounds/hides/', import.meta.url));
  // Any that keep the bought pack's own body. There are none now.
  for (const [name, recipe] of Object.entries(animals)) { const own = fromRigid(bakeAnimal(readGlb(find(recipe.file)), looks, recipe, units), name); motions[name] = own.motion; bodies[name] = own.body; }
  write('livestock.json', { unit: units.unit, turn: units.turn, motions, bodies });
} else console.log('No animals in these folders. They are left as they are.');
if (has(Object.values(list.things))) write('models.json', { unit: list.unit, models: Object.fromEntries(Object.entries(list.things).map(([name, e]) => [name, bake([{ moment: { name: 'parked' }, soup: readObj(find(e.file).toString('utf8')) }], { ...e, unit: list.unit })])) });
else console.log('No golf cart in these folders. It is left as it is.');
