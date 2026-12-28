import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { ANIMALS } from '../../../src/grounds/animals.ts';
import { readAddress } from '../../../src/grounds/camera.ts';
import { inView } from '../../../src/grounds/camera.ts';
import { facesCamera } from '../../../src/grounds/flock.ts';
import { pensOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { animalsIn, cornersOf, FARM } from '../../../src/grounds/pens.ts';
import { inside } from '../../../src/grounds/shapes.ts';

const map = sceneMap(readMap(data)), pens = pensOf(map), code = animalsIn(pens);

describe('the three ways to make an animal', () => {
  it('are chosen in the page\'s address, and an answer it does not know is left out', () => {
    expect(readAddress('?animals=realistic').animals).toBe('realistic');
    expect(readAddress('?animals=modeled').animals).toBe('modeled');
    expect(readAddress('?animals=code').animals).toBe('code');
    expect(readAddress('?animals=stuffed').animals).toBeUndefined();
  });
  it('share their pens: one built in code only stands where its kind lives', () => {
    for (const a of code) expect(pens.some((p) => p.barn === a.barn && p.kinds.includes(a.kind) && inside([a.x, a.z], cornersOf(p)))).toBe(true);
    expect(new Set(code.map((a) => a.kind))).toEqual(new Set(Object.keys(ANIMALS)));
  });
});

describe('the pens and what is in them', () => {
  it('have a trough or a dish, clear of the fences and of each other', () => {
    for (const p of pens) {
      expect(p.fits.length).toBeGreaterThan(0);
      p.fits.forEach((f, i) => {
        const w = f.round || f.wide / 2, d = f.round || f.deep / 2;
        expect(Math.abs(f.u) + w).toBeLessThan(p.wide / 2); expect(Math.abs(f.v) + d).toBeLessThan(p.deep / 2);
        for (const g of p.fits.slice(i + 1)) expect(Math.abs(f.u - g.u) > w + (g.round || g.wide / 2) || Math.abs(f.v - g.v) > d + (g.round || g.deep / 2)).toBe(true);
      });
    }
  });
  it('are smaller for small animals, side by side where one large pen was', () => {
    const small = pens.filter((p) => p.small && !p.yard), large = pens.filter((p) => !p.small && !p.yard);
    expect(small.length).toBeGreaterThan(10);
    for (const p of small) expect(p.kinds.every((k) => FARM.small.kinds.includes(k))).toBe(true);
    expect(Math.max(...small.map((p) => p.wide))).toBeLessThan(Math.min(...large.map((p) => p.wide)) * 0.6);
    small.forEach((p, i) => { for (const q of small.slice(i + 1)) expect(inside([q.x, q.z], cornersOf(p))).toBe(false); });
  });
});

describe('what is left out of the picture', () => {
  const seen = { x: 10, z: 20, heading: 0.5, across: 30, along: 20, height: 25 };
  it('is everything outside the view, and nothing inside it', () => {
    const s = Math.sin(0.5), c = Math.cos(0.5), at = (across: number, along: number): { x: number; z: number } => ({ x: 10 + across * c + along * s, z: 20 - across * s + along * c });
    expect(inView(seen, at(0, 0), 0)).toBe(true); expect(inView(seen, at(29, 19), 0)).toBe(true); expect(inView(seen, at(-29, -19), 0)).toBe(true);
    expect(inView(seen, at(31, 0), 0)).toBe(false); expect(inView(seen, at(0, 21), 0)).toBe(false); expect(inView(seen, at(31, 0), 2)).toBe(true);
  });
  it('is a pen whose roof stands between it and the camera, but never a yard', () => {
    expect(facesCamera({ turn: 0.5, yard: false }, 0.5)).toBe(true);
    expect(facesCamera({ turn: 0.5 + Math.PI, yard: false }, 0.5)).toBe(false);
    expect(facesCamera({ turn: 0.5 + Math.PI, yard: true }, 0.5)).toBe(true);
  });
});
