import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { ANIMALS, drawAnimal, herdsOf, makerOf, partColors, poseOf, posesOf } from '../../../src/grounds/animals.ts';
import { readAddress } from '../../../src/grounds/camera.ts';
import { pensOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { Model } from '../../../src/grounds/model.ts';
import { drawBaked, trianglesOf } from '../../../src/grounds/models.ts';
import { ANIMAL_LOOKS, animalsIn, cornersOf, extraPen } from '../../../src/grounds/pens.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), pens = pensOf(map), code = animalsIn(pens), modeled = animalsIn(pens, 'modeled'), KINDS = ['cow', 'pig', 'sheep', 'horse'];
const drawn = (kind: string, coat: string, pose: number, setting: 'code' | 'modeled' = 'modeled'): Model => { const m = new Model(); drawAnimal(m, kind, coat, pose, setting); return m; };

describe('the two ways to make an animal', () => {
  it('uses the models only when asked, and leaves the goat to the code in both', () => {
    for (const kind of KINDS) { expect(makerOf(kind, 'code')).toBe('code'); expect(makerOf(kind, 'modeled')).toBe('modeled'); }
    for (const setting of ['code', 'modeled'] as const) expect(makerOf('goat', setting)).toBe('code');
    expect(makerOf('llama', 'modeled')).toBe('modeled');
    expect(drawn('goat', '#ffffff', 2).points).toEqual(ANIMALS.goat!().points);
    expect(drawn('cow', '#ffffff', 0, 'code').points).toEqual(ANIMALS.cow!().points);
    expect(drawn('cow', '#ffffff', 0).triangles).toBe(trianglesOf('cow'));
  });
  it('is chosen in the page\'s address, and is built in code when the address says nothing it knows', () => {
    expect(readAddress('?animals=modeled').animals).toBe('modeled');
    expect(readAddress('?animals=code').animals).toBe('code');
    expect(readAddress('?animals=stuffed').animals).toBeUndefined();
  });
});

describe('the colours of a modeled animal', () => {
  it('cover every part of every kind, in every coat', () => {
    const coats: Record<string, string[]> = { ...STYLE.barns.coats, llama: ANIMAL_LOOKS.extra.coats };
    for (const kind of [...KINDS, 'llama']) for (const coat of coats[kind]!) {
      const colors = partColors(kind, coat);
      expect(colors.coat, kind).toBe(coat);
      const m = new Model();
      drawBaked(m, kind, 0, colors);
      expect(m.colors.every((c) => /^#[0-9a-f]{6}$/.test(c)), kind).toBe(true);
      expect(new Set(m.colors), kind).toEqual(new Set(Object.values(colors)));
    }
  });
  it('let two animals side by side differ in colour and in pose', () => {
    expect(drawn('cow', '#f4efe6', 0).colors).not.toEqual(drawn('cow', '#a5623c', 0).colors);
    expect(partColors('cow', '#f4efe6').patches).not.toBe(partColors('cow', '#a5623c').patches);
    for (const kind of KINDS) { const n = posesOf(kind); expect(n).toBeGreaterThanOrEqual(3); expect(drawn(kind, '#ffffff', 0).points).not.toEqual(drawn(kind, '#ffffff', 1).points); }
    for (let i = 0; i < 60; i++) expect(poseOf(i, 4)).not.toBe(poseOf(i + 1, 4));
    expect(new Set(Array.from({ length: 12 }, (_, i) => poseOf(i, 4))).size).toBe(4);
  });
  it('tints a goat drawn into a herd the way its own mesh would', () => {
    const goat = drawn('goat', '#b98558', 0);
    expect(goat.colors).toContain('#b98558');
    expect(goat.colors).not.toContain('#ffffff');
  });
});

describe('the llamas', () => {
  const llamas = modeled.filter((a) => a.kind === 'llama'), pen = extraPen(pens)!;
  it('stand in one yard, clear of its goats, in the modeled setting only', () => {
    expect(code.some((a) => a.kind === 'llama')).toBe(false);
    expect(modeled.filter((a) => a.kind !== 'llama')).toEqual(code);
    expect(llamas).toHaveLength(ANIMAL_LOOKS.extra.count);
    for (const l of llamas) expect(inside([l.x, l.z], cornersOf(pen))).toBe(true);
    expect(pen.yard).toBe(true);
    llamas.forEach((a, i) => { for (const b of [...code, ...llamas.slice(i + 1)]) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(ANIMAL_LOOKS.extra.room); });
  });
});

describe('the herds as they are drawn', () => {
  const herds = herdsOf(modeled);
  it('take no more draw calls than the animals built in code, one for each kind', () => {
    expect(herds.length).toBeLessThanOrEqual(Object.keys(ANIMALS).length);
  });
  it('hold every animal, standing on the ground', () => {
    const each = (kind: string): number => (kind === 'goat' ? ANIMALS.goat!().triangles : trianglesOf(kind));
    expect(herds.reduce((n, m) => n + m.triangles, 0)).toBe(modeled.reduce((n, a) => n + each(a.kind), 0));
    for (const m of herds) expect(m.points.reduce((low, v, i) => (i % 3 === 1 ? Math.min(low, v) : low), 9)).toBe(0);
  });
  it('add fewer than 150,000 triangles', () => {
    expect(herds.reduce((n, m) => n + m.triangles, 0) - code.reduce((n, a) => n + ANIMALS[a.kind]!().triangles, 0)).toBeLessThan(150000);
  });
});
