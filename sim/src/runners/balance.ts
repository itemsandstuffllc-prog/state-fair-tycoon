/** Experiments 55 to 65 from Addendum 7: the balance switches, one at a time and together. No file access. */
import { THEME_BOTS } from '../bots.ts';
import { SWITCHES, TOP_FIVE } from '../core/balance.ts';
import { makeContext, seasonContexts } from '../core/context.ts';
import { simulateDay } from '../core/day.ts';
import { bestMix } from '../core/halls.ts';
import { newFair } from '../core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../core/policy.ts';
import { loanWarning } from '../core/readouts.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { Bot } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { foodMarkets } from '../core/vendors.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { BalanceSwitch, FairState, Policy, ProjectId, Weather } from '../core/types.ts';
import { notFinite } from './finite.ts';
import { compareFields } from './hours.ts';
import { avg, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, quantile, seeds, share } from './stats.ts';

export type On = readonly BalanceSwitch[];
const pc = (x: number, d = 1) => +(100 * x).toFixed(d) + 0;
const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const mil = (x: number) => fix(x / 1e6);
/** One standard error of a mean. */
const se = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)) / Math.max(1, xs.length - 1)); };

/** The real start of the game, with some switches on. */
export const rundownWith = (s: number, on: On): FairState => newFair(s, 'rundown', true, true, true, on);
/** The mature fair: `today` with every system on. */
export const matureWith = (s: number, on: On): FairState => newFair(s, 'today', true, true, true, on);
/** What a sound player holds at a mature fair: the default settings, officers weighted to busy nights and the two free vendor choices. The review used the same. */
export const sound = (change: (p: Policy) => void = () => {}): Policy => tweak((p) => { p.security.byDay = [0.55, 1, 1.5, 1.2]; p.favorVariety = true; p.replacePopups = true; change(p); });
/** A manager with one thing changed. */
export const plus = (b: Bot, change: (p: Policy, s: FairState) => void): Bot => ({ ...b, policy: (s, last) => { const p = b.policy(s, last); change(p, s); return p; } });

/** The few numbers of a run that the tables need. */
interface Brief { net: number; nets: number[]; fired: boolean; seasons: number; missed: boolean; paid: number; cash: number; visitors: number; iconic: number; reputation: number }
const brief = (r: ReturnType<typeof runFair>): Brief => ({
  net: r.years.reduce((a, y) => a + y.season.net, 0), nets: r.years.map((y) => y.season.net), fired: r.final.fired, seasons: r.years.length, missed: r.years.some((y) => y.missed),
  paid: r.years.find((y) => y.loanBalance <= 0)?.year ?? 99, cash: r.final.cash, visitors: r.years.at(-1)!.season.visitors, iconic: Math.max(...r.years.map((y) => y.season.iconicCount)), reputation: r.final.reputation,
});
export const rebuild = (n: number, bot: Bot, on: On, years = 10, loan = true): Brief[] => seeds(n).map((s) => brief(runFair(s, bot, years, rundownWith(s, on), !loan)));
export const mature = (n: number, p: Policy, on: On, years: number): Brief[] => seeds(n).map((s) => brief(runFair(s, fixedBot(p), years, matureWith(s, on), true)));
const gap = (a: Brief[], b: Brief[]) => a.map((x, i) => x.net - b[i]!.net);
const firedBy = (rs: Brief[], y = 99) => share(rs.map((r) => r.fired && r.seasons <= y));

/** The rows of the pick list. */
export const CHOICES: [string, On][] = [['none', []], ...SWITCHES.map((k): [string, On] => [k, [k]]), ['the five fixes', TOP_FIVE], ['every switch', SWITCHES]];

interface Part { tables: Table[]; metrics: Record<string, number> }

/** 55. Every switch, three managers at the run-down fair and one sound plan at the mature one. */
export function pickLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], more: Cell[][] = [], few = Math.max(12, Math.round(n / 5));
  const managers = [['careless', THEME_BOTS.baseline], ['balanced', THEME_BOTS.balanced], ['greedy', THEME_BOTS.greedy]] as const;
  const base: Record<string, Brief[]> = {};
  for (const [name, on] of CHOICES) {
    const cells: Cell[] = [name], extra: Cell[] = [name];
    for (const [who, bot] of managers) {
      const rs = rebuild(few, bot, on), d = gap(rs, base[who] ??= rs);
      cells.push(mil(avg(rs, (r) => r.net)), mil(mean(d)), mil(se(d)), pc(firedBy(rs)));
      M[`pick_${name}_${who}_net`] = avg(rs, (r) => r.net); M[`pick_${name}_${who}_gain`] = mean(d); M[`pick_${name}_${who}_se`] = se(d); M[`pick_${name}_${who}_fired`] = firedBy(rs); M[`pick_${name}_${who}_fired4`] = firedBy(rs, 4);
      if (who !== 'balanced') continue;
      const alive = rs.filter((r) => !r.fired), cash = quantile(alive.map((r) => r.cash), 0.5);
      M[`pick_${name}_cash`] = cash; M[`pick_${name}_missed`] = share(rs.map((r) => r.missed)); M[`pick_${name}_paid6`] = share(rs.map((r) => r.paid <= 6));
      extra.push(pc(M[`pick_${name}_missed`]!), pc(M[`pick_${name}_paid6`]!), mil(cash), Math.round(avg(alive, (r) => r.visitors)), ...[0, 2, 4, 6, 7, 9].map((y) => mil(avg(rs.filter((r) => r.seasons > y), (r) => r.nets[y]!))));
    }
    const rs = mature(few, sound(), on, 10), d = gap(rs, base.mature ??= rs);
    cells.push(mil(avg(rs, (r) => r.net)), mil(mean(d)), mil(se(d)));
    M[`pick_${name}_mature_net`] = avg(rs, (r) => r.net); M[`pick_${name}_mature_gain`] = mean(d); M[`pick_${name}_mature_se`] = se(d);
    rows.push(cells); more.push([...extra, fix(avg(rs, (r) => r.iconic), 1)]);
  }
  M.pick_seeds = few;
  return {
    tables: [
      { id: '55a_switches', title: 'Each balance switch: ten seasons, in millions of dollars', note: `${few} seeds, the same ones in every row. Changes are against the row "none". Net is before the loan, land and repairs. A run that is fired stops earning, so its total covers only the seasons it played. Careless is the baseline manager, who changes nothing.`,
        columns: ['switch on', ...['careless', 'balanced', 'greedy'].flatMap((w) => [`${w}: net`, 'change', '+-', `${w}: fired %`]), 'mature fair: net', 'change', '+-'], rows },
      { id: '55b_balanced', title: 'The balanced manager under each switch', note: 'Same runs. Season columns are the mean net of the runs still going, in millions. Median cash and visitors leave out runs that were fired.',
        columns: ['switch on', 'missed a payment %', 'loan paid by yr 6 %', 'median cash after yr 10', 'visitors yr 10', 'net yr 1', 'yr 3', 'yr 5', 'yr 7', 'yr 8', 'yr 10', 'most signature stands, mature fair'], rows: more },
    ], metrics: M,
  };
}

/** 56 and the repair test. */
export function growthValueLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(10, Math.min(60, Math.round(n / 10))), p = sound(), sizes = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2];
  const both: On[] = [[], ['costCurve']];
  /** The whole site open, some of the public staying away, and payroll settled at the crowd that comes. */
  const at = (stay: number, on: On) => {
    const out = seeds(few).map((s) => {
      const f = { ...matureWith(s, on), shunned: 1 - stay }, crowd = simulateSeason(f, p).visitors / T.starts.todayVisitors;
      const r = simulateSeason({ ...f, crowdIndex: on.length > 0 ? crowd : Math.min(1, crowd) }, p);
      return [r.visitors, r.net] as const;
    });
    return [mean(out.map((x) => x[0])), mean(out.map((x) => x[1]))] as const;
  };
  for (const size of sizes) {
    // Find the draw that brings this crowd. Full parking lots bend the line, so it takes a few steps.
    let stay = size;
    for (let i = 0; i < 4; i++) stay *= (size * T.starts.todayVisitors) / mean(seeds(few).map((s) => simulateSeason({ ...matureWith(s, []), shunned: 1 - stay }, p).visitors));
    const cells: Cell[] = [pc(size, 0)];
    for (const on of both) {
      const [v0, n0] = at(stay * 0.97, on), [v1, n1] = at(stay * 1.03, on), worth = (n1 - n0) / (v1 - v0), k = on.length ? 'on' : 'off';
      M[`worth_${k}_${size}`] = worth;
      if (k === 'off') cells.push(Math.round((v0 + v1) / 2));
      cells.push(Math.round((n0 + n1) / 2), fix(worth));
    }
    rows.push(cells);
  }
  const all = T.projects.list.map((x) => x.id), fixRows: Cell[][] = [], runs = Math.max(10, Math.min(80, Math.round(n / 12)));
  const bot = (lots: number, projects: ProjectId[]): Bot => ({ ...THEME_BOTS.balanced, buy: () => [], works: (s) => (s.year === 1 ? { lots, projects } : { lots: 0, projects: [] }) });
  // Halls open one after another, so all three can be ordered in one winter.
  const cases: [string, string, Bot][] = [['No repairs', 'none', bot(0, [])], ['Every repair', 'all', bot(67, all)], ['All 67 lots', 'lots', bot(67, [])], ['Three halls', 'halls', bot(0, ['hall1', 'hall2', 'hall3'])], ['One landmark (butter cow hall)', 'one', bot(0, ['dairy'])], ['Three landmarks', 'marks', bot(0, ['dairy', 'chairlift', 'park'])]];
  const first: Record<string, Brief[]> = {}, table = cases.map(([label]): Cell[] => [label]);
  for (const on of both) cases.forEach(([, key, b], i) => {
    const k = on.length ? 'on' : 'off', rs = rebuild(runs, b, on, 10, false), d = gap(rs, first[k] ??= rs);
    M[`repair_${k}_${key}`] = mean(d); M[`repair_${k}_${key}_se`] = se(d);
    table[i]!.push(mil(avg(rs, (r) => r.net)), mil(mean(d)), mil(se(d)));
  });
  fixRows.push(...table);
  return {
    tables: [
      { id: '56a_visitor_value', title: 'What one more visitor is worth, by size of fair', note: `The mature fair with the whole site open and staff settled at that crowd. ${few} seeds a point. Worth is measured between a crowd 3% smaller and one 3% larger.`, columns: ['crowd, % of today', 'visitors', 'season net, switch off', 'one more visitor $, switch off', 'season net, costCurve on', 'one more visitor $, costCurve on'], rows },
      { id: '56b_repairs', title: 'What repairs earn over ten seasons, in millions of dollars', note: `Run-down start, balanced manager, no loan and no land. Everything is done in the first winter. ${runs} paired seeds. The price of the repairs themselves is left out.`, columns: ['repaired', 'net, switch off', 'change', '+-', 'net, costCurve on', 'change', '+-'], rows: fixRows },
    ], metrics: M,
  };
}

/** 57. */
export function commissionLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(10, Math.min(60, Math.round(n / 8))), rates = [0.08, 0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25];
  const plans: [string, On][] = [['off', []], ['limit', ['signatureLimit']], ['both', ['signatureLimit', 'costCurve']]];
  let most = 0;
  for (const rate of rates) {
    const cells: Cell[] = [`${+(100 * rate).toFixed(1)}%`];
    for (const [k, on] of plans) {
      const rs = mature(few, sound((p) => { p.commission = rate; }), on, 10);
      M[`fee_${k}_${1000 * rate}`] = avg(rs, (r) => r.net);
      if (k !== 'off') most = Math.max(most, ...rs.map((r) => r.iconic));
      cells.push(mil(avg(rs, (r) => r.net)), fix(avg(rs, (r) => r.iconic), 1));
    }
    if ([0.08, 0.1, 0.125, 0.15, 0.175].includes(rate)) {
      const rs = rebuild(few, plus(THEME_BOTS.balanced, (p) => { p.commission = rate; }), ['signatureLimit', 'costCurve']);
      M[`fee_rundown_${1000 * rate}`] = avg(rs, (r) => r.net); most = Math.max(most, ...rs.map((r) => r.iconic));
      cells.push(mil(avg(rs, (r) => r.net)), pc(firedBy(rs)));
    } else cells.push('', '');
    rows.push(cells);
  }
  M.fee_most = most;
  return { tables: [{ id: '57_commission', title: 'Commission over ten seasons, in millions of dollars', note: `${few} seeds. The mature fair has no loan. "Most signature stands" is the highest count in any of the ten seasons, averaged over runs. With the limit on, 8% is charged as 10%, so those two rows match. The last two columns are the balanced manager from the run-down start with the loan.`, columns: ['commission', 'mature: net, switches off', 'most signature stands', 'signatureLimit on', 'most signature stands', 'with costCurve too', 'most signature stands', 'run-down: net, both on', 'fired %'], rows }], metrics: M };
}

/** 58. */
export function stormLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(20, Math.min(400, Math.round(n * 0.4)));
  const storms = seeds(few).map((s) => [1, 2].reduce((a, y) => a + seasonContexts(s, y).days.filter((d) => d.weather === 'storm').length, 0));
  const off = rebuild(few, THEME_BOTS.balanced, []), on = rebuild(few, THEME_BOTS.balanced, ['stormClause']);
  for (const [label, lo, hi] of [['0', 0, 0], ['1', 1, 1], ['2', 2, 2], ['3', 3, 3], ['4 or more', 4, 24], ['all runs', 0, 24]] as const) {
    const pick = (rs: Brief[]) => rs.filter((_, i) => storms[i]! >= lo && storms[i]! <= hi), a = pick(off), b = pick(on);
    rows.push([label, a.length, pc(share(a.map((r) => r.missed))), pc(firedBy(a)), pc(share(b.map((r) => r.missed))), pc(firedBy(b))]);
  }
  M.storm_off = firedBy(off); M.storm_on = firedBy(on);
  const greedy = rebuild(few, THEME_BOTS.greedy, ['stormClause']);
  M.storm_greedy = firedBy(greedy); M.storm_greedy4 = firedBy(greedy, 4); M.storm_seeds = few;
  return { tables: [{ id: '58_storm_clause', title: 'Firings by storm days in seasons one and two', note: 'Run-down start with the loan, balanced manager, ten seasons.', columns: ['storm days', 'runs', 'missed a payment %, switch off', 'fired %, switch off', 'missed a payment %, stormClause on', 'fired %, stormClause on'], rows }], metrics: M };
}

/** 59. */
export function chaperoneLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(12, Math.min(150, Math.round(n * 0.15))), plans: On[] = [[], ['chaperoneNeedsOfficers']];
  const plan = (scale: number, rule: boolean): Bot => plus(THEME_BOTS.balanced, (p) => { p.chaperone = rule; p.security.dayOfficers *= scale; p.security.night = p.security.night.map((x) => x * scale); });
  const add = (label: string, scale: number, rule: boolean, key: string) => {
    const cells: Cell[] = [label, rule ? 'yes' : 'no'];
    for (const on of plans) { const rs = rebuild(few, plan(scale, rule), on), k = on.length ? 'on' : 'off'; M[`chap_${k}_${key}`] = firedBy(rs); M[`chap_${k}_${key}_net`] = avg(rs, (r) => r.net); cells.push(pc(firedBy(rs)), mil(avg(rs, (r) => r.net))); }
    rows.push(cells);
  };
  add('Normal plan', 1, false, 'plan'); add('No officers', 0, false, 'none');
  for (const [label, scale] of [['No officers', 0], ['A quarter', 0.25], ['Half', 0.5], ['Normal plan', 1], ['Half as many again', 1.5], ['Double', 2]] as const) add(label, scale, true, `rule${scale}`);
  // The same nights with nobody on duty, with and without the rule.
  let nights = 0, differ = 0;
  for (const make of [matureWith, rundownWith]) for (const s of seeds(Math.max(50, Math.min(n, 200)))) for (const day of [6, 10]) {
    const f = make(s, ['chaperoneNeedsOfficers']), play = (chaperone: boolean) => { const p = defaultPolicy(f.start); p.chaperone = chaperone; p.security.night = [0, 0, 0, 0, 0, 0]; return simulateDay(f, p, foodMarkets(f, p), parcelEffects(f), makeContext(s, 1, day, 'fine')); };
    differ += compareFields(play(true).peakTension, play(false).peakTension).differ; nights++;
  }
  M.chap_nights = nights; M.chap_differ = differ;
  return { tables: [{ id: '59_chaperone', title: 'Officers and the chaperone rule from the run-down start', note: `Balanced manager with the loan, ten seasons, ${few} seeds. The share of officers applies day and night. Net is in millions.`, columns: ['officers', 'chaperone rule', 'fired %, switch off', 'net, switch off', 'fired %, chaperoneNeedsOfficers on', 'net, chaperoneNeedsOfficers on'], rows }], metrics: M };
}

/** 60. */
export function rentLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(8, Math.min(40, Math.round(n / 12))), first: Brief[][] = [];
  const plans: On[] = [[], ['rentVacancy']];
  for (const rent of [1, 0.8, 0.9, 1.1, 1.2, 1.35, 1.6]) {
    const cells: Cell[] = [rent];
    plans.forEach((on, i) => { const rs = mature(few, sound((p) => { p.boothRent = rent; }), on, 6), d = gap(rs, first[i] ??= rs); M[`rent_${i ? 'on' : 'off'}_${rent}`] = mean(d); cells.push(mil(mean(d)), fix(se(d) / 1e6, 3)); });
    rows.push(cells);
  }
  rows.sort((a, b) => Number(a[0]) - Number(b[0]));
  return { tables: [{ id: '60_booth_rent', title: 'Booth rent against market: change in six-season net, in millions', note: `Mature fair, no loan, ${few} paired seeds. A rent of 1 is the market rate.`, columns: ['rent, times market', 'change, switch off', '+-', 'change, rentVacancy on', '+-'], rows }], metrics: M };
}

/** 61. Do the two readouts say something true? */
export function readoutLab(n: number): Part {
  const M: Record<string, number> = {}, few = Math.max(4, Math.min(40, Math.round(n / 25))), names = T.zones.names, rows: Cell[][] = [];
  for (const [label, day, w] of [['Normal Tuesday', 6, 'normal'], ['Fine Saturday', 10, 'fine']] as const) {
    const ds = seeds(few).map((s) => { const f = matureWith(s, ['readouts']), p = sound(); return simulateDay(f, p, foodMarkets(f, p), parcelEffects(f), makeContext(s, 1, day, w)).coverage!; });
    const top = (k: 'officers' | 'full' | 'useful', z: number) => Math.round(avg(ds, (c) => Math.max(...c[k][z]!)));
    names.forEach((zone, z) => rows.push([label, zone, top('officers', z), top('full', z), top('useful', z), Math.max(0, top('officers', z) - top('useful', z))]));
  }
  // Each season with a loan: was there a warning before it, and was the payment missed after it?
  const seen: { warned: boolean; missed: boolean; rough: boolean }[] = [], loans: Cell[][] = [];
  for (const [label, bot] of [['balanced', THEME_BOTS.balanced], ['cautious', THEME_BOTS.cautious], ['careless', THEME_BOTS.baseline]] as const) {
    const mine: typeof seen = [];
    for (const s of seeds(few)) {
      const f = rundownWith(s, []), r = runFair(s, bot, 5, f);
      let state = f, last: typeof r.years[0]['season'] | null = null;
      for (const y of r.years) {
        const w = loanWarning(state, bot.policy(state, last));
        if (w.due > 0) mine.push({ warned: w.short, missed: y.missed, rough: y.season.summer === 'rough' });
        state = y.next; last = y.season;
      }
    }
    const part = (f: (x: typeof seen[0]) => boolean) => { const g = mine.filter(f); return [g.length, g.length ? pc(share(g.map((x) => x.missed))) : '']; };
    loans.push([label, mine.length, ...part((x) => x.warned), ...part((x) => !x.warned), ...part((x) => x.rough && x.warned), ...part((x) => x.rough && !x.warned)]);
    seen.push(...mine);
  }
  M.warned_missed = share(seen.filter((x) => x.warned).map((x) => x.missed)); M.calm_missed = share(seen.filter((x) => !x.warned).map((x) => x.missed)); M.warned_share = share(seen.map((x) => x.warned));
  // Target 78: the same runs with the readouts on and off.
  let runs = 0, changed = 0;
  const strip = (r: unknown) => JSON.stringify(r, (k, v) => (k === 'coverage' || k === 'balance' ? undefined : v));
  for (const s of seeds(Math.max(3, Math.min(20, Math.round(n / 50))))) for (const bot of Object.values(THEME_BOTS)) for (const make of [rundownWith, matureWith]) {
    if (strip(runFair(s, bot, 3, make(s, ['readouts']))) !== strip(runFair(s, bot, 3, make(s, [])))) changed++;
    runs++;
  }
  M.readout_runs = runs; M.readout_changed = changed;
  return { tables: [
    { id: '61a_coverage', title: 'Security coverage by zone, busiest night hour', note: 'The mature fair with officers weighted to busy nights. Full cover stops every fight. Officers past the useful number do nothing at all.', columns: ['day', 'zone', 'officers', 'full cover', 'most that help', 'wasted'], rows },
    { id: '61b_loan_warning', title: 'The loan warning against what happened', note: `Run-down start, first five seasons, ${few} seeds. The warning is given before the season and does not know its weather.`, columns: ['manager', 'seasons with a loan', 'warned', 'of those, missed %', 'not warned', 'of those, missed %', 'rough summer, warned', 'missed %', 'rough summer, not warned', 'missed %'], rows: loans },
  ], metrics: M };
}

/** 62 to 65. H7, H8, H9 and the two vendor settings the review found to be free. */
export function choiceLab(n: number): Part {
  const M: Record<string, number> = {}, few = Math.max(6, Math.min(40, Math.round(n / 25))), tables: Table[] = [];
  const pairs = <K extends string | number>(name: string, ks: readonly K[], run: (k: K, on: On) => Brief[], sw: BalanceSwitch, base: K, firedToo = false): Cell[][] => ks.map((k) => {
    const cells: Cell[] = [k];
    for (const on of [[], [sw]] as On[]) {
      const key = on.length ? 'on' : 'off', rs = run(k, on), d = gap(rs, run(base, on));
      M[`${name}_${key}_${k}`] = mean(d); M[`${name}_${key}_${k}_se`] = se(d); M[`${name}_${key}_${k}_fired`] = firedBy(rs);
      cells.push(mil(mean(d)), mil(se(d)), ...(firedToo ? [pc(firedBy(rs))] : []));
    }
    return cells;
  });
  const kept = new Map<string, Brief[]>();
  const once = (key: string, f: () => Brief[]) => kept.get(key) ?? (kept.set(key, f()), kept.get(key)!);
  {
    // The crowd of each fair, then the mixes that crowd would pick.
    const crowdOf = (start: 'today' | 'rundown') => { const ds = seeds(few).flatMap((s) => simulateSeason(start === 'today' ? matureWith(s, []) : rundownWith(s, []), start === 'today' ? sound() : defaultPolicy('rundown')).days); return [0, 1, 2, 3].map((k) => avg(ds, (d) => d.bySegment[k]!)); };
    const old = T.halls.categories.map((c, i) => [c.appeal - T.halls.pushCost * c.push, i] as const).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]);
    const mixes: Record<string, number[]> = { 'Default mix': [...T.halls.todayMix], 'Old best mix': T.halls.categories.map((_, i) => (old.includes(i) ? 0.2 : 0)), "Best for this fair's crowd": [], 'Best for a rainy day': bestMix(220, T.segments.share, 'rain'), 'Best for families': bestMix(220, [0.65, 0.2, 0.05, 0.1], 'fine'), 'Best for seniors': bestMix(220, [0.25, 0.33, 0.34, 0.08], 'fine') };
    const rows: Cell[][] = Object.keys(mixes).map((k) => [k]);
    for (const [start, years] of [['today', 6], ['rundown', 10]] as const) {
      mixes["Best for this fair's crowd"] = bestMix(220, crowdOf(start), 'fine');
      const out = pairs(`mix_${start}`, Object.keys(mixes), (k, on) => once(`mix ${start} ${k} ${on}`, () => (start === 'today' ? mature(few, sound((p) => { p.boothMix = mixes[k]!; }), on, years) : rebuild(few, plus(THEME_BOTS.balanced, (p) => { p.boothMix = mixes[k]!; }), on, years, false))), 'hallsByCrowd', 'Default mix');
      out.forEach((r, i) => rows[i]!.push(...r.slice(1)));
    }
    tables.push({ id: '62_hall_mix', title: 'Hall mixes: change against the default mix, in millions', note: `The first four numbers are six seasons at the mature fair, the last four are ten seasons from the run-down start. No loan, ${few} paired seeds.`, columns: ['mix', 'mature, switch off', '+-', 'mature, hallsByCrowd on', '+-', 'run-down, switch off', '+-', 'run-down, hallsByCrowd on', '+-'], rows });
  }
  {
    const names = ['Budget', 'Regional', 'Major'], bot = (k: string) => plus(THEME_BOTS.balanced, (p) => { p.carnival = names.indexOf(k); });
    const plain = pairs('carnival', names, (k, on) => once(`car ${k} ${on}`, () => rebuild(few, bot(k), on)), 'carnivalGuarantee', 'Budget', true);
    // With the straight running cost line a bigger carnival is cheaper to host, so its price is tested there too.
    const rows = plain.map((r, i): Cell[] => { const at = (k: string) => once(`car5 ${k}`, () => rebuild(few, bot(k), [...TOP_FIVE, 'carnivalGuarantee'])), d = gap(at(names[i]!), at('Budget')); M[`carnival_five_${names[i]}`] = mean(d); return [...r, mil(mean(d)), mil(se(d)), pc(firedBy(at(names[i]!)))]; });
    tables.push({ id: '63_carnival', title: 'Which carnival to ask for: change in ten-season net against the budget one, in millions', note: `Run-down start with the loan, balanced manager, ${few} paired seeds.`, columns: ['best contract asked for', 'change, switch off', '+-', 'fired %', 'change, carnivalGuarantee on', '+-', 'fired %', 'change, with the five fixes too', '+-', 'fired %'], rows });
  }
  {
    const rows: Cell[][] = [0, 1, 2, 3].map((k) => [k]);
    for (const [start, years] of [['today', 6], ['rundown', 10]] as const) {
      const set = (k: number) => (p: Policy) => { p.cooling = [k, k, k, k, k, 0]; };
      pairs(`cool_${start}`, [0, 1, 2, 3], (k, on) => once(`cool ${start} ${k} ${on}`, () => (start === 'today' ? mature(few, sound(set(k)), on, years) : rebuild(few, plus(THEME_BOTS.balanced, set(k)), on, years, false))), 'coolingCapacity', 0).forEach((r, i) => rows[i]!.push(...r.slice(1)));
    }
    tables.push({ id: '64_cooling', title: 'Cooling stations in each of five zones: change against none, in millions', note: `The first four numbers are six seasons at the mature fair, the last four are ten seasons from the run-down start. No loan, ${few} paired seeds. Stations run on hot days only.`, columns: ['stations a zone', 'mature, switch off', '+-', 'mature, coolingCapacity on', '+-', 'run-down, switch off', '+-', 'run-down, coolingCapacity on', '+-'], rows });
  }
  {
    const cases: [string, string, (p: Policy) => void][] = [['As the balanced manager plays', 'base', () => {}], ['Trailers may not replace pop-ups', 'popups', (p) => { p.replacePopups = false; }], ['No preference for new kinds of food', 'variety', (p) => { p.favorVariety = false; }]];
    const first = rebuild(few, THEME_BOTS.balanced, []);
    const rows = cases.map(([label, key, f]): Cell[] => { const rs = rebuild(few, plus(THEME_BOTS.balanced, f), []), d = gap(rs, first); M[`free_${key}`] = mean(d); M[`free_${key}_fired`] = firedBy(rs); return [label, mil(avg(rs, (r) => r.net)), mil(mean(d)), mil(se(d)), pc(firedBy(rs))]; });
    tables.push({ id: '65_free_settings', title: 'Two settings with no price, in millions', note: `Run-down start with the loan, ten seasons, every switch off, ${few} paired seeds. Reported only. Nothing was changed.`, columns: ['setting', 'net', 'change', '+-', 'fired %'], rows });
  }
  return { tables, metrics: M };
}

/** Target 72: every staff level at none, in every kind of weather. */
export function finiteChecks(n: number): Part {
  const nobody: ((p: Policy) => void)[] = [
    (p) => { p.staff.gate = 0; }, (p) => { p.staff.sanitation = 0; }, (p) => { p.staff.maintenance = 0; }, (p) => { p.security.dayOfficers = 0; }, (p) => { p.security.night = [0, 0, 0, 0, 0, 0]; },
    (p) => { p.attendants = Array(12).fill(0); }, (p) => { p.chairlift.crew = Array.from({ length: 12 }, () => [0, 0]); }, (p) => { p.exitStaff = 0; p.show = 'fireworks'; p.showDays = [10]; },
  ];
  const plans = [...nobody, (p: Policy) => { for (const f of nobody) f(p); }], weather: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];
  let days = 0, broken = 0;
  for (const s of seeds(Math.max(3, Math.min(20, Math.round(n / 50))))) for (const make of [() => newFair(s, 'today'), () => matureWith(s, []), () => rundownWith(s, []), () => rundownWith(s, SWITCHES)]) for (const change of plans) for (const w of weather) {
    const f = make(), p = defaultPolicy(f.start); change(p);
    if (notFinite(simulateDay(f, p, foodMarkets(f, p), parcelEffects(f), makeContext(s, 1, 10, w))).length > 0) broken++;
    days++;
  }
  return { tables: [], metrics: { finite_days: days, finite_broken: broken } };
}

export function runBalanceLab(n = 1000): Lab {
  const parts = [pickLab(n), growthValueLab(n), commissionLab(n), stormLab(n), chaperoneLab(n), rentLab(n), readoutLab(n), choiceLab(n), finiteChecks(n)];
  return { tables: parts.flatMap((x) => x.tables), metrics: Object.assign({}, ...parts.map((x) => x.metrics)) };
}
