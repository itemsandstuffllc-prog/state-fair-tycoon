import { hallWays, mainWays } from './map.ts';
import type { Gate, GroundsMap, Path, Point, Row, Service, Spot } from './map.ts';
import { onLoop, roundCorners } from './motion.ts';
import type { Route } from './motion.ts';
import { placeStalls, stallSize } from './games.ts';
import type { PlacedStall } from './games.ts';
import { glasshouseGround } from './glasshouse-plan.ts';
import { cornersOf, isOpenBarn, pensUnder, placeYards } from './pens.ts';
import type { Pen } from './pens.ts';
import { Taken, boxOf, centroid, closed, distanceTo, inside, intoBox, lengthOf, nearestOn, pointAlong, random, spread, turnTo } from './shapes.ts';
import { showcaseGround } from './showcase-plan.ts';
import { MOTION, STANDS, STYLE } from './style.ts';

/** One copy of a repeated thing: where it stands, which way it looks, its size and its colour. */
export interface Copy { x: number; z: number; turn: number; scale?: number; tall?: number; y?: number; color?: string }

/** A ride: what it is, and where. */
export interface Ride { kind: string; at: Point; turn: number }

/** The fair's main ways and the food street. */
const waysOf = (map: GroundsMap): Path[] => [...mainWays(map), map.foodSpine];

/** The small paths, which have a width of their own. */
export const smallPaths = (map: GroundsMap): Path[] => map.walkways.filter((w) => w.width !== undefined);

/** The nearest point of any guest way. */
export function nearestWay(at: Point, ways: readonly Path[]): { at: Point; distance: number; along: Point } {
  return ways.map((w) => nearestOn(at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a));
}

/** The ground a thing covers, as points on its edge. Its front looks along its turn. */
function footprint([x, z]: Point, turn: number, wide: number, deep: number): Point[] {
  const c = Math.cos(turn), s = Math.sin(turn), points: Point[] = [];
  for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) for (const v of [-0.5, 0, 0.5]) points.push([x + u * wide * c + v * deep * s, z - u * wide * s + v * deep * c]);
  return points;
}

/** The least gap between the edge of a walkway and a stand or a hut beside it, in metres. */
const GAP = 0.3;

/** True when a stand at a spot would stand on a walkway or too close to one. */
export function standOnWay(p: Point, turn: number, map: GroundsMap, scale = 1): boolean {
  const w = STANDS.room.wide * scale, d = STANDS.room.deep * scale, path = STYLE.widths.path / 2 + GAP, { distance } = nearestWay(p, map.walkways);
  return distance < path + d / 2 || (distance < path + Math.hypot(w, d) / 2 && footprint(p, turn, w, d).some((q) => nearestWay(q, map.walkways).distance < path));
}

/** True when a hut at a spot would stand on a walkway or too close to one. */
export const hutOnWay = (p: Point, map: GroundsMap): boolean => nearestWay(p, map.walkways).distance < (STYLE.widths.path + STYLE.services.room) / 2 + GAP;

/** Where the map puts each stand of a row, before anything makes it step aside: evenly along the row's line, facing the guests. */
export function mapSpots(row: Row, map: GroundsMap): { at: Point; along: Point; side: number; turn: number }[] {
  return spread(row.line ?? [], row.line ? row.count : 0).map(({ at, along }) => {
    const way = nearestWay(at, row.zone === map.foodSpine.zone ? [map.foodSpine] : map.walkways), area = map.rideAreas.find((r) => inside(at, r.polygon));
    // Stands inside a ride area look into it, unless a walkway runs right by.
    const to = area && way.distance > 25 ? centroid(area.polygon) : way.at, side = along[0] * (to[1] - at[1]) - along[1] * (to[0] - at[0]) > 0 ? 1 : -1;
    return { at, along, side, turn: turnTo([-along[1] * side, along[0] * side]) };
  });
}

/** Keeps the answer for each map, since the same layout is asked for many times. */
function once<T>(make: (map: GroundsMap) => T): (map: GroundsMap) => T {
  const known = new WeakMap<GroundsMap, T>();
  return (map) => { if (!known.has(map)) known.set(map, make(map)); return known.get(map)!; };
}

/** Where every outdoor food stand goes, by the id of its row. */
const allStands = once((map: GroundsMap): Map<string, Copy[]> => {
  const { wide, deep, street } = STANDS.room, solid = [...map.buildings, ...map.water], placed: Copy[] = [], booths = map.merchandise.flatMap((r) => boothsOf(r, map)), spots = [...map.landmarks, ...map.stages, ...map.attractions].flatMap((f) => (f.at && !f.building ? [f.at] : [])), slide = slideOf(map);
  return new Map(map.foodLots.map((row) => {
    if (!row.line) return [row.id, []];
    const line = row.line, share = lengthOf(line) / row.count, onStreet = row.zone === map.foodSpine.zone;
    // Small steps along the row and back from it, the nearest first.
    const steps = Array.from({ length: 41 }, (_, i) => ((i - 20) / 8) * share).flatMap((shift) => Array.from({ length: 44 }, (_, k) => ({ shift, back: k / 2, cost: k / 2 + Math.abs(shift) * 0.8 }))).sort((a, b) => a.cost - b.cost);
    const bases = mapSpots(row, map);
    /** Lays the row with its stands at one size, or gives null when they do not all fit. */
    const lay = (scale: number): Copy[] | null => {
      const w = wide * scale, d = deep * scale, laid: Copy[] = [];
      for (const { at, along, side, turn } of bases) {
        const spot = ({ shift, back }: { shift: number; back: number }): Point => [at[0] + along[0] * shift + along[1] * side * back, at[1] + along[1] * shift - along[0] * side * back];
        const good = steps.find((step) => {
          const p = spot(step), far = (q: Point): number => Math.hypot(q[0] - p[0], q[1] - p[1]);
          if ([...placed, ...laid].some((s) => far([s.x, s.z]) < Math.max(w, wide * (s.scale ?? 1)) + 0.2) || booths.some((b) => far([b.x, b.z]) < w / 2 + 1.8) || spots.some((q) => far(q) < 11)) return false;
          if (slide && far([slide.x, slide.z]) < STYLE.slide.length / 2 + 6) return false;
          // A walkway close by must run in front of the counter, not behind it.
          const next = nearestWay(p, map.walkways);
          if (next.distance < 25 && (next.at[0] - p[0]) * Math.sin(turn) + (next.at[1] - p[1]) * Math.cos(turn) < next.distance * (onStreet ? 0.4 : -0.1)) return false;
          if (standOnWay(p, turn, map, scale) || (onStreet && nearestOn(p, map.foodSpine.line).distance < street)) return false;
          return !footprint(p, turn, w, d).some((q) => solid.some((b) => inside(q, b.polygon)));
        });
        if (!good) return null;
        const [x, z] = spot(good);
        laid.push({ x, z, turn, scale });
      }
      return laid;
    };
    // A row that is too short for its count gets smaller stands.
    for (let scale = Math.min(1, share / (wide + 0.3)); scale > 0.6; scale *= 0.95) {
      const laid = lay(scale);
      if (laid) { placed.push(...laid); return [row.id, laid]; }
    }
    throw new Error(`no room for the stands of ${row.id}`);
  }));
});

/** Food stands along one outdoor row, as many as its count, with their counters toward the guests. Each steps back from its row, or along it, until it is off every walkway and building. */
export const standsOf = (row: Row, map: GroundsMap): Copy[] => allStands(map).get(row.id) ?? [];

/** A guest service with the place it is drawn at. The ones indoors stay where the map has them. */
export interface PlacedService extends Service { turn: number; indoors: boolean }

/** Every guest service. One without a building gets a hut near its spot, clear of the walkways, the buildings, the stands and the booths. */
export const servicesOf = once((map: GroundsMap): PlacedService[] => {
  const r = STYLE.services.room / 2, huts: Point[] = [], stands = map.foodLots.flatMap((f) => standsOf(f, map)), booths = map.merchandise.flatMap((f) => boothsOf(f, map)), spots = [...map.landmarks, ...map.stages, ...map.attractions].flatMap((f) => (f.at && !f.building ? [f.at] : []));
  const clear = (p: Point): boolean => {
    const far = (q: Point): number => Math.hypot(q[0] - p[0], q[1] - p[1]);
    return !hutOnWay(p, map) && ![...map.buildings, ...map.water].some((b) => inside(p, b.polygon) || nearestOn(p, closed(b.polygon)).distance < r + 0.5)
      && !stands.some((s) => far([s.x, s.z]) < r + 5.5) && !booths.some((b) => far([b.x, b.z]) < r + 2) && !huts.some((q) => far(q) < r * 2) && !spots.some((q) => far(q) < r + 7);
  };
  return map.guestServices.map((s) => {
    if (s.building) return { ...s, turn: 0, indoors: true };
    let at = s.at;
    // Wider and wider rings round the spot on the map.
    for (let i = 0; !clear(at); i++) { if (i > 3000) throw new Error(`no room for ${s.id}`); const a = i * 2.4, far = Math.sqrt(i) * 0.6; at = [s.at[0] + Math.cos(a) * far, s.at[1] + Math.sin(a) * far]; }
    huts.push(at);
    const way = nearestWay(at, map.walkways).at;
    return { ...s, at, turn: turnTo([way[0] - at[0], way[1] - at[1]]), indoors: false };
  });
});

/** The tractor's way round, from the map, with its corners rounded. In front of the main gate it keeps out from under the canopy. */
export const trolleyRoute = once((map: GroundsMap): Route | null => {
  const trolley = map.transport?.trolley;
  if (!trolley) return null;
  const { corner, gateClear, hitch } = MOTION.trolley, gate = map.gates.find((g) => g.main)!, out = wayOut(gate, map);
  const loop = trolley.line.map((p): Point => { const x = p[0] - gate.at[0], z = p[1] - gate.at[1], off = x * out[0] + z * out[1], more = off >= 0 && Math.abs(x * out[1] - z * out[0]) < STYLE.gate.span ? Math.max(0, gateClear - off) : 0; return [p[0] + out[0] * more, p[1] + out[1] * more]; });
  const line = roundCorners(loop, corner);
  // The wagon, not the tractor, stops right at the gate.
  return { line, stop: distanceTo(gate.at, line) + hitch };
});

/** The spot in front of the main gate where the hay wagon stops. */
export function trolleyStop(map: GroundsMap): Point | null {
  const route = trolleyRoute(map);
  return route && onLoop(route.line, route.stop - MOTION.trolley.hitch).at;
}

/** Where the bus from outside sets guests down: the stop inside the fence on the shuttle that also stops at a lot outside it. */
export function dropOffOf(map: GroundsMap): Spot | null {
  const within = (s: Spot): boolean => map.bounds.gatedGrounds.some((g) => inside(s.at, g.polygon));
  return map.transport?.shuttles?.find((l) => l.stops.some(within) && !l.stops.every(within))?.stops.find(within) ?? null;
}

/** The map with an outline for every plot. A plot that the map cannot place gets the nearest clear ground outside the fence. */
export function withPlots(map: GroundsMap): GroundsMap {
  if (map.parcels.every((p) => p.polygon)) return map;
  const { wide, deep, apart } = STYLE.plot, taken = new Taken(map.bounds.frame), route = trolleyRoute(map);
  for (const f of [...map.buildings, ...map.water, ...map.rideAreas]) taken.area(f.polygon, apart);
  const fenced = map.bounds.gatedGrounds.map((g) => g.polygon);
  for (const ring of [...map.parking.flatMap((p) => p.polygons), ...map.parcels.flatMap((p) => (p.polygon ? [p.polygon] : []))]) taken.area(ring, apart / 2);
  for (const f of [...map.bounds.streets, map.bounds.railroad, ...map.walkways]) taken.line(f.line, STYLE.widths.street / 2 + apart / 2);
  if (route) taken.line(route.line, apart);
  const parcels = map.parcels.map((plot) => {
    if (plot.polygon) return plot;
    const zone = map.zones.find((z) => z.id === plot.nearZone), aim = centroid(zone?.polygons[0] ?? map.bounds.site.polygon), site = map.bounds.site.polygon, { width, height } = map.bounds.frame;
    const middles: Point[] = [];
    for (let x = -width / 2; x < width / 2; x += 8) for (let z = -height / 2; z < height / 2; z += 8) middles.push([x, z]);
    const far = ([x, z]: Point): number => Math.hypot(x - aim[0], z - aim[1]), clear = (p: Point): boolean => taken.free(p) && inside(p, site) && !fenced.some((f) => inside(p, f));
    const at = middles.sort((a, b) => far(a) - far(b)).find(([x, z]) => Array.from({ length: 80 }, (_, i): Point => [x + ((i % 8) / 7 - 0.5) * wide, z + (Math.floor(i / 8) / 9 - 0.5) * deep]).every(clear));
    const best = at ? ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([u, v]): Point => [at[0] + u * wide, at[1] + v * deep]) : null;
    if (best) taken.area(best, apart / 2);
    return { ...plot, polygon: best };
  });
  return { ...map, parcels };
}

/** Market booths along one outdoor row. Rows too short for their count are doubled up, and none stand on a walkway. */
export function boothsOf(row: Row, map: GroundsMap): Copy[] {
  if (!row.line) return [];
  const wide = 3.25, { colors } = STYLE.booths, rows = Math.max(2, Math.ceil((row.count * wide) / lengthOf(row.line))), each = Math.ceil(row.count / rows);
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

/** The brick plaza at the main gate: how far it reaches to either side, and a spot of it, so far along the fence and so far outside. The fair's side is below zero. */
export function gatePlaza(map: GroundsMap): { half: number; spot: (along: number, out: number) => Point } {
  const gate = map.gates.find((g) => g.main)!, out = wayOut(gate, map);
  return { half: STYLE.gate.span / 2 + 6, spot: (a, b) => [gate.at[0] - out[1] * a + out[0] * b, gate.at[1] + out[0] * a + out[1] * b] };
}

/** Which way a landmark, a stage or an attraction looks: toward the nearest main way. The timber stage has the pond at its back, and its audience before it. */
export function spotTurn(map: GroundsMap, s: Spot): number {
  const near = mainWays(map).map((w) => nearestOn(s.at, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)), pond = map.water.map((w) => centroid(w.polygon)).sort((a, b) => Math.hypot(a[0] - s.at[0], a[1] - s.at[1]) - Math.hypot(b[0] - s.at[0], b[1] - s.at[1]))[0];
  return s.look === 'timber-stage' && pond ? turnTo([s.at[0] - pond[0], s.at[1] - pond[1]]) : turnTo([near.at[0] - s.at[0], near.at[1] - s.at[1]]);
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

/** The yards for animals beside the barns. */
export const yardsOf = once((map: GroundsMap): Pen[] => placeYards(map, baseGround(map)));

/** The place of every game stall that a carnival can bring. All of them are kept free of trees, fences and carts, so that the grounds are laid out alike at every fair. */
export const stallPlacesOf = once((map: GroundsMap): PlacedStall[] => placeStalls(map, baseGround(map)));

/** The game stalls that are there. */
export const stallsOf = once((map: GroundsMap): PlacedStall[] => stallPlacesOf(map).filter((s) => !map.stalls || map.stalls.includes(s.id)));

/** The map with only these game stalls on it. The places of the others are bare ground. */
export const withStalls = (map: GroundsMap, ids: readonly string[]): GroundsMap => ({ ...map, stalls: ids });

/** Every pen of the fair: those under the barns' roofs, in scene units, and the yards. */
export const pensOf = once((map: GroundsMap): Pen[] => [
  ...map.buildings.filter(isOpenBarn).flatMap((b) => pensUnder(b.polygon.map((q) => intoBox(q, boxOf(b.polygon))), b.id).map((p) => { const box = boxOf(b.polygon), c = Math.cos(box.turn), s = Math.sin(box.turn); return { ...p, x: box.x + p.x * c + p.z * s, z: box.z + p.z * c - p.x * s, turn: p.turn + box.turn }; })),
  ...yardsOf(map),
]);

/** Marks everything that stands on the ground, so trees, lamps and rides keep off it. */
export function takenGround(map: GroundsMap): Taken {
  const taken = baseGround(map);
  for (const y of yardsOf(map)) taken.area(cornersOf(y), 1.5);
  for (const s of stallPlacesOf(map)) taken.area(cornersOf({ ...s, ...stallSize(s.kind) }), 6);
  return taken;
}

/** The ground taken by everything the map itself places. */
function baseGround(map: GroundsMap): Taken {
  const taken = new Taken(map.bounds.frame), { widths } = STYLE;
  for (const b of map.buildings) taken.area(b.polygon, 5);
  for (const s of [...map.bounds.streets, map.bounds.railroad]) taken.line(s.line, widths.street / 2 + 3);
  for (const p of map.parking) for (const ring of p.polygons) taken.area(ring, 1);
  for (const f of [...map.water]) taken.area(f.polygon, 3);
  for (const l of map.landmarks) { if (l.line) taken.line(l.line, 6); if (l.at) taken.spot(l.at, 9); for (const s of l.stations ?? []) taken.spot(s.at, 18); }
  for (const s of [...map.stages, ...map.attractions]) taken.spot(s.at, 'look' in s ? 11 : 7);
  for (const row of map.foodLots) for (const s of standsOf(row, map)) taken.spot([s.x, s.z], 7.5);
  for (const row of map.merchandise) for (const s of boothsOf(row, map)) taken.spot([s.x, s.z], 3);
  for (const s of servicesOf(map)) if (!s.indoors) taken.spot(s.at, STYLE.services.room / 2 + 6);
  const route = trolleyRoute(map), stop = dropOffOf(map);
  if (route) taken.line(route.line, MOTION.trolley.lane / 2 + 2.5);
  if (stop) taken.spot(stop.at, 8);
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

/** Lamp posts down both sides of the main ways, or of the ways given, taking turns. */
export function lampsOf(map: GroundsMap, taken: Taken, ways: readonly Path[] = waysOf(map)): Point[] {
  const { every, side: far, street } = STYLE.lamps, lamps: Point[] = [];
  for (const way of ways) spread(way.line, Math.max(1, Math.round(lengthOf(way.line) / every))).forEach(({ at, along }, i) => {
    // Lamps stand as far from the edge of a small path as from that of a wide one.
    const side = far + ((way.width ?? STYLE.widths.path) - STYLE.widths.path) / 2;
    for (const k of i % 2 ? [1, -1] : [-1, 1]) {
      const spot: Point = [at[0] - along[1] * side * k, at[1] + along[0] * side * k];
      // The middle of the food street is lit from its lawns.
      if (taken.free(spot) && !(inside(spot, map.foodSpine.polygon) && nearestOn(spot, map.foodSpine.line).distance < street) && !map.walkways.some((w) => nearestOn(spot, w.line).distance < (w.width ?? STYLE.widths.path) / 2) && !lamps.some((l) => Math.hypot(l[0] - spot[0], l[1] - spot[1]) < every * 0.6)) { lamps.push(spot); break; }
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
  const main = mainWays(map), lifts = map.landmarks.flatMap((l) => (l.line ? [l.line] : []));
  // Crowns keep clear of the chairs, which come down low by the stations.
  const clear = (p: Point): boolean => taken.free(p) && !lifts.some((l) => nearestOn(p, l).distance < t.liftSide) && nearestWay(p, main).distance > widths.path / 2 + 2.5 && !map.rideAreas.some((r) => inside(p, r.polygon)) && !inside(p, map.foodSpine.polygon);
  for (const grove of [t.woods, t.park, t.square]) {
    const ring = map.zones.find((z) => z.id === grove.zone)?.polygons[grove.polygon];
    if (!ring) throw new Error(`style.json plants trees in a zone the map does not have: ${grove.zone}`);
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0;
    for (let i = 0; i < (w * d * 5) / grove.gap ** 2; i++) { const p: Point = [x0 + next() * w, z0 + next() * d]; if (inside(p, ring) && clear(p)) put(p, grove.gap); }
  }
  for (const way of main) for (const { at, along } of spread(way.line, Math.max(1, Math.round(lengthOf(way.line) / t.pathEvery)))) for (const k of [-1, 1]) {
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

/** The trees with those that would stand on a way to a hall moved to the nearest free ground beside it. */
function offHallWays(map: GroundsMap, taken: Taken, trees: readonly Copy[]): Copy[] {
  const { pathGap, liftSide } = STYLE.trees, halls = hallWays(map), paths = [...halls, ...smallPaths(map)], lifts = map.landmarks.flatMap((l) => (l.line ? [l.line] : [])), on = (p: Point, ways: readonly { line: Point[]; width?: number }[]): boolean => ways.some((w) => nearestOn(p, w.line).distance < w.width! / 2 + pathGap), glass = glasshouseGround(map), hall = showcaseGround(map), out = [...trees];
  trees.forEach((t, i) => {
    if (!on([t.x, t.z], halls)) return;
    // Wider and wider rings round where it stood.
    for (let k = 1; k < 2000; k++) {
      const a = k * 2.4, far = Math.sqrt(k) * 0.9, p: Point = [t.x + Math.cos(a) * far, t.z + Math.sin(a) * far];
      if (!taken.free(p) || on(p, paths) || glass(p) || hall(p) || nearestWay(p, mainWays(map)).distance < STYLE.widths.path / 2 + 2.5 || lifts.some((l) => nearestOn(p, l).distance < liftSide) || map.rideAreas.some((r) => inside(p, r.polygon)) || out.some((q, j) => j !== i && Math.hypot(q.x - p[0], q.z - p[1]) < 5)) continue;
      out[i] = { ...t, x: p[0], z: p[1] };
      return;
    }
    throw new Error(`no ground for the tree at ${t.x.toFixed(0)}, ${t.z.toFixed(0)}`);
  });
  return out;
}

/** The trees by kind: every fifth is a pine. The ones over the ground of the butterfly house and the showcase hall and over the small paths are left out last, so that every other tree keeps its place and its kind. Those on a way to a hall step aside instead. */
export function treeKinds(map: GroundsMap, taken: Taken): { oaks: Copy[]; pines: Copy[] } {
  const trees = offHallWays(map, taken, treesOf(map, taken)), glass = glasshouseGround(map), hall = showcaseGround(map), paths = smallPaths(map), { pathGap } = STYLE.trees;
  const over = (p: Point): boolean => glass(p) || hall(p) || paths.some((w) => nearestOn(p, w.line).distance < w.width! / 2 + pathGap), keep = (pine: boolean): Copy[] => trees.filter((t, i) => (i % 5 === 0) === pine && !over([t.x, t.z]));
  return { oaks: keep(false), pines: keep(true) };
}

/** Everything that is placed round what the map has: the rides, the lamps, the trees and the fences. */
export interface Furniture { rides: Ride[]; lamps: Point[]; trees: { oaks: Copy[]; pines: Copy[] }; fences: { fair: Copy[]; plots: Copy[] } }

/** Places the rides, the lamps, the trees and the fences, in the order that keeps them off each other. */
export const furnitureOf = once((map: GroundsMap): Furniture => {
  const taken = takenGround(map), rides = ridesOf(map, taken), lamps = lampsOf(map, taken);
  for (const l of lamps) taken.spot(l, 3);
  const trees = treeKinds(map, taken);
  // Lamps by the small paths come last, so that they move nothing else.
  return { rides, lamps: [...lamps, ...lampsOf(map, taken, smallPaths(map))], trees, fences: fencesOf(map) };
});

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
  const stands = map.foodLots.flatMap((r) => standsOf(r, map)), stalls = stallPlacesOf(map), byStand = (p: Point): boolean => stands.some((s) => Math.hypot(s.x - p[0], s.z - p[1]) < 8) || stalls.some((s) => Math.hypot(s.x - p[0], s.z - p[1]) < stallSize(s.kind).wide / 2 + 3);
  const rideGap = (p: Point): boolean => atWay(p) || byStand(p) || bySlide(p) || inBuilding(p) || Math.floor((p[0] + p[1]) / 14 + 500) % 6 === 0;
  return {
    fair: [...map.bounds.gatedGrounds.flatMap((g) => fenceOf(g.polygon, every, (p) => atWay(p) || atGate(p))), ...map.rideAreas.flatMap((r) => fenceOf(r.polygon, every, rideGap))],
    plots: map.parcels.flatMap((p) => (p.polygon ? fenceOf(p.polygon, every, (q) => inBuilding(q) || atWay(q)) : [])),
  };
}
