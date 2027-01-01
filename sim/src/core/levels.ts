/**
 * Addendum 12: the three difficulty levels. A level changes numbers and no rule, and all of them are in `levels` in the tunables. A fair on standard
 * carries no mark of it, and its numbers add nothing and multiply by one.
 */
import { TUNABLES as T } from '../tunables.ts';
import type { FairState, Level, LevelNumbers } from './types.ts';

export const LEVELS: readonly Level[] = ['easy', 'standard', 'hard'];
/** The numbers that change nothing. */
export const STANDARD: LevelNumbers = T.levels.standard;

/** What says by which numbers a fair is played. Without `balance` the rule of Addendum 17 is off. */
type Marked = Pick<FairState, 'level' | 'levelOnly'> & { balance?: Pick<FairState['balance'], 'levelsAgain'> };

/** The numbers a fair is played with. With the rule of Addendum 17 those in `levelsAgain` stand in for the older ones. */
export function levelOf(state: Marked): LevelNumbers {
  const level = state.level ?? 'standard';
  if (!LEVELS.includes(level)) throw new Error(`no level called ${level}. There are: ${LEVELS.join(', ')}`);
  const numbers = (l: Level): LevelNumbers => (state.balance?.levelsAgain && l !== 'easy' ? { ...T.levels[l], ...T.levelsAgain[l] } : T.levels[l]), all = numbers(level);
  return state.levelOnly ? { ...numbers('standard'), ...Object.fromEntries(state.levelOnly.map((k) => [k, all[k]])) } : all;
}

/** What the lender asks for a year on this fair's loan. */
export const loanRate = (state: Marked): number => T.loan.rate + levelOf(state).interest;
