import { describe, expect, it } from 'vitest';
import { groundAt, pixelOf } from '../../../src/grounds/camera.ts';
import type { View } from '../../../src/grounds/camera.ts';
import { roofTop } from '../../../src/grounds/buildings.ts';
import { stallPlacesOf, standsOf, stallsOf, withStalls } from '../../../src/grounds/layout.ts';
import { placesOf, searchPlaces } from '../../../src/grounds/places.ts';
import { pressedAt, ringOf, targetsOf } from '../../../src/grounds/press.ts';
import type { Target } from '../../../src/grounds/press.ts';
import { centroid, inside } from '../../../src/grounds/shapes.ts';
import { gradesOn } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';
import { placeStands } from '../../../src/day/stand-lots.ts';
import { stallsIn } from '../../../src/day/stalls.ts';
import { openFair } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const cam = STYLE.camera, screens = [{ width: 1366, height: 820 }, { width: 390, height: 844 }];
const lotsAt = (start: 'rundown' | 'today') => placeStands(openFair({ ...DEFAULT_SETTINGS, seed: 1, start }));
const run = lotsAt('rundown'), today = lotsAt('today'), copies = map.foodLots.flatMap((r) => standsOf(r, map)), halls = ['red-brick-marketplace', 'harvest-center', 'hometown-showcase'];
const targets = targetsOf(map, gradesOn(run.onLot), halls);
const over = (at: readonly [number, number], turn = 0, height = 80): View => ({ x: at[0], z: at[1], height, turn });
const name = (t: Target | null): string => (t ? `${t.kind} ${t.key}` : 'nothing');

describe('pressing the map', () => {
  it('knows every lot, every game stall and the halls with stands in them', () => {
    expect(targets.filter((t) => t.kind === 'stand').map((t) => t.key)).toEqual(run.onLot.flatMap((s, i) => (s ? [i] : [])));
    expect(targets.filter((t) => t.kind === 'empty')).toHaveLength(60);
    expect(targets.filter((t) => t.kind === 'stall')).toHaveLength(stallsOf(map).length);
    expect(targets.filter((t) => t.kind === 'hall').map((t) => t.key).sort()).toEqual([...halls].sort());
  });
  it('meets the stand that is seen there, on its counter and on its roof, from all four sides', () => {
    for (const screen of screens) for (let turn = 0; turn < 4; turn++) copies.forEach((c, i) => {
      const view = over([c.x, c.z], turn), low = pixelOf(view, [c.x, 1, c.z], screen, cam), hit = pressedAt(targets, view, low, screen, cam);
      // Another one may stand before it. Then that is the one that is seen.
      if (hit?.key !== i) { const nearer = targets.find((t) => t === hit)!; expect(nearer, String(i)).toBeDefined(); const a = pixelOf(view, [nearer.x, 0, nearer.z], screen, cam); expect(a[1], `${i} ${turn}`).toBeGreaterThan(pixelOf(view, [c.x, 0, c.z], screen, cam)[1] - 60); }
      if (run.onLot[i]) expect(name(pressedAt(targets.filter((t) => t.key === i), view, pixelOf(view, [c.x, 4, c.z], screen, cam), screen, cam))).toBe(`stand ${i}`);
    });
  });
  it('lets a finger land a little beside a stand, and a mouse not', () => {
    const i = run.onLot.findIndex(Boolean), t = targets.find((q) => q.kind === 'stand' && q.key === i)!, view = over([t.x, t.z], 0, 200), screen = screens[1]!, only = [t];
    const edge = Array.from({ length: 60 }, (_, k): [number, number] => [screen.width / 2 + k, screen.height / 2]), last = edge.filter((p) => pressedAt(only, view, p, screen, cam)).at(-1)!;
    expect(pressedAt(only, view, [last[0] + 6, last[1]], screen, cam)).toBeNull();
    expect(pressedAt(only, view, [last[0] + 6, last[1]], screen, cam, STANDS.press.finger)).toBe(t);
    expect(pressedAt(only, view, [last[0] + 60, last[1]], screen, cam, STANDS.press.finger)).toBeNull();
  });
  it('meets a hall on its roof and its walls', () => {
    for (const id of halls) { const b = map.buildings.find((x) => x.id === id)!, at = centroid(b.polygon), view = over(at, 0, 200), screen = screens[0]!; expect(name(pressedAt(targets, view, pixelOf(view, [at[0], roofTop(b) - 1, at[1]], screen, cam), screen, cam)), id).toBe(`hall ${id}`); }
  });
  it('meets nothing on open ground, and nothing at all from far off, where a press opens a zone', () => {
    const view = over([0, 0]), screen = screens[0]!, spot = groundAt(view, [40, 40], screen, cam);
    if (!targets.some((t) => inside(spot, ringOf(t, 12)))) expect(pressedAt(targets, view, [40, 40], screen, cam)).toBeNull();
    const c = copies[run.onLot.findIndex(Boolean)]!, far = over([c.x, c.z], 0, STANDS.press.far + 1), close = over([c.x, c.z], 0, STANDS.press.far);
    expect(pressedAt(targets, far, [683, 410], screen, cam)).toBeNull();
    expect(pressedAt(targets, close, pixelOf(close, [c.x, 1, c.z], screen, cam), screen, cam)).not.toBeNull();
  });
});

describe('finding a stand', () => {
  it('finds every stand of the fair by its name, by its sign and by what it sells, where it stands', () => {
    for (const { stands } of [run, today]) {
      const places = placesOf(map, stands), found = places.filter((p) => p.stand !== undefined);
      expect(found).toHaveLength(stands.length);
      for (const s of stands) {
        const p = found.find((q) => q.stand === s.id)!, best = searchPlaces(places, s.name, 8);
        expect(p.name).toBe(s.name);
        expect(best.some((q) => q.stand === s.id), s.name).toBe(true);
        expect(searchPlaces(places, s.sign, 60).some((q) => q.stand === s.id), s.sign).toBe(true);
        if (s.lot!.index !== null) expect(p.at).toEqual([copies[s.lot!.index]!.x, copies[s.lot!.index]!.z]);
        else expect(p.at).toEqual(centroid(map.buildings.find((b) => b.id === s.lot!.building)!.polygon));
      }
      expect(searchPlaces(places, 'fries', 60).filter((p) => p.stand !== undefined).length).toBeGreaterThanOrEqual(stands.filter((s) => s.food === 'fries').length);
      // No name on the list belongs to a stand that is not there.
      const names = new Set(stands.map((s) => s.name));
      for (const p of places) if (p.kind.startsWith('Food stand')) expect(names.has(p.name), p.name).toBe(true);
    }
  });
});

describe('the game stalls of a fair on the map', () => {
  for (const start of ['rundown', 'today'] as const) it(`are pressed and found by their names at the ${start} fair, and no others`, () => {
    const stalls = stallsIn(openFair({ ...DEFAULT_SETTINGS, start })), here = withStalls(map, stalls.map((s) => s.id)), all = targetsOf(here, gradesOn(lotsAt(start).onLot), halls), screen = screens[0]!, places = placesOf(here, lotsAt(start).stands, stalls);
    expect(all.filter((t) => t.kind === 'stall').map((t) => t.key)).toEqual(stalls.map((s) => s.id));
    for (const p of stallPlacesOf(map)) {
      const s = stalls.find((x) => x.id === p.id), found = places.filter((q) => q.stall === p.id);
      const seen = [0, 1, 2, 3].map((turn) => { const view = over([p.x, p.z], turn); return name(pressedAt(all, view, pixelOf(view, [p.x, 1, p.z], screen, cam), screen, cam)); });
      expect(seen.includes(`stall ${p.id}`), p.id).toBe(!!s);
      expect(found.map((q) => [q.name, q.at])).toEqual(s ? [[s.name, [p.x, p.z]]] : []);
      if (s) expect(searchPlaces(places, s.name, 3)[0]!.stall).toBe(p.id);
    }
    expect(places.filter((q) => q.kind.startsWith('Game stand'))).toHaveLength(stalls.length);
  });
});
