import { newParts, place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { GroundsMap, Point } from './map.ts';
import type { Ride } from './layout.ts';
import type { Model } from './model.ts';

/** Two colours that take turns on a ride. */
export const STRIPES = [['#c8402f', '#f6efdd'], ['#2f7f86', '#f6efdd'], ['#e0a92e', '#c8402f'], ['#3a72a8', '#f4d35e'], ['#7b5aa0', '#f2c1d3']] as const;

/** In a moving part these two words stand for the copy's own colours, so that one shape serves every ride of its kind. */
export const MAIN = 'main', SECOND = 'second';

/** The radius of the carousel by the food street. The one on the midway is 8. */
export const LANDMARK_CAROUSEL = 9;

const TURN = 2 * Math.PI, BASE = '#6f6a62';

/** A game tent: a counter all the way round, four posts and a striped top. */
export function gameTent(m: Model, x: number, [main, second]: readonly [string, string], post = '#f4efe2'): void {
  m.box(5.4, 1.2, 5.4, x, 0, 0, main);
  for (const a of [-2.5, 2.5]) for (const b of [-2.5, 2.5]) m.box(0.18, 3, 0.18, x + a, 0, b, post);
  m.at(x, 0, 0, Math.PI / 4, () => m.round(4.2, 0, 2.6, 0, 3, 0, [main, second], 8));
}

/** The funhouse: how wide it is, where its walls stand in front and behind, how high they and the ridge of its roof are, and how far the roof reaches over them, in metres. */
export const FUNHOUSE = { wide: 14, front: 2, back: -4, wall: 6, ridge: 8.6, over: 0.5 } as const;

/** The part of each ride that stands still, round the ride's own middle. */
const BASES: Record<string, (p: Parts, i: number) => void> = {
  wheel: (p) => { for (const z of [-1.6, 1.6]) for (const x of [-7, 7]) p.solid.bar([x, 0, z * 2], [0, HUB.wheel, z * 1.25], 0.7, '#f4efe2'); p.solid.box(16, 0.8, 9, 0, 0, 0, BASE); },
  tower: (p) => {
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.solid.box(0.35, 36, 0.35, x, 0, z, '#d9dee1');
    for (let y = 0; y < 35; y += 3) { p.solid.bar([-1, y, 1], [1, y + 3, 1], 0.2, '#b8c0c5'); p.solid.bar([1, y, -1], [-1, y + 3, -1], 0.2, '#b8c0c5'); }
    p.solid.round(1.8, 0, 3, 0, 36, 0, '#c8402f', 8);
    p.solid.round(6, 6, 0.7, 0, 0, 0, BASE, 12);
  },
  carousel: (p) => p.solid.round(8.4, 8.4, 0.5, 0, 0, 0, '#8c7355', 16),
  swing: (p, i) => { p.solid.round(5, 5, 0.6, 0, 0, 0, BASE, 12); p.solid.round(1.2, 0.8, 11, 0, 0.6, 0, STRIPES[i % 5]![0], 8); },
  spinner: (p, i) => { p.solid.round(9, 9, 0.7, 0, 0, 0, BASE, 14); p.solid.round(1.4, 1, 3, 0, 0.7, 0, STRIPES[i % 5]![1], 8); },
  loop: (p) => {
    p.solid.box(16, 0.8, 8, 0, 0, 0, BASE);
    for (const z of [-0.9, 0.9]) p.solid.hoop(9, 0, HUB.loop, z, 0.6, '#33363d', 28);
    for (let k = 0; k < 28; k++) { const t = (k / 28) * TURN; p.glow.box(0.4, 0.4, 0.4, Math.cos(t) * 9.3, HUB.loop + Math.sin(t) * 9.3, 1.3, k % 2 ? '#b98cff' : '#6be0d0'); }
    for (const x of [-8, 8]) p.solid.bar([x, 0, 0], [x * 0.75, 6, 0], 0.8, '#c8402f');
  },
  funhouse: (p, i) => {
    const m = p.solid, H = FUNHOUSE, half = H.wide / 2, [roof, pale] = STRIPES[(i + 1) % 5]!, parts = 14;
    m.box(H.wide, H.wall, H.front - H.back, 0, 0, (H.front + H.back) / 2, '#7b5aa0');
    // A striped roof with its ridge along the front, and gables under both its ends.
    const mid = (H.front + H.back) / 2, edge = half + H.over, foot = H.wall - 0.25, high = H.ridge + 0.1, a = H.back - H.over, b = H.front;
    for (let k = 0; k < parts; k++) { const u = -edge + (2 * edge * k) / parts, v = u + (2 * edge) / parts, c = k % 2 ? roof : pale; m.quad([u, foot, b], [v, foot, b], [v, high, mid], [u, high, mid], c); m.quad([v, foot, a], [u, foot, a], [u, high, mid], [v, high, mid], c); }
    for (const s of [-1, 1]) { const x = s * half, [q, r] = s > 0 ? [H.front, H.back] : [H.back, H.front]; m.tri([x, H.wall, q], [x, H.wall, r], [x, H.ridge, mid], '#e0a92e'); }
    // A small round tower with a pointed hat at each corner behind, inside the ground that the crowd keeps off.
    for (const s of [-1, 1]) { const x = s * (half - 0.45), z = H.back + 0.8; m.round(0.95, 0.95, 7.4, x, 0, z, [pale, roof], 8); m.round(1.35, 0, 2.2, x, 7.4, z, '#e0a92e', 8); m.ball(0.3, x, 9.7, z, '#c8402f'); }
    // Diamonds all over the walls that have no door, and a sun on the one behind.
    const diamonds = (wide: number): void => { const n = Math.floor(wide / 1.9); for (let k = 0; k < n; k++) for (let row = 0; row < 3; row++) { const x = (k - (n - 1) / 2) * 1.9, y = 1.25 + row * 1.75; m.quad([x - 0.8, y, 0], [x, y - 0.8, 0], [x + 0.8, y, 0], [x, y + 0.8, 0], STRIPES[(k + row * 2) % 5]![(k + row) % 2]!); } };
    m.at(0, 0, H.back - 0.06, Math.PI, () => { diamonds(H.wide - 2); for (let k = 0; k < 24; k++) { const t = (k / 24) * TURN, u = ((k + 1) / 24) * TURN, r = k % 2 ? 2.5 : 2.1; m.tri([0, 3.1, 0.06], [Math.cos(t) * r, 3.1 + Math.sin(t) * r, 0.06], [Math.cos(u) * r, 3.1 + Math.sin(u) * r, 0.06], k % 4 < 2 ? '#e0a92e' : '#c8402f'); } });
    for (const s of [-1, 1]) m.at(s * (half + 0.06), 0, mid, (s * Math.PI) / 2, () => diamonds(H.front - H.back - 1));
    p.solid.box(15, 3, 0.6, 0, 5, 2.3, '#e0a92e'); p.solid.box(4, 3.4, 0.3, -3, 0, 2.1, '#23262b');
    for (let k = 0; k < 5; k++) p.solid.box(1.8, 1.8, 0.2, -5.6 + k * 2.8, 5.6, 2.7, STRIPES[k]![0]);
  },
  // Three game tents side by side.
  tents: (p, i) => { [-6.6, 0, 6.6].forEach((x, k) => { gameTent(p.solid, x, STRIPES[(i + k) % 5]!); p.glow.box(4.6, 0.25, 0.25, x, 2.8, 2.7, '#ffe08a'); }); },
};

/** How high the middle of an upright ride is. It turns round this. */
export const HUB = { wheel: 18, loop: 10.4 } as const;

/** How far the big wheel's cabins are from its middle, and how many there are. */
export const CABINS = { reach: 15, count: 14 } as const;

/** The parts that move, each round its own middle. A wheel and a loop turn about the axis that looks along +z, the rest about the upright one. */
const TURNERS: Record<string, (p: Parts) => void> = {
  wheel: (p) => {
    const r = CABINS.reach;
    for (const z of [-1.6, 1.6]) { p.solid.hoop(r, 0, 0, z, 0.4, '#c8492f', 28); p.solid.hoop(r * 0.6, 0, 0, z, 0.24, '#e2ad3a', 20); }
    for (let k = 0; k < CABINS.count; k++) {
      const a = (k / CABINS.count) * TURN, c = Math.cos(a), s = Math.sin(a);
      for (const z of [-1.6, 1.6]) { p.solid.bar([0, 0, z], [c * r, s * r, z], 0.18, '#efe9da'); for (const q of [0.3, 0.5, 0.7, 0.9]) p.glow.box(0.34, 0.34, 0.34, c * r * q, s * r * q, z * 1.15, k % 2 ? '#ffe08a' : '#8fd0ff'); p.glow.box(0.5, 0.5, 0.5, c * r, s * r, z * 1.2, '#ff9c6b'); }
    }
  },
  cabin: (p) => { p.solid.box(2.2, 1, 2.2, 0, -2.4, 0, MAIN, '#7a6a55'); for (const x of [-1, 1]) for (const z of [-1, 1]) p.solid.box(0.14, 1.1, 0.14, x, -1.5, z, '#efe9da'); p.solid.box(2.4, 0.3, 2.4, 0, -0.5, 0, '#f4efe2'); p.solid.box(0.2, 0.5, 3.2, 0, -0.2, 0, '#4a4f55'); },
  tower: (p) => { p.solid.round(3.4, 3.4, 1.1, 0, 0, 0, ['#c8402f', '#e0a92e'], 12); for (let k = 0; k < 12; k++) { const a = ((k + 0.5) / 12) * TURN; p.solid.box(0.8, 1.6, 0.8, Math.sin(a) * 3, 0.4, Math.cos(a) * 3, k % 2 ? '#f4efe2' : '#33363d'); } p.glow.round(3.5, 3.5, 0.2, 0, -0.2, 0, '#ffe08a', 12); },
  // Everything over the floor of the carousel turns: roof, poles and horses.
  carousel: (p) => {
    const r = 8, high = 4.6, sides = 16;
    p.solid.round(r * 0.22, r * 0.22, high - 0.5, 0, 0.5, 0, [MAIN, SECOND], 8);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TURN; p.solid.box(0.22, high - 0.5, 0.22, Math.sin(a) * r * 0.92, 0.5, Math.cos(a) * r * 0.92, '#e9b84a'); }
    p.solid.round(r, r, 1.1, 0, high, 0, [MAIN, SECOND], sides);
    p.solid.round(r + 0.3, 0, r * 0.42, 0, high + 1.1, 0, [MAIN, SECOND], sides);
    p.solid.ball(0.5, 0, high + 1.4 + r * 0.42, 0, '#e9b84a');
    for (let i = 0; i < sides; i++) { const a = (i / sides) * TURN; p.glow.box(0.35, 0.35, 0.35, Math.sin(a) * (r + 0.35), high + 0.8, Math.cos(a) * (r + 0.35), i % 2 ? '#ffe08a' : '#ffb36b'); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TURN, q = i % 2 ? 0.76 : 0.55, c = ['#f7f2e6', '#c98a55', '#4a4540'][i % 3]!; place(p, Math.sin(a) * r * q, 1.2 + (i % 3) * 0.3, Math.cos(a) * r * q, a + Math.PI / 2, () => { p.solid.box(0.5, 0.7, 1.5, 0, 0, 0, c); p.solid.box(0.35, 0.9, 0.45, 0, 0.5, 0.75, c); }); }
  },
  swing: (p) => {
    p.solid.round(3, 6.4, 1.4, 0, 11, 0, [MAIN, SECOND], 14); p.solid.round(6.4, 0, 2, 0, 12.4, 0, [SECOND, MAIN], 14);
    for (let k = 0; k < 14; k++) { const t = (k / 14) * TURN, s = Math.sin(t), c = Math.cos(t); p.solid.bar([s * 6, 11.8, c * 6], [s * 9, 5, c * 9], 0.1, '#4a4f55'); p.solid.box(0.8, 0.9, 0.8, s * 9, 4.2, c * 9, k % 2 ? MAIN : '#f4efe2'); p.glow.box(0.4, 0.4, 0.4, s * 6.5, 12.1, c * 6.5, k % 2 ? '#ffe08a' : '#ff9cc8'); }
  },
  spinner: (p) => {
    p.solid.round(1.2, 1, 1.6, 0, 3.6, 0, SECOND, 8); p.solid.ball(1.3, 0, 5.4, 0, MAIN);
    for (let k = 0; k < 8; k++) { const t = (k / 8) * TURN, s = Math.sin(t), c = Math.cos(t), y = k % 2 ? 3.4 : 2.2; p.solid.bar([0, 3.6, 0], [s * 7, y, c * 7], 0.4, MAIN); p.solid.round(1.4, 1.7, 1.1, s * 7, y - 0.8, c * 7, k % 2 ? MAIN : SECOND, 8); for (const q of [2.5, 4.5]) p.glow.box(0.35, 0.35, 0.35, s * q, 3.9 + ((y - 3.6) * q) / 7, c * q, k % 2 ? '#ffe08a' : '#8fd0ff'); }
  },
  loop: (p) => { for (let k = -2; k <= 2; k++) { const a = k * 0.2; p.solid.at(0, 0, 0, 0, () => { p.solid.box(1.5, 1.2, 1.6, Math.sin(a) * 8.2, -Math.cos(a) * 8.2, 0, k ? MAIN : SECOND, '#f4efe2'); }); } },
};

/** Draws the part of a ride that stands still. A small ride is a small carousel. */
export function drawRideBase(p: Parts, kind: string, scale = 1, index = 0): void {
  const small = kind === 'small';
  place(p, 0, 0, 0, 0, () => BASES[small ? 'carousel' : kind]!(p, index), small ? SMALL : scale);
}

const SMALL = 0.55;

/** Draws the still parts of all the rides. */
export function drawRides(p: Parts, rides: readonly Ride[]): void {
  rides.forEach((r, i) => place(p, r.at[0], 0, r.at[1], r.turn, () => drawRideBase(p, r.kind, 1, i)));
}

/** The shape of a moving part. */
export function turner(kind: string): Parts {
  const p = newParts();
  TURNERS[kind]!(p);
  return p;
}

/** One moving copy: what turns, where, its colours, and how far into its turn it starts, so that no two rides keep step. */
export interface Turner { kind: string; at: Point; turn: number; scale: number; share: number; main: string; second: string }

/** Every ride that moves, with the carousel by the food street among them. */
export function turnersOf(map: GroundsMap, rides: readonly Ride[]): Turner[] {
  const moving = rides.flatMap((r, i): Turner[] => {
    const kind = r.kind === 'small' ? 'carousel' : r.kind, [main, second] = STRIPES[i % STRIPES.length]!;
    return TURNERS[kind] ? [{ kind, at: r.at, turn: r.turn, scale: r.kind === 'small' ? SMALL : 1, share: (i * 0.37) % 1, main, second }] : [];
  });
  const spots = [...map.landmarks, ...map.attractions].flatMap((s): Turner[] => (s.look === 'carousel' && s.at && !s.building ? [{ kind: 'carousel', at: s.at, turn: 0, scale: LANDMARK_CAROUSEL / 8, share: 0, main: '#c8402f', second: '#e9b84a' }] : []));
  return [...moving, ...spots];
}
