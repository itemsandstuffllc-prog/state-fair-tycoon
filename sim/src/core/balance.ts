/** Addendum 7 in one place: the balance switches, and the house rules that a switch adds to a policy. */
import { TUNABLES as T } from '../tunables.ts';
import type { BalanceSwitch, BalanceSwitches, FairState, Policy } from './types.ts';

export const SWITCHES: readonly BalanceSwitch[] = [
  'costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'readouts', 'hallsByCrowd', 'carnivalGuarantee', 'coolingCapacity',
];
/**
 * The switch of Addendum 13. The game has a sentence for every name in `BalanceSwitch`, in RULE_LABELS, and none for this one yet, so the type does not list it and
 * its name is told here instead. Once the game has the sentence, 'calendar' belongs in `BalanceSwitch` and this is a plain string.
 */
export const CALENDAR_RULE = 'calendar' as const;
/** The switch of Addendum 14. */
export const GAMES_RULE = 'games' as const;
/** The switch of Addendum 16: restrooms and shade count at a fair that starts as today's has. */
export const TODAYS_GROUNDS_RULE = 'todaysGrounds' as const;
/**
 * The switch of Addendum 17: the numbers of the levels set again. The game has a sentence for every name in `BalanceSwitch`, in RULE_LABELS, and none for
 * this one yet, so the type does not list it and its name is told here with a cast instead. Once the game has the sentence, 'levelsAgain' belongs in
 * `BalanceSwitch` and this is a plain string.
 */
export const LEVELS_AGAIN_RULE = 'levelsAgain' as string as BalanceSwitch;
/** Those nine, the shakedown day of Addendum 9, the overcharging rule of Addendum 10, the night rules of Addendum 11, the calendar rule of Addendum 13, the game stalls of Addendum 14, today's grounds of Addendum 16 and the level numbers of Addendum 17. The last seven stay out of the list above so that no table of Addendum 7 gains a row. */
export const ALL_SWITCHES: readonly BalanceSwitch[] = [...SWITCHES, 'shakedown', 'overcharge', 'nights', CALENDAR_RULE, GAMES_RULE, TODAYS_GROUNDS_RULE, LEVELS_AGAIN_RULE];
/** The five fixes from the balance audit. */
export const TOP_FIVE: readonly BalanceSwitch[] = SWITCHES.slice(0, 5);
/**
 * The rules the game is played by: the five fixes, switched on by the designer on December 28, 2026, and the shakedown day of Addendum 9, which he
 * decided the same day to switch on once the opening Wednesday screen existed. It does now. On December 29, 2026 the designer decided that a price over
 * what the fair is worth "should hurt more", which added the overcharging rule of Addendum 10, and approved
 * the nights after closing and the two rules about teens of Addendum 11. On December 30, 2026 he decided that a theme day should not lose money in its
 * first season on easy and standard, and that the managers run a calendar of their own, which added the calendar rule of Addendum 13. The same
 * day he asked for the sales of each vendor and game booth, which added the game stalls of Addendum 14. On December 31, 2026 he
 * decided that restrooms and shade count at today's fair too, which added the rule of Addendum 16, and that overcharging and hard should bite again,
 * which added the level numbers of Addendum 17. The game hands this to `newFair`, and it
 * is the one place to change when another switch joins them. It is no default of the simulation: `balance.on` in the tunables stays empty, so
 * that the tables which compare the switches keep their meaning.
 */
export const GAME_RULES: readonly BalanceSwitch[] = [...TOP_FIVE, 'shakedown', 'overcharge', 'nights', CALENDAR_RULE, GAMES_RULE, TODAYS_GROUNDS_RULE, LEVELS_AGAIN_RULE];
/**
 * The game's rules as they were when Addendum 10 was measured, before the overcharging rule joined them. The tables and tests of that addendum play
 * the rule off and on on top of these, so this list never changes, whatever joins `GAME_RULES`.
 */
export const RULES_BEFORE_OVERCHARGE: readonly BalanceSwitch[] = ['costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'shakedown'];
/** The game's rules as they were when Addendum 11 was measured. Its tables and tests play the night rules off and on on top of these, so this list never changes either. */
export const RULES_BEFORE_NIGHTS: readonly BalanceSwitch[] = [...RULES_BEFORE_OVERCHARGE, 'overcharge'];
/** The game's rules as they were when Addendum 12 was measured. Its tables and tests play the three levels on top of these, so this list never changes either. */
export const RULES_BEFORE_LEVELS: readonly BalanceSwitch[] = [...RULES_BEFORE_NIGHTS, 'nights'];
/** The game's rules as they were when Addendum 13 was measured, the same eight. Its tables and tests play the calendar rule off and on on top of these, so this list never changes either. */
export const RULES_BEFORE_CALENDAR: readonly BalanceSwitch[] = [...RULES_BEFORE_LEVELS];
/** The game's rules as they were when Addendum 14 was measured. Its tables and tests play the game stalls off and on on top of these, so this list never changes either. */
export const RULES_BEFORE_GAMES: readonly BalanceSwitch[] = [...RULES_BEFORE_CALENDAR, CALENDAR_RULE];
/** The game's rules as they were when Addendum 16 was measured. Its tables and tests play today's grounds off and on on top of these, so this list never changes either. */
export const RULES_BEFORE_TODAYS_GROUNDS: readonly BalanceSwitch[] = [...RULES_BEFORE_GAMES, GAMES_RULE];
/** The game's rules as they were when Addendum 17 was measured. Its tables and tests play the new level numbers off and on on top of these, so this list never changes either. */
export const RULES_BEFORE_LEVELS_AGAIN: readonly BalanceSwitch[] = [...RULES_BEFORE_TODAYS_GROUNDS, TODAYS_GROUNDS_RULE];

/** The nine switches of Addendum 7 on or off, or only those named. The shakedown, the overcharging rule, the night rules, the calendar rule, the game stalls, today's grounds and the level numbers of Addendum 17 have to be named. */
export const someSwitches = (on: boolean | readonly BalanceSwitch[]): BalanceSwitches =>
  ({ ...Object.fromEntries(SWITCHES.map((k) => [k, typeof on === 'boolean' ? on : on.includes(k)])), ...(typeof on !== 'boolean' && on.includes('shakedown') ? { shakedown: true } : {}), ...(typeof on !== 'boolean' && on.includes('overcharge') ? { overcharge: true } : {}), ...(typeof on !== 'boolean' && on.includes('nights') ? { nights: true } : {}), ...(typeof on !== 'boolean' && on.includes(CALENDAR_RULE) ? { calendar: true } : {}), ...(typeof on !== 'boolean' && on.includes(GAMES_RULE) ? { games: true } : {}), ...(typeof on !== 'boolean' && on.includes(TODAYS_GROUNDS_RULE) ? { todaysGrounds: true } : {}), ...(typeof on !== 'boolean' && on.includes(LEVELS_AGAIN_RULE) ? { levelsAgain: true } : {}) }) as BalanceSwitches;

/** The policy as the fair can carry it out. With `signatureLimit` on, commission has a floor. Safe to apply twice. */
export function houseRules(state: Pick<FairState, 'balance'>, p: Policy): Policy {
  const floor = T.balance.commissionFloor;
  if (!state.balance.signatureLimit || p.rateFloor === floor) return p;
  return { ...p, commission: Math.max(floor, p.commission), rateFloor: floor };
}
