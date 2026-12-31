/**
 * Addendum 14: the game stalls of the midway and their books. The carnival runs them. Acts only with `balance.games` on.
 *
 * A stall takes plays and money and nothing more. Nothing here changes a guest, a ride, a food stand, the score or the evening.
 */
import { TUNABLES as T } from '../tunables.ts';
import { sum } from './rng.ts';
import type { DayState } from './day.ts';
import type { DayResult, FairState, GameKind, GameStall, StallBooks, StallDay, StallHourState, StallSeason, Weather } from './types.ts';

const G = T.games, S = T.segments.names.length;
export const GAME_KINDS = Object.keys(G.kinds) as GameKind[];
/** The most plays a kind of stall can take in an hour. */
export const mostPlays = (kind: GameKind): number => (G.kinds[kind].places * 60) / G.kinds[kind].minutes;

/**
 * The game stalls of a fair. The carnival brings as large a share of the full list of each ride area as its rides are of the biggest carnival's,
 * rounded, and at least one. It fills each list from the front, so stall 2 of an area is the same kind at every fair that has one.
 */
export function gameStalls(state: Pick<FairState, 'rides'>): GameStall[] {
  const size = Math.min(1, state.rides.length / T.rides.contracts.at(-1)!.rides);
  return G.areas.flatMap(({ id, zone, stalls }) => stalls.slice(0, Math.max(1, Math.round(size * stalls.length))).map((kind, i): GameStall => ({ id: `${id}-${i + 1}`, kind, area: id, number: i + 1, zone })));
}

/** By zone and segment, the pulls of all of today's stalls together. */
const FULL = T.zones.names.map((_, z) => T.segments.names.map((_, s) => sum(G.areas.filter((a) => a.zone === z).flatMap((a) => a.stalls.map((k) => G.kinds[k].pull[s as 0])))));

/** What has happened at the stalls so far today, by [stall][hour]. Hours still to come are shut. */
export interface GamesNow { stalls: GameStall[]; plays: number[][]; lost: number[][]; state: StallHourState[][] }
export const openStalls = (stalls: GameStall[]): GamesNow => {
  const rows = <X>(x: X): X[][] => stalls.map(() => Array<X>(T.calendar.hours).fill(x));
  return { stalls, plays: rows(0), lost: rows(0), state: rows<StallHourState>('shut') };
};

/**
 * Plays one hour at every stall. `guests` is who is in each zone and able to play, by [segment][zone], and `mood` is one factor for all of it.
 * With fewer stalls than today's fair has, guests pass fewer and play less: a stall gets its pull out of that of today's full set.
 */
export function playStalls(now: GamesNow, hour: number, guests: readonly (readonly number[])[], closed: readonly boolean[], storm: boolean, weather: Weather, mood: number): void {
  const wish = G.byHour[hour as 0] * G.byWeather[weather] * mood;
  now.stalls.forEach(({ kind, zone }, i) => {
    if (closed[zone]) return;
    if (storm) { now.state[i]![hour] = 'storm'; return; }
    let want = 0;
    for (let s = 0; s < S; s++) want += (guests[s]![zone]! * G.rate[s as 0] * wish * G.kinds[kind].pull[s as 0]) / FULL[zone]![s]!;
    const most = mostPlays(kind);
    now.plays[i]![hour] = Math.min(want, most);
    now.lost[i]![hour] = Math.max(0, want - most);
    now.state[i]![hour] = want >= most ? 'full' : 'open';
  });
}

/** The books for a number of plays and of hours with the crew there. */
function booksOf(kind: GameKind, plays: number, staffed: number): StallBooks {
  const K = G.kinds[kind], sales = plays * K.price, prizes = sales * K.prizes, crew = staffed * K.crew * T.staff.wage, fairShare = sales * T.midway.fairShare;
  return { plays, sales, prizes, crew, fairShare, keeps: sales - prizes - crew - fairShare };
}

/** The books of every stall for the hours in `now`. */
export const stallDays = (now: GamesNow): StallDay[] => now.stalls.map((stall, i) => {
  const plays = now.plays[i]!, lost = now.lost[i]!, state = now.state[i]!, hours = (...of: StallHourState[]) => state.filter((x) => of.includes(x)).length;
  return { ...stall, ...booksOf(stall.kind, sum(plays), hours('open', 'full', 'storm')), lost: sum(lost), openHours: hours('open', 'full'), fullHours: hours('full'), byHour: { plays: [...plays], lost: [...lost], state: [...state] } };
});
/** The books of every stall for the hours played so far of a day in progress. Empty with the rule off. */
export const stallsSoFar = (day: DayState): StallDay[] => (day.now.games ? stallDays(day.now.games) : []);

/** The books of one hour of a stall's day. Hour 0 is 9:00. */
export function stallHour(stall: StallDay, hour: number): StallBooks & { lost: number; state: StallHourState } {
  const state = stall.byHour.state[hour] ?? 'shut';
  return { ...booksOf(stall.kind, stall.byHour.plays[hour] ?? 0, state === 'shut' ? 0 : 1), lost: stall.byHour.lost[hour] ?? 0, state };
}

/** The books of every stall over a number of days of one season. Hand it the days so far to read a season that is still going on. */
export function stallSeason(days: readonly Pick<DayResult, 'games'>[]): StallSeason[] {
  return (days[0]?.games ?? []).map(({ byHour: _, ...first }, i) => {
    const all = (f: (d: StallDay) => number) => sum(days.map((d) => f(d.games![i]!)));
    return {
      ...first, plays: all((d) => d.plays), sales: all((d) => d.sales), prizes: all((d) => d.prizes), crew: all((d) => d.crew), fairShare: all((d) => d.fairShare), keeps: all((d) => d.keeps),
      lost: all((d) => d.lost), openHours: all((d) => d.openHours), fullHours: all((d) => d.fullHours),
    };
  });
}

/** What the fair earns from the stalls. */
export const gamesShare = (stalls: readonly StallBooks[]): number => sum(stalls.map((x) => x.fairShare));
/** The same stalls on a day on which the carnival did not open. */
export const stayShut = (stalls: readonly StallDay[]): StallDay[] => stallDays(openStalls(stalls.map(({ id, kind, area, number, zone }) => ({ id, kind, area, number, zone }))));
