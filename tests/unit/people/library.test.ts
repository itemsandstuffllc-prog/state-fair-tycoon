import { describe, expect, it } from 'vitest';
import data from '../../../src/people/people.json';
import { cornerAt } from '../../../src/people/bones.ts';
import { BONES, CLIP_NAMES, LEVELS, PEOPLE, brightnessOf, clipNumber, framePicture, frameOf, isChild, isWalk, paceOf, rowOf, secondsOf, shapeOf, tallOf } from '../../../src/people/library.ts';

const picture = framePicture(), WALKS = CLIP_NAMES.flatMap((_, i) => (isWalk[i] ? [i] : [])), ALL = PEOPLE.map((_, i) => i);
const boneAt = (who: number, row: number, bone: number): number[] => { const o = (row * picture.width + (who * BONES + bone) * 2) * 4; return [...picture.values.subarray(o, o + 8)]; };
const corner = (who: number, shape: ReturnType<typeof shapeOf>, i: number, row: number): [number, number, number] => cornerAt(frameOf(who), picture.values, row * picture.width * 4 + who * BONES * 8, [...shape.points.subarray(i * 3, i * 3 + 3)], [shape.bones[i * 2]!, shape.bones[i * 2 + 1]!], shape.first[i]!);

describe('the baked people', () => {
  it('are twelve adults and four children, half of each build', () => {
    expect(PEOPLE).toHaveLength(16);
    expect(ALL.filter(isChild)).toHaveLength(4);
    const sets = Object.values(data.people).map((p) => p.set);
    expect(sets.filter((s) => s === 'm')).toHaveLength(8);
    for (const who of ALL) { expect(tallOf(who)).toBeGreaterThan(isChild(who) ? 1.2 : 1.6); expect(tallOf(who)).toBeLessThan(isChild(who) ? 1.6 : 2); }
  });
  it('have good bones, weights and triangles at every level', () => {
    for (const who of ALL) for (const level of LEVELS) {
      const s = shapeOf(who, level), n = s.first.length;
      expect(Math.max(...s.bones)).toBeLessThan(BONES);
      expect(s.first.every((w) => w >= 0.49 && w <= 1)).toBe(true);
      expect(Math.max(...s.faces)).toBe(n - 1);
      expect(s.uvs.every((v) => v >= 0 && v <= 1)).toBe(true);
      for (let i = 0; i < n; i++) expect(Math.hypot(...s.normals.subarray(i * 3, i * 3 + 3))).toBeCloseTo(1, 4);
    }
    const count = (who: number, level: 'near' | 'far' | 'tiny'): number => shapeOf(who, level).faces.length / 3;
    for (const who of ALL) { expect(count(who, 'near')).toBeLessThan(2700); expect(count(who, 'far')).toBeLessThan(480); expect(count(who, 'tiny')).toBeLessThan(200); }
  });
  it('wear a top, and a bottom but for the one in a dress', () => { for (const who of ALL) { expect(brightnessOf(who)[0]).toBeGreaterThan(0); if (PEOPLE[who] !== 'f11') expect(brightnessOf(who)[1]).toBeGreaterThan(0); } });
  it('stand on the ground when they stand', () => {
    const clip = clipNumber('idle_neutral_01');
    for (const who of ALL) { const s = shapeOf(who, 'near'), low = Math.min(...Array.from(s.first, (_, i) => corner(who, s, i, rowOf(who, clip, 0))[1])); expect(Math.abs(low)).toBeLessThan(0.015); }
  });
});

describe('the baked clips', () => {
  it('end in the pose they begin in, for everybody', () => {
    for (const who of ALL) CLIP_NAMES.forEach((_, clip) => { const a = rowOf(who, clip, 0), b = rowOf(who, clip, secondsOf(who, clip)); for (let bone = 0; bone < BONES; bone++) { const p = boneAt(who, a, bone), q = boneAt(who, b, bone), same = Math.abs(p.slice(4).reduce((n, v, i) => n + v * q[i + 4]!, 0)); for (let k = 0; k < 3; k++) expect(Math.abs(p[k]! - q[k]!)).toBeLessThan(0.004); expect(same).toBeGreaterThan(0.99999); } });
  });
  it('take each walk as far in a round as its speed says', () => {
    for (const who of ALL) for (const clip of WALKS) { const p = Object.values(data.people)[who]!, c = (data.clips as unknown as Record<string, Record<string, { travel: number; leg: number }>>)[CLIP_NAMES[clip]!]![p.set]!; expect(paceOf(who, clip) * secondsOf(who, clip)).toBeCloseTo((c.travel * p.leg) / c.leg, 9); }
  });
  it('go at a stroll, and children slower than adults of their build', () => {
    for (const who of ALL) for (const clip of WALKS) { const v = paceOf(who, clip); expect(v).toBeGreaterThan(0.4); expect(v).toBeLessThan(1.3); }
    for (const clip of WALKS) { expect(paceOf(PEOPLE.indexOf('cm1'), clip)).toBeLessThan(paceOf(PEOPLE.indexOf('m01'), clip) * 0.9); expect(paceOf(PEOPLE.indexOf('cf1'), clip)).toBeLessThan(paceOf(PEOPLE.indexOf('f01'), clip) * 0.9); }
  });
  it('keep a planted foot in its place', () => {
    // While heel and ball are both down, the ball of the foot should not move over the ground as the person goes forward.
    const slips: number[] = [];
    for (const who of ALL) {
      const s = shapeOf(who, 'near');
      for (const clip of WALKS) for (const foot of [12, 20]) {
        const n = Math.round(rowOf(who, clip, 99) - rowOf(who, clip, 0)), from = rowOf(who, clip, 0), step = (paceOf(who, clip) * secondsOf(who, clip)) / n, sole = Array.from(s.first, (_, i) => i).filter((i) => s.points[i * 3 + 1]! < 0.015 && (s.bones[i * 2] === foot || s.bones[i * 2] === foot + 1)), z = (i: number): number => s.points[i * 3 + 2]!, toe = Math.max(...sole.map(z)), heel = sole.reduce((a, b) => (z(b) < z(a) ? b : a)), ball = sole.filter((i) => z(i) < toe - 0.05).reduce((a, b) => (z(b) > z(a) ? b : a));
        const down = (f: number): boolean => corner(who, s, ball, from + (f % n))[1] < 0.018 && corner(who, s, heel, from + (f % n))[1] < 0.03;
        let first = 0, run: number[] = [], best: number[] = [];
        while (first < n && down(first)) first++;
        for (let f = first; f <= first + n; f++) { if (down(f)) run.push(corner(who, s, ball, from + (f % n))[2] + step * f); else { if (run.length > best.length) best = run; run = []; } }
        if (best.length > 3) slips.push(Math.max(...best) - Math.min(...best));
      }
    }
    slips.sort((a, b) => a - b);
    expect(slips.length).toBeGreaterThan(90);
    expect(slips[slips.length >> 1]!).toBeLessThan(0.005);
    expect(slips[Math.floor(slips.length * 0.9)]!).toBeLessThan(0.014);
    // The library's own fastest walk slides its left foot a little.
    expect(slips.at(-1)!).toBeLessThan(0.025);
  });
  it('are known by name', () => { expect(() => clipNumber('walk_drunk')).toThrow(/no clip/); });
});
