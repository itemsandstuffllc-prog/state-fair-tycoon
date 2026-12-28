import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { readMap, sceneMap, toScene } from '../../../src/grounds/map.ts';
import type { GroundsMap } from '../../../src/grounds/map.ts';

const change = (edit: (m: GroundsMap) => void): unknown => { const m = structuredClone(data) as unknown as GroundsMap; edit(m); return m; };

describe('the grounds map', () => {
  it('reads the real file', () => {
    const map = readMap(data);
    expect([map.zones.length, map.buildings.length, map.gates.length, map.parcels.length]).toEqual([7, 31, 8, 8]);
    expect(map.gates.find((g) => g.main)?.id).toBe('gate-1');
  });
  it('says what is wrong with a broken one', () => {
    expect(() => readMap({})).toThrow(/no fair name/);
    expect(() => readMap(change((m) => { m.buildings[0]!.polygon = [[1, 1], [2, 2]]; }))).toThrow(/maple-hall has bad points/);
    expect(() => readMap(change((m) => { m.gates[1]!.at = [5000, 3]; }))).toThrow(/gate-2 lies outside/);
    expect(() => readMap(change((m) => { m.gates[0]!.main = false; }))).toThrow(/one main gate/);
    expect(() => readMap(change((m) => { m.landmarks[0]!.building = 'nowhere'; }))).toThrow(/unknown building/);
    expect(() => readMap(change((m) => { m.stages[0]!.name = ''; }))).toThrow(/no id or name/);
  });
  it('puts the middle of the map at the origin, with north away from the viewer', () => {
    const frame = { width: 100, height: 200 };
    expect(toScene([50, 100], frame)).toEqual([0, 0]);
    expect(toScene([100, 200], frame)).toEqual([50, -100]);
    expect(toScene([0, 0], frame)).toEqual([-50, 100]);
  });
  it('moves every point and nothing else', () => {
    const map = readMap(data), scene = sceneMap(map), { frame } = map.bounds;
    expect(scene.bounds.frame).toEqual(frame);
    expect(scene.buildings[0]!.polygon[0]).toEqual(toScene(map.buildings[0]!.polygon[0]!, frame));
    expect(scene.zones[0]!.polygons[1]![2]).toEqual(toScene(map.zones[0]!.polygons[1]![2]!, frame));
    expect(scene.foodLots[0]!.count).toBe(map.foodLots[0]!.count);
    expect(scene.parcels.at(-1)!.polygon).toBeNull();
  });
});
