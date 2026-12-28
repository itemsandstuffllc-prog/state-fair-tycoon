/** Experiments 38 and 39 from Addendum 5: ride capacity and lines. No file access. */
import { TUNABLES as T } from '../tunables.ts';
import { THEME_BOTS } from '../bots.ts';
import { makeContext } from '../core/context.ts';
import { addendumFive as newFair } from './earlier.ts';
import { defaultPolicy } from '../core/policy.ts';
import { makeLineup } from '../core/rides.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { DayResult, FairState, Policy, Weather } from '../core/types.ts';
import { SATURDAY, TUESDAY, avg, fiveYear, runDay, slim, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';
import { only } from './themes.ts';

const MONDAY = 5;
/** Hours of the Kids Day ride deal, 11:00 to 14:00. */
const MIDDAY = [2, 3, 4];
const pc = (x: number, d = 1) => +(100 * x).toFixed(d);
type Change = (s: FairState) => void;

/** The `today` fair with every later system and ride lines on. */
export const linedToday = (seed: number, change: Change = () => {}): FairState => { const s = newFair(seed, 'today', true); change(s); return s; };
const play = (n: number, p: Policy, day: number, w: Weather, change?: Change): DayResult[] => seeds(n).map((s) => runDay(s, p, makeContext(s, 1, day, w), linedToday(s, change)));
export const lostTo = (d: DayResult): number => d.rideLost.reduce((a, b) => a + b, 0);
/** Share of the ride sales a day could have made that went to lines. */
export const lostShare = (ds: DayResult[]): number => avg(ds, lostTo) / avg(ds, (d) => d.rides + lostTo(d));
const longest = (ds: DayResult[], f: (d: DayResult) => number[]) => avg(ds, (d) => Math.max(...f(d)));

const lineup = (counts: readonly number[]): Change => { const c = T.rides.contracts[2], rides = makeLineup(counts, c.age, 0, c.swaps); return (s) => { s.rides = rides; }; };
const MORE_KIDDIE = T.rides.today.map((x, k) => (k === 2 ? x + 8 : x));

export function runLinesLab(n = 1000): Lab {
  const tables: Table[] = [], M: Record<string, number> = {}, m = Math.min(n, 600);

  // 38. Lines by day and lineup
  {
    const rows: Cell[][] = [];
    const old = newFair(1, 'rundown');
    // Reputation is only used here to bring a crowd of the size the spec asks for.
    const small: Change = (s) => { s.rides = old.rides; s.wear = old.wear; s.reputation = T.lines.test.oldRidesReputation; };
    const cases: [string, string, Change][] = [['Ohio 2026 list, 24 / 14 / 17', 'real', () => {}], ['Poor in kiddie rides, 45 / 8 / 2', 'poor', lineup([45, 8, 2])], ['Run-down fair\'s old rides, 75% of today\'s crowd', 'old', small]];
    for (const [label, key, day, w] of [['Normal Tuesday', 'tue', TUESDAY, 'normal'], ['Fine Saturday', 'sat', SATURDAY, 'fine']] as const) {
      const full = avg(play(m, defaultPolicy(), day, w), (d) => d.visitors);
      for (const [name, k, change] of cases) {
        const ds = play(m, defaultPolicy(), day, w, change);
        M[`lines_${k}_${key}`] = lostShare(ds); M[`lines_${k}_${key}_crowd`] = avg(ds, (d) => d.visitors) / full;
        rows.push([label, name, Math.round(avg(ds, (d) => d.visitors)), +avg(ds, (d) => d.rideAttempts / d.visitors).toFixed(2), +avg(ds, (d) => d.rides / d.visitors).toFixed(2), Math.round(avg(ds, lostTo)), pc(lostShare(ds), 2),
          ...[0, 1, 2].map((c) => Math.round(avg(ds, (d) => d.rideLost[c]!))), ...[0, 1, 2].map((c) => +longest(ds, (d) => d.rideWaits[c]!).toFixed(0)), +longest(ds, (d) => d.smallWaits).toFixed(0), +avg(ds, (d) => d.satisfactionLines.rideQueue).toFixed(2) + 0]);
      }
    }
    tables.push({ id: '38a_ride_lines', title: 'Ride lines by day and lineup', note: `Waits are the day's longest, averaged over days. Guests give up after ${T.lines.patience.join(', ')} minutes (small children, older children, everyone else), so no wait goes past that.`, columns: ['day', 'lineup, thrill / family / kiddie', 'visitors', 'rides wanted per head', 'ride spend per head', 'lost to lines $', 'lost %', 'thrill lost $', 'family lost $', 'kiddie lost $', 'thrill wait, min', 'family wait', 'kiddie wait', 'small children wait', 'ride line score'], rows });
  }

  // 38b. What maintenance does
  {
    const rows: Cell[][] = [];
    for (const level of [0, 0.5, 1, 1.5, 2]) {
      const ds = play(m, tweak((p) => { p.staff.maintenance = level; }), SATURDAY, 'fine');
      rows.push([level, +avg(ds, (d) => d.rideOutages).toFixed(1), pc(lostShare(ds)), Math.round(avg(ds, lostTo)), Math.round(avg(ds, (d) => d.rides * T.midway.fairShare)), Math.round((level * T.staff.maintenance * T.staff.wage * T.staff.hoursPerDay))]);
      M[`lines_crew_${level}`] = lostShare(ds);
    }
    tables.push({ id: '38b_mechanics', title: 'Maintenance level on a fine Saturday', note: 'One day only. The usual yearly effect of maintenance on wear comes on top.', columns: ['maintenance level', 'ride-hours broken', 'lost to lines %', 'lost to lines $', 'fair share of rides $', 'crew wages, day $'], rows });
  }

  // 39. Theme days
  {
    const rows: Cell[][] = [];
    for (const [label, key, day, card] of [['Monday', 'family', MONDAY, 'family'], ['Tuesday', 'kids', TUESDAY, 'kids']] as const) {
      for (const [name, k, change] of [['Ohio 2026 list', 'real', undefined], ['Eight more kiddie rides', 'more', lineup(MORE_KIDDIE)]] as const) for (const on of [false, true]) {
        const ds = play(m, tweak((p) => { if (on) p.calendar = only(card, day); }), day, 'normal', change);
        const id = `theme_${key}_${k}_${on ? 'card' : 'plain'}`;
        const midday = longest(ds, (d) => MIDDAY.map((h) => d.smallWaits[h]!));
        M[`${id}_lost`] = avg(ds, lostTo); M[`${id}_wait`] = longest(ds, (d) => d.smallWaits); M[`${id}_midday`] = midday; M[`${id}_share`] = lostShare(ds);
        rows.push([label, on ? (key === 'family' ? 'Family Discount Day' : 'Kids Day') : 'No card', name, Math.round(avg(ds, (d) => d.visitors)), Math.round(avg(ds, (d) => d.rideAttempts)), +avg(ds, (d) => d.rides / d.visitors).toFixed(2), Math.round(avg(ds, lostTo)), pc(lostShare(ds), 2), Math.round(avg(ds, (d) => d.rideLost[2]!)), +M[`${id}_wait`]!.toFixed(1), +midday.toFixed(1), +avg(ds, (d) => d.satisfactionLines.rideQueue).toFixed(2) + 0]);
      }
    }
    tables.push({ id: '39a_theme_lines', title: 'Ride lines on theme days', note: 'Normal weather. The last two waits are the longest on rides that small children can use.', columns: ['day', 'card', 'lineup', 'visitors', 'rides wanted', 'ride spend per head', 'lost to lines $', 'lost %', 'kiddie lost $', 'small children wait, min', 'the same, 11:00 to 14:00', 'ride line score'], rows });
  }

  // 39b. What switching lines on does to whole runs
  {
    const rows: Cell[][] = [], few = Math.min(n, 300);
    for (const on of [false, true]) {
      const rs = seeds(few).map((s) => slim(runFair(s, fixedBot(defaultPolicy()), 5, newFair(s, 'today', true, on), true), 1));
      const y1 = (f: (r: (typeof rs)[0]['years'][0]['season']) => number) => avg(rs, (r) => f(r.years[0]!.season));
      M[`season_${on ? 'on' : 'off'}_ridesPerHead`] = y1((s) => s.rideSpend) / y1((s) => s.visitors);
      M[`season_${on ? 'on' : 'off'}_five`] = avg(rs, fiveYear);
      const run = seeds(few).map((s) => slim(runFair(s, THEME_BOTS.balanced, 8, newFair(s, 'rundown', true, on))));
      const paid = share(run.map((r) => (r.years.find((l) => l.loanBalance <= 0)?.year ?? 99) <= 6)), reach = share(run.map((r) => r.years.some((l) => l.season.visitors >= 0.9 * T.starts.todayVisitors)));
      M[`season_${on ? 'on' : 'off'}_paid6`] = paid; M[`season_${on ? 'on' : 'off'}_reach`] = reach;
      rows.push([on ? 'on' : 'off', +M[`season_${on ? 'on' : 'off'}_ridesPerHead`]!.toFixed(2), pc(y1((s) => s.days.reduce((a, d) => a + lostTo(d), 0)) / y1((s) => s.rideSpend + s.days.reduce((a, d) => a + lostTo(d), 0)), 2), +y1((s) => s.satisfaction).toFixed(2), Math.round(y1((s) => s.net)), Math.round(mean(rs.map(fiveYear))), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), pc(paid), pc(reach)]);
    }
    tables.push({ id: '39b_lines_seasons', title: 'Whole seasons with ride lines off and on', note: 'The first six figures are the `today` start with the newer systems on and default settings, no loan. The last two are the balanced manager with events and cards from the run-down start.', columns: ['ride lines', 'ride spend per head yr 1', 'lost to lines yr 1 %', 'satisfaction yr 1', 'net yr 1', 'five-season net', 'reputation after yr 5', 'balanced: loan paid by yr 6 %', 'balanced: 90% of today by yr 8 %'], rows });
  }
  return { tables, metrics: M };
}
