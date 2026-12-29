/** Experiments 75 to 80 from Addendum 9: the opening Wednesday as a shakedown day. No file access. */
import { SHAKEDOWN_BOTS, THEME_BOTS } from '../bots.ts';
import { TOP_FIVE } from '../core/balance.ts';
import { runFair } from '../core/run.ts';
import type { Bot } from '../core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../core/season.ts';
import { playThrough } from '../core/day.ts';
import { openShakedown } from '../core/shakedown.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { BalanceSwitch, DayResult, Fault, FaultKind, FairState, Policy, SeasonResult, ShakedownPlan } from '../core/types.ts';
import { rundownWith } from './balance.ts';
import type { On } from './balance.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';

const S = T.shakedown;
const pc = (x: number, d = 1) => +(100 * x).toFixed(d) + 0;
const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const hundreds = (x: number) => Math.round(x / 100) * 100 + 0;
const mil = (x: number) => fix(x / 1e6);
/** One standard error of a mean. */
const se = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)) / Math.max(1, xs.length - 1)); };
interface Part { tables: Table[]; metrics: Record<string, number> }
type Mode = 'five' | 'none';
const GAMES: [Mode, string, On][] = [['five', 'fixes 1 to 5 on', TOP_FIVE], ['none', 'no fixes on', []]];
const withShake = (on: On): BalanceSwitch[] => [...on, 'shakedown'];

/** What the fair takes in on a day, before any cost. */
export const dayIncome = (d: DayResult): number => d.gate + d.parking + d.foodCommission + d.rides * T.midway.fairShare + d.concertRevenue + d.rainGear * T.weather.rainGearShare
  + d.ownSales + (d.grounds?.chairlift?.sales ?? 0) + (d.grounds?.dairy?.sales ?? 0);
const WEEKEND = [2, 3, 4];
const weekend = (r: SeasonResult, f: (d: DayResult) => number): number => WEEKEND.reduce((a, d) => a + f(r.days[d]!), 0);

/** A fair about to open, at the three points the tables look at. The later two were run by the manager who pays for nothing extra. */
export type Stage = 'first' | 'second' | 'good';
export const STAGES: [Stage, string][] = [['first', 'run-down, first season'], ['second', 'run-down, second season'], ['good', 'good order, season 11']];
const fairsAt = (stage: Stage, n: number, on: On): FairState[] => seeds(n).map((s) => {
  const start = rundownWith(s, withShake(on));
  return stage === 'first' ? start : runFair(s, SHAKEDOWN_BOTS.nothing, stage === 'second' ? 1 : 10, start, stage === 'good').final;
});
/** The same fair with the shakedown switched off, for a comparison on one season. */
const without = (s: FairState): FairState => { const balance = { ...s.balance }; delete balance.shakedown; return { ...s, balance }; };
const policyOf = (s: FairState, plan: ShakedownPlan | null): Policy => { const p = THEME_BOTS.balanced.policy(s, null); if (plan) p.shakedown = plan; return p; };
/** One season from the same fairs with one plan. Null plays it with the switch off. */
const play = (fairs: FairState[], plan: ShakedownPlan | null): SeasonResult[] => fairs.map((s) => (plan ? simulateSeason(s, policyOf(s, plan)) : simulateSeason(without(s), policyOf(s, null))));

/** What the manager chose to pay for. Agency workers and portable units are not in it: they are what a fault costs. */
const bought = (r: SeasonResult): number => { const c = r.shakedown!.spent; return c.overtime + c.callIn + c.walk + c.inspection; };
/** What a season comes to over all the fairs. */
const facts = (rs: SeasonResult[]) => {
  const k = (f: (x: NonNullable<SeasonResult['shakedown']>) => number) => avg(rs, (r) => f(r.shakedown!));
  return {
    faults: k((x) => x.faults.length), seconds: k((x) => x.faults.filter((f) => f.from !== null).length), friday: k((x) => x.openFriday), clean: k((x) => Number(x.clean)),
    wednesday: share(rs.map((r) => r.shakedown!.faults.every((f) => f.day > 0 || (f.fixed !== null && f.fixed.day <= 0)))), spent: avg(rs, bought),
    income: avg(rs, (r) => weekend(r, dayIncome)), points: avg(rs, (r) => (r.days[3]!.satisfaction + r.days[4]!.satisfaction) / 2), net: avg(rs, (r) => r.net), satisfaction: avg(rs, (r) => r.satisfaction),
  };
};
/** What a point on the season's score is worth is felt a year later, through the name. This is the name a season's score ends on, against another. */
const nameGain = (a: SeasonResult[], b: SeasonResult[]): number =>
  T.reputation.adjust * T.reputation.perPoint * mean(a.map((r, i) => r.satisfaction - b[i]!.satisfaction)) + S.clean.name * mean(a.map((r, i) => Number(r.shakedown!.clean) - Number(b[i]!.shakedown!.clean)));

export const EXTRAS: [string, string, ShakedownPlan][] = [
  ['callin', 'call-in bonus', { callIn: true }], ['overtime', 'overtime on Wednesday night', { overtime: true }], ['walk', 'walk-through on Tuesday', { walk: true }],
  ['inspection', 'ride inspection', { inspection: true }], ['both', 'walk-through and inspection', { walk: true, inspection: true }], ['all', 'all of it', { overtime: true, callIn: true, walk: true, inspection: true }],
];

/** 75 to 77. The day, the list and the extras, one season at a time from the same fairs. */
function stagesLab(n: number): Part {
  const M: Record<string, number> = {}, day: Cell[][] = [], list: Cell[][] = [], extras: Cell[][] = [];
  for (const [g, game, on] of GAMES) for (const [stage, label] of STAGES) {
    const fairs = fairsAt(stage, stage === 'good' ? Math.max(8, Math.round(n / 10)) : Math.max(12, Math.round(n / 5)), on), k = `sh_${g}_${stage}`;
    const off = play(fairs, null), plain = play(fairs, {}), ignored = play(fairs, { crews: false });
    const first = (rs: SeasonResult[], f: (d: DayResult) => number) => avg(rs, (r) => f(r.days[0]!));
    for (const [what, rs] of [['off', off], ['on', plain], ['on, list ignored', ignored]] as const) {
      const income = first(rs, dayIncome), left = first(rs, (d) => d.contribution);
      day.push([game, label, what, Math.round(first(rs, (d) => d.visitors)), hundreds(income), hundreds(income - left), hundreds(left), pc(income / first(off, dayIncome) - 1), fix(first(rs, (d) => d.satisfaction), 1), hundreds(avg(rs, (r) => r.net))]);
      const f = what === 'off' ? null : facts(rs);
      if (f) list.push([game, label, what === 'on' ? 'crews fix it' : 'ignored', fix(avg(fairs, (s) => (s.fresh ? s.fresh.rides + s.fresh.stands + s.fresh.buildings : 0)), 1), fix(f.faults, 1), fix(f.seconds, 1), pc(f.wednesday), pc(f.clean), fix(f.friday, 2), pc(f.income / avg(off, (r) => weekend(r, dayIncome)) - 1, 2), fix(f.points - avg(off, (r) => (r.days[3]!.satisfaction + r.days[4]!.satisfaction) / 2), 2), hundreds(f.net - avg(off, (r) => r.net))]);
    }
    const a = facts(plain), b = facts(ignored);
    M[`${k}_day`] = first(plain, dayIncome) / first(off, dayIncome) - 1; M[`${k}_left`] = first(plain, (d) => d.contribution) / first(off, (d) => d.contribution) - 1;
    M[`${k}_faults`] = a.faults; M[`${k}_friday`] = a.friday; M[`${k}_clean`] = a.clean; M[`${k}_wednesday`] = a.wednesday; M[`${k}_ignored_friday`] = b.friday;
    M[`${k}_weekend`] = b.income / a.income - 1; M[`${k}_points`] = b.points - a.points; M[`${k}_net`] = a.net - b.net; M[`${k}_cost`] = a.net - avg(off, (r) => r.net); M[`${k}_net_off`] = avg(off, (r) => r.net); M[`${k}_net_on`] = a.net; M[`${k}_net_ignored`] = b.net;
    M[`${k}_new`] = avg(fairs, (s) => (s.fresh ? s.fresh.rides + s.fresh.stands + s.fresh.buildings : 0));
    for (const [key, name, plan] of EXTRAS) {
      if (stage === 'first' && plan.walk) continue;
      const rs = play(fairs, plan), f = facts(rs), gain = rs.map((r, i) => r.net - plain[i]!.net);
      M[`${k}_${key}`] = mean(gain); M[`${k}_${key}_se`] = se(gain); M[`${k}_${key}_spent`] = f.spent; M[`${k}_${key}_clean`] = f.clean; M[`${k}_${key}_name`] = nameGain(rs, plain);
      extras.push([game, label, name, hundreds(f.spent), Math.round(mean(gain) + f.spent), Math.round(mean(gain)), Math.round(se(gain)), pc(f.wednesday), pc(f.clean), fix(f.satisfaction - a.satisfaction, 3), fix(M[`${k}_${key}_name`]!, 4)]);
    }
  }
  return { metrics: M, tables: [
    { id: '75_opening', title: 'Opening Wednesday with the shakedown off and on', note: 'The balanced manager with events and theme days. Each row plays one season from the same fairs and seeds, so the rows differ only in the shakedown. Income is everything taken on the day. Costs are those that depend on the day, such as officers, the band and running costs for each guest. The last column is the whole season before the loan.',
      columns: ['game', 'fair', 'shakedown', 'visitors', 'income $', 'day costs $', 'left $', 'income against off %', 'satisfaction', 'season net $'], rows: day },
    { id: '76_list', title: 'The list, and what it does to the first weekend', note: '"New" counts rides, stands and buildings that open for the first time. "Clean" is an empty list at 9:00 on Friday. Weekend income, the Saturday and Sunday score and the season\'s net are against the same season with the shakedown off, so they include the smaller Wednesday.',
      columns: ['game', 'fair', 'the list', 'new this season', 'faults', 'of them second faults', 'done by Wednesday night %', 'clean on Friday %', 'open on Friday', 'weekend income %', 'Sat and Sun score', 'season net $'], rows: list },
    { id: '77_extras', title: 'What each thing the manager can pay for is worth', note: 'One season from the same fairs, against crews that work through the list with nothing extra. A better score pays a year later through the name, so the last column gives that too. One hundredth on the name is about 1% more visitors.',
      columns: ['game', 'fair', 'paid for', 'price paid $', 'worth in the season $', 'after its price $', '+-', 'done by Wednesday night %', 'clean on Friday %', 'season score', 'on the name'], rows: extras },
  ] };
}

/** One fault of a kind, alone, already showing. */
const lone = (kind: FaultKind, day: number): Fault => ({ id: 0, kind, where: 0.3, dept: 'gate', day, hour: S.faults[kind].shows, work: 99, shown: false, known: false, started: false, fixed: null, from: 0, cost: 0, lately: 0 });
/** 78. What each kind of fault costs, alone, on opening day and over the weekend if it is still there. */
function kindsLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], fairs = fairsAt('first', Math.max(12, Math.round(n / 10)), TOP_FIVE);
  const run = (s: FairState, faults: Fault[]) => {
    const p = policyOf(s, { crews: false });
    let season = beginSeason(s, p);
    season = { ...season, shake: { ...openShakedown(s, p), faults: structuredClone(faults) } };
    while (season.days.length < season.contexts.length) season = closeDay(season, playThrough(openDay(s, p, season)));
    return finishSeason(s, p, season);
  };
  const none = fairs.map((s) => run(s, []));
  const names: Record<FaultKind, string> = { ride: 'a ride is not signed off', late: 'a stand arrived late', check: 'a stand failed its first check', noshow: 'part of the gate staff did not show', water: 'a restroom has no water', readers: 'card readers are down at a gate', generator: 'a generator trips on the midway' };
  for (const kind of Object.keys(S.faults) as FaultKind[]) {
    const rs = fairs.map((s) => run(s, [lone(kind, 0)])), F = S.faults[kind], day = (d: (r: SeasonResult) => number) => mean(rs.map((r, i) => d(none[i]!) - d(r)));
    M[`kind_${kind}_wed`] = day((r) => r.days[0]!.contribution); M[`kind_${kind}_weekend`] = day((r) => weekend(r, (d) => d.contribution));
    rows.push([names[kind], `${F.shows + 9}:00`, F.trade ?? 'ends by itself', F.trade ? (F.hours[0] === F.hours[1] ? `${F.hours[0]}` : `${F.hours[0]} to ${F.hours[1]}`) : '', Math.round(M[`kind_${kind}_wed`]!), Math.round(M[`kind_${kind}_weekend`]!), fix(day((r) => r.days[0]!.satisfaction), 2)]);
  }
  return { metrics: M, tables: [{ id: '78_kinds', title: 'Each kind of fault on its own', note: `The run-down fair's first season, ${fairs.length} seeds, one fault that nobody fixes against none. Money is what the fair has left after the day's costs. The weekend is Friday to Sunday at double cost.`,
    columns: ['fault', 'shows at', 'who fixes it', 'crew hours', 'costs on Wednesday $', 'costs over the weekend $', 'Wednesday score lost'], rows }] };
}

/** 79. Ten seasons with the loan. */
function managersLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], some = Math.max(12, Math.round(n / 5));
  const names: Record<string, string> = { off: 'shakedown off', nothing: 'nothing extra', ignorer: 'ignores the list', overtime: 'overtime and call-ins', walker: 'walk-through from season two', inspector: 'ride inspection', all: 'all of it' };
  for (const [g, game, on] of GAMES) {
    // The game is played with the five fixes on, so that half gets every seed.
    const few = g === 'five' ? Math.max(12, n) : some;
    const run = (bot: Bot, sw: On) => seeds(few).map((s) => { const r = runFair(s, bot, 10, rundownWith(s, sw)); return { net: r.years.reduce((a, y) => a + y.season.net, 0), first: r.years[0]!.season.net, missed1: r.years[0]!.missed, delayed1: r.years[0]!.next.loan.deferred === true, missed2: r.years.slice(0, 2).some((y) => y.missed), fired: r.final.fired, name: r.final.reputation, inspected: r.years.reduce((a, y) => a + (y.season.shakedown?.spent.inspection ?? 0), 0) }; });
    const all = { off: run(THEME_BOTS.balanced, on), ...Object.fromEntries(Object.entries(SHAKEDOWN_BOTS).map(([k, b]) => [k, run(b, withShake(on))])) } as Record<string, ReturnType<typeof run>>;
    const note = (who: string, label: string, rs: ReturnType<typeof run>) => {
      const d = rs.map((r, i) => r.net - all.nothing![i]!.net), k = `ten_${g}_${who}`;
      M[`${k}_net`] = avg(rs, (r) => r.net); M[`${k}_gain`] = mean(d); M[`${k}_se`] = se(d); M[`${k}_first`] = avg(rs, (r) => r.first); M[`${k}_missed1`] = share(rs.map((r) => r.missed1)); M[`${k}_delayed1`] = share(rs.map((r) => r.delayed1)); M[`${k}_missed2`] = share(rs.map((r) => r.missed2)); M[`${k}_fired`] = share(rs.map((r) => r.fired)); M[`${k}_name`] = avg(rs, (r) => r.name);
      rows.push([game, label, Math.round(M[`${k}_first`]! / 1000) * 1000 + 0, pc(M[`${k}_missed1`]!), pc(M[`${k}_missed2`]!), pc(M[`${k}_fired`]!), mil(M[`${k}_net`]!), mil(M[`${k}_gain`]!), mil(M[`${k}_se`]!), fix(M[`${k}_name`]!, 3)]);
    };
    for (const [who, rs] of Object.entries(all)) note(who, names[who]!, rs);
    withNumbers(proposed, () => {
      for (const [who, label] of [['nothing', 'first numbers, nothing extra'], ['ignorer', 'first numbers, ignores the list'], ['all', 'first numbers, all of it']] as const) note(`old_${who}`, label, run(SHAKEDOWN_BOTS[who], withShake(on)));
    });
    // The inspection at each strength the designer can choose, for table 80b.
    if (g === 'five') for (const fewer of STRENGTHS) {
      const rs = withNumbers((s) => { s.inspection.fewer = fewer; }, () => run(SHAKEDOWN_BOTS.inspector, withShake(on))), d = rs.map((r, i) => r.net - all.nothing![i]!.net), k = `insp_ten_${fewer}`;
      M[k] = mean(d); M[`${k}_se`] = se(d); M[`${k}_spent`] = avg(rs, (r) => r.inspected); M[`${k}_name`] = avg(rs, (r) => r.name) - avg(all.nothing!, (r) => r.name); M[`${k}_fired`] = share(rs.map((r) => r.fired));
    }
  }
  M.ten_seeds = Math.max(12, n); M.ten_seeds_none = some;
  return { metrics: M, tables: [{ id: '79_managers', title: 'Ten seasons with the loan', note: `Run-down start. ${Math.max(12, n)} seeds with the fixes on and ${some} without, the same in every row of a game. "First numbers" are the ones proposed before December 28. Net is before the loan, in millions, and a fired run keeps the seasons it had. The change is against the manager who pays for nothing extra.`,
    columns: ['game', 'manager', 'first season net $', 'missed the first payment %', 'missed one of the first two %', 'fired %', 'ten-season net $M', 'change $M', '+-', 'name at the end'], rows }] };
}

type Numbers = { newChance: number; unpaid: number; portables: number; cover: number; crowd: { share: number[]; back: number }; faults: Record<FaultKind, { hours: number[]; trade: string | null }>; inspection: { fewer: number; perRide: number } };
/** Plays with other numbers for the shakedown and puts the real ones back. */
export function withNumbers<X>(change: (s: Numbers) => void, run: () => X): X {
  const live = T.shakedown as unknown as Numbers, was = structuredClone(live);
  change(live);
  try { return run(); } finally { Object.assign(live, was); }
}
/** What the inspection saves in breakdowns: only the sign-offs, the milder strength, and the one that is built. */
const STRENGTHS = [0, 0.1, 0.25] as const;
/** The repair hours that were proposed first, before the designer decided on longer ones. */
export const FIRST_HOURS: Record<Exclude<FaultKind, 'late' | 'noshow'>, [number, number]> = { ride: [2, 2], check: [1, 1], water: [2, 2], readers: [1, 1], generator: [1, 3] };
const shorter = (s: Numbers) => { for (const [k, h] of Object.entries(FIRST_HOURS)) s.faults[k as FaultKind].hours = [...h]; };
/** The first numbers of Addendum 9, kept so that the report can show what was decided against: those hours, a fifth for each new thing, nobody comes back, and nothing to pay for a no-show, dead card readers or a dry restroom. */
export const proposed = (s: Numbers): void => { shorter(s); s.newChance = 0.2; s.crowd.back = 0; s.unpaid = 0; s.portables = 0; s.cover = 0; };
const CASES: [string, string, (s: Numbers) => void][] = [
  ['now', 'as decided', () => {}],
  ['first', 'the first numbers', proposed],
  ['short', 'decided, but the first repair hours', shorter],
  ['longest', 'decided, but repairs 4 times the first hours', (s) => { shorter(s); for (const f of Object.values(s.faults)) if (f.trade) f.hours = f.hours.map((h) => h * 4); }],
  ['new20', 'decided, but 20% for each new thing', (s) => { s.newChance = 0.2; }],
  ['noback', 'decided, but nobody comes later', (s) => { s.crowd.back = 0; }],
  ['half', 'decided, but half of them come later', (s) => { s.crowd.back = 0.5; }],
  ['free', 'decided, but the three quiet faults still cost nothing', (s) => { s.unpaid = 0; s.portables = 0; s.cover = 0; }],
];

/** 80. The same tables with other numbers, to see which ones the targets ask for. */
function numbersLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], checks: Cell[][] = [], few = Math.max(12, Math.round(n / 5)), some = Math.max(8, Math.round(n / 20));
  for (const [key, label, change] of CASES) withNumbers(change, () => {
    const start = fairsAt('first', few, TOP_FIVE), good = fairsAt('good', some, TOP_FIVE), next = fairsAt('second', few, TOP_FIVE), k = `num_${key}`;
    const off = play(start, null), a = play(start, {}), b = play(start, { crews: false }), c = facts(play(good, {})), d = play(next, {}), first = (rs: SeasonResult[]) => avg(rs, (r) => dayIncome(r.days[0]!));
    const worth = (fairs: FairState[], base: SeasonResult[], plan: ShakedownPlan) => { const rs = play(fairs, plan); return { pays: mean(rs.map((r, i) => r.net - base[i]!.net)), clean: facts(rs).clean }; };
    const over = worth(start, a, { overtime: true }), walk = worth(next, d, { walk: true }), fa = facts(a), fd = facts(d);
    M[`${k}_day`] = first(a) / first(off) - 1; M[`${k}_clean`] = fa.clean; M[`${k}_weekend`] = facts(b).income / fa.income - 1; M[`${k}_net`] = fa.net - facts(b).net; M[`${k}_wednesday`] = c.wednesday; M[`${k}_good_clean`] = c.clean;
    M[`${k}_second`] = fd.faults; M[`${k}_overtime`] = over.pays; M[`${k}_walk`] = walk.pays;
    M[`${k}_cost`] = fa.net - avg(off, (r) => r.net); M[`${k}_overtime_clean`] = over.clean; M[`${k}_walk_clean`] = walk.clean; M[`${k}_second_clean`] = fd.clean;
    rows.push([label, pc(M[`${k}_day`]!), hundreds(M[`${k}_cost`]!), pc(fa.clean), pc(M[`${k}_weekend`]!), hundreds(M[`${k}_net`]!), pc(c.wednesday), pc(c.clean), fix(fd.faults, 1), pc(fd.clean), pc(over.clean), Math.round(over.pays), pc(walk.clean), Math.round(walk.pays)]);
  });
  for (const [stage, label] of STAGES) {
    const fairs = fairsAt(stage, stage === 'good' ? Math.max(8, Math.round(n / 10)) : few, TOP_FIVE), base = play(fairs, {});
    for (const fewer of STRENGTHS) withNumbers((s) => { s.inspection.fewer = fewer; }, () => {
      const rs = play(fairs, { inspection: true }), gain = rs.map((r, i) => r.net + bought(r) - base[i]!.net), rides = avg(fairs, (s) => s.rides.length), price = avg(rs, bought), k = `insp_${stage}_${fewer}`;
      M[k] = mean(gain); M[`${k}_price`] = price; M[`${k}_se`] = se(gain); M[`${k}_name`] = nameGain(rs, base);
      checks.push([label, pc(fewer), Math.round(rides), hundreds(price), Math.round(mean(gain)), Math.round(mean(gain) - price), Math.round(se(gain)), Math.round(mean(gain) / rides), fix(avg(rs, (r) => r.satisfaction) - avg(base, (r) => r.satisfaction), 3), fix(M[`${k}_name`]!, 4)]);
    });
  }
  return { metrics: M, tables: [
    { id: '80a_numbers', title: 'The addendum\'s targets with other numbers', note: `Fixes 1 to 5 on. The first season on ${few} seeds, the second on the same, a fair in good order on ${some}. The goals are 25% to 35% lower, 70% to 85%, 3% to 6% lower, $40,000 to $90,000 and 90%. Overtime is bought in the first season and the walk-through in the second, each after its price.`,
      columns: ['numbers', 'Wednesday income %', 'first season net against shakedown off $', 'clean on Friday %', 'ignored: weekend income %', 'clean against ignored, season net $', 'good order: done by Wednesday night %', 'good order: clean on Friday %', 'second season: faults', 'second season: clean %', 'with overtime: clean %', 'overtime pays $', 'with a walk-through: clean %', 'walk-through pays $'], rows },
    { id: '80b_inspection', title: 'What a ride inspection is worth at 10% and at 25% fewer breakdowns', note: 'Fixes 1 to 5 on. The first rows play one season from the same fairs. The last three play ten seasons with the loan and an inspection every year, against the manager who pays for nothing extra. "Fewer" is how many breakdowns it saves through the first Sunday. At 0% it only finds rides without a sign-off.', columns: ['fair', 'fewer breakdowns %', 'rides', 'price paid $', 'worth $', 'after its price $', '+-', 'for each ride $', 'season score', 'on the name'], rows: checks },
  ] };
}

/** With the switch off a plan for opening week is only paper: whole runs have to match. */
function offLab(n: number): Part {
  const few = Math.max(12, Math.round(n / 5));
  let changed = 0;
  for (const s of seeds(few)) { const a = runFair(s, SHAKEDOWN_BOTS.all, 2, rundownWith(s, [])), b = runFair(s, THEME_BOTS.balanced, 2, rundownWith(s, [])); if (JSON.stringify(a.years.map((y) => [y.season, y.next])) !== JSON.stringify(b.years.map((y) => [y.season, y.next]))) changed++; }
  return { tables: [], metrics: { sh_off_changed: changed, sh_off_runs: few } };
}

/** Every experiment of Addendum 9. */
export function runShakedownLab(n = 1000): Lab {
  const parts = [offLab(n), stagesLab(n), kindsLab(n), managersLab(n), numbersLab(n)];
  // The ten-season rows of 80b come from the runs of 79.
  const m = parts[3]!.metrics, inspection = parts[4]!.tables.find((t) => t.id === '80b_inspection')!;
  for (const fewer of STRENGTHS) {
    const k = `insp_ten_${fewer}`, thousands = (x: number) => Math.round(x / 1000) * 1000 + 0;
    inspection.rows.push(['ten seasons from the run-down start', pc(fewer), '', thousands(m[`${k}_spent`]!), thousands(m[k]! + m[`${k}_spent`]!), thousands(m[k]!), thousands(m[`${k}_se`]!), '', '', fix(m[`${k}_name`]!, 4)]);
  }
  return { tables: parts.flatMap((x) => x.tables), metrics: Object.assign({}, ...parts.map((x) => x.metrics)) };
}
