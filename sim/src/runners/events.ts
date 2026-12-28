/** Experiments 25 to 31 from Addendum 3: food deal days and the closing show. No file access. */
import { TUNABLES as T } from '../tunables.ts';
import { BOTS, EVENT_BOTS, THURSDAYS, WEEKEND_NIGHTS } from '../bots.ts';
import { makeContext, seasonContexts } from '../core/context.ts';
import { showCost, showTonight } from '../core/events.ts';
import { earlierFair as newFair } from './earlier.ts';
import { defaultPolicy } from '../core/policy.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { RunResult } from '../core/run.ts';
import { TIERS, menuPrice, rateFor, settle, takeHome } from '../core/vendors.ts';
import type { DayResult, FairState, Policy, ShowKind, Weather } from '../core/types.ts';
import { DOW, SATURDAY, TUESDAY, avg, fiveYear, foodOf, runDay, serious, slim, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { bunch, liveToday } from './growth.ts';
import { mean, seeds, share } from './stats.ts';

export const THURSDAY = 8;
const EVERY_DAY = Array.from({ length: T.calendar.seasonDays }, (_, i) => i);
const pc = (x: number) => +(100 * x).toFixed(1);
const late = (d: DayResult) => [10, 11, 12, 13].reduce((a, h) => a + d.ridesHourly[h]! + d.foodHourly.reduce((q, c) => q + c[h]!, 0), 0);
const stay = (d: DayResult) => (60 * d.guestHours) / d.visitors;
export const fees = (d: DayResult) => d.gate + d.parking + d.foodCommission + d.rides * T.midway.fairShare;

interface Played { state: FairState; day: DayResult }
const play = (n: number, p: Policy, day: number, weather: Weather, change?: (s: FairState) => void): Played[] =>
  seeds(n).map((s) => { const state = liveToday(s, change); return { state, day: runDay(s, p, makeContext(s, 1, day, weather), state) }; });
const days = (xs: Played[]) => xs.map((x) => x.day);

/** What a vendor of each grade takes home from one day, after food, labor and its share of fixed costs. */
function dayTake(xs: Played[], p: Policy): number[] {
  const sums = [0, 0, 0, 0], counts = [0, 0, 0, 0];
  for (const { state, day } of xs) settle(state, p, [day]).forEach((r, i) => {
    const v = state.vendors[i]!, g = TIERS.indexOf(v.tier), rate = rateFor(v, p);
    // One day's worth of fixed cost, and no lodging bill.
    sums[g]! += takeHome({ ...v, normalGross: v.normalGross / T.calendar.seasonDays, hasHookup: true }, r.gross, rate, menuPrice(v, rate), 0) - r.dealCost;
    counts[g]!++;
  });
  return sums.map((x, g) => (counts[g] ? x / counts[g]! : 0));
}

export function runEventsLab(n = 1000): Lab {
  const tables: Table[] = [];
  const M: Record<string, number> = {};
  const m = Math.min(n, 600);
  const deal = (price: number, on: number[]) => tweak((p) => { p.dealDays = on; p.dealPrice = price; });

  // 25. One deal day
  {
    const rows: Cell[][] = [];
    for (const [label, day, w] of [['Thursday', THURSDAY, 'normal'], ['Saturday', SATURDAY, 'normal']] as const) {
      const base = play(m, defaultPolicy(), day, w), zero = days(base);
      const lost = (d: DayResult) => d.foodLost.reduce((a, b) => a + b, 0) / (foodOf(d) + d.foodLost.reduce((a, b) => a + b, 0));
      const line = (name: string, xs: Played[], p: Policy, key: string) => {
        const ds = days(xs), take = dayTake(xs, p);
        const gain = avg(ds, (d) => d.contribution) - avg(zero, (d) => d.contribution);
        rows.push([label, name, Math.round(avg(ds, (d) => d.visitors)), pc(avg(ds, (d) => d.visitors) / avg(zero, (d) => d.visitors) - 1), +avg(ds, (d) => d.foodItems / d.visitors).toFixed(2), +avg(ds, (d) => foodOf(d) / d.visitors).toFixed(2), pc(avg(ds, lost)), +avg(ds, (d) => d.satisfaction).toFixed(1), ...take.slice(1).map(Math.round), Math.round(gain)]);
        M[`${key}_vis`] = avg(ds, (d) => d.visitors) / avg(zero, (d) => d.visitors) - 1;
        M[`${key}_items`] = avg(ds, (d) => d.foodItems / d.visitors) / avg(zero, (d) => d.foodItems / d.visitors) - 1;
        M[`${key}_spend`] = avg(ds, (d) => foodOf(d) / d.visitors) / avg(zero, (d) => foodOf(d) / d.visitors) - 1;
        M[`${key}_sat`] = avg(ds, (d) => d.satisfaction) - avg(zero, (d) => d.satisfaction);
        M[`${key}_gain`] = gain;
      };
      line('No deal', base, defaultPolicy(), `deal_${label}_0`);
      for (const price of [2, 3, 4, 5]) { const p = deal(price, [day]); line(`$${price}`, play(m, p, day, w), p, `deal_${label}_${price}`); }
    }
    tables.push({ id: '25_deal_day', title: 'Food deal day by price', note: 'Normal weather, the `today` fair. Vendor columns are one stand\'s take-home for the day after its costs. The opening roster has no grade 1 stands.', columns: ['day', 'deal price', 'visitors', 'visitors %', 'purchases per head', 'food per head', 'lost to queues %', 'satisfaction', 'grade 2 take', 'grade 3 take', 'grade 4 take', 'change in day profit $'], rows });
  }

  // 26. Deal days per season
  {
    const rows: Cell[][] = [];
    const plans: [number, number[]][] = [[0, []], [2, THURSDAYS], [4, [1, 6, 7, 8]], [8, [0, 1, 4, 5, 6, 7, 8, 11]], [12, EVERY_DAY]];
    for (const [k, on] of plans) {
      const p = deal(T.dealDay.defaultPrice, on);
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(p), 5, liveToday(s), true)));
      const back = [1, 2, 3].map((g) => avg(rs, (r) => mean(r.years.slice(0, 4).map((y) => y.winter!.returnByGrade[g]!))));
      rows.push([k, on.map((d) => `${DOW[(d + 2) % 7]} ${d + 1}`).join(', '), Math.round(avg(rs, (r) => r.years[0]!.season.visitors)), Math.round(avg(rs, (r) => r.years[0]!.season.net)), ...back.map(pc), +avg(rs, (r) => r.years[4]!.season.iconicCount).toFixed(1), +avg(rs, (r) => r.years[4]!.season.vendorQuality).toFixed(3), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), Math.round(avg(rs, (r) => r.years[4]!.season.net)), Math.round(avg(rs, fiveYear))]);
      M[`deals${k}_five`] = avg(rs, fiveYear); M[`deals${k}_back3`] = back[1]!; M[`deals${k}_back4`] = back[2]!; M[`deals${k}_net`] = avg(rs, (r) => r.years[0]!.season.net);
    }
    tables.push({ id: '26_deal_days', title: 'Deal days per season at $3', columns: ['deal days', 'which days', 'visitors yr 1', 'net yr 1', 'grade 2 back %', 'grade 3 back %', 'grade 4 back %', 'grade 4 stands yr 5', 'vendor quality yr 5', 'reputation after yr 5', 'net yr 5', 'five-season net'], rows });
  }

  // 27. Deal day and variety
  {
    const rows: Cell[][] = [];
    for (const [name, key, change] of [['Varied, 21 items', 'varied', undefined], ['Bunched, 6 items', 'bunched', bunch]] as const) {
      const a = days(play(m, defaultPolicy(), THURSDAY, 'normal', change)), b = days(play(m, deal(3, [THURSDAY]), THURSDAY, 'normal', change));
      const d = (f: (x: DayResult) => number) => avg(b, f) - avg(a, f);
      M[`dealvar_${key}_sat`] = d((x) => x.satisfaction);
      M[`dealvar_${key}_line`] = avg(b, (x) => x.satisfactionLines.dealDay);
      rows.push([name, Math.round(d((x) => x.visitors)), pc(avg(b, (x) => x.foodItems / x.visitors) / avg(a, (x) => x.foodItems / x.visitors) - 1), +d((x) => foodOf(x) / x.visitors).toFixed(2), +avg(b, (x) => x.satisfactionLines.dealDay).toFixed(2), +d((x) => x.satisfaction).toFixed(2), Math.round(d((x) => x.contribution))]);
    }
    tables.push({ id: '27_deal_variety', title: 'The same deal Thursday with a varied and a bunched food list', columns: ['list', 'extra visitors', 'purchases per head %', 'food per head change', 'deal line', 'satisfaction change', 'change in day profit $'], rows });
  }

  // 28. One show night. The weighted security plan runs throughout, because the flat default plan is thin on a Saturday.
  const weighted = BOTS.balanced.policy(newFair(1, 'today'), null).security;
  const showPolicy = (kind: ShowKind, on: number[], crew: number, f: (p: Policy) => void = () => {}) => tweak((p) => { p.show = kind; p.showDays = on; p.exitStaff = crew; p.security = structuredClone(weighted); f(p); });
  {
    const rows: Cell[][] = [];
    for (const [label, day, w] of [['Tuesday', TUESDAY, 'normal'], ['Saturday', SATURDAY, 'normal']] as const) {
      const base = days(play(m, showPolicy('none', [], 1), day, w));
      const line = (name: string, crew: string, ds: DayResult[], key: string) => {
        const d = (f: (x: DayResult) => number) => avg(ds, f) - avg(base, f);
        rows.push([label, name, crew, Math.round(avg(ds, (x) => x.visitors)), Math.round(avg(ds, stay)), pc(avg(ds, late) / avg(base, late) - 1), +avg(ds, (x) => x.satisfactionLines.show).toFixed(1), +avg(ds, (x) => x.satisfactionLines.exitQueue).toFixed(1), +d((x) => x.satisfaction).toFixed(1), Math.round(avg(ds, (x) => x.showCost)), Math.round(d((x) => x.contribution))]);
        M[`${key}_stay`] = d(stay); M[`${key}_late`] = avg(ds, late) / avg(base, late) - 1; M[`${key}_sat`] = d((x) => x.satisfaction); M[`${key}_profit`] = d((x) => x.contribution);
      };
      line('None', '', base, `show_${label}_none`);
      for (const kind of ['fireworks', 'drones'] as const) for (const [crewName, crew] of [['lean', T.show.leanCrew], ['full', 1]] as const) {
        line(kind === 'fireworks' ? 'Fireworks' : 'Drone show', crewName, days(play(m, showPolicy(kind, WEEKEND_NIGHTS.includes(day) ? WEEKEND_NIGHTS : [day], crew), day, w)), `show_${label}_${kind}_${crewName}`);
      }
    }
    tables.push({ id: '28_show_night', title: 'One closing show, normal weather', note: 'Weighted security plan. A lean crew is a quarter of the full one. Some booked drone shows are grounded by wind, and those nights are left in.', columns: ['day', 'show', 'exit crew', 'visitors', 'stay, minutes', 'sales after 19:00 %', 'show line', 'exit queue line', 'satisfaction change', 'cost $', 'change in day profit $'], rows });
  }

  // 29. Schedules
  {
    const rows: Cell[][] = [];
    const plans: [string, string, ShowKind, number[], boolean][] = [['None', 'none', 'none', [], false], ['Fireworks, Fridays and Saturdays', 'weekend', 'fireworks', WEEKEND_NIGHTS, false], ['Fireworks, every night', 'nightly', 'fireworks', EVERY_DAY, false],
      ['Drone show, Fridays and Saturdays', 'drones', 'drones', WEEKEND_NIGHTS, false], ['The same with a drone sponsor', 'dronesponsor', 'drones', WEEKEND_NIGHTS, true]];
    for (const [name, key, kind, on, sponsor] of plans) {
      const p = showPolicy(kind, on, 1, (q) => { if (sponsor) q.sponsorAssets = [...q.sponsorAssets, 'drones']; });
      const start = (s: number) => liveToday(s, (x) => { if (sponsor) x.deals.push({ asset: 'drones', yearsLeft: 1, amount: T.sponsors.assets.find((a) => a.id === 'drones')!.value }); });
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(p), 5, start(s), true)));
      const y = (k: number, f: (r: RunResult['years'][0]) => number) => avg(rs, (r) => f(r.years[k]!));
      rows.push([name, on.length, Math.round(y(0, (l) => l.season.visitors)), Math.round(y(0, (l) => l.season.costs.show)), Math.round(y(0, (l) => l.season.net)), +y(0, (l) => l.season.satisfaction).toFixed(2), +y(4, (l) => l.reputation).toFixed(3), Math.round(y(4, (l) => l.season.net)), Math.round(avg(rs, fiveYear))]);
      M[`sched_${key}_net`] = y(0, (l) => l.season.net); M[`sched_${key}_sat`] = y(0, (l) => l.season.satisfaction); M[`sched_${key}_five`] = avg(rs, fiveYear); M[`sched_${key}_vis`] = y(0, (l) => l.season.visitors);
    }
    tables.push({ id: '29a_show_schedule', title: 'Closing show schedules, full exit crew', note: 'Weighted security plan, everything else default.', columns: ['schedule', 'nights', 'visitors yr 1', 'show cost yr 1', 'net yr 1', 'satisfaction yr 1', 'reputation after yr 5', 'net yr 5', 'five-season net'], rows });

    const rows2: Cell[][] = [];
    for (const name of ['balanced', 'greedy'] as const) for (const [set, bots] of [['without', BOTS], ['with', EVENT_BOTS]] as const) {
      const rs = seeds(m).map((s) => slim(runFair(s, bots[name], 10, newFair(s, 'rundown'))));
      const cleared = (r: RunResult) => r.years.find((l) => l.loanBalance <= 0)?.year ?? 99;
      const at = (k: number, f: (l: RunResult['years'][0]) => number) => { const on = rs.filter((r) => r.years.length > k); return on.length ? avg(on, (r) => f(r.years[k]!)) : 0; };
      const paid = share(rs.map((r) => cleared(r) <= 6)), fired = share(rs.map((r) => r.final.fired && r.years.length <= 4));
      const reach = share(rs.map((r) => r.years.slice(0, 8).some((l) => l.season.visitors >= 0.9 * T.starts.todayVisitors)));
      rows2.push([name, set, pc(paid), pc(fired), pc(reach), Math.round(at(5, (l) => l.season.visitors)) || '', +at(5, (l) => l.season.satisfaction).toFixed(1) || '', pc(avg(rs, (r) => mean(r.years.map((l) => (l.season.costs.show > 0 ? 1 : 0)))))]);
      M[`ev_${name}_${set}_paid6`] = paid; M[`ev_${name}_${set}_reach90`] = reach;
    }
    tables.push({ id: '29b_event_managers', title: 'Managers with and without deal days and shows, run-down start', note: 'Balanced runs two deal Thursdays and weekend fireworks once it holds ten times the season cost in cash. Greedy runs deal days every day.', columns: ['manager', 'events', 'paid by yr 6 %', 'fired by yr 4 %', '90% of today by yr 8 %', 'visitors yr 6', 'satisfaction yr 6', 'seasons with a show %'], rows: rows2 });
  }

  // 30. Trouble on show nights
  {
    const rows: Cell[][] = [];
    for (const [label, key, f] of [['No night officers', 'none', (p: Policy) => { p.security.night = [0, 0, 0, 0, 0, 0]; }], ['Weighted plan', 'weighted', (p: Policy) => { p.security = structuredClone(weighted); }], ['Weighted plan, a quarter fewer officers', 'thin', (p: Policy) => { p.security = { ...weighted, night: weighted.night.map((x) => x * 0.75) }; }]] as const) {
      for (const kind of ['none', 'fireworks', 'drones'] as const) {
        const ds = days(play(n, showPolicy(kind, WEEKEND_NIGHTS, 1, f), SATURDAY, 'fine'));
        const risk = share(ds.map(serious));
        const lastHours = (d: DayResult) => share(d.incidents.filter((i) => i.kind !== 'vandalism').map((i) => i.hour >= T.show.pressureFrom));
        rows.push([label, kind === 'none' ? 'None' : kind === 'fireworks' ? 'Fireworks' : 'Drone show', pc(risk), +avg(ds, (d) => d.incidents.filter((i) => i.kind !== 'vandalism').length).toFixed(2), pc(avg(ds.filter(serious), lastHours)), Math.round(avg(ds, (d) => Math.max(...d.peakTension))), Math.round(avg(ds, (d) => d.eveningCrowd)), Math.round(avg(ds, (d) => d.contribution))]);
        M[`night_${key}_${kind}`] = risk;
      }
    }
    tables.push({ id: '30_show_trouble', title: 'Closing shows and night trouble, fine Saturday', columns: ['security', 'show', 'any serious incident %', 'serious incidents a night', 'of those, from 20:00 on %', 'peak tension', 'mean evening crowd', 'day profit $'], rows });
  }

  // 31. Weather
  {
    const rows: Cell[][] = [];
    for (const kind of ['fireworks', 'drones'] as const) for (const [name, on] of [['Fridays and Saturdays', WEEKEND_NIGHTS], ['Every night', EVERY_DAY]] as const) {
      const p = showPolicy(kind, on, 1);
      const seasons = seeds(n).map((s) => seasonContexts(s, 1).days.map((c) => showTonight(p, c)));
      const lost = seasons.map((d) => d.filter((x) => x === 'cancelled').length);
      M[`cancel_${kind}_${on.length}`] = mean(lost) / on.length;
      rows.push([kind === 'fireworks' ? 'Fireworks' : 'Drone show', name, on.length, pc(mean(lost) / on.length), +mean(lost).toFixed(2), pc(share(lost.map((x) => x >= 1))), Math.round(mean(lost) * showCost(p, 'cancelled')), Math.round(mean(seasons.map((d) => d.reduce((a, x) => a + showCost(p, x), 0))))]);
    }
    tables.push({ id: '31_show_weather', title: 'Shows lost to weather', note: 'Money lost is half the show price and the exit crew, which is on site by then.', columns: ['show', 'schedule', 'nights booked', 'cancelled %', 'cancelled per season', 'seasons with at least one %', 'money lost per season $', 'show cost per season $'], rows });
  }
  return { tables, metrics: M };
}
