import { describe, expect, it } from 'vitest';
import { smallPaths, standsOf, yardsOf } from '../../../src/grounds/layout.ts';
import { cornersOf } from '../../../src/grounds/pens.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { solidsOf, standsIn } from '../../../src/crowd/ground.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks, zoneIndex } from '../../../src/crowd/walk.ts';
import { map, nearestThing, walks } from './grounds.ts';

const of = (kind: string) => walks.places.filter((p) => p.kind === kind);

describe('the walking network', () => {
  it('has a place at every stand, ride, stall, hall, barn, hut and stage', () => {
    expect(of('stand')).toHaveLength(standsIn(map).length);
    expect(of('stand')).toHaveLength(120);
    expect(of('ride').length).toBeGreaterThan(28);
    expect(of('game').length).toBeGreaterThan(15);
    expect(of('lift')).toHaveLength(2);
    expect(of('stage')).toHaveLength(4);
    expect(of('service').length).toBeGreaterThan(15);
    const ids = new Set(walks.places.map((p) => p.id));
    for (const b of map.buildings) if (b.public !== false && b.zone && !['service', 'stage'].includes(b.kind)) expect(ids.has(`${b.id}-1`), b.id).toBe(true);
    for (const id of ['butterfly-house', 'songbird-walk', 'giant-slide', 'carousel', 'the-giant-ear-of-corn', 'the-big-redbird', 'timber-amphitheater', 'restroom-14', 'restroom-22', 'restroom-23']) expect(ids.has(id), id).toBe(true);
    expect(ids.size).toBe(walks.places.length);
  });
  it('gives every outdoor zone somewhere to eat or ride, somewhere to go in and somewhere to rest', () => {
    // The food street rests on its lawns, which come after the network (see midway-fill.test.ts).
    for (const z of [0, 2, 3]) expect(walks.places.some((p) => p.zone === z && p.kind === 'shade'), `shade ${z}`).toBe(true);
    for (const z of [1, 2, 3]) expect(walks.places.some((p) => p.zone === z && p.kind === 'stand'), `stand ${z}`).toBe(true);
    for (const z of [0, 2, 3, 4, 5]) expect(walks.places.some((p) => p.zone === z && p.inside), `inside ${z}`).toBe(true);
  });
  it('uses the same zones as the panel of changes', () => {
    const zone = zoneIndex(map);
    expect(['gate-plaza', 'food-row', 'midway', 'painted-pony-district', 'barns-and-exhibits', 'concert-hall'].map(zone)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(zone('clocktower-square-district')).toBe(3);
    expect([zone(null), zone('nowhere')]).toEqual([-1, -1]);
    // Only the ground beyond the gates is in no zone.
    const outside = new Set(walks.doors.flatMap((d) => (d.kind === 'gate' ? d.knots.slice(0, 2) : d.kind === 'tractor' ? d.knots.slice(0, 3) : [])).concat(walks.places.filter((p) => p.kind === 'ticket').map((p) => p.knot)));
    walks.knots.forEach((k, i) => { if (outside.has(i)) expect(k.zone).toBe(-1); else expect(k.zone).toBeGreaterThanOrEqual(0); });
  });
  it('leads from every gate, the bus stop and the tractor to every place, and out again', () => {
    expect(walks.doors.map((d) => d.id)).toEqual(expect.arrayContaining([...map.gates.map((g) => g.id), 'bus', 'tractor']));
    for (const p of walks.places) { const next = walks.wayTo(p.knot), far = walks.farTo(p.knot); for (const d of walks.doors) { expect(Number.isFinite(far[d.knots[0]!]!), `${d.id} to ${p.id}`).toBe(true); let k = d.knots[0]!, steps = 0; while (k !== p.knot && steps++ < 2000) k = next[k]!; expect(k).toBe(p.knot); } }
    for (const d of walks.doors) expect(walks.farTo(d.knots[0]!).every(Number.isFinite)).toBe(true);
  });
  it('comes in through the gates: the way from outside passes between their posts', () => {
    for (const d of walks.doors) if (d.kind === 'gate') { const gate = map.gates.find((g) => g.id === d.id)!, [out, near, back] = d.knots.map((k) => walks.knots[k]!); expect(map.bounds.gatedGrounds.some((g) => inside([out!.x, out!.z], g.polygon)), d.id).toBe(false); expect(map.bounds.gatedGrounds.some((g) => inside([back!.x, back!.z], g.polygon)), d.id).toBe(true); expect(nearestOn(gate.at, [[near!.x, near!.z], [back!.x, back!.z]]).distance).toBeLessThan(gate.main ? 38 : 5); }
  });
  it('never crosses a building, stand, stall, hut, pen, fence, ride, tree or water, on the middle line or beside it', () => {
    walks.links.forEach((list, a) => {
      for (const l of list) if (l.to > a) {
        const p = walks.knots[a]!, q = walks.knots[l.to]!, n = Math.ceil(l.long / 0.7), sx = -(q.z - p.z) / l.long, sz = (q.x - p.x) / l.long;
        for (let i = 0; i <= n; i++) for (const side of l.room > 0 ? [-l.room, 0, l.room] : [0]) { const x = p.x + ((q.x - p.x) * i) / n + sx * side, z = p.z + ((q.z - p.z) * i) / n + sz * side, t = nearestThing(x, z); if (t.far < 0.12) expect.fail(`a way runs into ${t.what} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${t.far.toFixed(2)}`); }
      }
    });
  });
  it('has nobody stand in or on anything', () => {
    for (const p of walks.places) for (const s of [p.at, ...p.slots]) {
      // The seats before the big outdoor stage and under the umbrella are there to sit on.
      const t = nearestThing(s.x, s.z, 'seat' in s ? ['bowl', 'umbrella'] : []);
      if (t.far < 0.2) expect.fail(`${p.id} has a spot in ${t.what}: ${t.far.toFixed(2)}`);
    }
  });
  it('keeps the spots of a line in a row, apart from each other and from every other line', () => {
    const lines = walks.places.filter((p) => p.line), all = lines.flatMap((p) => p.slots.map((s) => ({ s, p })));
    for (const p of lines) { expect(p.slots.length, p.id).toBeGreaterThan(p.kind === 'service' ? 1 : 5); p.slots.slice(1).forEach((s, i) => { const d = Math.hypot(s.x - p.slots[i]!.x, s.z - p.slots[i]!.z); if ((i + 1) % CROWD.places.row.every === 0 && d > 1) expect(d).toBeCloseTo(CROWD.places.row.gap, 6); else { expect(d).toBeGreaterThan(0.7); expect(d).toBeLessThan(0.8); } }); }
    all.forEach((a, i) => { for (let j = i + 1; j < all.length; j++) { const b = all[j]!; if (Math.abs(a.s.x - b.s.x) < 0.6 && Math.abs(a.s.z - b.s.z) < 0.6) expect(Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z), `${a.p.id} and ${b.p.id}`).toBeGreaterThan(0.6); } });
  });
  it('uses the paths of the nature park to get to what is in it', () => {
    const paths = smallPaths(map);
    for (const id of ['butterfly-house', 'songbird-walk', 'timber-amphitheater', 'the-big-redbird']) {
      const p = walks.places.find((q) => q.id === id)!, next = walks.wayTo(p.knot);
      let k = walks.doors.find((d) => d.id === 'gate-8')!.knots[0]!, on = 0;
      while (k !== p.knot) { const { x, z } = walks.knots[k]!; if (paths.some((w) => nearestOn([x, z], w.line).distance < 1)) on++; k = next[k]!; }
      // The way to the songbirds goes by the path to a hall for a part of it.
      expect(on, id).toBeGreaterThan(3);
    }
  });
  it('takes in the path by the cattle yards, with a row of spots at each fence, looking in', () => {
    const path = smallPaths(map).find((w) => w.id === 'cattle-yard-path')!, on = walks.knots.flatMap((k, i) => (nearestOn([k.x, k.z], path.line).distance < 0.1 ? [i] : [])), far = walks.farTo(walks.doors[0]!.knots[0]!);
    expect(on.length).toBeGreaterThan(30);
    for (const k of on) expect(Number.isFinite(far[k]!)).toBe(true);
    const yards = yardsOf(map).filter((y) => y.kinds.includes('cow')), fences = walks.places.filter((p) => p.kind === 'look' && p.id.includes('-yard-'));
    expect(yards.length).toBe(3); expect(fences).toHaveLength(3);
    for (const p of fences) {
      expect(p.slots.length).toBeGreaterThan(8); expect(p.zone).toBe(4);
      const y = yards.reduce((a, b) => (Math.hypot(b.x - p.at.x, b.z - p.at.z) < Math.hypot(a.x - p.at.x, a.z - p.at.z) ? b : a)), ring = closed(cornersOf(y));
      for (const s of p.slots) { const d = nearestOn([s.x, s.z], ring).distance; expect(d).toBeGreaterThan(0.6); expect(d).toBeLessThan(1.2); expect(inside([s.x + Math.sin(s.turn) * 2, s.z + Math.cos(s.turn) * 2], cornersOf(y))).toBe(true); }
    }
  });
  it('has a seat at sitting height on every row of the big outdoor stage', () => {
    const seated = walks.places.filter((p) => p.kind === 'stage').flatMap((p) => p.slots.filter((s) => s.seat).map((s) => ({ p, s })));
    expect(seated.length).toBeGreaterThan(120);
    for (const { p, s } of seated) { expect(p.id).toMatch(/amphitheater$/); expect(map.stages.find((q) => q.id === p.id)!.look).toBe('amphitheater'); expect(s.seat).toBeGreaterThan(0.4); expect(s.seat).toBeLessThan(0.5); }
  });
  it('comes out the same every time', () => {
    const again = new Walks(map);
    expect(again.knots).toEqual(walks.knots);
    expect(again.places).toEqual(walks.places);
    expect(solidsOf(map).rings.length).toBeGreaterThan(200);
  });
});

describe('the gaps between two stands', () => {
  it('each have a way through where there is room, so that an avenue has more than two or three ways in', () => {
    const { body, margin, least } = CROWD.ground, row = standsOf(map.foodLots.find((r) => r.id === 'firefly-avenue-midway-side')!, map), middles = row.slice(1).map((b, i): [number, number] => [(row[i]!.x + b.x) / 2, (row[i]!.z + b.z) / 2]);
    const open = middles.filter(([x, z]) => walks.ground.roomAt(x, z) >= body + margin + least), through = open.filter(([x, z]) => walks.links.some((list, i) => list.some((l) => nearestOn([x, z], [[walks.knots[i]!.x, walks.knots[i]!.z], [walks.knots[l.to]!.x, walks.knots[l.to]!.z]]).distance < 1)));
    expect(open.length).toBeGreaterThan(18); expect(through.length).toBeGreaterThan(open.length * 0.6);
  });
});
