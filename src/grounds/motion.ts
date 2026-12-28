import type { Point } from './map.ts';
import { closed, lengthOf, pointAlong, turnTo } from './shapes.ts';
import { MOTION, STYLE } from './style.ts';

// Where every moving thing is at a given second. Nothing here keeps any state, so the same second always gives the same picture.

/** Where a thing stands and which way it looks. */
export interface Pose { x: number; y: number; z: number; turn: number }

/** A closed line to drive round, and how far along it the stop is. */
export interface Route { line: readonly Point[]; stop: number }

const around = (v: number, whole: number): number => ((v % whole) + whole) % whole;

/** How far a ride has turned at a second, from 0 to a whole turn. Share is how much of a turn it starts with. Rides that do not turn give 0. */
export function turnAt(kind: string, seconds: number, share = 0): number {
  const time = (MOTION.turning as Record<string, number>)[kind];
  return time ? around(seconds / time + share, 1) * 2 * Math.PI : 0;
}

/** How high the drop tower's car is: a slow climb, a wait at the top, a quick fall that is caught near the ground, and a rest. */
export function dropHeight(seconds: number, share = 0): number {
  const { low, high, rise, hold, fall, rest } = MOTION.drop, whole = rise + hold + fall + rest, t = around(seconds + share * whole, whole), tall = high - low;
  if (t < rise) return low + tall * (t / rise);
  if (t < rise + hold) return high;
  if (t < rise + hold + fall) {
    // Faster and faster for three quarters of the time, then the brakes.
    const u = (t - rise - hold) / fall, turn = 0.75;
    return low + tall * (u < turn ? 1 - (u * u) / turn : (1 - u) ** 2 / (1 - turn));
  }
  return low;
}

/** How high the chairlift's cable hangs some way along the line. It climbs out of each station and drops into the next. */
export function cableHeight(distance: number, length: number): number {
  const { height, low, slope, towerEvery } = STYLE.lift, end = Math.min(distance, length - distance), t = Math.min(1, Math.max(0, (end - 6) / slope)), span = length / Math.round(length / towerEvery);
  return low + (height - low) * t * t * (3 - 2 * t) - (t < 1 ? 0 : Math.sin(((distance % span) / span) * Math.PI) * 0.7);
}

/** The whole way round for a chair: out, round a wheel, back, and round the other. */
const roundTrip = (line: readonly Point[]): number => 2 * lengthOf(line) + 2 * Math.PI * STYLE.lift.apart;

/** How many chairs hang on a line, so that they are evenly spaced. */
export const chairCount = (line: readonly Point[]): number => Math.round(roundTrip(line) / STYLE.lift.chairEvery);

/** Where one chair of many is at a second. It goes out on one side of the line and comes back on the other. */
export function chairAt(line: readonly Point[], index: number, count: number, seconds: number): Pose {
  const { apart } = STYLE.lift, length = lengthOf(line), half = Math.PI * apart, whole = 2 * (length + half), gone = around(seconds * MOTION.chairs.speed + (index * whole) / count, whole);
  const back = gone >= length + half, d = back ? gone - length - half : gone, way = back ? -1 : 1;
  if (d < length) {
    const s = back ? length - d : d, { at, along } = pointAlong(line, s);
    return { x: at[0] + along[1] * apart * way, y: cableHeight(s, length), z: at[1] - along[0] * apart * way, turn: turnTo([along[0] * way, along[1] * way]) };
  }
  // Half way round the wheel at the end of the line.
  const { at, along } = pointAlong(line, back ? 0 : length), a = (d - length) / apart, ahead: Point = [along[0] * way, along[1] * way], side: Point = [ahead[1], -ahead[0]], c = Math.cos(a), s = Math.sin(a);
  return { x: at[0] + (side[0] * c + ahead[0] * s) * apart, y: cableHeight(0, length), z: at[1] + (side[1] * c + ahead[1] * s) * apart, turn: turnTo([ahead[0] * c - side[0] * s, ahead[1] * c - side[1] * s]) };
}

/** A loop with its corners rounded, closed so that it ends where it starts. */
export function roundCorners(loop: readonly Point[], radius: number, steps = 8): Point[] {
  const out = loop.flatMap((p, i) => {
    const before = loop[(i + loop.length - 1) % loop.length]!, after = loop[(i + 1) % loop.length]!;
    const toward = (q: Point): Point => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), r = Math.min(radius, l / 2) / l; return [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]; }, a = toward(before), b = toward(after);
    return Array.from({ length: steps + 1 }, (_, k): Point => { const t = k / steps, u = 1 - t; return [u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]; });
  });
  return closed(out);
}

/** A spot on a closed line, counted round and round, with the way it runs there, and the length of the line. */
export function onLoop(line: readonly Point[], distance: number): { at: Point; along: Point; length: number } {
  const length = lengthOf(line);
  return { ...pointAlong(line, around(distance, length)), length };
}

/** Where the tractor is at a second, or something it pulls this far behind it. It starts at its stop, waits there, and slows down before it comes back. */
export function trolleyAt(route: Route, seconds: number, behind = 0): { at: Point; turn: number; stopped: boolean; lap: number } {
  const { speed, gain, wait } = MOTION.trolley, length = lengthOf(route.line), run = speed / gain, ramp = (speed * run) / 2, drive = 2 * run + (length - 2 * ramp) / speed, lap = wait + drive;
  const t = around(seconds, lap) - wait;
  const gone = t <= 0 ? 0 : t < run ? (gain * t * t) / 2 : t > drive - run ? length - (gain * (drive - t) ** 2) / 2 : ramp + (t - run) * speed;
  const s = route.stop + gone - behind, at = onLoop(route.line, s).at, a = onLoop(route.line, s - 1.5).at, b = onLoop(route.line, s + 1.5).at;
  return { at, turn: turnTo([b[0] - a[0], b[1] - a[1]]), stopped: t <= 0, lap };
}
