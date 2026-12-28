/// <reference types="node" />
// Writes the baked models from the source files in a folder: npm run models -- <folder>
// The animals go to src/grounds/livestock.json and the things to src/grounds/models.json. A set whose files are not in the folder is left as it is.
// The files are only read, as data. They are not in the repository, so this is not part of the build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { bake, readObj } from './bake.ts';
import type { Split } from './bake.ts';
import { readGlb, readPng } from './glb.ts';
import { bakeAnimal } from './rig.ts';
import type { RigRecipe, RigUnits } from './rig.ts';

interface Thing { file: string; length: number; turn?: number; parts: Record<string, string>; splits?: Split[] }
interface Recipes { unit: number; livestock: RigUnits & { palettes: string[]; animals: Record<string, RigRecipe & { file: string }> }; things: Record<string, Thing> }

const [folder] = process.argv.slice(2);
if (!folder) { console.error('Say which folder holds the model files: npm run models -- <folder>'); process.exit(1); }
const list = JSON.parse(readFileSync(new URL('models.json', import.meta.url), 'utf8')) as Recipes;
const files = readdirSync(resolve(folder), { recursive: true, withFileTypes: true }).filter((f) => f.isFile());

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

const has = (all: { file: string }[]): boolean => all.some((e) => files.some((f) => f.name === e.file)), { animals, palettes, ...units } = list.livestock;
if (has(Object.values(animals))) {
  const looks = palettes.map((p) => readPng(find(p))), baked = Object.fromEntries(Object.entries(animals).map(([name, recipe]) => {
    const file = readGlb(find(recipe.file)), a = bakeAnimal(file, looks, recipe, units);
    console.log(`${name}: ${a.faces.length / 3} of ${file.meshes.reduce((n, m) => n + m.faces.length / 3, 0)} triangles, ${a.light / 3} when light, ${a.of.length} corners, ${a.bones.length / 3} bones, ${a.colors.length} colours, room ${Object.values(a.room).join(' ')}, head down ${a.graze.from} to ${a.graze.to}, ${a.graze.ahead} ahead, ${a.speed} m/s`);
    return [name, a];
  }));
  write('livestock.json', { unit: units.unit, turn: units.turn, animals: baked });
} else console.log('No animals in this folder. They are left as they are.');
if (has(Object.values(list.things))) write('models.json', { unit: list.unit, models: Object.fromEntries(Object.entries(list.things).map(([name, e]) => [name, bake([{ moment: { name: 'parked' }, soup: readObj(find(e.file).toString('utf8')) }], { ...e, unit: list.unit })])) });
else console.log('No golf cart in this folder. It is left as it is.');
