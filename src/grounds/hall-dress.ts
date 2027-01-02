import { CROWD } from '../crowd/settings.ts';
import type { Walks } from '../crowd/walk.ts';
import { FURNISH, Quiet } from './furnish.ts';
import type { Prop, Things } from './furnish.ts';
import { furnitureOf } from './layout.ts';
import type { Copy } from './layout.ts';
import { hallWays } from './map.ts';
import type { GroundsMap, Point } from './map.ts';
import { closed, inside, lengthOf, nearestOn, random, spread, turnTo } from './shapes.ts';
import { STYLE } from './style.ts';

/**
 * Dresses the ways to the halls: benches, planters and trees beside them in turns, and planters and benches round the court before each front door. They come after the other
 * things and only where nobody walks, so nothing moves for them. What stands between the stands is added to the things of the fair, and the trees are given back. The
 * crowd is told of their trunks. A worn fair has fewer, and the same fair always gets the same.
 */
export function dressHalls(map: GroundsMap, walks: Walks, things: Things, worn: boolean): Copy[] {
  const { every, order, edge, seed, worn: kept, tree: T } = FURNISH.halls, { tints } = STYLE.trees.gate, quiet = new Quiet(walks, map, CROWD.ground.body), next = random(seed), trees: Copy[] = [], { oaks, pines } = furnitureOf(map).trees, ways = hallWays(map), walls = map.buildings.map((b) => closed(b.polygon)), lifts = map.landmarks.flatMap((l) => (l.line ? [l.line] : []));
  const clear = ([x, z]: Point, list: readonly { x: number; z: number }[], gap: number): boolean => !list.some((t) => Math.hypot(t.x - x, t.z - z) < gap);
  const put: Record<string, (p: Point, turn: number) => boolean> = Object.fromEntries((['bench', 'planter'] as const).map((kind: Prop) => [kind, (p: Point, turn: number): boolean => {
    const { room, apart } = FURNISH.kinds[kind];
    if (!quiet.free(p, room) || !clear(p, things[kind], apart / 2) || !(Object.keys(things) as Prop[]).every((k) => clear(p, things[k], room + FURNISH.kinds[k].room)) || !clear(p, trees, room + 1)) return false;
    if (next() < (worn ? kept : 1)) things[kind].push({ x: p[0], z: p[1], turn });
    return true;
  }]));
  put.tree = (p, turn) => {
    if (!quiet.free(p, T.room) || !clear(p, [...oaks, ...pines, ...trees], T.gap) || !(Object.keys(things) as Prop[]).every((k) => clear(p, things[k], 1 + FURNISH.kinds[k].room)) || walls.some((w) => nearestOn(p, w).distance < T.wall) || ways.some((w) => nearestOn(p, w.line).distance < w.width / 2 + T.edge) || lifts.some((l) => nearestOn(p, l).distance < STYLE.trees.liftSide) || map.rideAreas.some((r) => inside(p, r.polygon))) return false;
    const scale = T.scale[0]! + next() * (T.scale[1]! - T.scale[0]!), color = tints[Math.floor(next() * tints.length)]!;
    if (next() < (worn ? kept : 1)) trees.push({ x: p[0], z: p[1], turn, scale, color });
    return true;
  };
  for (const { line, width, court } of map.hallPaths ?? []) {
    /** Tries both sides of a spot of the way, and a little further out when there is no room. */
    const beside = (kind: string, { at, along }: { at: Point; along: Point }, half: number, first: number): boolean => [first, -first].some((k) => [0, 0.7, 1.5, 2.5].some((more) => { const off = (half + edge[kind as keyof typeof edge] + more) * k; return put[kind]!([at[0] - along[1] * off, at[1] + along[0] * off], turnTo([along[1] * k, -along[0] * k])); }));
    if (court) for (const k of [1, -1]) spread(line.slice(0, 2), 3).forEach((spot, i) => beside(i === 1 ? 'bench' : 'planter', spot, court / 2, k));
    spread(line, Math.max(1, Math.round(lengthOf(line) / every))).forEach((spot, i) => beside(order[i % order.length]!, spot, width / 2, i % 2 ? 1 : -1));
  }
  for (const t of trees) walks.ground.stand([t.x, t.z], CROWD.blocks.tree);
  return trees;
}
