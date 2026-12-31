import { houseRules } from '@sim/core/balance.ts';
import { vendorMoods } from '@sim/core/mood.ts';
import { ownStandCount } from '@sim/core/site.ts';
import type { DayResult, FairState, FaultBoard, LotKind, MoodCause, Policy, VendorMood } from '@sim/core/types.ts';
import { TIERS, rateFor, settle, side } from '@sim/core/vendors.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { FOOD_LINE_LABELS } from '../labels.ts';
import { standFor, standsInZones } from './fault-places.ts';
import { paceOf, termsOf } from './stand-books.ts';
import type { StandSold, StandTerms } from './stand-books.ts';
import { placeStands } from './stand-lots.ts';
import type { StandLot, StandLots } from './stand-lots.ts';
import data from './stands.json';

// What the simulation has on one food stand. It counts food by the hour for all stands of a kind on one side of the hall doors, and has one rule that splits such a total
// over the stands. The same rule splits each hour here, so the stands always add up to what the fair sold, and at the end to the books of the season.
// The mood belongs to whole days. Which lot a stand has and what it is called comes from stand-lots.ts.

/** Who a stand is. Nothing of it changes during a season. */
export interface StandInfo {
  id: number;
  /** What it is called, the words on its sign, and what it sells. */
  name: string; sign: string; food: string;
  /** Where it stands, or null when the map has no lot for it. */
  at: StandLot | null;
  /** 0 for pop-ups up to 3 for signature stands. */
  grade: number;
  lot: LotKind;
  /** 0 outdoors and 1 in the halls, then drinks, meals or snacks, and both in words. */
  side: number; category: number; kind: string;
  /** The fair's share of what it sells, and what that would be at the usual rate. */
  rate: number; usual: number;
  /** What it owes and needs for the whole season. */
  terms: StandTerms;
}

/** Dollars that a stand sold, what the fair kept of them, and what deal portions cost the stand on top, where that is counted. */
export type StandMoney = StandSold;
/** The money of a stand for the last hour played, for the day and for the season so far. */
export interface StandSums { hour: StandMoney; today: StandMoney; season: StandMoney }

/** Something that weighs on the mood of a stand, with the points it takes away on its own. */
export interface StandCause { cause: MoodCause | 'broken'; points: number }

/** One stand as the player may know it at this moment. */
export interface StandNow extends StandInfo, StandSums {
  /** Minutes in line, for all stands of its kind. Null before the first hour. */
  line: number | null;
  /** From 0 to 100, or null until a day has been played. */
  mood: number | null;
  /** Largest first, without those too small for a point. */
  causes: StandCause[];
  /** The days on whose mornings it was found broken into. */
  found: number[];
  /** The whole season as the days so far point to, or null until a day has been played. */
  pace: StandMoney | null;
  /** True while the To fix list names it as shut. */
  listed: boolean;
}

/** Every food stand at one moment, with what is only known of all of them. */
export interface StandBook {
  stands: StandNow[];
  /** The fair's own stands, which the simulation counts together. */
  own: { count: number; today: number };
  /** Stands that are shut on the list of opening week, and those of them that wait for a crew after a health check. Only what has turned up. */
  shut: number; checks: number;
  storm: boolean;
  /** The last day that the moods count, or null while there is none. */
  moodDay: number | null;
}

/** What a day so far tells of the stands. */
export interface StandSource {
  opening: FairState; policy: Policy;
  /** The days before this one. The nights after them have been told by now. */
  days: readonly DayResult[];
  /** The day's books at the end of the last hour played and of the one before, without anything of the night to come. */
  books: DayResult | null; was: DayResult | null;
  crowd: HourCrowd | null;
  /** True once the clock has come to the end of the day. The last hour is played as it begins, and until it has gone by nobody has added up the day. */
  over: boolean;
  board: FaultBoard | null;
  /** Where the stands are, when that has been worked out already. */
  lots?: StandLots;
}

/** Every food stand of a fair, in the simulation's order, with its name and its lot. */
export function standsIn(opening: FairState, policy: Policy, { stands }: StandLots = placeStands(opening)): StandInfo[] {
  const p = houseRules(opening, policy), usual = { ...p, commission: T.vendors.defaultCommission, primeOffset: T.vendors.primeOffset };
  return opening.vendors.map((v, i) => {
    const { name, sign, food, lot } = stands[i]!;
    return {
      id: v.id, name, sign, food, at: lot, grade: TIERS.indexOf(v.tier), lot: v.lot, side: side(v), category: v.category, kind: FOOD_LINE_LABELS[side(v)]![v.category]!,
      rate: rateFor(v, p), usual: rateFor(v, usual), terms: termsOf(v, p),
    };
  });
}

/** What weighs on a stand, largest first: the causes the simulation names and the nights it was broken into. */
export function causesOf({ causes, broken = 0 }: VendorMood): StandCause[] {
  return [...causes, { cause: 'broken' as const, points: broken }].filter((c) => c.points >= data.least).sort((a, b) => b.points - a.points);
}

/** The stands as they are after the last hour played. */
export function standBook({ opening, policy, days, books, was, crowd, over, board, lots = placeStands(opening) }: StandSource): StandBook {
  // A night is known from the morning after it. The books of today never have one, and this makes sure of it.
  const told = (d: DayResult): DayResult => { const { overnight: _, ...rest } = d; return rest; }, now = books && told(books);
  const sums = (list: readonly DayResult[]): StandMoney[] => settle(opening, policy, [...list]).map((s) => ({ sales: s.gross, share: s.commission, deals: s.dealCost }));
  const season = sums(now ? [...days, now] : days), today = sums(now ? [now] : []), before = sums(was ? [told(was)] : []);
  const judged = over && now ? [...days, now] : days, moods = judged.length > 0 ? vendorMoods(opening, policy, judged) : null, pace = paceOf(opening, policy, judged);
  const open = board?.faults.filter((f) => (f.kind === 'late' || f.kind === 'check') && f.state !== 'done') ?? [], zones = standsInZones(lots), listed = new Set(open.map((f) => standFor(f, zones)?.id));
  return {
    stands: standsIn(opening, policy, lots).map((s, i): StandNow => ({
      ...s, season: season[i]!, today: today[i]!, hour: { sales: today[i]!.sales - before[i]!.sales, share: today[i]!.share - before[i]!.share, deals: today[i]!.deals! - before[i]!.deals! },
      line: crowd ? crowd.waits.food[s.side]![s.category]! : null, mood: moods?.[i]!.mood ?? null, causes: moods ? causesOf(moods[i]!) : [],
      found: days.filter((d) => d.overnight?.finds.some((f) => f.kind === 'stand' && f.stand === s.id)).map((d) => d.day + 1),
      pace: pace?.[i] ?? null, listed: listed.has(s.id),
    })),
    own: { count: ownStandCount(policy), today: now?.ownSales ?? 0 },
    shut: open.length, checks: open.filter((f) => f.kind === 'check').length, storm: crowd?.storm ?? false, moodDay: judged.at(-1)?.day ?? null,
  };
}

/** The money of a stand part of the way through the hour, as the panel of a zone counts its own: as much of the hour as has gone by. */
export function easeMoney({ hour, today, season }: StandSums, share: number): StandSums {
  const less = (m: StandMoney): StandMoney => ({ sales: m.sales - hour.sales * (1 - share), share: m.share - hour.share * (1 - share), ...(m.deals === undefined ? {} : { deals: m.deals - (hour.deals ?? 0) * (1 - share) }) });
  return { hour: { sales: hour.sales * share, share: hour.share * share }, today: less(today), season: less(season) };
}
