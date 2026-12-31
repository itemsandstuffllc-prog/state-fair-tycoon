/** Experiments 81 to 84 from Addendum 10: a ticket dearer than the fair is worth. No file access. */
import { BOTS } from '../bots.ts';
import { RULES_BEFORE_OVERCHARGE } from '../core/balance.ts';
import { fairGatePrice } from '../core/day.ts';
import { newFair } from '../core/offseason.ts';
import { runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { foodMarkets } from '../core/vendors.ts';
import type { FairState, Policy, StartKind } from '../core/types.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';

const pc = (x: number, d = 1) => +(100 * x).toFixed(d) + 0;
const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const thousands = (x: number) => Math.round(x / 1000) * 1000 + 0;
const mil = (x: number) => fix(x / 1e6);
/** One standard error of a mean. */
const se = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)) / Math.max(1, xs.length - 1)); };
const SEASONS = 6;
interface Part { tables: Table[]; metrics: Record<string, number> }

/** The game's own fair as it was when this part was written, with the rule of this addendum or without it. */
const fair = (seed: number, start: StartKind, on: boolean): FairState => newFair(seed, start, undefined, undefined, undefined, on ? [...RULES_BEFORE_OVERCHARGE, 'overcharge'] : RULES_BEFORE_OVERCHARGE);
const worthOf = (s: FairState, p: Policy): number => fairGatePrice(s, p, foodMarkets(s, p).offer);
/** What a price control can be set to. */
const half = (x: number) => Math.round(2 * x) / 2;

/**
 * The balanced manager with another admission price and everything else his own. `held` keeps the price of the first season for good, which is what
 * the game's forecast does. `each` works it out anew every season. `once` charges it in the first season only.
 */
type Way = 'held' | 'each' | 'once';
function pricedBot(price: (own: number, worth: number) => number, way: Way): Bot {
  let first: number | null = null;
  return { ...BOTS.balanced, policy: (s, last) => {
    const p = BOTS.balanced.policy(s, last);
    if (way === 'once' && s.year > 1) return p;
    if (way !== 'held' || first === null) first = price(p.gatePrice, worthOf(s, p));
    p.gatePrice = first;
    return p;
  } };
}
const over = (share: number) => (_own: number, worth: number) => half(worth * (1 + share));
const step = (own: number) => own + 0.5;
type Ask = [key: string, label: string, make: () => Bot];
const HELD: Ask[] = [
  ['own', 'his own price', () => BOTS.balanced], ['under', 'a quarter under', () => pricedBot(over(-0.25), 'held')], ['ownheld', 'his own first price', () => pricedBot((own) => own, 'held')], ['step', '50 cents over his own', () => pricedBot(step, 'held')],
  ['10', '10% over', () => pricedBot(over(0.1), 'held')], ['25', 'a quarter over', () => pricedBot(over(0.25), 'held')], ['50', 'half over', () => pricedBot(over(0.5), 'held')],
];
const WAYS: Ask[] = [
  ['eachstep', '50 cents over his own, every season', () => pricedBot(step, 'each')], ['each25', "a quarter over each season's worth", () => pricedBot(over(0.25), 'each')], ['once25', 'a quarter over in the first season only', () => pricedBot(over(0.25), 'once')],
];

/** The few numbers of a run that the tables need. */
interface Brief { price: number; visitors1: number; net1: number; score1: number; name1: number; six: number; name6: number; visitors6: number | null; fired: boolean; path: { visitors: number; net: number; name: number; over: number; grudge: number }[] }
const brief = (r: RunResult, price: number): Brief => {
  const a = r.years[0]!;
  return {
    price, visitors1: a.season.visitors, net1: a.season.net, score1: a.season.satisfaction, name1: a.reputation, six: r.years.reduce((n, y) => n + y.season.net, 0), name6: r.final.reputation,
    visitors6: r.years[SEASONS - 1]?.season.visitors ?? null, fired: r.final.fired,
    path: r.years.map((y) => ({ visitors: y.season.visitors, net: y.season.net, name: y.reputation, over: y.season.overcharge?.over ?? 0, grudge: y.next.grudge ?? 0 })),
  };
};
const play = (n: number, start: StartKind, on: boolean, make: () => Bot): Brief[] => seeds(n).map((s) => {
  const bot = make(), state = fair(s, start, on);
  // The price is asked for once more here, which a manager who holds it does not mind.
  return brief(runFair(s, bot, SEASONS, state), bot.policy(state, null).gatePrice);
});
const still = (rs: Brief[]): number => { const xs = rs.flatMap((r) => (r.visitors6 === null ? [] : [r.visitors6])); return xs.length ? mean(xs) : 0; };
const same = (a: Brief, b: Brief) => JSON.stringify(a) === JSON.stringify(b);

const COLUMNS = ['admission', 'price $', 'rule', 'visitors, season 1', 'season 1 net $', 'against his own $', 'satisfaction, season 1', 'name after season 1', 'six seasons $M', 'against his own $M', 'name after six', 'visitors, season 6', 'lender ends it %'];
const PLACES: [StartKind, string, string, string][] = [['rundown', 'rd', '81a_overcharge', 'the run-down fair'], ['today', 'td', '81b_overcharge_today', "today's fair"]];

/** The goals are set at 1,000 seeds. A run that the lender ends moves a six-season mean a long way, so a proper run never uses fewer. A quick look can. */
const enough = (n: number) => (n >= 500 ? Math.max(1000, n) : n);

/** 81 and 82. One price held for six seasons, and other ways to charge too much. */
function pricesLab(n: number): Part {
  const M: Record<string, number> = { oc_seeds: n }, tables: Table[] = [], ways: Cell[][] = [], years: Cell[][] = [];
  for (const [start, place, id, name] of PLACES) {
    const rows: Cell[][] = [], own: Partial<Record<'off' | 'on', Brief[]>> = {};
    for (const [group, out] of [[HELD, rows], [WAYS, ways]] as const) for (const [key, label, make] of group) {
      const runs: Brief[][] = [];
      for (const on of [false, true]) {
        const rs = play(n, start, on, make), mode = on ? 'on' : 'off', k = `oc_${place}_${key}_${mode}`;
        if (key === 'own') own[mode] = rs;
        runs.push(rs);
        const gain1 = avg(rs, (r) => r.net1) - avg(own[mode]!, (r) => r.net1), gain6 = avg(rs, (r) => r.six) - avg(own[mode]!, (r) => r.six);
        Object.assign(M, { [`${k}_visitors1`]: avg(rs, (r) => r.visitors1), [`${k}_net1`]: avg(rs, (r) => r.net1), [`${k}_gain1`]: gain1, [`${k}_score1`]: avg(rs, (r) => r.score1), [`${k}_name1`]: avg(rs, (r) => r.name1), [`${k}_six`]: avg(rs, (r) => r.six), [`${k}_gain6`]: gain6, [`${k}_se6`]: se(rs.map((r, i) => r.six - own[mode]![i]!.six)), [`${k}_name6`]: avg(rs, (r) => r.name6), [`${k}_visitors6`]: still(rs), [`${k}_fired`]: share(rs.map((r) => r.fired)) });
        const line: Cell[] = [label, fix(avg(rs, (r) => r.price)), mode, thousands(avg(rs, (r) => r.visitors1)), thousands(avg(rs, (r) => r.net1)), thousands(gain1), fix(avg(rs, (r) => r.score1), 1), fix(avg(rs, (r) => r.name1), 3), mil(avg(rs, (r) => r.six)), mil(gain6), fix(avg(rs, (r) => r.name6), 3), thousands(still(rs)), pc(M[`${k}_fired`]!)];
        out.push(group === WAYS ? [name, ...line] : line);
        if (start === 'rundown' && (key === '25' || key === 'once25')) for (let y = 0; y < SEASONS; y++) {
          const at = rs.flatMap((r) => (r.path[y] ? [r.path[y]!] : []));
          if (at.length) years.push([key === '25' ? 'held for good' : 'first season only', mode, y + 1, pc(at.length / rs.length), pc(avg(at, (r) => r.over)), thousands(avg(at, (r) => r.visitors)), thousands(avg(at, (r) => r.net)), fix(avg(at, (r) => r.name), 3), pc(avg(at, (r) => r.grudge), 2)]);
          M[`${k}_grudge${y + 1}`] = at.length ? avg(at, (r) => r.grudge) : 0;
        }
      }
      M[`oc_${place}_${key}_moved`] = runs[0]!.filter((r, i) => !same(r, runs[1]![i]!)).length;
    }
    tables.push({ id, title: `One admission price held for six seasons, ${name}`, columns: COLUMNS, rows,
      note: `The balanced manager with the game's rules, ${n} seeds, the rule of Addendum 10 off and on. "Over" is against the first season's worth, rounded to 50 cents as in the game, and he moves everything else himself. Net is before the loan payment, and a run the lender ends keeps the seasons it had. Season 6 counts the runs still going.` });
  }
  return { metrics: M, tables: [...tables,
    { id: '82a_overcharge_ways', title: 'Other ways to charge too much', columns: ['fair', ...COLUMNS], rows: ways, note: 'The price in the table is the first season\'s. The rest is as in table 81, and "his own" is the same manager at his own price.' },
    { id: '82b_overcharge_years', title: 'Season by season, a quarter over at the run-down fair', columns: ['the dear price', 'rule', 'season', 'runs still going %', 'over the worth, past the grace %', 'visitors', 'net $', 'name after', 'grudge after %'], rows: years,
      note: 'The overcharge is only counted with the rule on. The grudge is the share of the public that stays away next season because of dear tickets. Each row is the mean of the runs still going.' }] };
}

/** 83 and 84. The managers at their own prices for ten seasons, with the rule off and on. */
function managersLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(12, Math.round(n / 5)), years = 10;
  const who: [string, string, Bot][] = [['balanced', 'balanced', BOTS.balanced], ['cautious', 'cautious', BOTS.cautious], ['baseline', 'default settings', BOTS.baseline], ['greedy', 'greedy', BOTS.greedy]];
  M.oc_managers = few;
  const greedy: Cell[][] = [];
  for (const [start, place, , name] of PLACES) for (const [key, label, bot] of who) {
    const run = (on: boolean) => seeds(few).map((s) => {
      const r = runFair(s, bot, years, fair(s, start, on));
      return { r: brief(r, 0), net: r.years.reduce((a, y) => a + y.season.net, 0), first: r.years[0]!, dear: r.years.filter((y) => y.season.overcharge).length, missed: r.years.some((y) => y.missed), end: r.final.fired ? r.years.length : 99 };
    });
    const off = run(false), on = run(true), k = `om_${place}_${key}`;
    // Money, crowds, score and name of every season, to the last digit. The overcharge itself is a note and not an outcome.
    const facts = (x: (typeof off)[number]) => JSON.stringify([x.net, x.end, x.r.path.map((y) => [y.visitors, y.net, y.name])]);
    M[`${k}_moved`] = off.filter((x, i) => facts(x) !== facts(on[i]!)).length;
    M[`${k}_dear`] = on.reduce((a, x) => a + x.dear, 0) / on.reduce((a, x) => a + x.r.path.length, 0);
    for (const [mode, xs] of [['off', off], ['on', on]] as const) {
      Object.assign(M, { [`${k}_${mode}_net`]: avg(xs, (x) => x.net), [`${k}_${mode}_first`]: avg(xs, (x) => x.first.season.net), [`${k}_${mode}_missed1`]: share(xs.map((x) => x.first.missed)), [`${k}_${mode}_missed`]: share(xs.map((x) => x.missed)), [`${k}_${mode}_fired`]: share(xs.map((x) => x.end <= years)) });
      for (const y of [2, 3, 4]) M[`${k}_${mode}_fired${y}`] = share(xs.map((x) => x.end <= y));
      if (key === 'greedy') greedy.push([name, mode, thousands(avg(xs, (x) => x.first.season.visitors)), thousands(M[`${k}_${mode}_first`]!), pc(M[`${k}_${mode}_missed1`]!), pc(M[`${k}_${mode}_fired2`]!), pc(M[`${k}_${mode}_fired3`]!), pc(M[`${k}_${mode}_fired4`]!), pc(M[`${k}_${mode}_fired`]!), mil(M[`${k}_${mode}_net`]!)]);
    }
    if (key !== 'greedy') rows.push([name, label, pc(M[`${k}_dear`]!), `${M[`${k}_moved`]} of ${few}`, fix(M[`${k}_off_net`]! / 1e6, 3), fix(M[`${k}_on_net`]! / 1e6, 3), pc(M[`${k}_off_missed`]!), pc(M[`${k}_on_missed`]!), pc(M[`${k}_off_fired`]!), pc(M[`${k}_on_fired`]!)]);
  }
  return { metrics: M, tables: [
    { id: '83_honest', title: 'The honest managers at their own prices', columns: ['fair', 'manager', 'seasons over the grace %', 'runs that changed', 'ten seasons $M, rule off', 'rule on', 'missed a payment %, off', 'on', 'lender ends it %, off', 'on'], rows,
      note: `The game's rules and the loan, ten seasons, ${few} seeds. A run has changed when any season's visitors, money or name differs in the last digit. At today's fair the balanced manager holds $13.50 for good, and the default settings hold $13. Neither looks at what the fair is worth.` },
    { id: '84_greedy', title: 'The greedy manager', columns: ['fair', 'rule', 'visitors, season 1', 'season 1 net $', 'missed the first payment %', 'fired by year 2 %', 'by year 3 %', 'by year 4 %', 'within ten %', 'net in all $M'], rows: greedy,
      note: 'He charges 30% over the default price, takes 30% commission and has no officers. The same seeds as table 83.' }] };
}

/** Everything of Addendum 10. */
export function runOverchargeLab(n: number): Lab {
  const parts = [pricesLab(enough(n)), managersLab(n)];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
