import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D } from 'three';
import type { Material } from 'three';
import { newParts } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { inView } from './camera.ts';
import type { Seen } from './camera.ts';
import type { Stall } from './games.ts';
import { kitGeometry, material } from './materials.ts';
import type { Vec } from './model.ts';
import { flat, oval, rod } from './pieces.ts';
import { MAIN, SECOND } from './rides.ts';
import { random } from './shapes.ts';
import { ROW, playSpots, shiftOf } from './stalls.ts';

// The moving parts of the game stalls. Where everything is follows from the second alone, so the same second always gives the same picture and nothing is kept from one to the next.

const T = ROW.times, smooth = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** How far a race has got: the part it is in, how far through that part, and which race it is. */
export function raceClock(seconds: number): { part: 'wait' | 'run' | 'won' | 'back'; share: number; race: number } {
  const { wait, run, won, back } = T.race, all = wait + run + won + back, race = Math.floor(seconds / all);
  let left = seconds - race * all;
  for (const [part, long] of [['wait', wait], ['run', run], ['won', won], ['back', back]] as const) { if (left < long) return { part, share: left / long, race }; left -= long; }
  return { part: 'back', share: 1, race };
}

/** The lane that wins a race. */
export const winnerOf = (race: number, lanes: number, seed: number): number => Math.floor(random(seed * 977 + race)() * lanes);

/** How high a lane's marker has climbed at a second, from 0 at the foot of its pole to 1 at the top, and whether its gun is shooting. One marker reaches the top in each race, and none goes back while it runs. */
export function raceAt(seconds: number, lane: number, lanes: number, seed: number): { high: number; jet: boolean } {
  const { part, share, race } = raceClock(seconds), next = random(seed * 131 + race * 17 + lane), [least, most] = T.race.slow as [number, number], end = lane === winnerOf(race, lanes, seed) ? 1 : least + (most - least) * next(), beat = 2 + Math.floor(next() * 3);
  if (part === 'wait') return { high: 0, jet: false };
  // Nobody keeps the same pace all the way, but every pace is forward.
  if (part === 'run') return { high: end * (share + (T.race.wobble * Math.sin(2 * Math.PI * beat * share)) / (2 * Math.PI * beat)), jet: true };
  return { high: part === 'won' ? end : end * (1 - smooth(share)), jet: false };
}

/** Which of so many targets the throw of a second goes to, and how many seconds ago it left the hand. Each target gets its turn. */
export function throwAt(seconds: number, targets: number): { target: number; ago: number; count: number } { const count = Math.floor(seconds / T.throw); return { target: (count * 3 + Math.floor(count / targets)) % targets, ago: seconds - count * T.throw, count }; }

/** How many seconds ago a target was last hit, by a second, or Infinity if it was not hit within the last round or so. */
export function hitAgo(seconds: number, target: number, targets: number): number {
  const { count } = throwAt(seconds, targets);
  for (let k = count; k >= 0 && k > count - targets * 2; k--) { const start = k * T.throw; if (throwAt(start + 0.001, targets).target === target && seconds - start >= T.fly) return seconds - start - T.fly; }
  return Infinity;
}

/** How big a balloon is, by the seconds since a dart hit it: it bursts at once, stays away for some throws, and is blown up again. */
export function balloonSize(ago: number, targets: number): number {
  if (ago < T.burst) return 1 + (ago / T.burst) * 0.35;
  const gone = T.throw * Math.max(1, Math.min(3, targets - 2));
  return ago < gone ? 0 : smooth((ago - gone) / T.blow);
}

/** How far a stack of bottles has come down, by the seconds since a ball hit it: 0 is standing and 1 is lying. It is set up again before its next turn. */
export function stackDown(ago: number): number { const down = T.throw * 1.4; return ago < T.fall ? ago / T.fall : ago < down ? 1 : 1 - smooth((ago - down) / T.stand); }

/** The five bottles of a stack: how far to the side of its middle, and which row. */
const PILE = [[-0.16, 0], [0, 0], [0.16, 0], [-0.08, 1], [0.08, 1]] as const;

/** Where one bottle of a stack is when the stack has come down by a share: across, up and out from the middle of the stack's foot, and how far it has tipped over. */
export function bottleAt(k: number, down: number): { x: number; y: number; z: number; tip: number } {
  const { high, r } = ROW.bottles.bottle, [u, row] = PILE[k]!, v = Math.min(1, Math.max(0, down * 1.3 - (row ? 0 : 0.22))), w = v * v, way = u < 0 || (u === 0 && k % 2 === 1) ? 1 : -1;
  // A tipped bottle lies on its side, so its foot comes to rest one radius over the shelf.
  return { x: u + u * 0.9 * v, y: row * high * (1 - w) + r * w + Math.sin(v * Math.PI) * (row ? 0.1 : 0.03), z: (row ? 0.06 : -0.1) * v, tip: way * 1.52 * Math.min(1, v * 1.25) };
}

/** Where one copy is: a spot in the stall's own terms, a turn, a tip about the axis it looks along, a lean, and its size. A size of 0 hides it. */
interface Spot { at: Vec; turn?: number; tip?: number; lean?: number; size: number }
/** One kind of thing that moves: its mesh, the stalls that have it, and where each copy is at a second. Still holds it at rest. */
interface Things { mesh: InstancedMesh; stalls: readonly Stall[]; list: { stall: Stall; at: (seconds: number, still: boolean) => Spot }[] }

const SHAPES: Record<string, (p: Parts) => void> = {
  balloon: (p) => p.solid.ball(ROW.balloon.size, 0, 0, 0, MAIN, { tall: 1.1 }),
  bottle: (p) => { const { high: h, r, white, band } = ROW.bottles.bottle; p.solid.round(r, r, h * 0.6, 0, 0, 0, white, 6); p.solid.round(r, r * 0.4, h * 0.38, 0, h * 0.6, 0, white, 6); p.solid.round(r * 1.05, r * 1.05, 0.06, 0, h * 0.2, 0, band, 6); },
  // A round toy that rides up a pole on a ring.
  marker: (p) => { p.solid.ball(0.17, 0, 0, 0, MAIN); for (const s of [-1, 1]) flat(p.solid, oval(s * 0.1, 0.16, 0.06, 0.06, 5), [0, 0, 0.03], MAIN); flat(p.solid, oval(0, -0.04, 0.08, 0.07, 5), [0, 0, 0.17], '#fff6e6'); for (const s of [-1, 1]) flat(p.solid, oval(s * 0.06, 0.06, 0.02, 0.025, 4), [0, 0, 0.165], '#2a2326'); },
  // One metre of water along +z. It is as long as the way from the gun to the target.
  jet: (p) => { p.solid.bar([0, 0, 0], [0, 0, 1], 0.045, '#d9f4fb'); p.solid.ball(0.09, 0, 0, 1, '#eefafd'); },
  dart: (p) => { p.solid.bar([0, 0, -0.14], [0, 0, 0.14], 0.035, '#e8e6de'); p.solid.box(0.15, 0.02, 0.1, 0, -0.01, -0.12, MAIN); p.solid.box(0.02, 0.15, 0.1, 0, -0.075, -0.12, MAIN); },
  ball: (p) => p.solid.ball(0.085, 0, 0, 0, '#fbf7ea'),
  ring: (p) => { const n = 8, at = (i: number, r: number): Vec => [Math.cos((i / n) * 2 * Math.PI) * r, 0, Math.sin((i / n) * 2 * Math.PI) * r]; for (let i = 0; i < n; i++) rod(p.solid, at(i, 0.13), at(i + 1, 0.13), 0.026, i % 2 ? MAIN : SECOND, { sides: 4 }); },
};

const between = (a: Vec, b: Vec, t: number, arc = 0): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * arc, a[2] + (b[2] - a[2]) * t], HIDDEN: Spot = { at: [0, 0, 0], size: 0 };

/** Everything that moves on the game stalls: one mesh for each kind of thing, however many stalls there are. A mesh is left out while no stall that has it is in view, and from far off all are. */
export class StallPlay {
  /** The meshes to put in the scene. */
  readonly meshes: InstancedMesh[];
  private readonly things: Things[] = [];
  private readonly spot = new Object3D();

  /** Builds the moving parts of these stalls. */
  constructor(stalls: readonly Stall[], skin: Material = material('mixed')) {
    this.spot.rotation.order = 'YXZ';
    const lists = new Map<string, { list: Things['list']; tints: (readonly [string, string])[] }>(Object.keys(SHAPES).map((k) => [k, { list: [], tints: [] }]));
    const add = (shape: string, stall: Stall, at: (seconds: number, still: boolean) => Spot, main = '#ffffff', second = '#ffffff'): void => { const l = lists.get(shape)!; l.list.push({ stall, at }); l.tints.push([main, second]); };
    stalls.forEach((stall, i) => {
      const { balloons, stacks, pegs, lanes, from } = playSpots(stall.kind), late = i * 0.83, { prizes, balloon, water } = ROW;
      // Balloons and the dart that is on its way to one of them.
      balloons.forEach((b, k) => add('balloon', stall, (t, still) => ({ at: b.at, size: still ? 1 : balloonSize(hitAgo(t + late, k, balloons.length), balloons.length) }), balloon.colors[b.color]));
      if (balloons.length) add('dart', stall, (t, still) => {
        const { target, ago, count } = throwAt(t + late, balloons.length), to = balloons[target]!, side = to.turn !== 0, hands = from.balloons.filter((h) => (h[0] > ROW.balloons.half) === side), a = hands[count % hands.length]!;
        return still || ago > T.fly + T.stick ? HIDDEN : { at: between(a, to.at, Math.min(1, ago / T.fly), 0.12), turn: Math.atan2(to.at[0] - a[0], to.at[2] - a[2]), size: 1 };
      }, ROW.row.pink);
      // Stacks of bottles, and the ball.
      stacks.forEach((s, k) => PILE.forEach((_, n) => add('bottle', stall, (t, still) => { const b = bottleAt(n, still ? 0 : stackDown(hitAgo(t + late, k, stacks.length))); return { at: [s[0] + b.x, s[1] + b.y, s[2] + b.z], tip: b.tip, size: 1 }; })));
      if (stacks.length) add('ball', stall, (t, still) => {
        const { target, ago, count } = throwAt(t + late, stacks.length), to = stacks[target]!, end: Vec = [to[0], to[1] + 0.28, to[2]], a = from.bottles[count % from.bottles.length]!, u = ago / T.fly;
        // After the hit it drops behind the shelf.
        return still || u > 2 ? HIDDEN : { at: u < 1 ? between(a, end, u, 0.16) : between(end, [end[0], to[1] - 0.3, to[2] - 0.3], u - 1), size: 1 };
      });
      // Rings: two in turn, so that one lies on its peg while the next one flies.
      if (pegs.length) for (const n of [0, 1]) add('ring', stall, (t, still) => {
        const { target, ago, count } = throwAt((t + late) / 2 + (n * T.throw) / 2, pegs.length), to = pegs[target]!, a = from.rings[(count + n) % from.rings.length]!, u = Math.min(1, (ago * 2) / T.fly);
        return still ? { at: [pegs[n + 1]![0], pegs[n + 1]![1] + 0.05, pegs[n + 1]![2]], size: 1 } : { at: between(a, [to[0], to[1] + 0.05, to[2]], u, 0.35), lean: (1 - u) * 0.5, size: 1 };
      }, [ROW.row.pink, ROW.row.blue][n], ROW.row.cream);
      // The race: a marker and a jet of water for each lane.
      lanes.forEach(({ marker, gun, target }, k) => {
        const d: Vec = [target[0] - gun[0], target[1] - gun[1], target[2] - gun[2]], long = Math.hypot(...d);
        add('marker', stall, (t, still) => { const { part, share } = raceClock(t + late), { high } = raceAt(t + late, k, lanes.length, i + 1), won = !still && part === 'won' && high === 1; return { at: [marker[0], marker[1] + (still ? 0 : high * (water.pole - 0.18)) + (won ? Math.abs(Math.sin(share * 14)) * 0.08 : 0), marker[2] + 0.12], size: won ? 1.15 : 1 }; }, prizes[k % prizes.length]);
        add('jet', stall, (t, still) => (!still && raceAt(t + late, k, lanes.length, i + 1).jet ? { at: gun, turn: Math.atan2(d[0], d[2]), lean: -Math.asin(d[1] / long), size: long } : HIDDEN));
      });
    });
    const c = new Color();
    for (const [shape, { list, tints }] of lists) {
      if (!list.length) continue;
      const p = newParts();
      SHAPES[shape]!(p);
      const geometry = kitGeometry(p), mesh = new InstancedMesh(geometry, skin, list.length);
      (['tintA', 'tintB'] as const).forEach((name, k) => { const values = new Float32Array(list.length * 3); tints.forEach((t, i) => c.set(t[k]!).toArray(values, i * 3)); geometry.setAttribute(name, new InstancedBufferAttribute(values, 3)); });
      mesh.name = shape;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.things.push({ mesh, list, stalls: [...new Set(list.map((l) => l.stall))] });
    }
    this.meshes = this.things.map((t) => t.mesh);
  }

  /** Puts everything that can be seen where it is at a second. Held still, nobody plays: the balloons are whole, the bottles stand and the markers wait at the foot of their poles. */
  pose(seconds: number, still: boolean, seen: Seen): void {
    const o = this.spot, k = ROW.scale, close = seen.height < ROW.near;
    for (const { mesh, list, stalls } of this.things) {
      mesh.visible = close && stalls.some((s) => inView(seen, s, 9));
      if (!mesh.visible) continue;
      list.forEach(({ stall, at }, i) => {
        const { at: [x, y, z], turn = 0, tip = 0, lean = 0, size } = at(seconds, still), [sx, sz] = shiftOf(stall.kind), u = x * k + sx, v = z * k + sz, c = Math.cos(stall.turn), s = Math.sin(stall.turn);
        o.position.set(stall.x + u * c + v * s, y * k, stall.z - u * s + v * c);
        o.rotation.set(lean, stall.turn + turn, tip);
        o.scale.setScalar(size * k);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
