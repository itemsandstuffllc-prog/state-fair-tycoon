import type { Gate, GroundsMap, Path, Point, Row } from './map.ts';
import { Taken, centroid, closed, inside, lengthOf, nearestOn, pointAlong, random, spread, turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

/** One copy of a repeated thing: where it stands, which way it looks, its size and its colour. */
export interface Copy { x: number; z: number; turn: number; scale?: number; tall?: number; y?: number; color?: string }

/** A ride: what it is, and where. */
export interface Ride { kind: string; at: Point; turn: number }

/** The paved ways guests use. */
const waysOf = (map: GroundsMap): Path[] => [...map.walkways, map.foodSpine];

/** The nearest point of any guest way. */
export function nearestWay(at: Point, ways: readonly Path[]): { at: Point; distance: number; along: Point } {
  return ways.map((w) => nearestOn(at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a));
}

/** Food stands along one outdoor row, as many as its count, with their counters toward the guests. */
export function standsOf(row: Row, map: GroundsMap): Copy[] {
  if (!row.line) return [];
  const { colors, scale } = STYLE.stands, ways = row.zone === map.foodSpine.zone ? [map.foodSpine] : waysOf(map);
  return spread(row.line, row.count).map(({ at, along }, i) => {
    const way = nearestWay(at, ways), area = map.rideAreas.find((r) => inside(at, r.polygon));
    // Stands inside a ride area look into it, unless a walkway runs right by.
    const to = area && way.distance > 25 ? centroid(area.polygon) : way.at, side = along[0] * (to[1] - at[1]) - along[1] * (to[0] - at[0]) > 0 ? 1 : -1;
    // A stand that the map puts on a walkway steps back to its edge.
    const room = STYLE.widths.path / 2 + 3, back = ways[0] !== map.foodSpine && way.distance < room ? room - way.distance : 0;
    return { x: at[0] + along[1] * side * back, z: at[1] - along[0] * side * back, turn: turnTo([-along[1] * side, along[0] * side]), scale, color: colors[(i * 3 + row.count) % colors.length]! };
  });
}

/** Market booths along one outdoor row. Rows too short for their count are doubled up, and none stand on a walkway. */
export function boothsOf(row: Row, map: GroundsMap): Copy[] {
  if (!row.line) return [];
  const wide = 3.25, { colors } = STYLE.stands, rows = Math.max(2, Math.ceil((row.count * wide) / lengthOf(row.line))), each = Math.ceil(row.count / rows);
  const onPath = nearestWay(pointAlong(row.line, lengthOf(row.line) / 2).at, map.walkways).distance < STYLE.widths.path / 2;
  const first = onPath ? STYLE.widths.path / 2 + 2 : 1.8;
  return Array.from({ length: row.count }, (_, i) => {
    const line = Math.floor(i / each), inRow = Math.min(each, row.count - line * each), { at, along } = pointAlong(row.line!, (lengthOf(row.line!) * ((i % each) + 0.5)) / inRow);
    const side = line % 2 ? -1 : 1, off = side * (first + Math.floor(line / 2) * 5.5), out: Point = [-along[1] * side, along[0] * side];
    return { x: at[0] - along[1] * off, z: at[1] + along[0] * off, turn: turnTo(onPath ? [-out[0], -out[1]] : out), color: colors[(i * 5 + line) % colors.length]! };
  });
}

/** Which way is out through a gate: square to the nearest fence, away from the grounds. */
export function wayOut(gate: Gate, map: GroundsMap): Point {
  const near = map.bounds.gatedGrounds.map((g) => ({ g, ...nearestOn(gate.at, closed(g.polygon)) })).reduce((a, b) => (b.distance < a.distance ? b : a));
  const out: Point = [-near.along[1], near.along[0]], test: Point = [near.at[0] + out[0] * 2, near.at[1] + out[1] * 2];
  return inside(test, near.g.polygon) ? [-out[0], -out[1]] : out;
}

/** The giant slide's place: beside the chairlift, running the same way, with riders going down the way the map says. */
export function slideOf(map: GroundsMap): Copy | null {
  const slide = map.landmarks.find((l) => l.look === 'giant-slide'), lift = map.landmarks.find((l) => l.line);
  if (!slide?.at) return null;
  const compass: Record<string, Point> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }, down = compass[slide.faces ?? 'north']!;
  let along: Point = lift?.line ? nearestOn(slide.at, lift.line).along : down;
  if (along[0] * down[0] + along[1] * down[1] < 0) along = [-along[0], -along[1]];
  return { x: slide.at[0], z: slide.at[1], turn: turnTo(along) };
}

/** Marks everything that stands on the ground, so trees, lamps and rides keep off it. */
export function takenGround(map: GroundsMap): Taken {
  const taken = new Taken(map.bounds.frame), { widths } = STYLE;
  for (const b of map.buildings) taken.area(b.polygon, 5);
  for (const s of [...map.bounds.streets, map.bounds.railroad]) taken.line(s.line, widths.street / 2 + 3);
  for (const p of map.parking) for (const ring of p.polygons) taken.area(ring, 1);
  for (const f of [...map.water]) taken.area(f.polygon, 3);
  for (const l of map.landmarks) { if (l.line) taken.line(l.line, 6); if (l.at) taken.spot(l.at, 9); for (const s of l.stations ?? []) taken.spot(s.at, 13); }
  for (const s of [...map.stages, ...map.attractions]) taken.spot(s.at, 'look' in s ? 11 : 7);
  for (const row of map.foodLots) for (const s of standsOf(row, map)) taken.spot([s.x, s.z], 7.5);
  for (const row of map.merchandise) for (const s of boothsOf(row, map)) taken.spot([s.x, s.z], 3);
  for (const g of map.gates) taken.spot(g.at, g.main ? 16 : 9);
  const slide = slideOf(map), main = map.gates.find((g) => g.main)!;
  if (slide) { const s = Math.sin(slide.turn) * 26, c = Math.cos(slide.turn) * 26; taken.line([[slide.x - s, slide.z - c], [slide.x + s, slide.z + c]], 10); }
  const out = wayOut(main, map), half = STYLE.gate.span / 2;
  taken.line([[main.at[0] - out[1] * half, main.at[1] + out[0] * half], [main.at[0] + out[1] * half, main.at[1] - out[0] * half]], 37);
  return taken;
}

/** Puts plain rides into each ride area, the big ones first, clear of each other and of what is there. Marks their ground as taken. */
export function ridesOf(map: GroundsMap, taken: Taken): Ride[] {
  const next = random(77), lists = STYLE.rides as Record<string, string[]>, room = STYLE.rideRoom as Record<string, number>, rides: Ride[] = [];
  for (const area of map.rideAreas) {
    const xs = area.polygon.map((p) => p[0]), zs = area.polygon.map((p) => p[1]), edge = closed(area.polygon), x0 = Math.min(...xs), z0 = Math.min(...zs);
    for (const kind of lists[area.id] ?? lists.other!) {
      const r = room[kind]!;
      let best: Point | null = null, gap = -1;
      for (let i = 0; i < 260; i++) {
        const at: Point = [x0 + next() * (Math.max(...xs) - x0), z0 + next() * (Math.max(...zs) - z0)];
        const clear = [0, 1, 2, 3, 4, 5, 6, 7].every((k) => taken.free([at[0] + Math.cos(k * 0.785) * r * 0.9, at[1] + Math.sin(k * 0.785) * r * 0.9])) && taken.free(at);
        if (!clear || !inside(at, area.polygon) || nearestOn(at, edge).distance < r + 1) continue;
        const near = Math.min(120, ...rides.map((q) => Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) - r - room[q.kind]!));
        if (near > gap) { gap = near; best = at; }
      }
      if (best && gap > 1) rides.push({ kind, at: best, turn: kind === 'wheel' ? 0.4 : next() * 6.28 });
    }
  }
  for (const ride of rides) taken.spot(ride.at, room[ride.kind]!);
  return rides;
}

/** Lamp posts down both sides of the guest ways, taking turns. */
export function lampsOf(map: GroundsMap, taken: Taken): Point[] {
  const { every, side } = STYLE.lamps, lamps: Point[] = [];
  for (const way of waysOf(map)) spread(way.line, Math.max(1, Math.round(lengthOf(way.line) / every))).forEach(({ at, along }, i) => {
    for (const k of i % 2 ? [1, -1] : [-1, 1]) {
      const spot: Point = [at[0] - along[1] * side * k, at[1] + along[0] * side * k];
      if (taken.free(spot) && !map.walkways.some((w) => nearestOn(spot, w.line).distance < STYLE.widths.path / 2) && !lamps.some((l) => Math.hypot(l[0] - spot[0], l[1] - spot[1]) < every * 0.6)) { lamps.push(spot); break; }
    }
  });
  return lamps;
}

/** Trees: thick in the nature park, loose in the other parks, in rows by the walkways, and in clumps outside the fence. */
export function treesOf(map: GroundsMap, taken: Taken): Copy[] {
  const next = random(2026), { trees: t, widths } = STYLE, trees: Copy[] = [], tints = ['#ffffff', '#e2efb0', '#c4dba4', '#f2e3a0', '#b9d0a8'], cells = new Map<string, Copy[]>();
  const near = (x: number, z: number, gap: number): boolean => {
    const a = Math.floor(x / 20), b = Math.floor(z / 20);
    for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) if (cells.get(`${i},${j}`)?.some((q) => Math.hypot(q.x - x, q.z - z) < gap)) return true;
    return false;
  };
  const put = ([x, z]: Point, gap: number): void => {
    if (near(x, z, gap)) return;
    const tree = { x, z, turn: next() * 6.28, scale: 0.95 + next() * 0.85, tall: 0.9 + next() * 0.3, color: tints[Math.floor(next() * 5)]! }, key = `${Math.floor(x / 20)},${Math.floor(z / 20)}`;
    trees.push(tree);
    cells.set(key, [...(cells.get(key) ?? []), tree]);
  };
  const clear = (p: Point): boolean => taken.free(p) && nearestWay(p, map.walkways).distance > widths.path / 2 + 2.5 && !map.rideAreas.some((r) => inside(p, r.polygon)) && !inside(p, map.foodSpine.polygon);
  for (const grove of [t.woods, t.park, t.square]) {
    const ring = map.zones.find((z) => z.id === grove.zone)?.polygons[grove.polygon];
    if (!ring) throw new Error(`style.json plants trees in a zone the map does not have: ${grove.zone}`);
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0;
    for (let i = 0; i < (w * d * 5) / grove.gap ** 2; i++) { const p: Point = [x0 + next() * w, z0 + next() * d]; if (inside(p, ring) && clear(p)) put(p, grove.gap); }
  }
  for (const way of map.walkways) for (const { at, along } of spread(way.line, Math.max(1, Math.round(lengthOf(way.line) / t.pathEvery)))) for (const k of [-1, 1]) {
    const p: Point = [at[0] - along[1] * t.pathSide * k + next() * 2, at[1] + along[0] * t.pathSide * k + next() * 2];
    if (clear(p)) put(p, 9);
  }
  const { width, height } = map.bounds.frame, site = map.bounds.site.polygon, w = width + t.edge * 2, h = height + t.edge * 2;
  for (let i = 0; i < (w * h * 1.5) / t.outsideEvery ** 2; i++) {
    const p: Point = [(next() - 0.5) * w, (next() - 0.5) * h], off = Math.abs(p[0]) > width / 2 + 4 || Math.abs(p[1]) > height / 2 + 4;
    if (inside(p, site) || !(off || taken.free(p)) || map.bounds.streets.some((s) => nearestOn(p, s.line).distance < 14)) continue;
    // Trees outside grow in clumps.
    for (let k = 0; k < 3; k++) { const q: Point = [p[0] + (next() - 0.5) * 16, p[1] + (next() - 0.5) * 16]; if (off || taken.free(q)) put(q, 6); }
  }
  return trees;
}

/** Fence posts around an outline, leaving out the places a test opens. Each post carries the panel to the next one. */
export function fenceOf(ring: readonly Point[], every: number, open: (p: Point) => boolean): Copy[] {
  const line = closed(ring);
  return line.slice(1).flatMap((end, i) => {
    const start = line[i]!, length = Math.hypot(end[0] - start[0], end[1] - start[1]), n = Math.max(1, Math.round(length / every)), dx = (end[0] - start[0]) / n, dz = (end[1] - start[1]) / n;
    return Array.from({ length: n }, (_, k): Copy => ({ x: start[0] + dx * (k + 0.5), z: start[1] + dz * (k + 0.5), turn: Math.atan2(-dz, dx), scale: length / n / every })).filter((p) => !open([p.x, p.z]));
  });
}

/** Every fence: the fair's own, with gaps at the gates and the walkways, the ride areas', and the plots of land for sale. */
export function fencesOf(map: GroundsMap): { fair: Copy[]; plots: Copy[] } {
  const { every, gateGap } = STYLE.fence, { path } = STYLE.widths;
  const atWay = (p: Point): boolean => map.walkways.some((w) => nearestOn(p, w.line).distance < path / 2 + 2);
  const atGate = (p: Point): boolean => map.gates.some((g) => Math.hypot(g.at[0] - p[0], g.at[1] - p[1]) < (g.main ? STYLE.gate.span / 2 : gateGap));
  const inBuilding = (p: Point): boolean => map.buildings.some((b) => inside(p, b.polygon));
  const slide = slideOf(map), bySlide = (p: Point): boolean => slide !== null && Math.hypot(slide.x - p[0], slide.z - p[1]) < STYLE.slide.length / 2 + 6;
  const stands = map.foodLots.flatMap((r) => standsOf(r, map)), byStand = (p: Point): boolean => stands.some((s) => Math.hypot(s.x - p[0], s.z - p[1]) < 8);
  const rideGap = (p: Point): boolean => atWay(p) || byStand(p) || bySlide(p) || inBuilding(p) || Math.floor((p[0] + p[1]) / 14 + 500) % 6 === 0;
  return {
    fair: [...map.bounds.gatedGrounds.flatMap((g) => fenceOf(g.polygon, every, (p) => atWay(p) || atGate(p))), ...map.rideAreas.flatMap((r) => fenceOf(r.polygon, every, rideGap))],
    plots: map.parcels.flatMap((p) => (p.polygon ? fenceOf(p.polygon, every, (q) => inBuilding(q) || atWay(q)) : [])),
  };
}
