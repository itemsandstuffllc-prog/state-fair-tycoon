import type { DayContext, Weather } from '@sim/core/types.ts';
import data from './weather.json';

// What the weather of a day looks like, apart from its light: how hard it rains, how wet the ground is, and the soft glow in the clouds of a storm.
// It is worked out from the hour and the day alone. Nothing here changes a number of the simulation.

/** What the look of the sky needs to know about a day. */
export type SkyDay = Pick<DayContext, 'weather' | 'stormFrom' | 'stormTo'>;

/** What falls and what lies on the ground, each from 0 to 1, and how much of a storm there is overhead. */
export interface Falling { rain: number; wet: number; storm: number }

const KINDS: readonly string[] = ['fine', 'normal', 'hot', 'rain', 'storm'] satisfies Weather[];
const clamp = (x: number): number => Math.min(1, Math.max(0, x));

/** How much of a storm is overhead at an hour, from 0 to 1. It comes up over `ease` hours before the storm's first hour and goes over as many after its last. */
export const stormNear = (hour: number, { weather, stormFrom, stormTo }: SkyDay, ease: number): number => (weather === 'storm' ? clamp(Math.min(hour - stormFrom, stormTo - hour) / ease + 1) : 0);

/** How hard it rains, how wet the ground is and how much of a storm there is at an hour of the fair. After a storm the ground dries slowly. */
export function fallingAt(hour: number, day: SkyDay): Falling {
  const { rain, wet } = data;
  if (day.weather === 'rain') return { rain: rain.rain, wet: wet.rain, storm: 0 };
  if (day.weather !== 'storm') return { rain: 0, wet: 0, storm: 0 };
  const near = stormNear(hour, day, rain.ease), gone = hour - day.stormTo;
  return { rain: rain.storm * near, wet: wet.storm * (gone > 0 ? clamp(1 - gone / wet.dry) : clamp((hour - day.stormFrom) / wet.soak + 1)), storm: near };
}

/** A number from 0 to 1 that belongs to a count. */
const chance = (n: number): number => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/**
 * How far a storm's clouds glow at a second of the page's own time, from 0 to 1. Now and then they brighten in one slow swell that rises and falls like a breath,
 * and never faster than `steepest` a second. With motion off there is none.
 */
export function cloudGlow(seconds: number, storm: number, moving: boolean): number {
  const { every, chance: often, long, least } = data.glow;
  if (!moving || storm <= 0) return 0;
  const n = Math.floor(seconds / every), at = seconds - n * every - chance(n + 0.5) * (every - long);
  if (chance(n) >= often || at <= 0 || at >= long) return 0;
  return storm * (least + (1 - least) * chance(n + 0.25)) * (0.5 - 0.5 * Math.cos((2 * Math.PI * at) / long));
}

/** The steepest that the glow may ever change, in shares of its most for each second. */
export const STEEPEST: number = data.glow.steepest;

/** The weather that the page's address asks to look at, as `weather=rain`, or null. It is only a look: the day keeps its own. */
export function weatherAsked(query: string): Weather | null { const asked = new URLSearchParams(query).get('weather') ?? ''; return KINDS.includes(asked) ? (asked as Weather) : null; }

/** The day whose sky is drawn: the day itself, or one that has the weather asked for at every hour. */
export const skyOf = (day: SkyDay, asked: Weather | null): SkyDay => (asked ? { weather: asked, stormFrom: -99, stormTo: 99 } : day);
