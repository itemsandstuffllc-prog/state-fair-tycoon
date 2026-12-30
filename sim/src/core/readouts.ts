/** H6 of Addendum 7: what a careful player needs to see. These read the fair and change nothing. Security coverage is recorded by the day itself. */
import { TUNABLES as T } from '../tunables.ts';
import { seasonContexts } from './context.ts';
import { loanRate } from './levels.ts';
import { simulateSeason } from './season.ts';
import type { DayContext, FairState, Policy } from './types.ts';

export interface LoanWarning {
  /** The payment due on closing day. */
  due: number;
  /** What the plan as set nets in a poor-weather season, on average, and cash after that season before the payment. */
  poorNet: number; cashThen: number;
  /** True when that cash would not cover the payment, and by how much. */
  short: boolean; shortBy: number;
}

/** Poor-weather seasons to try a plan on. They come from their own seeds, so they say nothing about the season ahead. */
function poorSeasons(): { seed: number; days: DayContext[] }[] {
  const W = T.balance.warning, out: { seed: number; days: DayContext[] }[] = [];
  for (let seed = W.firstSeed; out.length < W.seasons; seed++) {
    const { summer, days } = seasonContexts(seed, 1);
    if (summer === W.summer) out.push({ seed, days });
  }
  return out;
}

/** Before a season: would this plan still cover the loan payment if the summer were a rough one? */
export function loanWarning(state: FairState, p: Policy): LoanWarning {
  const due = state.loan.balance > 0 ? Math.min(state.loan.payment, state.loan.balance * (1 + loanRate(state))) : 0;
  const nets = poorSeasons().map(({ seed, days }) => { const r = simulateSeason({ ...state, seed }, p, days); return r.net + r.prepaid; });
  const poorNet = nets.reduce((a, b) => a + b, 0) / nets.length, cashThen = state.cash + poorNet;
  return { due, poorNet, cashThen, short: due > 0 && cashThen < due, shortBy: due > 0 ? Math.max(0, due - cashThen) : 0 };
}
