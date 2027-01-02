import { describe, expect, it } from 'vitest';
import { doorSpots, isVisited } from '../../../src/crowd/doors.ts';
import { solidsOf } from '../../../src/crowd/ground.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { furnish, standIn } from '../../../src/grounds/furnish.ts';
import { groundLayers } from '../../../src/grounds/ground.ts';
import { dressHalls } from '../../../src/grounds/hall-dress.ts';
import { boothsOf, furnitureOf, pensOf, servicesOf, stallPlacesOf, standsOf } from '../../../src/grounds/layout.ts';
import { hallWays } from '../../../src/grounds/map.ts';
import type { GroundsMap, Point } from '../../../src/grounds/map.ts';
import { cornersOf } from '../../../src/grounds/pens.ts';
import { closed, inside, lengthOf, nearestOn, pointAlong } from '../../../src/grounds/shapes.ts';
import { showcasesOf } from '../../../src/grounds/showcase-plan.ts';
import { plainGrade } from '../../../src/grounds/stands.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { lampWays } from '../../../src/grounds/walk-lamps.ts';
import { lotsWorn } from '../../../src/grounds/wear.ts';
import { map, walks } from '../crowd/grounds.ts';

const paths = map.hallPaths!, bare: GroundsMap = { ...map, hallPaths: [] }, halls = map.buildings.filter(isVisited), shown = new Set(showcasesOf(map).map((h) => h.id));
const steps = (line: readonly Point[], every = 0.5): Point[] => { const n = Math.ceil(lengthOf(line) / every); return Array.from({ length: n + 1 }, (_, i) => pointAlong(line, (lengthOf(line) * i) / n).at); };
const reach = (p: Point): number => Math.min(...paths.map((w) => nearestOn(p, w.line).distance - w.width / 2));
/** The way a guest walks from one knot to another, with the metres of it that are over grass, and of those the ones right beside a way to a hall. */
const walked = (from: number, to: number): { knots: number[]; long: number; grass: number; beside: number } => {
  const next = walks.wayTo(to), knots = [from];
  let long = 0, grass = 0, beside = 0;
  for (let k = from; k !== to;) { const n = next[k]!, a = walks.knots[k]!, b = walks.knots[n]!, l = Math.hypot(b.x - a.x, b.z - a.z), m = Math.ceil(l); for (let i = 0; i < m; i++) { const p: Point = [a.x + ((b.x - a.x) * (i + 0.5)) / m, a.z + ((b.z - a.z) * (i + 0.5)) / m]; if (walks.ground.isPaved(...p)) continue; grass += l / m; if (reach(p) < 8) beside += l / m; } long += l; knots.push(n); k = n; }
  return { knots, long, grass, beside };
};
const doors = walks.places.filter((p) => p.inside && halls.some((b) => p.id.startsWith(`${b.id}-`))), inGate = (id: string): number => walks.doors.find((d) => d.id === id)!.knots.at(-1)!;

describe('the ways to the halls', () => {
  it('start at every door that guests use, with a court before each front door', () => {
    for (const b of halls) if (!shown.has(b.id)) doorSpots(b, map).forEach((d, i) => {
      const mine = paths.filter((w) => w.id.startsWith(`${b.id}-way-`) && Math.hypot(w.line[0]![0] - d.x, w.line[0]![1] - d.z) < 0.5);
      expect(mine, `${b.id} door ${i + 1}`).toHaveLength(1);
      // Two barns have their pens right before the front door, and the marketplace a row of stands.
      if (i === 0) { if (['woolly-barn', 'cluck-oink-yard', 'red-brick-marketplace'].includes(b.id)) expect(mine[0]!.court, b.id).toBeUndefined(); else expect(mine[0]!.court, b.id).toBeGreaterThan(mine[0]!.width); } else expect(mine[0]!.court, b.id).toBeUndefined();
    });
    expect(doors.length).toBe(halls.flatMap((b) => doorSpots(b, map)).length);
  });
  it('are as wide as the building asks for, and never as wide as the main walks', () => {
    for (const w of paths) { expect(w.width, w.id).toBeGreaterThanOrEqual(3); expect(w.width, w.id).toBeLessThanOrEqual(8); }
    const front = (id: string): number => paths.find((w) => w.id === `${id}-way-1`)!.width;
    expect(front('harvest-center')).toBe(8); expect(front('maple-hall')).toBe(8); expect(front('restrooms')).toBe(4); expect(front('butter-sculpture-dairy-barn')).toBe(5);
  });
  it('lead to no building that is closed or stands outside the fair', () => {
    for (const id of ['hickory-center', 'young-growers-hall', 'practice-ring', 'sycamore-arena', 'buckboard-history-hall', 'buckboard-village', 'road-trooper-academy']) { const b = map.buildings.find((q) => q.id === id)!; expect(isVisited(b), id).toBe(false); expect(paths.some((w) => w.id.startsWith(id)), id).toBe(false); }
  });
  it('are joined to each other and to the walks, in one piece', () => {
    const left = [...paths], on = [...map.walkways, map.foodSpine].map((w) => w.line as readonly Point[]);
    for (let found = true; found;) { found = false; for (let i = left.length - 1; i >= 0; i--) if (on.some((l) => left[i]!.line.some((p) => nearestOn(p, l).distance < 1) || l.some((p) => nearestOn(p, left[i]!.line).distance < 1))) { on.push(left.splice(i, 1)[0]!.line); found = true; } }
    expect(left.map((w) => w.id)).toEqual([]);
  });
  it('run over nothing that stands on the grounds, for a stand of any grade', () => {
    const rings = [...map.water, ...map.rideAreas].map((a) => a.polygon).concat(map.parking.flatMap((p) => p.polygons), map.parcels.flatMap((p) => (p.polygon ? [p.polygon] : [])), pensOf(map).filter((p) => p.yard).map((p) => cornersOf(p))), { rounds } = solidsOf(map);
    for (const w of paths) {
      for (const p of steps(w.line)) {
        for (const r of rings) { if (inside(p, r) || nearestOn(p, closed(r)).distance < 0.5) expect.fail(`${w.id} runs over something at ${p.map((v) => v.toFixed(0)).join(', ')}`); }
        for (const b of map.buildings) expect(inside(p, b.polygon), `${w.id} in ${b.id}`).toBe(false);
      }
      for (const t of rounds) expect(nearestOn(t.at, w.line).distance, `${w.id} ${t.what}`).toBeGreaterThan(t.r + 0.7);
    }
    for (const grade of [1, 2, 3, 4] as const) { const rings = solidsOf(map, () => grade).rings.filter((r) => r.what === 'stand' || r.what === 'booth' || r.what === 'hut'); for (const w of paths) for (const p of steps(w.line, 1)) for (const r of rings) if (inside(p, r.ring) || nearestOn(p, closed(r.ring)).distance < 0.4) expect.fail(`${w.id} runs into a ${r.what} of grade ${grade} at ${p.map((v) => v.toFixed(0)).join(', ')}`); }
  });
  it('move nothing but a few trees, and lose none', () => {
    const now = furnitureOf(map), old = furnitureOf(bare), all = (m: GroundsMap) => [m.foodLots.map((r) => standsOf(r, m)), m.merchandise.map((r) => boothsOf(r, m)), servicesOf(m), stallPlacesOf(m), pensOf(m)];
    expect(all(map)).toEqual(all(bare));
    expect([now.rides, now.lamps, now.fences]).toEqual([old.rides, old.lamps, old.fences]);
    let moved = 0;
    for (const kind of ['oaks', 'pines'] as const) {
      expect(now.trees[kind]).toHaveLength(old.trees[kind].length);
      now.trees[kind].forEach((t, i) => { const was = old.trees[kind][i]!, far = Math.hypot(t.x - was.x, t.z - was.z); if (far) moved++; expect(far).toBeLessThan(12); });
    }
    expect(moved).toBeGreaterThan(5); expect(moved).toBeLessThan(40);
    for (const t of [...now.trees.oaks, ...now.trees.pines]) for (const w of hallWays(map)) expect(nearestOn([t.x, t.z], w.line).distance, w.id).toBeGreaterThanOrEqual(w.width / 2 + STYLE.trees.pathGap);
  });
  it('are drawn and paved as wide as they are, with the courts', () => {
    const model = groundLayers(map).find((l) => l.surface === 1)!.model, plain = groundLayers(bare).find((l) => l.surface === 1)!.model;
    expect(model.triangles).toBeGreaterThan(plain.triangles + paths.length * 10);
    for (const { line, width } of hallWays(map)) for (const { at, along } of [0.25, 0.5, 0.75].map((k) => pointAlong(line, lengthOf(line) * k))) for (const s of [-1, 0, 1]) { const off = s * (width / 2 - 1); expect(walks.ground.isPaved(at[0] - along[1] * off, at[1] + along[0] * off)).toBe(true); }
  });
});

describe('the guests on the ways to the halls', () => {
  it('keep to the paving from the gates to every door, and back out the same way', () => {
    for (const id of ['gate-1', 'sunrise-gate', 'gate-8', 'gate-11']) for (const d of doors) {
      const there = walked(inGate(id), d.knot), back = walked(d.knot, inGate(id));
      // The street between the two halves of the fair is no paving of the fair's, and by the carousel people cross from one main walk to the other over the lawn.
      for (const [w, name] of [[there, `${id} to ${d.id}`], [back, `${d.id} to ${id}`]] as const) { expect(w.grass, name).toBeLessThan(32); expect(w.beside, name).toBeLessThan(4); }
      expect(Math.abs(there.long - back.long), `${id} ${d.id}`).toBeLessThan(6);
    }
  });
  it('keep to it from one hall to the next', () => {
    for (const a of doors) for (const b of doors) if (a !== b && Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) < 120) { const w = walked(a.knot, b.knot), name = `${a.id} to ${b.id}`; expect(w.grass, name).toBeLessThan(24); expect(w.beside, name).toBeLessThan(4); }
  });
  it('use every one of them', () => {
    const used = new Set<number>();
    for (const d of doors) { for (const g of walks.doors) for (const k of walked(g.knots.at(-1)!, d.knot).knots) used.add(k); for (const e of doors) if (e !== d) for (const k of walked(e.knot, d.knot).knots) used.add(k); }
    for (const w of paths) { const half = pointAlong(w.line, lengthOf(w.line) / 2).at; expect([...used].some((k) => Math.hypot(walks.knots[k]!.x - half[0], walks.knots[k]!.z - half[1]) < 6), w.id).toBe(true); }
  });
  it('have a shorter way than before to what was far round', () => {
    const old = new Walks(bare), far = (w: Walks, gate: string, hall: string): number => w.farTo(w.places.find((p) => p.id === hall)!.knot)[w.doors.find((d) => d.id === gate)!.knots.at(-1)!]!;
    for (const [gate, hall] of [['gate-1', 'harvest-center-1'], ['gate-1', 'prairie-stock-center-1'], ['gate-8', 'happy-hog-barn-1'], ['sunrise-gate', 'starlight-pavilion-2'], ['gate-8', 'hutch-coop-pavilion-1']] as const) expect(far(walks, gate, hall), `${gate} ${hall}`).toBeLessThan(far(old, gate, hall) * 0.95);
  });
});

describe('what stands beside the ways to the halls', () => {
  const dress = (worn: boolean) => { const net = new Walks(map), things = furnish(map, net, CROWD.ground.body, worn, lotsWorn(map, plainGrade)), had = { bench: things.bench.length, planter: things.planter.length }, trees = dressHalls(map, net, things, worn); standIn(net.ground, things); return { trees, bench: things.bench.slice(had.bench), planter: things.planter.slice(had.planter) }; };
  const tidy = dress(false), worn = dress(true);
  it('is benches, planters and trees, off the paving and near it', () => {
    for (const [list, least] of [[tidy.bench, 70], [tidy.planter, 70], [tidy.trees, 90]] as const) { expect(list.length).toBeGreaterThan(least); for (const t of list) { const far = reach([t.x, t.z]); expect(far).toBeGreaterThan(0.2); expect(far).toBeLessThan(10); } }
    for (const t of tidy.trees) for (const b of map.buildings) expect(nearestOn([t.x, t.z], closed(b.polygon)).distance).toBeGreaterThan(4.9);
  });
  it('is about half as much at the run-down fair, and the same every time', () => {
    for (const k of ['trees', 'bench', 'planter'] as const) { expect(worn[k].length).toBeGreaterThan(tidy[k].length * 0.3); expect(worn[k].length).toBeLessThan(tidy[k].length * 0.75); }
    expect(dress(false)).toEqual(tidy);
  });
  it('has lamps along every way', () => { expect(lampWays(map, { paths: [] }).filter((w) => w.every).map((w) => w.line)).toEqual(paths.map((w) => w.line)); });
});
