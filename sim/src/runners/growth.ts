/** Experiments 17 to 24 from Addendum 2: the run-down start, grades, variety, halls, own stands and sponsors. No file access. */
import { TUNABLES as T } from '../tunables.ts';
import { BOTS } from '../bots.ts';
import { makeContext, seasonContexts } from '../core/context.ts';
import { apportion, highestRentMix, overSaturation } from '../core/halls.ts';
import { winter } from '../core/offseason.ts';
import { earlierFair as newFair } from './earlier.ts';
import { defaultPolicy } from '../core/policy.ts';
import { lineupIndex, makeLineup, matchedMix, rideMultipliers, smallChildChoice, todayLineup } from '../core/rides.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { closedLots, projectPrice } from '../core/site.ts';
import { assetOffer, bidChance, openingDeals, sponsorIncome } from '../core/sponsors.ts';
import { dealItems, rateFor, side } from '../core/vendors.ts';
import type { AssetId, DayContext, DayResult, FairState, Policy, SeasonResult, Weather } from '../core/types.ts';
import { SATURDAY, TUESDAY, avg, fiveYear, foodOf, runDay, slim, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, quantile, seeds, share } from './stats.ts';

const pc = (x: number) => +(100 * x).toFixed(1);
const YEARS = 10;

/** The `today` fair with the new systems switched on, optionally altered before play. */
export function liveToday(seed: number, change: (s: FairState) => void = () => {}): FairState {
  const s = newFair(seed, 'today', true);
  change(s);
  return s;
}
export const liveDays = (n: number, p: Policy, day: number, weather: Weather, change?: (s: FairState) => void): DayResult[] =>
  seeds(n).map((s) => runDay(s, p, makeContext(s, 1, day, weather), liveToday(s, change)));

/** The same stands bunched on two items per category. */
export const SHORT_LIST = [0, 2, 6, 7, 14, 15];
export const bunch = (s: FairState): void => dealItems(s.vendors, SHORT_LIST);

/** A rebuild on a fixed timetable, so only the policy under test differs between runs. */
function scheduledRebuild(change: (p: Policy) => void): Bot {
  return {
    name: 'scheduled',
    policy: (s, last) => { const p = BOTS.balanced.policy(s, last); change(p); return p; },
    buy: () => [],
    works: (s) => ({ lots: 14, projects: T.projects.list[s.year - 1] ? [(['dairy', 'hall1', 'chairlift', 'hall2', 'park', 'hall3'] as const)[s.year - 1]!] : [] }),
  };
}

export function runGrowthLab(n = 1000): Lab {
  const tables: Table[] = [];
  const M: Record<string, number> = {};
  const m = Math.min(n, 600);

  // 17 and 18. The run-down start
  {
    const opening = seeds(n).map((s) => simulateSeason(newFair(s, 'rundown'), defaultPolicy('rundown')));
    const today = seeds(n).map((s) => simulateSeason(newFair(s, 'today'), defaultPolicy()));
    const rows: Cell[][] = [];
    const row = (label: string, f: (r: SeasonResult) => number) => {
      const xs = opening.map(f), t = avg(today, f);
      rows.push([label, Math.round(mean(xs)), Math.round(quantile(xs, 0.1)), Math.round(quantile(xs, 0.9)), Math.round(t), t ? pc(mean(xs) / t) : '']);
    };
    row('Visitors', (r) => r.visitors);
    for (const k of Object.keys(opening[0]!.revenue) as (keyof SeasonResult['revenue'])[]) if (avg(opening, (r) => (r.revenue[k] ?? 0)) > 0 || avg(today, (r) => (r.revenue[k] ?? 0)) > 0) row(`Income: ${k}`, (r) => (r.revenue[k] ?? 0));
    row('Total revenue', (r) => r.totalRevenue);
    for (const k of Object.keys(opening[0]!.costs) as (keyof SeasonResult['costs'])[]) if (avg(opening, (r) => (r.costs[k] ?? 0)) > 0 || avg(today, (r) => (r.costs[k] ?? 0)) > 0) row(`Cost: ${k}`, (r) => (r.costs[k] ?? 0));
    row('Total cost', (r) => r.totalCost);
    row('Net before loan', (r) => r.net);
    row('Guest food spend', (r) => r.foodSpend);
    row('Guest ride spend', (r) => r.rideSpend);
    row('Satisfaction', (r) => r.satisfaction);
    tables.push({ id: '17a_rundown_pnl', title: 'Run-down start, season one, nothing changed', columns: ['line', 'mean', 'p10', 'p90', 'today start', '% of today'], rows });
    const todayVisitors = avg(today, (r) => r.visitors);
    M.rd_visitors = avg(opening, (r) => r.visitors) / todayVisitors;
    M.rd_net = avg(opening, (r) => r.net);
    M.rd_popups = avg(opening, (r) => r.grades[0]! / r.vendorCount);
    M.rd_sponsor = avg(opening, (r) => r.revenue.sponsorship) / avg(today, (r) => r.revenue.sponsorship);

    const arc: Cell[][] = [], loans: Cell[][] = [];
    for (const bot of Object.values(BOTS)) {
      const rs = seeds(n).map((s) => slim(runFair(s, bot, YEARS, newFair(s, 'rundown'))));
      for (let y = 0; y < YEARS; y++) {
        const on = rs.filter((r) => r.years.length > y);
        if (on.length < n * 0.02) break;
        const a = (f: (l: RunResult['years'][0]) => number) => avg(on, (r) => f(r.years[y]!));
        arc.push([bot.name, y + 1, pc(on.length / n), Math.round(a((l) => l.season.visitors)), pc(a((l) => l.season.visitors) / todayVisitors), Math.round(a((l) => l.season.net)),
          Math.round(quantile(on.map((r) => r.years[y]!.cash), 0.5)), +a((l) => l.season.satisfaction).toFixed(1), +a((l) => l.reputation).toFixed(2),
          ...[0, 1, 2, 3].map((g) => +a((l) => l.season.grades[g]!).toFixed(1)), +a((l) => l.season.itemCount).toFixed(1), +a((l) => 134 - closedLots(l.next)).toFixed(0),
          +a((l) => T.halls.booths[l.next.hallStage]!).toFixed(0), +a((l) => l.next.landmarks).toFixed(2), +a((l) => l.next.rides.length).toFixed(0), Math.round(a((l) => l.season.revenue.sponsorship)), +a((l) => l.next.parcels.length).toFixed(1)]);
      }
      const first = (q: number) => rs.map((r) => r.years.find((l) => l.season.visitors >= q * todayVisitors)?.year ?? 99);
      const cleared = (r: RunResult) => r.years.find((l) => l.loanBalance <= 0)?.year ?? 99;
      const paid = (k: number) => share(rs.map((r) => cleared(r) <= k));
      const fired = (k: number) => share(rs.map((r) => r.final.fired && r.years.length <= k));
      const missed = share(rs.map((r) => r.years.slice(0, 5).some((l) => l.missed && l.year <= cleared(r))));
      const med = (xs: number[]): Cell => { const q = quantile(xs, 0.5); return q > YEARS ? 'not in 10' : Math.round(q); };
      loans.push([bot.name, ...[4, 5, 6, 8].map((k) => pc(paid(k))), pc(missed), ...[3, 4, 6, 10].map((k) => pc(fired(k))), pc(share(first(0.8).map((y) => y <= 8))), pc(share(first(0.9).map((y) => y <= 8))), pc(share(first(1).map((y) => y <= 10))), med(first(0.9)), med(first(1))]);
      M[`rd_${bot.name}_paid6`] = paid(6); M[`rd_${bot.name}_missed`] = missed; M[`rd_${bot.name}_fired4`] = fired(4); M[`rd_${bot.name}_fired10`] = fired(10);
      M[`rd_${bot.name}_reach90`] = share(first(0.9).map((y) => y <= 8));
      M[`rd_${bot.name}_reach90by6`] = share(first(0.9).map((y) => y <= 6));
      M[`rd_${bot.name}_under80`] = share(rs.map((r) => r.years.every((l) => l.season.visitors < 0.8 * todayVisitors)));
      if (bot.name === 'balanced') {
        const six = rs.filter((r) => r.years.length >= 6).map((r) => r.years[5]!.season);
        M.rd_popups6 = avg(six, (s) => s.grades[0]! / s.vendorCount);
        M.rd_signature6 = avg(six, (s) => s.grades[3]!);
        M.rd_rebuilt = quantile(rs.map((r) => r.years.find((l) => closedLots(l.next) === 0 && l.next.projects.length === T.projects.list.length)?.year ?? 99), 0.5);
      }
    }
    M.rd_repairs = T.projects.list.reduce((a, x) => a + projectPrice(x.id), 0)
      + (['back', 'prime', 'hall'] as const).reduce((a, k) => a + (T.vendors.openingLots[k] - T.starts.rundown.lots[k]) * T.projects.lotRepair[k], 0);
    tables.push({
      id: '17b_rundown_arc', title: 'Ten seasons from the run-down start, by manager',
      columns: ['manager', 'season', 'runs still going %', 'visitors', '% of today', 'net before loan', 'median cash', 'satisfaction', 'reputation', 'grade 1', 'grade 2', 'grade 3', 'grade 4', 'food items', 'lots open', 'booths open', 'landmarks', 'rides', 'sponsorship', 'parcels'], rows: arc,
    });
    tables.push({
      id: '18_rundown_loans', title: 'Loan and recovery from the run-down start, % of runs',
      columns: ['manager', 'paid by yr 4', 'yr 5', 'yr 6', 'yr 8', 'missed a payment in 5 yrs', 'fired by yr 3', 'yr 4', 'yr 6', 'yr 10', '80% of today by yr 8', '90% of today by yr 8', '100% of today by yr 10', 'median year at 90%', 'median year at 100%'], rows: loans,
    });
  }

  // `today` with the systems on, against neutral
  {
    const rows: Cell[][] = [];
    for (const live of [false, true]) {
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(defaultPolicy()), 8, newFair(s, 'today', live), true)));
      for (const y of [0, 2, 4, 7]) {
        const a = (f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[y]!.season));
        rows.push([live ? 'on' : 'neutral', y + 1, Math.round(a((s) => s.visitors)), Math.round(a((s) => s.net)), +a((s) => s.satisfaction).toFixed(1), +a((s) => s.foodSpend / s.visitors).toFixed(2), +a((s) => s.rideSpend / s.visitors).toFixed(2), +a((s) => s.grades[2]!).toFixed(0), +a((s) => s.iconicCount).toFixed(1), Math.round(a((s) => s.revenue.sponsorship))]);
        if (live) M[`live_spons${y + 1}`] = a((s) => s.revenue.sponsorship);
        M[`${live ? 'live' : 'neutral'}_net${y + 1}`] = a((s) => s.net);
        M[`${live ? 'live' : 'neutral'}_vis${y + 1}`] = a((s) => s.visitors);
      }
      if (live) M.live_sponsMean = avg(rs, (r) => mean(r.years.slice(0, 5).map((y) => y.season.revenue.sponsorship)));
    }
    tables.push({ id: '17c_today_systems', title: 'The `today` start with the new systems neutral and switched on', note: 'Default settings, no loan.', columns: ['systems', 'season', 'visitors', 'net', 'satisfaction', 'food per head', 'rides per head', 'grade 3', 'grade 4', 'sponsorship'], rows });
  }

  // 19. Grades by commission
  {
    const rows: Cell[][] = [];
    for (const rate of [0.125, 0.15, 0.175, 0.2, 0.25]) {
      const rs = seeds(m).map((s) => slim(runFair(s, scheduledRebuild((p) => { p.commission = rate; }), 8, newFair(s, 'rundown'), true)));
      for (let y = 0; y < 8; y++) {
        const a = (f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[y]!.season));
        const g = [0, 1, 2, 3].map((k) => a((s) => s.grades[k]! / Math.max(1, s.vendorCount)));
        const score = a((s) => s.grades.reduce((q, x, k) => q + x * (k + 1), 0) / Math.max(1, s.vendorCount));
        rows.push([`${+(rate * 100).toFixed(1)}%`, y + 1, ...g.map(pc), +score.toFixed(2), Math.round(a((s) => s.vendorCount)), +a((s) => s.grades[3]!).toFixed(1), +avg(rs, (r) => r.years[y]!.winter!.climbed).toFixed(1), +a((s) => s.foodSpend / s.visitors).toFixed(2), Math.round(a((s) => s.revenue.foodCommission)), Math.round(a((s) => s.visitors)), Math.round(a((s) => s.net))]);
        if (y === 5) { M[`g${rate * 1000}_mean6`] = score; M[`g${rate * 1000}_sig6`] = a((s) => s.grades[3]!); M[`g${rate * 1000}_high6`] = g[2]! + g[3]!; }
      }
      M[`g${rate * 1000}_net8`] = avg(rs, (r) => r.years.reduce((q, l) => q + l.season.net, 0));
    }
    tables.push({ id: '19_grades', title: 'Share of stands at each grade, by commission', note: 'Run-down start, the same repairs every winter for every rate (14 lots and one project), no loan, everything else as the balanced manager.', columns: ['commission', 'season', 'grade 1 %', 'grade 2 %', 'grade 3 %', 'grade 4 %', 'mean grade', 'stands', 'signature stands', 'moved up that winter', 'food per head', 'commission income', 'visitors', 'net'], rows });
  }

  // 20. Food variety
  {
    const rows: Cell[][] = [];
    for (const [label, day, w] of [['Tuesday', TUESDAY, 'normal'], ['Saturday', SATURDAY, 'fine']] as const) {
      const lists = [['Varied, 21 items', undefined], ['Bunched, 6 items', bunch]] as const;
      const r = lists.map(([, f]) => liveDays(n, defaultPolicy(), day, w, f));
      lists.forEach(([name], i) => rows.push([label, name, 134, Math.round(avg(r[i]!, (d) => d.visitors)), +avg(r[i]!, (d) => foodOf(d) / d.visitors).toFixed(2), +avg(r[i]!, (d) => d.satisfactionLines.food).toFixed(1), +avg(r[i]!, (d) => d.satisfaction).toFixed(1), Math.round(avg(r[i]!, (d) => d.foodCommission))]));
      M[`var_${label}_food`] = avg(r[0]!, (d) => foodOf(d) / d.visitors) / avg(r[1]!, (d) => foodOf(d) / d.visitors) - 1;
      M[`var_${label}_sat`] = avg(r[0]!, (d) => d.satisfaction) - avg(r[1]!, (d) => d.satisfaction);
    }
    tables.push({ id: '20_variety', title: 'Food variety: the same 134 stands with a varied and a bunched list', columns: ['day', 'list', 'stands', 'visitors', 'food per head', 'food line', 'satisfaction', 'commission'], rows });
  }

  // 21. Rides
  {
    const R = T.rides, c = R.contracts[2];
    const mix = matchedMix();
    const line = (counts: readonly number[], copies = 0) => makeLineup(counts, c.age, copies, c.swaps);
    const mismatch = [8, 8, 39];
    const lineups: [string, string, FairState['rides']][] = [
      ['Ohio 2026 list', 'today', todayLineup()], ['Matched to the crowd', 'matched', line(apportion(mix, 55))], ['Mismatched: mostly kiddie', 'mismatch', line(mismatch)],
      ['Short on low-limit rides', 'tall', line([45, 8, 2])], ['Matched, 25 are second copies', 'dups', line(apportion(mix, 55), 25)], ['Budget outfit, 26 old rides', 'budget', newFair(1, 'rundown').rides],
    ];
    const rows: Cell[][] = [];
    for (const [label, key, rides] of lineups) {
      const ds = liveDays(n, defaultPolicy(), SATURDAY, 'fine', (s) => { s.rides = rides; });
      const per = avg(ds, (d) => d.rides / d.visitors);
      const mult = rideMultipliers(rides);
      rows.push([label, [0, 1, 2].map((k) => rides.filter((r) => r.cls === k).length).join(' / '), rides.filter((r) => r.min < R.lowLimit).length, +lineupIndex(rides).toFixed(2), +mult[0]!.toFixed(2), +mult[3]!.toFixed(2), +smallChildChoice(rides).toFixed(2), +per.toFixed(2), +avg(ds, (d) => d.satisfactionLines.familyRides).toFixed(2), +avg(ds, (d) => d.satisfaction).toFixed(1), Math.round(avg(ds, (d) => d.rides * T.midway.fairShare))]);
      M[`ride_${key}`] = per;
      M[`ride_${key}_family`] = mult[0]!;
      M[`ride_${key}_line`] = avg(ds, (d) => d.satisfactionLines.familyRides);
    }
    tables.push({ id: '21_rides', title: 'Ride lineups on a fine Saturday', note: `The matched mix is ${mix.map((x) => `${Math.round(100 * x)}%`).join(', ')} thrill, family and kiddie. Low-limit rides admit guests under ${R.lowLimit} inches.`, columns: ['lineup', 'thrill / family / kiddie', 'low-limit rides', 'lineup index', 'family spend index', 'teen spend index', 'choice for small children', 'rides per head', 'family line', 'satisfaction', 'fair share $'], rows });
  }

  // 22. Halls
  {
    const cats = T.halls.categories, places = T.money.indoorBooths;
    // The guest mix fills up on the best-liked categories, stopping at the saturation share.
    const byAppeal = cats.map((_, i) => i).sort((a, b) => (cats[b]!.appeal - T.halls.pushCost * cats[b]!.push) - (cats[a]!.appeal - T.halls.pushCost * cats[a]!.push));
    const guest = cats.map(() => 0);
    let left = places;
    for (const i of byAppeal) { guest[i] = Math.min(left, cats[i]!.pool, Math.floor(cats[i]!.saturation * places)); left -= guest[i]!; }
    const mixes: [string, string, number[]][] = [['Highest rent', 'rent', highestRentMix(places)], ['Guest-pleasing', 'guest', guest], ['Balanced', 'balanced', [...T.halls.todayMix]]];
    const rows: Cell[][] = [];
    const runMix = (label: string, key: string, booths: number[]) => {
      const set = (s: FairState) => { s.booths = [...booths]; };
      const p = tweak((q) => { q.boothMix = booths; });
      const fine = liveDays(n, p, SATURDAY, 'fine', set), rain = liveDays(n, p, SATURDAY, 'rain', set);
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(p), 5, liveToday(s, set), true)));
      const rent = avg(rs, (r) => r.years[0]!.season.revenue.boothRent);
      M[`hall_${key}_rent`] = rent; M[`hall_${key}_five`] = avg(rs, fiveYear);
      rows.push([label, cats.map((c, i) => [c.id, booths[i]!] as const).filter(([, b]) => b > 0).map(([c, b]) => `${c} ${b}`).join(', '), pc(overSaturation(booths)), +avg(fine, (d) => d.satisfactionLines.halls).toFixed(1), +avg(rain, (d) => d.satisfactionLines.halls).toFixed(1), pc(avg(fine, (d) => d.indoorShare)), pc(avg(rain, (d) => d.indoorShare)), Math.round(rent), Math.round(avg(rs, (r) => r.years[4]!.season.revenue.boothRent)), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), Math.round(avg(rs, fiveYear))]);
    };
    for (const [l, k, b] of mixes) runMix(l, k, b);
    tables.push({ id: '22a_halls', title: 'Exhibit hall mixes, 220 booths', note: 'The satisfaction columns are the hall line on a Saturday, against the default mix. Booth rent includes $234,000 of outdoor rent.', columns: ['mix', 'booths', 'past saturation %', 'hall line, fine', 'hall line, rain', 'indoors, fine %', 'indoors, rain %', 'booth rent yr 1', 'booth rent yr 5', 'reputation after yr 5', 'five-season net'], rows });

    // One category pushed to half the hall, the rest shared out as in the default mix.
    const rows2: Cell[][] = [];
    const rainBase = avg(liveDays(m, defaultPolicy(), SATURDAY, 'rain'), (d) => d.satisfaction);
    const cost: number[] = [];
    for (let i = 0; i < cats.length; i++) {
      const others: number[] = T.halls.todayMix.map((b, k) => (k === i ? 0 : b)), rest = others.reduce((a, b) => a + b, 0);
      const row: Cell[] = [cats[i]!.name];
      for (const part of [0.2, 0.35, 0.5]) {
        const booths = apportion(others.map((b, k) => (k === i ? part : (b / rest) * (1 - part))), places);
        const fine = part === 0.5 ? liveDays(m, defaultPolicy(), SATURDAY, 'fine', (s) => { s.booths = booths; }) : [];
        const rain = liveDays(m, defaultPolicy(), SATURDAY, 'rain', (s) => { s.booths = booths; });
        const lost = rainBase - avg(rain, (d) => d.satisfaction);
        row.push(+(-lost).toFixed(1));
        if (part === 0.5) { cost.push(T.halls.annoyance * overSaturation(booths) * avg(rain, (d) => d.indoorShare)); row.push(+cost.at(-1)!.toFixed(2), +avg(fine, (d) => d.satisfactionLines.halls).toFixed(1)); }
      }
      rows2.push(row);
    }
    M.sat_min = Math.min(...cost); M.sat_max = Math.max(...cost);
    tables.push({ id: '22b_saturation', title: 'One category pushed past its saturation share', note: 'Change in satisfaction against the default mix. The annoyance column is the part that comes from saturation alone, and it is the same for every category.', columns: ['category', 'rain day, 20% of booths', 'rain day, 35%', 'rain day, 50%', 'annoyance at 50%, rain', 'hall line at 50%, fine day'], rows: rows2 });
  }

  // 23. Own stands
  {
    const O = T.ownStands;
    const rows: Cell[][] = [], rows2: Cell[][] = [];
    // Own stands replace grade 3 private stands selling the same thing on prime lots.
    const swap = (count: number) => (s: FairState): Vendor[] => {
      const out: Vendor[] = [];
      for (let i = 0; i < count; i++) {
        const at = s.vendors.findIndex((v) => v.tier === 'established' && v.lot === 'prime' && v.category === O.categories[i % O.categories.length]);
        out.push(...s.vendors.splice(at, 1));
      }
      return out;
    };
    const setup = O.setup / T.calendar.seasonDays;
    for (const [label, day, w] of [['Slow day: rainy Tuesday', TUESDAY, 'rain'], ['Ordinary Tuesday', TUESDAY, 'normal'], ['Busy day: fine Saturday', SATURDAY, 'fine']] as const) {
      const base = liveDays(m, defaultPolicy(), day, w);
      const outdoor = (d: DayResult) => d.food[0]!.reduce((a, b) => a + b, 0);
      const outStands = newFair(1, 'today').vendors.filter((v) => side(v) === 0).length;
      for (const [count, price] of [[0, 1], [2, 1], [4, 1], [2, 0.4], [4, 0.4]] as const) {
        const p = tweak((q) => { q.ownStands = count; q.ownStandPrice = price; });
        const ds = count ? liveDays(m, p, day, w, (s) => { swap(count)(s); }) : base;
        const net = count ? avg(ds, (d) => d.ownSales - d.ownCost) / count - setup : 0;
        const rival = count ? avg(seeds(m).map((s, i) => privateFee(liveToday(s), base[i]!, swap(count))), (x) => x) / count : 0;
        rows.push([label, count, count ? `${Math.round(price * 100)}%` : '', count ? Math.round(avg(ds, (d) => d.ownSales) / count) : '', count ? Math.round(net) : '', count ? Math.round(rival) : '', Math.round((avg(ds, outdoor) - avg(ds, (d) => d.ownSales)) / (outStands - count)), +(avg(ds, (d) => d.satisfaction) - avg(base, (d) => d.satisfaction)).toFixed(1), Math.round(avg(ds, (d) => d.contribution) - avg(base, (d) => d.contribution) - setup * count)]);
        const key = `own_${day === SATURDAY ? 'busy' : w === 'rain' ? 'slow' : 'mid'}_${count}_${price * 100}`;
        M[`${key}_net`] = net; M[`${key}_rival`] = rival; M[`${key}_sat`] = avg(ds, (d) => d.satisfaction) - avg(base, (d) => d.satisfaction);
      }
    }
    tables.push({ id: '23a_own_stands', title: 'State-run food stands by day', note: 'Own stands replace private grade 3 stands on prime lots. One twelfth of the setup cost is charged to the day. The day change leaves out the later gain in reputation.', columns: ['day', 'own stands', 'price', 'sales per own stand', 'net per own stand', 'commission from a private stand there', 'sales per private outdoor stand', 'satisfaction change', 'change in day profit'], rows });
    for (const [count, price] of [[0, 1], [2, 1], [4, 1], [2, 0.4], [4, 0.4]] as const) {
      const p = tweak((q) => { q.ownStands = count; q.ownStandPrice = price; });
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(p), 5, liveToday(s, (x) => { swap(count)(x); }), true)));
      const back = avg(rs, (r) => mean(r.years.slice(0, 4).map((l) => l.winter!.returned / (l.winter!.returned + l.winter!.left))));
      const own = avg(rs, (r) => mean(r.years.map((l) => l.season.revenue.ownStands - l.season.costs.ownStands)));
      rows2.push([count, count ? `${Math.round(price * 100)}%` : '', pc(back), ...[0, 1, 2].map((c) => pc(avg(rs, (r) => mean(r.years.slice(0, 4).map((l) => l.winter!.returnByCategory[c]!))))), Math.round(own), Math.round(avg(rs, (r) => r.years[4]!.season.revenue.foodCommission)), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), Math.round(avg(rs, fiveYear))]);
      M[`own_return_${count}_${price * 100}`] = back; M[`own_five_${count}_${price * 100}`] = avg(rs, fiveYear);
    }
    tables.push({ id: '23b_own_stands_seasons', title: 'State-run stands held for five seasons', columns: ['own stands', 'price', 'private vendors back %', 'drinks back %', 'meals back %', 'snacks back %', 'own stand profit a season', 'commission yr 5', 'reputation after yr 5', 'five-season net'], rows: rows2 });
  }

  // 24. Sponsors
  {
    const S = T.sponsors, crowds = [0.55, 0.7, 0.85, 1, 1.1], reps = [0.8, 0.9, 1, 1.1];
    const defaults = defaultPolicy().sponsorAssets;
    const calm = (crowd: number, satisfaction: number = T.satisfaction.reference) => ({ visitors: crowd * T.starts.todayVisitors, satisfaction, incidents: [], accident: false });
    const expected = (rep: number, crowd: number) => S.assets.filter((a) => defaults.includes(a.id)).reduce((q, a) => q + bidChance(rep, calm(crowd)) * assetOffer(a, rep, calm(crowd)), 0);
    tables.push({ id: '24a_sponsor_income', title: 'Expected sponsorship for the five default assets, by crowd and reputation', columns: ['crowd, % of today', ...reps.map((r) => `reputation ${r}`)], rows: crowds.map((c) => [`${Math.round(c * 100)}%`, ...reps.map((r) => Math.round(expected(r, c)))]) });

    // One season, replayed with and without trouble on the last Saturday.
    const rows: Cell[][] = [];
    const next = (s: number, edit: (r: SeasonResult) => SeasonResult) => {
      const st = liveToday(s), p = defaultPolicy();
      const played = simulateSeason(st, p);
      const clean: SeasonResult = { ...played, incidents: [], reputationHit: 0, accident: false };
      return winter(st, edit(clean), p, []).state;
    };
    const none = seeds(n).map((s) => next(s, (r) => r));
    const fight = (kind: 'brawl' | 'panic', zone: number) => (r: SeasonResult): SeasonResult => ({
      ...r, incidents: [{ day: SATURDAY, hour: 12, zone, kind, cost: 0 }], reputationHit: kind === 'brawl' ? T.incidents.brawlReputation : T.incidents.panicReputation,
    });
    const cases: [string, string, (r: SeasonResult) => SeasonResult][] = [['No serious incident', 'none', (r) => r], ['One fight on the Midway', 'brawl', fight('brawl', 2)], ['One fight on Food Row (no sponsored asset there)', 'food', fight('brawl', 1)], ['One panic on the Midway', 'panic', fight('panic', 2)], ['A ride accident', 'accident', (r) => ({ ...r, accident: true, reputationHit: T.midway.accidentReputation })]];
    for (const [label, key, edit] of cases) {
      const xs = key === 'none' ? none : seeds(n).map((s) => next(s, edit));
      const income = avg(xs, (s) => sponsorIncome(s.deals));
      const midway = avg(xs, (s) => s.deals.find((d) => d.asset === 'midway')?.amount ?? 0), all = avg(none, (s) => sponsorIncome(s.deals));
      M[`spons_${key}`] = 1 - income / all;
      rows.push([label, Math.round(income), pc(income / all - 1), Math.round(midway), +avg(xs, (s) => s.deals.length).toFixed(2), +avg(xs, (s) => s.reputation).toFixed(3)]);
    }
    tables.push({ id: '24b_sponsor_incident', title: 'A serious incident and next year\'s sponsorship', columns: ['season', 'next year\'s sponsorship', 'change %', 'midway deal', 'deals signed', 'reputation'], rows });

    // One and three year deals across a washed-out second season.
    const rows3: Cell[][] = [];
    const bad = (s: number): DayContext[] => seasonContexts(s, 2).days.map((c) => (c.day >= 3 && c.day <= 10 ? makeContext(s, 2, c.day, c.dow >= 5 ? 'storm' : 'rain') : c));
    for (const wreck of [false, true]) for (const years of [1, 3] as const) {
      const runs = seeds(m).map((s) => {
        const p = tweak((q) => { q.sponsorYears = years; });
        let st = liveToday(s, (x) => { x.deals = openingDeals(defaults, 1, 1, years); });
        const income: number[] = [];
        for (let y = 1; y <= 6; y++) {
          const season = simulateSeason(st, p, wreck && y === 2 ? bad(s) : undefined);
          income.push(season.revenue.sponsorship);
          st = winter(st, season, p, []).state;
        }
        return income;
      });
      const by = [0, 1, 2, 3, 4, 5].map((y) => avg(runs, (r) => r[y]!));
      rows3.push([wreck ? 'Washed-out second season' : 'Ordinary weather', `${years} year`, ...by.map(Math.round), Math.round(by.reduce((a, b) => a + b, 0))]);
      M[`spons_y3_${wreck ? 'bad' : 'ok'}_${years}`] = by[2]!; M[`spons_sum_${wreck ? 'bad' : 'ok'}_${years}`] = by.reduce((a, b) => a + b, 0);
    }
    tables.push({ id: '24c_deal_length', title: 'One-year against three-year deals', columns: ['weather', 'deals', 'yr 1', 'yr 2', 'yr 3', 'yr 4', 'yr 5', 'yr 6', 'six-season total'], rows: rows3 });

    const rows4: Cell[][] = [];
    const runDeal = (label: string, key: string, assets: AssetId[]) => {
      const p = tweak((q) => { q.sponsorAssets = assets; });
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(p), 5, liveToday(s, (x) => { x.deals = openingDeals(assets, 1, 1); }), true), 1));
      const first = (f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[0]!.season));
      const drinks = (s: SeasonResult) => s.days.reduce((a, d) => a + d.food[0]![0]! + d.food[1]![0]!, 0) / s.visitors;
      M[`${key}_income`] = avg(rs, (r) => mean(r.years.map((l) => l.season.revenue.sponsorship)));
      M[`${key}_drinkBack`] = avg(rs, (r) => mean(r.years.map((l) => l.winter!.returnByCategory[0]!)));
      M[`${key}_five`] = avg(rs, fiveYear);
      rows4.push([label, Math.round(first((s) => s.revenue.sponsorship)), Math.round(M[`${key}_income`]!), pc(M[`${key}_drinkBack`]!), pc(avg(rs, (r) => mean(r.years.map((l) => (l.winter!.returnByCategory[1]! + l.winter!.returnByCategory[2]!) / 2)))), +first(drinks).toFixed(2), +first((s) => s.itemCount).toFixed(0), +first((s) => s.days.reduce((a, d) => a + d.satisfactionLines.landmarks, 0) / 12).toFixed(1), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), Math.round(avg(rs, fiveYear))]);
    };
    runDeal('Five default assets', 'deal_default', defaults);
    runDeal('Defaults and an exclusive drink deal', 'deal_drinks', [...defaults, 'drinks']);
    runDeal('Every naming right, no exclusive', 'deal_all', S.assets.map((a) => a.id).filter((a) => a !== 'drinks' && a !== 'drones'));
    tables.push({ id: '24d_exclusive', title: 'What the fair sells: an exclusive drink deal and full naming rights', columns: ['on sale', 'sponsorship yr 1', 'sponsorship, 5-yr mean', 'drink vendors back %', 'other vendors back %', 'drinks per head yr 1', 'food items', 'landmark points', 'reputation after yr 5', 'five-season net'], rows: rows4 });
  }
  return { tables, metrics: M };
}

type Vendor = FairState['vendors'][0];

/** Commission the fair would have earned on a day from the private stands that own stands replace. */
function privateFee(state: FairState, d: DayResult, take: (s: FairState) => Vendor[]): number {
  const p = defaultPolicy();
  const shares = [0, 0, 0];
  for (const v of state.vendors) if (side(v) === 0) shares[v.category]! += v.weight;
  return take({ ...state, vendors: [...state.vendors] }).reduce((a, v) => a + (d.food[0]![v.category]! * v.weight * rateFor(v, p)) / shares[v.category]!, 0);
}
