import { describe, expect, it } from 'vitest';
import { levelFor, peopleSetting } from '../../../src/crowd/address.ts';
import { UMBRELLA, bodyShape, speckShape, thingShape } from '../../../src/grounds/body.ts';
import { THINGS, WEAR, makeParty } from '../../../src/crowd/looks.ts';
import type { Person } from '../../../src/crowd/looks.ts';
import { detailAt, sizeAt } from '../../../src/grounds/people.ts';
import { CROWD } from '../../../src/crowd/settings.ts';

const many = (kind: number, n = 3000): Person[][] => Array.from({ length: n }, (_, i) => makeParty(7, i + kind * 10000, kind));
/** How far two lists of names are from having nothing to do with each other, from 0 to 1. */
function tied(pairs: readonly (readonly [string | number, string | number])[]): number {
  const a = new Map<unknown, number>(), b = new Map<unknown, number>(), both = new Map<string, number>(), n = pairs.length;
  for (const [x, y] of pairs) { a.set(x, (a.get(x) ?? 0) + 1); b.set(y, (b.get(y) ?? 0) + 1); both.set(`${x}|${y}`, (both.get(`${x}|${y}`) ?? 0) + 1); }
  let chi = 0;
  for (const [x, p] of a) for (const [y, q] of b) { const want = (p * q) / n; chi += ((both.get(`${x}|${y}`) ?? 0) - want) ** 2 / want; }
  return Math.sqrt(chi / n / Math.max(1, Math.min(a.size, b.size) - 1));
}

describe('who comes', () => {
  it('is the same party for the same seed and number', () => {
    expect(makeParty(3, 40, 0)).toEqual(makeParty(3, 40, 0));
    expect(makeParty(3, 41, 0)).not.toEqual(makeParty(3, 40, 0));
    expect(makeParty(4, 40, 0)).not.toEqual(makeParty(3, 40, 0));
  });
  it('is a family with somebody grown and a child, grown-ups, older people or teens', () => {
    for (const p of many(0)) { expect(p.some((q) => q.age > 1)).toBe(true); expect(p.some((q) => q.age < 2)).toBe(true); expect(p.length).toBeGreaterThan(1); }
    expect(many(1, 300).flat().every((p) => p.age === 2)).toBe(true);
    expect(many(2, 300).flat().every((p) => p.age === 3)).toBe(true);
    expect(many(3, 300).flat().every((p) => p.age === 1)).toBe(true);
    for (const k of [0, 1, 2, 3]) { const sizes = many(k).map((p) => p.length); expect(Math.max(...sizes)).toBeLessThanOrEqual(4); expect(new Set(sizes).size).toBeGreaterThan(2); }
  });
  it('has skin, hair and clothes that know nothing of each other, or of the kind of party', () => {
    const all = [0, 1, 2, 3].flatMap((k) => many(k, 2500).flatMap((p) => p.map((q) => ({ ...q, kind: k })))), young = all.filter((p) => p.age < 3);
    for (const pairs of [all.map((p) => [p.skin, p.top] as const), all.map((p) => [p.skin, p.legs] as const), all.map((p) => [p.skin, p.kind] as const), all.map((p) => [p.skin, p.thing ?? ''] as const), all.map((p) => [p.skin, p.wear & WEAR.cap] as const), young.map((p) => [p.skin, p.hair] as const), young.map((p) => [p.hair, p.top] as const), all.map((p) => [p.top, p.kind] as const)]) expect(tied(pairs)).toBeLessThan(0.04);
    for (const [list, key] of [[CROWD.looks.skin, 'skin'], [CROWD.looks.tops, 'top'], [CROWD.looks.legs, 'legs']] as const) for (const c of list) { const n = all.filter((p) => p[key] === c).length / all.length; expect(n * list.length).toBeGreaterThan(0.85); expect(n * list.length).toBeLessThan(1.15); }
  });
  it('gives strollers only to parties with a small child, and hands only to neighbours', () => {
    let strollers = 0, hands = 0;
    for (const p of [0, 1, 2, 3].flatMap((k) => many(k, 1500))) {
      if (p.some((q) => q.thing === 'stroller')) { strollers++; expect(p.some((q) => q.age === 0)).toBe(true); expect(p.filter((q) => q.thing === 'stroller')).toHaveLength(1); }
      for (const q of p) if (q.hand && q.age === 0) { hands++; const by = p.find((o) => o !== q && o.hand === -q.hand && Math.abs(o.right - q.right) < 0.55); expect(by).toBeDefined(); }
      p.forEach((a, i) => { for (const b of p.slice(i + 1)) expect(Math.hypot(a.right - b.right, a.ahead - b.ahead)).toBeGreaterThan(0.4); });
    }
    expect(strollers).toBeGreaterThan(200); expect(hands).toBeGreaterThan(300);
  });
});

describe('how people are drawn', () => {
  it('has three shapes, each a good deal lighter than the last', () => {
    const count = (g: ReturnType<typeof speckShape>): number => g.index!.count / 3, full = count(bodyShape(true)), middle = count(bodyShape(false)), speck = count(speckShape());
    expect(full).toBeLessThan(520); expect(middle).toBeLessThan(full * 0.45); expect(speck).toBeLessThan(26);
    const limbs = thingShape().getAttribute('limb'), kinds = new Set(Array.from({ length: limbs.count }, (_, i) => limbs.getZ(i)));
    expect([...kinds].sort()).toEqual([...THINGS.map((_, i) => i), UMBRELLA]);
  });
  it('goes over from one shape to the next little by little, and always draws somebody in full', () => {
    for (const level of ['low', 'medium', 'high', 'top'] as const) {
      let last = detailAt(20, level);
      expect(last).toEqual({ full: 1, middle: 0, speck: 0 });
      for (let h = 20; h < 2000; h += 0.5) { const d = detailAt(h, level); expect(d.full + d.middle + d.speck).toBeCloseTo(1, 9); expect(Math.min(d.full, d.middle, d.speck)).toBeGreaterThanOrEqual(-1e-12); expect(Math.abs(d.full - last.full)).toBeLessThan(0.05); expect(Math.abs(d.speck - last.speck)).toBeLessThan(0.05); last = d; }
      expect(last.speck).toBe(1);
    }
  });
  it('never lets somebody get smaller than a pixel or two', () => {
    expect(sizeAt(20)).toBe(1);
    for (const pixels of [0.55, 0.8, 1, 2, 5]) expect(1.7 * pixels * sizeAt(pixels)).toBeGreaterThan(2);
  });
});

describe('what the address asks for', () => {
  it('takes a level by name, nobody, or nothing', () => {
    expect(['?people=low', '?people=top&day=4', '?people=none', '?people=9', '?people=constructor', ''].map(peopleSetting)).toEqual(['low', 'top', 'none', null, null, null]);
    expect([levelFor(true), levelFor(false)]).toEqual(['low', 'high']);
  });
});
