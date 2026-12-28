/// <reference types="node" />
// Writes the people from a clone of the avatar library: npm run people -- <clone folder>
// The bodies and clips go to src/people/people.json, and two small pictures for each person to src/people/pictures/.
// The files are only read, as data. They are not in the repository, so this is not part of the build. The pictures are packed by ffmpeg, which must be installed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { cornerAt, pose } from '../../src/people/bones.ts';
import { drawnIn, easeHands, joined, patchesOf, thinned, written } from './body.ts';
import type { Loose } from './body.ts';
import { cutLoop, fileOf, inPlace, legOf, sampled, upright, writtenClip } from './clips.ts';
import type { BakedClip, Bearing, Loop } from './clips.ts';
import { BONES, boneOf, readBody, readFilm } from './fbx.ts';
import { paintPerson, readTga } from './picture.ts';
import type { Box, Cloth, Picture, Sheet } from './picture.ts';

type SetName = 'm' | 'f';
interface Recipe { folder: string; set: SetName; child?: boolean; bare?: boolean; lining?: { map: string; box: Box }[]; under?: { map: string; box: Box; by: number }[]; cloth?: Cloth }
interface ClipRecipe { rate: number; bowed?: boolean; least?: number; most?: number; m?: [number, number]; f?: [number, number] }
interface Recipes { unit: number; turn: number; fine: number; sheet: Sheet; hidden: { map: string; box: Box }[]; bearing: Bearing; levels: Record<string, number>; quality: { colors: number; marks: number }; clips: Record<string, ClipRecipe>; people: Record<string, Recipe> }

const [folder, ...only] = process.argv.slice(2);
if (!folder) { console.error('Say where the clone of the avatar library is: npm run people -- <folder>'); process.exit(1); }
const list = JSON.parse(readFileSync(new URL('people.json', import.meta.url), 'utf8')) as Recipes, assets = resolve(folder, 'Assets'), out = new URL('../../src/people/', import.meta.url), work = mkdtempSync(join(tmpdir(), 'people-'));
mkdirSync(new URL('pictures/', out), { recursive: true });

/** Packs a picture as WebP and says how big it became. */
function pack(p: Picture, name: string, quality: number): number {
  const raw = join(work, `${name}.ppm`), to = new URL(`pictures/${name}.webp`, out).pathname;
  writeFileSync(raw, Buffer.concat([Buffer.from(`P6\n${p.width} ${p.height}\n255\n`), p.dots]));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', to]);
  return statSync(to).size;
}

const loops: Record<SetName, Record<string, Loop>> = { m: {}, f: {} }, clips: Record<string, Record<SetName, BakedClip>> = {};
const stand = { m: readFilm(readFileSync(join(assets, 'Animations/all_animations_max_motextr_static', fileOf('idle_neutral_01', 'm'))), 1), f: readFilm(readFileSync(join(assets, 'Animations/all_animations_max_motextr_static', fileOf('idle_neutral_01', 'f'))), 1) };
for (const [name, r] of Object.entries(list.clips)) for (const set of ['m', 'f'] as const) {
  const walks = name.startsWith('walk'), film = readFilm(readFileSync(join(assets, `Animations/all_animations_max_motextr_${walks ? 'xy' : 'static'}`, fileOf(name, set))), 30);
  const cut = sampled(walks ? inPlace(film) : cutLoop(film, r.least ?? 0, r.most ?? 60, r[set]), r.rate), loop = r.bowed ? cut : upright(cut, list.bearing);
  loops[set][name] = loop;
  (clips[name] ??= {} as Record<SetName, BakedClip>)[set] = writtenClip(loop, list.unit, list.turn);
  console.log(`${set}_${name}: ${loop.seconds.toFixed(2)} of ${film.seconds.toFixed(2)} s, ${loop.poses.length} poses, ${loop.travel.toFixed(3)} m a round`);
}

const people: Record<string, unknown> = {}, sizes: Record<string, number> = {};
for (const [name, r] of Object.entries(list.people)) {
  if (only.length && !only.includes(name)) continue;
  const home = join(assets, 'Avatars', r.folder), body = readBody(readFileSync(join(home, 'Export', `${r.folder.split('/')[1]!}.fbx`))), maps: Record<string, Picture> = {};
  for (const file of readdirSync(join(home, 'Textures'))) { const map = /_(body|head|opacity)_color\.tga$/.exec(file)?.[1]; if (map) maps[map] = readTga(readFileSync(join(home, 'Textures', file))); }
  const { all, hands } = patchesOf(body, list.sheet), painted = paintPerson(list.sheet, maps, all, hands, r.cloth ?? {});
  easeHands(body, stand[r.set]);
  const whole = drawnIn(joined(body, list.sheet, [...list.hidden, ...(r.lining ?? [])], r.bare), list.sheet, r.under ?? []), levels: Record<string, Loose> = {};
  for (const [level, triangles] of Object.entries(list.levels)) levels[level] = await thinned(whole, triangles);
  // How far a clip must be raised or lowered so that the soles meet the ground, found on the full body.
  const places = body.rest.places.flatMap((p) => p.toArray()), turns = body.rest.turns.flatMap((q) => q.toArray()), frame = { places, turns, from: BONES.map((b) => b.from), leg: legOf(body.rest) }, feet = new Set(['L_Foot', 'R_Foot', 'L_Toe0', 'R_Toe0'].map(boneOf));
  const soles = whole.points.flatMap((p, i) => (feet.has(whole.bones[i]![0]) && p.y < 0.03 ? [i] : [])), lift: Record<string, number> = {}, now: number[] = [];
  for (const [clip, loop] of Object.entries(loops[r.set])) {
    const lows = loop.poses.map((q) => { pose(frame, { hips: q.places[0]!.toArray(), turns: q.turns.flatMap((t) => t.toArray()), leg: legOf(q) }, 0, now); return Math.min(...soles.map((i) => cornerAt(frame, now, 0, whole.points[i]!.toArray(), whole.bones[i]!, whole.first[i]!)[1])); }).sort((a, b) => a - b);
    lift[clip] = +(-lows[Math.floor(lows.length * 0.2)]!).toFixed(4);
  }
  sizes[name] = pack(painted.colors, name, list.quality.colors) + pack(painted.marks, `${name}-marks`, list.quality.marks);
  people[name] = {
    set: r.set, ...(r.child ? { child: true } : {}), high: +Math.max(...body.points.map((p) => p.y)).toFixed(3), leg: +frame.leg.toFixed(4), mean: painted.mean,
    places: places.map((v) => Math.round(v / list.unit)), turns: turns.map((v) => Math.round(v / list.turn)), lift,
    ...Object.fromEntries(Object.entries(levels).map(([level, m]) => [level, written(m, list.unit, list.fine)])),
  };
  console.log(`${name}: ${whole.faces.length / 3} triangles, ${Object.entries(levels).map(([l, m]) => `${l} ${m.faces.length / 3} with ${m.points.length} corners`).join(', ')}, top ${painted.share[0]} bottom ${painted.share[1]} of the picture, brightness ${painted.mean.join(' ')}, pictures ${(sizes[name]! / 1024).toFixed(0)} kB, lift ${Object.values(lift).join(' ')}`);
}
rmSync(work, { recursive: true });
const text = `${JSON.stringify({ unit: list.unit, turn: list.turn, fine: list.fine, bones: BONES.map((b) => b.from), clips, people })}\n`, drawn = Object.values(sizes).reduce((a, b) => a + b, 0);
if (only.length) console.log('Only some people were asked for, so people.json is left as it was.'); else writeFileSync(new URL('people.json', out), text);
console.log(`src/people/people.json, ${(text.length / 1024).toFixed(0)} kB, ${(gzipSync(text).length / 1024).toFixed(0)} kB compressed. Pictures ${(drawn / 1024).toFixed(0)} kB. Together ${((gzipSync(text).length + drawn) / 1024).toFixed(0)} kB.`);
