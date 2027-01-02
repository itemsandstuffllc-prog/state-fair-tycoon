import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts, roofTop } from '../../../src/grounds/buildings.ts';
import { servicesOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { drawServices } from '../../../src/grounds/services.ts';
import { grow, inside } from '../../../src/grounds/shapes.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';

const map = sceneMap(readMap(data)), services = servicesOf(map), building = map.buildings.find((b) => b.look === 'restroom-block')!;

describe('restroom buildings', () => {
  it('stand inside their outline on the map, under their name marker', () => {
    const p = newParts(), ring = grow(building.polygon, 0.6 + 1e-6);
    drawServices(p, map, services.filter((s) => s.building === building.id));
    expect(p.solid.triangles).toBeGreaterThan(100);
    for (let i = 0; i < p.solid.points.length; i += 3) { expect(inside([p.solid.points[i]!, p.solid.points[i + 2]!], ring)).toBe(true); expect(p.solid.points[i + 1]!).toBeLessThan(roofTop(building) + 1); }
  });
  it('carry the same two signs wherever they stand', () => {
    const wanted = map.signs!.restroom.map((w) => w.toUpperCase()).sort();
    for (const s of services.filter((q) => q.kind === 'restroom' && (!q.indoors || q.building === building.id))) {
      const p = newParts();
      drawServices(p, map, [s]);
      expect(paintsOf(p.signs).map((q) => JSON.parse(q).text as string).sort(), s.id).toEqual(wanted);
    }
  });
});
