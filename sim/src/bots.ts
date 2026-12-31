import { TUNABLES as T } from './tunables.ts';
import { defaultPolicy } from './core/policy.ts';
import type { Bot } from './core/run.ts';
import { dayOfWeek } from './core/context.ts';
import { fairGatePrice } from './core/day.ts';
import { highestRentMix } from './core/halls.ts';
import { todaysGrounds } from './core/grounds.ts';
import { isOpen, unlockCheck } from './core/later.ts';
import { restroomPlan } from './core/restrooms.ts';
import { closedLots, lotRepairCost, projectPrice } from './core/site.ts';
import { foodMarkets, needsHookup } from './core/vendors.ts';
import type { BigProjectId, ExtrasPlan, FairState, ParcelId, Policy, ProjectId, SeasonResult, ShakedownPlan, ShowKind, Works } from './core/types.ts';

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

/** Food deal days, themes and closing shows of a manager's season. */
export interface SeasonCalendar { calendar: Policy['calendar']; dealDays: readonly number[]; show: ShowKind; showDays: readonly number[] }
/**
 * Addendum 13: the calendars of the managers in `BOTS`, on every level, chosen by measurement. The default settings have none. They stand on
 * `balance.calendar`, so that in every older table these managers still have an empty one. A day has its own line, from the opening Wednesday to the last Sunday.
 */
export const CALENDARS: Record<'balanced' | 'cautious' | 'greedy', SeasonCalendar> = {
  /** Something on every weekday but the first one, and a show on the big nights. Of the nine cards these five cost a hard fair the least. */
  balanced: {
    calendar: [
      null, // Wednesday: opening day has faults enough to look after
      'sensory', // Thursday: hardly moves the crowd, so it goes with the deal day
      null, null, null, // Friday to Sunday fill without help
      'college', // Monday: no concert and the most room, and this card earns the most there
      'veterans', // Tuesday: a calm evening
      'kids', // Wednesday
      'cause', // Thursday: no crowd of its own to speak of, so it goes with the deal day too
      null, null, null, // Friday to Sunday
    ],
    dealDays: [1, 8], // both Thursdays, as many as the stands put up with (`dealDay.tolerated`)
    show: 'fireworks', showDays: [2, 3, 9, 10], // both Fridays and Saturdays, as many as pull in full (`show.freshNights`)
  },
  /** Three cards that cost next to nothing, one deal day and no show that the rain could spoil. */
  cautious: { calendar: [null, 'sensory', null, null, null, 'cause', 'veterans', null, null, null, null, null], dealDays: [8], show: 'none', showDays: [] },
  /** A food deal every day, because the stands pay for it and not the fair. Nothing that he would have to pay for. */
  greedy: { calendar: Array<null>(12).fill(null), dealDays: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], show: 'none', showDays: [] },
};
/** The policy with a calendar in it, at a fair that plays by the calendar rule. */
function running({ calendar, dealDays, show, showDays }: SeasonCalendar, state: FairState, p: Policy): Policy {
  return state.balance.calendar ? { ...p, calendar: [...calendar], dealDays: [...dealDays], show, showDays: [...showDays] } : p;
}

/** Addendum 16: what a manager does about restrooms and shade at today's fair. The numbers are `todaysGrounds.plans` in the tunables. */
type ReliefPlan = keyof typeof T.todaysGrounds.plans;
const isWeekend = (day: number): boolean => dayOfWeek(day) >= 5;
/** The policy with a manager's restroom plan in it, at a fair that plays by that rule. Everywhere else he does what he always did. */
function relieving(who: ReliefPlan, state: FairState, p: Policy): Policy {
  if (!todaysGrounds(state)) return p;
  const { units, attendants } = T.todaysGrounds.plans[who], crew = restroomPlan(state, p).complement;
  return { ...p, portables: [...units], attendants: p.attendants.map((_, day) => (isWeekend(day) ? attendants.weekend : attendants.week) / crew) };
}
/** A manager's winter works, with the next zone of his plan planted with trees once what is left covers his reserve and the next loan payment. */
const planting = (who: ReliefPlan, works: NonNullable<Bot['works']>): NonNullable<Bot['works']> => (state, last) => {
  const order = works(state, last);
  if (!todaysGrounds(state)) return order;
  const { trees, reserve }: { trees: readonly number[]; reserve: number } = T.todaysGrounds.plans[who], zone = trees.find((z) => !state.trees.some((t) => t.zone === z));
  return zone === undefined || state.cash - T.shade.trees.price < reserve + state.loan.payment ? order : { ...order, plantTrees: zone };
};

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
      return relieving('cautious', state, running(CALENDARS.cautious, state, p));
    },
    works: planting('cautious', repairInOrder(REBUILD, 700_000)),
    buy: onceRebuilt(buyInOrder(['shuttle', 'campground', 'frontage'], 1_200_000)),
  },
  balanced: { name: 'balanced', policy: (state, last) => relieving('balanced', state, running(CALENDARS.balanced, state, balancedPolicy(state, last))), works: planting('balanced', repairInOrder(REBUILD, 150_000)), buy: onceRebuilt(buyInOrder(LAND, 800_000)) },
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
      return relieving('greedy', state, running(CALENDARS.greedy, state, p));
    },
    buy: () => [],
  },
  no_security: {
    name: 'no_security',
    policy: (state, last) => {
      const p = balancedPolicy(state, last);
      p.security.dayOfficers = 0;
      p.security.night = [0, 0, 0, 0, 0, 0];
      // The balanced manager's calendar and restrooms: only his security is different.
      return relieving('balanced', state, running(CALENDARS.balanced, state, p));
    },
    works: planting('balanced', repairInOrder(REBUILD, 150_000)),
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

// ---------------------------------------------------------------------------------------------------------------------------------
// Addendum 8: managers with something to buy. All start from the balanced manager with events and cards, at the run-down fair.

/** The order the builder buys in, best payback first as measured in results/66_projects.csv with the first five balance fixes on. */
export const BUILD_ORDER: readonly BigProjectId[] = ['glasshouse', 'square', 'stage', 'showcase', 'deck'];
/** What the balanced manager keeps back once the loan no longer needs it: the same reserve it keeps when buying land. */
const LATE_RESERVE = 800_000;
/** The free weekday that the giver picks: the second Wednesday, which has no card. */
export const COMMUNITY_DAY = 7;
/** Every pledge at once. Prize money is the middle size. The evening program goes to the Midway, the busiest zone at night. */
export const ALL_PLEDGES: NonNullable<ExtrasPlan['pledges']> = { prizes: 2, scholarships: true, community: COMMUNITY_DAY, bonus: true, evening: 2, trees: true };

/** The state as a manager sees it once the next fair is paid for, and whether it pays this winter. */
function afterUnlock(state: FairState): { unlock: boolean; state: FairState } {
  const unlock = unlockCheck(state).ready;
  return { unlock, state: unlock ? { ...state, cash: state.cash - T.later.unlock.price } : state };
}

/** Projects to buy this winter, in order, as far as the money goes above the reserve and the next loan payment. Repairs come first, land last. */
function projectsNow(state: FairState): BigProjectId[] {
  if (!rebuilt(state)) return [];
  const out: BigProjectId[] = [];
  let left = state.cash - LATE_RESERVE - state.loan.payment;
  for (const id of BUILD_ORDER) {
    if (state.bought?.projects.some((x) => x.id === id)) continue;
    const price = T.later.projects[id].price;
    // It saves up for the next one on the list and does not skip ahead.
    if (left < price) break;
    left -= price;
    out.push(id);
  }
  return out;
}

const calm = THEME_BOTS.balanced;
/** Buys nothing from Addendum 8 and pays for the next fair as soon as it can. */
const saver: Bot = {
  ...calm, name: 'saver',
  works: (s, last) => { const a = afterUnlock(s); return { ...calm.works!(a.state, last), unlock: a.unlock }; },
  buy: (s, last) => calm.buy(afterUnlock(s).state, last),
};
/** Buys the projects in order, then land, and pays for the next fair when it can. A project's free cooling takes the place of a station it would have paid for. */
const builder: Bot = {
  ...saver, name: 'builder',
  policy: (s, last) => {
    const p = calm.policy(s, last);
    for (const id of ['square', 'showcase'] as const) if (isOpen(s, id)) { const { zone, stations } = T.later[id]; p.cooling[zone] = Math.max(0, p.cooling[zone]! - stations); }
    // The $2 entry is what makes the glasshouse pay.
    if (isOpen(s, 'glasshouse')) p.extras = { ...p.extras, glassFee: true };
    return p;
  },
  works: (s, last) => { const a = afterUnlock(s); return { ...calm.works!(a.state, last), unlock: a.unlock, big: projectsNow(a.state) }; },
  buy: (s, last) => {
    const a = afterUnlock(s), big = projectsNow(a.state);
    // Land waits until every project has been bought.
    if ((s.bought?.projects.length ?? 0) + big.length < BUILD_ORDER.length) return [];
    return calm.buy({ ...a.state, cash: a.state.cash - big.reduce((n, id) => n + T.later.projects[id].price, 0) }, last);
  },
};

/** The four managers of Addendum 8. The older managers buy none of it. */
export const LATER_BOTS: Record<'saver' | 'builder' | 'giver' | 'showman', Bot> = {
  saver, builder,
  giver: { ...withEvents(builder, (p, s) => { if (s.loan.balance <= 0) p.extras = { ...p.extras, pledges: { ...ALL_PLEDGES } }; }), name: 'giver' },
  showman: { ...withEvents(builder, (p) => { p.extras = { ...p.extras, parade: { time: 'afternoon', days: [...EVERY_DAY], floats: T.later.parade.floats } }; }), name: 'showman' },
};

// ---------------------------------------------------------------------------------------------------------------------------------
// Addendum 9: the balanced manager with events and cards, and one way each of dealing with opening week. They need `balance.shakedown` on.

const inOpeningWeek = (name: string, plan: ShakedownPlan): Bot => ({ ...withEvents(THEME_BOTS.balanced, (p) => { p.shakedown = { ...plan }; }), name });
export const SHAKEDOWN_BOTS: Record<'nothing' | 'ignorer' | 'overtime' | 'walker' | 'inspector' | 'all', Bot> = {
  /** Lets the crews work through the list and pays for nothing extra. */
  nothing: inOpeningWeek('nothing', {}),
  /** Leaves every fault alone. The careless one. */
  ignorer: inOpeningWeek('ignorer', { crews: false }),
  /** Pays to be done fast: overtime on Wednesday night if anything is open, and the call-in bonus. */
  overtime: inOpeningWeek('overtime', { overtime: true, callIn: true }),
  /** Walks the grounds on Tuesday from the second season on. */
  walker: inOpeningWeek('walker', { walk: true }),
  /** Has every ride inspected before each opening. */
  inspector: inOpeningWeek('inspector', { inspection: true }),
  all: inOpeningWeek('all', { overtime: true, callIn: true, walk: true, inspection: true }),
};
