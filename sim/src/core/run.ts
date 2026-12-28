import { collectLoan, newFair, winter } from './offseason.ts';
import { unlockCheck } from './later.ts';
import type { UnlockCheck } from './later.ts';
import { seasonMood } from './mood.ts';
import { simulateSeason } from './season.ts';
import type { FairState, ParcelId, Policy, SeasonResult, WinterReport, Works } from './types.ts';

/** A manager reads the state (and last season) and sets policy, then picks land in winter. */
export interface Bot {
  name: string;
  policy(state: FairState, last: SeasonResult | null): Policy;
  buy(state: FairState, last: SeasonResult): ParcelId[];
  /** Repairs to order this winter. Paid for before any land. */
  works?(state: FairState, last: SeasonResult): Works;
  /** Fills in `SeasonResult.mood` for this manager. It changes nothing by itself. */
  readsMood?: boolean;
}

export interface YearLog {
  year: number;
  season: SeasonResult;
  missed: boolean;
  paid: number;
  sold: ParcelId | null;
  cash: number; // after the payment and any land purchase
  loanBalance: number;
  reputation: number; // going into the next season
  winter: WinterReport | null;
  /** The fair as it will open next season. */
  next: FairState;
  /** Whether the conditions for the next fair held on closing day, after the loan payment. */
  unlock: UnlockCheck;
}

export interface RunResult { years: YearLog[]; final: FairState }

export function runFair(seed: number, bot: Bot, seasons: number, start?: FairState, ignoreLoan = false): RunResult {
  let state = start ?? newFair(seed);
  if (ignoreLoan) state = { ...state, cash: 1e9, loan: { balance: 0, payment: 0, yearsLeft: 0, misses: 0, paidOffYear: 0 } };
  let last: SeasonResult | null = null;
  const years: YearLog[] = [];
  for (let i = 0; i < seasons && !state.fired; i++) {
    const policy = bot.policy(state, last);
    const played = simulateSeason(state, policy);
    const season = bot.readsMood ? { ...played, mood: seasonMood(state, policy, played.days) } : played;
    const c = collectLoan(state, season, policy);
    let report: WinterReport | null = null;
    state = c.state;
    const unlock = unlockCheck(state);
    if (!state.fired) {
      const w = winter(state, season, bot.policy(state, season), bot.buy(state, season), bot.works?.(state, season));
      state = w.state;
      report = w.report;
    }
    years.push({
      year: season.year, season, missed: c.missed, paid: c.paid, sold: c.sold, cash: state.cash,
      loanBalance: state.loan.balance, reputation: state.reputation, winter: report, next: state, unlock,
    });
    last = season;
  }
  return { years, final: state };
}

export const fixedBot = (policy: Policy, name = 'fixed'): Bot => ({ name, policy: () => policy, buy: () => [] });
