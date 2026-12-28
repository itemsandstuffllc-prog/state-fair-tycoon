import { TUNABLES as T } from './tunables.ts';
import { defaultPolicy } from './core/policy.ts';
import type { Bot } from './core/run.ts';
import { fairGatePrice } from './core/day.ts';
import { highestRentMix } from './core/halls.ts';
import { closedLots, lotRepairCost, projectPrice } from './core/site.ts';
import { foodMarkets, needsHookup } from './core/vendors.ts';
import type { FairState, ParcelId, Policy, ProjectId, SeasonResult, Works } from './core/types.ts';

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

/** Repairs in a fixed order, as far as the money goes above a reserve and the next loan payment. */
function repairInOrder(order: (ProjectId | number)[], reserve: number) {
  return (state: FairState): Works => {
    const works: Works = { lots: 0, projects: [] };
    if (!state.live) return works;
    let left = state.cash - reserve - state.loan.payment;
    // Numbers in the order are how many lots should be open again before moving on.
    for (const step of order) {
      if (typeof step === 'number') {
        while (works.lots < step - (T.vendors.openingLots.back + T.vendors.openingLots.prime + T.vendors.openingLots.hall - closedLots(state))) {
          const more = lotRepairCost(state, works.lots + 1) - lotRepairCost(state, works.lots);
          if (left < more) return works;
          left -= more;
          works.lots++;
        }
      } else if (!state.projects.includes(step)) {
        const price = projectPrice(step);
        if (left < price) return works;
        left -= price;
        works.projects.push(step);
      }
    }
    return works;
  };
}
const REBUILD: (ProjectId | number)[] = ['dairy', 80, 'hall1', 'chairlift', 95, 'hall2', 'park', 110, 'hall3', 134];
const rebuilt = (state: FairState): boolean => !state.live || (closedLots(state) === 0 && state.projects.length === T.projects.list.length);
const onceRebuilt = (buy: (state: FairState) => ParcelId[]) => (state: FairState): ParcelId[] => (rebuilt(state) ? buy(state) : []);

/** Crowd the manager expects, as a share of today's. */
const expected = (state: FairState, last: SeasonResult | null): number =>
  last ? last.visitors / T.starts.todayVisitors : state.crowdIndex;

/** Settings that follow the size of a fair that is being rebuilt. */
function rebuildPolicy(p: Policy, state: FairState, last: SeasonResult | null, markup: number): Policy {
  const crowd = Math.min(1, Math.max(0.6, expected(state, last)));
  const small = defaultPolicy('rundown');
  p.marketing = Math.round(T.money.marketing * crowd);
  p.security.dayOfficers = Math.round(T.security.dayOfficers * crowd);
  p.security.night = T.security.nightOfficers.map((n) => Math.round(n * crowd));
  if (crowd < 0.7) p.concerts = small.concerts;
  p.rvHookups = Math.min(T.rv.hookups, 25 + state.vendors.filter((v) => needsHookup(v.tier)).length);
  p.carnival = 2;
  p.favorVariety = true;
  p.replacePopups = true;
  p.gatePrice = Math.round(2 * markup * fairGatePrice(state, p, foodMarkets(state, p).offer)) / 2;
  return p;
}

function balancedPolicy(state: FairState, last: SeasonResult | null): Policy {
  const p = steadyPolicy();
  if (!state.live) return p;
  rebuildPolicy(p, state, last, 1);
  const crowd = expected(state, last);
  p.commission = state.reputation < 0.98 ? 0.15 : 0.17;
  p.parkingPrice = state.reputation < 0.98 ? 10 : 12;
  if (crowd < 0.8) p.cooling = [0, 1, 1, 0, 0, 0];
  if (crowd < 0.9) p.parkAndRide = Array(12).fill(0);
  // Short deals while the fair is growing, long ones once offers level off.
  // Gates and stages stay unsold, so the grounds do not turn into one long ad.
  p.sponsorAssets = ['midway', 'chairlift', 'hall', 'days', 'packages', 'kids'];
  p.sponsorYears = state.reputation < 0.95 ? 1 : 3;
  p.ownStands = crowd > 0.85 ? 2 : 0;
  return p;
}

function steadyPolicy(): Policy {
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

const LAND: ParcelId[] = ['shuttle', 'campground', 'frontage', 'farm', 'southmidway', 'village', 'armory', 'grandstand'];

export const BOTS: Record<'baseline' | 'cautious' | 'balanced' | 'greedy' | 'no_security', Bot> = {
  baseline: { name: 'baseline', policy: (s) => defaultPolicy(s.start), buy: () => [] },
  cautious: {
    name: 'cautious',
    policy: (state, last) => {
      const p = defaultPolicy();
      p.security.byDay = [0.9, 1.3, 1.7, 1.4];
      p.staff = { gate: 1.05, sanitation: 1.1, maintenance: 1.1 };
      // No headliner risk.
      p.concerts = ['mid', 'mid', 'mid', 'local', 'local', 'none', 'mid', 'mid', 'mid', 'mid', 'local', 'none'];
      if (state.live) { rebuildPolicy(p, state, last, 0.95); p.carnival = 1; }
      return p;
    },
    works: repairInOrder(REBUILD, 700_000),
    buy: onceRebuilt(buyInOrder(['shuttle', 'campground', 'frontage'], 1_200_000)),
  },
  balanced: { name: 'balanced', policy: balancedPolicy, works: repairInOrder(REBUILD, 150_000), buy: onceRebuilt(buyInOrder(LAND, 800_000)) },
  greedy: {
    name: 'greedy',
    policy: (state) => {
      const p = defaultPolicy(state.start);
      p.commission = 0.3;
      p.gatePrice *= 1.3;
      p.boothMix = highestRentMix(T.halls.booths[state.hallStage]!);
      p.sponsorAssets = T.sponsors.assets.map((a) => a.id);
      p.security.dayOfficers = 0;
      p.security.night = [0, 0, 0, 0, 0, 0];
      p.acceptCounters = 'none';
      return p;
    },
    buy: () => [],
  },
  no_security: {
    name: 'no_security',
    policy: (state, last) => {
      const p = balancedPolicy(state, last);
      p.security.dayOfficers = 0;
      p.security.night = [0, 0, 0, 0, 0, 0];
      return p;
    },
    works: repairInOrder(REBUILD, 150_000),
    buy: onceRebuilt(buyInOrder(LAND, 800_000)),
  },
};

export const THURSDAYS = [1, 8];
export const WEEKEND_NIGHTS = [2, 3, 9, 10];
const EVERY_DAY = Array.from({ length: T.calendar.seasonDays }, (_, i) => i);

/**
 * The same managers with a view on food deal days and closing shows. Kept apart from BOTS so that the earlier loan and
 * growth results stay comparable. Baseline, cautious and no_security use neither.
 */
export const EVENT_BOTS: typeof BOTS = {
  ...BOTS,
  balanced: withEvents(BOTS.balanced, (p, state, last) => {
    p.dealDays = THURSDAYS;
    // Fireworks wait until the fair can pay for them and the crowd is worth it.
    const nights = WEEKEND_NIGHTS.length * T.show.cost.fireworks;
    if (state.cash > nights * 10 && expected(state, last) > 0.6) { p.show = 'fireworks'; p.showDays = WEEKEND_NIGHTS; }
  }),
  greedy: withEvents(BOTS.greedy, (p) => { p.dealDays = EVERY_DAY; }),
};

type Calendar = Policy['calendar'];
/** Cautious: the two discounts that Ohio runs on quiet weekdays. */
export const CAUTIOUS_CALENDAR: Calendar = [null, null, null, null, null, 'family', 'senior', null, null, null, null, null];
/** Balanced: close to the real 2026 calendar, with the midweek gap left open. */
export const BALANCED_CALENDAR: Calendar = ['kids', 'sensory', 'cause', 'cause', 'veterans', 'family', 'senior', null, 'college', 'charity', 'cause', null];

/** Balanced while money is short: only the cards that cost little or pay for themselves. */
const LEAN_CALENDAR: Calendar = ['kids', 'sensory', 'cause', 'cause', null, null, null, null, 'college', null, 'cause', null];

/** The event managers with theme cards on top. Baseline, greedy and no_security use none. */
export const THEME_BOTS: typeof BOTS = {
  ...EVENT_BOTS,
  cautious: withEvents(BOTS.cautious, (p) => { p.calendar = [...CAUTIOUS_CALENDAR]; }),
  balanced: withEvents(EVENT_BOTS.balanced, (p, state, last) => { p.calendar = [...(state.live && expected(state, last) < 0.85 ? LEAN_CALENDAR : BALANCED_CALENDAR)]; }),
};

/**
 * The balanced manager with events, held to a commission and a number of deal days it would not pick itself, to measure what a warning
 * is worth. One that `reacts` answers each warning before the next season: the first cause it can do something about costs it one
 * commission step or one deal day. The other never changes course. Kept apart from the sets above, like the event managers.
 */
export function moodBot(name: string, reacts: boolean, commission: number, dealDays: number[]): Bot {
  const base = EVENT_BOTS.balanced;
  return {
    ...base, name, readsMood: reacts,
    policy: (state, last) => {
      const p = base.policy(state, last), plan = reacts ? last?.mood?.plan : undefined;
      p.commission = plan?.commission ?? commission;
      p.dealDays = [...(plan?.dealDays ?? dealDays)];
      if (reacts) for (const w of last?.mood?.warnings ?? []) {
        const cause = w.causes.find((c) => c === 'commission' || c === 'dealDays');
        if (cause === 'commission') p.commission = Math.max(T.vendors.defaultCommission, p.commission - T.mood.reactStep);
        else if (cause === 'dealDays') p.dealDays.pop();
      }
      return p;
    },
  };
}

function withEvents(bot: Bot, change: (p: Policy, state: FairState, last: SeasonResult | null) => void): Bot {
  return { ...bot, policy: (state, last) => { const p = bot.policy(state, last); change(p, state, last); return p; } };
}
