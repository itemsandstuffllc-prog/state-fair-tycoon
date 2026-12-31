import { BOTS } from '@sim/bots.ts';
import { collectLoan, winter } from '@sim/core/offseason.ts';
import type { FairState, Policy, SeasonResult } from '@sim/core/types.ts';
import { TIERS } from '@sim/core/vendors.ts';
import { simulateSeason } from '@sim/core/season.ts';
import { policyFor } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
import { PLAN, withPlan } from './plan.ts';
import type { Plan } from './plan.ts';

// The forecast over several seasons goes on from the seasons that the first forecast has played, so none is played twice. Season one opens with the prices
// on the page. From then on the player's own parts are held in every season, and what the plan leaves out is the manager's to change from year to year.

/** One forecast fair, followed until the last season or until the lender ends it. */
export interface Course {
  /** The seasons that were played, in order. */
  seasons: SeasonResult[];
  /** The fair's name after each winter. */
  names: number[];
  /** Whether the lender ended it, after any of its seasons. */
  ended: boolean;
  /** The share of all stands that came back after the first winter, and of each grade. Null for a grade the fair did not have, and with no winter at all. */
  back: number | null;
  backByGrade: (number | null)[];
  /** Acts that were not booked in the winters because there was no money for the deposit. */
  dropped: number;
}

/** What the forecast fairs came to on average over the years. */
export interface Years {
  /** How many fairs were followed, and how many of them the lender ended before the last season was over and paid for. */
  runs: number; ended: number;
  /** The share of stands that came back after the first winter, and of each grade. */
  back: number | null;
  backByGrade: (number | null)[];
  /** In how many of the fairs an act was not booked for want of a deposit, and how many acts that were in all. */
  dropped?: { fairs: number; acts: number };
  /** What all the seasons left before the loan payments, added up. A fair the lender ended adds nothing after that. */
  money: number;
  /** The last season, on average over the fairs that got through it. Null when none did. */
  last: { popups: number; signature: number; stands: number; visitors: number; name: number } | null;
}

/** Follows one fair on from a season that has been played, with the simulation's own steps: the lender, the winter, the next season. `own` is held in every one. */
export async function follow(first: SeasonRun, own: Plan | undefined, pause?: () => Promise<void>, signal?: AbortSignal, seasons = PLAN.years.seasons): Promise<Course> {
  const bot = BOTS[first.settings.manager], held = (state: FairState, last: SeasonResult): Policy => withPlan(bot.policy(state, last), own, state);
  const course: Course = { seasons: [first.season], names: [], ended: false, back: null, backByGrade: TIERS.map(() => null), dropped: 0 };
  let state = first.opening, season = first.season, policy = policyFor(first.settings, state);
  for (;;) {
    ({ state } = collectLoan(state, season, policy));
    if (state.fired) return { ...course, ended: true };
    const { state: next, report } = winter(state, season, held(state, season), bot.buy(state, season), bot.works?.(state, season));
    if (course.names.length === 0) {
      course.back = report.returned / Math.max(1, report.returned + report.left);
      course.backByGrade = report.returnByGrade.map((share, grade) => (season.grades[grade]! > 0 ? share : null));
    }
    // A season after the last one that is shown is never played, so what was not booked for it says nothing.
    if (course.seasons.length < seasons) course.dropped += report.actsDropped;
    state = next;
    course.names.push(state.reputation);
    if (course.seasons.length >= seasons) return course;
    signal?.throwIfAborted();
    await pause?.();
    policy = held(state, season);
    season = simulateSeason(state, policy);
    course.seasons.push(season);
  }
}

/** The averages over some fairs that were followed. */
export function yearsOf(courses: readonly Course[]): Years {
  const mean = (xs: readonly number[]): number | null => (xs.length === 0 ? null : xs.reduce((sum, x) => sum + x, 0) / xs.length), some = (xs: readonly (number | null)[]): number[] => xs.filter((x) => x !== null);
  const through = courses.filter((c) => !c.ended), last = (of: (season: SeasonResult) => number): number => mean(through.map((c) => of(c.seasons.at(-1)!)))!;
  return {
    runs: courses.length, ended: courses.length - through.length, back: mean(some(courses.map((c) => c.back))), backByGrade: TIERS.map((_, grade) => mean(some(courses.map((c) => c.backByGrade[grade]!)))),
    dropped: { fairs: courses.filter((c) => c.dropped > 0).length, acts: courses.reduce((sum, c) => sum + c.dropped, 0) },
    money: mean(courses.map((c) => c.seasons.reduce((sum, s) => sum + s.net, 0)))!,
    last: through.length === 0 ? null : {
      popups: last((s) => s.grades[0]!), signature: last((s) => s.grades[TIERS.length - 1]!), stands: last((s) => s.vendorCount), visitors: last((s) => s.visitors), name: mean(through.map((c) => c.names.at(-1)!))!,
    },
  };
}

/** Follows the first few of the forecast's fairs over the years. */
export async function forecastYears(runs: readonly SeasonRun[], own: Plan | undefined, pause?: () => Promise<void>, signal?: AbortSignal): Promise<Years> {
  const courses: Course[] = [];
  for (const run of runs.slice(0, PLAN.years.runs)) courses.push(await follow(run, own, pause, signal));
  return yearsOf(courses);
}
