import { Ground, solidsOf, standsIn } from '../../src/crowd/ground.ts';
import { doorSpots, isVisited } from '../../src/crowd/doors.ts';
import { withPlots } from '../../src/grounds/layout.ts';
import { sceneMap } from '../../src/grounds/map.ts';
import type { Building, GroundsMap, HallPath, Path, Point } from '../../src/grounds/map.ts';
import { cornersOf } from '../../src/grounds/pens.ts';
import { boxOf, grow, inside, nearestOn } from '../../src/grounds/shapes.ts';
import { showcasesOf } from '../../src/grounds/showcase-plan.ts';
import { STYLE } from '../../src/grounds/style.ts';
import data from './hall-paths.json';

/** A door with the building it leads into, which way is out, and how wide its way may be. */
interface Goal { b: Building; at: Point; out: Point; wide: number; front: boolean }

const tenth = (v: number): number => Math.round(v * 10) / 10, far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Lays a paved way from every door that guests use to the nearest walk, by rule: round all that stands on the grounds, along the ways that are there already, and with a small
 * court before each front door. Then it joins what is close by but far round on foot, so that the ways make loops. Nothing on the map moves for it but trees, which the layout
 * lets step aside. The map comes in map metres and goes out the same way.
 */
export function withHallPaths(source: GroundsMap): GroundsMap & { hallPaths: HallPath[] } {
  const { frame } = source.bounds, map = withPlots(sceneMap({ ...source, hallPaths: [] })), { widths } = STYLE, solids = solidsOf(map), halls = showcasesOf(map), rows = [...map.foodLots, ...map.merchandise];
  const trees = solids.rounds.filter((r) => r.what === 'tree').map((r) => r.at);
  solids.rounds = solids.rounds.filter((r) => r.what !== 'tree');
  for (const s of map.stages) if (!s.building) solids.rounds.push({ at: s.at, r: data.audience, what: 'audience' });
  const area = (ring: readonly Point[], what: string): void => { solids.rings.push({ ring, what, gap: 0 }); };
  // A lot has room for the widest stand of any grade, and for the line before it.
  for (const grade of [1, 2, 3, 4] as const) for (const { x, z, turn, wide, back, front } of standsIn(map, () => grade)) { const reach = front + data.line, off = (reach + back) / 2; area(cornersOf({ x: x + Math.sin(turn) * off, z: z + Math.cos(turn) * off, turn, wide, deep: reach - back }), 'lot'); }
  for (const ring of [...map.rideAreas.map((r) => r.polygon), ...map.parking.flatMap((p) => p.polygons), ...map.parcels.flatMap((p) => (p.polygon ? [p.polygon] : []))]) area(ring, 'area');
  for (const s of [...map.bounds.streets, map.bounds.railroad]) solids.lines.push({ line: s.line, r: widths.street / 2, what: 'street' });
  const ground = new Ground(map, solids), { room, wide: across } = ground, cells = room.length, steps = [[1, 1], [-1, 1], [across, 1], [-across, 1], [across + 1, Math.SQRT2], [across - 1, Math.SQRT2], [1 - across, Math.SQRT2], [-across - 1, Math.SQRT2]] as const;

  /** A sheet of cells with a strip along each line. */
  const walk = new Uint8Array(cells), middle = new Uint8Array(cells), laid = new Uint8Array(cells), tree = new Uint8Array(cells), apron = new Uint8Array(cells), strip = new Uint8Array(cells);
  const mark = (to: Uint8Array, line: readonly Point[], r: number): void => line.forEach((a, i) => { const b = line[i + 1] ?? a, n = Math.ceil(far(a, b)) || 1, m = Math.ceil(r); for (let k = 0; k <= n; k++) for (let u = -m; u <= m; u++) for (let v = -m; v <= m; v++) if (Math.hypot(u, v) <= r) { const c = ground.cellOf(a[0] + ((b[0] - a[0]) * k) / n + u, a[1] + ((b[1] - a[1]) * k) / n + v); if (c >= 0) to[c] = 1; } });
  const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  // The showcase hall has a path and a plaza of its own.
  const walks: Path[] = [...map.walkways, { ...map.foodSpine, width: widths.brick }, ...halls.map(({ id, name, path: p }): Path => ({ id, name, line: [mid(p[2]!, p[3]!), mid(p[0]!, p[1]!)], width: 6 }))];
  for (const w of walks) { mark(walk, w.line, (w.width ?? widths.path) / 2); mark(middle, w.line, 1); }
  // Two walks whose ends are close by are joined by whoever walks, as at the street between the two halves of the fair.
  for (const w of walks) for (const p of [w.line[0]!, w.line.at(-1)!]) for (const v of walks) { const { at, distance } = nearestOn(p, v.line); if (v !== w && distance < data.loop.end) mark(walk, [p, at], 1); }
  for (const t of trees) mark(tree, [t], data.wide.most / 2 + 1);
  for (const r of rows) if (r.line) mark(strip, r.line, data.strip);
  const fill = (to: Uint8Array, ring: readonly Point[]): void => { const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let z = Math.min(...zs); z <= Math.max(...zs); z++) if (inside([x, z], ring)) { const c = ground.cellOf(x, z); if (c >= 0) to[c] = 1; } };
  for (const b of map.buildings) if (isVisited(b)) fill(apron, grow(b.polygon, widths.apron));
  for (const ring of [map.foodSpine.polygon, ...halls.map((h) => h.plaza)]) fill(walk, ring);

  /** Goes over the ground from a spot, the cheapest way first, and gives what it costs to each cell and where from. It ends where it is told to. A way needs so much room to either side, but for the gap between two stands and the step before a door. Without a need it goes by what is paved alone. */
  const search = (from: Point, need: number, cost: (cell: number) => number, end: (cell: number, spent: number) => boolean): { spent: Float64Array; end: number; to: (cell: number) => number[] } => {
    const start = ground.cellOf(...from), spent = new Float64Array(cells).fill(Infinity), came = new Int32Array(cells).fill(-1), queue: number[][] = [[start]];
    const to = (cell: number): number[] => { const way: number[] = []; for (let c = cell; c >= 0; c = came[c]!) way.push(c); return way.reverse(); };
    spent[start] = 0;
    for (let d = 0; d < queue.length; d++) for (const cell of queue[d] ?? []) {
      const here = spent[cell]!;
      if (Math.floor(here * 2) !== d) continue;
      if (end(cell, here)) return { spent, end: cell, to };
      for (const [step, long] of steps) {
        const next = cell + step, each = next >= 0 && next < cells ? cost(next) : Infinity;
        if (each === Infinity || (need > 0 && room[next]! < Math.min(walk[next] || laid[next] || strip[next] ? data.pass : need, data.door.pass + Math.max(0, far(ground.middle(next), from) - data.door.from) * data.door.each))) continue;
        const c = here + long * each;
        if (c >= spent[next]!) continue;
        spent[next] = c; came[next] = cell;
        const slot = Math.floor(c * 2);
        while (queue.length <= slot) queue.push([]);
        queue[slot]!.push(next);
      }
    }
    return { spent, end: -1, to };
  };
  const cheap = (c: number): number => (walk[c] || laid[c] ? data.cost.paved : strip[c] ? data.cost.strip : apron[c] ? data.cost.apron : 1) * (tree[c] ? data.cost.tree : 1), plain = (c: number): number => (walk[c] || laid[c] ? 1 : strip[c] ? data.cost.strip : data.cost.loop), paved = (c: number): number => (walk[c] || laid[c] ? 1 : Infinity);

  const paths: HallPath[] = [], count = new Map<string, number>();
  const add = ({ id, name }: { id: string; name: string }, line: Point[], width: number, court?: number): void => { const n = (count.get(id) ?? 0) + 1; count.set(id, n); paths.push({ id: `${id}-way-${n}`, name, width, ...(court ? { court } : {}), line }); mark(laid, line, 1); };
  /** The nearest spot on the middle of any way there is. */
  const onto = (p: Point): Point => [...walks, ...paths].map((w) => nearestOn(p, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a)).at;
  /** A way over some cells in as few straight pieces as it takes, from one spot to another. */
  const pull = (from: Point, over: readonly number[], to: Point, need: number): Point[] => {
    const points = [from, ...over.map((c) => ground.middle(c)), to], out = [from];
    for (let i = 0; i < points.length - 1;) { let j = points.length - 1; while (j > i + 1 && ground.roomAlong(points[i]!, points[j]!) < Math.min(need, ...points.slice(i, j + 1).map((p) => ground.roomAt(...p))) - 0.3) j--; out.push(points[j]!); i = j; }
    return out.filter((p, i) => !i || far(p, out[i - 1]!) > 0.5);
  };

  const size = (b: Building): number => { const { least, most, small, large } = data.wide; return Math.round(least + Math.min(1, Math.max(0, (boxOf(b.polygon).length - small) / (large - small))) * (most - least)); };
  const shown = new Set(halls.map((h) => h.id)), goals = map.buildings.filter((b) => isVisited(b) && !shown.has(b.id)).flatMap((b) => doorSpots(b, map).map((d, i): Goal => ({ b, at: [d.x, d.z], out: [-Math.sin(d.turn), -Math.cos(d.turn)], front: i === 0, wide: i === 0 ? size(b) : Math.max(data.wide.least, Math.round(size(b) * data.wide.side)) })));
  const off = new Map(goals.map((g) => [g, Math.min(...walks.map((w) => nearestOn(g.at, w.line).distance))]));
  // The front doors come first, the nearest to a walk before the others, so that those further off can branch off their ways.
  for (const front of [true, false]) for (const g of goals.filter((q) => q.front === front).sort((p, q) => off.get(p)! - off.get(q)!)) {
    const ahead = (d: number): Point => [g.at[0] + g.out[0] * d, g.at[1] + g.out[1] * d], deep = [...(front ? data.court.deep : []), ...data.step].find((d) => d < off.get(g)! && ground.roomAlong(g.at, ahead(d)) > data.door.pass && ground.roomAt(...ahead(d)) > data.pass) ?? 0;
    const mouth = ahead(deep), court = front ? Math.min(g.wide + data.court.more, Math.round(2 * (ground.roomAt(...mouth) - data.court.room))) : 0;
    // Where there is no room for a wide way, a narrower one does.
    for (let wide = g.wide; ; wide--) {
      if (wide < data.wide.tight) throw new Error(`no way to a door of ${g.b.id} at ${g.at.map(tenth).join(', ')}`);
      const need = wide / 2 + data.clear, { end, to } = search(mouth, need, cheap, (c) => middle[c] === 1);
      if (end < 0) continue;
      // Only what is new is laid, up to the first way it meets.
      const way = to(end), stop = way.findIndex((c, i) => i > 0 && (laid[c] || middle[c]));
      add(g.b, [...(deep ? [g.at] : []), ...(stop < 0 ? [onto(mouth)] : pull(mouth, way.slice(1, stop), onto(ground.middle(way[stop]!)), need))], wide, deep && court > wide ? court : undefined);
      break;
    }
  }
  // Loops: from every front door, and from every end of a walk that leads nowhere, to the spot that is close by but the furthest round on the paving.
  const { most, times, saves, apart, end: near } = data.loop, need = data.wide.link / 2 + data.clear, on = (c: number): boolean => laid[c] === 1 || walk[c] === 1;
  const ends = map.walkways.flatMap((w) => [w.line[0]!, w.line.at(-1)!].filter((p) => !map.gates.some((g) => far(g.at, p) < near) && ![...map.walkways.filter((v) => v !== w), map.foodSpine].some((v) => nearestOn(p, v.line).distance < near)).map((at) => ({ id: w.id, name: w.name, at })));
  for (const { id, name, at } of [...ends, ...goals.filter((g) => g.front).map((g) => ({ id: g.b.id, name: g.b.name, at: g.at }))]) {
    const { spent: round } = search(at, 0, paved, () => false), { spent, to } = search(at, need, plain, (_, n) => n > most);
    let best = -1, gain = saves;
    // What is not joined at all counts as far round.
    for (let c = 0; c < cells; c++) if ((laid[c] || middle[c]) && spent[c]! < most) { const g = Math.min(round[c]!, apart) - spent[c]! * times; if (g > gain) { gain = g; best = c; } }
    if (best < 0) continue;
    const way = to(best);
    for (let i = 1; i < way.length; i++) if (!on(way[i]!)) { let j = i; while (j < way.length - 1 && !on(way[j]!)) j++; if (j - i > near) add({ id, name }, pull(onto(ground.middle(way[i - 1]!)), way.slice(i, j), onto(ground.middle(way[j]!)), need), data.wide.link); i = j; }
  }
  return { ...source, hallPaths: paths.map((p) => ({ ...p, line: p.line.map(([x, z]): Point => [tenth(x + frame.width / 2), tenth(frame.height / 2 - z)]) })) };
}
