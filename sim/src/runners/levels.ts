/** Experiments 90 to 93 from Addendum 12: the three difficulty levels. No file access. */
import { BOTS } from '../bots.ts';
import { RULES_BEFORE_LEVELS } from '../core/balance.ts';
import { fairGatePrice } from '../core/day.ts';
import { LEVELS } from '../core/levels.ts';
import { newFair } from '../core/offseason.ts';
import { runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { foodMarkets } from '../core/vendors.ts';
import type { FairState, Level, LevelNumber, Policy, SeasonResult, StartKind } from '../core/types.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';

const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const pc = (x: number, d = 1) => fix(100 * x, d);
const thousands = (x: number) => Math.round(x / 1000) * 1000 + 0;
const mil = (x: number) => fix(x / 1e6);
const YEARS = 10, SIX = 6;
interface Part { tables: Table[]; metrics: Record<string, number> }

/** The game's own fair as it was when this part was written, on a level or with only some of its numbers. */
const fair = (seed: number, start: StartKind, level?: Level, only?: readonly LevelNumber[]): FairState => newFair(seed, start, undefined, undefined, undefined, RULES_BEFORE_LEVELS, level, only);

const PLACES: [StartKind, string, string][] = [['rundown', 'rd', 'the run-down fair'], ['today', 'td', "today's fair"]];
export const WHO: readonly [string, string, Bot][] = [['balanced', 'balanced', BOTS.balanced], ['cautious', 'cautious', BOTS.cautious], ['baseline', 'default settings', BOTS.baseline], ['greedy', 'greedy', BOTS.greedy], ['no_security', 'no security', BOTS.no_security]];
/** What the designer asked for on each level, and the numbers that are behind it. */
const PARTS: Record<'easy' | 'hard', readonly [string, string, readonly LevelNumber[]][]> = {
  easy: [['misses', 'one more missed payment forgiven', ['moreMisses']], ['finds', 'fewer finds after closing', ['finds']], ['room', 'more room before overcharging counts', ['room']]],
  hard: [['interest', 'higher interest', ['interest']], ['unrest', 'more unrest', ['unrest']], ['breaking', 'things that break hurt more', ['breakdowns', 'repairHours', 'repairBill']], ['finds', 'thin security costs more after closing', ['finds']], ['trusted', 'overcharging hurts at a fair with a good name too', ['trusted']]],
};

/** The few numbers of a run that the tables need. */
interface Brief { net1: number; paid1: boolean; late1: boolean; six: number; ten: number; end6: boolean; end: boolean; loan6: boolean; next: boolean }
const brief = (r: RunResult): Brief => {
  const first = r.years[0]!, early = r.years.slice(0, SIX), net = (ys: typeof early) => ys.reduce((n, y) => n + y.season.net, 0);
  return { net1: first.season.net, paid1: !first.missed, late1: first.next.loan.deferred === true, six: net(early), ten: net(r.years), end6: r.final.fired && r.years.length <= SIX, end: r.final.fired, loan6: early.some((y) => y.loanBalance <= 0), next: r.years.some((y) => y.unlock.ready) };
};
const play = (n: number, start: StartKind, bot: Bot, level?: Level, only?: readonly LevelNumber[]): Brief[] => seeds(n).map((s) => brief(runFair(s, bot, YEARS, fair(s, start, level, only))));
const book = (M: Record<string, number>, k: string, rs: Brief[]): void => {
  for (const f of ['net1', 'six', 'ten'] as const) M[`${k}_${f}`] = avg(rs, (r) => r[f]);
  for (const f of ['paid1', 'late1', 'end6', 'end', 'loan6', 'next'] as const) M[`${k}_${f}`] = share(rs.map((r) => r[f]));
};
const COLUMNS = ['season 1 net $', 'first payment not missed %', 'put off by the storm clause %', 'six seasons $M', 'ten seasons $M', 'lender ends it within six %', 'within ten %', 'loan paid by season six %', 'next fair reached within ten %'];
const line = (M: Record<string, number>, k: string): Cell[] => { const v = (f: string) => M[`${k}_${f}`]!; return [thousands(v('net1')), pc(v('paid1')), pc(v('late1')), mil(v('six')), mil(v('ten')), pc(v('end6')), pc(v('end')), pc(v('loan6')), pc(v('next'))]; };

/** 90 and 91. The five managers on every level, and each part of a level by itself. */
function levelsLab(n: number): Part {
  const few = Math.min(n, 200), M: Record<string, number> = { lv_seeds: n, lv_managers: few }, tables: Table[] = [], alone: Cell[][] = [];
  for (const [start, place, name] of PLACES) {
    const rows: Cell[][] = [];
    for (const [who, label, bot] of WHO) for (const level of LEVELS) {
      const k = `lv_${place}_${who}_${level}`; book(M, k, play(who === 'balanced' ? n : few, start, bot, level));
      rows.push([label, level, ...line(M, k)]);
    }
    tables.push({ id: start === 'rundown' ? '90a_levels' : '90b_levels_today', title: `The five managers on each level, ${name}`, columns: ['manager', 'level', ...COLUMNS], rows,
      note: `The game's rules and the loan, ten seasons. ${n} seeds for the balanced manager and ${few} for the others. Net is before the loan payment, and a run the lender ends keeps the seasons it had. A payment put off by the storm clause is no miss. The next fair asks for the loan paid, $5.0M in the bank and a name of 95%.` });
    // Each part by itself. The rest of the numbers are those of standard.
    for (const level of ['hard', 'easy'] as const) {
      const key = (id: string) => `lv_${place}_part_${level}_${id}`, add = (label: string, k: string) => alone.push([name, level, label, ...line(M, k), pc(M[`${k}_end`]! - M[`lv_${place}_balanced_standard_end`]!)]);
      add('nothing (standard)', `lv_${place}_balanced_standard`);
      for (const [id, label, only] of PARTS[level]) { book(M, key(id), play(n, start, BOTS.balanced, level, only)); add(label, key(id)); }
      add('all of it', `lv_${place}_balanced_${level}`);
    }
  }
  // Standard named in the state against a fair that knows of no level.
  M.lv_moved = seeds(few).filter((s) => PLACES.some(([start]) => { const of = (more: Partial<FairState>) => JSON.stringify(runFair(s, BOTS.balanced, SIX, { ...fair(s, start), ...more }).years.map((y) => [y.season, y.cash, y.loanBalance, y.reputation])); return of({}) !== of({ level: 'standard' }); })).length;
  return { metrics: M, tables: [...tables, { id: '91_parts', title: 'Each part of a level by itself, the balanced manager', columns: ['fair', 'level', 'what acts', ...COLUMNS, 'more runs ended than on standard, points'], rows: alone, note: `${n} seeds. "Things that break" is three numbers: how often rides are down, how long a repair takes and what damage costs. The parts do not add up to the whole, because one bad season makes the next one harder to survive.` }] };
}

/** The balanced manager's first-season plan with something changed. */
const plan = (s: FairState, cover = 1, times = 1): Policy => {
  const p = BOTS.balanced.policy(s, null), worth = () => fairGatePrice(s, p, foodMarkets(s, p).offer);
  return { ...p, gatePrice: times === 1 ? p.gatePrice : Math.round(2 * times * worth()) / 2, security: { ...p.security, night: p.security.night.map((x) => x * cover) } };
};
const PLANS: [string, string, number, number][] = [['own', 'his own', 1, 1], ['half', 'half his night officers', 0.5, 1], ['none', 'no night officers', 0, 1], ['high', 'a price a quarter over the worth', 1, 1.25]];

/** 92 and 93. Where a level is felt in a first season: in what a careless plan costs, and in what goes wrong. */
function firstSeasonLab(n: number): Part {
  const M: Record<string, number> = {}, plans: Cell[][] = [], wrong: Cell[][] = [];
  for (const [start, place, name] of PLACES) for (const [id, label, cover, times] of PLANS) for (const level of LEVELS) {
    const rs: SeasonResult[] = seeds(n).map((s) => { const f = fair(s, start, level); return simulateSeason(f, plan(f, cover, times)); }), k = `lf_${place}_${id}_${level}`, m = (f: (r: SeasonResult) => number) => avg(rs, f);
    M[`${k}_net`] = m((r) => r.net); M[`${k}_nights`] = m((r) => r.nights!.nights); M[`${k}_visitors`] = m((r) => r.visitors);
    plans.push([name, label, level, thousands(M[`${k}_net`]!), thousands(M[`${k}_net`]! - M[`lf_${place}_own_${level}_net`]!), thousands(M[`${k}_visitors`]!), fix(M[`${k}_nights`]!)]);
    if (id === 'high') continue;
    wrong.push([name, label, level, fix(m((r) => mean(r.days.map((d) => Math.max(...d.peakTension)))), 1), fix(m((r) => r.incidents.length)), fix(m((r) => r.nights!.finds.filter((f) => f.kind === 'damage').length)), thousands(m((r) => r.nights!.cost)),
      pc(share(rs.map((r) => r.shakedown!.clean))), thousands(m((r) => r.shakedown!.faults.reduce((x, f) => x + f.cost, 0))), fix(m((r) => mean(r.days.map((d) => -d.satisfactionLines.rides)))), thousands(m((r) => r.rideSpend)), fix(m((r) => r.satisfaction), 1)]);
  }
  return { metrics: M, tables: [
    { id: '92_plans', title: 'What a careless plan costs on each level, first season', columns: ['fair', 'plan', 'level', 'season 1 net $', 'against his own plan $', 'visitors', 'nights with a find of 12'], rows: plans, note: `The balanced manager, ${n} seeds.` },
    { id: '93_wrong', title: 'What goes wrong on each level, first season', columns: ['fair', 'night officers', 'level', 'highest tension of a night', 'incidents in the evening', 'rides or buildings damaged overnight', 'paid for finds $', 'list empty on Friday %', 'what the faults cost $', 'points off for rides that are down', 'ride sales $', 'satisfaction'], rows: wrong, note: `The runs of table 92. What the faults cost is the estimate of the fault list, with overnight damage in it and its repair bills left out.` }] };
}

/** Everything of Addendum 12. */
export function runLevelsLab(n: number): Lab {
  const parts = [levelsLab(n), firstSeasonLab(Math.min(n, 300))];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
