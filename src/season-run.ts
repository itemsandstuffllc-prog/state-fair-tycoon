import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { advanceHour, dayOver } from '@sim/core/day.ts';
import { collectLoan, newFair, winter } from '@sim/core/offseason.ts';
import { beginSeason, closeDay, finishSeason, openDay } from '@sim/core/season.ts';
import { openingOffers } from '@sim/core/shakedown.ts';
import { TUNABLES } from '@sim/tunables.ts';
import type { DayState } from '@sim/core/day.ts';
import type { SeasonState } from '@sim/core/season.ts';
import type { KeptOrder } from './day/faults.ts';
import { withPlan } from './plan/plan.ts';
import { DEFAULT_SETTINGS } from './settings.ts';
import type { BalanceSwitch, DayContext, DayResult, FairState, Policy, SeasonResult } from '@sim/core/types.ts';
import type { Settings } from './settings.ts';

/** One finished day, with the weather it was dealt. */
export interface PlayedDay {
  result: DayResult;
  context: DayContext;
  /** Whether the season's rare serious ride accident happened today or yesterday. */
  accident: 'none' | 'today' | 'yesterday';
}

/** What the storm clause did to a loan payment, as the simulation settled it. */
export interface LoanDelay {
  /** How much of the payment was not made this season. */
  moved: number;
  /** The payment that was due. */
  due: number;
  /** What the lender put in because the season ended with less than no cash. It is part of the loan now. */
  lent: number;
  /** The days with a storm in the season. */
  stormDays: number;
}

/** A finished season one, settled with the lender. */
export interface SeasonRun {
  settings: Settings;
  /** The fair as it opened. */
  opening: FairState;
  season: SeasonResult;
  loan: { paid: number; missed: boolean; /** Still owed. */ balance: number; /** True when the lender ends the run. */ ended: boolean };
  /** Set when the storm clause moved part of the payment, or all of it. */
  delay: LoanDelay | null;
  /** Cash on closing day after the loan payment, before any winter spending. */
  cashAfter: number;
  /** Reputation going into the next season. */
  reputationAfter: number;
}

/** Ways to follow a season while it runs. Neither can change it. */
export interface RunHooks {
  /** Called with each day as it ends. */
  onDay?(day: PlayedDay): void;
  /** Awaited after each day, so the page can draw. */
  pause?(): Promise<void>;
}

/** The fair a season opens with, under the game's own rules unless others are given. The simulation's defaults for everything else. */
export function openFair(settings: Settings, rules: readonly BalanceSwitch[] = GAME_RULES): FairState {
  return newFair(settings.seed, settings.start, undefined, undefined, undefined, rules);
}

/** What the ride inspection costs the fair of these settings, or null when the rules have none. */
export function inspectionPriceFor(settings: Settings, rules: readonly BalanceSwitch[] = GAME_RULES): number | null {
  const { inspection } = openingOffers(openFair(settings, rules));
  return inspection.can ? inspection.price : null;
}

/** What the manager does with a fair, with the player's own plan over it and the ride inspection booked if the settings ask for it and the rules have one. */
export function policyFor(settings: Settings, opening: FairState): Policy {
  const policy = withPlan(BOTS[settings.manager].policy(opening, null), settings.plan);
  return settings.inspection && opening.balance.shakedown ? { ...policy, shakedown: { ...policy.shakedown, inspection: true } } : policy;
}

/** Books a day whose hours have all been played, and gives the season a day later with the day's report. */
export function bookDay(progress: SeasonState, day: DayState): { progress: SeasonState; played: PlayedDay } {
  const next = closeDay(progress, day), result = next.days.at(-1)!, since = next.accident ? result.day - next.accidentDay : -1;
  return { progress: next, played: { result, context: next.contexts[result.day]!, accident: since === 0 ? 'today' : since === 1 ? 'yesterday' : 'none' } };
}

/** What the storm clause moved when the loan was settled, or null when it moved nothing. The simulation marks the loan when it uses the clause. */
function delayOf(opening: FairState, settled: FairState, paid: number, season: SeasonResult): LoanDelay | null {
  if (!settled.loan.deferred || opening.loan.deferred) return null;
  const owed = opening.loan.balance * (1 + TUNABLES.loan.rate), due = Math.min(opening.loan.payment, owed), lent = settled.loan.balance - (owed - paid);
  return { moved: due - paid, due, lent: lent < 0.5 ? 0 : lent, stormDays: season.days.filter((d) => d.weather === 'storm').length };
}

/**
 * What a manager can still decide once the fair is open, taken over from `next`, on top of a season that was set up by another one. Everything that was
 * booked, hired or signed before opening stays, so the season's books add up.
 */
function takeOver(setUp: Policy, next: Policy): Policy {
  const { gatePrice, parkingPrice, wristband, security, closeHour, beerCutoff, parkAndRide, coolingHotDaysOnly } = next;
  return { ...setUp, gatePrice, parkingPrice, wristband, security, closeHour, beerCutoff, parkAndRide, coolingHotDaysOnly, chairlift: { ...setUp.chairlift, crew: next.chairlift.crew } };
}

/**
 * Plays season one a day at a time with the simulation's own steps, then settles the loan. By the game's own rules unless others are given. With `orders`
 * from the grounds the season is set up as the grounds page has it, the days up to the last order are played with them, and the manager of the settings
 * takes over from there, with the player's changes to staff, officers and crews still in place.
 */
export async function playSeason(settings: Settings, hooks: RunHooks = {}, rules: readonly BalanceSwitch[] = GAME_RULES, orders: readonly KeptOrder[] = []): Promise<SeasonRun> {
  const bot = BOTS[settings.manager];
  const opening = openFair(settings, rules);
  const chosen = policyFor(settings, opening), byHand = Math.max(-1, ...orders.map((o) => o.day)) + 1;
  const policy = byHand > 0 ? policyFor({ ...settings, manager: DEFAULT_SETTINGS.manager }, opening) : chosen, after = settings.manager === DEFAULT_SETTINGS.manager ? policy : takeOver(policy, chosen);
  // The orders come with the words and places of the whole fair, so they are fetched only for a season that has some.
  const carry = byHand > 0 ? await import('./day/carry.ts') : null;
  let stand = carry?.AS_PLANNED;

  let progress = beginSeason(opening, policy);
  for (let left = progress.contexts.length; left > 0; left--) {
    let day: DayState;
    if (carry) ({ state: day, stand } = carry.playDay(opening, progress.days.length < byHand ? policy : after, progress, stand!, orders));
    else for (day = openDay(opening, policy, progress); !dayOver(day);) day = advanceHour(day);
    const booked = bookDay(progress, day);
    progress = booked.progress;
    hooks.onDay?.(booked.played);
    await hooks.pause?.();
  }

  const season = finishSeason(opening, policy, progress);
  const { state, paid, missed } = collectLoan(opening, season, chosen);
  // Reputation settles in winter. The rest of what winter does belongs to season two and is dropped here.
  const next = state.fired ? state : winter(state, season, bot.policy(state, season), bot.buy(state, season), bot.works?.(state, season)).state;
  return {
    settings, opening, season,
    loan: { paid, missed, balance: state.loan.balance, ended: state.fired },
    delay: delayOf(opening, state, paid, season),
    cashAfter: state.cash,
    reputationAfter: next.reputation,
  };
}
