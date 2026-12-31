import { TUNABLES as T } from '../tunables.ts';
import { dayOfWeek } from './context.ts';
import { levelOf } from './levels.ts';
import { clamp, sum } from './rng.ts';
import type { BalanceSwitches, CardId, FairState, LevelNumbers, Policy, ThemeCard } from './types.ts';

const TH = T.themes;

/** What decides which numbers a card has: the calendar rule of Addendum 13, and the level. `DayInputs` is one of these, and a level left out is standard. */
export interface CardRules { balance: Pick<BalanceSwitches, 'calendar'>; level?: LevelNumbers }
/** The same for a fair. */
export const cardRules = (state: Pick<FairState, 'balance' | 'level' | 'levelOnly'>): CardRules => ({ balance: state.balance, level: levelOf(state) });

/** How far the calendar rule reaches: 0 with the rule off, and on hard, where every card is as it was before Addendum 13. */
const reach = (rules?: CardRules): number => (rules?.balance.calendar ? rules.level?.themes ?? 1 : 0);
/** Every card with the numbers of the calendar rule in the place of its older ones. */
const NOW = Object.fromEntries(Object.entries(TH.cards).map(([id, card]) => [id, { ...card, ...TH.now.cards[id as CardId] }])) as Record<CardId, ThemeCard>;
const between = (a: number, b: number, k: number): number => a + k * (b - a);

/** A card. Without rules it has the numbers it had before Addendum 13, as in every older table. A game asks with `cardRules(state)`. */
export function cardOf(id: CardId, rules?: CardRules): ThemeCard {
  const k = reach(rules), a: ThemeCard = TH.cards[id], b = NOW[id];
  if (k === 0 || k === 1) return k ? b : a;
  const P = T.promotions, old = { more: P.freeMorningNew, free: P.freeMorningEligible };
  return {
    ...a, cost: between(a.cost, b.cost, k), lift: a.lift.map((x, s) => between(x, b.lift[s]!, k)), pays: a.pays.map((x, s) => between(x, b.pays[s]!, k)),
    ...(a.bring && b.bring ? { bring: { ...a.bring, per: between(a.bring.per, b.bring.per, k) } } : {}),
    ...(b.morning ? { morning: { more: between(old.more, b.morning.more, k), free: between(old.free, b.morning.free, k) } } : {}),
  };
}

export interface TodaysTheme {
  card: ThemeCard;
  /** Share of a first use's draw and goodwill: 1, then less each repeat. */
  fresh: number;
  goodwill: number;
  /** Under the calendar rule, how many of its extra guests come, as a share of the day's own guests. 1 on Monday to Thursday with six themed days or fewer, and always without the rule. */
  pull: number;
}

/** How many times the same card has already been used by this day. */
const usedBefore = (p: Policy, day: number): number => p.calendar.slice(0, day).filter((c) => c === p.calendar[day]).length;

/** The theme on a day, or null. */
export function themeFor(p: Policy, day: number, rules?: CardRules): TodaysTheme | null {
  const id = p.calendar[day];
  if (!id) return null;
  const fresh = TH.repeat ** usedBefore(p, day), card = cardOf(id, rules);
  // Past a season total, guests take the kindness for granted.
  const all = sum(p.calendar.map((c, d) => (c ? cardOf(c, rules).goodwill * TH.repeat ** usedBefore(p, d) : 0)));
  // The guests a card brings come for the card. There are as many of them on a Saturday as on a Tuesday, and a Saturday has a bigger crowd of its own.
  const days = p.calendar.filter((c) => c !== null).length, pull = Math.min(1, TH.now.freshDays / days) ** TH.now.fade / T.demand.dayOfWeek[dayOfWeek(day)]!;
  return { card, fresh, goodwill: card.goodwill * fresh * Math.min(1, TH.goodwillCap / Math.max(all, 1e-9)), pull: between(1, pull, reach(rules)) };
}

/** Kids Day only works with something small children can ride. 1 is today's lineup. */
export const kidsScale = (choice: number): number => clamp((choice - TH.kidsFrom) / (1 - TH.kidsFrom), 0, TH.kidsMost);

/** Visits a card adds on a day by segment, as a share of that segment's normal draw. Companions come on top. `choice` is the small-child ride index. */
export function themeLift(theme: TodaysTheme, choice: number): number[] {
  const k = theme.fresh * theme.pull * (theme.card.needsKiddieRides ? kidsScale(choice) : 1);
  return theme.card.lift.map((x) => x * k);
}

/** Visits that free entry in the morning adds, as a share of the day's normal draw. Under the calendar rule they thin like those of every other card: when the card is used again, on a big day, with many themed days and when the lots fill. */
export function morningLift(theme: TodaysTheme, room: number, rules?: CardRules): number {
  if (!theme.card.freeMorning) return 0;
  const more = theme.card.morning?.more ?? T.promotions.freeMorningNew;
  return more * between(1, theme.fresh * theme.pull * room, reach(rules));
}
/** Share of the guests who come in the free hours that are let in free. */
export const morningFree = (card: ThemeCard): number => card.morning?.free ?? T.promotions.freeMorningEligible;

/**
 * Share of each day's normal draw that moves to the discount days of the season. Worked out from the calendar alone,
 * before any weather, so the order of play does not matter. `room` is the share of a draw that day has space for.
 */
export function shiftedVisits(p: Policy, weights: readonly number[], choice: number, room: (day: number) => number, rules?: CardRules): number[] {
  const out = weights.map(() => 0);
  weights.forEach((w, d) => {
    const theme = themeFor(p, d, rules);
    if (!theme || !theme.card.discount) return;
    const lift = themeLift(theme, choice), b = theme.card.bring;
    const companions = b ? lift[b.from]! * T.segments.share[b.from as 0] * b.per : 0;
    const extra = w * room(d) * (sum(lift.map((x, s) => x * T.segments.share[s]!)) + companions + morningLift(theme, 1, rules));
    const others = sum(weights) - w;
    weights.forEach((_, j) => { if (j !== d) out[j]! += (TH.shifted * extra) / others; });
  });
  return out;
}
