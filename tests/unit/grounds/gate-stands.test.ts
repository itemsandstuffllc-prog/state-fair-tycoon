import { describe, expect, it } from 'vitest';
import { LOTS } from '../../../src/day/stand-lots.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import { filledAreas } from '../../../src/grounds/midway-fill.ts';
import { inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import rows from '../../../tools/map/gate-stands.json';
import { withGateStands } from '../../../tools/map/gate-stands.ts';
import { map, walks } from '../crowd/grounds.ts';

const ids = rows.rows.map((r) => r.id), mine = map.foodLots.filter((r) => ids.includes(r.id)), many = (kind: string): number => LOTS.filter((l) => l.kind === kind).length;
const walkways = ['spine-north-east', 'spine-north-west'].map((id) => map.walkways.find((w) => w.id === id)!);
const simulation = import.meta.glob<string>('../../../sim/src/**/*.ts', { query: '?raw', import: 'default', eager: true });

describe('the food stands behind the main gate', () => {
  it('are moved lots, not new ones: as many of each kind as ever, and each right after the row it is from', () => {
    expect(LOTS).toHaveLength(134); expect([many('prime'), many('back-row'), many('indoor')]).toEqual([40, 80, 14]);
    expect(mine.reduce((n, r) => n + r.count, 0)).toBe(14);
    for (const { id, from } of rows.rows) {
      const at = map.foodLots.findIndex((r) => r.id === id), back = map.foodLots.slice(0, at).reverse().find((r) => !ids.includes(r.id))!;
      expect(back.id, id).toBe(from); expect(back.kind, id).toBe(map.foodLots[at]!.kind); expect(back.count, from).toBeGreaterThanOrEqual(6);
    }
    expect(() => withGateStands({ foodLots: [] })).toThrow('no row');
  });
  it('stand on both sides of the walks, with their counters toward them', () => {
    const sides = new Set<number>();
    for (const row of mine) for (const s of standsOf(row, map)) {
      const near = walkways.map((w) => nearestOn([s.x, s.z], w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)), to = [near.at[0] - s.x, near.at[1] - s.z] as const;
      expect(near.distance, row.id).toBeLessThan(22); expect((to[0] * Math.sin(s.turn) + to[1] * Math.cos(s.turn)) / near.distance, row.id).toBeGreaterThan(0.6);
      sides.add(Math.sign(to[0]));
    }
    expect(sides.size).toBe(2);
  });
  it('leave the plaza with the ticket lines and the walks clear', () => {
    const plaza = filledAreas(map).find((a) => a.id === 'main-gate')!.polygon;
    for (const row of mine) for (const s of standsOf(row, map)) {
      expect(inside([s.x, s.z], plaza), row.id).toBe(false);
      for (const w of [...walkways, ...map.hallPaths!]) expect(nearestOn([s.x, s.z], w.line).distance - (w.width ?? STYLE.widths.path) / 2, `${row.id} ${w.id}`).toBeGreaterThan(3.5);
    }
  });
  it('each have a line that guests can get to from the gate', () => {
    const far = walks.farTo(walks.doors.find((d) => d.id === 'gate-1')!.knots.at(-1)!), places = walks.places.filter((p) => p.kind === 'stand' && ids.some((id) => p.id.startsWith(`${id}-`) || p.id === id));
    expect(places).toHaveLength(14);
    for (const p of places) { expect(p.line, p.id).toBe(true); expect(far[p.knot]!, p.id).toBeLessThan(330); }
  });
  it('are nothing to the simulation, which knows the kind of a lot and not where it is', () => {
    // Only the runner that once counted the foot traffic of the games looks at a map, and it makes its own from the source.
    expect(Object.keys(simulation).length).toBeGreaterThan(20);
    expect(Object.entries(simulation).filter(([, code]) => /grounds\/|map\.json|stand-lots/.test(code)).map(([file]) => file.split('/').pop())).toEqual(['foot_traffic.ts']);
  });
});
