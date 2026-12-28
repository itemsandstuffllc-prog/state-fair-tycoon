import { random } from '../grounds/shapes.ts';
import type { Crowd } from './crowd.ts';
import type { Guest } from './guests.ts';
import { clipNumber, hipsOf, isWalk, walkFor } from './library.ts';
import { partiesOf, reachOf, ringOf } from './parties.ts';
import type { Party } from './parties.ts';
import { CROWD } from './settings.ts';
import { gapTo } from './square.ts';
import type { Block, Spot, Square } from './square.ts';

// How the trial's people get about. A party moves as one round patch of ground. It heads for a place, looks a few metres ahead, and bends round whatever is
// in the way. The rule that nobody walks through anything does not hang on how well it looks: a step is only taken onto free ground.
// Time goes in even steps, so the same seed and second always give the same crowd.

const { walk: W, acts: ACTS, roles: ROLES } = CROWD, SEATED = clipNumber(ACTS.seated), STAND = clipNumber('idle_neutral_01'), CELL = 2.5;

/** What a party is doing: walking somewhere, stopping on its way, or staying put for good. */
type Mode = 'walk' | 'stop' | 'stay';
/** A party on the square. Was is where it stood one step ago. */
interface Group extends Party { mode: Mode; x: number; z: number; turn: number; was: [number, number, number]; speed: number; pace: number; goal: [number, number]; heading: number; until: number; stuck: number; stays: Spot[] | null; next: () => number }
/** What a guest is doing: their clip, until when, how fast they go, and where they are. Was is as for a party. */
interface Doing { clip: number; until: number; speed: number; x: number; z: number; turn: number; was: [number, number, number]; high: number }

const pickFrom = (mix: Readonly<Record<string, number>>, share: number): number => { let left = share * Object.values(mix).reduce((a, b) => a + b, 0); for (const [name, part] of Object.entries(mix)) if ((left -= part) < 0) return clipNumber(name); return STAND; };
const between = ([a, b]: readonly number[], t: number): number => a! + (b! - a!) * t;
/** The shorter way round from one turn to another. */
const toward = (from: number, to: number): number => { const d = (to - from) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };

/** Everybody on the square and what they do. */
export class Stroll {
  /** The parties. */
  readonly groups: Group[] = [];
  /** What each guest does, by number. */
  readonly people: Doing[] = [];
  private readonly guests: readonly Guest[];
  private readonly square: Square;
  /** How far each guest must be raised to sit on a bench. A child's feet hang. */
  private readonly seats: number[];
  private readonly cells: number;
  private readonly blocks: Block[][];
  private grid: number[][] = [];
  /** The seconds that have gone by, and how many turns the parties have had, one after another. */
  private time = 0;
  private turns = 0;

  /** Puts everybody somewhere free. The same seed gives the same crowd. */
  constructor(guests: readonly Guest[], square: Square, seed: number) {
    this.guests = guests;
    this.square = square;
    this.seats = guests.map((g) => CROWD.square.tables.bench + CROWD.seat - hipsOf(g.who, SEATED) * g.size);
    this.cells = Math.ceil(square.side / CELL);
    this.blocks = Array.from({ length: this.cells ** 2 }, (_, c) => { const x = ((c % this.cells) + 0.5) * CELL - square.side / 2, z = (Math.floor(c / this.cells) + 0.5) * CELL - square.side / 2; return square.blocks.filter((b) => gapTo(b, x, z) < CELL * 0.75 + W.ahead + 1.6); });
    this.grid = Array.from({ length: this.cells ** 2 }, () => []);
    const next = random(seed * 977 + 3), watching = [...square.watching], tables = [...square.tables], stage = [...square.stage], parties = partiesOf(guests, seed);
    for (let i = 0; i < guests.length; i++) this.people.push({ clip: STAND, until: 0, speed: 0, x: 0, z: 0, turn: 0, was: [0, 0, 0], high: 0 });
    for (const p of parties) {
      const own = random(Math.floor(next() * 4294967296)), pace = between(p.children ? W.family : W.pace, own()), g: Group = { ...p, mode: 'walk', x: 0, z: 0, turn: own() * 2 * Math.PI, was: [0, 0, 0], speed: 0, pace, goal: [0, 0], heading: 0, until: 0, stuck: 0, stays: null, next: own }, role = next();
      // First the tables and the places before the stage fill up, a party at a time. Then some stand about for good, and the rest walk.
      const share = this.groups.length % 4;
      if (share === 0 && tables.length && p.members.length <= 4) g.stays = tables.shift()!; else if (share === 1 && stage.length && p.members.length > 1 && p.members.length <= stage.length) g.stays = stage.splice(0); else if (share === 2 && watching.length >= p.members.length) g.stays = watching.splice(0, p.members.length);
      if (g.stays) { this.settle(g, g.stays); this.groups.push(g); continue; }
      if (role < ROLES.talk + ROLES.stand) { g.mode = 'stay'; const ring = ringOf(p.members.length); g.places = ring.map((r) => r.place); g.reach = reachOf(g.places); }
      if (!this.drop(g)) throw new Error('the square is too small for so many');
      g.goal = this.somewhere(g); g.heading = g.turn; g.speed = g.mode === 'walk' ? pace : 0; g.until = between(ROLES.stop, own()) * own();
      this.groups.push(g);
      this.enter(this.groups.length - 1);
    }
    for (const g of this.groups) { g.was = [g.x, g.z, g.turn]; this.members(g, true); }
  }

  private cellOf(x: number, z: number): number { const c = (v: number): number => Math.min(this.cells - 1, Math.max(0, Math.floor((v + this.square.side / 2) / CELL))); return c(z) * this.cells + c(x); }
  private enter(i: number): void { const g = this.groups[i]!; this.grid[this.cellOf(g.x, g.z)]!.push(i); }

  /** Sits or stands a party at places that are kept for it. */
  private settle(g: Group, spots: readonly Spot[]): void {
    g.mode = 'stay'; g.reach = 0;
    const seats = this.square.tables.some((t) => t === spots), mix = this.mixOf(spots);
    g.members.forEach((m, k) => { const p = this.people[m]!, s = spots[k]!; Object.assign(p, { x: s.x, z: s.z, turn: s.turn, was: [s.x, s.z, s.turn], high: seats ? this.seats[m]! : s.high ?? 0, clip: seats ? SEATED : pickFrom(mix, g.next()), until: seats ? Infinity : between(ACTS.for, g.next()) * g.next() }); });
  }

  /** What is done at places that are kept for a party: on the stage, or before it. */
  private mixOf(spots: readonly Spot[]): Readonly<Record<string, number>> { return spots[0]!.high ? ACTS.performing : ACTS.watching; }

  /** Finds free ground for a party to start on. */
  private drop(g: Group): boolean {
    const half = this.square.side / 2 - g.reach;
    for (let tries = 0; tries < 4000; tries++) { g.x = (g.next() * 2 - 1) * half; g.z = (g.next() * 2 - 1) * half; if (this.free(g, g.x, g.z, -1, W.gap)) return true; }
    return false;
  }

  /** True when a party can stand at a place without touching anything or anybody. */
  private free(g: Group, x: number, z: number, me: number, gap: number): boolean {
    const half = this.square.side / 2 - g.reach;
    if (Math.abs(x) > half || Math.abs(z) > half) return false;
    for (const b of this.blocks[this.cellOf(x, z)]!) if (gapTo(b, x, z) < g.reach) return false;
    return this.near(x, z, g.reach + 1.7, (i, o) => i === me || (o.x - x) ** 2 + (o.z - z) ** 2 >= (o.reach + g.reach + gap) ** 2);
  }

  /** Asks about every party whose middle may lie this near. Stops at the first no. */
  private near(x: number, z: number, far: number, ask: (i: number, g: Group) => boolean): boolean {
    const c = (v: number): number => Math.min(this.cells - 1, Math.max(0, Math.floor((v + this.square.side / 2) / CELL))), x1 = c(x + far), z1 = c(z + far);
    for (let j = c(z - far); j <= z1; j++) for (let i = c(x - far); i <= x1; i++) for (const k of this.grid[j * this.cells + i]!) if (!ask(k, this.groups[k]!)) return false;
    return true;
  }

  /** A place to head for. Most are not far off, so that walks begin and end all over the square. */
  private somewhere(g: Group): [number, number] {
    const half = this.square.side / 2 - g.reach - 0.5, clamp = (v: number): number => Math.min(half, Math.max(-half, v)), a = g.next() * 2 * Math.PI, d = 12 + g.next() * 40;
    return [clamp(g.x + Math.sin(a) * d), clamp(g.z + Math.cos(a) * d)];
  }

  /** How good a way is: how far it is free, less what it turns away from the goal. Others are taken to walk on as they do. */
  private look(g: Group, me: number, way: number, want: number): { score: number; clear: number } {
    const s = Math.sin(way), c = Math.cos(way), far = W.ahead;
    let clear = far;
    const half = this.square.side / 2 - g.reach;
    if (s !== 0) clear = Math.min(clear, Math.max(0, ((s > 0 ? half : -half) - g.x) / s));
    if (c !== 0) clear = Math.min(clear, Math.max(0, ((c > 0 ? half : -half) - g.z) / c));
    for (const b of this.blocks[this.cellOf(g.x, g.z)]!) if (gapTo(b, g.x, g.z) < clear + g.reach) for (let d = 0.4; d < clear; d += 0.4) if (gapTo(b, g.x + s * d, g.z + c * d) < g.reach + 0.05) { clear = d - 0.4; break; }
    this.near(g.x, g.z, far + 1, (i, o) => {
      if (i === me) return true;
      // How it comes nearer, seen from this party as it walks this way.
      const dx = o.x - g.x, dz = o.z - g.z, vx = s * g.pace - Math.sin(o.turn) * o.speed, vz = c * g.pace - Math.cos(o.turn) * o.speed, r = o.reach + g.reach + 0.12, a = vx * vx + vz * vz, b = dx * vx + dz * vz, q = dx * dx + dz * dz - r * r;
      if (b <= 0 || a < 1e-6) return true;
      const under = b * b - a * q;
      if (under <= 0) return true;
      const t = Math.max(0, (b - Math.sqrt(under)) / a);
      clear = Math.min(clear, t * g.pace);
      return true;
    });
    return { score: clear - Math.abs(toward(way, want)) * 0.9 - Math.abs(toward(way, g.turn)) * 0.35, clear };
  }

  /** Gives one party its turn, which takes it one step of time further. */
  private move(i: number, step: number): void {
    const { step: dt } = W, now = step * dt, g = this.groups[i]!;
    g.was = [g.x, g.z, g.turn];
    if (g.stays || g.mode === 'stay') { this.members(g, false, now); return; }
    if (g.mode === 'walk') {
      const dx = g.goal[0] - g.x, dz = g.goal[1] - g.z;
      if (now > g.until && g.speed > 0) { g.mode = 'stop'; g.until = now + between(ROLES.stay, g.next()); for (const m of g.members) this.people[m]!.until = 0; }
      if (dx * dx + dz * dz < W.arrive ** 2) g.goal = this.somewhere(g);
    } else if (now > g.until) { g.mode = 'walk'; g.until = now + between(ROLES.stop, g.next()); g.goal = this.somewhere(g); g.stuck = 0; }
    let want = 0;
    if (g.mode === 'walk') {
      want = g.pace;
      // Each looks round a few times a second, not all at the same step.
      if ((step + i) % W.think === 0) {
        const ahead = Math.atan2(g.goal[0] - g.x, g.goal[1] - g.z);
        let best = -Infinity, clear = 0;
        for (const off of W.sway) { const l = this.look(g, i, ahead + off, ahead); if (l.score > best) { best = l.score; clear = l.clear; g.heading = ahead + off; } if (off === 0 && l.clear >= W.ahead) break; }
        if (clear < 0.5 && g.stuck > W.wait) { g.goal = this.somewhere(g); g.stuck = 0; }
      }
      // It slows down for a sharp bend.
      want *= Math.max(0.35, 1 - Math.abs(toward(g.turn, g.heading)) * 0.45);
    }
    g.speed += Math.min(W.gain * dt, Math.max(-W.gain * 1.6 * dt, want - g.speed));
    if (g.mode === 'walk') { const d = toward(g.turn, g.heading), most = (W.bend * dt) / Math.max(1, g.reach); g.turn += Math.min(most, Math.max(-most, d)); }
    if (g.speed > 0) {
      const x = g.x + Math.sin(g.turn) * g.speed * dt, z = g.z + Math.cos(g.turn) * g.speed * dt;
      if (this.free(g, x, z, i, 0)) { const a = this.cellOf(g.x, g.z), b = this.cellOf(x, z); g.x = x; g.z = z; if (g.speed > W.still) g.stuck = 0; if (a !== b) { const old = this.grid[a]!; old.splice(old.indexOf(i), 1); this.grid[b]!.push(i); } } else { g.speed = 0; g.stuck += dt; }
    } else g.stuck += dt;
    this.members(g, false, now);
  }

  /** Puts the members of a party where they belong and gives them something to do. */
  private members(g: Group, first: boolean, now = 0): void {
    const { step: dt } = W, s = Math.sin(g.turn), c = Math.cos(g.turn), many = g.members.length;
    g.members.forEach((m, k) => {
      const p = this.people[m]!;
      if (!first) p.was = [p.x, p.z, p.turn];
      if (!g.stays) {
        const [u, v] = g.places[k]!, x = g.x + u * c + v * s, z = g.z - u * s + v * c, gone = first ? 0 : Math.hypot(x - p.x, z - p.z) / dt;
        p.x = x; p.z = z; p.speed = first ? g.speed : gone;
        const facing = g.mode === 'stay' ? g.turn + Math.atan2(u, v) + Math.PI : g.mode === 'stop' && many > 1 && g.speed < W.still ? g.turn + toward(0, Math.atan2(-u, -v)) * 0.55 : g.turn;
        p.turn = first ? facing : p.turn + toward(p.turn, facing) * Math.min(1, dt * 3);
        if (first) p.was = [x, z, p.turn];
        if (g.mode !== 'stay' && p.speed > (isWalk[p.clip] ? W.still : W.still * 1.7)) { if (!isWalk[p.clip]) p.clip = walkFor(this.guests[m]!.who, g.pace); p.until = 0; return; }
      }
      if (now < p.until && !first) return;
      if (g.stays && this.people[m]!.clip === SEATED) return;
      const short = g.mode === 'walk' && !g.stays;
      p.clip = short ? STAND : pickFrom(g.stays ? this.mixOf(g.stays) : many > 1 ? ACTS.together : ACTS.alone, g.next());
      p.until = now + between(ACTS.for, g.next()) * (first ? g.next() : 1);
    });
  }

  /** Lets time go by, and tells the crowd where everybody is. The parties take their turns one by one as the time comes, so that no picture has to wait for all of them, and how often this is asked changes nothing. */
  advance(seconds: number, crowd?: Pick<Crowd, 'put' | 'advance'>): void {
    // A long stretch is shown to the crowd bit by bit, so that everybody's clip keeps up.
    for (let left = seconds; crowd && left > W.step * 3;) { this.advance(W.step, crowd); left -= W.step; seconds = left; }
    this.time += seconds;
    const many = this.groups.length, due = Math.floor((this.time / W.step) * many + 1e-6);
    while (many > 0 && this.turns < due) { this.move(this.turns % many, Math.floor(this.turns / many) + 1); this.turns++; }
    if (!crowd) return;
    this.show(crowd);
    crowd.advance(seconds);
  }

  /** Puts everybody in the crowd, each some way from their last step to the next. */
  show(crowd: Pick<Crowd, 'put'>): void {
    const many = this.groups.length, now = this.time / W.step;
    this.groups.forEach((g, i) => {
      // This party's turns come at its own share of each step. It has had this many before its last one.
      const had = Math.floor((this.turns - 1 - i) / many), t = Math.min(1, Math.max(0, now - had - (i + 1) / many));
      for (const m of g.members) { const p = this.people[m]!, { was } = p; crowd.put(m, was[0] + (p.x - was[0]) * t, was[1] + (p.z - was[1]) * t, was[2] + toward(was[2], p.turn) * t, p.clip, p.speed, p.high); }
    });
  }
}
