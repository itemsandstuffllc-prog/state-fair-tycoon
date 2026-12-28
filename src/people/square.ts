import { CROWD } from './settings.ts';

// The paved square of the trial: how large it is, what stands on it and round it, and where people sit and watch. No drawing here.

/** Ground nobody walks on: a box with its middle, its turn about the up axis and its size, or a round spot. */
export interface Block { x: number; z: number; turn: number; wide: number; deep: number; round: number }
/** A place to be: where, which way to face, and how high, when that is not on the ground. */
export interface Spot { x: number; z: number; turn: number; high?: number }
/** One thing that is drawn: what, and where. */
export interface Thing extends Spot { what: 'stand' | 'booth' | 'lamp' | 'oak' | 'table' | 'stage' | 'restroom' | 'fence' | 'yard' }
/** The square: the length of its side, what is on it, the ground that is taken, the seats of each table, the places on the stage and those before it. */
export interface Square { side: number; things: Thing[]; blocks: Block[]; tables: Spot[][]; stage: Spot[]; watching: Spot[] }

const box = (x: number, z: number, turn: number, wide: number, deep: number): Block => ({ x, z, turn, wide, deep, round: 0 });
const spot = (x: number, z: number, round: number): Block => ({ x, z, turn: 0, wide: 0, deep: 0, round });

/** Lays out the square for a number of people, with room for them to walk. */
export function squareFor(people: number): Square {
  const { least, room, lamps, tables: t, stage, edge } = CROWD.square, side = Math.max(least, Math.round(Math.sqrt(people * room))), half = side / 2, things: Thing[] = [], blocks: Block[] = [], tables: Spot[][] = [], watching: Spot[] = [];
  // Along the back: food stands with a restroom at one end. They stand outside the edge, so all of the square is free.
  const row = Math.floor((side - 14) / edge.every);
  for (let i = 0; i < row; i++) things.push({ what: i % 4 === 3 ? 'booth' : 'stand', x: -half + 13 + (i + 0.5) * edge.every, z: -half - 3, turn: 0 });
  things.push({ what: 'restroom', x: -half + 6, z: -half - 4, turn: 0 });
  // To the right a yard of animals. At the back left the stage, with its watchers before it, toward the camera.
  things.push({ what: 'yard', x: half + 8.5, z: -half * 0.35, turn: -Math.PI / 2 });
  const sx = -half + stage.deep / 2 + 1.6, sz = -half * 0.3, front = sx + stage.deep / 2 + 1.6, longest = (stage.rows - 1) * 1.05, onStage = [-1.3, 0, 1.3].map((u): Spot => ({ x: sx, z: sz + u, turn: Math.PI / 2, high: stage.high }));
  things.push({ what: 'stage', x: sx, z: sz, turn: Math.PI / 2 });
  blocks.push(box(sx, sz, Math.PI / 2, stage.wide + 0.6, stage.deep + 0.6), box(front + longest / 2, sz, 0, longest + 1.1, stage.across * 0.95 + 1));
  for (let r = 0; r < stage.rows; r++) for (let i = 0; i < stage.across; i++) watching.push({ x: front + r * 1.05, z: sz + (i - (stage.across - 1) / 2) * 0.95 + (r % 2) * 0.4 - 0.2, turn: -Math.PI / 2 });
  // The tables, in rows at the front left.
  const wanted = Math.min(t.most, Math.max(t.least, Math.round((people * t.share) / 4))), across = Math.ceil(Math.sqrt(wanted));
  for (let i = 0; i < wanted; i++) {
    const x = -half + 4.5 + (i % across) * t.apart, z = half - 4.5 - Math.floor(i / across) * t.apart;
    things.push({ what: 'table', x, z, turn: 0 });
    blocks.push(box(x, z, 0, t.wide + 0.5, t.deep + 2 * t.seat + 0.9));
    tables.push([-1, 1].flatMap((s) => [-0.45, 0.45].map((u): Spot => ({ x: x + u, z: z + s * (t.deep / 2 + t.seat), turn: s > 0 ? Math.PI : 0 }))));
  }
  // Lamps over the whole square, with an oak in place of some.
  const n = Math.round(side / lamps.every);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const x = -half + 1 + ((side - 2) * i) / n, z = -half + 1 + ((side - 2) * j) / n, oak = i > 0 && j > 0 && i < n && j < n && (i * 2 + j) % 5 === 1, block = spot(x, z, oak ? 0.75 : 0.35);
    if (blocks.some((b) => gapTo(b, x, z) < block.round + 0.4)) continue;
    things.push({ what: oak ? 'oak' : 'lamp', x, z, turn: 0 });
    blocks.push(block);
  }
  return { side, things, blocks, tables, stage: onStage, watching };
}

/** How far a place is from the edge of taken ground. Inside it the number is below zero. */
export function gapTo(b: Block, x: number, z: number): number {
  const dx = x - b.x, dz = z - b.z;
  if (b.round > 0) return Math.hypot(dx, dz) - b.round;
  const c = Math.cos(b.turn), s = Math.sin(b.turn), u = Math.abs(dx * c - dz * s) - b.wide / 2, v = Math.abs(dx * s + dz * c) - b.deep / 2;
  return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v);
}
