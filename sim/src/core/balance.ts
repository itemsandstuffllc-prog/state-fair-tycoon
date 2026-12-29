/** Addendum 7 in one place: the balance switches, and the house rules that a switch adds to a policy. */
import { TUNABLES as T } from '../tunables.ts';
import type { AnySwitch, BalanceSwitch, BalanceSwitches, FairState, Policy, TrialSwitch } from './types.ts';

export const SWITCHES: readonly BalanceSwitch[] = [
  'costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'readouts', 'hallsByCrowd', 'carnivalGuarantee', 'coolingCapacity',
];
/** Those nine and the shakedown day of Addendum 9, which stays out of the list above so that no table of Addendum 7 gains a row. */
export const ALL_SWITCHES: readonly BalanceSwitch[] = [...SWITCHES, 'shakedown'];
/** Switches on trial, in none of the lists above or below. `overcharge` is Addendum 10. */
export const TRIAL_SWITCHES: readonly TrialSwitch[] = ['overcharge'];
/** The five fixes from the balance audit. */
export const TOP_FIVE: readonly BalanceSwitch[] = SWITCHES.slice(0, 5);
/**
 * The rules the game is played by: the five fixes, switched on by the designer on December 28, 2026, and the shakedown day of Addendum 9, which he
 * decided the same day to switch on once the opening Wednesday screen existed. It does now. The game hands this to `newFair`, and it
 * is the one place to change when another switch joins them. It is no default of the simulation: `balance.on` in the tunables stays empty, so
 * that the tables which compare the switches keep their meaning.
 */
export const GAME_RULES: readonly BalanceSwitch[] = [...TOP_FIVE, 'shakedown'];

/** The nine switches of Addendum 7 on or off, or only those named. The shakedown and the switches on trial have to be named. */
export const someSwitches = (on: boolean | readonly AnySwitch[]): BalanceSwitches =>
  ({ ...Object.fromEntries(SWITCHES.map((k) => [k, typeof on === 'boolean' ? on : on.includes(k)])), ...(typeof on !== 'boolean' && on.includes('shakedown') ? { shakedown: true } : {}), ...(typeof on !== 'boolean' && on.includes('overcharge') ? { overcharge: true } : {}) }) as BalanceSwitches;

/** The policy as the fair can carry it out. With `signatureLimit` on, commission has a floor. Safe to apply twice. */
export function houseRules(state: Pick<FairState, 'balance'>, p: Policy): Policy {
  const floor = T.balance.commissionFloor;
  if (!state.balance.signatureLimit || p.rateFloor === floor) return p;
  return { ...p, commission: Math.max(floor, p.commission), rateFloor: floor };
}
