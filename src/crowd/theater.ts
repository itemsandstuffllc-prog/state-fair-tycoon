import type { Point } from '../grounds/map.ts';
import { CROWD } from './settings.ts';

// The bowl before the big outdoor stage: benches at sitting height on ground that steps up toward the back, with stairs at both ends of every row.
// The page draws it from here and the seats are laid from here, so the two cannot drift apart. The middle of the stage's deck is at 0, 0 and the
// audience is ahead of it, toward +z. All numbers are under "benches" in crowd.json.

const B = CROWD.places.benches;

/** One box of the bowl: the middle of its foot, its turn, its size and what it is. */
export interface Block { x: number; y: number; z: number; turn: number; wide: number; high: number; deep: number; kind: 'step' | 'bench' | 'stair'; row: number }

const at = (a: number, r: number): Point => [Math.sin(a) * r, Math.cos(a) * r];
/** How far the middle of a row's benches is from the middle of the deck. */
const middleOf = (row: number): number => B.first + row * B.every;
/** Where the benches end, as a way from the middle. */
const END = (B.across / 2) * B.turn;
/** How high the ground of a row is. */
export const groundOf = (row: number): number => row * B.rise;

/** Every box of the bowl, front to back. */
export function blocksOf(): Block[] {
  const out: Block[] = [];
  for (let row = 0; row < B.rows; row++) {
    const r = middleOf(row), high = groundOf(row), front = r - B.floor.front, back = front + B.every;
    for (let k = 0; k < B.across; k++) {
      const a = (k - (B.across - 1) / 2) * B.turn, [bx, bz] = at(a, r);
      if (row) { const mid = (front + back) / 2, [x, z] = at(a, mid); out.push({ x, y: 0, z, turn: a, wide: 2 * back * Math.tan(B.turn / 2), high, deep: B.every, kind: 'step', row }); }
      out.push({ x: bx, y: high, z: bz, turn: a, wide: r * B.wide, high: B.high, deep: B.deep, kind: 'bench', row });
    }
    // One stair for each step up, going down outward from both ends.
    const walk = r - B.aisle.seats;
    for (const s of [-1, 1]) for (let i = 0; i < row; i++) { const [x, z] = at(s * (END + ((i + 0.5) * B.floor.tread) / walk), walk); out.push({ x, y: 0, z, turn: s * (END + ((i + 0.5) * B.floor.tread) / walk), wide: B.floor.tread, high: high - (i + 1) * B.rise + B.rise * 0.5, deep: B.floor.stairs, kind: 'stair', row }); }
  }
  return out;
}

/** How high the ground is at a spot of the bowl, for the feet of those who walk there. On the stairs it goes up evenly. */
export function floorAt(x: number, z: number): number {
  const r = Math.hypot(x, z), a = Math.abs(Math.atan2(x, z)), row = Math.floor((r - B.first + B.floor.front) / B.every);
  if (row < 1 || row >= B.rows) return 0;
  return Math.max(0, Math.min(groundOf(row), groundOf(row) - (((a - END) * r) / B.floor.tread) * B.rise));
}

/** A seat: where it is and how high it is above the ground of its row, the row, and the way to it round either end. */
export interface Seat { x: number; z: number; row: number; high: number; ways: [Point[], Point[]] }

/** Every seat, the front row first and each row from one end to the other. People come from behind the bowl or from beside it, at an angle from the middle, and go round its outside to the end of their row. */
export function seatsOf(from = 0): Seat[] {
  const out: Seat[] = [];
  for (let row = 0; row < B.rows; row++) {
    const r = middleOf(row), long = r - B.deep / 2 + B.edge, walk = r - B.aisle.seats, n = Math.floor((r * B.wide) / B.each), mine: (Seat & { off: number })[] = [], outer = Math.max(B.aisle.side, END + (row * B.floor.tread + 0.6) / walk);
    for (let k = 0; k < B.across; k++) for (let i = 0; i < n; i++) {
      const a = (k - (B.across - 1) / 2) * B.turn, u = (i - (n - 1) / 2) * B.each, [mx, mz] = at(a, long), own = a + u / long;
      const way = (s: number): Point[] => { const many = Math.ceil((outer - s * own) / B.aisle.turn); const to = s * B.aisle.far, round = Math.abs(from) > B.aisle.far && Math.sign(from) === s ? 0 : Math.ceil(Math.abs(to - from) / 0.25); return [...Array.from({ length: round }, (_, j) => at(from + ((to - from) * j) / round, B.aisle.out)), at(to, B.aisle.out), at(s * B.aisle.far, Math.min(B.aisle.out, walk + 1)), ...Array.from({ length: many + 1 }, (_, j) => at(s * outer + ((own - s * outer) * j) / many, walk))]; };
      mine.push({ x: mx + Math.cos(a) * u, z: mz - Math.sin(a) * u, row, high: B.high, ways: [way(-1), way(1)], off: own });
    }
    out.push(...mine.sort((p, q) => p.off - q.off).map(({ off: _, ...s }) => s));
  }
  return out;
}

/** The outline of the whole bowl with its stairs, which nobody walks through but on the way to a seat. */
export function edgeOf(): Point[] {
  const inner = B.first - B.deep / 2, outer = middleOf(B.rows - 1) - B.floor.front + B.every, wide = END + (B.rows * B.floor.tread) / outer + 0.02, n = 12;
  return [...Array.from({ length: n + 1 }, (_, i) => at(-wide + (2 * wide * i) / n, outer)), ...Array.from({ length: n + 1 }, (_, i) => at(wide - (2 * wide * i) / n, inner))];
}
