import { CROWD } from '../crowd/settings.ts';
import type { Walks } from '../crowd/walk.ts';
import { Quiet } from './furnish.ts';
import { furnitureOf, gatePlaza } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { MIDWAY } from './midway.ts';
import { rideGround } from './midway-fill.ts';
import type { Fill } from './midway-fill.ts';
import { lengthOf, spread } from './shapes.ts';
import { STYLE } from './style.ts';

/** More lamps, where the way was dark: which of them are out at a worn fair is part of it. */
export interface WalkLamps { lit: Point[]; out: Point[] }

/** The ways that get them: the paved paths from ride to ride, the walkways behind the main gate, across its plaza, and the ways to the halls, which need fewer. */
export function lampWays(map: GroundsMap, fill: Pick<Fill, 'paths'>): { line: readonly Point[]; half: number; every?: number }[] {
  const gate = map.gates.find((g) => g.main)!.at, { half, spot } = gatePlaza(map), { across, halls } = STYLE.lamps.walks;
  return [...fill.paths.map((line) => ({ line, half: 3 })), ...map.walkways.filter((w) => Math.hypot(w.line[0]![0] - gate[0], w.line[0]![1] - gate[1]) < 2).map((w) => ({ line: w.line, half: (w.width ?? STYLE.widths.path) / 2 })), ...across.map((b) => ({ line: [spot(-half, b), spot(half, b)], half: 0 })), ...(map.hallPaths ?? []).map(({ line, width }) => ({ line, half: width / 2, every: halls }))];
}

/** Puts lamps beside the walks of the midway and behind the main gate, where nobody walks and no other lamp is near. They come after everything else, and the crowd is told of them. */
export function walkLamps(map: GroundsMap, walks: Walks, fill: Fill, worn: boolean): WalkLamps {
  const { every, sides, apart, wide, around, room, dead } = STYLE.lamps.walks, quiet = new Quiet(walks, map, CROWD.ground.body), near: Point[] = [...furnitureOf(map).lamps, ...fill.poles.slice(0, fill.held)], lamps: Point[] = [];
  for (const { line, half, every: gap = every } of lampWays(map, fill)) spread(line, Math.max(1, Math.round(lengthOf(line) / gap))).forEach(({ at, along }, i) => {
    for (const off of sides) for (const k of i % 2 ? [1, -1] : [-1, 1]) {
      const p: Point = [at[0] - along[1] * (half + off) * k, at[1] + along[0] * (half + off) * k];
      if (near.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < apart) || walks.ground.roomAt(...p) < room || !quiet.free(p, room)) continue;
      near.push(p); lamps.push(p);
      return;
    }
  });
  // The walks of the midway are full of people, so most of its lamps stand in the fences of the rides, which light the walk before them.
  for (const { x, z, r } of rideGround(map)) for (let i = 0; i < around; i++) {
    const a = (i * 2 * Math.PI) / around, out = r - MIDWAY.fence.in, p: Point = [x + Math.sin(a) * out, z + Math.cos(a) * out];
    if (near.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < wide) || quiet.roomAt(p) < room) continue;
    near.push(p); lamps.push(p);
  }
  for (const p of lamps) walks.ground.stand(p, CROWD.blocks.lamp);
  return { lit: lamps.filter((_, i) => !worn || i % dead !== 1), out: worn ? lamps.filter((_, i) => i % dead === 1) : [] };
}
