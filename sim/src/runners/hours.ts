/** Experiment 37 from Addendum 5: a day played hour by hour against the same day in one call. No file access. */
import { BOTS, THEME_BOTS } from '../bots.ts';
import { ACTS } from '../data/acts.ts';
import { makeContext } from '../core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay, simulateDay } from '../core/day.ts';
import type { DayState } from '../core/day.ts';
import { isDealDay } from '../core/events.ts';
import { addendumFive as newFair } from './earlier.ts';
import { defaultPolicy, parcelEffects } from '../core/policy.ts';
import { foodMarkets } from '../core/vendors.ts';
import type { FairState, Policy, Weather } from '../core/types.ts';
import type { Cell, Lab } from './lab.ts';
import { seeds } from './stats.ts';

const WEATHER: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];

/** Counts the plain values in a result and those that differ. Exact comparison, with no rounding. */
export function compareFields(a: unknown, b: unknown): { fields: number; differ: number } {
  if (a === null || typeof a !== 'object' || b === null || typeof b !== 'object') return { fields: 1, differ: Object.is(a, b) ? 0 : 1 };
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let fields = 0, differ = 0;
  for (const k of keys) { const r = compareFields((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]); fields += r.fields; differ += r.differ; }
  return { fields, differ };
}

/** Everything on at once, to reach as many branches of the day as possible. */
const everything = (p: Policy): Policy => ({
  ...p, calendar: ['kids', 'sensory', 'cause', 'charity', 'veterans', 'family', 'senior', 'freeMorning', 'college', 'charity', 'seniorMorning', null],
  dealDays: [1, 6, 8, 10], show: 'drones', showDays: [2, 3, 6, 9, 10], parkAndRide: Array(12).fill(1), cooling: [1, 1, 1, 0, 0, 0], coolingHotDaysOnly: false,
  ownStands: 2, bill: ACTS.filter((_, i) => i % 2 === 0).map((a) => ({ act: a.id, price: a.price })), chaperone: true, bagChecks: true, lights: true, cameras: true, lateActivity: true, closeHour: 13,
});

export function runHoursLab(n = 1000): Lab {
  const rows: Cell[][] = [], M: Record<string, number> = {}, tested = Math.max(200, Math.min(n, 300));
  const starts: [string, (s: number) => FairState][] = [['today, newer systems neutral', (s) => newFair(s, 'today')], ['today, newer systems on', (s) => newFair(s, 'today', true)], ['run-down', (s) => newFair(s, 'rundown')]];
  const settings: [string, (s: FairState) => Policy][] = [
    ['Default', (s) => defaultPolicy(s.start)], ['Greedy, no officers', (s) => BOTS.greedy.policy(s, null)], ['Balanced with events and cards', (s) => THEME_BOTS.balanced.policy(s, null)], ['Every switch on', (s) => everything(defaultPolicy(s.start))],
  ];
  let days = 0, differ = 0;
  for (const [start, make] of starts) for (const [name, settle] of settings) {
    const c = { days: 0, fields: 0, differ: 0, incidents: 0 };
    for (const s of seeds(tested)) {
      const state = make(s), p = settle(state), day = s % 12, market = foodMarkets(state, p, isDealDay(p, day)), e = parcelEffects(state), ctx = makeContext(s, 1, day, WEATHER[s % 5]!);
      const whole = simulateDay(state, p, market, e, ctx);
      let d = beginDay(state, p, market, e, ctx);
      // Saved and loaded again before every hour.
      while (!dayOver(d)) d = advanceHour(JSON.parse(JSON.stringify(d)) as DayState);
      const r = compareFields(finishDay(d), whole);
      c.days++; c.fields += r.fields; c.differ += r.differ; c.incidents += whole.incidents.length;
    }
    rows.push([start, name, c.days, c.fields, c.incidents, c.differ]);
    days += c.days; differ += c.differ;
  }
  M.steps_days = days; M.steps_seeds = tested; M.steps_differ = differ;
  return {
    tables: [{ id: '37_stepped', title: 'Hour by hour against the whole day', note: 'Weather and day of the season rotate with the seed, so all five kinds of weather and all twelve days appear in every row. The stepped day is turned into JSON text and read back before each hour.', columns: ['start', 'settings', 'days compared', 'values compared', 'incidents in them', 'values that differ'], rows }],
    metrics: M,
  };
}
