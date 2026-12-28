/** Experiments 40 and 41 from Addendum 5: vendor mood and warnings. No file access. */
import { TUNABLES as T } from '../tunables.ts';
import { BOTS, EVENT_BOTS, THURSDAYS, moodBot } from '../bots.ts';
import { isDeepStrictEqual } from 'node:util';
import { seasonMood } from '../core/mood.ts';
import { winter } from '../core/offseason.ts';
import { addendumFive as newFair } from './earlier.ts';
import { defaultPolicy } from '../core/policy.ts';
import { runFair } from '../core/run.ts';
import type { Bot } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { TIERS } from '../core/vendors.ts';
import type { FairState, MoodCause, Policy, SeasonMood, StartKind } from '../core/types.ts';
import { avg, fiveYear, slim } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { linedToday } from './lines.ts';
import { quantile, seeds, share } from './stats.ts';

const pc = (x: number) => +(100 * x).toFixed(1);
const EVERY_DAY = Array.from({ length: T.calendar.seasonDays }, (_, i) => i);
const DEALS: Record<number, number[]> = { 0: [], 2: THURSDAYS, 12: EVERY_DAY };
export const CAUSES: Record<MoodCause, string> = { commission: 'commission', dealDays: 'deal days', cheapStand: 'a cheap fair-run stand', noHookup: 'no hookup', longLines: 'long lines', weather: 'slow days from weather' };
const BANDS = ['ready to leave', 'unhappy', 'uneasy', 'settled'];
export const bandIndex = (mood: number): number => { const i = T.mood.bands.findIndex((b) => mood < b); return i < 0 ? BANDS.length - 1 : i; };

const settings = (start: StartKind, commission: number, deals: number): Policy => { const p = defaultPolicy(start); p.commission = commission; p.dealDays = DEALS[deals]!; return p; };
/** One season, its mood log, and which vendors had left by the next spring. */
function season(state: FairState, p: Policy): { mood: SeasonMood; left: Set<number> } {
  const s = simulateSeason(state, p), next = winter(state, s, p, []).state, back = new Set(next.vendors.map((v) => v.id));
  return { mood: seasonMood(state, p, s.days), left: new Set(state.vendors.filter((v) => !back.has(v.id)).map((v) => v.id)) };
}

export function runMoodLab(n = 1000): Lab {
  const tables: Table[] = [], M: Record<string, number> = {}, m = Math.min(n, 300);
  const rows40: Cell[][] = [], rows41: Cell[][] = [];
  const bands = BANDS.map(() => ({ all: 0, left: 0, sum: 0 }));
  let warnings = 0, two = 0;
  for (const start of ['today', 'rundown'] as const) for (const commission of [0.15, 0.2, 0.25]) for (const deals of [0, 2, 12]) {
    const p = settings(start, commission, deals);
    const xs = seeds(m).map((s) => season(start === 'today' ? linedToday(s) : newFair(s), p));
    const grade = TIERS.map(() => ({ all: 0, left: 0, mood: 0 }));
    for (const x of xs) for (const v of x.mood.vendors) {
      const g = grade[TIERS.indexOf(v.tier)]!, gone = x.left.has(v.id) ? 1 : 0, b = bands[bandIndex(v.mood)]!;
      g.all++; g.left += gone; g.mood += v.mood;
      b.all++; b.left += gone; b.sum += v.mood;
    }
    const cell = (i: number, f: (g: (typeof grade)[0]) => number): Cell => (grade[i]!.all ? +f(grade[i]!).toFixed(0) : '');
    rows40.push([start, `${100 * commission}%`, deals, ...TIERS.flatMap((_, i) => [cell(i, (g) => g.mood / g.all), cell(i, (g) => (100 * g.left) / g.all)])]);

    const first = xs.map((x) => x.mood.warnings[0]);
    for (const x of xs) for (const w of x.mood.warnings) { warnings++; if (w.causes.length === 2 && w.causes[0] !== w.causes[1]) two++; }
    const heard = xs.filter((x) => x.mood.warnings.length > 0);
    const by = (day: number) => share(first.map((w) => w !== undefined && w.day < day));
    const meanDay = (k: number): Cell => { const on = xs.filter((x) => x.mood.warnings.length > k); return on.length < m * 0.02 ? '' : +avg(on, (x) => x.mood.warnings[k]!.day + 1).toFixed(1); };
    const common = (i: 0 | 1): Cell => {
      if (heard.length < m * 0.02) return '';
      const count = new Map<MoodCause, number>();
      for (const x of heard) count.set(x.mood.warnings[0]!.causes[i], (count.get(x.mood.warnings[0]!.causes[i]) ?? 0) + 1);
      const [cause, k] = [...count].sort((a, b) => b[1] - a[1])[0]!;
      return `${CAUSES[cause]} (${Math.round((100 * k) / heard.length)}%)`;
    };
    rows41.push([start, `${100 * commission}%`, deals, pc(by(4)), pc(by(6)), pc(by(12)), meanDay(0), meanDay(1), meanDay(2), pc(xs.filter((x) => x.mood.warnings.length > 1).length / m), pc(xs.filter((x) => x.mood.warnings.length > 2).length / m), common(0), common(1)]);
    if (start === 'today') {
      const k = `warn_c${1000 * commission}_d${deals}`, changed: MoodCause = deals > 2 ? 'dealDays' : 'commission';
      M[`${k}_day4`] = by(4); M[`${k}_day6`] = by(6); M[`${k}_ever`] = by(12);
      M[`${k}_match`] = heard.length ? share(heard.map((x) => x.mood.warnings[0]!.causes[0] === changed)) : 0;
    } else M[`rundown_c${1000 * commission}_d${deals}_ever`] = by(12);
  }
  M.warn_all = warnings; M.warn_two = two;
  tables.push({ id: '40a_mood_by_grade', title: 'Vendor mood at closing day and who left that winter, by grade', note: 'Season one, default settings except the two shown. Mood runs from 0 to 100. A blank means the fair has no stands of that grade.', columns: ['start', 'commission', 'deal days', ...[1, 2, 3, 4].flatMap((g) => [`grade ${g} mood`, `grade ${g} left %`])], rows: rows40 });
  const edges = [0, ...T.mood.bands, 100];
  tables.push({ id: '40b_mood_bands', title: 'What each mood band did in winter', note: 'Every vendor from the table above, all settings together.', columns: ['band', 'mood', 'vendors', 'mean mood', 'left %'], rows: bands.map((b, i) => [BANDS[i]!, `${edges[i]} to ${edges[i + 1]}`, b.all, b.all ? +(b.sum / b.all).toFixed(0) : '', b.all ? pc(b.left / b.all) : '']) });
  M.mood_low_left = bands[0]!.left / bands[0]!.all; M.mood_high_left = bands[3]!.left / bands[3]!.all;
  tables.push({ id: '41a_warnings', title: 'When vendors start to complain, season one', note: 'Days count from 1. Cause columns show the most common first and second cause of the first warning, with its share of the runs that had one.', columns: ['start', 'commission', 'deal days', 'warned by day 4 %', 'by day 6 %', 'at any time %', 'note, mean day', 'letter, mean day', 'public complaint, mean day', 'reach a letter %', 'reach a complaint %', 'first cause', 'second cause'], rows: rows41 });

  // 41b. What listening is worth
  {
    const rows: Cell[][] = [], few = Math.min(n, 200);
    for (const [start, commission, deals] of [['today', 0.15, 2], ['today', 0.2, 2], ['today', 0.25, 0], ['today', 0.15, 12], ['today', 0.25, 12], ['rundown', 0.25, 0], ['rundown', 0.15, 12]] as const) {
      const run = (reacts: boolean) => seeds(few).map((s) => runFair(s, moodBot(reacts ? 'reacts' : 'ignores', reacts, commission, DEALS[deals]!), 5, start === 'today' ? linedToday(s) : newFair(s), true)).map((r) => ({
        five: fiveYear(r), last: r.years[4]!, end: r.years[4]!.season.mood?.plan, warned: r.years.filter((y) => (y.season.mood?.warnings.length ?? 0) > 0).length,
        iconic: r.years[4]!.season.iconicCount, vendors: slim(r).years[4]!.season.vendorQuality,
      }));
      const a = run(false), b = run(true), gain = a.map((x, i) => b[i]!.five - x.five);
      M[`react_${start}_c${1000 * commission}_d${deals}`] = avg(gain, (x) => x);
      rows.push([start, `${100 * commission}%`, deals, Math.round(avg(a, (x) => x.five)), Math.round(avg(b, (x) => x.five)), Math.round(avg(gain, (x) => x)), Math.round(quantile(gain, 0.1)), Math.round(quantile(gain, 0.9)), +avg(b, (x) => x.warned).toFixed(1), pc(avg(b, (x) => x.end!.commission)), +avg(b, (x) => x.end!.dealDays.length).toFixed(1), +avg(a, (x) => x.iconic).toFixed(1), +avg(b, (x) => x.iconic).toFixed(1)]);
    }
    tables.push({ id: '41b_listening', title: 'The balanced manager with a bad habit, ignoring or answering warnings', note: 'Five seasons, no loan. The manager opens with the commission and deal days shown. Answering a warning costs 2.5 points of commission or one deal day the next season, never below 15%.', columns: ['start', 'opening commission', 'opening deal days', 'five-season net, ignores', 'five-season net, answers', 'difference', 'p10', 'p90', 'seasons with a warning', 'commission in yr 5 %', 'deal days in yr 5', 'grade 4 stands yr 5, ignores', 'grade 4 stands yr 5, answers'], rows });
  }

  // Target 46: reading the mood changes nothing.
  {
    let moved = 0, runs = 0;
    const plain = (b: Bot): Bot => ({ ...b, readsMood: true });
    for (const s of seeds(Math.min(n, 20))) for (const bot of [BOTS.balanced, BOTS.greedy, EVENT_BOTS.balanced]) for (const make of [() => newFair(s), () => linedToday(s)]) {
      const a = runFair(s, bot, 5, make()), b = runFair(s, plain(bot), 5, make());
      const strip = b.years.map((y) => { const { mood: _, ...rest } = y.season; return { ...y, season: rest }; });
      runs++;
      if (!isDeepStrictEqual(a.years, strip) || !isDeepStrictEqual(a.final, b.final)) moved++;
    }
    M.mood_moved = moved; M.mood_runs = runs;
  }
  return { tables, metrics: M };
}
