import { TUNABLES as T } from './tunables.ts';
import { defaultPolicy } from './core/policy.ts';
import type { Bot } from './core/run.ts';
import type { FairState, ParcelId, Policy } from './core/types.ts';

/** Scripted managers. All of their settings are design choices. */

const weekendLots = (): number[] => [0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1];

function buyInOrder(order: ParcelId[], reserve: number) {
  return (state: FairState): ParcelId[] => {
    const next = order.find((id) => !state.parcels.some((x) => x.id === id));
    if (!next) return [];
    const price = T.parcels.find((x) => x.id === next)!.price;
    return state.cash - price >= reserve + state.loan.payment ? [next] : [];
  };
}

function balancedPolicy(): Policy {
  const p = defaultPolicy();
  p.commission = 0.17;
  p.gatePrice = 13.5;
  p.parkingPrice = 12;
  p.staff = { gate: 1, sanitation: 1.1, maintenance: 1.3 };
  // Officers moved from quiet nights to busy ones, for a little less than the flat default.
  p.security.byDay = [0.55, 1.0, 1.5, 1.2];
  p.parkAndRide = weekendLots();
  p.concerts = ['mid', 'mid', 'mid', 'mid', 'mid', 'none', 'mid', 'mid', 'mid', 'mid', 'mid', 'none'];
  p.cooling = [1, 1, 1, 1, 1, 0];
  p.prepayLoan = true;
  return p;
}

export const BOTS: Record<'baseline' | 'cautious' | 'balanced' | 'greedy' | 'no_security', Bot> = {
  baseline: { name: 'baseline', policy: () => defaultPolicy(), buy: () => [] },
  cautious: {
    name: 'cautious',
    policy: () => {
      const p = defaultPolicy();
      p.security.byDay = [0.9, 1.3, 1.7, 1.4];
      p.staff = { gate: 1.05, sanitation: 1.1, maintenance: 1.1 };
      // No headliner risk.
      p.concerts = ['mid', 'mid', 'mid', 'local', 'local', 'none', 'mid', 'mid', 'mid', 'mid', 'local', 'none'];
      return p;
    },
    buy: buyInOrder(['shuttle', 'campground', 'frontage'], 1_200_000),
  },
  balanced: { name: 'balanced', policy: balancedPolicy, buy: buyInOrder(['shuttle', 'campground', 'frontage', 'farm', 'southmidway', 'village', 'armory', 'grandstand'], 800_000) },
  greedy: {
    name: 'greedy',
    policy: () => {
      const p = defaultPolicy();
      p.commission = 0.3;
      p.gatePrice = T.prices.adultGate * 1.3;
      p.security.dayOfficers = 0;
      p.security.night = [0, 0, 0, 0, 0, 0];
      p.acceptCounters = 'none';
      return p;
    },
    buy: () => [],
  },
  no_security: {
    name: 'no_security',
    policy: () => {
      const p = balancedPolicy();
      p.security.dayOfficers = 0;
      p.security.night = [0, 0, 0, 0, 0, 0];
      return p;
    },
    buy: buyInOrder(['shuttle', 'campground', 'frontage', 'farm', 'southmidway', 'village', 'armory', 'grandstand'], 800_000),
  },
};
