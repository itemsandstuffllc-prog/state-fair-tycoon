/** Experiments 137 to 140 from Addendum 17: overcharging and hard that bite again. No file access. Table 141, the older goals again, comes from the runner of the addendum. */
import { BOTS } from '../bots.ts';
import { LEVELS_AGAIN_RULE, RULES_BEFORE_LEVELS_AGAIN } from '../core/balance.ts';
import { fairGatePrice } from '../core/day.ts';
import { LEVELS } from '../core/levels.ts';
import { newFair } from '../core/offseason.ts';
import { runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { foodMarkets } from '../core/vendors.ts';
import type { BalanceSwitch, FairState, Level, LevelNumber, StartKind } from '../core/types.ts';
import { TUNABLES as T } from '../tunables.ts';
import { fingerprint, sameFingerprint } from './fingerprint.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { WHO } from './levels.ts';
import { seeds, share } from './stats.ts';

export const WITH_LEVELS_AGAIN: readonly BalanceSwitch[] = [...RULES_BEFORE_LEVELS_AGAIN, LEVELS_AGAIN_RULE];
/** The seeds of the twelve fairs that the page "Before opening" plays. A test holds them against src/plan/plan.json. */
export const FORECAST: readonly number[] = [204, 311, 427, 538, 641, 752, 863, 974, 1085, 1196, 1207, 1318];
interface Part { tables: Table[]; metrics: Record<string, number> }
type Who = keyof typeof BOTS;
const YEARS = 10, SIX = 6, fix = (x: number, d = 2) => +x.toFixed(d) + 0, pc = (x: number) => fix(100 * x, 1), thousands = (x: number) => Math.round(x / 1000) * 1000 + 0, mil = (x: number) => fix(x / 1e6), half = (x: number) => Math.round(2 * x) / 2;
const PLACES: readonly [StartKind, string, string][] = [['rundown', 'rd', 'the run-down fair'], ['today', 'td', "today's fair"]];
const RULES: readonly ['off' | 'on', string, readonly BalanceSwitch[]][] = [['off', 'before', RULES_BEFORE_LEVELS_AGAIN], ['on', 'now', WITH_LEVELS_AGAIN]];
const fair = (seed: number, start: StartKind, level: Level, rules = WITH_LEVELS_AGAIN): FairState => newFair(seed, start, undefined, undefined, undefined, rules, level);

/** The few numbers of a run that the tables need. */
interface Brief { net1: number; paid1: boolean; six: number; end6: boolean; end: boolean; loan6: boolean; next: boolean }
const brief = (r: RunResult): Brief => ({ net1: r.years[0]!.season.net, paid1: !r.years[0]!.missed, six: r.years.slice(0, SIX).reduce((n, y) => n + y.season.net, 0), end6: r.final.fired && r.years.length <= SIX, end: r.final.fired, loan6: r.years.slice(0, SIX).some((y) => y.loanBalance <= 0), next: r.years.some((y) => y.unlock.ready) });
const MONEY = ['net1', 'six'] as const, SHARES = ['paid1', 'end6', 'end', 'loan6', 'next'] as const;
const book = (M: Record<string, number>, k: string, rs: Brief[]): void => { for (const f of MONEY) M[`${k}_${f}`] = avg(rs, (r) => r[f]); for (const f of SHARES) M[`${k}_${f}`] = share(rs.map((r) => r[f])); };

/** 137. The numbers themselves. */
function numbersTable(): Part {
  const WHAT: Partial<Record<LevelNumber, string>> = { stayHome: 'times how steeply guests stay home for a price past the grace', interest: "added to the lender's 8% a year", breakdowns: 'times the share of the time that rides are down' };
  const rows = (['standard', 'hard'] as const).flatMap((level) => Object.entries(T.levelsAgain[level]).map(([k, now]): Cell[] => [level, k, WHAT[k as LevelNumber]!, T.levels[level][k as LevelNumber], now]));
  return { metrics: {}, tables: [{ id: '137_levels_again', title: 'The level numbers that changed', columns: ['level', 'number', 'what it does', 'before', 'now'], rows, note: 'Every other number of a level is as it was, and so is all of easy.' }] };
}

/** 138. The managers on standard and hard over ten seasons, before and now. */
function managersLab(n: number): Part {
  const M: Record<string, number> = { la_seeds: n }, rows: Cell[][] = [], few = Math.min(n, 200);
  for (const [start, place, name] of PLACES) for (const level of ['standard', 'hard'] as const) for (const [who, label, bot] of WHO) {
    // On standard an honest manager at the run-down fair plays the same runs as before, which stillLab checks, so only hard is played for the other four.
    if (level === 'standard' && who !== 'balanced') continue;
    for (const [rule, when, rules] of RULES) {
      const count = who === 'balanced' ? n : few, k = `la_${place}_${level}_${who}_${rule}`, v = (f: string) => M[`${k}_${f}`]!;
      book(M, k, seeds(count).map((s) => brief(runFair(s, bot, YEARS, fair(s, start, level, rules)))));
      rows.push([name, level, label, when, thousands(v('net1')), pc(v('paid1')), mil(v('six')), pc(v('end6')), pc(v('end')), pc(v('loan6')), pc(v('next'))]);
    }
  }
  return { metrics: M, tables: [{ id: '138_managers_again', title: 'The managers with the new level numbers and with the older ones', columns: ['fair', 'level', 'manager', 'numbers', 'season 1 net $', 'first payment not missed %', 'six seasons $M', 'lender ends it within six %', 'within ten %', 'loan paid by season six %', 'next fair reached within ten %'], rows,
    note: `The game's rules and the loan, ten seasons. ${n} seeds for the balanced manager and ${few} for the others. Easy does not change.` }] };
}

/** The balanced manager with a price over the first season's worth, held for good or charged in the first season only. */
function pricedBot(times: number, once = false): Bot {
  let first: number | null = null;
  return { ...BOTS.balanced, policy: (s, last) => { const p = BOTS.balanced.policy(s, last); if (once && s.year > 1) return p; first ??= half(times * fairGatePrice(s, p, foodMarkets(s, p).offer)); return { ...p, gatePrice: first }; } };
}
const PRICES: readonly [string, string, () => Bot][] = [['own', 'his own', () => BOTS.balanced], ['10', '10% over the worth', () => pricedBot(1.1)], ['25', 'a quarter over', () => pricedBot(1.25)], ['50', 'half over', () => pricedBot(1.5)], ['once25', 'a quarter over in the first season only', () => pricedBot(1.25, true)]];

/** 139 and 140. What a price over the worth does: on standard over six seasons at the run-down fair, and on hard in the first season at both. */
function pricesLab(n: number): Part {
  const M: Record<string, number> = { lp_seeds: n }, years: Cell[][] = [], firsts: Cell[][] = [], few = Math.min(n, 200);
  const SETS: readonly [string, string, readonly number[], readonly string[]][] = [['fc', "the game's twelve forecast fairs", FORECAST, ['own', '25']], ['few', `${few} seeds`, seeds(few), ['own', '10', '25', '50', 'once25']], ['all', `${n} seeds`, seeds(n), ['own', '25']]];
  for (const [set, label, list, which] of SETS) for (const [rule, when, rules] of RULES) for (const [id, price, make] of PRICES) {
    if (!which.includes(id)) continue;
    const k = `lp_${set}_${id}_${rule}`, own = `lp_${set}_own_${rule}`, v = (f: string) => M[`${k}_${f}`]!; book(M, k, list.map((s) => brief(runFair(s, make(), SIX, fair(s, 'rundown', 'standard', rules)))));
    M[`${k}_gain1`] = v('net1') - M[`${own}_net1`]!; M[`${k}_gain6`] = v('six') - M[`${own}_six`]!;
    years.push([label, when, price, thousands(v('net1')), thousands(v('gain1')), mil(v('six')), mil(v('gain6')), pc(v('end6'))]);
  }
  for (const [start, place, name] of PLACES) for (const [rule, when, rules] of RULES) for (const [id, price, make] of PRICES.slice(0, 4)) {
    const k = `lo_${place}_${id}_${rule}`; M[`${k}_net1`] = avg(seeds(n).map((s) => runFair(s, make(), 1, fair(s, start, 'hard', rules)).years[0]!.season.net), (x) => x); M[`${k}_gain1`] = M[`${k}_net1`]! - M[`lo_${place}_own_${rule}_net1`]!;
    firsts.push([name, when, price, thousands(M[`${k}_net1`]!), thousands(M[`${k}_gain1`]!)]);
  }
  return { metrics: M, tables: [
    { id: '139_overcharging_again', title: 'Overcharging at the run-down fair on standard, over six seasons', columns: ['seasons played on', 'numbers', 'admission', 'season 1 net $', 'against his own $', 'six seasons $M', 'against his own $M', 'lender ends it within six %'], rows: years, note: "The balanced manager. The price is worked out from the first season's worth, in steps of 50 cents, and held for six seasons unless said. A run that the lender ends keeps the seasons it had." },
    { id: '140_hard_prices_again', title: 'Overcharging on hard, first season', columns: ['fair', 'numbers', 'admission', 'season 1 net $', 'against his own $'], rows: firsts, note: `The balanced manager, ${n} seeds.` },
  ] };
}

/** Three seasons of each manager on five seeds without the rule, as the code played them on January 1, 2027, before the rule joined them. */
export const BEFORE: Readonly<Record<string, number>> = {
  'rundown easy baseline': -1020.32093272376,
  'rundown easy cautious': -3328.514942174436,
  'rundown easy balanced': 2415.7883391872015,
  'rundown easy greedy': -3373.8272517245887,
  'rundown easy no_security': 328.00000821430297,
  'rundown standard baseline': -793.9144397732435,
  'rundown standard cautious': -1001.4740405006695,
  'rundown standard balanced': 180.42523111338073,
  'rundown standard greedy': -1483.3427219840366,
  'rundown standard no_security': -813.7593544390097,
  'rundown hard baseline': -1991.3498109458324,
  'rundown hard cautious': -374.4603394418318,
  'rundown hard balanced': -339.4469485498512,
  'rundown hard greedy': -76.45201959551471,
  'rundown hard no_security': -1292.5431384736517,
  'today easy baseline': -1817.5481487547215,
  'today easy cautious': -3236.8089537456817,
  'today easy balanced': -295.2459219058494,
  'today easy greedy': 1863.8755411591,
  'today easy no_security': -660.4824242975386,
  'today standard baseline': -1342.5978888530249,
  'today standard cautious': -1628.8065372446706,
  'today standard balanced': 28.5730098604743,
  'today standard greedy': -2329.8811350823717,
  'today standard no_security': -1366.8600092452602,
  'today hard baseline': -880.4014340187078,
  'today hard cautious': 1213.5493203304866,
  'today hard balanced': 681.2441120338722,
  'today hard greedy': -2164.010277866151,
  'today hard no_security': -1108.9105762769148,
};
export const printOf = (start: StartKind, level: Level, who: Who): number => fingerprint(seeds(5).map((k) => runFair(k, BOTS[who], 3, fair(k, start, level, RULES_BEFORE_LEVELS_AGAIN))));
/** Every figure of a run but the mark of the rule in the state itself. */
export const figuresOf = (r: RunResult): string => JSON.stringify(r.years.map(({ next, ...y }) => { const { levelsAgain: _, ...balance } = next.balance; return [y, { ...next, balance }]; }));
/** The managers who never charge over the grace at the run-down fair. */
export const HONEST: readonly Who[] = ['balanced', 'cautious', 'baseline', 'no_security'];

/** The checks on what may not move: every older run, easy, and an honest manager on standard at the run-down fair. */
function stillLab(n: number): Part {
  const M: Record<string, number> = { lx_prints: 0, lx_moved: 0, lx_easy: 0, lx_easy_changed: 0, lx_honest: 0, lx_honest_changed: 0 };
  for (const level of LEVELS) for (const who of Object.keys(BOTS) as Who[]) for (const [start] of PLACES) { M.lx_prints!++; if (!sameFingerprint(printOf(start, level, who), BEFORE[`${start} ${level} ${who}`]!)) M.lx_moved!++; }
  const changed = (k: number, start: StartKind, level: Level, who: Who) => figuresOf(runFair(k, BOTS[who], SIX, fair(k, start, level))) !== figuresOf(runFair(k, BOTS[who], SIX, fair(k, start, level, RULES_BEFORE_LEVELS_AGAIN)));
  for (const k of seeds(n)) {
    for (const who of Object.keys(BOTS) as Who[]) for (const [start] of PLACES) { M.lx_easy!++; if (changed(k, start, 'easy', who)) M.lx_easy_changed!++; }
    for (const who of HONEST) { M.lx_honest!++; if (changed(k, 'rundown', 'standard', who)) M.lx_honest_changed!++; }
  }
  return { metrics: M, tables: [] };
}

/** Everything of Addendum 17 but the older goals. The two longest pieces can be played by commands of their own, see `addendum17.ts`. */
export const LAB_PIECES = ['managers', 'prices'] as const;
export function runLevelsAgainLab(n: number, pieces: readonly (typeof LAB_PIECES)[number][] = LAB_PIECES): Lab {
  const parts = [...(pieces.includes('managers') ? [numbersTable(), managersLab(n)] : []), ...(pieces.includes('prices') ? [pricesLab(n), stillLab(Math.min(n, 40))] : [])];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
