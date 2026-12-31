import type { Point } from '../grounds/map.ts';

// How people walk round those who wait in a line. A line is a row of people with a gap here and there. Whoever would walk into one goes round its end,
// or through a gap one behind another, whichever is shorter. Plain geometry: nothing here knows who anybody is.

/** People who stand in a line, in groups with a gap between each and the next, from the head to the end. */
export type Row = readonly (readonly Point[])[];
/** A spot to walk by. File is true when the way to it is through a gap, and then a party goes one behind another. */
export interface Turn { at: Point; file: boolean }
/** How a party is seen by a line: how much room it needs to either side of its middle, and how long it is one behind another. */
export interface Size { half: number; long: number }

const near = (p: Point, a: Point, b: Point): number => { const dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz, t = q > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / q)) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
const side = (a: Point, b: Point, p: Point): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** How near two straight pieces come to each other: 0 when they cross. */
export function apart(a: Point, b: Point, c: Point, d: Point): number {
  if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return 0;
  return Math.min(near(a, c, d), near(b, c, d), near(c, a, b), near(d, a, b));
}

/** True when a straight way comes too near to a row of people. Somebody who begins or ends beside the row may be as near to it as that, but may not cross it. */
export function runsInto(a: Point, b: Point, row: Row, room: number): boolean {
  for (const group of row) {
    let start = Infinity, end = Infinity, least = Infinity;
    for (let i = 0; i < group.length; i++) { const p = group[i]!, q = group[i + 1] ?? p; if (i && !group[i + 1]) break; least = Math.min(least, apart(a, b, p, q)); start = Math.min(start, near(a, p, q)); end = Math.min(end, near(b, p, q)); }
    if (least < 1e-6 || least < Math.min(room, start - 0.02, end - 0.02)) return true;
  }
  return false;
}

/** Where somebody comes to who means to step from one spot to another beside people in lines, given as the pairs of neighbours in them: four numbers for each, for so many pairs. Nobody steps between two neighbours or nearer to them than the room, but whoever is nearer already may be. Null when the step is free. */
export function keepOut(from: Point, to: Point, pairs: ArrayLike<number>, many: number, room: number): Point | null {
  let [x, z] = to, hit = false;
  const cuts = (k: number): boolean => { const a: Point = [pairs[k]!, pairs[k + 1]!], b: Point = [pairs[k + 2]!, pairs[k + 3]!], p: Point = [x, z]; return side(a, b, from) * side(a, b, p) <= 0 && side(from, p, a) * side(from, p, b) <= 0 && (x !== from[0] || z !== from[1]); };
  for (let turn = 0; turn < 4; turn++) {
    let moved = false;
    for (let i = 0; i < many; i++) {
      const k = i * 4, ax = pairs[k]!, az = pairs[k + 1]!, dx = pairs[k + 2]! - ax, dz = pairs[k + 3]! - az, q = dx * dx + dz * dz || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / q)), u = Math.min(1, Math.max(0, ((from[0] - ax) * dx + (from[1] - az) * dz) / q)), nx = ax + dx * t, nz = az + dz * t, fx = from[0] - ax - dx * u, fz = from[1] - az - dz * u, was = Math.hypot(fx, fz), d = Math.hypot(x - nx, z - nz), least = Math.min(room, was + 0.01), through = cuts(k);
      if (!through && d >= least - 1e-6) continue;
      hit = moved = true;
      // Back to the side it came from, or straight out when it is on that side still.
      const ox = through || d < 1e-6 ? fx : x - nx, oz = through || d < 1e-6 ? fz : z - nz, o = Math.hypot(ox, oz);
      if (o > 1e-6) { x = nx + (ox / o) * least; z = nz + (oz / o) * least; } else { const l = Math.sqrt(q); x = nx - (dz / l) * least; z = nz + (dx / l) * least; }
    }
    if (!moved) return hit ? [x, z] : null;
  }
  for (let i = 0; i < many; i++) if (cuts(i * 4)) return from;
  return [x, z];
}

/** The way from one spot to another round all rows in between, as spots to walk by with the last one at the end. Clear tells whether the ground of a straight way is free. When there is no room side by side they go round one behind another, and when there is no way round at all, it is the straight way. */
export function wayRound(from: Point, to: Point, rows: readonly Row[], size: Size, clear: (a: Point, b: Point) => boolean, depth = 3): Turn[] {
  return search(from, to, rows, size, clear, depth) ?? search(from, to, rows, { half: 0.2, long: size.long }, clear, depth)?.map((t) => ({ ...t, file: true })) ?? [{ at: to, file: false }];
}

function search(from: Point, to: Point, rows: readonly Row[], size: Size, clear: (a: Point, b: Point) => boolean, depth: number): Turn[] | null {
  const room = size.half + 0.4, row = rows.find((r) => runsInto(from, to, r, room));
  if (!row) return [{ at: to, file: false }];
  if (depth <= 0) return null;
  let best: Turn[] | null = null, least = Infinity;
  const consider = (turns: readonly Turn[]): void => {
    // Each piece may have to go round another row in its turn.
    const out: Turn[] = [];
    let at = from, long = 0;
    for (const t of [...turns, { at: to, file: false }]) {
      if (!clear(at, t.at)) return;
      const part = t.file ? [t] : runsInto(at, t.at, row, Math.min(room, 0.45)) ? null : search(at, t.at, rows.filter((r) => r !== row), size, clear, depth - 1);
      if (!part) return;
      for (const p of part) { long += Math.hypot(p.at[0] - at[0], p.at[1] - at[1]); at = p.at; out.push(p); }
    }
    if (long < least) { least = long; best = out; }
  };
  const last = row.at(-1)!, end = last.at(-1)!, before = last.at(-2) ?? row.at(-2)?.at(-1) ?? [end[0], end[1] - 1], long = Math.hypot(end[0] - before[0], end[1] - before[1]) || 1, u: Point = [(end[0] - before[0]) / long, (end[1] - before[1]) / long];
  // Round the end: past it on the near side, and back on the far side.
  const which = (p: Point): number => (side(end, [end[0] + u[0], end[1] + u[1]], p) >= 0 ? 1 : -1), corner = (s: number, on: number): Point => [end[0] + u[0] * on - u[1] * s * room, end[1] + u[1] * on + u[0] * s * room], a = which(from), b = which(to);
  const by = (...list: Point[]): void => consider(list.map((p) => ({ at: p, file: false })));
  by(corner(a, room), corner(b, room)); by(corner(a, room * 0.6)); by([end[0] + u[0] * (room + 0.3), end[1] + u[1] * (room + 0.3)]);
  // By a line that bends, or for somebody who comes from beyond its end, the other side can be the shorter one.
  if (!best) { by(corner(b, room)); by(corner(-a, room)); by(corner(-a, room), corner(a, room)); by(corner(a, room * 1.7), corner(b, room * 1.7)); by(corner(-a, room * 1.7), corner(a, room * 1.7)); }
  if (!best) {
    // Or wide of whatever part of the row sticks out most to one side of the way.
    const dx = to[0] - from[0], dz = to[1] - from[1], far = Math.hypot(dx, dz) || 1;
    for (const s of [1, -1]) {
      const m: Point = [(-dz / far) * s, (dx / far) * s], out = row.flat().reduce((p, q) => (q[0] * m[0] + q[1] * m[1] > p[0] * m[0] + p[1] * m[1] ? q : p)), wide: Point = [out[0] + m[0] * room, out[1] + m[1] * room];
      by(wide); by(corner(a, room), wide); by(corner(-a, room), wide); by(wide, corner(b, room)); by(corner(s, room * 1.7), wide); by(wide, corner(s, room * 1.7));
    }
  }
  row.slice(1).forEach((group, i) => {
    const p = row[i]!.at(-1)!, q = group[0]!, wide = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n: Point = [-(q[1] - p[1]) / wide, (q[0] - p[0]) / wide], s = side(p, q, from) >= 0 ? 1 : -1;
    if ((side(p, q, to) >= 0 ? 1 : -1) === s) return;
    // One behind another, and all of them through before anybody turns.
    const out = 0.9 + size.long;
    consider([{ at: [m[0] + n[0] * s * 0.95, m[1] + n[1] * s * 0.95], file: false }, { at: [m[0] - n[0] * s * out, m[1] - n[1] * s * out], file: true }]);
  });
  return best;
}
