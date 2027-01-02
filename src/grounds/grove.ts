import { CROWD } from '../crowd/settings.ts';
import type { Walks } from '../crowd/walk.ts';
import { Quiet } from './furnish.ts';
import { furnitureOf, gatePlaza, nearestWay } from './layout.ts';
import type { Copy } from './layout.ts';
import { hallWays } from './map.ts';
import type { GroundsMap, Point } from './map.ts';
import { closed, inside, nearestOn, random } from './shapes.ts';
import { STYLE } from './style.ts';

/**
 * Trees on the lawns behind the main gate, so that the fair does not open on bare grass. They come after everything else and only where nobody walks, so nothing on the grounds
 * moves for them. The crowd is told of their trunks. The same fair always gives the same ones, and a worn one has fewer.
 */
export function gateTrees(map: GroundsMap, walks: Walks, worn: boolean): Copy[] {
  const { zone, polygon, seed, gap, tries, room, off, wall, least, scale, tints, worn: kept } = STYLE.trees.gate, ring = map.zones.find((z) => z.id === zone)?.polygons[polygon];
  if (!ring) throw new Error(`style.json plants trees in a zone the map does not have: ${zone}`);
  const { half, spot } = gatePlaza(map), plaza = [spot(-half, -36), spot(half, -36), spot(half, 16), spot(-half, 16)], next = random(seed), quiet = new Quiet(walks, map, CROWD.ground.body), halls = map.buildings.filter((b) => b.zone === zone).map((b) => closed(b.polygon)), { oaks, pines } = furnitureOf(map).trees, list: Copy[] = [];
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), wide = Math.max(...xs) - x0, deep = Math.max(...zs) - z0;
  const near: { x: number; z: number }[] = [...oaks, ...pines].filter((t) => t.x > x0 - gap && t.x < x0 + wide + gap && t.z > z0 - gap && t.z < z0 + deep + gap);
  for (let i = 0; i < tries; i++) {
    const p: Point = [x0 + next() * wide, z0 + next() * deep], turn = next() * 6.28, size = scale[0]! + next() * (scale[1]! - scale[0]!), color = tints[Math.floor(next() * tints.length)]!;
    if (!inside(p, ring) || inside(p, plaza) || walks.ground.roomAt(...p) < least || near.some((t) => Math.hypot(t.x - p[0], t.z - p[1]) < gap) || halls.some((h) => nearestOn(p, h).distance < wall) || nearestWay(p, map.walkways).distance < off || hallWays(map).some((w) => nearestOn(p, w.line).distance < w.width / 2 + STYLE.trees.pathGap) || !quiet.free(p, room)) continue;
    near.push({ x: p[0], z: p[1] });
    if (next() < (worn ? kept : 1)) list.push({ x: p[0], z: p[1], turn, scale: size, color });
  }
  for (const t of list) walks.ground.stand([t.x, t.z], CROWD.blocks.tree);
  return list;
}
