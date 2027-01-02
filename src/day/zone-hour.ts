import type { DayState } from '@sim/core/day.ts';
import { gamesShare } from '@sim/core/games.ts';
import { shadeRelief } from '@sim/core/shade.ts';
import type { DayResult } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { dayIncome } from '../day-report.ts';
import { FOOD_LINE_LABELS, OTHER_LINE_LABELS, RIDE_LINE_LABELS } from '../labels.ts';
import type { Mood, Reading, WaitLine } from './readings.ts';
import { DAY } from './settings.ts';
import data from './zones.json';

// The numbers of each zone for an hour, for the panel that opens with a tap. The simulation keeps some of them by zone and the rest for the whole fair. Where it keeps
// only a total, that is shared out among the zones by the very weights the simulation used for it, so that the zones always add up to the hour panel.

/** Something that makes a zone less pleasant: what it is, how much of it there is as a share of one, and the points it takes off, by the simulation's own rule. */
export interface Hurt { kind: 'crowding' | 'litter' | 'heat' | 'rain' | 'storm'; share: number; points: number }

/** One zone in one hour. */
export interface ZoneHour {
  guests: number;
  /** The longest line in it, or null when there is none worth a word. */
  line: WaitLine | null;
  /** Dollars the fair took in it this hour. */
  money: number;
  comfort: 'good' | 'fair' | 'poor' | 'closed';
  /** What hurts its comfort, worst first. */
  hurts: Hurt[];
  /** Its mood from 18:00, and null before that. */
  mood: Mood | null;
}

const Z = T.zones.comfort.length, sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const only = (...zones: readonly number[]): number[] => Array.from({ length: Z }, (_, z) => zones.filter((q) => q === z).length);

/** The cooling stations of a day by the simulation's own rule: how many the plan sets in each zone, and whether they run, which is on a hot day, or every day when the plan says so. */
export const stationsOf = ({ policy: p, ctx }: Pick<DayState['inputs'], 'policy' | 'ctx'>): { set: readonly number[]; run: boolean } => ({ set: p.cooling, run: !p.coolingHotDaysOnly || ctx.weather === 'hot' });

/** The share of the heat that the cooling stations of a zone take away for a crowd, by the simulation's own rule. */
function cooledIn({ inputs, now }: DayState, z: number, guests: number): number {
  const { site, balance } = inputs, { set, run } = stationsOf(inputs), n = (run ? set[z]! : 0) + now.coolRooms[z]! + (site.extras ? site.extras.stations[z]! : 0);
  return n <= 0 ? 0 : T.cooling.maxRelief * Math.min(1, (n * (balance.coolingCapacity ? T.balance.cooling.guestsPerStation : T.cooling.guestsPerStation)) / Math.max(1, guests));
}

/** How much of the food sold this hour was sold in each zone: outdoor food outdoors and hall food in the halls, by how many are awake there and how much food calls to them. */
function foodShares(before: DayState, after: DayState, guests: readonly number[], resting: readonly number[]): number[] {
  const out = Array<number>(Z).fill(0), hot = after.inputs.ctx.weather === 'hot';
  for (const side of [0, 1]) for (const c of [0, 1, 2]) {
    const sold = after.now.food[side]![c]! - before.now.food[side]![c]!, zones = side ? [4, 5] : [0, 1, 2, 3];
    const want = zones.map((z) => (guests[z]! - resting[z]! * (1 - T.shade.restSpend)) * T.zones.foodAppeal[z]! * (c === 0 && hot ? 1 - T.cooling.drinkLoss * (cooledIn(after, z, guests[z]!) / T.cooling.maxRelief) : 1)), all = sum(want);
    zones.forEach((z, i) => { out[z]! += all > 0 ? (sold * want[i]!) / all : sold / zones.length; });
  }
  return out;
}

/** The fair's share of what the game stalls of each zone took during an hour. */
const stallShares = ({ before, after }: { before: DayResult | null; after: DayResult }): number[] => Array.from({ length: Z }, (_, z) => { const till = (books: DayResult | null): number => gamesShare((books?.games ?? []).filter((g) => g.zone === z)); return till(after) - till(before); });

/** What the fair took in each zone during an hour, in dollars. The books are those at the end of the hour before and of this one. */
export function moneyIn(before: DayState, after: DayState, crowd: HourCrowd, books: { before: DayResult | null; after: DayResult }): number[] {
  const guests = crowd.zones.map(sum), resting = guests.map((n, z) => n * crowd.resting[z]!), now = dayIncome(books.after), was = books.before && dayIncome(books.before), food = foodShares(before, after, guests, resting), gate = only(0);
  // In the order of the day's income: gate, parking, food, rides, concerts, rain gear, the fair's own stands, the chairlift, the dairy counter and the game stalls, whose zones the simulation tells itself.
  const by = [gate, gate, food, only(2), only(5), guests, food, only(...T.chairlift.stations), only(4), stallShares(books)], out = Array<number>(Z).fill(0);
  now.forEach((line, i) => {
    const took = line.amount - (was ? was[i]!.amount : 0), share = by[i] ?? guests, all = sum(share), part = all > 0 ? share : guests, whole = all > 0 ? all : sum(guests);
    part.forEach((n, z) => { out[z]! += whole > 0 ? (took * n) / whole : z ? 0 : took; });
  });
  return out;
}

/** The longest line of each zone, from the waits of the hour. */
function linesOf({ waits }: HourCrowd): (WaitLine | null)[] {
  return Array.from({ length: Z }, (_, z): WaitLine | null => {
    const side = z > 3 ? 1 : 0, all: WaitLine[] = waits.food[side]!.map((minutes, c) => ({ label: FOOD_LINE_LABELS[side]![c]!, minutes, food: true }));
    data.rides.forEach((zones, k) => { if (zones.includes(z)) all.push({ label: RIDE_LINE_LABELS[k]!, minutes: waits.rides[k]! }); });
    if (z === 0) all.push({ label: OTHER_LINE_LABELS.gate, minutes: waits.gate });
    if ((T.chairlift.stations as readonly number[]).includes(z)) all.push({ label: OTHER_LINE_LABELS.chairlift, minutes: waits.lift });
    all.push({ label: OTHER_LINE_LABELS.restrooms, minutes: waits.restrooms[z]! });
    const longest = all.reduce((a, b) => (b.minutes > a.minutes ? b : a));
    return longest.minutes >= DAY.lines.shortest ? longest : null;
  });
}

const points = (x: number, [slope, cap]: readonly [number, number] | readonly number[]): number => Math.min(cap!, Math.max(0, x * slope!));

/** What hurts a zone's comfort. Crowding, litter and heat take the points that the simulation takes from the day's satisfaction for them. Rain has none there, so it is only named. */
function hurtsIn(after: DayState, crowd: HourCrowd, z: number, guests: number): Hurt[] {
  const { inputs: { ctx, comfort, site }, now } = after, Q = T.satisfaction, resting = crowd.resting[z]!, full = (guests * (1 - resting)) / comfort[z]!, litter = now.litter[z]!, out: Hurt[] = [], C = data.comfort, shade = site.grounds?.shade;
  if (full >= C.crowdNear) out.push({ kind: 'crowding', share: full, points: points(full - 1, Q.crowding) });
  if (litter >= C.litterShown) out.push({ kind: 'litter', share: litter, points: points(litter, Q.litter) });
  if (ctx.weather === 'hot') { const cooled = cooledIn(after, z, guests), left = 1 - cooled - (shade && z < 4 ? resting * shadeRelief(shade, z, cooled) : 0); if (left >= C.heatShown) out.push({ kind: 'heat', share: left, points: Math.min(Q.heat[1]!, Q.heat[0]! * left) }); }
  if (z < 4 && crowd.sky === 'rain') out.push({ kind: crowd.storm ? 'storm' : 'rain', share: crowd.storm ? 0.6 : T.weather.indoorShift[ctx.weather], points: 0 });
  return out.sort((a, b) => b.points - a.points);
}

/** The numbers of every zone for the last hour played. */
export function zonesIn(before: DayState, after: DayState, crowd: HourCrowd, reading: Reading, books: { before: DayResult | null; after: DayResult }): ZoneHour[] {
  const money = moneyIn(before, after, crowd, books), lines = linesOf(crowd);
  return crowd.zones.map((row, z): ZoneHour => {
    const guests = sum(row), closed = crowd.closed[z]!, hurts = closed ? [] : hurtsIn(after, crowd, z, guests), lost = sum(hurts.map((h) => h.points)), wet = hurts.some((h) => h.kind === 'rain' || h.kind === 'storm');
    // Nobody calls it good out in the rain, whatever else is right.
    const comfort = closed ? 'closed' : lost < data.comfort.good && !wet ? 'good' : lost < data.comfort.fair ? 'fair' : 'poor';
    return { guests, line: closed ? null : lines[z]!, money: money[z]!, comfort, hurts, mood: reading.moods?.[z] ?? null };
  });
}

/** The numbers part of the way from one hour to the next, as the hour panel shows its own: guests on their way from the hour before, and as much of the hour's money as the hour has gone. */
export const easeZone = (was: ZoneHour | undefined, now: ZoneHour, share: number): ZoneHour => ({ ...now, guests: (was?.guests ?? 0) + (now.guests - (was?.guests ?? 0)) * share, money: now.money * share });
