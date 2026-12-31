import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { advanceHour, dayOver, simulateDay } from '@sim/core/day.ts';
import { isDealDay } from '@sim/core/events.ts';
import { loanRate } from '@sim/core/levels.ts';
import { collectLoan, newFair, winter } from '@sim/core/offseason.ts';
import { beginSeason, closeDay, finishSeason, openDay } from '@sim/core/season.ts';
import { crewsFrom, openingOffers } from '@sim/core/shakedown.ts';
import { TUNABLES } from '@sim/tunables.ts';
import type { DayState } from '@sim/core/day.ts';
import type { SeasonState } from '@sim/core/season.ts';
import type { KeptOrder } from './day/faults.ts';
import { withPlan } from './plan/plan.ts';
import { onTheDay } from './plan/schedule.ts';
import type { OnTheDay } from './plan/schedule.ts';
import type { BalanceSwitch, Booking, DayContext, DayResult, FairState, NightFind, Policy, SeasonResult } from '@sim/core/types.ts';
import type { Settings } from './settings.ts';

/** One thing that the morning after a day found. `shut` says that it is closed and on the To fix list until a crew has fixed it. */
export type Found = NightFind & { shut: boolean };

/** One finished day, with the weather it was dealt. */
export interface PlayedDay {
  result: DayResult;
  context: DayContext;
  /** Whether the season's rare serious ride accident happened today or yesterday. */
  accident: 'none' | 'today' | 'yesterday';
  /** What was found the next morning. Empty after a quiet night. */
  found: Found[];
  /** The litter that guests met on the day, from 0 for none to 1 for the most there can be. */
  litter: number;
  /** The theme, the food deal, the act of a bill and the parade of the day, from the calendar it was played with. Left out on a day with none of them. */
  on?: OnTheDay;
  /** Only on the grounds, and only when there is one: what the fair paid on this day's morning for what the night before left. The season page has it under the day before. */
  bill?: number;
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
  /** The interest of a year on this fair's loan, as a share of what is owed. It follows the level. */
  rate: number;
}

/** A finished season one, settled with the lender. */
export interface SeasonRun {
  settings: Settings;
  /** The fair as it opened. */
  opening: FairState;
  season: SeasonResult;
  /** The litter that guests met on each day. */
  litter: number[];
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

/** The fair a season opens with, on the level of the settings and under the game's own rules unless others are given. The simulation's defaults for everything else. */
export function openFair(settings: Settings, rules: readonly BalanceSwitch[] = GAME_RULES): FairState {
  return newFair(settings.seed, settings.start, undefined, undefined, undefined, rules, settings.level);
}

/** What the ride inspection costs the fair of these settings, or null when the rules have none. */
export function inspectionPriceFor(settings: Settings, rules: readonly BalanceSwitch[] = GAME_RULES): number | null {
  const { inspection } = openingOffers(openFair(settings, rules));
  return inspection.can ? inspection.price : null;
}

/** The repair crews that so many maintenance staff make, and how many people the next one takes. A number of people goes in and nothing about any fair, so the planning page can ask it without coming near the list. */
export const repairCrewsOf = (people: number): { crews: number; next: number } => { const crews = crewsFrom(people); return { crews, next: (crews + 1) * TUNABLES.shakedown.crewSize }; };

/** What the manager does with a fair, with the player's own plan over it and the ride inspection booked if the settings ask for it and the rules have one. */
export function policyFor(settings: Settings, opening: FairState): Policy {
  const policy = withPlan(BOTS[settings.manager].policy(opening, null), settings.plan, opening);
  return settings.inspection && opening.balance.shakedown ? { ...policy, shakedown: { ...policy.shakedown, inspection: true } } : policy;
}

/**
 * Gives what plays one day of a season by itself with other acts on the bill: the weather and the crowd of that day, without anything that is out of order and
 * without news of the days before it. Only results of days come out and nothing of the opening list, so the planning page can use it without coming near the list.
 */
export function singleDays(settings: Settings): (day: number, bill: readonly (Booking | null)[]) => DayResult {
  const opening = openFair(settings), policy = policyFor(settings, opening), { market, dealMarket, parcels, contexts, moved, site } = beginSeason(opening, policy);
  return (day, bill) => simulateDay(opening, { ...policy, bill: [...bill] }, isDealDay(policy, day) ? dealMarket : market, parcels, { ...contexts[day]!, shifted: moved[day] ?? 0 }, site);
}

/** What the morning after the last day of a season so far found. By the simulation's own rule, damage waits for a crew when it is a ride or in a zone with an open restroom, and there is a next day. */
export function foundAfter({ days, nights, shake, contexts }: SeasonState): Found[] {
  const waits = shake !== undefined && days.length < contexts.length;
  return (days.at(-1)?.overnight?.finds ?? []).map((f) => ({ ...f, shut: waits && f.kind === 'damage' && (f.what === 'ride' || nights!.restrooms[f.zone]! > 0) }));
}

/** Books a day whose hours have all been played, and gives the season a day later with the day's report. */
export function bookDay(progress: SeasonState, day: DayState): { progress: SeasonState; played: PlayedDay } {
  const next = closeDay(progress, day), result = next.days.at(-1)!, since = next.accident ? result.day - next.accidentDay : -1, on = onTheDay(day.inputs.policy, result.day, day.inputs);
  return { progress: next, played: { result, context: next.contexts[result.day]!, accident: since === 0 ? 'today' : since === 1 ? 'yesterday' : 'none', found: foundAfter(next), litter: day.now.litterPain / Math.max(1, day.now.guestHours), ...(on ? { on } : {}) } };
}

/** What the storm clause moved when the loan was settled, or null when it moved nothing. The simulation marks the loan when it uses the clause. */
function delayOf(opening: FairState, settled: FairState, paid: number, season: SeasonResult): LoanDelay | null {
  if (!settled.loan.deferred || opening.loan.deferred) return null;
  const rate = loanRate(opening), owed = opening.loan.balance * (1 + rate), due = Math.min(opening.loan.payment, owed), lent = settled.loan.balance - (owed - paid);
  return { moved: due - paid, due, lent: lent < 0.5 ? 0 : lent, stormDays: season.days.filter((d) => d.weather === 'storm').length, rate };
}

/**
 * Plays season one a day at a time with the simulation's own steps, then settles the loan. By the game's own rules unless others are given. The manager of
 * the settings runs all of it. `orders` from the grounds are carried out on their days, and the player's changes to staff, officers and crews stay in place.
 */
export async function playSeason(settings: Settings, hooks: RunHooks = {}, rules: readonly BalanceSwitch[] = GAME_RULES, orders: readonly KeptOrder[] = []): Promise<SeasonRun> {
  const bot = BOTS[settings.manager];
  const opening = openFair(settings, rules);
  const policy = policyFor(settings, opening);
  // The orders come with the words and places of the whole fair, so they are fetched only for a season that has some.
  const carry = orders.length > 0 ? await import('./day/carry.ts') : null;
  let stand = carry?.AS_PLANNED;

  const litter: number[] = [];
  let progress = beginSeason(opening, policy);
  for (let left = progress.contexts.length; left > 0; left--) {
    let day: DayState;
    if (carry) ({ state: day, stand } = carry.playDay(opening, policy, progress, stand!, orders));
    else for (day = openDay(opening, policy, progress); !dayOver(day);) day = advanceHour(day);
    const booked = bookDay(progress, day);
    progress = booked.progress;
    litter.push(booked.played.litter);
    hooks.onDay?.(booked.played);
    await hooks.pause?.();
  }

  const season = finishSeason(opening, policy, progress);
  const { state, paid, missed } = collectLoan(opening, season, policy);
  // Reputation settles in winter. The rest of what winter does belongs to season two and is dropped here.
  const next = state.fired ? state : winter(state, season, bot.policy(state, season), bot.buy(state, season), bot.works?.(state, season)).state;
  return {
    settings, opening, season, litter,
    loan: { paid, missed, balance: state.loan.balance, ended: state.fired },
    delay: delayOf(opening, state, paid, season),
    cashAfter: state.cash,
    reputationAfter: next.reputation,
  };
}
