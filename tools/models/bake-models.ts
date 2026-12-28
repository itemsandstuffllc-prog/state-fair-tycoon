/// <reference types="node" />
// Writes src/grounds/models.json from the model files in a folder: npm run models -- <folder>
// The files are only read, as data. They are not in the repository, so this is not part of the build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { bake, evenly, poseAt, readObj } from './bake.ts';
import type { Baked, Moment, Split } from './bake.ts';

interface Entry { file: string; length: number; turn?: number; parts: Record<string, string>; splits?: Split[]; walk?: { clip: string; count: number }; poses?: Moment[] }

const [folder] = process.argv.slice(2);
if (!folder) { console.error('Say which folder holds the model files: npm run models -- <folder>'); process.exit(1); }
const list = JSON.parse(readFileSync(new URL('models.json', import.meta.url), 'utf8')) as { unit: number; animals: Record<string, Entry>; things: Record<string, Entry> };
const files = readdirSync(resolve(folder), { recursive: true, withFileTypes: true }).filter((f) => f.isFile());

/** The one file of this name anywhere in the folder. */
function find(name: string): Buffer {
  const found = files.filter((f) => f.name === name);
  if (found.length !== 1) throw new Error(`${found.length} files are named ${name} in ${folder}`);
  return readFileSync(join(found[0]!.parentPath, name));
}

/** An animal in its standing poses, and in its walking poses when it has any. */
function animal(e: Entry): Baked {
  const file = find(e.file), root = new FBXLoader().parse(new Uint8Array(file).buffer, ''), clips = root.animations;
  const moments = [...(e.poses ?? []), ...(e.walk ? evenly(clips, e.walk.clip, e.walk.count) : [])];
  return bake(moments.map((moment) => ({ moment, soup: poseAt(root, clips, moment) })), { ...e, unit: list.unit });
}

const map = (entries: Record<string, Entry>, make: (e: Entry) => Baked): Record<string, Baked> => Object.fromEntries(Object.entries(entries).map(([name, e]) => [name, make(e)]));
const models = { ...map(list.animals, animal), ...map(list.things, (e) => bake([{ moment: { name: 'parked', clip: '', at: 0 }, soup: readObj(find(e.file).toString('utf8')) }], { ...e, unit: list.unit })) };
const text = `${JSON.stringify({ unit: list.unit, models })}\n`;
writeFileSync(new URL('../../src/grounds/models.json', import.meta.url), text);
for (const [name, m] of Object.entries(models)) console.log(`${name}: ${Object.values(m.parts).reduce((n, p) => n + p.length / 3, 0)} of ${m.source} triangles, ${m.poses[0]!.points.length / 3} corners, ${m.poses.length} poses, parts ${Object.entries(m.parts).map(([p, ids]) => `${p} ${ids.length / 3}`).join(', ')}`);
console.log(`src/grounds/models.json written, ${(text.length / 1024).toFixed(0)} kB, ${(gzipSync(text).length / 1024).toFixed(0)} kB compressed.`);
