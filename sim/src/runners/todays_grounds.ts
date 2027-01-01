/** Experiments 127 to 135 from Addendum 16: restrooms and shade that count at today's fair. No file access. */
import { BOTS } from '../bots.ts';
import { RULES_BEFORE_TODAYS_GROUNDS, TODAYS_GROUNDS_RULE } from '../core/balance.ts';
import { makeContext } from '../core/context.ts';
import { simulateDay } from '../core/day.ts';
import { LEVELS } from '../core/levels.ts';
import { newFair } from '../core/offseason.ts';
import { parcelEffects } from '../core/policy.ts';
import { portableRent, restroomPlan } from '../core/restrooms.ts';
import { runFair } from '../core/run.ts';
import type { RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { shadePlan } from '../core/shade.ts';
import { foodMarkets } from '../core/vendors.ts';
import type { BalanceSwitch, DayResult, FairState, GroundsPart, Level, Policy, SeasonResult, StartKind } from '../core/types.ts';
import { TUNABLES as T } from '../tunables.ts';
import { avg } from './lab.ts';
import { fingerprint, sameFingerprint } from './fingerprint.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';

export const WITH_TODAYS_GROUNDS: readonly BalanceSwitch[] = [...RULES_BEFORE_TODAYS_GROUNDS, TODAYS_GROUNDS_RULE];
interface Part { tables: Table[]; metrics: Record<string, number> }
type Who = keyof typeof BOTS;
type Change = (p: Policy) => void;
const ZONES = T.zones.names, DAYS = T.calendar.seasonDays, SATURDAYS = [3, 10], SATURDAY = 10, SIX = 6, G = T.todaysGrounds;
const fix = (x: number, d = 1) => +x.toFixed(d) + 0, pc = (x: number, d = 1) => fix(100 * x, d), hundreds = (x: number) => Math.round(x / 100) * 100 + 0, thousands = (x: number) => Math.round(x / 1000) * 1000 + 0, mil = (x: number) => fix(x / 1e6, 2);
const fair = (seed: number, rules = WITH_TODAYS_GROUNDS, level: Level = 'standard', start: StartKind = 'today'): FairState => newFair(seed, start, undefined, undefined, undefined, rules, level);
const NAMES: Record<Who, string> = { balanced: 'balanced', cautious: 'cautious', baseline: 'default settings', greedy: 'greedy', no_security: 'no security' };
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** Nobody does anything about restrooms: no units and no attendants. */
const nothing: Change = (p) => { p.portables = ZONES.map(() => 0); p.attendants = Array<number>(DAYS).fill(0); };

/** 127 and 128. What today's fair has by zone, and what each manager does about it. */
function groundsTable(): Part {
  const rd = fair(1, WITH_TODAYS_GROUNDS, 'standard', 'rundown'), td = fair(1), [a, b] = [rd, td].map((s) => shadePlan(s)) as [ReturnType<typeof shadePlan>, ReturnType<typeof shadePlan>], visits = T.restrooms.fixtures * T.restrooms.visitsPerFixture;
  const plans = (['balanced', 'cautious', 'greedy'] as const).map((who): Cell[] => {
    const p = BOTS[who].policy(td, null), x = G.plans[who], wages = sum(p.attendants) * restroomPlan(td, p).complement * T.staff.wage * T.staff.hoursPerDay;
    return [who === 'balanced' ? 'balanced, and no security' : who, sum(x.units), ZONES.map((z, i) => [z, x.units[i]!] as const).filter(([, n]) => n > 0).map(([z, n]) => `${n} in ${z}`).join(', ') || 'none', hundreds(portableRent(p)), x.attendants.week, x.attendants.weekend, hundreds(wages), hundreds(portableRent(p) + wages), x.trees.map((z) => ZONES[z]).join(', then ') || 'none'];
  });
  const none = BOTS.baseline.policy(td, null), pay = sum(none.attendants) * restroomPlan(td, none).complement * T.staff.wage * T.staff.hoursPerDay;
  return { metrics: {}, tables: [
    { id: '127_todays_grounds', title: "Restrooms and shade at today's fair by zone", columns: ['zone', 'buildings', 'open', 'visits an hour they can serve', 'open at the run-down fair', 'depth of shade, 0 to 1', 'shaded places', 'at the run-down fair'], rows: ZONES.map((z, i) => [z, td.restrooms.open[i]! + G.shut[i]!, td.restrooms.open[i]!, td.restrooms.open[i]! * visits, rd.restrooms.open[i]!, b.value[i] ?? 'indoors', b.places[i] ?? 'indoors', a.places[i] ?? 'indoors']) },
    { id: '128_restroom_plans', title: "What each manager does about restrooms and shade at today's fair", columns: ['manager', 'portable units', 'where', 'rent $', 'attendants, Monday to Friday', 'at weekends', 'their wages for the season $', 'rent and wages $', 'trees, a zone each winter'], rows: [...plans, ['default settings', 0, 'none', 0, 46, 46, hundreds(pay), hundreds(pay), 'none']], note: 'One unit in twenty in each zone is accessible. 46 attendants are a full crew for 23 buildings. The default settings have no plan of their own: a full crew every day is what they always had, and it counts here now.' },
  ] };
}

/** What a set of first seasons came to. */
interface First { net: number; visitors: number; satisfaction: number; home: number; lines: number; condition: number; clean: number; rent: number; wages: number; heat: number; waits: { week: number[]; weekend: number[]; saturday: number[] }; saturday: { home: number; points: number; satisfaction: number } }
const spots = (d: DayResult) => (d.satisfactionLines as unknown as Record<string, number>), lost = (d: DayResult) => (spots(d).restroomLines ?? 0) + (spots(d).restroomCondition ?? 0);
function firsts(n: number, who: Who, rules: readonly BalanceSwitch[], level: Level = 'standard', change: Change = () => {}, parts?: readonly GroundsPart[]): First {
  const rs = seeds(n).map((k) => {
    let s = fair(k, rules, level); if (parts) s = { ...s, parts: { ...s.parts, restrooms: parts.includes('restrooms'), shade: parts.includes('shade') } };
    const p = BOTS[who].policy(s, null); change(p); const r = simulateSeason(s, p); return brief(r, portableRent(p) * (s.parts.restrooms ? 1 : 0));
  });
  const m = (f: (r: First) => number) => avg(rs, f), zones = (f: (r: First) => number[]) => ZONES.map((_, z) => m((r) => f(r)[z]!));
  return { net: m((r) => r.net), visitors: m((r) => r.visitors), satisfaction: m((r) => r.satisfaction), home: m((r) => r.home), lines: m((r) => r.lines), condition: m((r) => r.condition), clean: m((r) => r.clean), rent: m((r) => r.rent), wages: m((r) => r.wages), heat: m((r) => r.heat), waits: { week: zones((r) => r.waits.week), weekend: zones((r) => r.waits.weekend), saturday: zones((r) => r.waits.saturday) }, saturday: { home: m((r) => r.saturday.home), points: m((r) => r.saturday.points), satisfaction: m((r) => r.saturday.satisfaction) } };
}
/** A season in a few numbers. A wait of a zone is the longest of a day, on average over the days. */
function brief(r: SeasonResult, rent: number): First {
  const at = (d: DayResult, z: number) => Math.max(0, ...(d.grounds?.restrooms?.waits[z] ?? [])), home = (d: DayResult) => d.grounds?.restrooms?.leftEarly ?? 0, days = (ok: (d: DayResult) => boolean) => ZONES.map((_, z) => mean(r.days.filter(ok).map((d) => at(d, z)))), sat = SATURDAYS.map((d) => r.days[d]!), v = (f: (d: DayResult) => number) => sum(r.days.map((d) => f(d) * d.visitors)) / r.visitors;
  return { net: r.net, visitors: r.visitors, satisfaction: r.satisfaction, home: sum(r.days.map(home)), lines: v((d) => spots(d).restroomLines ?? 0), condition: v((d) => spots(d).restroomCondition ?? 0), clean: mean(r.days.map((d) => d.grounds?.restrooms?.condition ?? 1)), rent, wages: r.costs.restrooms - rent, heat: v((d) => d.satisfactionLines.heat), waits: { week: days((d) => d.dow < 5), weekend: days((d) => d.dow >= 5), saturday: days((d) => SATURDAYS.includes(d.day)) }, saturday: { home: mean(sat.map(home)), points: mean(sat.map(lost)), satisfaction: mean(sat.map((d) => d.satisfaction)) } };
}
const oneIn = (x: First): Cell => (x.home < 0.5 ? 'none' : `1 in ${Math.round(x.visitors / x.home)}`);

/** 129 to 131, and the managers in 133. First seasons with the rule and without it. */
function seasonsLab(n: number): Part {
  const M: Record<string, number> = { tg_seeds: n }, money: Cell[][] = [], split: Cell[][] = [], waits: Cell[][] = [], who: Cell[][] = [];
  const own = Object.fromEntries(LEVELS.map((l) => [l, [firsts(n, 'balanced', RULES_BEFORE_TODAYS_GROUNDS, l), firsts(n, 'balanced', WITH_TODAYS_GROUNDS, l)]])) as Record<Level, [First, First]>;
  for (const l of LEVELS) {
    const [off, on] = own[l]; Object.assign(M, { [`tg_${l}_off`]: off.net, [`tg_${l}_on`]: on.net, [`tg_${l}_voff`]: off.visitors, [`tg_${l}_von`]: on.visitors, [`tg_${l}_home`]: on.home });
    money.push([l, hundreds(off.net), hundreds(on.net), hundreds(on.net - off.net), pc(on.net / off.net - 1), Math.round(off.visitors), Math.round(on.visitors), pc(on.visitors / off.visitors - 1, 2), fix(off.satisfaction), fix(on.satisfaction), Math.round(on.home), oneIn(on)]);
  }
  const [off, mine] = own.standard, bare = firsts(n, 'balanced', WITH_TODAYS_GROUNDS, 'standard', nothing);
  const cases: [string, string, First][] = [['off', 'neither counts: the fair without the rule', off], ['shade', 'only the shade counts', firsts(n, 'balanced', WITH_TODAYS_GROUNDS, 'standard', nothing, ['shade'])], ['bare', 'both count, no units and no attendants', bare],
    ['units', 'his units and no attendants', firsts(n, 'balanced', WITH_TODAYS_GROUNDS, 'standard', (p) => { p.attendants = Array<number>(DAYS).fill(0); })], ['least', 'the least that keeps it under 1 in 200: 40 units and no attendants', firsts(n, 'balanced', WITH_TODAYS_GROUNDS, 'standard', (p) => { p.portables = [0, 20, 20, 0, 0, 0]; p.attendants = Array<number>(DAYS).fill(0); })], ['crew', 'his attendants and no units', firsts(n, 'balanced', WITH_TODAYS_GROUNDS, 'standard', (p) => { p.portables = ZONES.map(() => 0); })], ['own', 'his own plan', mine]];
  for (const [id, label, x] of cases) { M[`tg_split_${id}`] = x.net; M[`tg_split_${id}_home`] = x.home / x.visitors; split.push([label, hundreds(x.net), hundreds(x.net - off.net), pc(x.net / off.net - 1), hundreds(x.rent), hundreds(x.wages), oneIn(x), fix(x.lines, 2), fix(x.condition, 2), fix(x.satisfaction)]); }
  for (const [label, x] of [['his own plan', mine], ['no units and no attendants', bare]] as const) ZONES.forEach((z, i) => waits.push([label, z, fix(x.waits.week[i]!), fix(x.waits.weekend[i]!), fix(x.waits.saturday[i]!)]));
  Object.assign(M, { tg_sat_own_home: mine.saturday.home, tg_sat_bare_home: bare.saturday.home, tg_sat_own_points: mine.saturday.points, tg_sat_bare_points: bare.saturday.points, tg_sat_own_sat: mine.saturday.satisfaction, tg_sat_bare_sat: bare.saturday.satisfaction, tg_sat_bare_wait: Math.max(...bare.waits.saturday), tg_sat_own_wait: Math.max(...mine.waits.saturday) });
  for (const w of ['balanced', 'cautious', 'greedy', 'no_security', 'baseline'] as const) {
    const [a, b] = w === 'balanced' ? own.standard : [firsts(n, w, RULES_BEFORE_TODAYS_GROUNDS), firsts(n, w, WITH_TODAYS_GROUNDS)];
    Object.assign(M, { [`tg_${w}_off`]: a.net, [`tg_${w}_on`]: b.net, [`tg_${w}_home`]: b.home, [`tg_${w}_in`]: b.visitors / b.home, [`tg_${w}_spent`]: b.rent + b.wages, [`tg_${w}_points`]: b.lines + b.condition, [`tg_${w}_clean`]: b.clean, [`tg_${w}_wait`]: Math.max(...b.waits.weekend) });
    who.push([NAMES[w], hundreds(b.rent + b.wages), fix(Math.max(...b.waits.week)), fix(Math.max(...b.waits.weekend)), Math.round(b.home), oneIn(b), pc(b.clean, 0), fix(b.lines, 2), fix(b.condition, 2), fix(a.satisfaction), fix(b.satisfaction), hundreds(a.net), hundreds(b.net), hundreds(b.net - a.net), hundreds(b.net - own.standard[1].net)]);
  }
  return { metrics: M, tables: [
    { id: '129_todays_first_season', title: "Today's fair with the rule and without it, first season", columns: ['level', 'season 1 net $, without', 'with', 'the rule $', 'the rule %', 'visitors, without', 'with', 'the rule %', 'satisfaction, without', 'with', 'guests gone home over the lines', 'of all visitors'], rows: money, note: `The balanced manager with his plan, ${n} seeds.` },
    { id: '130_what_it_costs', title: "What each part costs today's fair, first season on standard", columns: ['what counts and what he does', 'season 1 net $', 'against the fair without the rule $', '%', 'units $', 'attendants $', 'gone home', 'points for the lines', 'points for the state of the buildings', 'satisfaction'], rows: split, note: `The balanced manager, ${n} seeds. The shade costs money because guests who rest in it spend 65% of what the others do.` },
    { id: '131_todays_waits', title: "The wait for a restroom at today's fair, first season on standard", columns: ['what the balanced manager does', 'zone', 'Monday to Friday, minutes', 'weekends', 'the two Saturdays'], rows: waits, note: `The longest hour of a day, on average over the days, ${n} seeds. A wait is the walk to another zone and the line. A guest gives up after ${T.restrooms.patience} minutes in line.` },
    { id: '133_todays_managers', title: "Each manager at today's fair, first season on standard", columns: ['manager', 'units and attendants $', 'longest wait of any zone, Monday to Friday', 'at weekends', 'guests gone home', 'of all visitors', 'state of the buildings %', 'points for the lines', 'points for their state', 'satisfaction, without the rule', 'with it', 'season 1 net $, without', 'with', 'the rule $', 'against the balanced manager $'], rows: who, note: `${n} seeds.` },
  ] };
}

/** 132. One hot Saturday by itself with the shade today's fair has and with none, under the balanced manager's plan. */
function shadeLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [];
  for (const [stations, cooled] of [['his cooling stations', true], ['no cooling station', false]] as const) {
    const day = (change: (s: FairState) => FairState) => seeds(n).map((k) => { const s = change(fair(k)), p = BOTS.balanced.policy(s, null); if (!cooled) p.cooling = ZONES.map(() => 0); return simulateDay(s, p, foodMarkets(s, p, false), parcelEffects(s), makeContext(k, 1, SATURDAY, 'hot')); });
    const cases: [string, string, DayResult[]][] = [['has', "the shade today's fair has", day((s) => s)], ['none', 'none', day((s) => ({ ...s, parts: { ...s.parts, shade: false } }))]];
    for (const [id, label, ds] of cases) {
      const v = { heat: avg(ds, (d) => d.satisfactionLines.heat), points: avg(ds, (d) => d.satisfaction), help: avg(ds, (d) => d.heatEvents), exits: avg(ds, (d) => d.grounds!.heatExits), rest: avg(ds, (d) => d.grounds!.shade?.restHours ?? 0), money: avg(ds, (d) => d.contribution), stay: avg(ds, (d) => d.guestHours / d.visitors) };
      for (const [f, x] of Object.entries(v)) M[`th_${cooled ? 'cool' : 'bare'}_${id}_${f}`] = x;
      rows.push([stations, label, Math.round(v.rest), fix(v.heat, 2), fix(v.points, 2), fix(v.help), Math.round(v.exits), fix(v.stay, 2), hundreds(v.money)]);
    }
  }
  return { metrics: M, tables: [{ id: '132_todays_shade', title: "A hot Saturday at today's fair with its shade and with none", columns: ['cooling', 'shade', 'hours that guests rest in it', 'points for the heat', 'satisfaction', 'guests who need help', 'guests who leave for the heat', 'hours a guest stays', 'the day\'s money $'], rows, note: `The second Saturday by itself, the balanced manager on standard, ${n} seeds. He has a cooling station in every zone but the Concert Hall, and a station does what shade does.` }] };
}

interface Long { six: number; name: number; guests6: number | null; end6: boolean; happy6: number | null; loan6: boolean }
const long = (r: RunResult): Long => ({ six: sum(r.years.map((y) => y.season.net)), name: r.years.at(-1)!.reputation, guests6: r.years[SIX - 1]?.season.visitors ?? null, happy6: r.years[SIX - 1]?.season.satisfaction ?? null, end6: r.final.fired, loan6: r.years.some((y) => y.loanBalance <= 0) });
const there = (rs: Long[], f: 'guests6' | 'happy6') => { const xs = rs.flatMap((r) => (r[f] === null ? [] : [r[f]])); return xs.length === 0 ? NaN : mean(xs); };
const longRow = (rs: Long[]): Cell[] => { const at = (f: 'guests6' | 'happy6', say: (x: number) => number): Cell => { const x = there(rs, f); return Number.isNaN(x) ? 'no run' : say(x); }; return [mil(avg(rs, (r) => r.six)), pc(avg(rs, (r) => r.name)), at('guests6', thousands), at('happy6', (x) => fix(x)), pc(share(rs.map((r) => r.end6))), pc(share(rs.map((r) => r.loan6)))]; };
const LONG = ['six seasons $M', "the fair's name after them %", 'visitors in season six', 'satisfaction in season six', 'lender ends it within six %', 'loan paid by season six %'];

/** 134 and 135. Six seasons with the rule and without it, and the plans that were weighed for the balanced manager. */
function yearsLab(n: number): Part {
  const M: Record<string, number> = { ty_seeds: n }, rows: Cell[][] = [], tried: Cell[][] = [];
  const play = (who: Who, rules: readonly BalanceSwitch[]) => seeds(n).map((k) => long(runFair(k, BOTS[who], SIX, fair(k, rules))));
  for (const who of ['balanced', 'cautious', 'greedy', 'no_security', 'baseline'] as const) for (const [id, label, rules] of [['off', 'without the rule', RULES_BEFORE_TODAYS_GROUNDS], ['on', 'with it', WITH_TODAYS_GROUNDS]] as const) {
    const rs = play(who, rules); Object.assign(M, { [`ty_${who}_${id}_six`]: avg(rs, (r) => r.six), [`ty_${who}_${id}_name`]: avg(rs, (r) => r.name), [`ty_${who}_${id}_end`]: share(rs.map((r) => r.end6)) });
    if (who === 'balanced') M[`ty_${who}_${id}_guests`] = there(rs, 'guests6'); rows.push([NAMES[who], label, ...longRow(rs)]);
  }
  // The plan stands in the tunables, so each other one is put there for its runs and taken out again.
  const own: object = G.plans.balanced, kept = { ...G.plans.balanced }, few = Math.min(n, 200), none = [0, 0, 0, 0, 0, 0], his = G.plans.balanced.units;
  const plan = (units: readonly number[], week: number, weekend: number) => () => { Object.assign(own, { units, attendants: { week, weekend }, trees: [] }); };
  const TRIED: [string, () => void][] = [['nothing at all', plan(none, 0, 0)], ['half a crew, 23 every day, and his units', plan(his, 23, 23)], ['a full crew, 46 every day, and no units', plan(none, 46, 46)], ['a full crew and his units', plan(his, 46, 46)], ['55 every day and his units', plan(his, 55, 55)], ['his own without the trees', plan(his, 46, 55)], ['his own', () => {}], ['his own with 100 units', plan([10, 30, 30, 20, 0, 10], 46, 55)]];
  try { for (const [label, set] of TRIED) { Object.assign(own, kept); set(); const f = firsts(few, 'balanced', WITH_TODAYS_GROUNDS), rs = seeds(few).map((k) => long(runFair(k, BOTS.balanced, SIX, fair(k)))); tried.push([label, thousands(f.net), oneIn(f), fix(f.satisfaction), ...longRow(rs)]); } }
  finally { Object.assign(own, kept); }
  return { metrics: M, tables: [
    { id: '134_todays_years', title: "Six seasons at today's fair with the rule and without it, on standard", columns: ['manager', 'the rule', ...LONG], rows, note: `${n} seeds. A run that the lender ends keeps the seasons it had. Visitors and satisfaction are of the runs that reached season six.` },
    { id: '135_plans_tried', title: "Restroom plans weighed for the balanced manager at today's fair, on standard", columns: ['plan', 'season 1 net $', 'gone home', 'season 1 satisfaction', ...LONG], rows: tried, note: `${few} seeds.` },
  ] };
}

/** Three seasons of each manager on five seeds without the rule, as the code played them on December 31, 2026, before the rule joined them, with the stalls of Addendum 15. */
export const BEFORE: Readonly<Record<string, number>> = {
  'rundown easy baseline': -421.6608605824957,
  'rundown easy cautious': 52.861686527853315,
  'rundown easy balanced': 1195.6799419851707,
  'rundown easy greedy': -3522.1975486174083,
  'rundown easy no_security': -1643.1745736822597,
  'rundown standard baseline': -319.52217650289367,
  'rundown standard cautious': -1756.511056244577,
  'rundown standard balanced': 1367.3486727475427,
  'rundown standard greedy': -2360.099065280218,
  'rundown standard no_security': -2299.7168295662123,
  'rundown hard baseline': -3412.270787357346,
  'rundown hard cautious': -1192.9053459990946,
  'rundown hard balanced': -2746.492323253606,
  'rundown hard greedy': 71.51651119718254,
  'rundown hard no_security': -1695.7193101407083,
  'today easy baseline': -2057.4475417156623,
  'today easy cautious': -3633.2733613247856,
  'today easy balanced': -1124.7897355050409,
  'today easy greedy': -3835.8441757772744,
  'today easy no_security': -3210.911499443046,
  'today standard baseline': 145.8663016715773,
  'today standard cautious': -3234.501870220753,
  'today standard balanced': 15.617736870506235,
  'today standard greedy': -1211.7113960489708,
  'today standard no_security': -316.4452010967237,
  'today hard baseline': -3370.4855532932147,
  'today hard cautious': 1508.5633220626125,
  'today hard balanced': -1007.288435652741,
  'today hard greedy': 1461.0921533338771,
  'today hard no_security': 1092.221522475304,
};
export function printOf(start: StartKind, level: Level, who: Who): number {
  return fingerprint(seeds(5).map((k) => runFair(k, BOTS[who], 3, fair(k, RULES_BEFORE_TODAYS_GROUNDS, level, start))));
}
/** Every figure of a run but the mark of the rule in the state itself. */
export const figuresOf = (r: RunResult): string => JSON.stringify(r.years.map(({ next, ...y }) => { const { todaysGrounds: _, ...balance } = next.balance; return [y, { ...next, balance }]; }));

/** The checks on what may not move: every older run, and the run-down fair under the rule. */
function stillLab(n: number): Part {
  const M: Record<string, number> = { ts_prints: 0, ts_moved: 0, ts_runs: 0, ts_seasons: 0, ts_changed: 0 };
  for (const level of LEVELS) for (const who of Object.keys(BOTS) as Who[]) {
    for (const start of ['rundown', 'today'] as const) { M.ts_prints!++; if (!sameFingerprint(printOf(start, level, who), BEFORE[`${start} ${level} ${who}`]!)) M.ts_moved!++; }
    for (const k of seeds(n)) { const a = runFair(k, BOTS[who], SIX, fair(k, WITH_TODAYS_GROUNDS, level, 'rundown')); M.ts_runs!++; M.ts_seasons! += a.years.length; if (figuresOf(a) !== figuresOf(runFair(k, BOTS[who], SIX, fair(k, RULES_BEFORE_TODAYS_GROUNDS, level, 'rundown')))) M.ts_changed!++; }
  }
  return { metrics: M, tables: [] };
}

/** Everything of Addendum 16 but the older goals, which are measured again by a runner of their own, `addendum16.ts`. */
export function runTodaysGroundsLab(n: number): Lab {
  const parts = [groundsTable(), seasonsLab(n), shadeLab(Math.min(n, 300)), yearsLab(Math.min(n, 200)), stillLab(Math.min(n, 40))];
  return { tables: parts.flatMap((p) => p.tables).sort((a, b) => parseInt(a.id, 10) - parseInt(b.id, 10)), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
