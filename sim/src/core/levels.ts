/**
 * Addendum 12: the three difficulty levels. A level changes numbers and no rule, and all of them are in `levels` in the tunables. A fair on standard
 * carries no mark of it, and its numbers add nothing and multiply by one.
 */
import { TUNABLES as T } from '../tunables.ts';
import type { FairState, Level, LevelNumbers } from './types.ts';

export const LEVELS: readonly Level[] = ['easy', 'standard', 'hard'];
/** The numbers that change nothing. */
export const STANDARD: LevelNumbers = T.levels.standard;

/** The numbers a fair is played with. */
export function levelOf(state: Pick<FairState, 'level' | 'levelOnly'>): LevelNumbers {
  const level = state.level ?? 'standard';
  if (!LEVELS.includes(level)) throw new Error(`no level called ${level}. There are: ${LEVELS.join(', ')}`);
  const all: LevelNumbers = T.levels[level];
  return state.levelOnly ? { ...STANDARD, ...Object.fromEntries(state.levelOnly.map((k) => [k, all[k]])) } : all;
}

/** What the lender asks for a year on this fair's loan. */
export const loanRate = (state: Pick<FairState, 'level' | 'levelOnly'>): number => T.loan.rate + levelOf(state).interest;
