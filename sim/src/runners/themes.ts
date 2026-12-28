/** Experiments 32 to 36 from Addendum 4: themed days. No file access. */
import { TUNABLES as T } from '../tunables.ts';
import { BALANCED_CALENDAR, BOTS, EVENT_BOTS, THEME_BOTS, THURSDAYS } from '../bots.ts';
import { makeContext } from '../core/context.ts';
import { earlierFair as newFair } from './earlier.ts';
import { defaultPolicy } from '../core/policy.ts';
import { makeLineup, smallChildChoice } from '../core/rides.ts';
import { fixedBot, runFair } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { cardOf } from '../core/themes.ts';
import type { CardId, DayContext, DayResult, FairState, Policy, SeasonResult, Weather } from '../core/types.ts';
import { SATURDAY, TUESDAY, avg, fiveYear, foodOf, runDay, serious, slim, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { liveToday } from './growth.ts';
import { mean, seeds, share } from './stats.ts';

const MONDAY = 5, SUNDAY = 4, THURSDAY = 8, FIRST_SATURDAY = 3;
export const CARDS: CardId[] = ['senior', 'family', 'veterans', 'college', 'kids', 'sensory', 'charity', 'cause', 'freeMorning'];
export const DISCOUNTS = CARDS.filter((c) => cardOf(c).discount);
const pc = (x: number) => +(100 * x).toFixed(1);
type Calendar = Policy['calendar'];

export const only = (card: CardId | null, ...on: number[]): Calendar => Array.from({ length: 12 }, (_, d) => (on.includes(d) ? card : null));
const withCalendar = (calendar: Calendar, f: (p: Policy) => void = () => {}): Policy => tweak((p) => { p.calendar = [...calendar]; f(p); });
const play = (n: number, p: Policy, day: number, w: Weather, change?: (s: FairState) => void): DayResult[] =>
  seeds(n).map((s) => runDay(s, p, makeContext(s, 1, day, w), liveToday(s, change)));
/** A season of ordinary weather, so that a card's effect is not lost in storms. */
const evenSeason = (s: number): DayContext[] => Array.from({ length: 12 }, (_, d) => makeContext(s, 1, d, 'normal'));
/** Sales from 19:00 to closing. */
const late = (d: DayResult) => [10, 11, 12, 13].reduce((a, h) => a + d.ridesHourly[h]! + d.foodHourly.reduce((q, c) => q + c[h]!, 0), 0);

export function runThemesLab(n = 1000): Lab {
  const tables: Table[] = [];
  const M: Record<string, number> = {};
  const m = Math.min(n, 600), few = Math.min(n, 300);

  // 32. Each card alone
  {
    const rows: Cell[][] = [];
    for (const [label, day] of [['Tuesday', TUESDAY], ['Saturday', SATURDAY]] as const) {
      const base = play(m, defaultPolicy(), day, 'normal');
      const plain = seeds(few).map((s) => simulateSeason(liveToday(s), defaultPolicy(), evenSeason(s)));
      for (const card of [null, ...CARDS]) {
        const p = withCalendar(only(card, day));
        const ds = card ? play(m, p, day, 'normal') : base;
        const v = avg(ds, (d) => d.visitors), extra = v - avg(base, (d) => d.visitors);
        const mix = [0, 1, 2, 3].map((s) => avg(ds, (d) => d.bySegment[s]! / d.visitors));
        // Visits lost by the other eleven days once the card is on the calendar.
        const taken = card ? avg(seeds(few), (s) => {
          const season = simulateSeason(liveToday(s), p, evenSeason(s));
          return season.days.reduce((a, d, i) => (i === day ? a : a + plain[s - 1]!.days[i]!.visitors - d.visitors), 0);
        }) : 0;
        const gate = avg(ds, (d) => d.gate / d.visitors), gain = avg(ds, (d) => d.contribution) - avg(base, (d) => d.contribution);
        rows.push([label, card ? cardOf(card).name : 'No card', Math.round(v), pc(v / avg(base, (d) => d.visitors) - 1), ...mix.map(pc), +gate.toFixed(2), +avg(ds, (d) => foodOf(d) / d.visitors).toFixed(2), +avg(ds, (d) => d.rides / d.visitors).toFixed(2), +avg(ds, (d) => d.rideUnits / d.visitors).toFixed(2), +avg(ds, (d) => d.satisfaction).toFixed(1), Math.round(gain), Math.round(taken)]);
        if (card) {
          const k = `card_${card}_${label}`;
          M[`${k}_vis`] = v / avg(base, (d) => d.visitors) - 1; M[`${k}_gate`] = gate / avg(base, (d) => d.gate / d.visitors) - 1; M[`${k}_gain`] = gain;
          M[`${k}_family`] = mix[0]! - avg(base, (d) => d.bySegment[0]! / d.visitors);
          M[`${k}_rides`] = avg(ds, (d) => d.rideUnits / d.visitors) / avg(base, (d) => d.rideUnits / d.visitors) - 1;
          M[`${k}_taken`] = extra > 0 ? taken / extra : 0;
        }
      }
    }
    tables.push({ id: '32_cards', title: 'Each theme card alone', note: 'Normal weather. Ride purchases are counted at normal prices, so a cheap wristband does not hide them. The last column is over the other eleven days of an ordinary-weather season.', columns: ['day', 'card', 'visitors', 'visitors %', 'families %', 'adults %', 'seniors %', 'teens %', 'gate per head', 'food per head', 'rides per head', 'ride purchases per head', 'satisfaction', 'change in day profit $', 'taken from other days'], rows });
  }

  // 33. Calendars
  {
    const rows: Cell[][] = [];
    const real = [...T.themes.ohio2026] as Calendar;
    // The two deepest discounts in turn, one on every day of the fair.
    const daily: Calendar = Array.from({ length: 12 }, (_, d) => (d % 2 ? 'senior' : 'family'));
    const plans: [string, string, Calendar, number[]][] = [['No cards', 'none', only(null), []], ['Real 2026 calendar', 'real', real, []], ['Real calendar with its two $3 Thursdays', 'realdeal', real, THURSDAYS], ['A discount card every day', 'daily', daily, []], ['Weekday discounts only (cautious)', 'cautious', THEME_BOTS.cautious.policy(newFair(1, 'today'), null).calendar, []], ["Balanced manager's own pick", 'balanced', BALANCED_CALENDAR, THURSDAYS]];
    for (const [name, key, calendar, deals] of plans) {
      const p = withCalendar(calendar, (q) => { q.dealDays = deals; });
      const rs = seeds(m).map((s) => slim(runFair(s, fixedBot(p), 5, liveToday(s), true)));
      const y = (k: number, f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[k]!.season));
      rows.push([name, calendar.filter((c) => c !== null).length, Math.round(y(0, (s) => s.visitors)), +y(0, (s) => s.revenue.gate / s.visitors).toFixed(2), Math.round(y(0, (s) => s.net)), +y(0, (s) => s.satisfaction).toFixed(2), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), Math.round(y(4, (s) => s.visitors)), Math.round(y(4, (s) => s.net)), Math.round(avg(rs, fiveYear))]);
      M[`cal_${key}_vis`] = y(0, (s) => s.visitors); M[`cal_${key}_yield`] = y(0, (s) => s.revenue.gate / s.visitors); M[`cal_${key}_net`] = y(0, (s) => s.net);
      M[`cal_${key}_sat`] = y(0, (s) => s.satisfaction); M[`cal_${key}_rep`] = avg(rs, (r) => r.years[4]!.reputation); M[`cal_${key}_five`] = avg(rs, fiveYear);
    }
    tables.push({ id: '33a_calendars', title: 'Theme calendars over a season, today start', note: 'Default settings, no loan. The balanced pick is the real calendar plus two deal Thursdays, so it equals the row above it.', columns: ['calendar', 'cards', 'visitors yr 1', 'gate per head yr 1', 'net yr 1', 'satisfaction yr 1', 'reputation after yr 5', 'visitors yr 5', 'net yr 5', 'five-season net'], rows });

    const rows2: Cell[][] = [];
    for (const name of ['cautious', 'balanced'] as const) for (const [set, bots] of [['none', BOTS], ['deals and shows', EVENT_BOTS], ['deals, shows and cards', THEME_BOTS]] as const) {
      if (name === 'cautious' && bots === EVENT_BOTS) continue; // the cautious manager runs no deals or shows
      const rs = seeds(m).map((s) => slim(runFair(s, bots[name], 10, newFair(s, 'rundown'))));
      const paid = share(rs.map((r) => (r.years.find((l) => l.loanBalance <= 0)?.year ?? 99) <= 6)), fired = share(rs.map((r) => r.final.fired));
      const reach = share(rs.map((r) => r.years.slice(0, 8).some((l) => l.season.visitors >= 0.9 * T.starts.todayVisitors)));
      const on = rs.filter((r) => r.years.length >= 6);
      rows2.push([name, name === 'cautious' && bots === THEME_BOTS ? 'cards' : set, pc(paid), pc(fired), pc(reach), Math.round(avg(on, (r) => r.years[5]!.season.visitors)), +avg(on, (r) => r.years[5]!.season.satisfaction).toFixed(1), Math.round(avg(on, (r) => mean(r.years.slice(0, 6).map((l) => l.season.net))))]);
    }
    tables.push({ id: '33b_theme_managers', title: 'Managers with events and theme cards, run-down start', columns: ['manager', 'uses', 'paid by yr 6 %', 'fired by yr 10 %', '90% of today by yr 8 %', 'visitors yr 6', 'satisfaction yr 6', 'mean net, yrs 1 to 6'], rows: rows2 });
  }

  // 34. Placement
  {
    const rows: Cell[][] = [];
    for (const [label, key, day] of [['Monday', 'mon', MONDAY], ['First Saturday', 'sat', FIRST_SATURDAY]] as const) {
      const a = play(m, defaultPolicy(), day, 'normal'), b = play(m, withCalendar(only('family', day)), day, 'normal');
      const d = (f: (x: DayResult) => number) => avg(b, f) - avg(a, f);
      const seasons = [only(null), only('family', day)].map((c) => avg(seeds(m), (s) => simulateSeason(liveToday(s), withCalendar(c)).net));
      M[`place_${key}`] = d((x) => x.contribution);
      rows.push([label, pc(avg(a, (x) => x.capUsed)), Math.round(d((x) => x.visitors)), Math.round(d((x) => x.turnedAway)), Math.round(d((x) => x.gate)), Math.round(d((x) => foodOf(x) + x.rides)), +d((x) => x.satisfaction).toFixed(1), Math.round(d((x) => x.contribution)), Math.round(seasons[1]! - seasons[0]!)]);
    }
    tables.push({ id: '34_placement', title: 'Family Discount Day on a Monday and on a Saturday', columns: ['day', 'lot use before %', 'extra visitors', 'extra turned away', 'gate change $', 'food and ride sales change $', 'satisfaction change', 'change in day profit $', 'change in season net $'], rows });
  }

  // 35. Knock-ons
  {
    const rows: Cell[][] = [];
    const cool = (p: Policy) => { p.cooling = [0, 1, 1, 0, 0, 0]; };
    const hotBase = play(m, defaultPolicy(), TUESDAY, 'hot');
    for (const [name, key, p] of [['Normal hot Tuesday', 'base', defaultPolicy()], ['Senior Day, no cooling', 'senior0', withCalendar(only('senior', TUESDAY))], ['Senior Day, 2 stations', 'senior2', withCalendar(only('senior', TUESDAY), cool)]] as const) {
      const ds = key === 'base' ? hotBase : play(m, p, TUESDAY, 'hot');
      M[`heat_${key}`] = avg(ds, (d) => d.heatEvents);
      rows.push([name, Math.round(avg(ds, (d) => d.visitors)), pc(avg(ds, (d) => d.bySegment[2]! / d.visitors)), +avg(ds, (d) => d.heatEvents).toFixed(2), +avg(ds, (d) => d.satisfactionLines.heat).toFixed(1), pc(avg(ds, (d) => d.indoorShare)), +avg(ds, (d) => d.satisfaction).toFixed(1), Math.round(avg(ds, (d) => d.contribution) - avg(hotBase, (d) => d.contribution))]);
    }
    tables.push({ id: '35a_senior_heat', title: 'Senior Day in the heat', columns: ['case', 'visitors', 'seniors %', 'heat events', 'heat line', 'time in exhibit halls %', 'satisfaction', 'change in day profit $'], rows });

    const weighted = BOTS.balanced.policy(newFair(1, 'today'), null).security;
    const bare = (p: Policy) => { p.security.night = [0, 0, 0, 0, 0, 0]; };
    const rows2: Cell[][] = [];
    for (const [plan, key, f] of [['No night officers', 'none', bare], ['Weighted plan', 'weighted', (p: Policy) => { p.security = structuredClone(weighted); }]] as const) for (const card of [null, 'college'] as const) {
      const ds = play(n, withCalendar(only(card, THURSDAY), f), THURSDAY, 'normal');
      const k = `college_${key}_${card ? 'card' : 'plain'}`;
      M[`${k}_late`] = avg(ds, late); M[`${k}_beer`] = avg(ds, (d) => d.beer); M[`${k}_tension`] = avg(ds, (d) => d.lateTension); M[`${k}_risk`] = share(ds.map(serious));
      rows2.push([plan, card ? 'College Student Day' : 'No card', Math.round(avg(ds, (d) => d.visitors)), pc(avg(ds, (d) => d.bySegment[1]! / d.visitors)), Math.round(avg(ds, late)), Math.round(avg(ds, (d) => d.beer)), Math.round(avg(ds, (d) => d.eveningCrowd)), +avg(ds, (d) => d.lateTension).toFixed(1), Math.round(avg(ds, (d) => Math.max(...d.peakTension))), pc(share(ds.map(serious)))]);
    }
    tables.push({ id: '35b_college_night', title: 'College Student Day on a Thursday evening', columns: ['security', 'day', 'visitors', 'adults %', 'sales after 19:00', 'beer sales', 'mean evening crowd', 'mean tension from 20:00', 'peak tension', 'serious incident %'], rows: rows2 });

    const rows3: Cell[][] = [];
    const c = T.rides.contracts[2];
    for (const [name, key, counts] of [['Ohio 2026 mix, 24 / 14 / 17', 'today', T.rides.today], ['Rich in kiddie rides, 15 / 12 / 28', 'rich', [15, 12, 28]], ['Poor in kiddie rides, 45 / 8 / 2', 'poor', [45, 8, 2]]] as const) {
      const rides = makeLineup(counts, c.age, 0, c.swaps), set = (s: FairState) => { s.rides = rides; };
      const a = play(m, defaultPolicy(), TUESDAY, 'normal', set), b = play(m, withCalendar(only('kids', TUESDAY)), TUESDAY, 'normal', set);
      const d = (f: (x: DayResult) => number) => avg(b, f) - avg(a, f);
      M[`kids_${key}`] = d((x) => x.contribution); M[`kids_${key}_vis`] = d((x) => x.visitors);
      rows3.push([name, +smallChildChoice(rides).toFixed(2), Math.round(d((x) => x.visitors)), Math.round(d((x) => x.bySegment[0]!)), Math.round(d((x) => x.rides)), +d((x) => x.satisfaction).toFixed(1), Math.round(d((x) => x.contribution)), Math.round(d((x) => x.contribution) + cardOf('kids').cost)]);
    }
    tables.push({ id: '35c_kids_day', title: 'Kids Day on a Tuesday by ride lineup', columns: ['lineup, thrill / family / kiddie', 'choice for small children', 'extra visitors', 'extra family members', 'ride sales change $', 'satisfaction change', 'change in day profit $', 'before the setup cost $'], rows: rows3 });

    const rows4: Cell[][] = [];
    for (const [label, day, w] of [['Sunday', SUNDAY, 'fine'], ['Saturday', SATURDAY, 'fine']] as const) for (const card of [null, 'veterans'] as const) {
      const ds = play(n, withCalendar(only(card, day), bare), day, w);
      const risk = share(ds.map(serious));
      M[`vets_${label}_${card ? 'card' : 'plain'}`] = risk;
      rows4.push([label, card ? 'Veterans and Military Day' : 'No card', Math.round(avg(ds, (d) => d.visitors)), Math.round(avg(ds, (d) => d.eveningUnsupervised)), +avg(ds, (d) => d.lateTension).toFixed(1), Math.round(avg(ds, (d) => Math.max(...d.peakTension))), pc(risk), card ? pc(risk / M[`vets_${label}_plain`]! - 1) : '']);
    }
    tables.push({ id: '35d_veterans_night', title: 'Veterans and Military Day with no night officers', note: 'Fine weather. The daytime patrol stays on duty in every row.', columns: ['day', 'card', 'visitors', 'unsupervised teens', 'mean tension from 20:00', 'peak tension', 'serious incident %', 'relative change %'], rows: rows4 });
  }

  // 36. Repeats
  {
    const rows: Cell[][] = [];
    const base = seeds(few).map((s) => simulateSeason(liveToday(s), defaultPolicy(), evenSeason(s)));
    for (const card of ['senior', 'family', 'college'] as const) for (const on of [[6], [6, 7], [5, 6, 7, 8]]) {
      const p = withCalendar(only(card, ...on));
      const xs = seeds(few).map((s) => simulateSeason(liveToday(s), p, evenSeason(s)));
      // Extra visitors against the same day with no card, after the visits that moved away from it to the other card days.
      const gain = on.map((d) => avg(xs, (r) => r.days[d]!.visitors) / avg(base, (r) => r.days[d]!.visitors) - 1);
      rows.push([cardOf(card).name, on.length, ...[0, 1, 2, 3].map((i) => (i < on.length ? pc(gain[i]!) : '')), Math.round(avg(xs, (r) => r.visitors) - avg(base, (r) => r.visitors)), +avg(xs, (r) => r.days.reduce((a, d) => a + d.satisfactionLines.extras, 0)).toFixed(1), Math.round(avg(xs, (r) => r.net) - avg(base, (r) => r.net))]);
      if (on.length === 2) M[`repeat_${card}`] = gain[1]! / gain[0]!;
    }
    tables.push({ id: '36_repeats', title: 'Using the same card again', note: 'Ordinary weather every day. Cards run from Monday to Thursday of the second week, so the days are alike.', columns: ['card', 'uses', '1st use, visitors %', '2nd %', '3rd %', '4th %', 'extra visitors, season', 'goodwill points', 'change in season net $'], rows });
  }
  return { tables, metrics: M };
}
