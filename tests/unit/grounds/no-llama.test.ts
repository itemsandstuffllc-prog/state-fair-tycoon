import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import animals from '../../../src/grounds/animals.json';
import cast from '../../../src/grounds/cast.json';
import data from '../../../src/grounds/map.json';
import livestock from '../../../src/grounds/livestock.json';
import bodies from '../../../tools/models/bodies.json';
import models from '../../../tools/models/models.json';
import { ANIMALS } from '../../../src/grounds/animals.ts';
import { Herd } from '../../../src/grounds/herd.ts';
import { pensOf } from '../../../src/grounds/layout.ts';
import { BODIES } from '../../../src/grounds/livestock.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { animalsIn, FARM } from '../../../src/grounds/pens.ts';
import { CREDITS } from '../../../src/credits.ts';

const GONE = /llama|alpaca|rabbit|bunny/i, KINDS = ['chicken', 'cow', 'donkey', 'duck', 'goat', 'goose', 'horse', 'pig', 'sheep'], root = new URL('../../../', import.meta.url), read = (f: string): string => readFileSync(new URL(f, root), 'utf8');
const pens = pensOf(sceneMap(readMap(data))), realistic = new Herd(pens), modeled = new Herd(pens, undefined, 'modeled'), code = animalsIn(pens);
/** The kinds that a barn's pens or yards held a llama or a rabbit among, by barn and place in the list. */
const HELD = [['hutch-coop-pavilion', 'pens', 0], ['hutch-coop-pavilion', 'pens', 4], ['cluck-oink-yard', 'yards', 0], ['young-sprouts-discovery-barn', 'yards', 0], ['young-sprouts-discovery-barn', 'yards', 1]] as const;

describe('the llama and the rabbit', () => {
  it('are in no list, no baked file and no picture', () => {
    for (const file of ['src/grounds/animals.json', 'src/grounds/cast.json', 'src/grounds/livestock.json', 'src/credits.ts', 'THIRD-PARTY-NOTICES.md', 'tools/models/bodies.json', 'tools/models/models.json']) expect(GONE.test(read(file)), file).toBe(false);
    expect(readdirSync(new URL('src/grounds/hides/', root)).filter((f) => GONE.test(f))).toEqual([]);
    expect(Object.keys(livestock.motions).sort()).toEqual([...new Set(Object.values(livestock.bodies).map((b) => b.motion))].sort());
    expect(BODIES).toHaveLength(21);
  });
  it('are in no pen in any look', () => { for (const list of [realistic.beasts, modeled.beasts, code] as { kind: string; body?: string }[][]) for (const a of list) expect(`${a.kind} ${a.body ?? ''}`).not.toMatch(GONE); });
});

describe('the barns without them', () => {
  it('hold only kinds that the game has', () => { expect(Object.keys(FARM.kinds).sort()).toEqual(KINDS); expect(Object.keys(ANIMALS).sort()).toEqual(KINDS); expect(Object.keys(cast.realistic).sort()).toEqual(KINDS); for (const p of pens) { expect(p.kinds.length).toBeGreaterThan(0); for (const k of p.kinds) expect(KINDS).toContain(k); } });
  it('have other animals in every pen and yard that held one', () => {
    for (const [barn, where, i] of HELD) { const kinds = (animals.barns as Record<string, { pens: string[][]; yards: string[][] }>)[barn]![where][i]!; expect(kinds.length, `${barn} ${where} ${i}`).toBeGreaterThan(0); for (const k of kinds) expect(KINDS).toContain(k); }
    for (const barn of new Set(HELD.map(([b]) => b))) pens.forEach((p, i) => {
      if (p.barn !== barn || !p.yard) return;
      for (const herd of [realistic, modeled]) expect(herd.beasts.filter((b) => b.pen === i).length, barn).toBeGreaterThan(3);
      expect(code.filter((a) => a.barn === barn && Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(p.wide, p.deep) / 2).length, barn).toBeGreaterThan(2);
    });
  });
  it('hold the same kinds whatever the animals are made of', () => {
    const kinds = (list: { kind: string }[], of: (a: never) => string): Record<string, string[]> => { const out: Record<string, Set<string>> = {}; for (const a of list) (out[of(a as never)] ??= new Set()).add(a.kind); return Object.fromEntries(Object.entries(out).sort().map(([k, v]) => [k, [...v].sort()])); };
    const alive = (h: Herd): Record<string, string[]> => kinds(h.beasts, (b: { pen: number }) => pens[b.pen]!.barn), built = kinds(code, (a: { barn: string }) => a.barn);
    expect(alive(modeled)).toEqual(alive(realistic));
    expect(built).toEqual(alive(realistic));
  });
  it('come out the same from the same seed', () => { const told = (h: Herd): string => h.beasts.map((b) => `${b.kind} ${b.body} ${b.look} ${b.pen}`).join(); expect(told(new Herd(pens))).toBe(told(realistic)); expect(animalsIn(pens)).toEqual(code); });
});

describe('the sources of the animals', () => {
  const lists = bodies.bodies as Record<string, { file: string; rig: string; clips?: string; like?: string }>, notices = read('THIRD-PARTY-NOTICES.md'), rows = notices.split('\n').filter((l) => l.startsWith('|')), row = (name: string): string => { const found = rows.filter((l) => l.includes(name)); expect(found, name).toHaveLength(1); return found[0]!; };
  it('all move by clips of the bought pack, so its row and its credit stay, and say that no body is from it', () => {
    for (const [name, b] of Object.entries(lists)) expect(b.clips ?? lists[b.like!]?.clips, name).toMatch(/^[A-Z][a-z]+\.glb$/);
    expect(Object.keys(models.livestock.animals)).toEqual([]);
    expect(row('Low-Poly Animated Farm Animals')).toMatch(/movement of every living animal/);
    expect(notices).toMatch(/None of its bodies is in the game/);
    expect(CREDITS.find((c) => c.what === 'How the animals move')!.text).toMatch(/movement/i);
  });
  it('are listed with exactly the kinds that are taken from each', () => {
    const modeledKinds = Object.entries(lists).filter(([, b]) => b.rig === 'first').map(([n]) => n.replace('modeled-', '')).sort(), quaternius = row('Farm Animal Pack by Quaternius');
    expect(modeledKinds).toEqual(['cow', 'horse', 'pig', 'sheep']);
    for (const text of [quaternius, CREDITS.find((c) => c.what === 'Modeled animals')!.text]) for (const k of KINDS) expect(new RegExp(`\\b${k}\\b`).test(text), `${k}: ${text}`).toBe(modeledKinds.includes(k));
    row('Microsoft Rocketbox. Its farm animals');
  });
});
