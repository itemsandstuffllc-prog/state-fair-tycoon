/** Vendor mood: a daily readout of how the winter decision is shaping up, and why. It reads results and changes nothing. */
import { TUNABLES as T } from '../tunables.ts';
import { houseRules } from './balance.ts';
import { dayOfWeek } from './context.ts';
import { isDealDay } from './events.ts';
import { sum } from './rng.ts';
import { TIERS, foodMarkets, grievances, menuPrice, needsHookup, quitOdds, rateFor, settle, side } from './vendors.ts';
import type { DayResult, FairState, MoodCause, MoodWarning, Policy, SeasonMood, Vendor, VendorMood } from './types.ts';

const M = T.mood, V = T.vendors;
/** What a normal season's sales look like by day, before any weather. */
const PACE = Array.from({ length: T.calendar.seasonDays }, (_, d) => T.demand.dayOfWeek[dayOfWeek(d)]! * (d === 0 ? T.demand.openingDay : 1));
const pace = (days: readonly number[]): number => sum(days.map((d) => PACE[d]!));
const FULL = sum(PACE);

/**
 * How much more a market would have sold had every day so far been fine, at least 1. Fine days set the mark. Before the first of them,
 * the mark is the best weather seen, scaled by how that weather usually draws.
 */
function weatherLoss(days: readonly DayResult[], s: number, c: number): number {
  const W = T.weather.demand;
  const rate = (ds: readonly DayResult[]) => sum(ds.map((d) => d.food[s]![c]!)) / pace(ds.map((d) => d.day));
  const best = (['fine', 'normal', 'hot', 'rain', 'storm'] as const).find((w) => days.some((d) => d.weather === w))!;
  const all = rate(days);
  return all > 0 ? Math.max(1, (rate(days.filter((d) => d.weather === best)) * W.fine) / W[best] / all) : 1;
}

/** A vendor's chance of leaving, counting a missing hookup. */
function gone(v: Vendor, p: Policy, dealCost: number, g: ReturnType<typeof grievances>, broken = 0): number {
  const { chance } = quitOdds(v, p, dealCost, g, broken);
  return needsHookup(v.tier) && !v.hasHookup ? 1 - (1 - chance) * (1 - T.rv.noHookupLeave) : chance;
}

/**
 * Mood of every vendor after the days played so far. Each one projects its season from its own sales, then judges it with the winter
 * rule. A cause is worth the mood it would give back if it were taken away and everything else stayed. With `allCauses` off, causes
 * are worked out only for vendors who are unhappy, which is all a warning needs.
 */
export function vendorMoods(state: FairState, policy: Policy, days: readonly DayResult[], allCauses = true): VendorMood[] {
  const p = houseRules(state, policy);
  if (days.length === 0) return state.vendors.map((v) => ({ id: v.id, tier: v.tier, mood: 100, causes: [] }));
  const played = days.map((d) => d.day), done = pace(played) / FULL;
  const books = settle(state, p, [...days]), g = grievances(state, p), market = foodMarkets(state, p);
  // The same for every vendor, so worked out once.
  const fairTerms: Policy = { ...p, commission: Math.min(p.commission, V.defaultCommission), primeOffset: Math.min(p.primeOffset, V.primeOffset) };
  const noDeals = { ...g, dealsOver: 0 }, noStands = { ...g, undercut: [0, 0, 0], undercutHall: 0 };
  const planned = [...new Set(p.dealDays)], dealt = pace(played.filter((d) => isDealDay(p, d)));
  const dealGrowth = dealt > 0 ? pace(planned) / dealt : 0;

  const sold = (ds: readonly DayResult[], s: number, c: number) => sum(ds.map((d) => d.food[s]![c]!));
  const weather = [0, 1].map((s) => [0, 1, 2].map((c) => weatherLoss(days, s, c)));
  const lines = [0, 1, 2].map((c) => { const lost = sum(days.map((d) => d.foodLost[c]!)), served = sold(days, 0, c) + sold(days, 1, c); return served > 0 ? (served + lost) / served : 1; });

  return state.vendors.map((v, i) => {
    const { gross, dealCost, broken = 0 } = books[i]!;
    const s = side(v), c = v.category, lean = M.settle * (1 - done);
    const expected = (1 - lean) * (gross / done) + lean * Math.max(gross / done, v.trend * v.normalGross);
    const cost = dealCost * dealGrowth;
    /** Chance of leaving if sales, terms or grievances were different. */
    const odds = (sales = 1, q = p, deals = cost, gripes = g, hookup = v.hasHookup, hit = broken) =>
      gone({ ...v, hasHookup: hookup, trend: V.memory * ((expected * sales) / v.normalGross) + (1 - V.memory) * v.trend }, q, deals, gripes, hit);
    const now = odds(), hurt = broken > 0 ? { broken: 100 * (now - odds(1, p, cost, g, v.hasHookup, 0)) } : {};
    if (!allCauses && 100 * (1 - now) >= M.unhappyBelow) return { id: v.id, tier: v.tier, mood: 100 * (1 - now), causes: [], ...hurt };
    const priceNow = menuPrice(v, rateFor(v, p)), priceThen = menuPrice(v, rateFor(v, fairTerms));
    const cheap = p.ownStandPrice < 1 && s === 0 ? market.ownShare[c]! : 0;
    const without: Record<MoodCause, number> = {
      commission: odds((priceThen / priceNow) ** (1 - V.unitElasticity), fairTerms),
      dealDays: odds(1, p, 0, noDeals),
      cheapStand: odds(1 / (1 - cheap), p, cost, noStands),
      noHookup: odds(1, p, cost, g, true),
      longLines: odds(lines[c]!),
      weather: odds(weather[s]![c]!),
    };
    const causes = (Object.keys(without) as MoodCause[]).map((cause) => ({ cause, points: 100 * (now - without[cause]) }))
      .filter((x) => x.points > 0).sort((a, b) => b.points - a.points);
    return { id: v.id, tier: v.tier, mood: 100 * (1 - now), causes, ...hurt };
  });
}

/** An unhappy vendor blames the fair for rain only in part, so weather alone has to be bad before anyone writes in. */
const unhappy = (m: VendorMood): boolean => m.mood + M.weatherExcuse * (m.causes.find((c) => c.cause === 'weather')?.points ?? 0) < M.unhappyBelow;

/** Share of unhappy vendors in each grade, 1 to 4. Grades with only a few stands count as calm. */
export const unhappyShare = (moods: readonly VendorMood[]): number[] => TIERS.map((t) => {
  const group = moods.filter((m) => m.tier === t);
  return group.length < M.smallestGroup ? 0 : group.filter(unhappy).length / group.length;
});

/** The next warning in line, if enough of one grade is unhappy. `sent` is what this season has already brought. */
export function nextWarning(moods: readonly VendorMood[], sent: readonly MoodWarning[], day: number): MoodWarning | null {
  const step = M.warnings[sent.length];
  if (!step) return null;
  const shares = unhappyShare(moods), grade = shares.indexOf(Math.max(...shares));
  if (shares[grade]! < step[1]) return null;
  // On a tie at nothing, long lines and weather come first, since every stand can meet those.
  const totals = new Map<MoodCause, number>((['longLines', 'weather', 'commission', 'dealDays', 'noHookup', 'cheapStand'] as const).map((c) => [c, 0]));
  for (const m of moods) if (m.tier === TIERS[grade] && unhappy(m)) for (const { cause, points } of m.causes) totals.set(cause, totals.get(cause)! + points);
  const [first, second] = [...totals].sort((a, b) => b[1] - a[1]);
  return { day, kind: step[0], grade: grade + 1, from: M.groups[grade]!, unhappy: shares[grade]!, causes: [first![0], second![0]] };
}

/** Mood after every day of a season, with the warnings in the order they came. */
export function seasonMood(state: FairState, policy: Policy, days: readonly DayResult[]): SeasonMood {
  const p = houseRules(state, policy);
  const out: SeasonMood = { days: [], vendors: [], warnings: [], plan: { commission: p.commission, dealDays: [...p.dealDays] } };
  days.forEach((d, i) => {
    out.vendors = vendorMoods(state, p, days.slice(0, i + 1), i === days.length - 1);
    out.days.push({ day: d.day, mood: sum(out.vendors.map((m) => m.mood)) / Math.max(1, out.vendors.length), unhappy: unhappyShare(out.vendors) });
    const w = nextWarning(out.vendors, out.warnings, d.day);
    if (w) out.warnings.push(w);
  });
  return out;
}
