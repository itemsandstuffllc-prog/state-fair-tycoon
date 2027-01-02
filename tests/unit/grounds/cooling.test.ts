import type { DayResult } from '@sim/core/types.ts';
import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks, zoneIndex } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { stationsOf } from '../../../src/day/zone-hour.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import { COOLING, Cooling, drawSpot, stateOf } from '../../../src/grounds/cooling.ts';
import type { CoolState } from '../../../src/grounds/cooling.ts';
import { furnish, standIn } from '../../../src/grounds/furnish.ts';
import main from '../../../src/grounds/main.ts?raw';
import { FILL, plantMidway } from '../../../src/grounds/midway-fill.ts';
import { fillMidway } from '../../../src/grounds/midway.ts';
import { plainGrade } from '../../../src/grounds/stands.ts';
import { lotsWorn } from '../../../src/grounds/wear.ts';
import worldCode from '../../../src/grounds/world.ts?raw';
import { COMFORT_LABELS, coolingText } from '../../../src/labels.ts';
import { readPlan } from '../../../src/plan/plan.ts';
import { RELIEF } from '../../../src/plan/relief.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const spotsAt = (worn: boolean) => { const walks = new Walks(map), things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, plainGrade)); standIn(walks.ground, things); return plantMidway(map, walks, things, fillMidway(map, walks, things, worn), worn).cool; };
const today = spotsAt(false), run = spotsAt(true), zoneOf = zoneIndex(map);
const fair = (plan: string, seed = 2): DayController => new DayController({ ...DEFAULT_SETTINGS, plan: readPlan(plan)!, seed, start: 'today' });
const sprites = (c: Cooling): number => c.mist.geometry.getAttribute('position')?.count ?? 0;

describe('the spots for cooling stations', () => {
  it('are as many in each zone with a ride area as a plan can have stations there, at every fair', () => {
    expect(FILL.cool.spots).toBe(RELIEF.stations.most);
    const zones = [...new Set(map.rideAreas.map((a) => zoneOf(a.zone)))].sort();
    for (const spots of [today, run]) { expect([...new Set(spots.map((s) => s.zone))].sort()).toEqual(zones); for (const z of zones) expect(spots.filter((s) => s.zone === z).map((s) => s.nth).sort()).toEqual(Array.from({ length: RELIEF.stations.most }, (_, n) => n)); }
  });
});

describe('what a cooling spot shows', () => {
  const states = (day: DayController): CoolState[] => today.map((s) => stateOf(s, stationsOf(day.state.inputs)));
  it('follows the plan and the weather by the rule of the simulation', () => {
    const hot = fair('i222222-j0'); let seen = 0;
    for (let d = 0; d < hot.contexts.length; d++) { hot.open(d); const on = hot.context.weather === 'hot'; if (on) seen++; expect(new Set(states(hot))).toEqual(new Set([on ? 'on' : 'off'])); }
    expect(seen).toBeGreaterThan(0); expect(seen).toBeLessThan(hot.contexts.length);
    const daily = fair('i222222-j1'); for (let d = 0; d < 12; d++) { daily.open(d); expect(new Set(states(daily))).toEqual(new Set(['on'])); }
    expect(new Set(states(fair('i000000')))).toEqual(new Set(['none'])); expect(new Set(states(fair('i000000-j1')))).toEqual(new Set(['none']));
    // One station in a zone stands on its first spot, and the second stays a place to rest.
    const one = fair('i111111-j1'); today.forEach((s, i) => expect(states(one)[i]).toBe(s.nth === 0 ? 'on' : 'none'));
    // A station of another zone is not drawn here.
    for (const s of today) expect(stateOf(s, { set: [2, 2, 2, 2, 2, 2].map((n, z) => (z === s.zone ? 0 : n)), run: true })).toBe('none');
  });
  it('costs what the simulation takes for a day that it says the stations run', () => {
    for (const plan of ['i222222-j0', 'i222222-j1', 'i000000']) { const day = fair(plan); for (const d of [0, 1, 2]) { day.open(d); for (let h = 0; h < 14; h++) day.goTo(h + 1); expect((day as unknown as { books: DayResult }).books.coolingCost > 0, `${plan} ${d}`).toBe(states(day).includes('on')); } }
  });
  it('is a tent with water and a pipe, or flowers and nothing that promises a station', () => {
    for (const worn of [false, true]) {
      const draw = (state: CoolState): string[] => { const p = newParts(); drawSpot(p, today[0]!, state, worn); expect(p.glow.triangles + p.signs.triangles + p.glass.triangles + p.cover.triangles).toBe(0); return p.solid.colors; }, { colors: C } = COOLING;
      expect(draw('on')).toEqual(draw('off')); for (const c of [C.tank, C.pipe, ...(worn ? C.worn : C.cloth)]) { expect(draw('on')).toContain(c); expect(draw('none')).not.toContain(c); } expect(draw('none')).toContain(C.stone);
    }
  });
  it('has mist only over the stations that run, and none with motion off or at low', () => {
    const c = new Cooling(today, false), { drops } = COOLING.mist, set = [1, 1, 1, 1, 1, 0];
    expect(c.show({ set, run: true })).toBe(true); expect(sprites(c)).toBe(drops * today.filter((s) => s.nth === 0).length);
    const at = c.mist.geometry.getAttribute('position'); for (let i = 0; i < at.count; i++) expect(today.some((s) => s.nth === 0 && Math.hypot(s.x - at.getX(i), s.z - at.getZ(i)) < FILL.rooms.cool + 0.5)).toBe(true);
    c.pose(5, false, false); expect(c.mist.visible).toBe(true); c.pose(5, true, false); expect(c.mist.visible).toBe(false); c.pose(5, false, true); expect(c.mist.visible).toBe(false);
    c.show({ set, run: false }); c.pose(5, false, false); expect(c.mist.visible).toBe(false); expect(sprites(c)).toBe(0);
    expect(drops * today.length).toBeLessThan(400);
  });
  it('changes with the plan and the day, and is built again only then', () => {
    const c = new Cooling(today, false), day = fair('i222222-j0'), built = (): Mesh['geometry'] => c.tents.geometry; day.open(0);
    expect(c.show(stationsOf(day.state.inputs))).toBe(true); const first = built(); expect(c.show(stationsOf(day.state.inputs))).toBe(false); expect(built()).toBe(first);
    const other = day.contexts.findIndex((q) => (q.weather === 'hot') !== (day.context.weather === 'hot')); day.open(other); expect(c.show(stationsOf(day.state.inputs))).toBe(true); expect(built()).not.toBe(first);
    expect(main).toContain('if (world?.cool(stationsOf(day.state.inputs))) stale = true;'); expect(worldCode).toContain('this.cooling?.pose(seconds, still, this.shown === 0);');
  });
  it('is named with the words that the game has, and has no name where there is no station', () => {
    const c = new Cooling(today, false), [s] = today; c.show({ set: [0, 0, 0, 0, 0, 0], run: true }); expect(coolingText(c.at(s!.x, s!.z, 3))).toBeNull();
    c.show({ set: [2, 2, 2, 2, 2, 2], run: true }); expect(coolingText(c.at(s!.x + 1, s!.z, 3))).toBe(COMFORT_LABELS.cooling); expect(c.at(s!.x + 30, s!.z, 3)).toBeNull(); expect(coolingText(c.at(s!.x + 30, s!.z, 3))).toBeNull();
    c.show({ set: [2, 2, 2, 2, 2, 2], run: false }); expect(coolingText(c.at(s!.x, s!.z, 3))).toBe('Cooling stations, hot days only');
  });
});
