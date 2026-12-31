import { describe, expect, it } from 'vitest';
import { newParts } from '../../../src/grounds/buildings.ts';
import { lotsOf } from '../../../src/grounds/lots.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { drawBooths } from '../../../src/grounds/market.ts';
import { boothsOf } from '../../../src/grounds/layout.ts';
import { STANDS } from '../../../src/grounds/style.ts';
import { drawEmptyLot, drawStand, drawStands, gradesOn, plainGrade, standGround, standLook } from '../../../src/grounds/stands.ts';
import { standsIn as solidStands, solidsOf } from '../../../src/crowd/ground.ts';
import { coversOf } from '../../../src/crowd/cover.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import { placeStands } from '../../../src/day/stand-lots.ts';
import { openFair } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const lotsAt = (start: 'rundown' | 'today', seed = 1) => placeStands(openFair({ ...DEFAULT_SETTINGS, seed, start }));
const run = lotsAt('rundown'), today = lotsAt('today'), copies = map.foodLots.flatMap((r) => standsOf(r, map));

describe('the stands of the fair on the grounds', () => {
  it('are drawn each on its lot, with its own sign and the look of its grade', () => {
    for (const { onLot } of [run, today]) {
      const gradeOf = gradesOn(onLot), all = newParts();
      drawStands(all, copies, map.signs!.stands, gradeOf, onLot);
      const texts = new Set(paintsOf(all.signs).map((q) => JSON.parse(q).text as string));
      onLot.forEach((s, i) => { expect(gradeOf(i)).toBe(s?.grade ?? null); if (s) expect(texts.has(s.sign), s.sign).toBe(true); });
      // One at a time, each is just what the page draws for a stand of that grade in that place.
      for (const i of [0, 7, 55, 119]) if (onLot[i]) { const one = newParts(), want = newParts(); drawStands(one, copies.map((c) => ({ ...c, x: 0, z: 0, turn: 0 })).slice(i, i + 1), [], () => onLot[i]!.grade, [onLot[i]!]); drawStand(want, standLook(0, onLot[i]!.grade), copies[i]!.scale, onLot[i]!.sign); expect(one.solid.triangles).toBe(want.solid.triangles); }
      // Nothing is lettered but the names of the stands that are there.
      const signs = new Set(onLot.flatMap((s) => (s ? [s.sign] : [])));
      for (const t of texts) expect(signs.has(t) || t.trim().length < 2 || /^\W*$/.test(t), t).toBe(true);
    }
  });
  it('leave an empty lot flat, so that the gap shows', () => {
    const p = newParts(); drawEmptyLot({ solid: p.solid });
    expect(Math.max(...p.solid.points.filter((_, i) => i % 3 === 1))).toBeLessThan(1);
    expect(p.solid.triangles).toBeLessThan(80);
    const full = newParts(), half = newParts();
    drawStands(full, copies, [], gradesOn(today.onLot), today.onLot); drawStands(half, copies, [], gradesOn(run.onLot), run.onLot);
    expect(half.solid.triangles).toBeLessThan(full.solid.triangles * 0.75);
    // It never covers more than the room that every lot has.
    expect(STANDS.empty.wide).toBeLessThanOrEqual(STANDS.room.wide); expect(STANDS.empty.deep).toBeLessThanOrEqual(STANDS.room.deep);
  });
  it('take the one grade that an address asks for, and leave the empty lots empty', () => {
    const asked = gradesOn(run.onLot, '?stands=4');
    run.onLot.forEach((s, i) => expect(asked(i)).toBe(s ? 4 : null));
    expect([asked(120), gradesOn(run.onLot)(120)]).toEqual([4, plainGrade()]);
  });
  it('keep their numbers when others are gone', () => {
    const cards = lotsOf(map, gradesOn(run.onLot)), every = lotsOf(map);
    expect(cards.filter((c) => c.number <= 120).map((c) => c.number)).toEqual(run.onLot.flatMap((s, i) => (s ? [i + 1] : [])));
    for (const c of cards) expect(every[c.number - 1]).toMatchObject({ number: c.number, row: c.row, x: c.x, z: c.z });
  });
  it('leave the market booths as they were', () => {
    const booths = map.merchandise.flatMap((r) => boothsOf(r, map)), was = newParts(), now = newParts();
    drawBooths(was, booths, plainGrade, copies.length); drawBooths(now, booths, gradesOn(run.onLot), copies.length);
    expect(now.solid.points).toEqual(was.solid.points);
  });
});

describe('guests among them', () => {
  it('walk over an empty lot, and line up only where a stand is, for what it sells', () => {
    for (const { onLot } of [run, today]) {
      const gradeOf = gradesOn(onLot), walks = new Walks(map, gradeOf, (i) => onLot[i]!.category), lines = walks.places.filter((p) => p.kind === 'stand'), full = onLot.flatMap((s, i) => (s ? [{ s, i }] : []));
      expect(lines).toHaveLength(full.length);
      full.forEach(({ s, i }, k) => { expect(lines[k]!.id).toBe(`${s.lot!.row}-${i + 1}`); expect(lines[k]!.sort).toBe(s.category); });
      expect(solidsOf(map, gradeOf).rings.filter((r) => r.what === 'stand')).toHaveLength(full.length);
      onLot.forEach((s, i) => { if (!s) expect(walks.ground.roomAt(copies[i]!.x, copies[i]!.z), String(i)).toBeGreaterThan(0.3); });
    }
  });
  it('fill the grounds of a half empty fair much as they do a full one', () => {
    for (const { onLot } of [run]) {
      const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'rundown' });
      day.goTo(5);
      // About as many people as when every lot is taken: who is there comes from the simulation, not from the stands that are drawn.
      const [here, full] = [new Walks(map, gradesOn(onLot), (i) => onLot[i]!.category), new Walks(map)].map((walks) => { const crowd = new Crowd(walks, 300, 1); for (let h = 4.2; h < 4.6; h += 0.004) crowd.advance(h, day.crowds, { x: 0, z: 0, heading: 0, across: 60, along: 60, height: 100 }); return crowd.total; }) as [number, number];
      expect(here).toBeGreaterThan(50);
      expect(Math.abs(here - full)).toBeLessThanOrEqual(full * 0.15);
    }
  }, 30_000);
  it('wait out the rain only under awnings that are there', () => {
    const gradeOf = gradesOn(run.onLot), awnings = coversOf(map, gradeOf).filter((c) => c.kind === 'awning'), here = solidStands(map, gradeOf);
    expect(awnings.length).toBeGreaterThan(5);
    for (const a of awnings) expect(here.some((s) => a.id === `${s.row}-${s.index + 1}-awning` && inside([s.x + Math.sin(s.turn) * 1.5, s.z + Math.cos(s.turn) * 1.5], a.dry!))).toBe(true);
    expect(standGround('tent').wide).toBeGreaterThan(5);
  });
});
