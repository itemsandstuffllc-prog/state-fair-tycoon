import { DAY } from '../day/settings.ts';
import type { Point } from '../grounds/map.ts';
import { lengthOf, random, turnTo } from '../grounds/shapes.ts';
import type { Guest } from '../people/guests.ts';
import data from './parade.json';
import { performerOf } from './performers.ts';

// The parade: who and what is in it, in which order, and where it is on the brick. The simulation says whether it goes out, in which hour and with how many
// floats, and nothing here feeds back into it. The seed and the day draw the rest, so the same day always has the same parade. The numbers are in parade.json.

/** The measures of the parade, and what the guests do about it. */
export const PARADE = data;

/** What a float shows. */
export type Design = keyof typeof data.designs;
/** Every design there is. There are as many as the most floats a plan can have, so no parade has one twice. */
export const DESIGNS = Object.keys(data.designs) as Design[];

/** What somebody in the parade does: two hold the banner, some carry flags, one leads the band, and the others play, walk, ride on a float or drive. */
export type Role = 'banner' | 'flag' | 'lead' | 'band' | 'walk' | 'ride' | 'drive';
/** Somebody in the parade: how far behind its head and how far to the side they are, how high they stand or sit, which way they look against the way it goes, and what they have with them. */
export interface Member { guest: Guest; number: number; role: Role; back: number; side: number; high: number; turn: number; thing: string; color: string }
/** One float: what it shows and how far the middle of its bed is behind the head of the parade. */
export interface Float { design: Design; back: number }
/** A whole parade, front to back: its floats, its people and how long it is, in metres. */
export interface Parade { floats: Float[]; members: Member[]; long: number; uniform: (typeof data.uniforms)[number] }

/** The parade of a day, with so many floats. */
export function paradeOf(seed: number, day: number, floats: number): Parade {
  const next = random(Math.imul(seed + 17, 0x9e3779b1) ^ Math.imul(day + 1, 0x85ebca6b)), members: Member[] = [], out: Float[] = [], left = [...DESIGNS], D = data;
  next();
  const uniform = D.uniforms[Math.floor(next() * D.uniforms.length)]!;
  // Who somebody is comes from their number alone, as for the performers on the stages. Only the band's clothes are the same for all of it.
  const add = (role: Role, back: number, side: number, more: Partial<Member> = {}): void => {
    const number = D.first + day * 1000 + members.length, guest = performerOf(seed, number), { top, bottom } = uniform;
    members.push({ guest: role === 'band' || role === 'lead' || role === 'flag' || role === 'banner' ? { ...guest, top, bottom, start: 0 } : guest, number, role, back, side, high: 0, turn: 0, thing: '', color: '', ...more });
  };
  const row = (many: number, apart: number, put: (side: number, i: number) => void): void => { for (let i = 0; i < many; i++) put((i - (many - 1) / 2) * apart, i); };
  let at = 0.5;
  for (const side of [-1, 1]) add('banner', at, side * D.banner.side);
  at += D.banner.room;
  row(D.flags.many, D.flags.apart, (side, i) => add('flag', at, side, { thing: 'flag', color: D.flags.colors[i % D.flags.colors.length]! }));
  at += D.flags.room;
  add('lead', at, 0, { thing: 'staff' });
  at += D.lead.room;
  for (const thing of D.band.ranks) { row(D.band.wide, D.band.apart, (side, i) => add('band', at, side, { thing: thing === 'drum' && (i === 1 || i === 2) ? 'bass' : thing })); at += D.band.rank; }
  at += D.band.room - D.band.rank;
  const walk = (many: number, room: number): void => { row(many, (D.walkers.side * 2) / Math.max(1, many - 1), (side) => add('walk', at + room / 2 + (next() - 0.5) * 0.8, side, { thing: D.walkers.things[Math.floor(next() * D.walkers.things.length)]!, color: D.flags.colors[Math.floor(next() * D.flags.colors.length)]! })); at += room; };
  if (floats <= 0) walk(D.walkers.many + 1, D.walkers.alone);
  for (let i = 0; i < Math.min(floats, DESIGNS.length); i++) {
    const design = left.splice(Math.floor(next() * left.length), 1)[0]!, { tow, riders } = D.designs[design], back = at + D.float.front;
    out.push({ design, back });
    // They look out over the side they stand on, and a little ahead.
    for (const [x, z] of riders as [number, number][]) add('ride', back - z, x, { high: D.float.deck, turn: (x < 0 ? -1 : 1) * (1.1 + next() * 0.3), thing: design === 'hay' ? 'strings' : '' });
    if (tow === 'tractor') add('drive', back - D.float.driver, 0, { high: D.float.seat });
    at = back + D.float.tail;
    walk(D.walkers.many, D.walkers.room);
  }
  return { floats: out, members, long: at, uniform };
}

/** The brick that the parade goes down: where it begins, which way it runs and how long it is. */
export interface Street { from: Point; along: Point; long: number; turn: number }

/** The way of the parade over the food street. shortcut: the street is taken as one straight line, as the map has it; a bend would need a turn for each float. */
export function streetOf(line: readonly Point[]): Street {
  const from = line[0]!, to = line.at(-1)!, long = lengthOf([from, to]), along: Point = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  return { from, along, long, turn: turnTo(along) };
}

/** A parade where it is now: its head is so far along the street, and it goes so fast, in metres a second of the fair's clock. Before the start and past the end of the street it is not seen. */
export interface Passing { street: Street; head: number; long: number; pace: number }

/** Where a parade is at a share of its hour. It sets off a little before the brick, so that everybody has time to make way, and the last of it leaves the brick as the hour ends. */
export function passingAt(share: number, { long }: Pick<Parade, 'long'>, street: Street): Passing { const way = street.long + long + data.enter; return { street, head: share * way - data.enter, long, pace: way / DAY.secondsPerHour }; }

/** A spot of the street: so far along it, and so far to the side. */
export const spotOn = ({ from, along }: Street, at: number, side: number): Point => [from[0] + along[0] * at + along[1] * side, from[1] + along[1] * at - along[0] * side];

/** How far along the street a spot is, and how far to the side. */
export function onStreet({ from, along }: Street, x: number, z: number): { at: number; side: number } { const dx = x - from[0], dz = z - from[1]; return { at: dx * along[0] + dz * along[1], side: dx * along[1] - dz * along[0] }; }

/** Spots beside the brick to watch from, for somebody who is at a spot by the street: the nearest first, on their own side before the other. */
export function kerbsBy(street: Street, at: number, side: number): { at: number; side: number; x: number; z: number; turn: number; far: number }[] {
  const { kerb, step, steps } = data.guests, own = side < 0 ? -1 : 1, list = [own, -own].flatMap((s) => kerb.flatMap((off) => Array.from({ length: steps * 2 + 1 }, (_, i) => {
    const a = Math.min(street.long, Math.max(0, at + (i - steps) * step)), [x, z] = spotOn(street, a, s * off);
    return { at: a, side: s * off, x, z, turn: street.turn + (s < 0 ? Math.PI / 2 : -Math.PI / 2), far: Math.hypot(a - at, s * off - side) };
  })));
  return list.sort((a, b) => a.far - b.far);
}
