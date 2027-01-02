import { Texture, Vector3 } from 'three';
import type { DataTexture, InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { Crowd, levelAt } from '../../../src/people/crowd.ts';
import type { Guest } from '../../../src/people/guests.ts';
import { LEVELS, PEOPLE, clipNumber, paceOf, rowOf, secondsOf, shapeOf, walkFor } from '../../../src/people/library.ts';
import { CROWD } from '../../../src/people/settings.ts';
import { SIDE, TOGETHER } from '../../../src/people/skin.ts';

// The crowd fills lists for the graphics card. They can be read here without one.
const blank = PEOPLE.map(() => new Texture()), crowd = (): Crowd => new Crowd({ pictures: blank, marks: blank, bones: new Texture() as unknown as DataTexture }), SUN = new Vector3(0.5, 0.7, 0.5).normalize(), seen = { x: 0, z: 0, heading: 0, across: 50, along: 50, height: 60 };
const guest = (who: number, more: Partial<Guest> = {}): Guest => ({ who, size: 1, top: 3, bottom: 2, start: 0.25, ...more }), meshOf = (c: Crowd, who: number): InstancedMesh => c.meshOf(who, 'far');
const playOf = (c: Crowd, who: number, i = 0): number[] => [...meshOf(c, who).geometry.getAttribute('play').array.slice(i * 4, i * 4 + 4)], STAND = clipNumber('idle_neutral_01'), WALK = clipNumber('walk_stroll_01');

describe('the crowd', () => {
  it('draws two people of the set with one call, whoever they are, and tells every copy which of them it is', () => {
    const c = crowd();
    PEOPLE.forEach((_, who) => { for (const k of [0, 1]) { const i = who * 2 + k; c.enter(i, guest(who)); c.put(i, who - PEOPLE.length / 2, k, 0, STAND, 0); } });
    c.draw(seen, SUN);
    expect(new Set(PEOPLE.map((_, who) => c.meshOf(who, 'far'))).size).toBe(Math.ceil(PEOPLE.length / TOGETHER));
    // All of them, and the shade.
    expect(c.meshes.filter((m) => m.visible)).toHaveLength(Math.ceil(PEOPLE.length / TOGETHER) + 1);
    PEOPLE.forEach((_, who) => { const mesh = c.meshOf(who, 'far'), side = who % TOGETHER; expect(Math.floor(playOf(c, who, side * 2)[3]! / SIDE)).toBe(side); expect(mesh.instanceMatrix.array[side * 2 * 16 + 12]).toBeCloseTo(who - PEOPLE.length / 2, 5); });
  });
  it('holds every corner of both people in their mesh', () => {
    const c = crowd();
    PEOPLE.forEach((_, who) => LEVELS.forEach((level) => {
      const s = shapeOf(who, level), g = c.meshOf(who, level).geometry, limb = g.getAttribute('limb').array, own = Array.from({ length: limb.length / 3 }, (_v, i) => i).filter((i) => Math.floor(limb[i * 3]! / 100) === who % TOGETHER);
      expect(own).toHaveLength(s.first.length);
      expect([...own.slice(0, 5).map((i) => limb[i * 3]! % 100)]).toEqual([...s.bones].filter((_b, i) => i % 2 === 0).slice(0, 5));
      const from = own[0]!, mine = Array.from(g.index!.array).filter((i) => i >= from && i < from + own.length);
      expect(mine.map((i) => i - from)).toEqual([...s.faces]);
    }));
  });
  it('draws one mesh for each pair in view, however many copies there are', () => {
    const c = crowd();
    for (let i = 0; i < 300; i++) { c.enter(i, guest(i % 2 ? 4 : 9)); c.put(i, (i % 20) - 10, Math.floor(i / 20) - 7, 0, STAND, 0); }
    c.draw(seen, SUN);
    expect(c.shown).toBe(300);
    expect(c.meshes.filter((m) => m.visible)).toHaveLength(3);
    expect(meshOf(c, 4).count).toBe(150);
    expect(new Set(Array.from({ length: 150 }, (_, i) => meshOf(c, 4).instanceMatrix.array[i * 16 + 12]! * 100 + meshOf(c, 4).instanceMatrix.array[i * 16 + 14]!)).size).toBe(150);
  });
  it('leaves out who is out of view, has left, or was never put anywhere', () => {
    const c = crowd();
    for (let i = 0; i < 4; i++) c.enter(i, guest(0));
    c.put(0, 0, 0, 0, STAND, 0); c.put(1, 90, 0, 0, STAND, 0); c.put(2, 1, 0, 0, STAND, 0); c.leave(2);
    c.draw(seen, SUN);
    expect(c.shown).toBe(1);
    expect(() => c.put(9, 0, 0, 0, STAND, 0)).toThrow(/nobody/);
  });
  it('keeps a walk in step with the speed', () => {
    const c = crowd(), who = 0, long = secondsOf(who, WALK), pace = paceOf(who, WALK);
    c.enter(0, guest(who, { size: 1.04 })); c.put(0, 0, 0, 0, WALK, pace * 1.04 * 0.5);
    c.advance(long * 0.6);
    c.draw(seen, SUN);
    // At half the pace, six tenths of a round's time play three tenths of the round.
    expect(playOf(c, who)[1]).toBeCloseTo(rowOf(who, WALK, long * 0.55), 3);
  });
  it('goes over softly from one clip to the next, and starts each guest at a moment of their own', () => {
    const c = crowd(), who = 2;
    c.enter(0, guest(who)); c.enter(1, guest(who, { start: 0.7 }));
    c.put(0, 0, 0, 0, STAND, 0); c.put(1, 2, 0, 0, STAND, 0);
    c.draw(seen, SUN);
    expect(playOf(c, who, 0)[1]).not.toBeCloseTo(playOf(c, who, 1)[1]!, 1);
    c.put(0, 0, 0, 0, WALK, 1);
    const mixes = Array.from({ length: 5 }, () => { c.draw(seen, SUN); const m = playOf(c, who)[2]!; c.advance(CROWD.fade / 4); return m; });
    expect(mixes[0]).toBe(0); expect(mixes[2]).toBeCloseTo(0.5, 3); expect(mixes[4]).toBe(1);
    expect(mixes).toEqual([...mixes].sort((a, b) => a - b));
  });
  it('dresses each guest in their own colours, or in none', () => {
    const c = crowd();
    c.enter(0, guest(1, { top: 5, bottom: 7 })); c.put(0, 0, 0, 0, STAND, 0);
    c.draw(seen, SUN); expect(playOf(c, 1)[3]).toBe((1 % TOGETHER) * SIDE + 5 * 64 + 8);
    c.dyed = false; c.draw(seen, SUN); expect(playOf(c, 1)[3]).toBe((1 % TOGETHER) * SIDE);
  });
  it('puts a cup in the hand of whoever drinks', () => {
    const c = crowd();
    c.enter(0, guest(3)); c.put(0, 0, 0, 0, clipNumber('drink_drinking'), 0); c.draw(seen, SUN);
    expect(c.meshes.filter((m) => m.visible)).toHaveLength(3);
    for (const name of Object.keys(CROWD.held)) expect(clipNumber(name)).toBeGreaterThan(0);
  });
  it('draws everybody once while one level of detail goes over to the next, a part of them at each, with no draw call more', () => {
    const c = crowd(), many = 600; for (let i = 0; i < many; i++) { c.enter(i, guest(i % PEOPLE.length)); c.put(i, (i % 30) - 15, Math.floor(i / 30) - 10, 0, STAND, 0); }
    for (const shares of [[1, 0, 0], [0.5, 0.5, 0], [0, 0.25, 0.75], [0, 0, 1]] as const) {
      c.draw(seen, SUN, { shares }); const drawn = LEVELS.map((level) => [...new Set(PEOPLE.map((_, who) => c.meshOf(who, level)))].reduce((n, mesh) => n + (mesh.visible ? mesh.count : 0), 0));
      expect(drawn.reduce((a, b) => a + b, 0)).toBe(many); shares.forEach((share, l) => expect(Math.abs(drawn[l]! - share * many)).toBeLessThan(many * 0.06));
      expect(PEOPLE.flatMap((_, who) => LEVELS.filter((level) => c.meshOf(who, level).visible))).toHaveLength(PEOPLE.length);
    }
  });
  it('shows less detail from higher up', () => { expect([20, 60, 300].map(levelAt)).toEqual([...LEVELS]); });
  it('finds the walk that suits a speed', () => { for (const who of [0, 8, 14]) { expect(walkFor(who, 0.3)).toBe(clipNumber('walk_stroll_02')); expect(walkFor(who, 1.4)).toBe(clipNumber('walk_neutral_01')); } });
});

describe('the shade of somebody on a stage', () => {
  it('lies on the deck, as long as on the ground', () => {
    const c = crowd(), shade = c.shades;
    c.enter(0, guest(0)); c.enter(1, guest(0));
    c.put(0, 0, 0, 0, STAND, 0); c.put(1, 4, 0, 0, STAND, 0, 1.1, 1.1);
    c.draw(seen, SUN);
    const m = shade.instanceMatrix.array;
    expect(m[13]).toBeCloseTo(0.02, 6); expect(m[16 + 13]).toBeCloseTo(1.12, 6);
    expect(Math.hypot(m[16 + 8]!, m[16 + 10]!)).toBeCloseTo(Math.hypot(m[8]!, m[10]!), 6);
  });
});
