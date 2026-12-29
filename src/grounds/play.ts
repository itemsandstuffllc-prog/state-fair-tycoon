import { BufferAttribute, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D } from 'three';
import type { Material } from 'three';
import { newParts } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { inView } from './camera.ts';
import type { Seen } from './camera.ts';
import { duck, duckShade, net, pony, ponyColors, ponyShade } from './first-games.ts';
import first from './games.json';
import type { Stall } from './games.ts';
import { kitGeometry, material } from './materials.ts';
import type { Vec } from './model.ts';
import { flat, oval, rod, starRing } from './pieces.ts';
import { MAIN, SECOND } from './rides.ts';
import { random } from './shapes.ts';
import { ROW, playSpots, ponyBoard, shiftOf, trough } from './stalls.ts';

// The moving parts of the game stalls. Where everything is follows from the second alone, so the same second always gives the same picture and nothing is kept from one to the next.

const T = ROW.times, smooth = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** How far a race has got: the part it is in, how far through that part, and which race it is. The water race and the ponies each have times of their own. */
export function raceClock(seconds: number, times: { wait: number; run: number; won: number; back: number } = T.race): { part: 'wait' | 'run' | 'won' | 'back'; share: number; race: number } {
  const { wait, run, won, back } = times, all = wait + run + won + back, race = Math.floor(seconds / all);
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

/** How long the way from the start to the finish is. */
const TRACK = ((lanes) => lanes[0]!.finish[0] - lanes[0]!.start[0])(playSpots('pony-dash').ponies);

/** How far along its lane a pony is at a second, from 0 at the start to 1 at the finish, with its leap off the ground and the way it rocks as it gallops. One reaches the finish in each race. */
export function ponyAt(seconds: number, lane: number, lanes: number, seed: number): { along: number; leap: number; rock: number } {
  const P = T.ponies, { part, share, race } = raceClock(seconds, P), next = random(seed * 211 + race * 19 + lane), [least, most] = P.slow as [number, number], end = lane === winnerOf(race, lanes, seed) ? 1 : least + (most - least) * next(), beat = 1 + Math.floor(next() * 3), from = next() * 2 * Math.PI;
  if (part === 'wait') return { along: 0, leap: 0, rock: 0 };
  if (part !== 'run') return { along: part === 'won' ? end : end * (1 - smooth(share)), leap: 0, rock: 0 };
  // Each has its quick and its slow stretches at other times than the rest, so the lead changes. It leaps by the ground it covers, and settles at either end.
  const turn = 2 * Math.PI * beat, along = Math.min(1, Math.max(0, end * (share + (P.wobble * (Math.sin(turn * share + from) - Math.sin(from))) / turn))), step = (along * TRACK * Math.PI) / P.stride + from, calm = smooth(share * 12) * smooth((1 - share) * 12);
  return { along, leap: Math.abs(Math.sin(step)) * P.leap * calm, rock: Math.sin(step * 2) * P.rock * calm };
}

const W = T.ducks, POOL = trough(), DUCKS = first.duck.ducks, REACH = POOL.half - W.side - 0.26, ROUND = 4 * REACH + 2 * Math.PI * W.side;

/** The spot some way round the pond, a little to the side of the current's middle, and the way the current runs there: along the front to the right, round the end, and back behind. */
function current(way: number, off: number): { x: number; z: number; turn: number } {
  const d = ((way % ROUND) + ROUND) % ROUND, half = ROUND / 2, back = d >= half, s = back ? -1 : 1, u = back ? d - half : d, r = W.side + off, a = Math.max(0, u - 2 * REACH) / W.side;
  return { x: s * (Math.min(u, 2 * REACH) - REACH + Math.sin(a) * r), z: (POOL.back + POOL.front) / 2 + s * Math.cos(a) * r, turn: Math.PI / 2 + a + (back ? Math.PI : 0) };
}

/** How far the current has carried the first duck of a stall. */
const carried = (seconds: number, seed: number): number => seconds * W.speed + random(seed * 389)() * ROUND;

/** Which duck is picked up around a second, how high it is held, from 0 on the water to 1, and how far it is tipped over up there, from 0 to 1. It is one that comes past the players. */
export function liftAt(seconds: number, seed: number): { duck: number; up: number; over: number } {
  const { every, up, hold, flip } = W.lift, count = Math.floor(seconds / every), t = seconds - count * every, spot = REACH * (0.35 + 1.3 * random(seed * 557 + count)()), duck = Math.round(((spot - carried(count * every + up + hold / 2, seed)) / ROUND) * DUCKS);
  return { duck: ((duck % DUCKS) + DUCKS) % DUCKS, up: t < up ? smooth(t / up) : 1 - smooth((t - up - hold) / up), over: smooth((t - up) / flip) * (1 - smooth((t - up - hold + flip) / flip)) };
}

/** Where a duck is at a second, in the stall's own metres: on the water or lifted off it, which way its bill points, how it rolls and pitches, and its bob and its lift by themselves, and its size: what is lifted is drawn larger, so that it reads from the camera's height. */
export function duckAt(seconds: number, k: number, seed: number): { at: Vec; turn: number; tip: number; lean: number; bob: number; up: number; size: number } {
  const next = random(seed * 733 + k * 29), [least, most] = W.slow as [number, number], wave = (quick = 1): number => { const long = (least + (most - least) * next()) / quick, from = next(); return Math.sin(2 * Math.PI * (seconds / long + from)); };
  const { x, z, turn } = current(carried(seconds, seed) + (k * ROUND) / DUCKS + wave() * W.sway, wave() * W.drift), yaw = wave() * W.yaw, bob = wave(4) * W.bob, tip = wave(3) * W.rock, lean = wave(3) * W.rock, lift = liftAt(seconds, seed), high = lift.duck === k ? lift.up : 0, over = lift.duck === k ? lift.over : 0, up = high * W.lift.high;
  // Up there the net rolls it onto its side, so that its pale underside shows to the front. On its side it lies a little higher.
  return { at: [x, first.duck.tank[2]! - 0.02 + bob * (1 - high) + up + over * W.lift.raise, z + high * W.lift.out], turn: turn + yaw + (Math.PI / 2 - turn - yaw) * over, tip: tip * (1 - high) - over * W.lift.roll, lean: lean * (1 - high), bob, up, size: 1 + W.lift.grow * high };
}

/** Where the hand net is at a second, by the middle of its hoop, with the way its pole points and how the hoop leans, and whether it is away from its place on the counter. It comes over before a lift, dips in before the duck with its hoop on edge, goes under it, carries it up and down again, and goes back the same way. */
export function netAt(seconds: number, seed: number): { at: Vec; turn: number; lean: number; busy: boolean; size: number } {
  const N = first.duck.net, { every, up, hold, come } = W.lift, t = ((seconds % every) + every) % every, whole = up * 2 + hold, soon = t > every - come, rest = { at: N.rest as unknown as Vec, turn: Math.PI / 2, lean: N.steep, size: 1 };
  if (!soon && t > whole + come) return { ...rest, busy: false };
  // The duck that is next, wherever the current has it now.
  const { duck: k, over, up: high } = liftAt(soon ? seconds + come : seconds, seed), { at: [x, y, z] } = duckAt(seconds, k, seed), under: Vec = [x, y - N.under, z - N.side * (soon ? 0 : over)];
  if (!soon && t <= whole) return { at: under, turn: 0, lean: over * N.tip, busy: true, size: 1 + W.lift.wide * high };
  const [out, above, tilt] = N.ready as [number, number, number], away = soon ? (every - t) / come : (t - whole) / come, ready: Vec = [x, first.duck.tank[2]! + above, POOL.front + out + N.r * Math.cos(tilt)], dip = smooth(away / N.near), far = smooth((away - N.near) / (1 - N.near));
  return away < N.near ? { at: between(under, ready, dip), turn: 0, lean: tilt * dip, busy: true, size: 1 } : { at: between(ready, rest.at, far, N.arc), turn: rest.turn * far, lean: tilt + (rest.lean - tilt) * far, busy: true, size: 1 };
}

/** How many seconds late a stall runs, by how many of its game stand before it in the fair, so that no two are in step. The golden share keeps any number of them well apart. */
export const lateOf = (many: number, long: number): number => ((many * 0.381966) % 1) * long;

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

/** The shade that goes with a thing and moves with it. It is told apart from the thing itself, since it may lie under a neighbour. */
const SHADES: Record<string, (p: Parts) => void> = { pony: (p) => ponyShade(p.solid, 0.21, first.pony.size), duck: (p) => duckShade(p.solid) };
/** What is added to the number of a shape for the corners of its shade. It has to stay under a half, or the shade is not drawn. */
const SHADE = 0.25;

const SHAPES: Record<string, (p: Parts) => void> = {
  balloon: (p) => p.solid.ball(ROW.balloon.size, 0, 0, 0, MAIN, { tall: 1.1 }),
  bottle: (p) => { const { high: h, r, white, band } = ROW.bottles.bottle; p.solid.round(r, r, h * 0.6, 0, 0, 0, white, 6); p.solid.round(r, r * 0.4, h * 0.38, 0, h * 0.6, 0, white, 6); p.solid.round(r * 1.05, r * 1.05, 0.06, 0, h * 0.2, 0, band, 6); },
  // A round toy that rides up a pole on a ring.
  marker: (p) => { p.solid.ball(0.17, 0, 0, 0, MAIN); for (const s of [-1, 1]) flat(p.solid, oval(s * 0.1, 0.16, 0.06, 0.06, 5), [0, 0, 0.03], MAIN); flat(p.solid, oval(0, -0.04, 0.08, 0.07, 5), [0, 0, 0.17], '#fff6e6'); for (const s of [-1, 1]) flat(p.solid, oval(s * 0.06, 0.06, 0.02, 0.025, 4), [0, 0, 0.165], '#2a2326'); },
  // One metre of water along +z. It is as long as the way from the gun to the target.
  jet: (p) => { p.solid.bar([0, 0, 0], [0, 0, 1], 0.045, '#d9f4fb'); p.solid.ball(0.09, 0, 0, 1, '#eefafd'); },
  dart: (p) => { p.solid.bar([0, 0, -0.14], [0, 0, 0.14], 0.035, '#e8e6de'); p.solid.box(0.15, 0.02, 0.1, 0, -0.01, -0.12, MAIN); p.solid.box(0.02, 0.15, 0.1, 0, -0.075, -0.12, MAIN); },
  // Eight sides are enough for something so small.
  ball: (p) => { const r = 0.092; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const at = (k: number): Vec => [Math.sin((k * Math.PI) / 2) * r, 0, Math.cos((k * Math.PI) / 2) * r]; p.solid.tri(at(s > 0 ? i : i + 1), at(s > 0 ? i + 1 : i), [0, s * r, 0], '#fbf7ea'); } },
  // A pony on the small post that holds it up from its lane.
  pony: (p) => { flat(p.solid, [[-0.015, -0.04], [0.015, -0.04], [0.015, 0.08], [-0.015, 0.08]], [0, 0, -0.005], first.colors.metal); pony(p.solid, 0, 0.21, 0, first.pony.size, MAIN, SECOND, false, first.colors.mane); },
  duck: (p) => duck(p.solid, first.duck.size, MAIN, true),
  net: (p) => net(p.solid, MAIN),
  // What lights up round the lane of the winner, flat on the board.
  light: (p) => { const { left: a, right: b, lane } = ponyBoard(), c = first.colors.bulb; for (const s of [-1, 1]) flat(p.glow, [[a, (s * lane) / 2 - 0.02], [b, (s * lane) / 2 - 0.02], [b, (s * lane) / 2 + 0.02], [a, (s * lane) / 2 + 0.02]], [0, 0, 0.035], c); },
  // And what lights up behind the number of the winner's place at the counter, since the awning hides the upper lanes from above.
  burst: (p) => flat(p.glow, starRing(first.pony.burst, 6, 0.7), [0, 0, 0], first.colors.bulb),
  ring: (p) => { const n = 8, at = (i: number, r: number): Vec => [Math.cos((i / n) * 2 * Math.PI) * r, 0, Math.sin((i / n) * 2 * Math.PI) * r]; for (let i = 0; i < n; i++) rod(p.solid, at(i, 0.13), at(i + 1, 0.13), 0.026, i % 2 ? MAIN : SECOND, { sides: 4 }); },
};

/** The shapes that share a mesh: a copy shows one of them, and the others are drawn as nothing. The ponies and ducks go with the thrown ball, so they take no draw call of their own while a stall with bottles is in view. */
const MESHES: readonly (readonly string[])[] = [['balloon'], ['bottle'], ['marker'], ['jet'], ['dart'], ['ball', 'pony', 'duck', 'net', 'light', 'burst'], ['ring']];

/** The mixed material for a mesh of several shapes: the corners of every shape but the copy's own fall together in one point. */
function sharing(): Material {
  const m = material('mixed'), before = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float shape, which;').replace('#include <begin_vertex>', 'vec3 transformed = abs(shape - which) > .5 ? vec3(0.) : position;');
  };
  m.customProgramCacheKey = () => 'grounds-mixed-sharing';
  return m;
}

const between = (a: Vec, b: Vec, t: number, arc = 0): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * arc, a[2] + (b[2] - a[2]) * t], HIDDEN: Spot = { at: [0, 0, 0], size: 0 };

/** Everything that moves on the game stalls: one mesh for each kind of thing, or for a few kinds, however many stalls there are. A mesh is left out while no stall that has it is in view, and from far off all are. */
export class StallPlay {
  /** The meshes to put in the scene. */
  readonly meshes: InstancedMesh[];
  private readonly things: Things[] = [];
  private readonly spot = new Object3D();

  /** Builds the moving parts of these stalls. */
  constructor(stalls: readonly Stall[], skin?: Material) {
    this.spot.rotation.order = 'YXZ';
    const lists = new Map<string, { list: Things['list']; tints: (readonly [string, string])[] }>(Object.keys(SHAPES).map((k) => [k, { list: [], tints: [] }])), many = new Map<string, number>(), plain = skin ?? material('mixed');
    const add = (shape: string, stall: Stall, at: (seconds: number, still: boolean) => Spot, main = '#ffffff', second = '#ffffff'): void => { const l = lists.get(shape)!; l.list.push({ stall, at }); l.tints.push([main, second]); };
    stalls.forEach((stall, i) => {
      const { balloons, stacks, pegs, lanes, ponies, ducks, from } = playSpots(stall.kind), late = i * 0.83, { prizes, balloon, water } = ROW, nth = many.get(stall.kind) ?? 0;
      many.set(stall.kind, nth + 1);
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
      // The ponies, and the light on the lane of the one that won.
      const { wait, run, won, back } = T.ponies, after = lateOf(nth, wait + run + won + back), paints = ponyColors(nth), board = ponyBoard();
      ponies.forEach(({ start, finish, rest }, k) => add('pony', stall, (t, still) => {
        if (still) return { at: rest, size: 1 };
        const { along, leap, rock } = ponyAt(t + after, k, ponies.length, i + 1), { part, share } = raceClock(t + after, T.ponies), wins = part === 'won' && along === 1, [x, y, z] = between(start, finish, along);
        return { at: [x, y + leap + (wins ? Math.abs(Math.sin(share * 14)) * 0.07 : 0), z], tip: rock, size: wins ? 1.12 : 1 };
      }, ...paints[k]!));
      // They blink a few times, then stay on.
      const lit = (t: number, still: boolean): number | null => { const { part, share, race } = raceClock(t + after, T.ponies); return still || part !== 'won' || (share < 0.45 && Math.floor(share * 20) % 2 === 1) ? null : winnerOf(race, ponies.length, i + 1); };
      if (ponies.length) add('light', stall, (t, still) => { const lane = lit(t, still); return lane === null ? HIDDEN : { at: board.at(0, (lane + 0.5) * board.lane, 0), lean: -first.pony.lean, size: 1 }; });
      if (ponies.length) add('burst', stall, (t, still) => { const lane = lit(t, still); return lane === null ? HIDDEN : { at: ponies[lane]!.place, size: 1 }; });
      // The ducks. They go on from another second in each pond, and lift theirs at another moment.
      const later = lateOf(nth, W.lift.every);
      ducks.forEach(({ at, turn, pale }, k) => add('duck', stall, (t, still) => (still ? { at, turn, size: 1 } : duckAt(t + later, k, i + 1)), pale ? first.colors.duckPale : first.colors.duck));
      const inks = first.looks['duck-pond'];
      if (ducks.length) add('net', stall, (t, still) => (still ? { at: first.duck.net.rest as unknown as Vec, turn: Math.PI / 2, lean: first.duck.net.steep, size: 1 } : netAt(t + later, i + 1)), inks[nth % inks.length]!.third);
    });
    const c = new Color();
    for (const shapes of MESHES) {
      const mine = shapes.filter((name) => lists.get(name)!.list.length), list = mine.flatMap((name) => lists.get(name)!.list), tints = mine.flatMap((name) => lists.get(name)!.tints), shared = mine.length > 1;
      if (!list.length) continue;
      const p = newParts(), drawn = [p.solid, p.glow, p.glass], marks: number[][] = [[], [], []];
      mine.forEach((name, k) => { SHAPES[name]!(p); drawn.forEach((m, j) => { while (marks[j]!.length < m.colors.length) marks[j]!.push(k); }); SHADES[name]?.(p); drawn.forEach((m, j) => { while (marks[j]!.length < m.colors.length) marks[j]!.push(k + SHADE); }); });
      const geometry = kitGeometry(p), mesh = new InstancedMesh(geometry, shared && !skin ? sharing() : plain, list.length);
      if (shared) { geometry.setAttribute('shape', new BufferAttribute(new Float32Array(marks.flat()), 1)); geometry.setAttribute('which', new InstancedBufferAttribute(new Float32Array(mine.flatMap((name, k) => lists.get(name)!.list.map(() => k))), 1)); }
      (['tintA', 'tintB'] as const).forEach((name, k) => { const values = new Float32Array(list.length * 3); tints.forEach((t, i) => c.set(t[k]!).toArray(values, i * 3)); geometry.setAttribute(name, new InstancedBufferAttribute(values, 3)); });
      mesh.name = mine.join(' ');
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.things.push({ mesh, list, stalls: [...new Set(list.map((l) => l.stall))] });
    }
    this.meshes = this.things.map((t) => t.mesh);
  }

  /** Puts everything that can be seen where it is at a second. Held still, nobody plays: the balloons are whole, the bottles stand, the markers wait at the foot of their poles, and the ponies and ducks keep the places they have in the still stall. */
  pose(seconds: number, still: boolean, seen: Seen): void {
    const o = this.spot, k = ROW.scale, close = seen.height < ROW.near;
    for (const { mesh, list, stalls } of this.things) {
      const near = new Set(close ? stalls.filter((s) => inView(seen, s, 9)) : []);
      mesh.visible = near.size > 0;
      if (!mesh.visible) continue;
      list.forEach(({ stall, at }, i) => {
        // Nobody sees where the parts of a stall outside the view were left.
        if (!near.has(stall)) return;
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
