import type { DayState } from '@sim/core/day.ts';
import { seekShade } from '@sim/core/shade.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { waitsIn } from '../day/readings.ts';
import type { Waits } from '../day/readings.ts';

// Who is where, hour by hour. The simulation works this out inside each hour and keeps only the totals, so it is worked out again here
// from the day before and after the hour, by the simulation's own rules and numbers. Nothing here goes back into the simulation.

/** How many kinds of guest there are: families, adults, seniors and teens, in the simulation's order. */
export const KINDS = 4;
/** How many zones the simulation has. */
export const ZONES = 6;

/** The true crowd of one hour. Zones and kinds are in the simulation's order. */
export interface HourCrowd {
  /** The hour these numbers belong to, 0 is 9:00 to 10:00. */
  hour: number;
  /** Guests on the grounds by zone and then by kind. */
  zones: number[][];
  /** Guests who came in during the hour, by kind. */
  arrivals: number[];
  /** The share of the day's guests who come by the park and ride bus. */
  bus: number;
  /** Zones that nobody may visit. */
  closed: boolean[];
  /** The share of each zone's guests who rest in the shade. */
  resting: number[];
  /** How long the lines are, in minutes. */
  waits: Waits;
  /** How hungry people are against the day's middle, for drinks, meals and snacks. */
  appetite: number[];
  /** True while a storm keeps everything outdoors shut. */
  storm: boolean;
  /** True on a day whose card is Kids Day. */
  kidsDay?: boolean;
  /** What the weather does in this hour: heat that sends people to the shade, or rain, which a storm brings too. */
  sky?: 'heat' | 'rain' | null;
  /** How much people want drinks, meals and snacks, and rides, in this weather, against a fine day. */
  mood?: { food: readonly number[]; ride: number };
  /** Guests whom the weather moved in this hour: those who rest in the shade, those it sent indoors, and those who went home as a storm began. */
  moved?: { shade: number; indoors: number; left: number };
}

const NIGHT = T.calendar.nightStart;
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const shares = (rows: readonly (readonly number[])[]): number[][] => rows.map((r) => { const all = sum(r); return r.map((x) => x / all); });
const BY_DAY = shares(T.segments.zoneDay), BY_NIGHT = shares(T.segments.zoneNight);
const APPETITE = T.appetite.map((row) => sum(row) / row.length);

/** Reads who was where in the last hour played, from the day before that hour and after it. */
export function crowdIn(before: DayState, after: DayState): HourCrowd {
  const { inputs, now } = after, { ctx, site } = inputs, was = before.now, h = now.hour - 1, night = h >= NIGHT, storm = h >= ctx.stormFrom && h < ctx.stormTo, W = T.weather;
  const arrivals = now.bySegment.map((n, s) => n - was.bySegment[s]!), closed = now.shut.map((shut, z) => shut || was.closed[z]!);
  const base: HourCrowd = {
    hour: h, zones: Array.from({ length: ZONES }, () => Array<number>(KINDS).fill(0)), arrivals, bus: Math.min(1, now.access.busRiders / Math.max(1, now.access.expected)), closed, resting: Array<number>(ZONES).fill(0),
    waits: waitsIn(before, after), appetite: T.appetite.map((row, c) => row[h]! / APPETITE[c]!), storm, sky: storm || ctx.weather === 'rain' ? 'rain' : ctx.weather === 'hot' && h >= W.hotShiftHours[0]! && h < W.hotShiftHours[1]! ? 'heat' : null,
    mood: { food: W.foodMood[ctx.weather], ride: W.rideMood[ctx.weather] }, moved: { shade: 0, indoors: 0, left: 0 }, kidsDay: inputs.policy.calendar[ctx.day] === 'kids',
  };
  if (now.hourlyCrowd[h]! <= 0) return { ...base, closed: closed.map(() => true) };
  const pref = night ? BY_NIGHT : BY_DAY, crowd = [...was.crowd];
  // Guests of a zone that the player has just closed: some take the hint and go home.
  now.shut.forEach((shut, z) => { if (shut && !was.shut[z] && !was.closed[z]) for (let s = 0; s < KINDS; s++) crowd[s]! *= 1 - pref[s]![z]! * T.midday.closeLeave; });
  // The rules about teens as the day itself has them. Without their own hours the chaperone rule is the one from 18:00.
  if (inputs.teens) for (const [row, s] of [[0, 0], [1, 3]] as const) crowd[s]! *= inputs.teens.goHome[row]![h] ?? 1;
  else if (h === NIGHT && inputs.policy.chaperone) { crowd[3]! *= inputs.chaperoneStay; crowd[0]! *= 1 - T.policies.chaperoneFamilyDrop * inputs.enforced; }
  const moved = base.moved!;
  if (storm && h === ctx.stormFrom) { moved.left = sum(crowd) * W.stormLeave; for (let s = 0; s < KINDS; s++) crowd[s]! *= 1 - W.stormLeave; }
  for (let s = 0; s < KINDS; s++) crowd[s]! += arrivals[s]!;

  // Where each kind would be. The hall draws at night if there is a concert, and the barns empty once they close.
  const hall = night ? (inputs.concert.show > 0 ? 1.4 : 0.5) : 1, barns = h < T.calendar.exhibitsClose ? 1 : 0.1, zones = base.zones;
  crowd.forEach((n, s) => {
    const row = pref[s]!, norm = 1 + row[5]! * (hall - 1) + row[4]! * (barns - 1);
    row.forEach((share, z) => { zones[z]![s] = (n * share * (z === 5 ? hall : z === 4 ? barns : 1)) / norm; });
  });
  /** Moves a share of a zone's guests to other zones. */
  const move = (from: number, share: number, to: readonly (readonly [number, number])[]): void => { for (let s = 0; s < KINDS; s++) { const n = zones[from]![s]! * share; zones[from]![s]! -= n; for (const [z, part] of to) zones[z]![s]! += n * part; } };
  // Rain, storms and the heat of the day send people indoors.
  const hot = ctx.weather === 'hot', heat = hot && h >= W.hotShiftHours[0]! && h < W.hotShiftHours[1]!, inside = storm ? 0.6 : hot && !heat ? 0 : W.indoorShift[ctx.weather];
  if (inside > 0) { const part = h < T.calendar.exhibitsClose ? 0.75 : 0.15; for (let z = 0; z < 4; z++) { moved.indoors += sum(zones[z]!) * inside; move(z, inside, [[4, part], [5, 1 - part]]); } }
  // The closing show gathers people where it can be seen.
  if (now.show === 'on' && h === T.show.hour) { const [a, b] = T.show.viewing as readonly [number, number]; for (let z = 0; z < 4; z++) if (z !== a && z !== b) move(z, T.show.gather, [[a, 0.5], [b, 0.5]]); }
  // Guests of closed zones spread over the open ones.
  const all = zones.map(sum), open = sum(all.filter((_, z) => !closed[z]));
  if (closed.some(Boolean) && open > 0) {
    const part = all.map((n, z) => [z, closed[z] ? 0 : n / open] as const).filter(([, p]) => p > 0);
    closed.forEach((shut, z) => { if (shut) move(z, 1, part); });
  }
  const shade = site.grounds?.shade;
  if (shade && heat && !storm) {
    const start = zones.map(sum), spread = [...start], rest = seekShade({ value: shade.value, places: shade.places.map((n, z) => (closed[z] ? 0 : n)) }, spread);
    // Some walk to another zone's shade. The mix of kinds stays as it was in each zone.
    spread.forEach((n, z) => { if (start[z]! > 0) for (let s = 0; s < KINDS; s++) zones[z]![s]! *= n / start[z]!; base.resting[z] = n > 0 ? (rest[z] ?? 0) / n : 0; });
    moved.shade = sum(rest);
  }
  return base;
}

/** An hour with nobody on the grounds: before the gates open and after they close. */
export const nobody = (hour: number): HourCrowd => ({ hour, zones: Array.from({ length: ZONES }, () => Array<number>(KINDS).fill(0)), arrivals: [0, 0, 0, 0], bus: 0, closed: Array<boolean>(ZONES).fill(false), resting: Array<number>(ZONES).fill(0), waits: { gate: 0, food: [[0, 0, 0], [0, 0, 0]], rides: [0, 0, 0], lift: 0, restrooms: Array<number>(ZONES).fill(0) }, appetite: [1, 1, 1], storm: false });

/** Everybody in an hour. */
export const allIn = (c: HourCrowd): number => sum(c.zones.map(sum));

