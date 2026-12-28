import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { doorSide, drawBuilding, newParts } from '../../../src/grounds/buildings.ts';
import { DAIRY, dairyDoor, dairyFrame, dairyOutside } from '../../../src/grounds/dairy-plan.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';

const map = sceneMap(readMap(data)), dairy = map.buildings.find((b) => b.look === 'dairy-barn')!, frame = dairyFrame(dairy, doorSide(dairy, map));

describe('the dairy building', () => {
  it('has its walls on its own ground, and only its eaves, canopy and yard beyond', () => {
    const p = newParts(), c = Math.cos(frame.turn), s = Math.sin(frame.turn);
    drawBuilding(p, dairy, doorSide(dairy, map));
    for (let i = 0; i < p.solid.points.length; i += 3) {
      const x = p.solid.points[i]! - frame.x, z = p.solid.points[i + 2]! - frame.z, u = x * c - z * s, v = x * s + z * c;
      expect(Math.abs(u)).toBeLessThanOrEqual(frame.wide / 2 + DAIRY.over + 0.3);
      expect(v).toBeGreaterThanOrEqual(-frame.deep / 2 - DAIRY.over - 0.3);
      expect(v).toBeLessThanOrEqual(frame.deep / 2 + 5);
      // Only the shrubs reach a little into their bed.
      expect(p.solid.points[i + 1]!).toBeGreaterThan(-0.3);
    }
  });
  it('has its doors in its front wall, looking out', () => {
    const door = dairyDoor(dairy, map)!, out = [door.at[0] + Math.sin(door.turn), door.at[1] + Math.cos(door.turn)] as const;
    expect(nearestOn(door.at, closed(dairy.polygon)).distance).toBeLessThan(0.6);
    expect(inside(out, dairy.polygon)).toBe(false);
    for (const b of map.buildings) if (b !== dairy) expect(dairyDoor(b, map)).toBeNull();
  });
  it('keeps its tables and bins out of its walls and off its doorstep', () => {
    const door = dairyDoor(dairy, map)!, spots = dairyOutside(map);
    expect(spots.length).toBe(DAIRY.tables.length + DAIRY.bins.length);
    for (const { at, r } of spots) { expect(inside(at, dairy.polygon)).toBe(false); expect(Math.hypot(at[0] - door.at[0], at[1] - door.at[1])).toBeGreaterThan(r + DAIRY.door.wide / 2); }
  });
  it('carries plain words only', () => { const p = newParts(); drawBuilding(p, dairy, doorSide(dairy, map)); expect(paintsOf(p.signs).map((q) => JSON.parse(q).text)).toEqual([DAIRY.painting.words.toUpperCase()]); });
});
