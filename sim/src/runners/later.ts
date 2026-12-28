/** Experiments 66 to 75 from Addendum 8: the next fair, things to buy, pledges and the parade. No file access. */
import { ALL_PLEDGES, COMMUNITY_DAY, LATER_BOTS, THEME_BOTS } from '../bots.ts';
import { TOP_FIVE } from '../core/balance.ts';
import { makeContext, seasonContexts } from '../core/context.ts';
import { simulateDay } from '../core/day.ts';
import { BIG_PROJECTS, OWN_RIDES, insurancePays, noPurchases } from '../core/later.ts';
import { parcelEffects } from '../core/policy.ts';
import { runFair } from '../core/run.ts';
import type { Bot, YearLog } from '../core/run.ts';
import { foodMarkets } from '../core/vendors.ts';
import { priceOf } from '../core/offseason.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { BigProjectId, ExtrasPlan, FairState, ParadeTime, Policy, SeasonResult, Works } from '../core/types.ts';
import { plus, rundownWith } from './balance.ts';
import type { On } from './balance.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, quantile, seeds, share } from './stats.ts';

const L = T.later;
const pc = (x: number, d = 1) => +(100 * x).toFixed(d) + 0;
const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const mil = (x: number, d = 2) => fix(x / 1e6, d);
const dollars = (x: number) => Math.round(x / 1000) * 1000 + 0;
/** One standard error of a mean. */
const se = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)) / Math.max(1, xs.length - 1)); };
const ALL_DAYS = Array.from({ length: T.calendar.seasonDays }, (_, i) => i);
interface Part { tables: Table[]; metrics: Record<string, number> }

/** The two games compared throughout: today's, and the one with the first five balance fixes. */
export const GAMES: [string, string, On][] = [['five', 'fixes 1 to 5 on', TOP_FIVE], ['none', 'no fixes on', []]];
/** Names to try as the bar for the next fair. */
export const BARS = [0.9, 0.94, 0.95, 0.96, 0.97, 0.98, 1, 1.05, 1.1];
/** The whole list in section 10 of the addendum: projects, rides and buses. */
export const LIST_PRICE = 12_600_000;
const NEVER = 99;

/** What the tables need from one run of a manager. */
interface Life {
  fired: boolean; /** First season on whose closing day each condition held, and all three. */ cash: number; name: number; ready: number;
  /** First season with the loan clear and the money there, by name bar. */ bars: number[];
  topName: number; endName: number;
  /** After 10 and after 15 seasons: earned before Addendum 8 costs, one-time spending, yearly costs, income, the unlock, land, cash left. A fired run keeps its last numbers. */
  at: { earned: number; once: number; yearly: number; income: number; unlock: number; land: number; left: number; projects: number }[];
  satisfaction: number;
}
function life(years: YearLog[], fired: boolean): Life {
  const first = (f: (y: YearLog) => boolean) => years.find(f)?.year ?? NEVER;
  const names = years.map((_, i) => (i === 0 ? T.starts.rundown.reputation : years[i - 1]!.reputation));
  // The money on closing day, before the winter's shopping.
  const at = [10, 15].map((end) => {
    const ys = years.filter((y) => y.year <= end), last = ys.at(-1)!;
    let land = 0;
    ys.forEach((y, i) => { const had = i ? ys[i - 1]!.next.parcels.map((x) => x.id) : []; for (const x of y.next.parcels) if (!had.includes(x.id)) land += priceOf(x.id); });
    const yearly = ys.reduce((a, y) => a + (y.season.costs.extras ?? 0), 0), own = last.next.bought;
    return {
      earned: ys.reduce((a, y) => a + y.season.net, 0) + yearly, once: own?.spent ?? 0, yearly, income: ys.reduce((a, y) => a + (y.season.revenue.extras ?? 0), 0),
      unlock: own?.unlocked && own.unlocked <= end ? L.unlock.price : 0, land, left: last.cash, projects: own?.projects.length ?? 0,
    };
  });
  return {
    fired, cash: first((y) => y.unlock.loan && y.unlock.cash), name: first((y) => y.unlock.name), ready: first((y) => y.unlock.ready),
    bars: BARS.map((bar) => years.find((y, i) => y.unlock.loan && y.unlock.cash && names[i]! >= bar)?.year ?? NEVER),
    topName: Math.max(...years.map((y) => y.reputation)), endName: years.at(-1)!.reputation, at, satisfaction: years.at(-1)!.season.satisfaction,
  };
}
const lives = (n: number, bot: Bot, on: On, years = 15, loan = true): Life[] => seeds(n).map((s) => { const r = runFair(s, bot, years, rundownWith(s, on), !loan); return life(r.years, r.final.fired); });
/** Median season over every run, with runs that never get there counted as later than any season. */
const middle = (xs: number[]): number => quantile(xs, 0.5);
const season = (x: number): Cell => (x > 15 ? 'never' : fix(x, 1));

/** The giver and the showman in one. Not a manager of the game: it only shows how high the name can go. */
const both = plus(LATER_BOTS.giver, (p) => { p.extras = { ...p.extras, parade: { time: 'afternoon', days: ALL_DAYS, floats: L.parade.floats } }; });
/**
 * A plan that puts guests first, found by trying one setting at a time for the best name with $5.0 million in the bank. Not a manager of
 * the game either: it stands for a very good player. Low commission, more staff and officers, eight cheap fair-run stands, little marketing.
 */
const guestFirst = plus(LATER_BOTS.saver, (p) => {
  p.commission = 0.1; p.staff = { gate: 1.4, sanitation: 1.5, maintenance: 1.8 }; p.cooling = [1, 1, 1, 1, 1, 0]; p.parkAndRide = Array(12).fill(0); p.attendants = Array(12).fill(1);
  p.ownStands = 8; p.ownStandPrice = 0.6; p.security.night = p.security.night.map((x) => x * 1.3); p.security.dayOfficers *= 1.5; p.marketing *= 0.3;
  p.extras = { pledges: { bonus: true }, parade: { time: 'afternoon', days: ALL_DAYS, floats: L.parade.floats } };
});
/** The bar for the name that Part 8 suggested, in use since December 28, 2026, and one that nobody reaches, to see what a fair could pay for if it never does. */
export const SUGGESTED_BAR = 0.95;
const OUT_OF_REACH = 99;
function withBar<X>(bar: number, play: () => X): X {
  const U = L.unlock as { name: number }, was = U.name;
  U.name = bar;
  try { return play(); } finally { U.name = was; }
}

/** 66 and 70. Four managers with and without the five fixes. */
export function managersLab(n: number): Part {
  const M: Record<string, number> = {}, few = Math.max(12, Math.round(n / 5)), names = ['saver', 'builder', 'giver', 'showman', 'guest-first'] as const, botOf = (who: (typeof names)[number]) => (who === 'guest-first' ? guestFirst : LATER_BOTS[who]), paid: Cell[][] = [];
  const first: Cell[][] = [], bars: Cell[][] = [], money: Cell[][] = [], half: Cell[][] = [], tops: Cell[][] = [];
  for (const [g, label, on] of GAMES) for (const who of names) {
    // `ps` is the game as it is: the manager pays for the next fair when it can. `rs` are the same runs with nobody paying, for the tables that ask what could be paid for.
    const ps = lives(few, botOf(who), on), rs = withBar(OUT_OF_REACH, () => lives(few, botOf(who), on)), by = (f: (r: Life) => number, y: number, xs = ps) => share(xs.map((r) => f(r) <= y)), k = `next_${g}_${who}`;
    M[`${k}_median`] = middle(ps.map((r) => r.ready)); M[`${k}_10`] = by((r) => r.ready, 10); M[`${k}_15`] = by((r) => r.ready, 15);
    M[`${k}_cash`] = middle(ps.map((r) => r.cash)); M[`${k}_fired`] = share(ps.map((r) => r.fired));
    M[`${k}_top`] = quantile(ps.map((r) => r.topName), 0.5); M[`${k}_most`] = Math.max(...ps.map((r) => r.topName)); M[`${k}_name`] = quantile(ps.filter((r) => !r.fired).map((r) => r.endName), 0.5);
    first.push([label, who, pc(M[`${k}_fired`]!), season(M[`${k}_median`]!), pc(M[`${k}_10`]!), pc(M[`${k}_15`]!), season(M[`${k}_cash`]!), pc(by((r) => r.cash, 10)), pc(by((r) => r.cash, 15)), fix(M[`${k}_top`]!, 3), fix(M[`${k}_most`]!, 3)]);
    const row: Cell[] = [label, who];
    BARS.forEach((bar, i) => { M[`${k}_bar${bar}`] = middle(rs.map((r) => r.bars[i]!)); M[`${k}_bar${bar}_15`] = by((r) => r.bars[i]!, 15, rs); row.push(`${season(M[`${k}_bar${bar}`]!)} (${Math.round(100 * M[`${k}_bar${bar}_15`]!)}%)`); });
    bars.push(row);
    [10, 15].forEach((end, i) => {
      const a = (f: (x: Life['at'][0]) => number) => avg(ps, (r) => f(r.at[i]!)), earned = a((x) => x.earned), once = a((x) => x.once), yearly = a((x) => x.yearly), left = a((x) => x.left), unlock = a((x) => x.unlock), land = a((x) => x.land);
      M[`${k}_earned${end}`] = earned; M[`${k}_once${end}`] = once; M[`${k}_yearly${end}`] = yearly; M[`${k}_left${end}`] = left; M[`${k}_income${end}`] = a((x) => x.income);
      money.push([label, who, end, mil(earned), mil(once), mil(yearly), mil(a((x) => x.income)), mil(unlock), mil(land), mil(T.loan.startCash + earned - once - yearly - unlock - land - left), mil(left)]);
    });
    if (who !== 'guest-first') {
      M[`${k}_unpaidfired`] = share(rs.map((r) => r.fired));
      paid.push([label, who, season(M[`${k}_median`]!), pc(M[`${k}_10`]!), pc(M[`${k}_15`]!), pc(M[`${k}_fired`]!), pc(M[`${k}_unpaidfired`]!), mil(avg(ps, (r) => r.at[1]!.once)), mil(avg(ps, (r) => r.at[1]!.left))]);
    }
    if (who === 'saver') for (const [i, end] of [[0, 10], [1, 15]] as const) {
      // The saver has bought none of it, so its cash is what the list could have had. Land is a choice as well, so it is counted both ways.
      const enough = (f: (x: Life['at'][0]) => number, x: number) => share(rs.map((r) => !r.fired && f(r.at[i]!) >= x)), cash = (x: Life['at'][0]) => x.left, free = (x: Life['at'][0]) => x.left + x.land;
      const need = [L.unlock.price, LIST_PRICE / 2, L.unlock.price + LIST_PRICE / 2];
      M[`half_${g}_${end}`] = quantile(rs.map((r) => free(r.at[i]!)), 0.5); M[`half_${g}_${end}_both`] = enough(free, need[2]!); M[`half_${g}_${end}_unlock`] = enough(free, need[0]!); M[`half_${g}_${end}_land`] = enough(cash, need[2]!);
      half.push([label, end, mil(quantile(rs.map((r) => cash(r.at[i]!)), 0.5)), ...need.map((x) => pc(enough(cash, x))), mil(M[`half_${g}_${end}`]!), ...need.map((x) => pc(enough(free, x)))]);
    }
  }
  // How high can a name go? Money is no object here, so a plan that would go broke still shows its name.
  const some = Math.max(8, Math.min(40, Math.round(n / 25)));
  for (const [label, key, bot] of [['Balanced manager', 'balanced', THEME_BOTS.balanced], ['Builder', 'builder', LATER_BOTS.builder], ['Giver', 'giver', LATER_BOTS.giver], ['Giver with a daily parade', 'both', both], ['Guest-first plan', 'guest', guestFirst]] as const) {
    const rs = lives(some, bot, TOP_FIVE, 15, false);
    M[`top_${key}`] = quantile(rs.map((r) => r.topName), 0.5); M[`top_${key}_most`] = Math.max(...rs.map((r) => r.topName));
    tops.push([label, fix(quantile(rs.map((r) => r.endName), 0.5), 3), fix(M[`top_${key}`]!, 3), fix(M[`top_${key}_most`]!, 3), fix(avg(rs, (r) => r.satisfaction), 1), mil(avg(rs, (r) => r.at[1]!.earned - r.at[1]!.yearly))]);
  }
  M.next_seeds = few; M.top_seeds = some;
  return { metrics: M, tables: [
    { id: '66a_next_fair', title: 'When each manager can first pay for the next fair', note: `Run-down start with the loan, 15 seasons, ${few} seeds, the same ones in every row, with the bar for the name at ${L.unlock.name.toFixed(2)}. All three conditions have to hold on one closing day, and the manager then pays. A fired run counts as never unless it got there first. Guest-first is not a manager of the game. It is a plan found by trial for a high name, and stands for a very good player. "Money and loan alone" leaves out the name.`,
      columns: ['game', 'manager', 'fired %', 'median season', 'by season 10 %', 'by season 15 %', 'money and loan alone: median season', 'by season 10 %', 'by season 15 %', 'best name in a run, median', 'best name in any run'], rows: first },
    { id: '66b_name_bar', title: 'The same with another bar for the name', note: 'The same seeds with nobody paying for the next fair, so that a higher bar can be read as well. Median season in which the loan is cleared, $5.0 million is in the bank and the name is at the bar, and in brackets the share of runs that get there within 15 seasons.', columns: ['game', 'manager', ...BARS.map((b) => b.toFixed(2))], rows: bars },
    { id: '66c_lower_bar', title: `Played again with the bar at ${SUGGESTED_BAR.toFixed(2)}`, note: 'The manager pays the $5.0 million when it can. Bought and left are after 15 seasons, in millions, means over every run.', columns: ['game', 'manager', 'median season', 'by season 10 %', 'by season 15 %', 'fired %', 'fired % when nobody unlocks', 'Addendum 8: bought', 'left in the bank'], rows: paid },
    { id: '66d_best_name', title: 'How high the name can go', note: `Fixes 1 to 5 on, run-down start, 15 seasons, no loan and no limit on money, ${some} seeds. An average score of ${fix(T.satisfaction.reference + (1.1 - 1) / T.reputation.perPoint, 1)} holds a name of 1.10.`, columns: ['plan', 'name after 15 seasons', 'best name in a run, median', 'best name in any run', 'satisfaction, season 15', 'net over 15 seasons, $M'], rows: tops },
    { id: '70a_money', title: 'Where the money goes, in millions of dollars', note: `Same runs as the first table, means over every run. A fired run keeps the totals it had. "Earned" is net before Addendum 8's yearly costs, and it includes what Addendum 8 brings in, which is also shown on its own.`,
      columns: ['game', 'manager', 'after season', 'earned', 'Addendum 8: bought', 'Addendum 8: yearly costs', 'of earned, from Addendum 8', 'next fair', 'land', 'loan, repairs and the rest', 'left in the bank'], rows: money },
    { id: '70b_enough', title: 'Is there money for the next fair and half the list?', note: `The saver's money if it does not pay for the next fair. Half the list is $${(LIST_PRICE / 2e6).toFixed(1)} million, and with the next fair $${((LIST_PRICE / 2 + L.unlock.price) / 1e6).toFixed(1)} million. The last four columns add back what it spent on land. Yearly costs of the things bought are not taken off. A fired run counts as no.`,
      columns: ['game', 'after season', 'median cash', 'pays for the next fair %', 'pays for half the list %', 'pays for both %', 'median cash with no land bought', 'pays for the next fair %', 'pays for half the list %', 'pays for both %'], rows: half },
  ] };
}

/** A fair the balanced manager has run for ten seasons with no loan: rebuilt, with all or most of its land. The late game starts here. */
interface Late { seed: number; state: FairState }
const lateFairs = (n: number, on: On): Late[] => seeds(n).map((seed) => ({ seed, state: runFair(seed, THEME_BOTS.balanced, 10, rundownWith(seed, on), true).final }));

/** A manager that carries on as before, with one thing changed. */
interface Change { plan?: ExtrasPlan; buy?: Partial<Works>; policy?: (p: Policy, s: FairState) => void }
const YEARS = 9;
/** What a season of the late game is boiled down to. */
interface Late1 { net: number; visitors: number; satisfaction: number; name: number; route: number; off: number; food: number; books: NonNullable<SeasonResult['extras']> }
function carryOn(late: Late[], change: Change): Late1[][] {
  const base = THEME_BOTS.balanced;
  const bot: Bot = {
    // Land is finished with, so that nothing else changes hands.
    ...base, buy: () => [],
    policy: (s, last) => { const p = base.policy(s, last); p.extras = structuredClone(change.plan ?? {}); change.policy?.(p, s); return p; },
    works: (s, last) => ({ ...base.works!(s, last), ...(s.bought?.projects.length || s.bought?.rides.length || s.bought?.buses ? {} : change.buy) }),
  };
  return late.map(({ seed, state }) => runFair(seed, bot, YEARS, state, true).years.map(({ season: r, next }) => ({
    net: r.net, visitors: r.visitors, satisfaction: r.satisfaction, name: next.reputation, route: r.days.reduce((a, d) => a + d.extras!.routeFood, 0), off: r.days.reduce((a, d) => a + d.extras!.otherFood, 0), food: r.foodSpend, books: r.extras!,
  })));
}
/** Paired change in a season's figure, averaged over seasons `from` to `to` (0 is the first), with its standard error. */
function change(a: Late1[][], b: Late1[][], f: (x: Late1) => number, from: number, to = YEARS - 1): { by: number; se: number } {
  const xs = a.map((run, i) => mean(run.slice(from, to + 1).map((x, y) => f(x) - f(b[i]![from + y]!))));
  return { by: mean(xs), se: se(xs) };
}
/** What a purchase adds each season once it is open and nothing is being built, the seasons before that, and its payback. */
function worth(a: Late1[][], b: Late1[][], winters: number, price: number) {
  const from = winters + 1, gain = change(a, b, (x) => x.net, from), building = change(a, b, (x) => x.net, 1, winters).by * winters;
  return { gain: gain.by, se: gain.se, building, payback: gain.by > 0 ? winters + Math.max(0, price - building) / gain.by : Infinity, visitors: change(a, b, (x) => x.visitors, from).by, points: change(a, b, (x) => x.satisfaction, from).by };
}
const seasons = (x: number): Cell => (x > 200 ? 'never' : fix(x, 1));

/** 67 to 69 and 71 to 73. One thing at a time at a fair the balanced manager has finished rebuilding. */
export function lateLab(n: number): Part {
  const M: Record<string, number> = {}, few = Math.max(8, Math.min(100, Math.round(n * 0.1)));
  const projects: Cell[][] = [], pledges: Cell[][] = [], parades: Cell[][] = [], owned: Cell[][] = [], rent: Cell[][] = [];
  let quickest = Infinity, changed = 0;
  const parts: Cell[][] = [];
  for (const [g, label, on] of GAMES) {
    const late = lateFairs(few, on), base = carryOn(late, {}), keep = (k: string, w: ReturnType<typeof worth>) => {
      M[`buy_${g}_${k}`] = w.gain; M[`buy_${g}_${k}_se`] = w.se; M[`buy_${g}_${k}_payback`] = Math.min(9999, w.payback);
      if (w.payback < quickest) { quickest = w.payback; }
      return w;
    };
    // Nothing bought: the empty plan has to match the manager that has no plan at all.
    late.forEach(({ seed, state }, i) => { const r = runFair(seed, { ...THEME_BOTS.balanced, buy: () => [] }, 3, state, true); if (r.years.some((y, k) => y.season.net !== base[i]![k]!.net)) changed++; });
    M[`late_${g}_net`] = avg(base.flat(), (x) => x.net); M[`late_${g}_visitors`] = avg(base.flat(), (x) => x.visitors); M[`late_${g}_name`] = avg(base.map((r) => r.at(-1)!), (x) => x.name);

    // Projects. Free cooling takes the place of stations the manager would have paid for.
    const spare = (id: 'square' | 'showcase') => (p: Policy, s: FairState) => { if (s.bought?.projects.some((x) => x.id === id && x.opensYear <= s.year)) p.cooling[L[id].zone] = Math.max(0, p.cooling[L[id].zone]! - L[id].stations); };
    const office = carryOn(late, { plan: { office: true } });
    const rows: [string, string, BigProjectId, ExtrasPlan, ((p: Policy, s: FairState) => void) | undefined, Late1[][]][] = [
      ...BIG_PROJECTS.map((id): [string, string, BigProjectId, ExtrasPlan, ((p: Policy, s: FairState) => void) | undefined, Late1[][]] => [L.projects[id].name, id, id, {}, id === 'square' || id === 'showcase' ? spare(id) : undefined, base]),
      ['Glasshouse with the $2 entry', 'glassfee', 'glasshouse', { glassFee: true }, undefined, base],
      ['Showcase at a 15% food hall rate', 'show15', 'showcase', { hallRate: 0.15 }, spare('showcase'), base],
      ['Showcase at a 25% food hall rate', 'show25', 'showcase', { hallRate: 0.25 }, spare('showcase'), base],
      ['Showcase, against a fair that already runs the events office', 'showoffice', 'showcase', { office: true }, spare('showcase'), office],
    ];
    for (const [name, key, id, plan, policy, against] of rows) {
      const runs = carryOn(late, { plan, buy: { big: [id] }, policy }), P = L.projects[id], w = keep(key, worth(runs, against, P.winters, P.price)), from = P.winters + 1;
      projects.push([label, name, mil(P.price), dollars(w.building), dollars(w.gain), dollars(w.se), seasons(w.payback), Math.round(w.visitors), fix(w.points)]);
      const books = (f: (b: Late1['books']) => number) => dollars(avg(runs.flatMap((r) => r.slice(from)), (x) => f(x.books)));
      if (key === id || key === 'glassfee') parts.push([label, name, books((b) => b.income.hall + b.income.glasshouse + b.income.rides), books((b) => b.costs.projects + b.costs.air), dollars(w.gain) - books((b) => b.income.hall + b.income.glasshouse + b.income.rides) + books((b) => b.costs.projects + b.costs.air)]);
    }

    {
      const bare = late.map((x) => ({ ...x, state: { ...x.state, parcels: [] } })), P = L.projects.deck, w = worth(carryOn(bare, { buy: { big: ['deck'] } }), carryOn(bare, {}), P.winters, P.price);
      M[`buy_${g}_deckbare`] = w.gain;
      projects.push([label, 'Parking deck, at the same fair with no land bought', mil(P.price), dollars(w.building), dollars(w.gain), dollars(w.se), seasons(w.payback), Math.round(w.visitors), fix(w.points)]);
    }

    // Rides and buses
    for (const id of OWN_RIDES) {
      const R = L.rides.list[id], w = keep(`ride_${id}`, worth(carryOn(late, { buy: { ownRides: [id] } }), base, 0, R.price));
      owned.push([label, R.name, mil(R.price), dollars(R.sales), dollars(w.gain), dollars(w.se), seasons(w.payback)]);
    }
    const lots = (n: number) => (p: Policy) => { p.parkAndRide = Array(12).fill(n); };
    for (const [name, key, policy] of [['Bus fleet, weekend lots as the balanced manager runs them', 'bus', undefined], ['Bus fleet, one lot every day', 'bus1', lots(1)], ['Bus fleet, two lots every day', 'bus2', lots(2)]] as const) {
      const against = policy ? carryOn(late, { policy }) : base, w = keep(key, worth(carryOn(late, { buy: { buses: true }, policy }), against, 0, L.buses.price));
      owned.push([label, name, mil(L.buses.price), '', dollars(w.gain), dollars(w.se), seasons(w.payback)]);
    }

    // Pledges: every season from the first, measured once their effect has settled.
    const pledge = (name: string, key: string, plan: NonNullable<ExtrasPlan['pledges']>, own: string, number: (a: Late1[][], b: Late1[][]) => string, policy?: Change['policy'], against = base) => {
      const runs = carryOn(late, { plan: { pledges: plan }, policy }), gain = change(runs, against, (x) => x.net, 3), v = change(runs, against, (x) => x.visitors, 3), cost = avg(runs.flat(), (x) => x.books.costs.pledges + x.books.forgone);
      M[`pledge_${g}_${key}`] = gain.by; M[`pledge_${g}_${key}_se`] = gain.se; M[`pledge_${g}_${key}_visitors`] = v.by; M[`pledge_${g}_${key}_cost`] = cost;
      M[`pledge_${g}_${key}_name`] = change(runs, against, (x) => x.name, YEARS - 1).by; M[`pledge_${g}_${key}_points`] = change(runs, against, (x) => x.satisfaction, 3).by;
      pledges.push([label, name, dollars(cost), own, number(runs, against), Math.round(v.by), fix(M[`pledge_${g}_${key}_points`]!), fix(M[`pledge_${g}_${key}_name`]!, 3), dollars(gain.by + cost), dollars(gain.by), dollars(gain.se)]);
    };
    const signed = (x: number, d: number, unit = '') => `${x >= 0 ? '+' : ''}${x.toFixed(d)}${unit}`;
    const crowd = (a: Late1[][], b: Late1[][]) => signed((100 * change(a, b, (x) => x.visitors, 3).by) / avg(b.flat(), (x) => x.visitors), 2, '% visitors');
    const points = (a: Late1[][], b: Late1[][]) => signed(change(a, b, (x) => x.satisfaction, 3).by, 2, ' points');
    const name = (a: Late1[][], b: Late1[][]) => signed(change(a, b, (x) => x.name, 3).by, 4, ' on the name');
    for (const k of [1, 2, 3] as const) pledge(`Prize money, $${L.pledges.prizes.cost[k - 1]!.toLocaleString('en-US')}`, `prizes${k}`, { prizes: k }, `barn days +${100 * L.pledges.prizes.draw[k - 1]!}%`, crowd);
    pledge('Youth scholarships', 'scholarships', { scholarships: true }, 'name climbs faster, top 1.25', name);
    pledge('Free community day', 'community', { community: COMMUNITY_DAY }, 'next season +1%', crowd);
    pledge('Staff bonus pool', 'bonus', { bonus: true }, 'service +5%, +0.5 points', points);
    pledge('Supervised evening program', 'evening', { evening: 2 }, 'tension 12% slower on the Midway', () => 'see table 74');
    pledge('Park and tree fund', 'trees', { trees: true }, 'a tenth more shade in the park', points);
    const grove = (s: FairState): FairState => ({ ...s, trees: [0, 1, 2].map((zone) => ({ zone, planted: s.year })) }), planted = late.map((x) => ({ ...x, state: grove(x.state) }));
    {
      const a = carryOn(planted, { plan: { pledges: { trees: true } } }), b = carryOn(planted, {}), d = change(a, b, (x) => x.net, 1), v = change(a, b, (x) => x.visitors, 1);
      M[`pledge_${g}_grove`] = d.by;
      pledges.push([label, 'Park and tree fund, trees just planted in three zones', L.pledges.trees.cost, 'trees a season sooner', signed(change(a, b, (x) => x.satisfaction, 1).by, 2, ' points'), Math.round(v.by), fix(change(a, b, (x) => x.satisfaction, 1).by), fix(change(a, b, (x) => x.name, YEARS - 1).by, 3), dollars(d.by + L.pledges.trees.cost), dollars(d.by), dollars(d.se)]);
    }
    pledge('All six, middle prize', 'all', { ...ALL_PLEDGES }, 'all of them', points);

    // The parade
    const none = carryOn(late, { plan: { parade: { time: 'afternoon', days: [], floats: 0 } } });
    // Floats change the books and nothing else, so the runs without them are the same runs with that income taken off.
    const pay = L.parade.floats * L.parade.floatPay, shown = { morning: '11 a.m.', afternoon: '2 p.m.', dusk: 'Dusk' }, ran = {} as Record<ParadeTime, Late1[][]>;
    for (const time of ['morning', 'afternoon', 'dusk'] as ParadeTime[]) {
      const runs = ran[time] = carryOn(late, { plan: { parade: { time, days: ALL_DAYS, floats: L.parade.floats } } }), k = `parade_${g}_${time}`;
      // The first season is the parade alone, before the name has moved.
      const now = change(runs, none, (x) => x.net, 0, 0), later = change(runs, none, (x) => x.net, 3), rel = (f: (x: Late1) => number) => (100 * change(runs, none, f, 0, 0).by) / avg(none.map((r) => r[0]!), f);
      M[k] = later.by; M[`${k}_se`] = later.se; M[`${k}_first`] = now.by; M[`${k}_points`] = change(runs, none, (x) => x.satisfaction, 0, 0).by; M[`${k}_visitors`] = change(runs, none, (x) => x.visitors, 3).by; M[`${k}_route`] = rel((x) => x.route); M[`${k}_off`] = rel((x) => x.off);
      for (const floats of [0, L.parade.floats]) {
        const less = floats ? 0 : pay;
        parades.push([label, shown[time], floats, Math.round(change(runs, none, (x) => x.visitors, 0, 0).by), Math.round(M[`${k}_visitors`]!), fix(M[`${k}_points`]!), fix(M[`${k}_route`]!), fix(M[`${k}_off`]!), dollars(now.by - less), dollars(later.by - less), dollars(later.se)]);
      }
    }
    for (const time of ['morning', 'dusk'] as const) { const d = change(ran.afternoon, ran[time], (x) => x.net, 0); M[`parade_${g}_over_${time}`] = d.by; M[`parade_${g}_over_${time}_se`] = d.se; }

    // Off-season rentals
    {
      const w = change(office, base, (x) => x.net, 0); M[`office_${g}`] = w.by;
      rent.push([label, 'Events office, three halls', dollars(avg(office.flat(), (x) => x.books.income.rentals)), L.office.cost, dollars(w.by)]);
    }
  }
  M.buy_quickest = quickest; M.buy_changed = changed; M.late_seeds = few;
  return { metrics: M, tables: [
    { id: '67a_projects', title: 'What each project adds, bought on its own', note: `The balanced manager's own fair after ten seasons, all repairs done, ${few} paired seeds. The project is bought in the first winter. "While building" is the change in net over the seasons that lose crowd to the works, with upkeep if it is already open. After that comes the change in each season's net, upkeep paid. Payback counts from the purchase. The fair's free cooling replaces stations the manager had to pay for.`,
      columns: ['game', 'project', 'price $M', 'while building $', 'change in a season\'s net $', '+-', 'payback, seasons', 'visitors', 'satisfaction'], rows: projects },
    { id: '67b_project_books', title: 'The same, split up', note: 'Per season once open. "Everything else" is the change in every other line of the books: a larger or happier crowd, longer stays, saved stations, and sales lost by other stands and rides.', columns: ['game', 'project', 'its own income $', 'upkeep and running cost $', 'everything else $'], rows: parts },
    { id: '68_pledges', title: 'What each pledge costs and brings', note: `Same fairs, ${few} paired seeds. Paid every season. Seasons 4 to 9 of paying, except the row with trees, which starts at once. The community day costs the gate it gives up. "Worth" is the change in net before the pledge is paid.`,
      columns: ['game', 'pledge', 'cost a year $', 'what it is meant to lift', 'measured', 'visitors', 'satisfaction', 'name after nine seasons', 'worth a season $', 'net after its cost $', '+-'], rows: pledges },
    { id: '69_parade', title: 'A parade every day, by hour', note: `Same fairs, ${few} paired seeds, against no parade. Sales are food sales on the route and at every other stand, in the first season, before the fair's name has moved. "Later" is seasons 4 to 9.`,
      columns: ['game', 'hour', 'floats', 'visitors, first season', 'visitors later', 'satisfaction, first season', 'route sales %', 'other sales %', 'first season net $', 'later net $', '+-'], rows: parades },
    { id: '71_owned', title: 'Owning rides and buses', note: `Same fairs, ${few} paired seeds. The change in net is after upkeep and crew.`, columns: ['game', 'purchase', 'price $M', 'ticket sales at today\'s crowd $', 'change in a season\'s net $', '+-', 'payback, seasons'], rows: owned },
    { id: '72_rentals', title: 'Off-season rentals', note: `Same fairs. The Showcase adds $${L.office.showcase.toLocaleString('en-US')} more, see table 67a. This is on top of the off-season rentals already in the model, $${(T.money.rentals / 1e6).toFixed(1)} million a year with every hall open.`, columns: ['game', 'plan', 'rent $', 'office $', 'change in a season\'s net $'], rows: rent },
  ] };
}

/** 73. Would insurance have paid? Weather only, so it needs no fair. */
export function insuranceLab(n: number): Part {
  const years = seeds(Math.max(200, 4 * n)).map((s) => seasonContexts(s, 1)), M: Record<string, number> = {}, rows: Cell[][] = [];
  for (const [label, key, wash] of [['A storm closes the grounds for any part of the day', 'any', false], ['Washouts only', 'wash', true]] as const) {
    const paid = years.map((y) => insurancePays(y.days.map((d) => ({ dow: d.dow, weather: wash && !d.washout ? 'fine' as const : d.weather })))), a = mean(paid);
    M[`insure_${key}`] = a;
    rows.push([label, Math.round(a), pc(share(paid.map((x) => x > 0))), Math.round(a - L.insurance.premium), Math.round(a - L.insurance.withClause), ...['kind', 'typical', 'rough'].map((k) => Math.round(mean(paid.filter((_, i) => years[i]!.summer === k))))]);
  }
  return { metrics: M, tables: [{ id: '73_insurance', title: 'Rain insurance', note: `${years.length.toLocaleString('en-US')} summers. The game uses the first row.`, columns: ['what counts', 'paid in an average season $', 'seasons with a payment %', `net at $${L.insurance.premium.toLocaleString('en-US')}`, `net at $${L.insurance.withClause.toLocaleString('en-US')}`, 'paid in a kind summer', 'typical', 'rough'], rows }] };
}

/** 74. The supervised evening program, night by night, against the same nights without it. */
export function eveningLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], nights = Math.max(200, 2 * n), names = T.zones.names, late = lateFairs(Math.max(8, Math.min(40, Math.round(n / 25))), TOP_FIVE);
  let worst = 0, helped = Infinity;
  for (const [label, scale] of [['the balanced manager\'s officers', 1], ['half the officers', 0.5]] as const) for (const zone of [2, 1]) {
    const count = [names.map(() => 0), names.map(() => 0)], tension = [names.map(() => 0), names.map(() => 0)], gone = [0, 0];
    for (let i = 0; i < nights; i++) {
      const { state } = late[i % late.length]!, f = { ...state, bought: state.bought ?? noPurchases() }, seed = 5000 + i, d = i % 2 ? 10 : 2;
      [undefined, zone].forEach((evening, k) => {
        const p = THEME_BOTS.balanced.policy(f, null);
        p.security.night = p.security.night.map((x) => x * scale);
        p.extras = evening === undefined ? {} : { pledges: { evening } };
        const r = simulateDay(f, p, foodMarkets(f, p), parcelEffects(f), makeContext(seed, 1, d, 'fine'));
        for (const x of r.incidents) count[k]![x.zone]!++;
        r.peakTension.forEach((t, z) => { tension[k]![z]! += t / nights; });
        gone[k]! += r.eveningUnsupervised / nights;
      });
    }
    const [off, on] = count as [number[], number[]], per = (x: number) => fix((100 * x) / nights, 2), rest = (xs: number[]) => xs.reduce((a, x, z) => a + (z === zone ? 0 : x), 0);
    const key = `evening_${scale}_${zone}`;
    M[`${key}_off`] = off[zone]! / nights; M[`${key}_on`] = on[zone]! / nights; M[`${key}_rest_off`] = rest(off) / nights; M[`${key}_rest_on`] = rest(on) / nights;
    M[`${key}_worst`] = Math.max(...names.map((_, z) => (z === zone ? -1 : on[z]! - off[z]!)));
    worst = Math.max(worst, M[`${key}_worst`]!); if (off[zone]! > 0) helped = Math.min(helped, off[zone]! - on[zone]!);
    rows.push([label, names[zone]!, per(off[zone]!), per(on[zone]!), per(rest(off)), per(rest(on)), Math.round(tension[0]![zone]!), Math.round(tension[1]![zone]!), Math.round(gone[0]!), Math.round(gone[1]!)]);
  }
  M.evening_worst = worst; M.evening_helped = helped; M.evening_nights = nights;
  return { metrics: M, tables: [{ id: '74_evening', title: 'The supervised evening program on fine Friday and Saturday nights', note: `The late fair with fixes 1 to 5 on, ${nights.toLocaleString('en-US')} paired nights a row. Incidents are per 100 nights. The unsupervised crowd is shown to prove that the program does not change who comes.`,
    columns: ['officers', 'program in', 'incidents there, without', 'with', 'incidents elsewhere, without', 'with', 'peak tension there, without', 'with', 'unsupervised teens in the evening, without', 'with'], rows }] };
}

/** Every experiment of Addendum 8. */
export function runLaterLab(n = 1000): Lab {
  const parts = [managersLab(n), lateLab(n), insuranceLab(n), eveningLab(n)];
  return { tables: parts.flatMap((x) => x.tables), metrics: Object.assign({}, ...parts.map((x) => x.metrics)) };
}

