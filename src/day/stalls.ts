import { gameStalls, stallHour, stallSeason } from '@sim/core/games.ts';
import type { DayResult, FairState, GameKind, GameStall, StallBooks, StallHourState, StallSeason } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { stallName } from '../grounds/games.ts';
import map from '../grounds/map.json';
import { LOTS } from './stand-lots.ts';
import data from './stands.json';

// What the simulation has on one game stall. It counts plays at every stall by the hour, and the page takes them from there: the hour, the day and the season so far
// are sums of the same hours, so the stalls always add up to the fair's line for the games. Which stalls a fair has comes from the carnival that it hired.

/** Who a game stall is. Nothing of it changes during a season. */
export interface StallInfo {
  /** The simulation's name for it, the ride area and its place in the count there. */
  id: string;
  /** What it is called. Where the fair has the same game twice, the ride area and the lot are part of it. */
  name: string;
  kind: GameKind;
  /** The ride area in words, the number on the card of its lot, and the simulation's zone. */
  place: string; lot: number; zone: number;
  /** Dollars a play, and how many can play at once. */
  price: number; places: number;
  /** The foot traffic past it, 1 for a usual stall. */
  traffic: number;
}

/** The books of a stall for some time, with the plays that were wanted while it was full: those that were lost and those that went on to another stall. `cameOver` are those of its plays that came from a full one. */
export type StallMoney = StallBooks & { lost: number; wentOn: number; cameOver: number };
/** The books of a stall for the last hour played, for the day and for the season so far. */
export interface StallSums { hour: StallMoney; today: StallMoney; season: StallMoney }

/** One game stall as the player may know it at this moment. */
export interface StallNow extends StallInfo, StallSums {
  /** How the last hour played stood, or null before the first one. */
  state: StallHourState | null;
}

/** A game stall with its books of a whole season. */
export type SeasonStall = StallInfo & StallSeason;

const LINES = ['plays', 'sales', 'prizes', 'crew', 'fairShare', 'keeps', 'lost', 'wentOn', 'cameOver'] as const;
const moneyOf = (of: (line: (typeof LINES)[number]) => number): StallMoney => Object.fromEntries(LINES.map((k) => [k, of(k)])) as unknown as StallMoney;
const NONE = moneyOf(() => 0);

/** Every place for a stall in the order of the map. The cards on the lots count on from those of the food stands. */
const PLACES = T.games.areas.flatMap(({ id, stalls }) => stalls.map((_, i) => `${id}-${i + 1}`)), FOOD_LOTS = LOTS.filter((l) => l.index !== null).length;

/** The game stalls that this fair's carnival has brought, in the simulation's order. */
export function stallsIn(opening: Pick<FairState, 'rides'>): StallInfo[] {
  const here = gameStalls(opening), called = (s: GameStall): string => stallName(s.kind, map.signs.games);
  return here.map((s): StallInfo => {
    const { price, places } = T.games.kinds[s.kind], place = map.rideAreas.find((a) => a.id === s.area)!.name, lot = FOOD_LOTS + PLACES.indexOf(s.id) + 1, twice = here.some((o) => o !== s && called(o) === called(s));
    return { id: s.id, name: twice ? data.labels.twice.replace('{name}', called(s)).replace('{place}', place).replace('{lot}', String(lot)) : called(s), kind: s.kind, place, lot, zone: s.zone, price, places, traffic: s.traffic };
  });
}

/** What a day so far tells of the game stalls: the whole days before it, and its books at the end of the last hour played. */
export interface StallSource { opening: FairState; days: readonly DayResult[]; books: DayResult | null; hours: number }

/**
 * The game stalls as they are after the last hour played. None under rules without books for them. The day's books are asked and not the day itself, since they
 * know when the carnival stayed shut.
 */
export function stallsNow({ opening, days, books, hours }: StallSource): StallNow[] {
  if (!opening.balance.games) return [];
  const season = stallSeason(books ? [...days, books] : days);
  return stallsIn(opening).map((s): StallNow => {
    const today = books?.games?.find((g) => g.id === s.id), all = season.find((g) => g.id === s.id), last = today && hours > 0 ? stallHour(today, hours - 1) : null, take = (of: StallMoney | null | undefined): StallMoney => (of ? moneyOf((k) => of[k]) : NONE);
    return { ...s, hour: take(last), today: take(today), season: take(all), state: last?.state ?? null };
  });
}

/** The books of a stall part of the way through the hour, as those of a food stand count: as much of the hour as has gone by. */
export function easeStall({ hour, today, season }: StallSums, share: number): StallSums {
  const less = (m: StallMoney): StallMoney => moneyOf((k) => m[k] - hour[k] * (1 - share));
  return { hour: moneyOf((k) => hour[k] * share), today: less(today), season: less(season) };
}

/** The game stalls with their books of a season that has been played. */
export const seasonStalls = (opening: Pick<FairState, 'rides'>, games: readonly StallSeason[] = []): SeasonStall[] => stallsIn(opening).flatMap((s) => { const books = games.find((g) => g.id === s.id); return books ? [{ ...books, ...s }] : []; });

/** The books of many stalls added up, line by line. */
export const stallTotal = (all: readonly StallMoney[]): StallMoney => moneyOf((k) => all.reduce((sum, m) => sum + m[k], 0));

/** The columns of the books of the game stalls on the grounds, by what a stall has there. */
export const STALL_COLUMNS = {
  name: (s: StallNow) => s.name, plays: (s: StallNow) => s.today.plays, today: (s: StallNow) => s.today.sales, dayShare: (s: StallNow) => s.today.fairShare,
  season: (s: StallNow) => s.season.sales, share: (s: StallNow) => s.season.fairShare, keeps: (s: StallNow) => s.season.keeps,
};
/** A column that those books can be sorted by. */
export type StallColumn = keyof typeof STALL_COLUMNS;
