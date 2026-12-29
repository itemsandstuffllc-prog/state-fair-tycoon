import { DAY } from '../day/settings.ts';
import { random } from '../grounds/shapes.ts';
import { guestOf } from '../people/guests.ts';
import type { Guest } from '../people/guests.ts';
import { PEOPLE, isChild } from '../people/library.ts';
import data from './acts.json';
import { CROWD } from './settings.ts';
import type { Deck } from './walk.ts';

// Who stands on the stages while an act is on. WHO A PERFORMER IS is the same rule as for a guest: an even draw from all the adults of the set, by
// the seed and the performer's number and nothing else. How many there are, where they stand and what they do is drawn apart, and never asks who they are.

const { perform: S } = data, { act: A } = CROWD.time, ADULTS = PEOPLE.flatMap((_, who) => (isChild(who) ? [] : [who]));

/** How far the timetable of a stage is ahead of the clock, in hours, so that no two stages begin together. */
const offsetOf = (stage: number): number => stage * A.apart + A.shift;

/** The most performers on one stage. */
export const MOST = S.most;

/** The act that is on at a stage at an hour of the fair's clock: its number, and how many seconds ago it began and how many it has left. Null between acts. */
export function actOn(stage: number, clock: number): { number: number; since: number; left: number } | null {
  const at = clock + offsetOf(stage), since = at % A.every;
  if (clock < A.from || clock >= A.to || since >= A.long) return null;
  return { number: Math.floor(at / A.every), since: Math.min(since, clock - A.from) * DAY.secondsPerHour, left: Math.min(A.long - since, A.to - clock) * DAY.secondsPerHour };
}

/** How many seconds it is from an hour of the fair's clock until an act begins at a stage: 0 while one is on, and Infinity when there is none to come. */
export function untilStart(stage: number, clock: number): number {
  if (actOn(stage, clock)) return 0;
  // The first act of the day may be one that would have begun before the stages open.
  const first = A.from - clock, wait = first > 0 && actOn(stage, A.from) ? first : Math.max(first, A.every - ((clock + offsetOf(stage)) % A.every));
  return actOn(stage, clock + wait + 1e-6) ? wait * DAY.secondsPerHour : Infinity;
}

/** How many seconds it is from an hour of the fair's clock to the end of the act that is on at a stage, or of the next one if that begins within so many hours. 0 when there is none. */
export function untilEnd(stage: number, clock: number, within: number): number {
  const wait = untilStart(stage, clock), hours = wait / DAY.secondsPerHour, act = hours <= within ? actOn(stage, clock + hours + (wait ? 1e-6 : 0)) : null;
  return act ? wait + act.left : 0;
}

/** The hour at which an act of a stage ends, by its number. */
export const endOf = (stage: number, number: number): number => Math.min(A.to, number * A.every - offsetOf(stage) + A.long);

/** The act that comes after the one that is on at a stage at an hour, or the next one between acts: its number and how many seconds it is until it begins. Null when there is none to come. */
export function nextAct(stage: number, clock: number): { number: number; wait: number } | null {
  const on = actOn(stage, clock), number = on ? on.number + 1 : actAt(stage, clock), start = Math.max(A.from, number * A.every - offsetOf(stage));
  return number < 0 || start >= A.to ? null : { number, wait: (start - clock) * DAY.secondsPerHour };
}

/** The number of the act that is on at a stage at an hour, or of the next one. -1 when there is none to come. */
export function actAt(stage: number, clock: number): number { const wait = untilStart(stage, clock); return Number.isFinite(wait) ? actOn(stage, clock + wait / DAY.secondsPerHour + (wait ? 1e-6 : 0))!.number : -1; }

/** Draws a performer from the seed and their number: an adult, and the colours of their clothes. */
export function performerOf(seed: number, number: number): Guest {
  const next = random(Math.imul(seed + 11, 0x9e3779b1) ^ Math.imul(number + 1, 0xc2b2ae35));
  next();
  return { ...guestOf(seed + 7919, number), who: ADULTS[Math.floor(next() * ADULTS.length)]! };
}

/** One performer: their number and where they are on the deck, which way they look, how high it is, and how fast they walk, 0 when they stand. */
export interface Performer { number: number; x: number; z: number; turn: number; high: number; speed: number }

/** Everybody on a stage at an hour. They come from the back corners of the deck as the act begins, face the audience, and go back as it ends. */
export function castAt(deck: Deck, stage: number, clock: number, seed: number): Performer[] {
  const act = actOn(stage, clock);
  if (!act) return [];
  const next = random(Math.imul(seed + 5, 0x85ebca6b) ^ Math.imul(act.number * 64 + stage + 1, 0x9e3779b1));
  next();
  const many = S.few + Math.floor(next() * (S.most - S.few + 1)), apart = Math.min(S.apart, (deck.wide - S.edge * 2) / Math.max(1, many - 1)), s = Math.sin(deck.turn), c = Math.cos(deck.turn);
  return Array.from({ length: many }, (_, i): Performer => {
    const u = (i - (many - 1) / 2) * apart, v = deck.deep * (0.5 - S.front) - S.edge - next() * 0.5, side = u < 0 ? -1 : 1, wing = [side * deck.wide * S.wings, -deck.deep * S.wings + Math.abs(i - (many - 1) / 2) * 0.7] as const, long = Math.hypot(u - wing[0], v - wing[1]);
    const come = act.since * S.walk, go = act.left * S.walk, part = Math.min(1, come / long, go / long), a = wing[0] + (u - wing[0]) * part, b = wing[1] + (v - wing[1]) * part, on = part < 1, back = on && go < come, way = Math.atan2(u - wing[0], v - wing[1]) + (back ? Math.PI : 0);
    return { number: (act.number * 16 + stage) * S.most + i, x: deck.x + a * c + b * s, z: deck.z - a * s + b * c, turn: deck.turn + (on ? way : 0), high: deck.high, speed: on ? S.walk : 0 };
  });
}
