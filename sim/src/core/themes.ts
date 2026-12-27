import { TUNABLES as T } from '../tunables.ts';
import { clamp, sum } from './rng.ts';
import type { CardId, Policy, ThemeCard } from './types.ts';

const TH = T.themes;

export const cardOf = (id: CardId): ThemeCard => TH.cards[id];

export interface TodaysTheme { card: ThemeCard; /** Share of a first use's draw and goodwill: 1, then less each repeat. */ fresh: number; goodwill: number }

/** How many times the same card has already been used by this day. */
const usedBefore = (p: Policy, day: number): number => p.calendar.slice(0, day).filter((c) => c === p.calendar[day]).length;

/** The theme on a day, or null. */
export function themeFor(p: Policy, day: number): TodaysTheme | null {
  const id = p.calendar[day];
  if (!id) return null;
  const fresh = TH.repeat ** usedBefore(p, day);
  // Past a season total, guests take the kindness for granted.
  const all = sum(p.calendar.map((c, d) => (c ? cardOf(c).goodwill * TH.repeat ** usedBefore(p, d) : 0)));
  return { card: cardOf(id), fresh, goodwill: cardOf(id).goodwill * fresh * Math.min(1, TH.goodwillCap / Math.max(all, 1e-9)) };
}

/** Kids Day only works with something small children can ride. 1 is today's lineup. */
export const kidsScale = (choice: number): number => clamp((choice - TH.kidsFrom) / (1 - TH.kidsFrom), 0, TH.kidsMost);

/** Visits a card adds on a day by segment, as a share of that segment's normal draw. Companions come on top. `choice` is the small-child ride index. */
export function themeLift(theme: TodaysTheme, choice: number): number[] {
  const k = theme.fresh * (theme.card.needsKiddieRides ? kidsScale(choice) : 1);
  return theme.card.lift.map((x) => x * k);
}

/**
 * Share of each day's normal draw that moves to the discount days of the season. Worked out from the calendar alone,
 * before any weather, so the order of play does not matter. `room` is the share of a draw that day has space for.
 */
export function shiftedVisits(p: Policy, weights: readonly number[], choice: number, room: (day: number) => number): number[] {
  const out = weights.map(() => 0);
  weights.forEach((w, d) => {
    const theme = themeFor(p, d);
    if (!theme || !theme.card.discount) return;
    const lift = themeLift(theme, choice), b = theme.card.bring;
    const companions = b ? lift[b.from]! * T.segments.share[b.from as 0] * b.per : 0;
    const extra = w * room(d) * (sum(lift.map((x, s) => x * T.segments.share[s]!)) + companions + (theme.card.freeMorning ? T.promotions.freeMorningNew : 0));
    const others = sum(weights) - w;
    weights.forEach((_, j) => { if (j !== d) out[j]! += (TH.shifted * extra) / others; });
  });
  return out;
}
