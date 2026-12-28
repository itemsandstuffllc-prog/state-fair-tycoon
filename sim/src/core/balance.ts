/** Addendum 7 in one place: the balance switches, and the house rules that a switch adds to a policy. */
import { TUNABLES as T } from '../tunables.ts';
import type { BalanceSwitch, BalanceSwitches, FairState, Policy } from './types.ts';

export const SWITCHES: readonly BalanceSwitch[] = [
  'costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'readouts', 'hallsByCrowd', 'carnivalGuarantee', 'coolingCapacity',
];
/** The five fixes from the balance audit. */
export const TOP_FIVE: readonly BalanceSwitch[] = SWITCHES.slice(0, 5);

/** Every switch on or off, or only those named. */
export const someSwitches = (on: boolean | readonly BalanceSwitch[]): BalanceSwitches =>
  Object.fromEntries(SWITCHES.map((k) => [k, typeof on === 'boolean' ? on : on.includes(k)])) as BalanceSwitches;

/** The policy as the fair can carry it out. With `signatureLimit` on, commission has a floor. Safe to apply twice. */
export function houseRules(state: Pick<FairState, 'balance'>, p: Policy): Policy {
  const floor = T.balance.commissionFloor;
  if (!state.balance.signatureLimit || p.rateFloor === floor) return p;
  return { ...p, commission: Math.max(floor, p.commission), rateFloor: floor };
}
