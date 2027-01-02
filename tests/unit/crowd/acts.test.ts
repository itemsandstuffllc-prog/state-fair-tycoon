import { Texture, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ACTS, SEATED, clipFor, clipsOf, drawFor, keepFor, walkOf } from '../../../src/crowd/acts.ts';
import type { Act } from '../../../src/crowd/acts.ts';
import type { Crowd, Figures } from '../../../src/crowd/crowd.ts';
import type { Folk } from '../../../src/crowd/folk.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { RealPeople, sharesAt } from '../../../src/grounds/realistic.ts';
import { CLIP_NAMES, LEVELS, PEOPLE, clipNumber, framePicture, isWalk, paceOf, rowOf, secondsOf, shapeOf } from '../../../src/people/library.ts';
import { SIDE, TOGETHER, bonesTexture } from '../../../src/people/skin.ts';

const still = ACTS.filter((a) => a !== 'walk') as Exclude<Act, 'walk'>[], names = (act: Exclude<Act, 'walk'>): string[] => clipsOf(act).map((c) => CLIP_NAMES[c]!);

describe('the clip for what a figure does', () => {
  it('is always one of the fifteen, and never a walk or a seat for somebody who stands', () => {
    expect(CLIP_NAMES).toHaveLength(15);
    for (const act of still) { expect(clipsOf(act).length, act).toBeGreaterThan(0); for (const many of [1, 2, 4]) for (let s = 0; s < 1; s += 0.01) { const c = clipFor(act, many, s); expect(CLIP_NAMES[c]).toBeDefined(); expect(isWalk[c]).toBe(false); expect(c).not.toBe(SEATED); expect(clipsOf(act)).toContain(c); } }
    for (let who = 0; who < PEOPLE.length; who++) for (const v of [0.4, 0.9, 1.3, 2]) expect(isWalk[walkOf(who, v)]).toBe(true);
  });
  it('fits what is done', () => {
    expect(names('eat')).toContain('drink_drinking'); expect(names('talk')).toContain('gestic_talk_relaxed_01'); expect(names('line')).toContain('cell_phone_textmessage'); expect(names('stage')).toEqual(expect.arrayContaining(['cheer_01', 'claphands_01']));
    for (const act of still) if (act !== 'eat') expect(names(act), act).not.toContain('drink_drinking');
    // Nobody talks to themselves.
    for (const act of still) for (let s = 0; s < 1; s += 0.01) expect(CLIP_NAMES[clipFor(act, 1, s)]).not.toMatch(/talk/);
  });
  it('is drawn from the seed, the figure and the turn, evenly', () => {
    const draws = Array.from({ length: 20000 }, (_, i) => drawFor(7, i % 500, Math.floor(i / 500)));
    expect(drawFor(7, 3, 2)).toBe(drawFor(7, 3, 2));
    for (let k = 0; k < 10; k++) expect(draws.filter((d) => Math.floor(d * 10) === k).length / 2000).toBeGreaterThan(0.9);
    expect(keepFor(0)).toBeGreaterThan(3);
  });
});

describe('the realistic people of the page', () => {
  const wardrobe = { pictures: PEOPLE.map(() => new Texture()), marks: PEOPLE.map(() => new Texture()), bones: bonesTexture(framePicture()) }, seen: Seen = { x: 0, z: 0, heading: 0, across: 30, along: 30, height: 20 }, SUN = new Vector3(0, 1, 0);
  const folk = (who: number, more: Partial<Folk> = {}): Folk => ({ guest: { who, size: 1, top: 1, bottom: 1, start: 0 }, number: 0, age: 2, tall: 1, wide: 1, thing: null, tint: '#d8402f', arms: 0, hand: 0, right: 0, ahead: 0, skin: '', hair: '', top: '', legs: '', hat: '', wear: 0, ...more });
  /** A crowd of one or more figures that does as it is told. */
  const fake = (who: Folk[]): { crowd: Crowd; figures: Figures } => { const n = who.length, f = (k = 1): Float32Array => new Float32Array(n * k), figures: Figures = { pose: f(4), move: f(4), speed: f(), pace: f().fill(1.2), act: new Uint8Array(n), many: new Uint8Array(n).fill(1), seat: f(), floor: f(), brolly: new Uint8Array(n), count: n }; who.forEach((_, i) => { figures.move[i * 4 + 3] = i; figures.pose[i * 4] = i; }); return { crowd: { most: n + 9, who, figures, show: () => figures } as unknown as Crowd, figures }; };
  const playOf = (p: RealPeople, who: number): number[] => [...p.drawn.meshOf(who, 'near').geometry.getAttribute('play').array.slice(0, 4)];

  it('steps exactly as far as it goes over the ground', () => {
    for (const who of [0, 8, 13]) for (const speed of [0.7, 1.2, 1.7]) {
      const { crowd, figures } = fake([folk(who)]), p = new RealPeople(crowd, 'high', wardrobe, 1), clip = walkOf(who, 1.2), long = secondsOf(who, clip), dt = 0.2;
      figures.speed[0] = speed;
      p.update(seen, 40, SUN, false, 10); p.update(seen, 40, SUN, false, 10 + dt);
      const gone = ((playOf(p, who)[1]! - rowOf(who, clip, 0)) / (rowOf(who, clip, long) - rowOf(who, clip, 0))) * long * paceOf(who, clip);
      expect(gone).toBeCloseTo(speed * dt, 3);
    }
  });
  it('gestures at natural speed however fast the day runs, and walks as fast as the day does', () => {
    const stand = [1, 2, 4].map((fast) => { const { crowd, figures } = fake([folk(3)]), p = new RealPeople(crowd, 'high', wardrobe, 1); figures.act[0] = ACTS.indexOf('rest'); p.update(seen, 40, SUN, false, 10, 5); p.update(seen, 40, SUN, false, 10 + 0.1 * fast, 5.1); return playOf(p, 3)[1]!; });
    expect(stand[1]).toBeCloseTo(stand[0]!, 6); expect(stand[2]).toBeCloseTo(stand[0]!, 6);
    const walk = [1, 2, 4].map((fast) => { const { crowd, figures } = fake([folk(3)]), p = new RealPeople(crowd, 'high', wardrobe, 1), from = rowOf(3, walkOf(3, 1.2), 0); figures.speed[0] = 1.2; p.update(seen, 40, SUN, false, 10, 5); p.update(seen, 40, SUN, false, 10 + 0.1 * fast, 5.1); return playOf(p, 3)[1]! - from; });
    expect(walk[1]! / walk[0]!).toBeCloseTo(2, 3); expect(walk[2]! / walk[0]!).toBeCloseTo(4, 3);
  });
  it('sits only where there is a seat, and goes from one clip to the next softly', () => {
    const { crowd, figures } = fake([folk(4)]), p = new RealPeople(crowd, 'high', wardrobe, 1);
    figures.act[0] = ACTS.indexOf('stage'); figures.seat[0] = 0.5;
    p.update(seen, 40, SUN, false, 10);
    expect(playOf(p, 4)[1]).toBeCloseTo(rowOf(4, SEATED, 0), 3);
    figures.seat[0] = 0; p.update(seen, 40, SUN, false, 10.1);
    expect(playOf(p, 4)[2]).toBeLessThan(0.5); expect(playOf(p, 4)[1]).not.toBeCloseTo(rowOf(4, SEATED, 0), 0);
  });
  it('leaves out who is gone or out of sight, and takes in who gets a number after them', () => {
    const who = [folk(1), folk(2)], { crowd, figures } = fake(who), p = new RealPeople(crowd, 'high', wardrobe, 1);
    p.update(seen, 40, SUN, false, 1); expect(p.drawn.shown).toBe(2);
    figures.count = 1; p.update(seen, 40, SUN, false, 1.1); expect(p.drawn.shown).toBe(1);
    figures.count = 2; who[1] = folk(3); p.update(seen, 40, SUN, false, 1.2);
    expect(p.drawn.shown).toBe(2);
    // Numbers 1 and 3 are there, and 2 is gone. Nobody else is in their meshes, at any level of detail.
    PEOPLE.forEach((_, who) => { const mesh = p.drawn.meshOf(who, 'near'); expect(LEVELS.reduce((n, level) => n + p.drawn.meshOf(who, level).count, 0)).toBe([1, 3].filter((k) => p.drawn.meshOf(k, 'near') === mesh).length); });
    expect(Math.floor(playOf(p, 3)[3]! / SIDE)).toBe(3 % TOGETHER);
  });
  it('takes one draw call for all strollers and balloons', () => {
    const { crowd } = fake([folk(1, { thing: 'stroller' }), folk(2, { thing: 'balloon' }), folk(3)]), p = new RealPeople(crowd, 'high', wardrobe, 1);
    p.update(seen, 40, SUN, false, 1);
    expect(p.meshes.filter((m) => m.visible)).toHaveLength(new Set([1, 2, 3].map((who) => p.drawn.meshOf(who, 'near'))).size + 1 + 1);
  });
  it('goes over to the plainer people earlier where many more are drawn, so that a view never takes over 200,000 triangles more than it did with 6,000', () => {
    const many = LEVELS.map((level) => shapeOf(0, level).faces.length / 3), cost = (share: readonly number[]): number => share.reduce((n, s, l) => n + s * many[l]!, 0);
    // How many people the food street showed with 6,000 on the busiest night, from the page itself: 255 from 27 m and 530 from 54 m. The view comes no closer than 24 m, and below 80 m the street fills it.
    const more = CROWD.levels.high / 6000;
    for (let h = 24; h < 80; h++) { const each = h < 40 ? 255 / 27 ** 2 : 530 / 54 ** 2, t = Math.min(1, Math.max(0, (40 - h) / 10)), before = each * h * h * (h < 30 ? many[0]! : h < 40 ? many[0]! * Math.sign(t) + many[1]! : many[1]!); expect(each * more * h * h * cost(sharesAt(h, 'high')) - before, String(h)).toBeLessThan(200_000); }
    for (let h = 12; h < 200; h++) for (const level of ['top', 'ultra'] as const) expect(sharesAt(h, level)).toEqual(sharesAt(h, 'high'));
  });
  it('goes over from one level of detail to the next little by little', () => {
    for (const level of ['low', 'high'] as const) { let last = sharesAt(8, level); expect(last).toEqual([1, 0, 0]); for (let h = 8; h < 2000; h += 0.25) { const s = sharesAt(h, level); expect(s.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9); s.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(0); expect(Math.abs(v - last[i]!)).toBeLessThan(0.05); }); last = s; } expect(last).toEqual([0, 0, 1]); }
  });
  it('plays every clip there is a use for', () => { expect(new Set([...still.flatMap(clipsOf), SEATED]).size + isWalk.filter(Boolean).length).toBe(CLIP_NAMES.length); expect(clipNumber('wave_01')).toBeGreaterThan(0); });
});
