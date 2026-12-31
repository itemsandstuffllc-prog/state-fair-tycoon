import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { servicesOf } from '../../../src/grounds/layout.ts';
import type { PlacedService } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { drawServices } from '../../../src/grounds/services.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';

const map = sceneMap(readMap(data)), huts = servicesOf(map).filter((s) => !s.indoors && s.kind !== 'restroom'), kinds = [...new Set(huts.map((s) => s.kind))];
const drawn = (s: PlacedService): Parts => { const p = newParts(); drawServices(p, map, [{ ...s, at: [0, 0], turn: 0 }]); return p; }, one = (kind: string): PlacedService => huts.find((s) => s.kind === kind)!;
const count = (p: Parts): number => p.solid.triangles + p.glass.triangles + p.glow.triangles + p.signs.triangles;
/** The ground each hut took before it was dressed: how far to either side, back and front, in metres. */
const GROUND: Record<string, [number, number, number]> = { 'lost-kids': [2.35, 2.05, 2.2], rental: [3.17, 1.85, 1.85], 'official-merch': [2.85, 2.05, 2.05], information: [2.38, 2.5, 2.5], 'changing-station': [2.15, 2.15, 3.2], 'nursing-station': [2.35, 2.05, 2.05], 'wheelchair-charging': [2.2, 1.2, 1.5], 'beer-and-wine': [2.8, 2, 2], 'ride-credits': [1.95, 1.75, 1.75] };

describe('the service huts', () => {
  it('are of the kinds that are measured here', () => { expect(kinds.sort()).toEqual(Object.keys(GROUND).sort()); });
  it('take no more ground than they did', () => {
    for (const kind of kinds) { const p = drawn(one(kind)), [side, back, front] = GROUND[kind]!; for (const m of [p.solid, p.glass, p.glow, p.signs]) for (let i = 0; i < m.points.length; i += 3) { expect(Math.abs(m.points[i]!), kind).toBeLessThanOrEqual(side + 0.02); expect(m.points[i + 2]!, kind).toBeGreaterThanOrEqual(-back - 0.02); expect(m.points[i + 2]!, kind).toBeLessThanOrEqual(front + 0.02); expect(m.points[i + 1]!).toBeGreaterThanOrEqual(0); } }
  });
  it('carry their own name from the map, and no other word', () => { for (const s of huts) expect(new Set(paintsOf(drawn(s).signs).map((q) => JSON.parse(q).text)), s.id).toEqual(new Set([s.name.toUpperCase()])); });
  it('have more to look at than a plain box, within a small budget', () => { for (const kind of kinds) { const n = count(drawn(one(kind))); expect(n, kind).toBeGreaterThan(130); expect(n, kind).toBeLessThan(520); } expect(huts.reduce((n, s) => n + count(drawn(s)), 0)).toBeLessThan(8000); });
  it('have a light that shows at night', () => { for (const kind of kinds) expect(drawn(one(kind)).glow.triangles, kind).toBeGreaterThan(0); });
});
