/**
 * Addendum 15: how the foot traffic past each game stall follows from the map. It reads where the page draws the stalls and prints the number of each beside the one
 * in `games.traffic` in src/tunables.ts. Run it again when a stall, a path, a wristband hut or a row of food stands has moved, and copy the new numbers over.
 * It measures on the source map's own distances. The map that the page draws is pulled closer together (tools/map/closer.json), which is a matter of looks and changes no number here.
 * Only this script and its test look at the page's code. The simulation itself plays by the numbers alone.
 * Usage: node src/runners/foot_traffic.ts
 */
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TUNABLES as T } from '../tunables.ts';

type Point = readonly [number, number];
interface Path { id: string; line: Point[]; width?: number }
interface GroundsMap { walkways: Path[]; foodLots: { id: string }[] }
interface Copy { x: number; z: number }
interface Page {
  map: GroundsMap; stalls: (Copy & { id: string; kind: string })[]; stands: Copy[]; huts: { id: string; at: Point }[]; rides: { kind: string; at: Point; room: number }[];
  nearest: (at: Point, ways: readonly Path[]) => { at: Point; distance: number };
}

/** The weights of what brings guests past a stall. Design choices, set here so that a usual stall comes out near 1. Distances are in metres. */
export const PASSING = {
  walk: 1, // everybody on the main walk, for a stall right at its edge
  walkHalf: 15, // and half as many for each 15 m that a stall stands back from there
  edge: 10, // where the edge is, from the middle of the walk
  hidden: 0.5, // a row of food stands in front of a stall hides it from every other guest
  row: 10, // how near a food stand has to be to the straight line from the walk to the stall to stand in front of it. Stands in a row are up to 19 m apart
  hut: 0.5, // guests who have just got their wristbands start from the hut, which is the way into the rides
  hutHalf: 40,
  ride: 0.5, // the riders and watchers of the biggest ride of all, for a stall right beside it. A smaller ride brings fewer, by its width
  rideHalf: 20,
};
/** What a stall's number is made of. */
export interface Passing { id: string; kind: string; toWalk: number; behind: boolean; toHut: number; ride: string; toRide: number; walk: number; hut: number; rides: number; traffic: number }

/** The page's own layout of the grounds, read with its code, over the source map before it is pulled closer. */
export async function readPage(): Promise<Page> {
  // The page's code takes its data files in without saying what they are, as its bundler lets it.
  const hooks = registerHooks({ load: (url, context, next) => (url.endsWith('.json') ? { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}`, shortCircuit: true } : next(url, context)) });
  try {
    const root = new URL('../../../', import.meta.url), at = (file: string) => new URL(`src/grounds/${file}`, root), read = (file: string) => JSON.parse(readFileSync(new URL(file, root), 'utf8')), code = async (file: string) => (await import(at(file).href)) as Record<string, any>;
    const [layout, maps, style] = [await code('layout.ts'), await code('map.ts'), await code('style.ts')], { makeGameMap } = (await import(new URL('tools/map/game-map.ts', root).href)) as Record<string, any>;
    const map = maps.sceneMap(maps.readMap(makeGameMap(read('assets/data/ohio/map.json'), read('assets/data/ohio/names.json'), read('tools/map/looks.json'))));
    return {
      map, stalls: layout.stallPlacesOf(map), stands: map.foodLots.flatMap((r: unknown) => layout.standsOf(r, map)), huts: layout.servicesOf(map).filter((s: { kind: string }) => s.kind === 'ride-credits'),
      rides: layout.ridesOf(map, layout.takenGround(map)).map((r: { kind: string; at: Point }) => ({ ...r, room: style.STYLE.rideRoom[r.kind] })), nearest: layout.nearestWay,
    };
  } finally { hooks.deregister(); }
}

const far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The foot traffic past every stall, 1 for a usual one, and what it is made of. */
export function footTraffic({ map, stalls, stands, huts, rides, nearest }: Page): Passing[] {
  const P = PASSING, half = (x: number, by: number): number => 0.5 ** (Math.max(0, x) / by), main = map.walkways.filter((w) => w.width === undefined), biggest = Math.max(...rides.map((r) => r.room));
  return stalls.map(({ id, kind, x, z }): Passing => {
    const p: Point = [x, z], way = nearest(p, main), to: Point = [way.at[0] - x, way.at[1] - z];
    const behind = stands.some((s) => { const k = ((s.x - x) * to[0] + (s.z - z) * to[1]) / way.distance ** 2; return k > 0 && k < 1 && far([s.x, s.z], [x + to[0] * k, z + to[1] * k]) < P.row; });
    const toHut = Math.min(...huts.map((h) => far(p, h.at))), pulls = rides.map((r) => ({ kind: r.kind, gap: far(p, r.at) - r.room, x: P.ride * (r.room / biggest) * half(far(p, r.at) - r.room, P.rideHalf) })), ride = pulls.reduce((a, b) => (b.x > a.x ? b : a));
    const walk = P.walk * half(way.distance - P.edge, P.walkHalf) * (behind ? P.hidden : 1), hut = P.hut * half(toHut, P.hutHalf);
    return { id, kind, toWalk: way.distance, behind, toHut, ride: ride.kind, toRide: ride.gap, walk, hut, rides: ride.x, traffic: Math.round((walk + hut + ride.x) * 20) / 20 };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = footTraffic(await readPage()), now = T.games.traffic as Record<string, number>, f = (x: number, d = 2) => x.toFixed(d).padStart(7);
  console.log(`${'stall'.padEnd(20)} ${'kind'.padEnd(12)} to walk  behind stands  to hut  ride (its edge)      walk    hut   ride  traffic  in tunables`);
  for (const r of rows) console.log(`${r.id.padEnd(20)} ${r.kind.padEnd(12)}${f(r.toWalk, 1)}  ${(r.behind ? 'yes' : 'no').padEnd(13)}${f(r.toHut, 0)}  ${`${r.ride} ${r.toRide.toFixed(0)} m`.padEnd(18)}${f(r.walk)}${f(r.hut)}${f(r.rides)}${f(r.traffic)}  ${f(now[r.id] ?? NaN)}${now[r.id] === r.traffic ? '' : '  CHANGED'}`);
  console.log(`mean ${(rows.reduce((a, r) => a + r.traffic, 0) / rows.length).toFixed(3)}`);
}
