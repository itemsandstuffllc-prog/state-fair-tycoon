import { breedOf, LOOKS, rowOf, secondsOf } from './livestock.ts';
import type { ClipName } from './livestock.ts';
import { FARM } from './pens.ts';
import type { Pen } from './pens.ts';
import { random } from './shapes.ts';

// What the animals do. Every animal always has one thing it is doing: standing, walking, eating or calling. When that ends it picks the next, and
// it only sets off where nothing is in its way until it gets there. All of it comes from the seed and the clock, so the same second gives the same herd.

const LIFE = FARM.life;

/** Where an animal stands in its pen and which way it looks. */
interface Spot { u: number; v: number; turn: number }
/** A way to walk: round a bend first, to one side, and then straight on. Bend and ahead are in metres. */
export interface Way { from: Spot; side: number; radius: number; bend: number; ahead: number }
/** One thing an animal does, from one second to another. A clip starts some way in and runs at its own rate. A walk has a way, and eating has a number of rounds. */
interface Act { clip: ClipName; from: number; to: number; start: number; rate: number; way?: Way; rounds?: number; at: Spot }
/** A round patch of ground that a body covers. */
type Patch = readonly [number, number, number];

/** One animal: its kind, its look, whether it wears its bell, its size, its pen, and what it is doing now and did before. */
export interface Beast { kind: string; look: number; bell: boolean; scale: number; pen: number; act: Act; before: Act; ground: readonly Patch[]; next: () => number }

/** What to draw for one animal: where it is on the grounds, the two rows of the bones' picture it is between, and how far it has gone from the first to the second. */
export interface Shown { x: number; y: number; z: number; turn: number; first: number; second: number; mix: number }

const smooth = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const between = ([a, b]: readonly number[], t: number): number => a! + (b! - a!) * t;

/** How much of a walk's clip has been played some seconds after it began: it gathers pace at the start, and slows down at the end. */
export function gait(seconds: number, whole: number): number {
  const r = LIFE.ramp, t = Math.min(whole, Math.max(0, seconds));
  if (t < r) return (t * t) / (2 * r);
  return t > whole - r ? whole - r - (whole - t) ** 2 / (2 * r) : t - r / 2;
}

/** The place some metres along a way. */
export function along({ from, side, radius, bend, ahead }: Way, metres: number): Spot {
  const round = Math.min(bend, metres), a = from.turn + (side * round) / radius, on = Math.min(ahead, Math.max(0, metres - bend));
  // The middle of the bend is square to the way the animal looks.
  const u = from.u + side * radius * (Math.cos(from.turn) - Math.cos(a)), v = from.v + side * radius * (Math.sin(a) - Math.sin(from.turn));
  return { u: u + Math.sin(a) * on, v: v + Math.cos(a) * on, turn: a };
}

/** The way from a spot to a place: round the bend that faces it, then straight. Null when the place is too close to its side to be reached so. */
export function wayTo(from: Spot, u: number, v: number, radius: number): Way | null {
  const du = u - from.u, dv = v - from.v, right = du * Math.cos(from.turn) - dv * Math.sin(from.turn), side = right >= 0 ? 1 : -1;
  const cu = from.u + side * radius * Math.cos(from.turn), cv = from.v - side * radius * Math.sin(from.turn), far = Math.hypot(u - cu, v - cv);
  if (far < radius) return null;
  // The straight part touches the round one, so it is square to the line from the middle of the bend.
  const ahead = Math.sqrt(far * far - radius * radius), look = Math.atan2(u - cu, v - cv) + side * Math.atan2(radius, ahead), turn = ((side * (look - from.turn)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  return { from, side, radius, bend: turn > 2 * Math.PI - 1e-6 ? 0 : turn * radius, ahead };
}

/** The ground under an animal, as a row of round patches from its tail to its nose. It holds whatever the body reaches in any clip. */
export function groundUnder(kind: string, scale: number, { u, v, turn }: Spot): Patch[] {
  const { back, front, side } = breedOf(kind).room, r = side * scale, from = r - back * scale, to = front * scale - r, n = Math.max(1, Math.ceil((to - from) / r)), s = Math.sin(turn), c = Math.cos(turn);
  return Array.from({ length: n + 1 }, (_, i): Patch => { const d = from + ((to - from) * i) / n; return [u + s * d, v + c * d, r]; });
}

/** True when a body keeps off the fences and off everything on the pen's floor. */
export function clearOf(pen: Pen, body: readonly Patch[]): boolean {
  const w = pen.wide / 2 - LIFE.gap, d = pen.deep / 2 - LIFE.gap;
  return body.every(([u, v, r]) => Math.abs(u) + r <= w && Math.abs(v) + r <= d && pen.fits.every((f) => (f.round > 0 ? Math.hypot(u - f.u, v - f.v) - f.round : Math.hypot(Math.max(0, Math.abs(u - f.u) - f.wide / 2), Math.max(0, Math.abs(v - f.v) - f.deep / 2))) >= r));
}

const apart = (a: readonly Patch[], b: readonly Patch[]): boolean => a.every(([u, v, r]) => b.every(([x, y, q]) => Math.hypot(u - x, v - y) >= r + q + LIFE.gap));

/** The second of its clip an animal is at. Eating goes down, stays down for its rounds of bites, and comes up again. */
function secondOf(kind: string, act: Act, seconds: number): number {
  const whole = secondsOf(kind, act.clip), t = Math.max(0, seconds - act.from);
  if (act.clip === 'Idle') return (act.start + t * act.rate) % whole;
  if (act.clip === 'Walk') return (act.start + gait(t, act.to - act.from)) % whole;
  if (act.clip === 'Call') return Math.min(whole, t);
  const { from, to } = breedOf(kind).graze, bite = to - from, gone = t * act.rate, bites = 2 * bite * (act.rounds! - 1) + bite;
  if (gone < from) return gone;
  if (gone >= from + bites) return Math.min(whole, to + gone - from - bites);
  const k = (gone - from) % (2 * bite);
  return from + (k < bite ? k : 2 * bite - k);
}

/** All the animals of the fair, and what each is doing. */
export class Herd {
  /** Every animal, pen by pen. */
  readonly beasts: Beast[] = [];
  private readonly pens: readonly Pen[];
  private readonly groups: number[][];
  private readonly seed: number;
  private now = 0;

  /** Puts the animals in their pens. The same seed gives the same animals in the same places with the same coats. */
  constructor(pens: readonly Pen[], seed: number = FARM.seed) {
    this.pens = pens;
    this.seed = seed;
    this.groups = pens.map(() => []);
    this.fill();
  }

  private fill(): void {
    this.beasts.length = 0;
    this.now = 0;
    this.pens.forEach((pen, p) => {
      const next = random(this.seed * 7919 + p * 101), mine: number[] = this.groups[p] = [], many = pen.kinds.length;
      if (many === 0 || (!pen.yard && next() > FARM.full)) return;
      // A pen is mostly one look, and often has a second.
      pen.kinds.forEach((kind) => {
        const own = (FARM.kinds as Record<string, { pen: number[]; yard: number[] }>)[kind]!, count = Math.max(1, Math.round(between(pen.yard ? own.yard : own.pen, next()) / (pen.yard ? many : 1))), main = Math.floor(next() * LOOKS), other = next() < FARM.twoLooks ? (main + 1 + Math.floor(next() * (LOOKS - 1))) % LOOKS : main;
        for (let i = 0; i < count; i++) {
          const scale = between(FARM.size, next()), look = next() < 0.68 ? main : other, bell = next() < FARM.bells;
          for (let tries = 0; tries < 60; tries++) {
            const spot = { u: (next() - 0.5) * pen.wide, v: (next() - 0.5) * pen.deep, turn: next() * 2 * Math.PI }, ground = groundUnder(kind, scale, spot);
            if (!clearOf(pen, ground.map(([u, v, r]): Patch => [u, v, r + 0.01])) || !mine.every((j) => apart(ground, this.beasts[j]!.ground))) continue;
            // Each one is some way into what it is doing when the clock starts.
            const own = random(Math.floor(next() * 4294967296)), idle: Act = { clip: 'Idle', from: -99, to: 0, start: own() * secondsOf(kind, 'Idle'), rate: between(LIFE.idleRate, own()), at: spot }, beast: Beast = { kind, look, bell, scale, pen: p, act: idle, before: idle, ground, next: own };
            beast.act = own() < 0.45 ? this.eat(beast, 0) : this.stand(beast, 0, false);
            const into = own() * 0.9 * (beast.act.to - beast.act.from);
            beast.act.from -= into; beast.act.to -= into;
            mine.push(this.beasts.push(beast) - 1);
            break;
          }
        }
      });
    });
  }

  private lifeOf(b: Beast): (typeof LIFE)['herd'] { return (LIFE as unknown as Record<string, (typeof LIFE)['herd']>)[(FARM.kinds as Record<string, { life: string }>)[b.kind]!.life]!; }

  private stand(b: Beast, from: number, night: boolean): Act {
    return { clip: 'Idle', from, to: from + between(this.lifeOf(b).standFor, b.next()) * (night ? 1.6 : 1), start: b.next() * secondsOf(b.kind, 'Idle'), rate: between(night ? LIFE.nightRate : LIFE.idleRate, b.next()), at: b.act.at };
  }

  private eat(b: Beast, from: number): Act {
    const rounds = Math.round(between(this.lifeOf(b).rounds, b.next())), rate = between(LIFE.eatRate, b.next()), { graze } = breedOf(b.kind);
    return { clip: 'Eat', from, to: from + (secondsOf(b.kind, 'Eat') + (graze.to - graze.from) * 2 * (rounds - 1)) / rate, start: 0, rate, rounds, at: b.act.at };
  }

  /** Looks for somewhere to walk to. The whole way must be free, and stays the walker's own until it is there. */
  private walk(b: Beast, me: number, from: number, night: boolean): { act: Act; ground: Patch[]; feeding: boolean } | null {
    const pen = this.pens[b.pen]!, feed = pen.fits.filter((f) => f.kind !== 'hutch'), step = breedOf(b.kind).room.side * LIFE.step, own = (FARM.kinds as Record<string, { bend: number; walk: number }>)[b.kind]!, others = this.groups[b.pen]!.filter((i) => i !== me).flatMap((i) => this.beasts[i]!.ground), most = own.walk * (night ? 0.4 : 1), long = (breedOf(b.kind).room.front + breedOf(b.kind).room.back) * b.scale;
    for (let tries = 0; tries < LIFE.tries; tries++) {
      const food = b.next() < LIFE.feeder ? feed[Math.floor(b.next() * feed.length)] : undefined;
      const u = food ? food.u + (b.next() - 0.5) * Math.max(food.wide, food.round) : (b.next() - 0.5) * pen.wide, v = food ? food.v + (b.next() - 0.5) * food.deep : (b.next() - 0.5) * pen.deep;
      const way = wayTo(b.act.at, u, v, own.bend * b.scale);
      // It goes no further than it can without touching anything, and it does not go about in circles.
      if (!way || way.bend > Math.PI * 1.1 * way.radius || way.bend + 0.01 > most) continue;
      const end = Math.min(most, way.bend + way.ahead), ground: Patch[] = [];
      let far = 0, blocked = false;
      for (let s = step; s < end + step; s += step) {
        const at = Math.min(s, end), body = groundUnder(b.kind, b.scale, along(way, at));
        // A hair more room than it needs, for the ground between two of these steps.
        if (!clearOf(pen, body.map(([u, v, r]): Patch => [u, v, r + 0.01])) || !apart(body, others)) { blocked = true; break; }
        far = at; ground.push(...body);
      }
      if (far < way.bend || far < Math.min(LIFE.least, long * 0.45)) continue;
      const speed = breedOf(b.kind).speed * b.scale, act: Act = { clip: 'Walk', from, to: from + far / speed + LIFE.ramp, start: 0, rate: 1, way, at: along(way, far) };
      return { act, ground: [...b.ground, ...ground], feeding: food !== undefined && blocked };
    }
    return null;
  }

  /** Gives an animal the next thing to do. */
  private choose(me: number, night: boolean): void {
    const b = this.beasts[me]!, done = b.act, pen = this.pens[b.pen]!, life = this.lifeOf(b), share = night ? life.night : pen.yard ? life.yard : life.pen, from = done.to;
    if (done.way) b.ground = groundUnder(b.kind, b.scale, done.at);
    b.before = done;
    // Whoever has walked up to its food eats. Nobody does the same thing twice running, except stand.
    if (done.way && done.rounds) { b.act = this.eat(b, from); return; }
    let pick = b.next();
    if ((pick -= share.walk) < 0 && !done.way) {
      const go = this.walk(b, me, from, night);
      if (go) { b.act = go.feeding ? { ...go.act, rounds: 1 } : go.act; b.ground = go.ground; return; }
    }
    if ((pick -= share.eat) < 0 && done.clip !== 'Eat') { b.act = this.eat(b, from); return; }
    if ((pick -= share.call) < 0 && done.clip !== 'Call') { b.act = { clip: 'Call', from, to: from + secondsOf(b.kind, 'Call'), start: 0, rate: 1, at: done.at }; return; }
    b.act = this.stand(b, from, night);
  }

  /** Lets time run on to a second. At night the animals mostly stand. A second in the past starts the day again. */
  advance(seconds: number, night = false): void {
    if (seconds < this.now) this.fill();
    this.now = seconds;
    for (const mine of this.groups) for (;;) {
      // In the order things end, so that who goes first never depends on how often this is asked.
      let first = -1;
      for (const i of mine) if (this.beasts[i]!.act.to <= seconds && (first < 0 || this.beasts[i]!.act.to < this.beasts[first]!.act.to)) first = i;
      if (first < 0) break;
      this.choose(first, night);
    }
  }

  /** Where an animal is in its pen at the second the herd has come to. */
  spotOf(b: Beast): Spot {
    const { act } = b;
    return act.way ? along(act.way, gait(this.now - act.from, act.to - act.from) * breedOf(b.kind).speed * b.scale) : act.at;
  }

  /** What to draw for an animal now. Held still, it stands or eats, each in a pose of its own. */
  show(b: Beast, still = false): Shown {
    const pen = this.pens[b.pen]!, { u, v, turn } = this.spotOf(b), c = Math.cos(pen.turn), s = Math.sin(pen.turn), place = { x: pen.x + u * c + v * s, y: pen.yard ? FARM.floor.yard : FARM.floor.pen, z: pen.z - u * s + v * c, turn: pen.turn + turn }, { act, before } = b;
    if (still) {
      const { graze } = breedOf(b.kind), row = act.clip === 'Eat' ? rowOf(b.kind, 'Eat', graze.from + (graze.to - graze.from) * ((act.rate * 97) % 1)) : rowOf(b.kind, 'Idle', ((act.rate * 89) % 1) * secondsOf(b.kind, 'Idle'));
      return { ...place, first: row, second: row, mix: 1 };
    }
    const second = rowOf(b.kind, act.clip, secondOf(b.kind, act, this.now)), mix = smooth((this.now - act.from) / LIFE.fade);
    return { ...place, first: mix < 1 ? rowOf(b.kind, before.clip, secondOf(b.kind, before, this.now)) : second, second, mix };
  }

  /** What an animal is doing now. */
  doing(b: Beast): ClipName { return b.act.clip; }
}
