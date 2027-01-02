import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { drawStalls, GAMES } from '../../../src/grounds/games.ts';
import { HUTS, HUT_KINDS, hutPlan } from '../../../src/grounds/huts.ts';
import { boothsOf, stallsOf, standsOf } from '../../../src/grounds/layout.ts';
import { wayOf } from '../../../src/grounds/market-names.ts';
import { MARKET, drawBooth, drawBooths, marketPlan } from '../../../src/grounds/market.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { GRADES, drawStand, drawStands, standGround, standLook } from '../../../src/grounds/stands.ts';
import type { Grade } from '../../../src/grounds/stands.ts';
import { CROWD } from '../../../src/crowd/settings.ts';

const map = sceneMap(readMap(data)), stands = map.foodLots.flatMap((r) => standsOf(r, map)), booths = map.merchandise.flatMap((r) => boothsOf(r, map)), MANY = 3000;
const drawn = (draw: (p: Parts) => void): Parts => { const p = newParts(); draw(p); return p; }, told = (p: Parts): string => [p.solid, p.glass, p.glow].map((m) => m.points.map((v) => v.toFixed(3)).join() + m.colors.join()).join('|'), count = (p: Parts): number => p.solid.triangles + p.glass.triangles + p.glow.triangles;
const indexes = (type: string, grade: Grade): number[] => stands.flatMap((_, i) => (standLook(i, grade).type === type ? [i] : []));

describe('the plan of an older stand', () => {
  it('follows from its data, its grade and the seed, and from nothing else', () => {
    for (const kind of HUT_KINDS) for (const g of GRADES) {
      expect(hutPlan(kind, 7, g)).toEqual(hutPlan(kind, 7, g));
      const plans = Array.from({ length: MANY }, (_, i) => hutPlan(kind, i, g)), { tops, goods, shares } = HUTS;
      for (const [top, share] of Object.entries(tops[kind][g - 1]!)) { const all = Object.values(tops[kind][g - 1]!).reduce((a, b) => a + b, 0); expect(Math.abs(plans.filter((p) => p.top === top).length / MANY - share / all), `${kind} ${g} ${top}`).toBeLessThan(0.04); }
      for (const [name, by] of Object.entries(shares)) expect(Math.abs(plans.filter((p) => p.has.has(name)).length / MANY - by[g - 1]!), `${kind} ${g} ${name}`).toBeLessThan(0.04);
      expect(new Set(plans.flatMap((p) => p.goods))).toEqual(new Set(goods));
    }
    const seeded = (seed: number): string => Array.from({ length: 20 }, (_, i) => { const p = hutPlan('tent', i, 2, seed); return `${p.top}${[...p.has].join()}`; }).join();
    expect(seeded(1)).toBe(seeded(1)); expect(seeded(1)).not.toBe(seeded(2));
  });
  it('wears a stand at the low grades and keeps it whole at the high ones', () => { const { shares } = HUTS; for (const name of ['patch', 'worn']) { const by = shares[name as 'patch']; for (let g = 1; g < 4; g++) expect(by[g]!).toBeLessThanOrEqual(by[g - 1]!); expect(by[0]).toBeGreaterThan(0.8); expect(by[3]).toBe(0); } });
});

describe('the older stands as they are drawn', () => {
  it('are no two alike in any row, at any grade', () => {
    for (const type of HUT_KINDS) for (const g of GRADES) { const seen = indexes(type, g).map((i) => told(drawn((p) => drawStand(p, { ...standLook(i, g), main: '#ffffff', second: '#000000', body: '#888888', sign: 'letters' }, 1, 'TEST NAME')))); expect(new Set(seen).size, `${type} ${g}`).toBe(seen.length); }
  });
  it('stand on the ground that guests keep off, with their counter toward the front', () => {
    for (const type of HUT_KINDS) for (const g of GRADES) for (const i of [0, 3, 8, 21, 40, 77]) {
      const p = drawn((q) => drawStand(q, { ...standLook(i, g), type, sign: 'letters' }, 1, 'TEST NAME')), { wide, back, front } = standGround(type), low: Point[] = [];
      for (const m of [p.solid, p.glass, p.glow]) for (let k = 0; k < m.points.length; k += 3) if (m.points[k + 1]! < 2.2) low.push([m.points[k]!, m.points[k + 2]!]);
      const xs = low.map(([x]) => Math.abs(x)), zs = low.map(([, z]) => z);
      expect(Math.max(...xs), `${type} ${g} ${i}`).toBeLessThanOrEqual(wide / 2 + 0.02); expect(Math.min(...zs), `${type} ${g} ${i}`).toBeGreaterThanOrEqual(back - 0.02); expect(Math.max(...zs), `${type} ${g} ${i}`).toBeLessThanOrEqual(front + 0.02);
      expect(Math.max(...xs), `${type} ${g} ${i}`).toBeGreaterThan(wide / 2 - 0.6); expect(Math.max(...zs), `${type} ${g} ${i}`).toBeGreaterThan(front - 0.7);
    }
  });
  it('hang lights that glow where the plan has them', () => { const glow = (i: number): number => drawn((p) => drawStand(p, { ...standLook(i, 2), type: 'tent' }, 1, '')).glow.triangles, on = (i: number): boolean => hutPlan('tent', i, 2).has.has('lights'), all = Array.from({ length: 40 }, (_, i) => i); expect(Math.min(...all.filter(on).map(glow))).toBeGreaterThan(Math.max(...all.filter((i) => !on(i)).map(glow)) + 50); });
  it('carry no lettering but their name', () => { for (let i = 0; i < 40; i++) expect(paintsOf(drawn((p) => drawStand(p, standLook(i, 3), 1, 'TEST NAME')).signs).map((q) => JSON.parse(q).text)).toEqual(expect.not.arrayContaining([expect.not.stringMatching(/^TEST NAME$/)])); });
});

describe('the market booths', () => {
  it('are planned by their data, their grade and the seed', () => {
    for (const g of GRADES) {
      const plans = Array.from({ length: MANY }, (_, i) => marketPlan(i, g));
      expect(plans[5]).toEqual(marketPlan(5, g));
      for (const [name, by] of Object.entries(MARKET.shares)) expect(Math.abs(plans.filter((p) => p.has.has(name)).length / MANY - by[g - 1]!), `${g} ${name}`).toBeLessThan(0.04);
      expect(new Set(plans.map((p) => p.goods))).toEqual(new Set(MARKET.goods)); expect(new Set(plans.map((p) => p.top))).toEqual(new Set(Object.keys(MARKET.tops[g - 1]!)));
    }
  });
  it('are not all alike: next to each other they differ in shape as well as in colour', () => { const shape = booths.map((_, i) => told(drawn((p) => drawBooth(p, { x: 0, z: 0, turn: 0, color: '#c8402f' }, i, 2)))); let same = 0; shape.slice(1).forEach((s, i) => { if (s === shape[i]) same++; }); expect(same).toBe(0); expect(new Set(shape).size).toBeGreaterThan(shape.length * 0.6); });
  it('keep to the ground that guests walk round', () => {
    const half = CROWD.blocks.booth / 2;
    for (let i = 0; i < 60; i++) for (const g of GRADES) { const p = drawn((q) => drawBooth(q, { x: 0, z: 0, turn: 0, color: '#c8402f' }, i, g)); for (const m of [p.solid, p.glass, p.glow]) m.points.forEach((v, k) => { if (k % 3 !== 1) expect(Math.abs(v), `${i} ${g}`).toBeLessThanOrEqual(half + 0.08); else expect(v).toBeGreaterThanOrEqual(0); }); expect(p.signs.triangles > 0, `${i} ${g}`).toBe(wayOf(i, false) !== 'plain'); }
  });
});

describe('what it all costs', () => {
  it('stays within 300,000 triangles over the plain ones', () => {
    // Before: the stands at each grade, the 180 booths of 64 each, and the stalls.
    GRADES.forEach((g, i) => { const before = [88395, 97932, 101423, 118269][i]! + 180 * 64 + 39634, now = count(drawn((p) => { drawStands(p, stands, map.signs?.stands, () => g); drawBooths(p, booths, () => g); drawStalls(p, stallsOf(map)); })); expect(now - before, `grade ${g}`).toBeLessThan(300000); expect(now).toBeGreaterThan(before); });
  });
  it('gives each of the older game stalls as much as the plainest of the new ones, and no more than the richest', () => {
    const cost = (kind: string): number => count(drawn((p) => drawStalls(p, [{ kind, area: '', x: 0, z: 0, turn: 0 }]))), fresh = ['balloons', 'bottles', 'water-race', 'three-games'].map(cost);
    for (const kind of Object.keys(GAMES.sizes)) { expect(cost(kind), kind).toBeGreaterThan(Math.min(...fresh) * 0.8); expect(cost(kind), kind).toBeLessThan(Math.max(...fresh) * 1.1); }
  });
});
