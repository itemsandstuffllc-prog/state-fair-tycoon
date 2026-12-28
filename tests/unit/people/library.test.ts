import { describe, expect, it } from 'vitest';
import data from '../../../src/people/people.json';
import notices from '../../../THIRD-PARTY-NOTICES.md?raw';
import { CREDITS } from '../../../src/credits.ts';
import recipes from '../../../tools/people/people.json';
import { cornerAt } from '../../../src/people/bones.ts';
import { BONES, CLIP_NAMES, LEVELS, PEOPLE, brightnessOf, clipNumber, framePicture, frameOf, isChild, isWalk, paceOf, rowOf, secondsOf, shapeOf, tallOf } from '../../../src/people/library.ts';

const picture = framePicture(), WALKS = CLIP_NAMES.flatMap((_, i) => (isWalk[i] ? [i] : [])), ALL = PEOPLE.map((_, i) => i);
const boneAt = (who: number, row: number, bone: number): number[] => { const o = (row * picture.width + (who * BONES + bone) * 2) * 4; return [...picture.values.subarray(o, o + 8)]; };
const corner = (who: number, shape: ReturnType<typeof shapeOf>, i: number, row: number): [number, number, number] => cornerAt(frameOf(who), picture.values, row * picture.width * 4 + who * BONES * 8, [...shape.points.subarray(i * 3, i * 3 + 3)], [shape.bones[i * 2]!, shape.bones[i * 2 + 1]!], shape.first[i]!);

describe('the baked people', () => {
  it('are everybody the list of the bake names, in its order', () => { expect(PEOPLE).toEqual(Object.keys(recipes.people)); expect(new Set(Object.values(recipes.people).map((p) => p.folder)).size).toBe(PEOPLE.length); });
  it('are as many women as men and as many girls as boys, all from the everyday folders', () => {
    const sets = (young: boolean): string[] => Object.values(recipes.people).filter((p) => ('child' in p) === young).map((p) => p.set);
    for (const young of [true, false]) expect(sets(young).filter((s) => s === 'm').length * 2).toBe(sets(young).length);
    expect(ALL.filter((who) => !isChild(who)).length).toBeGreaterThanOrEqual(18); expect(ALL.filter(isChild).length).toBe(sets(true).length);
    for (const p of Object.values(recipes.people)) expect(p.folder).toMatch('child' in p ? /^Children\/(Fem|M)ale_Child_\d+$/ : /^Adults\/(Fem|M)ale_Adult_\d+$/);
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
  it('wear a top, and a bottom but for those whose clothes are of one piece', () => {
    Object.values(recipes.people as Record<string, { cloth?: { without?: number[] } }>).forEach((p, who) => [1, 2].forEach((kind) => { const bright = brightnessOf(who)[kind - 1]!; if (p.cloth?.without?.includes(kind)) expect(bright).toBe(0); else expect(bright).toBeGreaterThan(0); }));
  });
  it('are as many as the credits and the notices say', () => {
    const say = (n: number): string => ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n % 10]!, tens = (n: number): string => (n < 10 ? say(n) : `twenty${n % 10 ? `-${say(n)}` : ''}`), kids = ALL.filter(isChild).length;
    expect(ALL.length).toBeLessThan(30); expect(ALL.length - kids).toBeGreaterThanOrEqual(20);
    expect(CREDITS.find((c) => c.what === 'People')!.text.toLowerCase()).toMatch(new RegExp(`^${tens(ALL.length)} people`));
    expect(notices).toContain(`Its avatars: ${tens(ALL.length - kids)} adults and ${tens(kids)} children`);
  });
  it('have a picture and its marks each, and none is left over', () => {
    const files = Object.keys(import.meta.glob('../../../src/people/pictures/*.webp', { query: '?url', eager: false })).map((f) => f.split('/').at(-1)!).sort();
    expect(files).toEqual(PEOPLE.flatMap((p) => [`${p}-marks.webp`, `${p}.webp`]).sort());
  });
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
