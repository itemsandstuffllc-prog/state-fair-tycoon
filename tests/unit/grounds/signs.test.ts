import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { ridesOf, standsOf, takenGround } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { drawMarquees, marqueesOf } from '../../../src/grounds/marquees.ts';
import { linesOf, packSigns, paintsOf } from '../../../src/grounds/signs.ts';
import { drawStand, drawStands, standLook, standName } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), names = map.signs!.stands, stands = map.foodLots.flatMap((r) => standsOf(r, map)), rides = ridesOf(map, takenGround(map));

describe('stand signs', () => {
  it('gives a stand the same name every time, and no two stands the same one', () => {
    const list = stands.map((_, i) => standName(i, 2, names));
    expect(list).toEqual(stands.map((_, i) => standName(i, 2, names)));
    expect(new Set(list).size).toBe(stands.length);
  });
  it('uses names of the stand\'s own grade before any other', () => {
    for (const grade of [1, 2, 3, 4] as const) expect(names.find((n) => n.sign === standName(0, grade, names))!.grade).toBe(grade);
    const own = names.filter((n) => n.grade === 2).length;
    for (let i = 0; i < own; i++) expect(names.find((n) => n.sign === standName(i, 2, names))!.grade).toBe(2);
    expect(standName(3, 2, [])).toBe('');
  });
  it('gives neighbours different kinds of sign, and uses all six', () => {
    const kinds = stands.map((_, i) => standLook(i, 2).sign);
    kinds.slice(1).forEach((k, i) => expect(k).not.toBe(kinds[i]));
    expect(new Set(kinds)).toEqual(new Set(['letters', 'awning', 'board', 'hanging', 'banner', 'sandwich']));
  });
  it('puts the name on every kind of sign, and bulbs on none but the towers of the best trucks', () => {
    for (const type of Object.keys(STANDS.types)) {
      const lights = STANDS.signs.map((sign) => { const p = newParts(); drawStand(p, { ...standLook(0, 4), type, sign }, 1, 'Test Name'); expect(paintsOf(p.signs).every((q) => q.includes('TEST NAME')), `${type} ${sign}`).toBe(true); expect(p.signs.triangles, `${type} ${sign}`).toBeGreaterThan(0); return p.glow.triangles; });
      const towers = ['trailer', 'tandem', 'step'].includes(type) ? ['hanging', 'banner'] : [], plain = new Set(lights.filter((_, k) => !towers.includes(STANDS.signs[k]!)));
      expect(plain.size, type).toBe(1); STANDS.signs.forEach((sign, k) => { if (towers.includes(sign)) expect(lights[k], `${type} ${sign}`).toBeGreaterThan([...plain][0]!); });
    }
  });
  it('writes the names from the map', () => {
    const p = newParts();
    drawStands(p, stands, names);
    for (const i of [0, 40, stands.length - 1]) expect(paintsOf(p.signs).some((q) => JSON.parse(q).text === standName(i, 2, names))).toBe(true);
  });
});

describe('marquees', () => {
  const marquees = marqueesOf(map, rides);
  it('stand on two landmarks only, with their names from the map', () => {
    expect(marquees.map((m) => m.on)).toEqual(['tower', 'slide']);
    expect(marquees.map((m) => m.name)).toEqual([map.signs!.dropTower, map.landmarks.find((l) => l.look === 'giant-slide')!.name]);
    expect(rides.find((r) => r.kind === 'tower')!.at).toEqual(marquees[0]!.at);
  });
  it('have bulbs', () => { const p = newParts(); drawMarquees(p, marquees); expect(p.glow.triangles).toBeGreaterThan(1000); expect(paintsOf(p.signs)).toHaveLength(2); });
});

describe('the shared picture of signs', () => {
  it('breaks a name where its longest line is shortest', () => {
    expect(linesOf('THE LONG WAY DOWN', 2)).toEqual(['THE LONG', 'WAY DOWN']);
    expect(linesOf('SPUDS', 3)).toEqual(['SPUDS']);
    expect(linesOf('A BB CC', 1)).toEqual(['A BB CC']);
  });
  it('lays the signs side by side without one covering another', () => {
    const { cells, height } = packSigns([3, 1, 5, 2.5, 90, 4], 1024, 100);
    cells.forEach((a, i) => {
      expect(a.x >= 0 && a.x + a.w <= 1024 && a.y + a.h <= height).toBe(true);
      for (const b of cells.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    });
    expect(Math.log2(height) % 1).toBe(0);
  });
  it('fits every sign of the fair into a picture a phone can hold', () => {
    const p = newParts();
    drawStands(p, stands, names);
    const aspects = paintsOf(p.signs).map((q) => JSON.parse(q).aspect as number);
    expect(packSigns(aspects, STYLE.signs.width, STYLE.signs.high).height).toBeLessThanOrEqual(4096);
  });
});
