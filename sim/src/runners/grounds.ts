/** Experiments 46 to 54 from Addendum 6: restrooms, chairlift crews, the butter display, the dairy counter and shade. No file access. */
import { BOTS, THEME_BOTS } from '../bots.ts';
import { makeContext } from '../core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay, simulateDay } from '../core/day.ts';
import type { DayState } from '../core/day.ts';
import { isDealDay } from '../core/events.ts';
import { newFair } from '../core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../core/policy.ts';
import { accessibleUnits, closedRestrooms, portableRent } from '../core/restrooms.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { foodMarkets } from '../core/vendors.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { DayResult, FairState, GroundsPart, Policy, SeasonResult, Weather, Works } from '../core/types.ts';
import { compareFields } from './hours.ts';
import { SATURDAY, TUESDAY, avg, fiveYear, foodOf, runDay, slim, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';

type Change = (s: FairState) => void;
const pc = (x: number, d = 1) => +(100 * x).toFixed(d) + 0;
const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const HOUR = (h: number) => `${((h + 8) % 12) + 1}:00 ${h < 3 ? 'am' : 'pm'}`;

/** The `today` fair with every system on, Addendum 6 included, or only some of its parts. */
export const fullToday = (seed: number, change: Change = () => {}, parts: boolean | readonly GroundsPart[] = true): FairState => { const s = newFair(seed, 'today', true, true, parts); change(s); return s; };
const play = (n: number, p: Policy, day: number, w: Weather, make: (s: number) => FairState = fullToday): DayResult[] => seeds(n).map((s) => runDay(s, p, makeContext(s, 1, day, w), make(s)));
const small = (f: (p: Policy) => void = () => {}): Policy => { const p = defaultPolicy('rundown'); f(p); return p; };

/** Longest wait of a day in each zone, averaged over days. */
export const zoneWaits = (ds: DayResult[]): number[] => T.zones.names.map((_, z) => avg(ds, (d) => Math.max(...d.grounds!.restrooms!.waits[z]!)));
const lines = (ds: DayResult[]) => -avg(ds, (d) => d.satisfactionLines.restroomLines!);
const state = (ds: DayResult[]) => -avg(ds, (d) => d.satisfactionLines.restroomCondition!);

interface Part { tables: Table[]; metrics: Record<string, number> }

/** 46 to 48. */
export function restroomLab(n: number): Part {
  const tables: Table[] = [], M: Record<string, number> = {}, m = Math.min(n, 400), few = Math.min(n, 300);
  {
    const rows: Cell[][] = [], hours: Cell[][] = [];
    for (const [label, key, day, w] of [['Normal Tuesday', 'tue', TUESDAY, 'normal'], ['Fine Saturday', 'sat', SATURDAY, 'fine']] as const) {
      const ds = play(m, defaultPolicy(), day, w), waits = zoneWaits(ds);
      M[`wc_${key}_longest`] = Math.max(...waits); M[`wc_${key}_zone`] = waits.indexOf(Math.max(...waits)); M[`wc_${key}_lines`] = lines(ds); M[`wc_${key}_state`] = state(ds);
      T.zones.names.forEach((name, z) => {
        const byHour = Array.from({ length: T.calendar.hours }, (_, h) => avg(ds, (d) => d.grounds!.restrooms!.waits[z]![h]!));
        rows.push([label, name, fullToday(1).restrooms.open[z]!, fix(waits[z]!, 1), HOUR(byHour.indexOf(Math.max(...byHour))), fix(mean(byHour), 1), fix(-lines(ds)), fix(-state(ds)), Math.round(avg(ds, (d) => d.grounds!.restrooms!.leftEarly))]);
        hours.push([label, name, ...byHour.map((x) => fix(x, 1))]);
      });
    }
    const note = 'Every building open, no portable units, a full complement of attendants. A wait counts the walk to another zone. The two scores and the guests who went home are for the whole fair.';
    tables.push({ id: '46a_restrooms', title: 'Restroom waits by zone, today', note, columns: ['day', 'zone', 'buildings', 'longest wait, min', 'usual hour of it', 'mean wait over the day, min', 'restroom lines score', 'restroom condition score', 'guests who went home over it'], rows });
    tables.push({ id: '46b_restroom_hours', title: 'Restroom waits by zone and hour, today', note: 'Minutes, averaged over days. The longest wait in the table before is higher where it does not fall in the same hour every day.', columns: ['day', 'zone', ...Array.from({ length: T.calendar.hours }, (_, h) => HOUR(h))], rows: hours });
  }

  // 47. The run-down fair
  const units = [...T.restrooms.test.portables], none = [0, 0, 0, 0, 0, 0];
  const shut = closedRestrooms(newFair(1)), reopened: Change = (s) => { s.restrooms.open = s.restrooms.open.map((x, z) => x + shut[z]!); };
  {
    const rows: Cell[][] = [];
    const cases: [string, string, number[], Change][] = [['8 buildings closed, no portable units', 'closed', none, () => {}], ['8 closed, portable units', 'rent', units, () => {}], ['All 23 open, no portable units', 'open', none, reopened]];
    for (const [label, key, portables, change] of cases) {
      const p = small((q) => { q.portables = portables; }), ds = play(m, p, SATURDAY, 'fine', (s) => { const f = newFair(s); change(f); return f; }), waits = zoneWaits(ds);
      M[`rwc_${key}_lines`] = lines(ds); M[`rwc_${key}_state`] = state(ds); M[`rwc_${key}_longest`] = Math.max(...waits);
      const all = portables.reduce((a, b) => a + b, 0), access = portables.reduce((a, b) => a + accessibleUnits(b), 0);
      rows.push([label, all, access, Math.round(portableRent(p)), Math.round(avg(ds, (d) => d.visitors)), fix(Math.max(...waits), 1), T.zones.names[waits.indexOf(Math.max(...waits))]!, fix(-lines(ds)), fix(-state(ds)), fix(-lines(ds) - state(ds)), pc(avg(ds, (d) => d.grounds!.restrooms!.portableShare)), fix(avg(ds, (d) => d.satisfaction), 1), Math.round(avg(ds, (d) => d.grounds!.restrooms!.leftEarly))]);
    }
    tables.push({ id: '47a_rundown_restrooms', title: 'Restrooms at the run-down fair, season one, fine Saturday', note: `Portable units by zone: ${units.join(', ')} (Gate Plaza, Food Row, Midway, Kiddieland and Park, Barns and Exhibits, Concert Hall).`, columns: ['setting', 'portable units', 'of them accessible', 'rent for the season $', 'visitors', 'longest wait, min', 'where', 'restroom lines score', 'restroom condition score', 'both', 'visits to portable units %', 'satisfaction', 'guests who went home over it'], rows });

    const plan = (rent: (year: number) => boolean, works?: (s: FairState) => Works): Bot => ({ name: 'restrooms', policy: (s) => small((p) => { p.portables = rent(s.year) ? units : none; }), buy: () => [], works });
    const fives: [string, string, Bot, number][] = [
      ['Do nothing', 'nothing', plan(() => false), 0],
      ['Rent portable units every year', 'rent', plan(() => true), 0],
      ['Rent in year one, reopen all 8 in the first winter', 'repair', plan((y) => y === 1, (s) => ({ lots: 0, projects: [], reopenRestrooms: s.year === 1 ? shut : [] })), shut.reduce((a, b) => a + b, 0) * T.restrooms.repair],
      ['Reopen all 8 in the first winter, never rent', 'bare', plan(() => false, (s) => ({ lots: 0, projects: [], reopenRestrooms: s.year === 1 ? shut : [] })), shut.reduce((a, b) => a + b, 0) * T.restrooms.repair],
    ];
    const out: Cell[][] = [];
    for (const [label, key, bot, spent] of fives) {
      const rs = seeds(few).map((s) => slim(runFair(s, bot, 5, undefined, true)));
      M[`rwc_five_${key}`] = avg(rs, fiveYear) - spent;
      out.push([label, spent, Math.round(avg(rs, (r) => r.years.reduce((a, y) => a + y.season.costs.restrooms, 0))), Math.round(avg(rs, (r) => r.years[0]!.season.net)), Math.round(avg(rs, (r) => r.years[4]!.season.net)), fix(avg(rs, (r) => mean(r.years.map((y) => y.season.satisfaction))), 2), Math.round(avg(rs, (r) => r.years[4]!.season.visitors)), Math.round(M[`rwc_five_${key}`]!)]);
    }
    const growing: Cell[][] = [], fewer = Math.min(n, 200);
    for (const [label, key, works] of [['Leave the 8 closed', 'leave', false], ['Reopen all 8 in the first winter', 'reopen', true]] as const) {
      const bot: Bot = { ...BOTS.balanced, works: (s, last) => ({ ...BOTS.balanced.works!(s, last), ...(works && s.year === 1 ? { reopenRestrooms: shut } : {}) }) };
      const rs = seeds(fewer).map((s) => slim(runFair(s, bot, 8, undefined, true))), spent = works ? 8 * T.restrooms.repair : 0;
      const upTo = (y: number) => avg(rs, (r) => r.years.slice(0, y).reduce((a, l) => a + l.season.net, 0)) - spent;
      M[`grow_${key}_five`] = upTo(5); M[`grow_${key}_eight`] = upTo(8);
      growing.push([label, spent, Math.round(upTo(5)), Math.round(upTo(8)), fix(avg(rs, (r) => mean(r.years.map((l) => l.season.satisfaction)))), fix(avg(rs, (r) => r.final.reputation), 3), Math.round(avg(rs, (r) => r.years[7]!.season.visitors))]);
    }
    tables.push({ id: '47b_rent_or_repair', title: 'Renting every year against repairing in the first winter, run-down start', note: 'Default settings and no loan. The five-season net is after the repair bill.', columns: ['plan', 'repair bill $', 'attendants and rent, five seasons $', 'net yr 1', 'net yr 5', 'satisfaction, 5-yr mean', 'visitors yr 5', 'five-season net after repairs'], rows: out });
    tables.push({ id: '47c_repair_and_grow', title: 'The same repair under the balanced manager, who rebuilds the rest of the fair', note: 'Run-down start, no loan, no portable units. The nets are after the restroom repairs but, as elsewhere, before other building work.', columns: ['restrooms', 'repair bill $', 'five-season net', 'eight-season net', 'satisfaction, 8-yr mean', 'reputation after yr 8', 'visitors yr 8'], rows: growing });
  }

  // 48. Attendants
  {
    const rows: Cell[][] = [];
    for (const [label, level] of [['None', 0], ['Half', 0.5], ['Full', 1]] as const) {
      const ds = play(m, tweak((p) => { p.attendants = Array(12).fill(level); }), SATURDAY, 'fine');
      M[`attend_${level}`] = state(ds);
      rows.push([label, Math.round(level * 23 * T.restrooms.attendantsPerBuilding), Math.round(avg(ds, (d) => d.grounds!.restrooms!.attendantCost)), pc(avg(ds, (d) => d.grounds!.restrooms!.condition)), fix(-state(ds)), fix(-lines(ds)), fix(avg(ds, (d) => d.satisfaction), 1)]);
    }
    tables.push({ id: '48_attendants', title: 'Restroom attendants on a fine Saturday, today', columns: ['attendants', 'people', 'wages for the day $', 'condition met, 100 is spotless', 'restroom condition score', 'restroom lines score', 'satisfaction'], rows });
  }
  return { tables, metrics: M };
}

/** 49 and 50. */
export function chairliftLab(n: number): Part {
  const tables: Table[] = [], M: Record<string, number> = {}, m = Math.min(n, 400);
  const lift = (ds: DayResult[], f: (c: NonNullable<NonNullable<DayResult['grounds']>['chairlift']>) => number) => avg(ds, (d) => f(d.grounds!.chairlift!));
  const rows: Cell[][] = [];
  for (const [label, key, day, w] of [['Normal Tuesday', 'tue', TUESDAY, 'normal'], ['Fine Saturday', 'sat', SATURDAY, 'fine']] as const) {
    const runs = [2, 3, 4, 5].map((crew) => [crew, play(m, tweak((p) => { p.chairlift.crew = Array.from({ length: 12 }, () => [crew, crew]); }), day, w)] as const);
    const best = lift(runs[3]![1], (c) => c.sales);
    for (const [crew, ds] of runs) {
      const sales = lift(ds, (c) => c.sales);
      M[`lift_${key}_${crew}_short`] = 1 - sales / best; M[`lift_${key}_${crew}_net`] = lift(ds, (c) => c.sales - c.crewCost);
      rows.push([label, crew, Math.round(lift(ds, (c) => c.rides)), Math.round(lift(ds, (c) => c.tickets)), Math.round(sales), Math.round(lift(ds, (c) => c.lost)), pc(M[`lift_${key}_${crew}_short`]!), fix(lift(ds, (c) => Math.max(...c.waits)), 0), Math.round(lift(ds, (c) => c.crewCost)), Math.round(M[`lift_${key}_${crew}_net`]!), fix(avg(ds, (d) => d.satisfactionLines.rideQueue))]);
    }
  }
  tables.push({ id: '49_chairlift_crews', title: 'Chairlift crews', note: 'The same crew at both stations all day, at the 2026 prices. The net leaves out power and upkeep, which are in the fixed running costs already.', columns: ['day', 'crew at each station', 'rides', 'tickets sold', 'ticket sales $', 'sales lost to the line $', 'sales below a crew of 5 %', 'longest wait, min', 'crew wages $', 'net for the day $', 'ride line score, all rides'], rows });

  const prices: Cell[][] = [];
  let top = { price: 0, net: -Infinity };
  for (let price = 2; price <= 10; price++) {
    const round = price * (T.chairlift.roundTrip / T.chairlift.oneWay);
    const ds = play(m, tweak((p) => { p.chairlift.oneWay = price; p.chairlift.roundTrip = round; }), SATURDAY, 'fine'), net = lift(ds, (c) => c.sales - c.crewCost);
    if (net > top.net) top = { price, net };
    M[`lift_price_${price}`] = net;
    prices.push([`$${price}`, `$${round.toFixed(2)}`, Math.round(lift(ds, (c) => c.tickets)), Math.round(lift(ds, (c) => c.sales)), Math.round(lift(ds, (c) => c.lost)), fix(lift(ds, (c) => Math.max(...c.waits)), 0), Math.round(net)]);
  }
  M.lift_best = top.price; M.lift_bestNet = top.net;
  tables.push({ id: '50_chairlift_price', title: 'Chairlift price on a fine Saturday, full crews', note: 'The round trip stays at 1.6 times the one-way price, as in 2026.', columns: ['one way', 'round trip', 'tickets sold', 'ticket sales $', 'sales lost to the line $', 'longest wait, min', 'net for the day $'], rows: prices });
  return { tables, metrics: M };
}

/** 51. */
export function butterLab(n: number): Part {
  const M: Record<string, number> = {}, few = Math.min(n, 300), rows: Cell[][] = [];
  let kept = 0;
  for (const [label, key, fresh] of [['Never', 'never', () => false], ['Every other year', 'other', (y: number) => y % 2 === 1], ['Every year', 'every', () => true]] as [string, string, (y: number) => boolean][]) {
    // The policy made in the winter after year y is for year y + 1, and `runFair` asks for it with the state still at year y.
    const bot: Bot = { name: 'butter', policy: (s, last) => tweak((p) => { p.newButterTheme = fresh(last && last.year === s.year ? s.year + 1 : s.year); p.sponsorAssets = [...p.sponsorAssets, 'butter']; }), buy: () => [] };
    const rs = seeds(few).map((s) => slim(runFair(s, bot, 5, fullToday(s, (f) => { f.butterAge = fresh(1) ? 0 : 1; }), true)));
    const y = (i: number, f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[i]!.season));
    if (key === 'never') kept = y(0, (s) => s.visitors);
    M[`butter_${key}_five`] = avg(rs, fiveYear); M[`butter_${key}_lift`] = y(0, (s) => s.visitors) / kept - 1;
    rows.push([label, [1, 2, 3, 4, 5].filter(fresh).length, Math.round(avg(rs, (r) => r.years.reduce((a, l) => a + l.season.costs.butter, 0))), Math.round(y(0, (s) => s.visitors)), pc(M[`butter_${key}_lift`]!, 2), Math.round(avg(rs, (r) => mean(r.years.map((l) => l.season.visitors)))), fix(avg(rs, (r) => mean(r.years.map((l) => l.season.satisfaction)))), fix(avg(rs, (r) => r.years[4]!.reputation), 4), Math.round(M[`butter_${key}_five`]!)]);
  }
  // What the presenter pays, for the table's note.
  const paid = seeds(few).map((s) => runFair(s, fixedBot(tweak((p) => { p.sponsorAssets = [...p.sponsorAssets, 'butter']; })), 1, fullToday(s), true).years[0]!.next.deals.find((d) => d.asset === 'butter')?.amount ?? 0);
  M.butter_sponsor = mean(paid.filter((x) => x > 0));
  return { tables: [{ id: '51_butter', title: 'A new butter display theme: how often', note: `Five seasons, today start, no loan. "Never" opens with last year's theme. The other two open with a new one, and every other year has new themes in years 1, 3 and 5. The presenter's place is on offer in all three and brings about $${Math.round(M.butter_sponsor).toLocaleString('en-US')} a season.`, columns: ['new theme', 'new themes in five years', 'spent on the display $', 'visitors yr 1', 'visitors yr 1 against keeping it %', 'visitors, 5-yr mean', 'satisfaction, 5-yr mean', 'reputation after yr 5', 'five-season net'], rows }], metrics: M };
}

/** 52. */
export function dairyLab(n: number): Part {
  const M: Record<string, number> = {}, m = Math.min(n, 400), rows: Cell[][] = [];
  for (const [label, key, day, w] of [['Mild Tuesday', 'tue', TUESDAY, 'normal'], ['Mild Saturday', 'sat', SATURDAY, 'normal'], ['Hot Saturday', 'hot', SATURDAY, 'hot'], ['Rainy Tuesday', 'rain', TUESDAY, 'rain']] as const) {
    const run = (open: boolean, price: number) => play(m, tweak((p) => { p.dairy = { open, price }; }), day, w);
    const shut = run(false, 1), rivals = (ds: DayResult[]) => avg(ds, (d) => d.food[1]![0]!);
    for (const price of [1, 0.4]) {
      const ds = run(true, price), sales = avg(ds, (d) => d.grounds!.dairy!.sales), net = avg(ds, (d) => d.grounds!.dairy!.sales - d.grounds!.dairy!.cost) - T.ownStands.setup / 12;
      M[`dairy_${key}_${100 * price}_sales`] = sales; M[`dairy_${key}_${100 * price}_net`] = net; M[`dairy_${key}_${100 * price}_rivals`] = rivals(ds) / rivals(shut) - 1;
      rows.push([label, `${100 * price}%`, Math.round(avg(ds, (d) => d.visitors)), Math.round(sales), Math.round(sales / price / T.dealDay.itemPrice), Math.round(net), Math.round(rivals(shut)), Math.round(rivals(ds)), pc(rivals(ds) / rivals(shut) - 1), fix(avg(ds, (d) => d.satisfaction) - avg(shut, (d) => d.satisfaction)), Math.round(avg(ds, (d) => d.contribution) - avg(shut, (d) => d.contribution) - T.ownStands.setup / 12)]);
    }
  }
  return { tables: [{ id: '52_dairy', title: 'The dairy counter, today', note: `Net is after stock, labor and one twelfth of the setup cost. The last column also counts lost commission. Servings are at $${T.dealDay.itemPrice} of market-price sales each.`, columns: ['day', 'price against market', 'visitors', 'sales $', 'servings', 'net $', 'indoor drink stands sell, counter shut $', 'counter open $', 'change %', 'satisfaction', 'effect on the day $'], rows }], metrics: M };
}

/** 53 and 54. */
export function shadeLab(n: number): Part {
  const tables: Table[] = [], M: Record<string, number> = {}, m = Math.min(n, 400);
  {
    const rows: Cell[][] = [], others: GroundsPart[] = ['restrooms', 'chairlift', 'butter', 'dairy'];
    let base = 0;
    for (const [label, key, shade, cooling] of [['No relief', 'none', false, 0], ['Shade only', 'shade', true, 0], ['Cooling stations only, one a zone', 'cool', false, 1], ['Both', 'both', true, 1]] as const) {
      const ds = play(m, tweak((p) => { p.cooling = Array(6).fill(cooling); }), SATURDAY, 'hot', (s) => fullToday(s, undefined, shade ? [...others, 'shade'] : others));
      const exits = avg(ds, (d) => d.grounds!.heatExits), sh = (f: (x: NonNullable<NonNullable<DayResult['grounds']>['shade']>) => number) => avg(ds, (d) => (d.grounds!.shade ? f(d.grounds!.shade) : 0));
      if (key === 'none') base = exits;
      M[`heat_${key}`] = 1 - exits / base;
      if (key === 'shade') { M.rest_spend = sh((x) => x.restSpend); M.rest_other = sh((x) => x.otherSpend); }
      rows.push([label, Math.round(exits), pc(1 - exits / base), fix(avg(ds, (d) => d.satisfactionLines.heat)), fix(avg(ds, (d) => d.heatEvents)), fix(avg(ds, (d) => d.guestHours / d.visitors)), fix(avg(ds, (d) => (foodOf(d) + d.rides) / d.visitors)), shade ? Math.round(sh((x) => x.restHours)) : '', shade ? fix(sh((x) => x.restSpend)) : '', shade ? fix(sh((x) => x.otherSpend)) : '', Math.round(avg(ds, (d) => d.coolingCost)), Math.round(avg(ds, (d) => d.contribution))]);
    }
    tables.push({ id: '53_shade', title: 'Shade and cooling stations on a heat wave Saturday, today', note: 'Early exits are guests who left because of the heat. Spending an hour is food and rides for guests in the outdoor zones, in the hours when people rest.', columns: ['relief', 'early exits', 'fewer than with none %', 'heat score', 'heat illness events', 'stay hours', 'food and rides per head $', 'guest-hours resting in shade', 'spending an hour, resting $', 'spending an hour, others outdoors $', 'station costs $', 'day contribution $'], rows });
  }

  // 54. Trees in Food Row
  {
    const rows: Cell[][] = [], few = Math.min(n, 400), YEARS = 10, price = T.shade.trees.price;
    const run = (plant: boolean): RunResult[] => seeds(few).map((s) => slim(runFair(s, { ...fixedBot(defaultPolicy()), works: (f) => ({ lots: 0, projects: [], ...(plant && f.year === 1 ? { plantTrees: 1 } : {}) }) }, YEARS, fullToday(s), true)));
    const bare = run(false), grown = run(true);
    let total = 0;
    for (let y = 0; y < YEARS; y++) {
      const gain = avg(grown, (r) => r.years[y]!.season.net) - avg(bare, (r) => r.years[y]!.season.net), cost = y === 0 ? price : 0;
      total += gain - cost;
      M[`trees_${y + 1}`] = total;
      const added = Math.min(T.shade.trees.seasons, Math.max(0, y - 1));
      rows.push([y + 1, cost, added * T.shade.trees.places, fix(T.shade.value[1] + added * T.shade.trees.value), Math.round(gain), Math.round(total), fix(avg(grown, (r) => r.years[y]!.season.satisfaction) - avg(bare, (r) => r.years[y]!.season.satisfaction), 3), Math.round(avg(grown, (r) => r.years[y]!.season.visitors) - avg(bare, (r) => r.years[y]!.season.visitors))]);
    }
    tables.push({ id: '54_trees', title: 'Shade trees in Food Row, planted in the first winter, against none', note: 'Today start, default settings, no loan, the usual mix of weather. The trees are paid for in the winter after season one and first stand in season two, where they do nothing yet.', columns: ['season', 'price paid that winter $', 'places added', 'shade in Food Row', 'net against no trees $', 'running total $', 'satisfaction against no trees', 'visitors against no trees'], rows });
  }
  return { tables, metrics: M };
}

/** What switching every part on does to whole runs, beside the same runs with all of them off. */
export function wholeLab(n: number): Part {
  const M: Record<string, number> = {}, few = Math.min(n, 300), rows: Cell[][] = [], shut = closedRestrooms(newFair(1));
  const grow = (k: string, on: boolean, bot: Bot): Cell[] => {
    const run = seeds(few).map((s) => slim(runFair(s, bot, 8, newFair(s, 'rundown', true, true, on))));
    M[`whole_${k}_paid6`] = share(run.map((r) => (r.years.find((l) => l.loanBalance <= 0)?.year ?? 99) <= 6));
    M[`whole_${k}_reach`] = share(run.map((r) => r.years.some((l) => l.season.visitors >= 0.9 * T.starts.todayVisitors)));
    return [pc(M[`whole_${k}_paid6`]!), pc(M[`whole_${k}_reach`]!)];
  };
  for (const [k, on] of [['off', false], ['on', true]] as const) {
    const rs = seeds(few).map((s) => slim(runFair(s, fixedBot(defaultPolicy()), 5, fullToday(s, undefined, on), true)));
    const y1 = (f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[0]!.season));
    M[`whole_${k}_net`] = y1((s) => s.net); M[`whole_${k}_sat`] = y1((s) => s.satisfaction); M[`whole_${k}_five`] = avg(rs, fiveYear); M[`whole_${k}_rep`] = avg(rs, (r) => r.years[4]!.reputation);
    M[`whole_${k}_lift`] = y1((s) => s.revenue.chairlift - s.costs.chairlift); M[`whole_${k}_dairy`] = y1((s) => s.revenue.dairy - s.costs.dairy); M[`whole_${k}_wc`] = y1((s) => s.costs.restrooms);
    M[`whole_${k}_rundown`] = avg(seeds(few), (s) => simulateSeason(newFair(s, 'rundown', true, true, on), defaultPolicy('rundown')).net);
    rows.push([k, Math.round(y1((s) => s.visitors)), fix(M[`whole_${k}_sat`]!), Math.round(M[`whole_${k}_net`]!), Math.round(M[`whole_${k}_lift`]!), Math.round(M[`whole_${k}_dairy`]!), Math.round(M[`whole_${k}_wc`]!), Math.round(M[`whole_${k}_five`]!), fix(M[`whole_${k}_rep`]!, 3), Math.round(M[`whole_${k}_rundown`]!), ...grow(k, on, THEME_BOTS.balanced)]);
  }
  const repairs: Bot = { ...THEME_BOTS.balanced, works: (s, last) => ({ ...THEME_BOTS.balanced.works!(s, last), ...(s.year === 1 ? { reopenRestrooms: shut } : {}) }) };
  rows.push(['on, balanced reopens the restrooms', '', '', '', '', '', '', '', '', '', ...grow('repaired', true, repairs)]);
  return { tables: [{ id: '54b_all_parts', title: 'Whole seasons with every Addendum 6 part off and on', note: 'All but the last three columns are the today start with the newer systems on, default settings and no loan. The next is season one of the run-down start at its default settings. The last two are the balanced manager with events and cards from the run-down start. It uses none of the new choices, so its closed restrooms stay closed, except in the last row.', columns: ['Addendum 6', 'visitors yr 1', 'satisfaction yr 1', 'net yr 1', 'chairlift net yr 1', 'dairy counter net yr 1', 'attendants yr 1', 'five-season net', 'reputation after yr 5', 'run-down net yr 1', 'balanced: loan paid by yr 6 %', 'balanced: 90% of today by yr 8 %'], rows }], metrics: M };
}

/** Target 60: stepped days against whole days, and the books, with every part on. */
export function groundsChecks(n: number): Part {
  const M: Record<string, number> = {}, tested = Math.max(200, Math.min(n, 300)), W: Weather[] = ['fine', 'normal', 'hot', 'rain', 'storm'];
  const busy = (p: Policy): Policy => ({ ...p, portables: [12, 4, 30, 20, 0, 41], attendants: Array(12).fill(0.6), chairlift: { oneWay: 6, roundTrip: 9, crew: Array.from({ length: 12 }, () => [3, 4]) }, newButterTheme: true, dairy: { open: true, price: 0.6 }, cooling: [1, 1, 0, 0, 0, 0] });
  let days = 0, differ = 0, seasons = 0, off = 0;
  for (const make of [fullToday, (s: number) => newFair(s)]) for (const settle of [(s: FairState) => defaultPolicy(s.start), (s: FairState) => busy(THEME_BOTS.balanced.policy(s, null)), (s: FairState) => busy(BOTS.greedy.policy(s, null))]) for (const s of seeds(tested)) {
    const f = make(s), p = settle(f), day = s % 12, market = foodMarkets(f, p, isDealDay(p, day)), e = parcelEffects(f), ctx = makeContext(s, 1, day, W[s % 5]!);
    let d = beginDay(f, p, market, e, ctx);
    while (!dayOver(d)) d = advanceHour(JSON.parse(JSON.stringify(d)) as DayState);
    differ += compareFields(finishDay(d), simulateDay(f, p, market, e, ctx)).differ;
    days++;
    if (s > 50) continue;
    const r = simulateSeason(f, p), near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a));
    const total = (o: object) => Object.values(o).reduce((a: number, b: number) => a + b, 0);
    seasons++;
    if (!near(r.foodSpend, r.settlements.reduce((a, v) => a + v.take + v.commission, 0) + r.revenue.ownStands) || !near(r.net, total(r.revenue) - total(r.costs))) off++;
  }
  M.a6_days = days; M.a6_differ = differ; M.a6_seasons = seasons; M.a6_off = off; M.a6_seeds = tested;
  return { tables: [], metrics: M };
}

export function runGroundsLab(n = 1000): Lab {
  const parts = [restroomLab(n), chairliftLab(n), butterLab(n), dairyLab(n), shadeLab(n), wholeLab(n), groundsChecks(n)];
  return { tables: parts.flatMap((x) => x.tables), metrics: Object.assign({}, ...parts.map((x) => x.metrics)) };
}
