import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Color, Vector2 } from 'three';
import type { Vector3 } from 'three';
import { ACTS, SEATED, clipFor, drawFor, keepFor, walkOf } from '../crowd/acts.ts';
import { BROLLIES } from '../crowd/brolly.ts';
import type { Crowd } from '../crowd/crowd.ts';
import type { Folk } from '../crowd/folk.ts';
import type { Parade, Passing } from '../crowd/parade.ts';
import { THINGS } from '../crowd/looks.ts';
import { CROWD } from '../crowd/settings.ts';
import type { Level } from '../crowd/settings.ts';
import { afar } from '../people/afar.ts';
import { Crowd as Drawn } from '../people/crowd.ts';
import type { Shares, Wardrobe } from '../people/crowd.ts';
import { hipsOf } from '../people/library.ts';
import { CROWD as PEOPLE } from '../people/settings.ts';
import { floored } from '../people/skin.ts';
import { UMBRELLA, thingShape } from './body.ts';
import type { Seen } from './camera.ts';
import { Marchers } from './marchers.ts';
import { material, shared } from './materials.ts';
import { shareAt, sizeAt } from './people.ts';
import type { Guests } from './people.ts';
import { StageCraft } from './stagecraft.ts';

// The guests of the grounds as realistic people. The crowd says where everybody is and what they do, this picks the clip that shows it, and the
// people's own code draws them.

const D = CROWD.draw, WALK = ACTS.indexOf('walk'), PRAM = THINGS.indexOf('stroller');

/** How many of the people each level of detail draws at a view height, as shares that add up to 1. From High up there are so many people that they go over to the plainer shapes earlier. */
export function sharesAt(height: number, level: Level): Shares {
  const h = height / D.small[level], { near: close, far: wide } = level === 'low' || level === 'medium' ? D.people : D.people.many, near = shareAt(h, close), far = shareAt(h, wide);
  return [near, far - near, 1 - far];
}

/** What a figure is showing: the act and its clip, until when, how many it has drawn so far, the pace its walk was picked for, and which way a stroller stands from it. */
interface Showing { who: Folk; act: number; clip: number; until: number; turns: number; pace: number; beside: number }

/** The realistic people of the grounds: the meshes of the set, and one more for the strollers and balloons. */
export class RealPeople implements Guests {
  readonly crowd: Crowd;
  readonly meshes: Mesh[];
  /** The people as they are drawn. */
  readonly drawn: Drawn;
  private readonly level: Level;
  private readonly seed: number;
  private readonly showing: (Showing | undefined)[] = [];
  /** The figures of the last picture and of this one, and for each figure the last picture it was in. */
  private last: number[] = [];
  private now: number[] = [];
  private readonly seenIn: Int32Array;
  private picture = 0;
  private at = -1;
  /** The page's own second in the last picture, and how long people have lived by it. Gestures run by this one, whatever the speed of the day. */
  private real = -1;
  private lived = 0;
  private readonly stages: StageCraft;
  private readonly marchers: Marchers;
  private readonly things: Mesh;
  private readonly turn = { value: new Vector2(-1, 2) };
  private readonly pose: InstancedBufferAttribute;
  private readonly move: InstancedBufferAttribute;

  /** Dresses a crowd whose guests come from folkMaker. */
  constructor(crowd: Crowd, level: Level, wardrobe: Wardrobe, seed: number) {
    this.crowd = crowd; this.level = level; this.seed = seed;
    this.drawn = new Drawn(wardrobe);
    this.seenIn = new Int32Array(crowd.most).fill(-1);
    const shape = thingShape(), g = new InstancedBufferGeometry(), list = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(Math.ceil(crowd.most * 0.4) * 4), 4).setUsage(DynamicDrawUsage);
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setIndex(shape.index);
    g.setAttribute('pose', this.pose = list()); g.setAttribute('move', this.move = list());
    this.things = new Mesh(g, floored(material('thing', { turn: this.turn }), this.drawn.common));
    this.things.frustumCulled = false; this.things.receiveShadow = true;
    this.stages = new StageCraft(crowd, this.drawn, seed);
    this.marchers = new Marchers(this.drawn, this.stages.next, seed);
    this.meshes = [...this.drawn.meshes, this.things, this.stages.gear];
  }

  march(parade: Parade | null, now: Passing | null): void { this.marchers.join(parade, now); }

  /** Puts everybody who can be seen where they are and lets them do what they do. Held still, nobody goes on with their clip. Seconds are those of the day's clock, by which everybody moves. Real are the page's own, by which they make their gestures; left out, both are the same. */
  update(seen: Seen, pixels: number, sun: Vector3, still: boolean, seconds: number, real = seconds): void {
    const { crowd, drawn } = this, { pose, move, speed, pace, act, many, seat, floor, brolly, count } = crowd.show(seen, still), gone = this.at < 0 ? 0 : Math.min(1.5, Math.max(0, seconds - this.at)), big = Math.max(sizeAt(pixels), afar(seen.height).tall), carried = shareAt(seen.height / D.small[this.level], D.things), tp = this.pose.array as Float32Array, tm = this.move.array as Float32Array;
    // How much natural time went by, and how much faster than that the day runs. When the day stands still, so does everybody.
    const own = this.real < 0 || gone === 0 ? 0 : Math.min(1.5, Math.max(0, real - this.real)), natural = gone > 0 && own === 0 ? gone : own, fast = natural > 0 ? gone / natural : 0;
    this.real = real; this.lived += natural;
    this.at = seconds; this.picture++; this.now.length = 0;
    let n = 0;
    for (let i = 0; i < count; i++) {
      const k = i * 4, figure = move[k + 3]!, who = crowd.who[figure] as Folk, turn = pose[k + 2]!;
      let s = this.showing[figure];
      if (!s || s.who !== who) { drawn.enter(figure, who.guest); s = this.showing[figure] = { who, act: -1, clip: -1, until: 0, turns: 0, pace: 0, beside: 0 }; }
      this.now.push(figure); this.seenIn[figure] = this.picture;
      const fresh = s.act < 0, was = s.clip;
      if (act[i] === WALK) {
        if (s.act !== WALK || s.pace !== pace[i]) { s.clip = walkOf(who.guest.who, pace[i]! / who.guest.size); s.pace = pace[i]!; }
      } else if (seat[i]! > 0) s.clip = SEATED; else if (s.act !== act[i] || this.lived >= s.until || s.clip === SEATED) {
        const draw = (): number => drawFor(this.seed, figure, s.turns++);
        s.clip = clipFor(ACTS[act[i]!] as Exclude<(typeof ACTS)[number], 'walk'>, many[i]!, draw());
        s.until = this.lived + keepFor(draw()) * (fresh ? draw() : 1);
      }
      s.act = act[i]!;
      // Held still, nobody is caught between two clips.
      if (still && was !== s.clip) drawn.hide(figure);
      const y = floor[i]! + (seat[i]! > 0 ? seat[i]! + PEOPLE.seat - hipsOf(who.guest.who, SEATED) * who.guest.size : 0);
      drawn.put(figure, pose[k]!, pose[k + 1]!, turn, s.clip, speed[i]! * fast, y);
      // An umbrella goes up in the rain, over whoever has one along, and a balloon or a bag is put away under it.
      const up = brolly[i]!;
      if (up && carried > 0 && n < this.pose.count) {
        const j = n++ * 4;
        tp[j] = pose[k]!; tp[j + 1] = pose[k + 1]!; tp[j + 2] = turn; tp[j + 3] = 0;
        tm[j] = who.tall * big; tm[j + 1] = UMBRELLA; tm[j + 2] = tintOf(BROLLIES[up - 1]!); tm[j + 3] = 0;
        if (who.thing !== 'stroller') continue;
      }
      // What people have with them is drawn on the level ground, so a stroller is left out of sight while its people sit.
      if (!who.thing || carried <= 0 || n >= this.pose.count || ((floor[i]! > 0.1 || seat[i]! > 0) && who.thing === 'stroller')) continue;
      // A stroller is pushed ahead, and stands beside whoever has stopped.
      const pram = who.thing === 'stroller', side = s.act === WALK ? 0 : D.beside;
      s.beside = fresh || still ? side : s.beside + (side - s.beside) * Math.min(1, natural * 4);
      const j = n++ * 4, way = turn + (pram ? s.beside : 0), size = (pram ? 1 : who.tall) * big;
      tp[j] = pose[k]!; tp[j + 1] = pose[k + 1]!; tp[j + 2] = way; tp[j + 3] = 0;
      tm[j] = size; tm[j + 1] = pram ? PRAM : THINGS.indexOf(who.thing); tm[j + 2] = tintOf(who.tint); tm[j + 3] = 0;
      if (pram) drawn.shadeOf(pose[k]! + Math.sin(way) * 0.8 * big, pose[k + 1]! + Math.cos(way) * 0.8 * big, 0.9 * big);
    }
    for (const f of this.last) if (this.seenIn[f] !== this.picture) { drawn.hide(f); const s = this.showing[f]; if (s) s.act = -1; }
    [this.last, this.now] = [this.now, this.last];
    this.stages.update(seen, this.lived, fast, still);
    this.marchers.update(this.lived, fast);
    // Clips run in natural time. A walk is told how fast its steps go in that time, so a foot on the ground stays put at any speed of the day.
    if (!still) drawn.advance(natural);
    drawn.draw(seen, sun, { big, shares: sharesAt(seen.height, this.level) });
    shared.big.value = big;
    this.things.visible = n > 0;
    this.turn.value.set(-1, carried >= 1 ? 2 : carried);
    (this.things.geometry as InstancedBufferGeometry).instanceCount = n;
    for (const a of [this.pose, this.move]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = n > 0; }
  }

  /** Gives back what the graphics card holds, but for the wardrobe. */
  dispose(): void { this.drawn.dispose(); this.things.geometry.dispose(); (this.things.material as ReturnType<typeof material>).dispose(); this.stages.dispose(); }
}

const tints = new Map<string, number>(), ink = new Color();
/** A colour as one number that the shader takes apart again. */
function tintOf(hex: string): number { let n = tints.get(hex); if (n === undefined) { n = ink.set(hex).getHex(); tints.set(hex, n); } return n; }
