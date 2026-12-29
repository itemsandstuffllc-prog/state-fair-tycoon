import { CROWD } from './settings.ts';

// How parties that walk keep their distance from each other. Whoever comes up behind somebody slower goes past on the side that is free, or waits behind.
// Whoever meets somebody goes to the right. It knows where each party is, which way it goes, how fast and how wide it is, and nothing about who is in it.

const S = CROWD.walk.space;

/** A party as the others see it: its middle, the sine and cosine of the way it goes, its pace, which is 0 for those who stand, half its width, how far it reaches back, and its number. */
export interface Mover { x: number; z: number; s: number; c: number; pace: number; half: number; back: number; id: number }
/** What a party does about the others: which way it steps, from -1 for left to 1 for right, and the part of its pace that it keeps. */
export interface Ease { side: number; keep: number }

/** How far ahead anybody looks, in metres. */
export const LOOK = S.look;

/** Adds what one party does about another to what it does about the rest. */
export function easeFor(me: Mover, other: Mover, out: Ease): void {
  const dx = other.x - me.x, dz = other.z - me.z, on = dx * me.s + dz * me.c, off = -dx * me.c + dz * me.s, need = me.half + other.half + S.gap;
  if (on < -S.beside || on > S.look || Math.abs(off) >= need) return;
  const way = me.s * other.s + me.c * other.c, near = 1 - Math.max(0, on) / S.look, later = me.id > other.id, away = off > 0.05 ? -1 : off < -0.05 ? 1 : later ? 1 : -1;
  // Towards each other, everybody keeps to the right. Otherwise one steps to the side the other leaves free.
  if (other.pace > 0 && way < -0.3) { out.side += (off > need * 0.6 ? -0.5 : 1) * near; return; }
  out.side += away * near;
  const free = on - other.back - S.close;
  if (free > S.step) return;
  // Where two ways cross, one of the two gives way. Two who go the same way side by side drift apart, and behind somebody nobody comes closer than a step.
  if (other.pace > 0 && way < 0.35) { if (later && on > 0) out.keep = Math.min(out.keep, S.yield); return; }
  if (on > S.step || (on > -S.step && later)) out.keep = Math.min(out.keep, Math.max(S.least, ((other.pace * way) / me.pace) * (free < 0 ? S.fall : 1)));
}
