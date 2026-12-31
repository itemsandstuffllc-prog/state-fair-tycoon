import { describe, expect, it } from 'vitest';
import { solidsOf } from '../../../src/crowd/ground.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { stallsIn } from '../../../src/day/stalls.ts';
import { parkedCarts } from '../../../src/grounds/carts.ts';
import { stallGround } from '../../../src/grounds/games.ts';
import { fencesOf, furnitureOf, stallPlacesOf, stallsOf, takenGround, withStalls } from '../../../src/grounds/layout.ts';
import { lotsOf } from '../../../src/grounds/lots.ts';
import { StallPlay } from '../../../src/grounds/play.ts';
import { openFair } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const stalls = stallsIn(openFair({ ...DEFAULT_SETTINGS, start: 'rundown' })), here = withStalls(map, stalls.map((s) => s.id));

describe('the grounds of a fair with fewer game stalls', () => {
  it('are laid out as they are with all of them, with bare ground where the others would stand', () => {
    expect(furnitureOf(here)).toEqual(furnitureOf(map)); expect(fencesOf(here)).toEqual(fencesOf(map)); expect(parkedCarts(here)).toEqual(parkedCarts(map));
    const gone = stallPlacesOf(here).filter((p) => !stallsOf(here).includes(p)), taken = takenGround(here), ground = solidsOf(here);
    expect(gone.length).toBe(stallPlacesOf(map).length - stalls.length);
    for (const p of gone) { expect(taken.free([p.x, p.z]), p.id).toBe(false); expect(ground.rounds.every((r) => Math.hypot(r.at[0] - p.x, r.at[1] - p.z) > r.r)).toBe(true); }
  });
  it('have guests to play only at those that are there, and nothing in their way where there is none', () => {
    const areas = [...new Set(stallPlacesOf(map).map((s) => s.area))], mine = new Walks(here).places.filter((p) => p.kind === 'game' && areas.some((a) => p.id.startsWith(`${a}-`)));
    expect(mine.map((p) => p.id).sort()).toEqual(stallsOf(here).map((s) => `${s.area}-${s.kind}`).sort());
    expect(solidsOf(here).rings.filter((r) => r.what === 'stall')).toHaveLength(stalls.length);
    expect(stallGround(stallsOf(here)[0]!.kind).wide).toBeGreaterThan(0);
  });
  it('keep the number of every lot, and hang no card where there is no stall', () => {
    const all = lotsOf(map), few = lotsOf(here); expect(few).toHaveLength(all.length - stallPlacesOf(map).length + stalls.length);
    for (const l of few) expect(all.find((m) => m.x === l.x && m.z === l.z)!.number).toBe(l.number);
  });
  it('move only the parts of the stalls that are there', () => { const names = (m: typeof map): string => new StallPlay(stallsOf(m)).meshes.map((x) => x.name).join(' '); expect(names(map)).toContain('ring'); expect(names(here)).not.toContain('ring'); });
});
