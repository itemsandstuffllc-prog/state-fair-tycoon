/** Experiments 117 to 125 from Addendum 15: stalls that get full, and that differ by where they stand. No file access. Table 118, how the foot traffic follows from the map, and table 126, the older goals again, come from the runner of the addendum. */
import { BOTS } from '../bots.ts';
import { GAME_KINDS, gameStalls, mostPlays } from '../core/games.ts';
import { LEVELS } from '../core/levels.ts';
import { newFair } from '../core/offseason.ts';
import { runFair } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import type { GameKind, Level, SeasonResult, StallDay, StallSeason, StartKind } from '../core/types.ts';
import { TUNABLES as T } from '../tunables.ts';
import { BEFORE, PLACES, WITH_GAMES, gap, printOf, withoutGames } from './games.ts';
import { fingerprint, sameFingerprint } from './fingerprint.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { seeds } from './stats.ts';

interface Part { tables: Table[]; metrics: Record<string, number> }
const HOURS = T.calendar.hours, KINDS = T.games.kinds, fix = (x: number, d = 1) => +x.toFixed(d) + 0, pc = (x: number, d = 1) => fix(100 * x, d), tens = (x: number) => Math.round(x / 10) * 10 + 0, clock = (h: number) => `${h + T.calendar.firstHour}:00`;
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** Day 1 is a Wednesday, so these are the two Saturdays and the one Tuesday. Hours count from 9:00: the evening asked about is 18:00 to 22:00, and the morning is before noon. */
export const SATURDAYS = [3, 10], TUESDAY = 6, EVENING = [9, 10, 11, 12], MORNING = [0, 1, 2];
export const fullAt = (d: readonly StallDay[], h: number): number => d.filter((x) => x.byHour.state[h] === 'full').length;
/** How many stalls were full in at least two hours of the evening. */
export const fullTwice = (d: readonly StallDay[]): number => d.filter((x) => EVENING.filter((h) => x.byHour.state[h] === 'full').length >= 2).length;
/** Plays wanted at a stall by the guests who came to it first. */
export const wanted = (x: Pick<StallSeason, 'plays' | 'lost' | 'wentOn' | 'cameOver'>): number => x.plays + x.lost + x.wentOn - x.cameOver;

/** What Addendum 14 measured of each fair and stall, 1,000 seeds, before this addendum. From its tables 111 and 113 as they were on December 31, 2026: plays, sales, the fair's share and full hours in the season. */
export const WAS: Readonly<Record<string, readonly [plays: number, sales: number, share: number, full: number]>> = {
  rd: [9548, 39420, 13800, 0], td: [33814, 141120, 49390, 17.4],
  'rd midway-main-1': [1668, 8340, 2920, 0], 'rd midway-main-2': [1572, 7860, 2750, 0], 'rd midway-main-3': [1432, 7160, 2510, 0], 'rd midway-small-1': [1354, 5420, 1900, 0], 'rd little-acorn-land-1': [1797, 7190, 2520, 0], 'rd little-acorn-land-2': [1724, 3450, 1210, 0],
  'td midway-main-1': [2965, 14820, 5190, 0], 'td midway-main-2': [2792, 13960, 4890, 0], 'td midway-main-3': [2391, 11950, 4180, 17.4], 'td midway-main-4': [2783, 13910, 4870, 0], 'td midway-main-5': [1328, 5310, 1860, 0], 'td midway-main-6': [2851, 5700, 2000, 0],
  'td midway-small-1': [2409, 9640, 3370, 0], 'td midway-small-2': [2792, 13960, 4890, 0], 'td midway-small-3': [1640, 8200, 2870, 0],
  'td little-acorn-land-1': [3163, 12650, 4430, 0], 'td little-acorn-land-2': [3029, 6060, 2120, 0], 'td little-acorn-land-3': [2263, 11320, 3960, 0], 'td little-acorn-land-4': [3407, 13630, 4770, 0],
};
/** The kinds before this addendum: places, minutes and pull. */
const KINDS_WERE: Readonly<Record<GameKind, readonly [places: number, minutes: number, pull: string]>> = {
  'water-race': [10, 4, '1.3, 0.9, 0.6, 1.2'], balloons: [4, 2, '0.8, 1.1, 0.7, 1.2'], bottles: [3, 5, '0.6, 1.1, 0.6, 1.1'], 'three-games': [6, 3, '0.9, 1, 0.8, 1.2'],
  'duck-pond': [8, 3, '1.6, 0.2, 0.7, 0.1'], 'star-toss': [6, 1.5, '1, 1, 1, 1.2'], 'pony-dash': [7, 4, '1.4, 0.7, 0.9, 0.8'], 'prize-patch': [4, 1.5, '1, 0.5, 0.9, 0.5'],
};

/** First seasons of the balanced manager on standard: how full the stalls are and when, the two of a kind, and the sizes. */
function fullLab(n: number): Part {
  const M: Record<string, number> = { sf_seeds: n }, totals: Cell[][] = [], stalls: Cell[][] = [], kinds: Cell[][] = [], when: Cell[][] = [], twins: Cell[][] = [], order: Cell[][] = [], sales: Cell[][] = [];
  for (const [start, p, name] of PLACES) {
    const list = gameStalls(newFair(1, start)), keys = ['plays', 'sales', 'fairShare', 'keeps', 'lost', 'wentOn', 'cameOver', 'openHours', 'fullHours'] as const, at = list.map(() => Object.fromEntries(keys.map((k) => [k, 0])) as Record<(typeof keys)[number], number>);
    const satHour = Array<number>(HOURS).fill(0), tueHour = Array<number>(HOURS).fill(0), tueMost = Array<number>(HOURS).fill(0), firstFull = list.map(() => Array<number>(HOURS).fill(0));
    let guests = 0, low = Infinity, high = -Infinity, sats = 0, satStalls = 0, satHalf = 0, tues = 0, tueOver = 0, dry = 0, dryStalls = 0, dryHalf = 0;
    const pairs = list.flatMap((a, i) => list.flatMap((b, j) => (i !== j && a.kind === b.kind && a.zone === b.zone && a.traffic > b.traffic ? [{ i, j, more: [] as number[] }] : [])));
    for (const k of seeds(n)) {
      const s = newFair(k, start, undefined, undefined, undefined, WITH_GAMES), r = simulateSeason(s, BOTS.balanced.policy(s, null)), games = r.games!;
      guests += r.visitors / n; low = Math.min(low, r.revenue.games!); high = Math.max(high, r.revenue.games!); games.forEach((x, i) => { for (const f of keys) at[i]![f] += x[f] / n; });
      for (const q of pairs) q.more.push(games[q.i]!.sales / games[q.j]!.sales - 1);
      for (const d of SATURDAYS) {
        const day = r.days[d]!, c = fullTwice(day.games!), half = c >= list.length / 2, wet = day.weather === 'rain' || day.weather === 'storm'; sats++; satStalls += c; if (half) satHalf++; if (!wet) { dry++; dryStalls += c; if (half) dryHalf++; }
        satHour.forEach((_, h) => { satHour[h]! += fullAt(day.games!, h) / (n * SATURDAYS.length); });
        if (!wet) day.games!.forEach((x, i) => { const h = x.byHour.state.indexOf('full'); if (h >= 0) firstFull[i]![h]!++; });
      }
      const tue = r.days[TUESDAY]!.games!; tues++; if (MORNING.some((h) => fullAt(tue, h) > 1)) tueOver++; tueHour.forEach((_, h) => { const c = fullAt(tue, h); tueHour[h]! += c / n; tueMost[h] = Math.max(tueMost[h]!, c); });
    }
    const all = (f: (typeof keys)[number]) => total(at.map((x) => x[f])), full = at.map((x) => x.fullHours / x.openHours), top = at.map((x) => x.sales / all('sales')), was = WAS[p]!;
    Object.assign(M, { [`sf_${p}_share`]: all('fairShare'), [`sf_${p}_full`]: all('fullHours') / all('openHours'), [`sf_${p}_full_most`]: Math.max(...full), [`sf_${p}_full_most_at`]: full.indexOf(Math.max(...full)), [`sf_${p}_full_least`]: Math.min(...full), [`sf_${p}_full_least_at`]: full.indexOf(Math.min(...full)), [`sf_${p}_top`]: Math.max(...top) });
    Object.assign(M, { [`sf_${p}_sat`]: satStalls / sats, [`sf_${p}_sat_half`]: satHalf / sats, [`sf_${p}_dry`]: dryStalls / dry, [`sf_${p}_dry_half`]: dryHalf / dry, [`sf_${p}_tue_most`]: Math.max(...MORNING.map((h) => tueMost[h]!)), [`sf_${p}_tue_over`]: tueOver, [`sf_${p}_stalls`]: list.length });
    const side = (what: string, before: number, now: number, d = 0): void => { totals.push([name, what, fix(before, d), fix(now, d)]); };
    side('plays', was[0], all('plays')); side('sales $', was[1], tens(all('sales'))); side("the fair's share $", was[2], tens(all('fairShare'))); side('hours a stall was full, all stalls', was[3], all('fullHours'), 1); side('% of open hours', (100 * was[3]) / all('openHours'), 100 * M[`sf_${p}_full`]!, 1); side('plays for every 100 guests', (100 * was[0]) / guests, (100 * all('plays')) / guests, 1);
    totals.push([name, 'lowest and highest share in one season $', p === 'rd' ? '4830 to 17300' : '17300 to 61470', `${tens(low)} to ${tens(high)}`]);
    list.forEach((s, i) => {
      const x = at[i]!, old = WAS[`${p} ${s.id}`]!; stalls.push([name, s.id, s.kind, s.traffic, Math.round(wanted(x)), Math.round(x.plays), Math.round(x.cameOver), Math.round(x.wentOn), Math.round(x.lost), pc(full[i]!)]);
      sales.push([name, s.id, s.kind, old[1], tens(x.sales), old[2], tens(x.fairShare), pc(top[i]!), tens(x.keeps)]);
    });
    for (const kind of GAME_KINDS) {
      const mine = [...list.keys()].filter((i) => list[i]!.kind === kind), of = (f: (typeof keys)[number]) => total(mine.map((i) => at[i]![f])), first = firstFull.filter((_, i) => mine.includes(i)).reduce((a, r) => a.map((x, h) => x + r[h]!), Array<number>(HOURS).fill(0)), seen = total(first);
      let half = 0, h = -1; while (seen > 0 && half < seen / 2) half += first[++h]!;
      if (mine.length > 0) { M[`sf_${p}_${kind}`] = of('fullHours') / of('openHours'); kinds.push([name, kind, mine.length, fix(mostPlays(kind)), pc(of('fullHours') / of('openHours')), pc(of('lost') / total(mine.map((i) => wanted(at[i]!)))), pc(seen / (mine.length * dry)), h < 0 ? 'never' : clock(h)]); }
    }
    for (let h = 0; h < HOURS; h++) when.push([name, clock(h), fix(satHour[h]!), fix(tueHour[h]!), tueMost[h]!]);
    for (const { i, j, more } of pairs) {
      const by = [...more].sort((a, b) => a - b), inside = more.filter((x) => x >= 0.1 && x <= 0.6).length / n; Object.assign(M, { [`sf_${p}_twin_in`]: Math.min(M[`sf_${p}_twin_in`] ?? 1, inside), [`sf_${p}_twin_mean`]: total(more) / n, [`sf_${p}_twin_low`]: by[0]!, [`sf_${p}_twin_high`]: by.at(-1)!, [`sf_${p}_twin_pairs`]: pairs.length });
      twins.push([name, list[i]!.kind, `${list[i]!.id} (${list[i]!.traffic})`, `${list[j]!.id} (${list[j]!.traffic})`, tens(at[i]!.sales), tens(at[j]!.sales), pc(total(more) / n), pc(by[0]!), pc(by.at(-1)!), pc(inside)]);
    }
    // Two of a kind anywhere at the fair.
    list.forEach((a, i) => list.forEach((b, j) => { if (a.kind === b.kind && a.traffic > b.traffic) { M[`sf_${p}_order_of`] = (M[`sf_${p}_order_of`] ?? 0) + 1; if (wanted(at[i]!) > wanted(at[j]!)) M[`sf_${p}_order`] = (M[`sf_${p}_order`] ?? 0) + 1; order.push([a.kind, a.id, a.traffic, Math.round(wanted(at[i]!)), b.id, b.traffic, Math.round(wanted(at[j]!)), a.zone === b.zone ? 'yes' : 'no']); } }));
  }
  const numbers = GAME_KINDS.map((k): Cell[] => { const [places, minutes, pull] = KINDS_WERE[k], x = KINDS[k]; return [k, places, x.places, minutes, x.minutes, fix((places * 60) / minutes), fix(mostPlays(k)), pull, x.pull.join(', ')]; });
  return { metrics: M, tables: [
    { id: '117_stall_numbers', title: 'The kinds of stall, before and now', columns: ['kind', 'at once before', 'now', 'minutes a round before', 'now', 'most plays an hour before', 'now', 'pull before: families, adults, seniors, teens', 'now'], rows: numbers, note: 'Prices, prizes and crews are as they were.' },
    { id: '119_stalls_before_and_now', title: 'All stalls of a fair in its first season, before and now', columns: ['fair', 'what', 'Addendum 14', 'now'], rows: totals, note: `The balanced manager on standard, the mean of ${n} seeds. Before is what Addendum 14 measured on 1,000.` },
    { id: '120_full_by_kind', title: 'How each kind fills', columns: ['fair', 'kind', 'stalls', 'most plays an hour', 'open hours it was full %', 'plays wanted there that were lost %', 'dry Saturdays on which it was full at all %', 'the hour at which it was first full on half of those'], rows: kinds },
    { id: '121_full_by_stall', title: 'Every stall: who came, who played and who was turned away', columns: ['fair', 'stall', 'kind', 'foot traffic', 'plays wanted there', 'plays', 'of them by guests who found another stall full', 'wanted there and played at another stall', 'lost', 'open hours it was full %'], rows: stalls, note: 'Plays wanted there = plays - those by guests from another stall + those played elsewhere + lost.' },
    { id: '122_full_by_hour', title: 'When the stalls are full', columns: ['fair', 'hour', 'full stalls on a Saturday, mean', 'full stalls on the Tuesday, mean', 'most on any Tuesday'], rows: when, note: "Whatever the weather. Today's fair has 13 stalls and the run-down fair 6." },
    { id: '123_twins', title: 'Two stalls of the same game in one zone', columns: ['fair', 'kind', 'more foot traffic', 'less', 'sales $', 'sales $ of the other', 'more, mean %', 'least in a season %', 'most %', 'seasons from 10% to 60% %'], rows: twins, note: 'The run-down fair has no two of a kind in one zone.' },
    { id: '124_foot_traffic_order', title: 'Two stalls of a kind anywhere at the fair: foot traffic and plays wanted', columns: ['kind', 'stall', 'foot traffic', 'plays wanted', 'the other', 'foot traffic', 'plays wanted', 'the same zone'], rows: order },
    { id: '125_sales_before_and_now', title: 'Sales of every stall, before and now', columns: ['fair', 'stall', 'kind', 'sales $ before', 'now', "the fair's share $ before", 'now', '% of all sales now', 'the carnival keeps $ now'], rows: sales },
  ] };
}

/** First seasons with the stalls on of each manager on twenty seeds, less what the stalls add, as the code played them on December 31, 2026, before this addendum. */
export const FIRSTS: Readonly<Record<string, number>> = {
  'rundown easy baseline': -1228.1568729518276,
  'rundown easy cautious': 2139.1523023402374,
  'rundown easy balanced': 267.857981849391,
  'rundown easy greedy': -2627.4906311306827,
  'rundown easy no_security': -1927.7916312577006,
  'rundown standard baseline': -871.0722714445455,
  'rundown standard cautious': 416.2546252389486,
  'rundown standard balanced': -482.5785323320057,
  'rundown standard greedy': 2072.545774013483,
  'rundown standard no_security': -2087.637353102839,
  'rundown hard baseline': -743.9923253905988,
  'rundown hard cautious': -249.85760004540091,
  'rundown hard balanced': 48.24931195336645,
  'rundown hard greedy': 1238.766453359868,
  'rundown hard no_security': 759.209291947701,
  'today easy baseline': 137.16260787520426,
  'today easy cautious': 310.7914162137879,
  'today easy balanced': -464.91079986644655,
  'today easy greedy': 290.1889362452382,
  'today easy no_security': 1304.9865240728343,
  'today standard baseline': -1019.6097163663668,
  'today standard cautious': -2290.375461257355,
  'today standard balanced': -980.3604143267002,
  'today standard greedy': -973.7537160969523,
  'today standard no_security': -530.7691312501123,
  'today hard baseline': 1654.9873930250083,
  'today hard cautious': -168.16013055041816,
  'today hard balanced': 1311.570821069071,
  'today hard greedy': 4520.0575407545975,
  'today hard no_security': 5147.01738885488,
};
export function firstsOf(start: StartKind, level: Level, who: keyof typeof BOTS): number {
  return fingerprint(seeds(20).map((k): unknown => { const s = newFair(k, start, undefined, undefined, undefined, WITH_GAMES, level); return JSON.parse(withoutGames(simulateSeason(s, BOTS[who]!.policy(s, null)))); }));
}
/** The largest gap in what this addendum added to the books: every play that went on has to arrive, at a stall of the same zone, by the hour, the day and the season. */
export function wentGap(r: SeasonResult): number {
  let most = 0; const see = (x: number) => { most = Math.max(most, Math.abs(x)); }, zones = new Set(r.games!.map((x) => x.zone));
  r.games!.forEach((x, i) => { for (const f of ['lost', 'wentOn', 'cameOver'] as const) { see(x[f] - total(r.days.map((d) => d.games![i]![f]))); for (const d of r.days) see(d.games![i]![f] - total(d.games![i]!.byHour[f])); } });
  for (const d of r.days) for (const z of zones) for (let h = 0; h < HOURS; h++) { const here = d.games!.filter((x) => x.zone === z); see(total(here.map((x) => x.byHour.wentOn[h]!)) - total(here.map((x) => x.byHour.cameOver[h]!))); }
  return most;
}

/** The books again, and what may not move, for every manager on every level at both fairs. */
function sameLab(n: number): Part {
  const M: Record<string, number> = { sb_gap: 0, sb_went: 0, sb_seasons: 0, sb_prints: 0, sb_firsts: 0, sb_moved: 0 };
  for (const [start] of PLACES) for (const level of LEVELS) for (const [who, bot] of Object.entries(BOTS)) {
    const key = `${start} ${level} ${who}`; M.sb_prints!++; if (!sameFingerprint(printOf(start, level, who as keyof typeof BOTS), BEFORE[key]!)) M.sb_moved!++; if (!sameFingerprint(firstsOf(start, level, who as keyof typeof BOTS), FIRSTS[key]!)) M.sb_firsts!++;
    for (const k of seeds(Math.min(n, 10))) for (const y of runFair(k, bot, 6, newFair(k, start, undefined, undefined, undefined, WITH_GAMES, level)).years) { M.sb_seasons!++; M.sb_gap = Math.max(M.sb_gap!, gap(y.season)); M.sb_went = Math.max(M.sb_went!, wentGap(y.season)); }
  }
  return { metrics: M, tables: [] };
}

/** Everything of Addendum 15 but the foot traffic taken from the map and the older goals, which its runner, `addendum15.ts`, adds. */
export function runStallsLab(n: number): Lab {
  const parts = [fullLab(n), sameLab(n)];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
