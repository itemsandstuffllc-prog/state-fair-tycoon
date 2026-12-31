import { DAY } from '../day/settings.ts';
import type { SkyShow } from '../day/show.ts';
import { random } from './shapes.ts';
import data from './show.json';

// The closing show in the sky: what goes up when, how bright it is and how the drones fly. Nothing is drawn here. The show is made from the fair's seed and the
// day alone, so the same address always has the same one. Rockets leave at set times of the fair's clock, and then live in real seconds, so a quick clock
// leaves some of them out and never makes one flash.

/**
 * The numbers of the show, from show.json. Times are in real seconds, or in shares of the show's hour for the drones, and sizes in shares of the height of the screen.
 * `limits` are what keeps the light gentle: the least time that any light takes to rise or to fall, the most new bursts in a second, and between two pictures a sixtieth
 * of a second apart the most that a burst, the glow on the ground and the light in the sky may change. `glowMost` and `lightMost` are how much the whole screen may brighten,
 * the ground as a share of the light it has and the sky as a share of white.
 */
export const SHOW = data;

/** One burst: when its rocket leaves, in seconds of the hour at normal speed, where it opens, from -1 to 1 across and 0 to 1 up, and its size, colour and kind. */
export interface Burst { at: number; x: number; y: number; size: number; color: number; kind: number }

/** A place in the sky for a burst, and how many real seconds ago its rocket left. */
export interface Live { burst: Burst | null; age: number }

/** What a step of the show needs to know: the fair's seed and the day, how far its hour is gone from 0 to 1, the speed of the clock, and whether things move. */
export interface Moment { seed: number; day: number; share: number; speed: number; moving: boolean }

const HOUR = DAY.secondsPerHour, { burst: B, list: L, place: P, glow: G, sparks: K, drones: D } = data;
const clamp = (v: number): number => Math.min(1, Math.max(0, v)), smooth = (v: number): number => { const t = clamp(v); return t * t * (3 - 2 * t); };
const between = ([a, b]: readonly number[], t: number): number => a! + (b! - a!) * t;

/** How long a burst lasts from its rocket's start to its last light, in seconds. */
export const LIFE: number = B.climb + B.rise + B.hold + B.fall;

const drawsOf = (seed: number, day: number, k: number): (() => number) => random(Math.imul(seed + 61, 0x9e3779b1) ^ Math.imul(day + 1, 0xc2b2ae35) ^ Math.imul(k + 1, 0x85ebca6b));

/** The next colour, never the last one. */
const colorAfter = (last: number, chance: number): number => (last + 1 + Math.floor(chance * (data.colors.length - 1))) % data.colors.length;

/** Every burst of a night's fireworks in order: small runs with pauses between them, and a longer run at the end. */
export function burstsFor(seed: number, day: number): Burst[] {
  const next = drawsOf(seed, day, 0), out: Burst[] = [], end = HOUR - LIFE;
  let at = L.first + next(), left = Math.round(between(L.run, next())), x = 0, color = 0;
  while (at <= end) {
    // At least so far from the last one, on whichever side has the room.
    do x = next() * 2 - 1; while (out.length > 0 && Math.abs(x - out.at(-1)!.x) < P.apart);
    color = colorAfter(color, next());
    out.push({ at, x, y: next(), size: between(P.size, next()), color, kind: Math.floor(next() * data.kinds.length) });
    const last = at > end - L.finale, wait = last ? between(L.finaleEvery, next()) : --left > 0 ? between(L.every, next()) : between(L.pause, next());
    if (left <= 0) left = Math.round(between(L.run, next()));
    // The last rocket leaves so that its light ends with the hour.
    at = at < end && at + wait > end && end - at >= L.gap ? end : at + wait;
  }
  return out;
}

/** The open bursts of a night with Motion off: a few side by side, which stay as they are. */
export function stillBursts(seed: number, day: number): Burst[] {
  const next = drawsOf(seed, day, 1), { columns, sway, count } = data.still;
  let color = Math.floor(next() * data.colors.length);
  return columns.slice(0, count).map((x) => ({ at: 0, x: x + (next() - 0.5) * sway, y: next(), size: between(P.size, 0.5 + next() / 2), color: (color = colorAfter(color, next())), kind: Math.floor(next() * data.kinds.length) }));
}

/** How bright an open burst is some seconds after its rocket left, from 0 to 1: up slowly, a moment at its most, and down slowly. */
export const burstLight = (age: number): number => { const open = age - B.climb; return smooth(open / B.rise) * (1 - smooth((open - B.rise - B.hold) / B.fall)); };

/** How bright a rocket's trail is on its way up, from 0 to 1. */
export const climbLight = (age: number): number => (age <= 0 || age >= B.climb ? 0 : 0.5 - 0.5 * Math.cos((2 * Math.PI * age) / B.climb));

/** How big the show is drawn, against its full size, for a height of view in metres and a shape of screen: smaller over the whole grounds, as things far off are, and on a narrow screen. */
export const fit = (height: number, aspect: number): number => Math.min(1, data.far.from / height) * Math.min(1, aspect * data.far.narrow);

/** How much brighter the glow of the bursts makes the whole screen, as a share of the light that lies there. */
export function glowGain(live: readonly Live[], aspect: number): number {
  const wide = G.wide * fit(1, aspect);
  // A glow is an oval that falls off softly to its edge, which leaves a third of its area's worth of light.
  return live.reduce((sum, l) => sum + (l.burst ? burstLight(l.age) : 0), 0) * G.power * (Math.PI * wide * wide * G.flat) / 3 / aspect;
}

/** How much light the sparks add to the whole screen, as a share of white. */
export function skyLight(live: readonly Live[], aspect: number): number {
  const dot = K.dot / 2 * fit(1, aspect), tail = Array.from({ length: K.tail }, (_, i) => (1 - i / K.tail) ** 2).reduce((a, b) => a + b, 0);
  return live.reduce((sum, l) => sum + (l.burst ? burstLight(l.age) : 0), 0) * K.most * tail * K.power * (Math.PI * dot * dot) / 6 / aspect;
}

/** How bright the drones are at a share of the hour, from 0 to 1. They light up as they lift off and go dark as they come down. */
export const droneLight = (share: number): number => smooth(share / D.fade) * smooth((1 - share) / D.fade);

/** How long the drones take from one shape to the next, as a share of the hour. */
const TURN = (1 - 2 * D.lift - D.shapes.length * D.hold) / (D.shapes.length - 1);

/** How much of each place a drone is at, at a share of the hour: the ground first, then each shape. The shares are written into `out` and add up to 1. */
export function droneWeights(share: number, out: Float32Array): void {
  const n = D.shapes.length;
  out.fill(0);
  if (share <= D.lift) { const t = smooth(share / D.lift); out[0] = 1 - t; out[1] = t; return; }
  if (share >= 1 - D.lift) { const t = smooth((1 - share) / D.lift); out[0] = 1 - t; out[n] = t; return; }
  const each = D.hold + TURN, k = Math.min(n - 1, Math.floor((share - D.lift) / each)), t = smooth((share - D.lift - k * each - D.hold) / TURN);
  out[k + 1] = 1 - t;
  if (k + 2 <= n) out[k + 2] = t;
}

/** The show as it stands: what is in the sky and how old it is. It is made once and changed in place, so no picture makes anything new. */
export class ClosingShow {
  /** What is in the sky, or null when there is no show. */
  kind: SkyShow | null = null;
  readonly live: readonly Live[] = Array.from({ length: data.alive }, () => ({ burst: null, age: 0 }));
  /** How bright the drones are. */
  light = 0;
  /** How much of each place the drones are at, the ground first. */
  readonly weights = new Float32Array(D.shapes.length + 1);
  private bursts: readonly Burst[] = [];
  private seed = NaN; private day = NaN; private moving = false;
  /** The next burst of the list, the second of the hour that was drawn last, and the real seconds since a rocket left. */
  private next = 0; private at = 0; private since = Infinity;

  /** Brings the show to a moment of its hour, or takes it away. True when a show has come, gone or changed its kind of picture, so the page has to draw. */
  step(kind: SkyShow | null, { seed, day, share, speed, moving }: Moment): boolean {
    if (!kind) return this.clear();
    const fresh = kind !== this.kind || seed !== this.seed || day !== this.day || moving !== this.moving, t = share * HOUR;
    if (fresh) { this.clear(); this.kind = kind; this.seed = seed; this.day = day; this.moving = moving; }
    if (kind === 'drones') { if (moving) { this.light = droneLight(share); droneWeights(share, this.weights); } else if (fresh) { this.light = 1; this.weights[1] = 1; } return fresh; }
    if (!moving) { if (fresh) stillBursts(seed, day).forEach((b, i) => { const l = this.live[i]!; l.burst = b; l.age = B.climb + B.rise; }); return fresh; }
    const passed = (t - this.at) / speed;
    if (fresh) this.bursts = burstsFor(seed, day);
    // A page that opens in the middle of the hour finds what would be there at normal speed.
    if (fresh || passed < 0 || passed > DAY.longestFrame + 1e-6) { for (const l of this.live) l.burst = null; this.next = 0; this.at = 0; this.since = Infinity; this.run(t, 1); } else this.run(t, speed);
    return fresh;
  }

  /** Lets the lights that are still in the sky go out after the hour, with nothing new. The hour can end on them only when the clock was made quicker. True while there are any. */
  fade(seconds: number): boolean {
    if (this.kind !== 'fireworks' || !this.moving) { this.clear(); return false; }
    let left = false;
    for (const l of this.live) if (l.burst) { l.age += seconds; if (l.age >= LIFE) l.burst = null; else left = true; }
    if (!left) this.clear();
    return left;
  }

  /** Lets the clock run on to a second of the hour, and starts the rockets that are due. One that would leave too soon after the last, or could not end within the hour, stays on the ground. */
  private run(t: number, speed: number): void {
    const passed = (t - this.at) / speed;
    this.at = t;
    this.since += passed;
    for (const l of this.live) if (l.burst && (l.age += passed) >= LIFE) l.burst = null;
    for (; this.next < this.bursts.length && this.bursts[this.next]!.at <= t; this.next++) {
      const b = this.bursts[this.next]!, age = (t - b.at) / speed, spot = this.live.find((l) => !l.burst);
      if (this.since - age < L.gap - 1e-6 || (HOUR - b.at) / speed < LIFE - 1e-6) continue;
      this.since = age;
      if (spot && age < LIFE) { spot.burst = b; spot.age = age; }
    }
  }

  private clear(): boolean {
    const was = this.kind !== null;
    if (was) { this.kind = null; this.light = 0; this.weights.fill(0); this.seed = NaN; for (const l of this.live) l.burst = null; }
    return was;
  }
}
