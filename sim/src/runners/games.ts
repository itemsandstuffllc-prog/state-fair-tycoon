/** Experiments 109 to 115 from Addendum 14: the game stalls and their books, and closing shows called off when the grounds close early. No file access. */
import { BOTS } from '../bots.ts';
import { GAMES_RULE, RULES_BEFORE_GAMES } from '../core/balance.ts';
import { GAME_KINDS, gameStalls, mostPlays } from '../core/games.ts';
import { LEVELS } from '../core/levels.ts';
import { newFair } from '../core/offseason.ts';
import { runFair } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import type { BalanceSwitch, DayResult, FairState, Level, SeasonResult, StallBooks, StartKind } from '../core/types.ts';
import { TUNABLES as T } from '../tunables.ts';
import { fingerprint, sameFingerprint } from './fingerprint.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { seeds } from './stats.ts';

export const WITH_GAMES: readonly BalanceSwitch[] = [...RULES_BEFORE_GAMES, GAMES_RULE];
interface Part { tables: Table[]; metrics: Record<string, number> }
export const PLACES: [StartKind, string, string][] = [['rundown', 'rd', 'the run-down fair'], ['today', 'td', "today's fair"]];
const HOURS = T.calendar.hours, KINDS = T.games.kinds, tens = (x: number) => Math.round(x / 10) * 10 + 0, fix = (x: number, d = 1) => +x.toFixed(d) + 0, pc = (x: number, d = 1) => fix(100 * x, d);
const fair = (seed: number, start: StartKind, level: Level = 'standard', rules = WITH_GAMES): FairState => newFair(seed, start, undefined, undefined, undefined, rules, level);
const LINES = ['plays', 'sales', 'prizes', 'crew', 'fairShare', 'keeps'] as const;

/** 109 and 110. The kinds of stall, and how many a carnival brings. */
function stallsLab(): Part {
  const contracts = T.rides.contracts.map((c) => ({ c, list: gameStalls({ rides: Array(c.rides) }) }));
  return { metrics: {}, tables: [
    { id: '109_game_kinds', title: 'The kinds of game stall', columns: ['kind', 'a play $', 'at once', 'minutes a round', 'most plays an hour', 'prizes, % of sales', 'crew', 'pull: families', 'adults', 'seniors', 'teens'], rows: GAME_KINDS.map((k) => { const x = KINDS[k]; return [k, x.price, x.places, x.minutes, fix(mostPlays(k)), pc(x.prizes, 0), x.crew, ...x.pull]; }), note: "Every number is a design choice, overseer's proposal of December 30, but for those that Addendum 15 set anew. Table 117 has them side by side." },
    { id: '110_game_stalls', title: 'The stalls each carnival brings, by ride area', columns: ['carnival', 'rides', 'stalls', ...T.games.areas.map((a) => a.id)], rows: contracts.map(({ c, list }) => [c.name, c.rides, list.length, ...T.games.areas.map((a) => list.filter((x) => x.area === a.id).map((x) => x.kind).join(', '))]), note: "The run-down fair opens with the budget carnival and today's fair with the major one." },
  ] };
}

/** 111 to 114. A first season of the balanced manager, stall by stall and hour by hour. */
function sizeLab(n: number): Part {
  const M: Record<string, number> = { gm_seeds: n }, sizes: Cell[][] = [], kinds: Cell[][] = [], stalls: Cell[][] = [], hours: Cell[][] = [];
  for (const [start, place, name] of PLACES) {
    const list = gameStalls(fair(1, start)), zero = () => ({ plays: 0, sales: 0, prizes: 0, crew: 0, fairShare: 0, keeps: 0, lost: 0, openHours: 0, fullHours: 0 }), at = list.map(zero);
    const byHour = Array.from({ length: HOURS }, () => ({ plays: 0, full: 0 })), byDay = Array<number>(T.calendar.seasonDays).fill(0); let share = 0, guests = 0, low = Infinity, high = -Infinity;
    for (const k of seeds(n)) {
      const s = fair(k, start), r = simulateSeason(s, BOTS.balanced.policy(s, null)), g = r.revenue.games!;
      share += g / n; guests += r.visitors / n; low = Math.min(low, g); high = Math.max(high, g);
      r.games!.forEach((x, i) => { for (const f of Object.keys(at[i]!) as (keyof StallBooks | 'lost' | 'openHours' | 'fullHours')[]) at[i]![f] += x[f] / n; });
      for (const d of r.days) for (const x of d.games!) { byDay[d.day]! += x.sales / n; x.byHour.plays.forEach((p, h) => { byHour[h]!.plays += p / n; if (x.byHour.state[h] === 'full') byHour[h]!.full += 1 / n; }); }
    }
    const all = (f: keyof StallBooks) => at.reduce((a, x) => a + x[f], 0), sales = all('sales'), full = at.map((x) => x.fullHours / x.openHours), rank = [...at.keys()].sort((a, b) => at[b]!.sales - at[a]!.sales);
    Object.assign(M, { [`gm_${place}_share`]: share, [`gm_${place}_top`]: at[rank[0]!]!.sales / sales, [`gm_${place}_top_at`]: rank[0]!, [`gm_${place}_full`]: Math.max(...full), [`gm_${place}_full_at`]: full.indexOf(Math.max(...full)) });
    sizes.push([name, list.length, Math.round(all('plays')), tens(sales), tens(all('prizes')), tens(all('crew')), tens(share), tens(low), tens(high), tens(all('keeps')), fix((100 * all('plays')) / guests), fix(sales / guests, 2)]);
    for (const kind of GAME_KINDS) {
      const mine = at.filter((_, i) => list[i]!.kind === kind), of = (f: keyof StallBooks | 'openHours' | 'fullHours') => mine.reduce((a, x) => a + x[f], 0);
      if (mine.length > 0) kinds.push([name, kind, mine.length, Math.round(of('plays')), tens(of('sales')), pc(of('sales') / sales), tens(of('prizes')), tens(of('crew')), tens(of('fairShare')), tens(of('keeps')), pc(of('fullHours') / of('openHours'))]);
    }
    for (const i of rank) { const x = at[i]!; stalls.push([name, list[i]!.id, list[i]!.kind, Math.round(x.plays), tens(x.sales), pc(x.sales / sales), tens(x.fairShare), tens(x.keeps), Math.round(x.lost), fix(x.openHours), fix(x.fullHours)]); }
    byHour.forEach((x, h) => hours.push([name, `${h + T.calendar.firstHour}:00`, Math.round(x.plays / byDay.length), fix(x.full)]));
  }
  return { metrics: M, tables: [
    { id: '111_games_season', title: 'All game stalls of a fair in its first season', columns: ['fair', 'stalls', 'plays', 'sales $', 'prizes $', 'crews $', "the fair's share $", 'lowest', 'highest', 'the carnival keeps $', 'plays for every 100 guests', 'sales a guest $'], rows: sizes, note: `The balanced manager on standard, the mean of ${n} seeds. Lowest and highest are the fair's share in single seasons.` },
    { id: '112_games_by_kind', title: 'A first season by kind of stall', columns: ['fair', 'kind', 'stalls', 'plays', 'sales $', '% of all sales', 'prizes $', 'crews $', "the fair's share $", 'the carnival keeps $', 'open hours it was full %'], rows: kinds },
    { id: '113_games_by_stall', title: 'A first season by stall, the busiest first', columns: ['fair', 'stall', 'kind', 'plays', 'sales $', '% of all sales', "the fair's share $", 'the carnival keeps $', 'plays lost', 'open hours', 'full hours'], rows: stalls },
    { id: '114_games_by_hour', title: 'The stalls by the hour in a first season', columns: ['fair', 'hour', 'plays on an average day, all stalls', 'full stall-hours in the season'], rows: hours },
  ] };
}

/** A season without what the stalls add to it: their books, their line, and the four totals that hold it. */
export function withoutGames(r: SeasonResult): string {
  const { games: _, totalRevenue, net, revenue, days, ...rest } = r, { games: line, ...lines } = revenue;
  void line; void totalRevenue; void net;
  return JSON.stringify({ ...rest, revenue: lines, days: days.map(({ games, contribution, ...d }) => { void games; void contribution; return d; }) });
}
/** The same season without what a closing show called off may change: on the days named, the show itself, its cost, the complaints about its noise and the score, and the totals of those. */
function withoutShow(r: SeasonResult, days: ReadonlySet<number>): string {
  const { satisfaction: _, totalCost: __, costs: { show: ___, ...costs }, ...rest } = r;
  return withoutGames({ ...rest, costs, days: r.days.map((d) => {
    if (!days.has(d.day)) return d;
    const { show: a, showCost: b, complaints: c, satisfaction: e, satisfactionLines: { complaints: f, show: g, ...lines }, ...day } = d; void a; void b; void c; void e; void f; void g;
    return { ...day, satisfactionLines: lines };
  }) } as unknown as SeasonResult);
}
/** Days with a show whose crowd was sent home before the show's hour. */
export const sentHome = (days: readonly DayResult[]): number[] => days.filter((d) => d.show !== 'none' && d.weather !== 'rain' && d.weather !== 'storm' && d.incidents.some((i) => i.kind === 'panic' && i.hour < T.show.hour)).map((d) => d.day);
/** How a season with the rule differs from the same one without it: not at all but for the stalls, by a show called off as well, or by something else. */
export function difference(on: SeasonResult, off: SeasonResult): 'none' | 'show' | 'other' {
  const share = on.revenue.games!, cent = 0.005, home = sentHome(on.days), called = new Set(home);
  const money = on.days.every((d, i) => called.has(i) || Math.abs(d.contribution - off.days[i]!.contribution - d.games!.reduce((a, x) => a + x.fairShare, 0)) < cent)
    && Math.abs(on.totalRevenue - off.totalRevenue - share) < cent && Math.abs(on.net - off.net - share - (off.costs.show - on.costs.show)) < cent;
  if (money && withoutGames(on) === withoutGames(off)) return 'none';
  return money && home.length > 0 && withoutShow(on, called) === withoutShow(off, called) ? 'show' : 'other';
}
/** The largest gap in the books of a season: each stall's lines against its sales, its hours against its day, its days against its season, and all stalls against the fair's line. */
export function gap(r: SeasonResult): number {
  let most = Math.abs(r.games!.reduce((a, x) => a + x.fairShare, 0) - r.revenue.games!); const see = (x: number) => { most = Math.max(most, Math.abs(x)); };
  r.games!.forEach((x, i) => {
    see(x.sales - x.prizes - x.crew - x.fairShare - x.keeps); see(x.sales - x.plays * KINDS[x.kind].price); for (const f of LINES) see(x[f] - r.days.reduce((a, d) => a + d.games![i]![f], 0));
    for (const d of r.days) { const g = d.games![i]!; see(g.sales - g.prizes - g.crew - g.fairShare - g.keeps); see(g.plays - g.byHour.plays.reduce((a, p) => a + p, 0)); }
  });
  return most;
}

/** Three seasons of each manager on five seeds without the rule, as the code played them on December 31, 2026, before the rule was written. */
export const BEFORE: Readonly<Record<string, number>> = {
  'rundown easy baseline': -12.416152946327404,
  'rundown easy cautious': -387.1947307626145,
  'rundown easy balanced': 1074.0663468930354,
  'rundown easy greedy': -507.57740455182864,
  'rundown easy no_security': 2049.549376630858,
  'rundown standard baseline': -253.32908080245224,
  'rundown standard cautious': 123.44744654812031,
  'rundown standard balanced': -1249.872721747416,
  'rundown standard greedy': -918.9005805899081,
  'rundown standard no_security': -466.27050105353214,
  'rundown hard baseline': -1614.2935034732675,
  'rundown hard cautious': 2665.018770770785,
  'rundown hard balanced': -308.78557522773133,
  'rundown hard greedy': 487.74100487242106,
  'rundown hard no_security': 1573.5849640530646,
  'today easy baseline': -1583.4096308959863,
  'today easy cautious': 335.65180491918863,
  'today easy balanced': -4703.006110580748,
  'today easy greedy': -2822.0503279687755,
  'today easy no_security': 2375.190420244083,
  'today standard baseline': 2037.6555613062235,
  'today standard cautious': -2876.1366577923927,
  'today standard balanced': 1624.6195456014561,
  'today standard greedy': 604.2311951350362,
  'today standard no_security': -2139.7231014045124,
  'today hard baseline': -1273.8502202011712,
  'today hard cautious': -2070.9928997792867,
  'today hard balanced': -832.2938917332418,
  'today hard greedy': 1392.4938887719982,
  'today hard no_security': 1299.747185062081,
};
export function printOf(start: StartKind, level: Level, who: keyof typeof BOTS): number {
  return fingerprint(seeds(5).map((k) => runFair(k, BOTS[who]!, 3, fair(k, start, level, RULES_BEFORE_GAMES))));
}

/** The checks on the books and on what may not move, for every manager on every level at both fairs. */
function stillLab(n: number): Part {
  const M: Record<string, number> = { gs_gap: 0, gs_seasons: 0, gs_first: 0, gs_same: 0, gs_show: 0, gs_other: 0, gs_prints: 0, gs_moved: 0, gs_sent: 0, gs_up: 0, gs_kept: 0 }, rows: Cell[][] = [];
  for (const [start, , name] of PLACES) for (const level of LEVELS) for (const [who, bot] of Object.entries(BOTS)) {
    const was = { ...M };
    M.gs_prints!++; if (!sameFingerprint(printOf(start, level, who as keyof typeof BOTS), BEFORE[`${start} ${level} ${who}`]!)) M.gs_moved!++;
    for (const k of seeds(n)) {
      const s = fair(k, start, level), on = simulateSeason(s, bot.policy(s, null)), old = fair(k, start, level, RULES_BEFORE_GAMES), off = simulateSeason(old, bot.policy(old, null)), how = difference(on, off);
      M.gs_first!++; M[how === 'none' ? 'gs_same' : how === 'show' ? 'gs_show' : 'gs_other']!++;
      for (const d of sentHome(on.days)) { M.gs_sent!++; if (on.days[d]!.show === 'on') M.gs_up!++; if (off.days[d]!.show === 'on') M.gs_kept!++; }
    }
    // Six seasons, so that the carnival grows and shrinks.
    for (const k of seeds(Math.min(n, 10))) for (const y of runFair(k, bot, 6, fair(k, start, level)).years) { M.gs_seasons!++; M.gs_gap = Math.max(M.gs_gap!, gap(y.season)); }
    const more = (f: string) => M[f]! - was[f]!; if (more('gs_sent') > 0) rows.push([name, level, who.replace('_', ' '), more('gs_first'), more('gs_show'), more('gs_sent'), more('gs_kept'), more('gs_up')]);
  }
  return { metrics: M, tables: [{ id: '115_called_off_shows', title: 'Evenings with a closing show booked whose crowd was sent home before it', columns: ['fair', 'level', 'manager', 'first seasons', 'of them with such an evening', 'such evenings', 'counted as gone up without the rule', 'with it'], rows, note: 'Managers and levels with none are left out.' }] };
}

/** Everything of Addendum 14 but the older goals, which are measured again by a runner of their own, `addendum14.ts`. */
export function runGamesLab(n: number): Lab {
  const parts = [stallsLab(), sizeLab(n), stillLab(Math.min(n, 100))];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
