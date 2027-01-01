/** Experiments 97 to 108 from Addendum 13: theme days that pay their way, and managers who run a calendar. No file access. */
import { createHash } from 'node:crypto';
import { BOTS, CALENDARS } from '../bots.ts';
import { CALENDAR_RULE, RULES_BEFORE_CALENDAR } from '../core/balance.ts';
import { yieldShare } from '../core/day.ts';
import { LEVELS } from '../core/levels.ts';
import { newFair } from '../core/offseason.ts';
import { smallChildChoice } from '../core/rides.ts';
import { runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { cardOf, cardRules, kidsScale, morningFree } from '../core/themes.ts';
import type { BalanceSwitch, CardId, FairState, Level, Policy, StartKind } from '../core/types.ts';
import { TUNABLES as T } from '../tunables.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { runLevelsLab } from './levels.ts';
import { seeds, share } from './stats.ts';

/** The game's own rules as they were when this part was written, with the calendar rule and without it. `runCalendarGoals` can play it by others, to measure the same goals again. */
let ON: readonly BalanceSwitch[] = [...RULES_BEFORE_CALENDAR, CALENDAR_RULE], OFF: readonly BalanceSwitch[] = RULES_BEFORE_CALENDAR;
type Calendar = Policy['calendar'];
type Plan = Pick<Policy, 'calendar' | 'dealDays' | 'show' | 'showDays'>;
interface Part { tables: Table[]; metrics: Record<string, number> }
const DAYS = T.calendar.seasonDays, NAMES = ['Wed 1', 'Thu 2', 'Fri 3', 'Sat 4', 'Sun 5', 'Mon 6', 'Tue 7', 'Wed 8', 'Thu 9', 'Fri 10', 'Sat 11', 'Sun 12'];
/** The weekday every card is measured on. It has the most room and no concert, and table 98 says how the others compare. */
export const BEST_DAY = 5;
const WEEKDAYS = [0, 1, 2, 5, 6, 7, 8, 9], SECOND_SATURDAY = 10;
const BOTH: readonly [StartKind, string, string][] = [['rundown', 'rd', 'the run-down fair'], ['today', 'td', "today's fair"]];
/** Both fairs, unless `runCalendarGoals` is asked for one. */
let PLACES = BOTH;
/** The cards a player can pick, in the order of the Calendar tab. */
export const PICKS: readonly CardId[] = ['family', 'senior', 'kids', 'college', 'veterans', 'charity', 'freeMorning', 'sensory', 'cause'];
const NONE: Calendar = Array<null>(DAYS).fill(null);
const nothing = (): Plan => ({ calendar: [...NONE], dealDays: [], show: 'none', showDays: [] });
const on = (...days: [number, CardId][]): Calendar => NONE.map((_, d) => days.find(([at]) => at === d)?.[1] ?? null);
const fix = (x: number, d = 2) => +x.toFixed(d) + 0, pc = (x: number, d = 1) => fix(100 * x, d), hundreds = (x: number) => Math.round(x / 100) * 100 + 0, thousands = (x: number) => Math.round(x / 1000) * 1000 + 0, mil = (x: number) => fix(x / 1e6);
const fair = (seed: number, start: StartKind, level: Level, rules = ON): FairState => newFair(seed, start, undefined, undefined, undefined, rules, level);

/** The first seasons of the balanced manager with nothing on his calendar, and what a calendar of cards adds to their money on the same seeds. */
function firstSeasons(n: number, start: StartKind, level: Level, rules = ON): (calendar: Calendar, take?: number) => number {
  const all = seeds(n).map((k) => { const s = fair(k, start, level, rules), p = { ...BOTS.balanced.policy(s, null), ...nothing() }; return { s, p, net: simulateSeason(s, p).net }; });
  return (calendar, take = n) => avg(all.slice(0, take), ({ s, p, net }) => simulateSeason(s, { ...p, calendar }).net - net);
}

/** What a card says of itself: what it costs, the most guests it brings, and what it takes off the average ticket. */
function facts(id: CardId, s: FairState): [number, number, number] {
  const card = cardOf(id, cardRules(s)), S = T.segments, k = card.needsKiddieRides ? kidsScale(smallChildChoice(s.rides)) : 1, sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0), whole = S.share.map((x, i) => x * yieldShare(i));
  const come = k * (sum(S.share.map((x, i) => x * card.lift[i]!)) + (card.bring ? card.lift[card.bring.from]! * S.share[card.bring.from as 0] * card.bring.per : 0)) + (card.freeMorning ? card.morning?.more ?? T.promotions.freeMorningNew : 0);
  return [card.cost, come, card.freeMorning ? morningFree(card) : 1 - sum(whole.map((x, i) => x * card.pays[i]!)) / sum(whole)];
}

/** 97. What each card had for numbers and has now, and what it does to a first season. */
function cardsLab(n: number): Part {
  const M: Record<string, number> = { ca_seeds: n }, numbers: Cell[][] = [], money: Cell[][] = [], [rd, td] = [fair(1, 'rundown', 'standard'), fair(1, 'today', 'standard')], old = (s: FairState): FairState => ({ ...s, balance: { ...s.balance, calendar: undefined } as FairState['balance'] });
  for (const id of PICKS) {
    const [a, b, c, d] = [facts(id, old(rd)), facts(id, rd), facts(id, old(td)), facts(id, td)], guests = (x: number, y: number) => (Math.abs(x - y) < 1e-9 ? `${pc(x)}` : `${pc(x)} and ${pc(y)}`);
    numbers.push([cardOf(id).name, a[0], b[0], guests(a[1], c[1]), guests(b[1], d[1]), pc(a[2]), pc(b[2])]);
  }
  for (const [start, place, name] of PLACES) for (const level of LEVELS) {
    const before = firstSeasons(n, start, level, OFF), now = firstSeasons(n, start, level);
    for (const id of PICKS) {
      const k = `ca_${place}_${level}_${id}`, day = on([BEST_DAY, id]); M[`${k}_before`] = before(day); M[`${k}_now`] = now(day);
      money.push([name, level, cardOf(id).name, hundreds(M[`${k}_before`]!), hundreds(M[`${k}_now`]!)]);
    }
  }
  return { metrics: M, tables: [
    { id: '97a_card_numbers', title: 'The numbers of the nine cards before and now, on easy and standard', columns: ['card', 'cost to put on $, before', 'now', 'most extra guests %, before', 'now', 'off the average ticket %, before', 'now'], rows: numbers, note: 'Hard keeps the numbers of before. Two numbers of guests are the run-down fair and today\'s: Kids Day draws by the rides for small children. For Free Morning the last two columns are the share of guests before noon who get in free.' },
    { id: '97b_card_money', title: 'Each card alone on the Monday: the first season against no theme', columns: ['fair', 'level', 'card', 'before $', 'now $'], rows: money, note: `The balanced manager with nothing else on his calendar, ${n} seeds.` },
  ] };
}

/** 98. Every card on every weekday and on the second Saturday. */
function daysLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [];
  for (const [start, place, name] of PLACES) for (const level of ['easy', 'standard'] as const) {
    const gain = firstSeasons(n, start, level);
    for (const id of PICKS) {
      const at = [...WEEKDAYS, SECOND_SATURDAY].map((d) => (M[`cd_${place}_${level}_${id}_${d}`] = gain(on([d, id])))); rows.push([name, level, cardOf(id).name, ...at.map((x) => Math.round(x / 10) * 10 + 0)]);
    }
  }
  return { metrics: M, tables: [{ id: '98_card_days', title: 'Each card on every weekday and on the second Saturday: the first season against no theme, in dollars', columns: ['fair', 'level', 'card', ...[...WEEKDAYS, SECOND_SATURDAY].map((d) => NAMES[d]!)], rows, note: `${n} seeds. The Monday is the one the goals are measured on: over the two fairs no weekday is clearly better for any card but Kids Day, which earns a little more on a Friday at today's fair.` }] };
}

/** 99. A second run of a card, and calendars with more and more cards on them. */
function choiceLab(n: number): Part {
  const M: Record<string, number> = {}, again: Cell[][] = [], many: Cell[][] = [];
  for (const [start, place, name] of PLACES) {
    const all = seeds(n).map((k) => { const s = fair(k, start, 'standard'); return { s, p: { ...BOTS.balanced.policy(s, null), ...nothing() } }; }), next = BEST_DAY + 1;
    const guests = (calendar: Calendar, day: number) => avg(all, ({ s, p }) => simulateSeason(s, { ...p, calendar }).days[day]!.visitors), none = guests(NONE, next);
    for (const id of PICKS) {
      const first = guests(on([next, id]), next) - none, second = guests(on([BEST_DAY, id], [next, id]), next) - guests(on([BEST_DAY, id]), next);
      M[`cr_${place}_${id}`] = second / first; again.push([name, cardOf(id).name, Math.round(first), Math.round(second), pc(second / first)]);
    }
    // One card at a time is put where it adds the most, on a few seeds, and the calendars found are then played on more of them.
    const gain = firstSeasons(n, start, 'standard'), few = Math.min(n, 24); let calendar = NONE;
    for (let cards = 1; cards <= DAYS; cards++) {
      let best = -Infinity, found = calendar;
      calendar.forEach((c, d) => { if (c === null) for (const id of PICKS) { const next = calendar.with(d, id), x = gain(next, few); if (x > best) [best, found] = [x, next]; } });
      calendar = found; M[`cm_${place}_${cards}`] = gain(calendar);
      many.push([name, cards, hundreds(M[`cm_${place}_${cards}`]!), calendar.flatMap((c, d) => (c ? [`${NAMES[d]} ${cardOf(c).name}`] : [])).join(', ')]);
    }
  }
  return { metrics: M, tables: [
    { id: '99a_second_run', title: 'The same card on the Monday and again on the Tuesday, on standard', columns: ['fair', 'card', 'extra guests on the Tuesday, first run', 'second run', 'second against first %'], rows: again, note: `${n} seeds.` },
    { id: '99b_many_cards', title: 'The calendar that earns the most with one card, two cards and so on up to twelve, on standard', columns: ['fair', 'cards', 'first season against no theme $', 'calendar'], rows: many, note: `Each row adds one card to the row above it where it earns the most, looked for on 24 seeds and measured on ${n}. A card can be used more than once.` },
  ] };
}

const YEARS = 6;
interface Brief { net1: number; happy1: number; six: number; name: number; guests6: number | null; end6: boolean; loan6: boolean }
const brief = (r: RunResult): Brief => ({ net1: r.years[0]!.season.net, happy1: r.years[0]!.season.satisfaction, six: r.years.reduce((x, y) => x + y.season.net, 0), name: r.years.at(-1)!.reputation, guests6: r.years[YEARS - 1]?.season.visitors ?? null, end6: r.final.fired, loan6: r.years.some((y) => y.loanBalance <= 0) });
const withPlan = (bot: Bot, plan: Partial<Plan>): Bot => ({ ...bot, policy: (s, last) => ({ ...bot.policy(s, last), ...nothing(), ...structuredClone(plan) }) });
const guestsOf = (rs: Brief[]) => avg(rs.filter((r) => r.guests6 !== null), (r) => r.guests6!);

/** 100. Each card alone in every one of six seasons. */
function yearsLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [];
  for (const [start, place, name] of PLACES) {
    const play = (calendar: Calendar, rules: readonly BalanceSwitch[]) => seeds(n).map((k) => brief(runFair(k, withPlan(BOTS.balanced, { calendar }), YEARS, fair(k, start, 'standard', rules)))), none = play(NONE, ON);
    for (const id of PICKS) {
      const [a, b] = [OFF, ON].map((rules) => { const rs = play(on([BEST_DAY, id]), rules); return [avg(rs, (r) => r.six) - avg(none, (r) => r.six), avg(rs, (r) => r.name) - avg(none, (r) => r.name)] as const; }) as [readonly [number, number], readonly [number, number]];
      M[`cy_${place}_${id}_before`] = a[0]; M[`cy_${place}_${id}_now`] = b[0]; rows.push([name, cardOf(id).name, thousands(a[0]), thousands(b[0]), pc(a[1], 2), pc(b[1], 2)]);
    }
  }
  return { metrics: M, tables: [{ id: '100_card_years', title: 'Each card alone on the Monday of every season: six seasons against no theme, on standard', columns: ['fair', 'card', 'six seasons $, before', 'now', "the fair's name after them, points, before", 'now'], rows, note: `The balanced manager, ${n} seeds.` }] };
}

const OWN = CALENDARS.balanced, FAMILY = OWN.calendar.map((c) => (c === 'college' ? 'family' : c)) as Calendar;
/** What was weighed for the balanced manager. */
const TRIED: readonly [string, string, Partial<Plan>][] = [
  ['none', 'nothing', {}], ['deals', 'the two deal days', { dealDays: [...OWN.dealDays] }], ['themes', 'the five themes', { calendar: [...OWN.calendar] }], ['shows', 'the four shows', { show: OWN.show, showDays: [...OWN.showDays] }],
  ['quiet', 'deal days and themes, no show', { calendar: [...OWN.calendar], dealDays: [...OWN.dealDays] }], ['saturdays', 'the same with shows on Saturdays only', { calendar: [...OWN.calendar], dealDays: [...OWN.dealDays], show: OWN.show, showDays: [3, 10] }],
  ['family', 'his own with Family Discount Day for College Student Day', { ...OWN, calendar: FAMILY, dealDays: [...OWN.dealDays], showDays: [...OWN.showDays] }],
  ['ohio', 'ten named days, the deal days and the shows', { calendar: [...T.themes.ohio2026] as Calendar, dealDays: [...OWN.dealDays], show: OWN.show, showDays: [...OWN.showDays] }],
  ['own', 'his own', { calendar: [...OWN.calendar], dealDays: [...OWN.dealDays], show: OWN.show, showDays: [...OWN.showDays] }],
];

/** 101. The balanced manager with parts of his calendar, all of it, and others. B1 and B2 are read from the first and the last row. */
function calendarsLab(n: number, tried = TRIED): Part {
  const M: Record<string, number> = { cb_seeds: n }, rows: Cell[][] = [];
  for (const [start, place, name] of PLACES) for (const level of LEVELS) for (const [id, label, plan] of tried) {
    // The two that the goals rest on get all the seeds.
    const count = id === 'none' || id === 'own' ? n : Math.min(n, 200), rs = seeds(count).map((k) => brief(runFair(k, withPlan(BOTS.balanced, plan), YEARS, fair(k, start, level)))), k = `cb_${place}_${level}_${id}`;
    Object.assign(M, { [`${k}_net1`]: avg(rs, (r) => r.net1), [`${k}_happy1`]: avg(rs, (r) => r.happy1), [`${k}_six`]: avg(rs, (r) => r.six), [`${k}_name`]: avg(rs, (r) => r.name), [`${k}_guests6`]: guestsOf(rs), [`${k}_end6`]: share(rs.map((r) => r.end6)) });
    const v = (f: string) => M[`${k}_${f}`]!; rows.push([name, level, label, count, thousands(v('net1')), fix(v('happy1')), mil(v('six')), pc(v('name')), thousands(v('guests6')), pc(v('end6'))]);
  }
  return { metrics: M, tables: [{ id: '101_calendars', title: 'Calendars for the balanced manager', columns: ['fair', 'level', 'calendar', 'seeds', 'season 1 net $', 'season 1 satisfaction', 'six seasons $M', "the fair's name after them %", 'visitors in season six', 'lender ends it within six %'], rows, note: 'The first seeds are the same in every row, so rows with the same number of seeds can be set against each other. Visitors are of the runs that reached season six.' }] };
}

/** The checks that something did not move: runs with the calendar cleared, hard with the older cards, deal days and shows by themselves. */
function stillLab(n: number): Part {
  const print = (r: RunResult) => createHash('sha256').update(JSON.stringify(r.years.map(({ next, ...y }) => { const { calendar, ...balance } = next.balance; return [y, { ...next, balance }]; }))).digest('hex');
  let cleared = 0, clearedOf = 0, hard = 0, hardOf = 0, deals = 0, dealsOf = 0; const every = PICKS.concat('family', 'kids', 'cause');
  for (const [start] of PLACES) for (const k of seeds(n)) {
    for (const level of LEVELS) {
      for (const bot of Object.values(BOTS)) { clearedOf++; if (print(runFair(k, withPlan(bot, {}), YEARS, fair(k, start, level))) !== print(runFair(k, bot, YEARS, fair(k, start, level, OFF)))) cleared++; }
      const bot = withPlan(BOTS.balanced, { dealDays: [1, 8], show: 'fireworks', showDays: [2, 3, 9, 10] }); dealsOf++; if (print(runFair(k, bot, 2, fair(k, start, level))) !== print(runFair(k, bot, 2, fair(k, start, level, OFF)))) deals++;
    }
    const bot = withPlan(BOTS.balanced, { calendar: every }); hardOf++; if (print(runFair(k, bot, 2, fair(k, start, 'hard'))) !== print(runFair(k, bot, 2, fair(k, start, 'hard', OFF)))) hard++;
  }
  return { tables: [], metrics: { cs_cleared: cleared, cs_cleared_of: clearedOf, cs_hard: hard, cs_hard_of: hardOf, cs_deals: deals, cs_deals_of: dealsOf } };
}

/** The tables of Addendum 12 played again with the calendar rule on, by their new names. */
const AGAIN: Record<string, string> = { '90a_levels': '102a_levels', '90b_levels_today': '102b_levels_today', '91_parts': '103_parts', '92_plans': '104_plans', '93_wrong': '105_wrong', '94_evenings': '106_evenings', '95_hard_prices': '107_hard_prices', '96_hard_managers': '108_hard_managers' };
/** What the metrics of those tables start with here, so that they do not take the place of the older ones. */
export const AGAIN_MARK = 'again_';

/** Everything of Addendum 13. */
export function runCalendarLab(n: number): Lab {
  const again = runLevelsLab(n, ON), parts: Part[] = [cardsLab(n), daysLab(Math.min(n, 300)), choiceLab(Math.min(n, 300)), yearsLab(Math.min(n, 200)), calendarsLab(n), stillLab(Math.min(n, 40)),
    { tables: again.tables.map((t) => ({ ...t, id: AGAIN[t.id]!, title: `${t.title}, with the calendar rule` })), metrics: Object.fromEntries(Object.entries(again.metrics).map(([k, v]) => [`${AGAIN_MARK}${k}`, v])) }];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}

/** The older goals can be measured in four pieces, one command each, because all of them together take over an hour, and several on a busy machine. Their numbers put together are those of a whole run. */
export const GOAL_PIECES = ['levels', 'prices', 'cards', 'calendars'] as const;
export type GoalPiece = (typeof GOAL_PIECES)[number];
/** What the goals of Addenda 12 and 13 read, played by other rules, which have to hold the calendar rule, at both fairs unless `only` names one. The tables stay as this addendum left them. */
export function runCalendarGoals(n: number, rules: readonly BalanceSwitch[], pieces: readonly GoalPiece[] = GOAL_PIECES, only?: StartKind): Record<string, number> {
  const kept = [ON, OFF] as const;
  [ON, OFF] = [rules, rules.filter((r) => r !== CALENDAR_RULE)]; PLACES = BOTH.filter(([start]) => only === undefined || start === only);
  try {
    const parts = [...(pieces.includes('cards') ? [cardsLab(n)] : []), ...(pieces.includes('calendars') ? [daysLab(Math.min(n, 300)), choiceLab(Math.min(n, 300)), calendarsLab(n, TRIED.filter(([id]) => id === 'none' || id === 'own')), stillLab(Math.min(n, 40))] : [])], again = runLevelsLab(n, ON, pieces.filter((x) => x === 'levels' || x === 'prices'), only).metrics;
    return Object.assign({}, ...parts.map((p) => p.metrics), Object.fromEntries(Object.entries(again).map(([k, v]) => [`${AGAIN_MARK}${k}`, v])));
  } finally { [ON, OFF] = kept; PLACES = BOTH; }
}
