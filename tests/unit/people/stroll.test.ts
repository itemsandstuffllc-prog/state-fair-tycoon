import { describe, expect, it } from 'vitest';
import { readAddress } from '../../../src/people/address.ts';
import { guestsOf } from '../../../src/people/guests.ts';
import { CLIP_NAMES, isWalk } from '../../../src/people/library.ts';
import { CROWD } from '../../../src/people/settings.ts';
import { gapTo, squareFor } from '../../../src/people/square.ts';
import { Stroll } from '../../../src/people/stroll.ts';

const run = (many: number, seed: number, seconds: number, bit = seconds): Stroll => { const s = new Stroll(guestsOf(seed, many), squareFor(many), seed); for (let t = 0; t < seconds - 1e-9; t += bit) s.advance(bit); return s; };
const where = (s: Stroll): number[][] => s.people.map((p) => [p.x, p.z, p.turn, p.clip]);

describe('the square', () => {
  it('is sixty metres at least and grows with the crowd', () => { expect(squareFor(250).side).toBe(60); const sides = CROWD.counts.map((n) => squareFor(n).side); expect([...sides].sort((a, b) => a - b)).toEqual(sides); for (const [i, n] of CROWD.counts.entries()) expect(sides[i]! ** 2 / n).toBeGreaterThan(4); });
  it('measures the way to a box and to a round spot', () => {
    expect(gapTo({ x: 0, z: 0, turn: 0, wide: 2, deep: 4, round: 0 }, 3, 0)).toBeCloseTo(2);
    expect(gapTo({ x: 0, z: 0, turn: Math.PI / 2, wide: 2, deep: 4, round: 0 }, 3, 0)).toBeCloseTo(1);
    expect(gapTo({ x: 1, z: 0, turn: 0, wide: 0, deep: 0, round: 1 }, 1, 0)).toBe(-1);
  });
  it('keeps the seats and the places before the stage clear of the walkers, and of each other', () => { const s = squareFor(1500), spots = [...s.tables.flat(), ...s.watching, ...s.stage]; for (const p of spots) expect(Math.min(...s.blocks.map((b) => gapTo(b, p.x, p.z)))).toBeLessThan(0); spots.forEach((p, i) => spots.forEach((q, j) => { if (i < j) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.8); })); });
});

describe('the crowd on the square', () => {
  it('never lets anybody stand in a thing or in another person, all through a long run', () => {
    const square = squareFor(1500), s = new Stroll(guestsOf(3, 1500), square, 3), half = square.side / 2;
    for (let t = 0; t < 30; t++) {
      s.advance(4);
      const cells = new Map<string, number[]>();
      s.groups.forEach((g) => { if (!g.stays) for (const m of g.members) { const { x, z } = s.people[m]!; expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(half); for (const b of square.blocks) expect(gapTo(b, x, z)).toBeGreaterThan(0.2); } });
      s.people.forEach((p, i) => { const k = `${Math.floor(p.x)} ${Math.floor(p.z)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k)!.push(i); });
      s.people.forEach((p, i) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of cells.get(`${Math.floor(p.x) + a} ${Math.floor(p.z) + b}`) ?? []) if (j > i) expect(Math.hypot(p.x - s.people[j]!.x, p.z - s.people[j]!.z)).toBeGreaterThan(0.45); });
    }
    // And they still get about.
    const walkers = s.groups.filter((g) => g.mode === 'walk' && !g.stays);
    expect(walkers.filter((g) => g.speed > 0.35).length).toBeGreaterThan(walkers.length * 0.6);
  }, 60000);
  it('is the same for the same seed, however often it is asked', () => {
    const a = where(run(400, 7, 12)), b = where(run(400, 7, 12, 0.25));
    a.forEach((p, i) => p.forEach((v, k) => expect(v).toBeCloseTo(b[i]![k]!, 9)));
    expect(where(run(400, 8, 12))).not.toEqual(a);
  });
  it('does all the ordinary things, and most of it strolls', () => {
    const s = run(1500, 7, 10), doing = new Set(s.people.map((p) => p.clip));
    expect(CLIP_NAMES.filter((_, i) => !doing.has(i))).toEqual([]);
    const walking = s.people.filter((p) => isWalk[p.clip]!).length;
    expect(walking).toBeGreaterThan(600);
  });
  it('tells the crowd where everybody is, moving no faster than they walk', () => {
    const s = run(250, 7, 5), before = new Map<number, [number, number]>();
    let most = 0;
    for (let k = 0; k < 60; k++) s.advance(1 / 60, { put: (i, x, z) => { const old = before.get(i); if (old) most = Math.max(most, Math.hypot(x - old[0], z - old[1]) * 60); before.set(i, [x, z]); }, advance: () => {} });
    expect(before.size).toBe(250);
    expect(most).toBeLessThan(2.4);
  });
});

describe('the address of the page', () => {
  it('sets what it says and leaves the rest', () => {
    expect(readAddress('?people=3000&clothes=1&motion=1&night=0&seed=7')).toEqual({ people: 3000, clothes: true, motion: true, night: false, seed: 7 });
    expect(readAddress('?clothes=0&motion=0&night=1&time=12.5&height=30&at=4,-6&turn=1')).toEqual({ people: 1500, clothes: false, motion: false, night: true, seed: CROWD.seed, time: 12.5, height: 30, at: [4, -6], turn: 1 });
  });
  it('is not upset by nonsense', () => { expect(readAddress('?people=lots&seed=-3&time=x&at=1&height=0')).toEqual({ people: 1500, clothes: true, night: false, seed: CROWD.seed }); expect(readAddress('?people=5200').people).toBe(6000); });
});
