/** Addendum 7 in one place: the balance switches, and the house rules that a switch adds to a policy. */
import { TUNABLES as T } from '../tunables.ts';
import type { BalanceSwitch, BalanceSwitches, FairState, Policy } from './types.ts';

export const SWITCHES: readonly BalanceSwitch[] = [
  'costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'readouts', 'hallsByCrowd', 'carnivalGuarantee', 'coolingCapacity',
];
/** Those nine and the shakedown day of Addendum 9, which stays out of the list above so that no table of Addendum 7 gains a row. */
export const ALL_SWITCHES: readonly BalanceSwitch[] = [...SWITCHES, 'shakedown'];
/** The five fixes from the balance audit. */
export const TOP_FIVE: readonly BalanceSwitch[] = SWITCHES.slice(0, 5);

/** The nine switches of Addendum 7 on or off, or only those named. The shakedown has to be named. */
export const someSwitches = (on: boolean | readonly BalanceSwitch[]): BalanceSwitches =>
  ({ ...Object.fromEntries(SWITCHES.map((k) => [k, typeof on === 'boolean' ? on : on.includes(k)])), ...(typeof on !== 'boolean' && on.includes('shakedown') ? { shakedown: true } : {}) }) as BalanceSwitches;

/** The policy as the fair can carry it out. With `signatureLimit` on, commission has a floor. Safe to apply twice. */
export function houseRules(state: Pick<FairState, 'balance'>, p: Policy): Policy {
  const floor = T.balance.commissionFloor;
  if (!state.balance.signatureLimit || p.rateFloor === floor) return p;
  return { ...p, commission: Math.max(floor, p.commission), rateFloor: floor };
}
