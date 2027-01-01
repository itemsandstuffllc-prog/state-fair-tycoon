/** Experiments as plain functions that return tables. No file access here. */
import { TUNABLES as T } from '../tunables.ts';
import { BOTS } from '../bots.ts';
import { makeContext, seasonContexts } from '../core/context.ts';
import { simulateDay } from '../core/day.ts';
import { isDealDay } from '../core/events.ts';
import { earlierFair as newFair } from './earlier.ts';
import { defaultPolicy, parcelEffects } from '../core/policy.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { foodMarkets, side } from '../core/vendors.ts';
import type { DayContext, DayResult, FairState, Policy, SeasonResult, Weather } from '../core/types.ts';
import { runEventsLab } from './events.ts';
import { runGrowthLab } from './growth.ts';
import { runHoursLab } from './hours.ts';
import { runLinesLab } from './lines.ts';
import { runActsLab } from './acts.ts';
import { runGroundsLab } from './grounds.ts';
import { runBalanceLab } from './balance.ts';
import { runLaterLab } from './later.ts';
import { runMoodLab } from './mood.ts';
import { runShakedownLab } from './shakedown.ts';
import { runCalendarLab } from './calendar.ts';
import { runLevelsLab } from './levels.ts';
import { runGamesLab } from './games.ts';
import { runStallsLab } from './stalls_full.ts';
import { runTodaysGroundsLab } from './todays_grounds.ts';
import { runLevelsAgainLab } from './levels_again.ts';
import { runNightsLab } from './nights.ts';
import { runOverchargeLab } from './overcharge.ts';
import { runThemesLab } from './themes.ts';
import { mean, quantile, seeds, share } from './stats.ts';

export type Cell = string | number;
export interface Table { id: string; title: string; note?: string; columns: string[]; rows: Cell[][] }

export const TUESDAY = 6, SATURDAY = 10;
export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const sumAll = (m: number[][]) => m.flat().reduce((a, b) => a + b, 0);
export const foodOf = (d: DayResult) => sumAll(d.food);
export const serious = (d: { incidents: { kind: string }[] }) => d.incidents.some((i) => i.kind !== 'vandalism');
export const tweak = (f: (p: Policy) => void): Policy => { const p = defaultPolicy(); f(p); return p; };

export function runDay(seed: number, p: Policy, c: DayContext, state: FairState = newFair(seed, 'today')): DayResult {
  return simulateDay(state, p, foodMarkets(state, p, isDealDay(p, c.day)), parcelEffects(state), c);
}
export const manyDays = (n: number, p: Policy, day: number, weather: Weather): DayResult[] =>
  seeds(n).map((s) => runDay(s, p, makeContext(s, 1, day, weather)));

export const avg = <X>(xs: X[], f: (x: X) => number) => mean(xs.map(f));
/** Drops the daily detail of a finished run, except for the first `keep` seasons. Long experiments only need season totals, and the detail fills memory. */
export const slim = (r: RunResult, keep = 0): RunResult => ({
  ...r, years: r.years.map((l, i) => ({ ...l, season: i < keep ? l.season : { ...l.season, days: [], settlements: [], incidents: [] }, next: { ...l.next, vendors: [] } })),
});
export const fiveYear = (r: RunResult) => r.years.reduce((a, y) => a + y.season.net, 0);
const steady = (n: number, p: Policy, years = 5) => seeds(n).map((s) => slim(runFair(s, fixedBot(p), years, newFair(s, 'today'), true)));

/** Dollar value of losing 0.01 reputation: one season's attendance at the default margin per visitor. */
export function reputationValue(base: SeasonResult[]): number {
  const v = avg(base, (r) => r.visitors);
  const perVisitor = avg(base, (r) => (r.revenue.gate + r.revenue.parking + r.revenue.foodCommission + r.revenue.midwayShare) / r.visitors)
    - T.money.utilitiesPerGuest - T.money.sanitationPerGuest;
  return v * 0.01 * perVisitor;
}

export interface Lab { tables: Table[]; metrics: Record<string, number> }

/** Every experiment. Addenda 5 to 17 run on their own fairs, so the earlier tables come out the same with or without them. `balance` off leaves out Addenda 7 to 17. */
export function runLab(n = 1000, balance = true): Lab {
  const labs = [runEarlierLab(n), runHoursLab(n), runLinesLab(n), runMoodLab(n), runActsLab(n), runGroundsLab(n), ...(balance ? [runBalanceLab(n), runLaterLab(n), runShakedownLab(n), runOverchargeLab(n), runNightsLab(n), runLevelsLab(n), runCalendarLab(n), runGamesLab(n), runStallsLab(n), runTodaysGroundsLab(n), runLevelsAgainLab(n)] : [])];
  return { tables: labs.flatMap((l) => l.tables), metrics: Object.assign({}, ...labs.map((l) => l.metrics)) };
}

/** Experiments 1 to 36: the spec and Addenda 1 to 4, with every Addendum 5 system off. */
export function runEarlierLab(n = 1000): Lab {
  const tables: Table[] = [];
  const M: Record<string, number> = {};
  const base = seeds(n).map((s) => simulateSeason(newFair(s, 'today'), defaultPolicy()));
  const allDays = base.flatMap((r) => r.days);

  // 1. Baseline profit and loss
  {
    const v = avg(base, (r) => r.visitors);
    const row = (label: string, f: (r: SeasonResult) => number, anchor = ''): Cell[] => {
      const xs = base.map(f);
      return [label, Math.round(mean(xs)), Math.round(quantile(xs, 0.1)), Math.round(quantile(xs, 0.9)), +(mean(xs) / v).toFixed(2), anchor];
    };
    const rev: [keyof SeasonResult['revenue'], string, string][] = [
      ['gate', 'Gate', 'Iowa about $10.30 a head on a $16 gate'], ['parking', 'Parking', 'Iowa $1.07M in all'],
      ['foodCommission', 'Food commission', 'Ohio 15% outdoor rate on $9.2M'], ['boothRent', 'Merchandise booth rent', 'Ohio booth rates, booth counts assumed'],
      ['rainGear', 'Rain gear share', ''], ['midwayShare', 'Midway share', '35% (Orange County contract) of $3.3M'],
      ['concerts', 'Concert tickets', 'Iowa $8.33M on 132,014 seats (2025 and 2026)'], ['sponsorship', 'Sponsorship', 'Iowa $1.83M with administration'],
      ['rentals', 'Offseason rentals (net)', 'Iowa $3.14M gross'], ['camping', 'Camping (needs the parcel)', 'Iowa $1.97M'], ['rvFees', 'Vendor RV fees', 'Ohio $600 per run'],
    ];
    const cost: [keyof SeasonResult['costs'], string, string][] = [
      ['wages', 'Seasonal wages', '800 staff at $11.30 an hour (Ohio)'], ['security', 'Security', 'Iowa $2.6M, 5.8% of expenses'], ['sanitation', 'Sanitation', ''],
      ['entertainment', 'Entertainment', 'Iowa 20% of expenses'], ['buses', 'Park-and-ride buses', ''], ['utilities', 'Utilities and maintenance', 'Iowa 23% of expenses'],
      ['marketing', 'Marketing', 'Ohio about $425,000'], ['insurance', 'Insurance', 'Texas $1.87M'], ['overhead', 'Year-round overhead', 'Ohio agency payroll less seasonal wages'],
      ['premiums', 'Agriculture premiums', 'Minnesota 3% of expenses'], ['cooling', 'Cooling stations', ''], ['policies', 'Night policies', ''],
      ['incidents', 'Incident repairs and refunds', ''], ['parcelUpkeep', 'Parcel upkeep', ''],
    ];
    tables.push({
      id: '01_baseline_pnl', title: 'Baseline season profit and loss', columns: ['line', 'mean', 'p10', 'p90', 'per visitor', 'real anchor'],
      rows: [
        row('Visitors', (r) => r.visitors, '1,025,190 (Ohio 2026)'),
        ...rev.map(([k, l, a]) => row(l, (r) => r.revenue[k] ?? 0, a)), row('Total revenue', (r) => r.totalRevenue, 'Ohio agency $17.3M in FY2024, all sources'),
        ...cost.map(([k, l, a]) => row(l, (r) => r.costs[k] ?? 0, a)), row('Total cost', (r) => r.totalCost, 'Ohio agency $19.4M operating in FY2024'),
        row('Net before loan', (r) => r.net, 'Small loss (Ohio FY2024)'),
        row('Guest food spend', (r) => r.foodSpend, '$9.2M, about $9 a head (Ohio 2026)'), row('Guest ride spend', (r) => r.rideSpend, '$3.3M, about $3.20 a head (Ohio 2026)'),
      ],
    });
    M.visitors = v;
    M.gateYield = avg(base, (r) => r.revenue.gate) / v;
    M.foodPerHead = avg(base, (r) => r.foodSpend) / v;
    M.ridesPerHead = avg(base, (r) => r.rideSpend) / v;
    M.net = avg(base, (r) => r.net);
    M.netSd = Math.sqrt(avg(base, (r) => (r.net - M.net!) ** 2));
    M.lossRate = share(base.map((r) => r.net < 0));
    M.fairReceipts = avg(base, (r) => r.totalRevenue - r.revenue.rentals - r.revenue.parking);
    M.satisfaction = avg(base, (r) => r.satisfaction);
    M.defaultSecurityShare = avg(base, (r) => r.costs.security / r.totalCost);
  }

  // 2. Attendance
  {
    const rows: Cell[][] = [];
    for (let day = 0; day < 12; day++) {
      const xs = allDays.filter((d) => d.day === day);
      const v = xs.map((d) => d.visitors);
      const by = (w: Weather) => { const y = xs.filter((d) => d.weather === w); return y.length ? Math.round(avg(y, (d) => d.visitors)) : ''; };
      rows.push([day + 1, DOW[xs[0]!.dow]!, Math.round(mean(v)), Math.round(quantile(v, 0.1)), Math.round(quantile(v, 0.9)), by('fine'), by('normal'), by('hot'), by('rain'), by('storm')]);
    }
    tables.push({ id: '02_attendance', title: 'Attendance by day and weather', columns: ['day', 'weekday', 'mean', 'p10', 'p90', 'fine', 'normal', 'hot', 'rain', 'storm'], rows });
    const sat = allDays.filter((d) => d.dow === 5 && d.weather === 'fine');
    M.fineSaturday = avg(sat, (d) => d.visitors);
    M.fineSaturdayMax = Math.max(...sat.map((d) => d.visitors));
    M.fineSaturdayFull = share(sat.map((d) => d.turnedAway > 0));
    const weekday = allDays.filter((d) => d.dow < 4);
    M.weekdayFull = share(weekday.map((d) => d.turnedAway > 0));
  }

  // 3. Commission
  {
    const rows: Cell[][] = [];
    for (const c of [0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25, 0.3]) {
      const rs = steady(n, tweak((p) => { p.commission = c; }));
      const y = (k: number, f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[k]!.season));
      const total = avg(rs, fiveYear);
      const iconic2 = y(2, (s) => s.iconicCount);
      // Opening iconic vendors still there after two winters (newcomers have higher ids).
      rows.push([`${+(c * 100).toFixed(1)}%`, Math.round(y(0, (s) => s.revenue.foodCommission)), Math.round(y(4, (s) => s.revenue.foodCommission)), +(100 * avg(rs, (r) => { const w = r.years[0]!.winter!; return w.returned / (w.returned + w.left); })).toFixed(1),
        Math.round(y(4, (s) => s.vendorCount)), +iconic2.toFixed(1), +y(4, (s) => s.iconicCount).toFixed(1), +y(4, (s) => s.vendorQuality).toFixed(2),
        +y(4, (s) => s.foodSpend / s.visitors).toFixed(2), +y(4, (s) => s.satisfaction).toFixed(1), +avg(rs, (r) => r.years[4]!.reputation).toFixed(2), Math.round(y(4, (s) => s.visitors)), Math.round(y(0, (s) => s.net)), Math.round(y(4, (s) => s.net)), Math.round(total)]);
      const k = `c${c * 1000}`;
      M[`${k}_total`] = total;
      M[`${k}_rep`] = avg(rs, (r) => r.years[4]!.reputation);
      M[`${k}_iconic2`] = iconic2;
      M[`${k}_return`] = avg(rs, (r) => { const w = r.years[0]!.winter!; return w.returned / (w.returned + w.left); });
    }
    tables.push({
      id: '03_commission', title: 'Commission rate held for five seasons (all else default, no loan)',
      columns: ['rate', 'income yr 1', 'income yr 5', 'vendors back after winter 1 %', 'vendors yr 5', 'iconic after 2 winters', 'iconic yr 5', 'quality yr 5', 'food per head yr 5', 'satisfaction yr 5', 'reputation after yr 5', 'visitors yr 5', 'net yr 1', 'net yr 5', 'five-season net'], rows,
    });
  }

  // 4. Gate and parking price
  {
    const curve = (id: string, title: string, prices: number[], set: (p: Policy, x: number) => void, key: string) => {
      const rows: Cell[][] = [];
      for (const x of prices) {
        const rs = steady(n, tweak((p) => set(p, x)));
        const y = (k: number, f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[k]!.season));
        rows.push([`$${x}`, Math.round(y(0, (s) => s.visitors)), Math.round(y(0, (s) => s.revenue.gate)), Math.round(y(0, (s) => s.revenue.parking)), +y(0, (s) => s.satisfaction).toFixed(1), Math.round(y(0, (s) => s.net)), +avg(rs, (r) => r.years[4]!.reputation).toFixed(2), Math.round(avg(rs, fiveYear))]);
        M[`${key}${x}_vis`] = y(0, (s) => s.visitors);
        M[`${key}${x}_total`] = avg(rs, fiveYear);
      }
      tables.push({ id, title, columns: ['price', 'visitors yr 1', 'gate yr 1', 'parking yr 1', 'satisfaction yr 1', 'net yr 1', 'reputation after yr 5', 'five-season net'], rows });
    };
    curve('04a_gate_price', 'Adult gate price', [9, 11, 12, 13, 14, 15, 16.25, 18, 20], (p, x) => { p.gatePrice = x; }, 'gate');
    curve('04b_parking_price', 'Parking price', [0, 5, 10, 12, 15, 20, 25], (p, x) => { p.parkingPrice = x; }, 'park');
  }

  // 5. Park and ride
  {
    const rows: Cell[][] = [];
    const runs = [0, 1, 2].map((lots) => seeds(n).flatMap((s) => {
      const st = newFair(s, 'today'), p = tweak((q) => { q.parkAndRide = Array(12).fill(lots); });
      return seasonContexts(s, 1).days.map((c) => runDay(s, p, c, st));
    }));
    for (const dow of [0, 1, 2, 3, 4, 5, 6]) {
      const g = runs.map((r) => r.filter((d) => d.dow === dow));
      const c = g.map((x) => avg(x, (d) => d.contribution)), v = g.map((x) => avg(x, (d) => d.visitors));
      rows.push([DOW[dow]!, Math.round(v[0]!), Math.round(v[1]! - v[0]!), Math.round(v[2]! - v[0]!), Math.round(avg(g[1]!, (d) => d.busRiders)), Math.round(c[1]! - c[0]!), Math.round(c[2]! - c[0]!), Math.round(c[2]! - c[1]!)]);
      M[`pr_${DOW[dow]}`] = c[1]! - c[0]!;
    }
    tables.push({ id: '05_park_and_ride', title: 'Park and ride: added visitors and added daily profit after bus cost', columns: ['day', 'visitors, no lot', 'extra, 1 lot', 'extra, 2 lots', 'riders, 1 lot', 'profit, 1 lot', 'profit, 2 lots', 'second lot alone'], rows });
  }

  // 6. Security
  const repValue = reputationValue(base);
  M.repPoint = repValue;
  {
    const rows: Cell[][] = [];
    for (const [label, day, w] of [['Quiet Tuesday', TUESDAY, 'normal'], ['Packed Saturday', SATURDAY, 'fine']] as const) {
      const calm = manyDays(n, tweak((p) => { p.security.night = Array(6).fill(200); }), day, w);
      for (const officers of [0, 3, 6, 9, 12, 16, 20, 25, 30, 40]) {
        const ds = manyDays(n, tweak((p) => { p.security.night = Array(6).fill(officers); }), day, w);
        const has = (k: string) => share(ds.map((d) => d.incidents.some((i) => i.kind === k)));
        const cash = avg(ds, (d) => d.incidentCost), rep = avg(ds, (d) => d.incidentReputation) * 100 * repValue;
        const lost = avg(calm, (d) => d.contribution + d.securityCost + d.incidentCost) - avg(ds, (d) => d.contribution + d.securityCost + d.incidentCost);
        const spend = T.security.hourlyRate * officers * 6 * 5;
        rows.push([label, officers, officers * 6, +(100 * has('vandalism')).toFixed(1), +(100 * has('brawl')).toFixed(1), +(100 * has('panic')).toFixed(1), +(100 * share(ds.map(serious))).toFixed(1),
          Math.round(avg(ds, (d) => Math.max(...d.peakTension))), Math.round(spend), Math.round(cash), Math.round(lost), Math.round(rep), Math.round(spend + cash + lost + rep)]);
        if (officers === 0) M[day === TUESDAY ? 'tueNone' : 'satNone'] = share(ds.map(serious));
      }
    }
    tables.push({
      id: '06_security', title: 'Night incidents by officers per zone', note: 'Same number in every zone, five night hours. Reputation cost is one season of lost visitors at the default margin.',
      columns: ['night', 'officers per zone', 'officers', 'vandalism %', 'brawl %', 'panic %', 'any serious %', 'peak tension', 'night security $', 'refunds and repairs $', 'lost sales $', 'reputation cost $', 'total cost $'], rows,
    });
    const plan: Cell[][] = [];
    const sensible = tweak((p) => { p.security = BOTS.balanced.policy(newFair(1, 'today'), null).security; });
    for (const [label, p] of [['No officers', tweak((q) => { q.security.night = Array(6).fill(0); q.security.dayOfficers = 0; })], ['Default, same every night', defaultPolicy()], ['Sensible, weighted to busy nights', sensible]] as const) {
      const ss = seeds(n).map((s) => simulateSeason(newFair(s, 'today'), p));
      const sat = manyDays(n, p, SATURDAY, 'fine'), tue = manyDays(n, p, TUESDAY, 'normal');
      plan.push([label, Math.round(avg(ss, (s) => s.costs.security)), +(100 * avg(ss, (s) => s.costs.security / s.totalCost)).toFixed(1), +(100 * share(tue.map(serious))).toFixed(1), +(100 * share(sat.map(serious))).toFixed(1), +avg(ss, (s) => s.incidents.filter((i) => i.kind !== 'vandalism').length).toFixed(2), +avg(ss, (s) => s.reputationHit).toFixed(3), Math.round(avg(ss, (s) => s.net))]);
      if (p === sensible) { M.satSensible = share(sat.map(serious)); M.sensibleShare = avg(ss, (s) => s.costs.security / s.totalCost); }
      if (label.startsWith('Default')) M.satDefault = share(sat.map(serious));
      if (label.startsWith('No')) M.noneSeriousPerSeason = avg(ss, (s) => s.incidents.filter((i) => i.kind !== 'vandalism').length);
    }
    tables.push({ id: '06b_security_plans', title: 'Season security plans', columns: ['plan', 'cost', '% of expenses', 'Tuesday serious %', 'Saturday serious %', 'serious incidents per season', 'reputation lost', 'net yr 1'], rows: plan });
  }

  // 7. Policy ladder, on a thinly covered Saturday so the effects show
  {
    const thin = (f: (p: Policy) => void) => tweak((p) => { p.security.byDay = [0.55, 0.55, 0.55, 0.55]; f(p); });
    const none = manyDays(n, thin(() => {}), SATURDAY, 'fine');
    const zero = steady(Math.min(n, 400), thin(() => {}));
    const list: [string, (p: Policy) => void, number][] = [
      ['No policy', () => {}, 0], ['Better lighting', (p) => { p.lights = true; }, T.policies.lightsCost], ['Cameras', (p) => { p.cameras = true; }, T.policies.cameraCost],
      ['Late teen activity', (p) => { p.lateActivity = true; }, T.policies.activityCostPerNight * 12], ['Beer stops at 20:00', (p) => { p.beerCutoff = 11; }, 0],
      ['Bag checks and detectors', (p) => { p.bagChecks = true; }, T.policies.bagCheckCost], ['Chaperone rule after 18:00', (p) => { p.chaperone = true; }, T.policies.chaperoneGateCost],
      ['Close at 22:00', (p) => { p.closeHour = 13; }, 0], ['Chaperone, detectors and lights', (p) => { p.chaperone = true; p.bagChecks = true; p.lights = true; }, T.policies.chaperoneGateCost + T.policies.bagCheckCost + T.policies.lightsCost],
    ];
    const rows: Cell[][] = [];
    const peak = (d: DayResult) => Math.max(...d.peakTension);
    const income = (d: DayResult) => d.gate + d.parking + d.foodCommission + d.rides * T.midway.fairShare + d.concertRevenue;
    for (const [label, f, cost] of list) {
      const p = thin(f);
      const ds = manyDays(n, p, SATURDAY, 'fine');
      const ev = (avg(ds, (d) => d.eveningCrowd) / avg(none, (d) => d.eveningCrowd) - 1) * 100;
      const un = (avg(ds, (d) => d.eveningUnsupervised) / avg(none, (d) => d.eveningUnsupervised) - 1) * 100;
      const inc = (avg(ds, income) / avg(none, income) - 1) * 100;
      const five = avg(steady(Math.min(n, 400), p), fiveYear) - avg(zero, fiveYear);
      rows.push([label, cost, Math.round(avg(ds, peak)), +(100 * share(ds.map(serious))).toFixed(1), +un.toFixed(1), +ev.toFixed(1), +inc.toFixed(2), Math.round(avg(ds, (d) => d.complaints)), Math.round(five)]);
    }
    tables.push({ id: '07_policies', title: 'Night policies on a packed Saturday with 55% of default night officers', columns: ['policy', 'season cost $', 'peak tension', 'serious incident %', 'unsupervised teens %', 'evening crowd %', 'day income %', 'complaints', 'five-season net change $'], rows });
    // Target check at full default security, so incidents do not blur the crowd effect.
    const safe = (f: (p: Policy) => void) => tweak((p) => { p.security.night = Array(6).fill(60); f(p); });
    const a = manyDays(n, safe(() => {}), SATURDAY, 'fine'), b = manyDays(n, safe((p) => { p.chaperone = true; }), SATURDAY, 'fine');
    M.chapTeens = 1 - avg(b, (d) => d.eveningUnsupervised) / avg(a, (d) => d.eveningUnsupervised);
    M.chapEvening = 1 - avg(b, (d) => d.eveningCrowd) / avg(a, (d) => d.eveningCrowd);
    M.chapIncome = 1 - avg(b, income) / avg(a, income);
    const tb = manyDays(n, thin((p) => { p.chaperone = true; }), SATURDAY, 'fine');
    M.chapTensionBefore = avg(none, peak); M.chapTensionAfter = avg(tb, peak);
    M.chapSeriousBefore = share(none.map(serious)); M.chapSeriousAfter = share(tb.map(serious));
  }

  // 8. Promotions
  {
    const rows: Cell[][] = [];
    const list: [string, (p: Policy) => void][] = [['Normal Tuesday', () => {}], ['Senior day, seniors free', (p) => { p.calendar[TUESDAY] = 'senior'; }], ['Free entry 9:00 to 12:00', (p) => { p.calendar[TUESDAY] = 'freeMorning'; }], ['Both', (p) => { p.calendar[TUESDAY] = 'seniorMorning'; }]];
    const zero = manyDays(n, defaultPolicy(), TUESDAY, 'normal');
    for (const [label, f] of list) {
      const ds = manyDays(n, tweak(f), TUESDAY, 'normal');
      rows.push([label, Math.round(avg(ds, (d) => d.visitors)), Math.round(avg(ds, (d) => d.bySegment[2]!)), Math.round(avg(ds, (d) => d.gate)), Math.round(avg(ds, (d) => foodOf(d))), +avg(ds, (d) => (foodOf(d) + d.rides) / d.visitors).toFixed(2), +avg(ds, (d) => d.satisfaction).toFixed(1), Math.round(avg(ds, (d) => d.contribution) - avg(zero, (d) => d.contribution))]);
      if (label.startsWith('Senior')) M.seniorDay = avg(ds, (d) => d.contribution) - avg(zero, (d) => d.contribution);
      if (label.startsWith('Free')) M.freeMorning = avg(ds, (d) => d.contribution) - avg(zero, (d) => d.contribution);
    }
    tables.push({ id: '08_promotions', title: 'Weekday promotions', columns: ['day', 'visitors', 'seniors', 'gate $', 'food sales $', 'food and rides per head', 'satisfaction', 'change in day profit $'], rows });
  }

  // 9. Concerts
  {
    const rows: Cell[][] = [];
    for (const [label, day, w] of [['Tuesday', TUESDAY, 'normal'], ['Friday', 9, 'normal'], ['Packed Saturday', SATURDAY, 'fine']] as const) {
      const none = manyDays(n, tweak((p) => { p.concerts[day] = 'none'; }), day, w);
      for (const tier of ['local', 'mid', 'top'] as const) {
        const ds = manyDays(n, tweak((p) => { p.concerts[day] = tier; }), day, w);
        const own = avg(ds, (d) => d.concertRevenue - d.concertCost), all = avg(ds, (d) => d.contribution) - avg(none, (d) => d.contribution);
        rows.push([label, tier, Math.round(avg(ds, (d) => d.concertTickets)), Math.round(own), Math.round(avg(ds, (d) => d.visitors) - avg(none, (d) => d.visitors)), +(avg(ds, (d) => d.satisfaction) - avg(none, (d) => d.satisfaction)).toFixed(1), Math.round(all)]);
        M[`con_${label.split(' ').at(-1)}_${tier}_own`] = own;
        M[`con_${label.split(' ').at(-1)}_${tier}_all`] = all;
      }
    }
    tables.push({ id: '09_concerts', title: 'Concert tiers against no concert that day', columns: ['day', 'act', 'tickets', 'ticket profit $', 'extra visitors', 'satisfaction change', 'total effect on the day $'], rows });
  }

  // 10. Weather
  {
    const rows: Cell[][] = [];
    const line = (label: string, xs: SeasonResult[]) => rows.push([label, xs.length, Math.round(avg(xs, (r) => r.visitors)), Math.round(avg(xs, (r) => r.net)), Math.round(quantile(xs.map((r) => r.net), 0.1)), Math.round(quantile(xs.map((r) => r.net), 0.9)), +(100 * share(xs.map((r) => r.net < 0))).toFixed(1)]);
    line('All seasons', base);
    for (const s of T.weather.summers) line(`${s.name[0]!.toUpperCase()}${s.name.slice(1)} summer`, base.filter((r) => r.summer === s.name));
    const storms = (r: SeasonResult, weekend: boolean) => r.days.filter((d) => d.weather === 'storm' && (d.dow >= 5) === weekend).length;
    line('No storm days', base.filter((r) => storms(r, true) + storms(r, false) === 0));
    line('Weekday storms only', base.filter((r) => storms(r, true) === 0 && storms(r, false) > 0));
    line('One weekend storm', base.filter((r) => storms(r, true) === 1));
    line('Two or more weekend storms', base.filter((r) => storms(r, true) >= 2));
    tables.push({ id: '10_weather', title: 'Season outcome by weather', columns: ['seasons', 'count', 'visitors', 'net', 'p10', 'p90', 'losing year %'], rows });
    M.lossNoStorm = share(base.filter((r) => storms(r, true) + storms(r, false) === 0).map((r) => r.net < 0));
  }

  // 11. Loans
  {
    const rows: Cell[][] = [], cash: Cell[][] = [];
    for (const bot of Object.values(BOTS)) {
      const rs = seeds(n).map((s) => slim(runFair(s, bot, 8, newFair(s, 'today'))));
      // First year the start-up loan reaches zero, whether or not a payment was missed on the way.
      const cleared = (r: RunResult) => r.years.find((y) => y.loanBalance <= 0)?.year ?? 99;
      const paid = (k: number) => share(rs.map((r) => cleared(r) <= k));
      const fired = (k: number) => share(rs.map((r) => r.final.fired && r.years.length <= k));
      const missed = share(rs.map((r) => r.years.slice(0, 5).some((y) => y.missed && y.year <= cleared(r))));
      const again = share(rs.map((r) => r.years.some((y) => y.missed && y.year > cleared(r))));
      const clean = share(rs.map((r) => cleared(r) <= 5 && r.years.every((y) => !y.missed || y.year > cleared(r))));
      const pc = (x: number) => +(100 * x).toFixed(1);
      rows.push([bot.name, pc(paid(3)), pc(paid(4)), pc(paid(5)), pc(paid(6)), pc(paid(8)), pc(clean), pc(missed), pc(again), pc(fired(3)), pc(fired(4)), pc(fired(5)), pc(fired(8))]);
      cash.push([bot.name, ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const xs = rs.filter((r) => r.years.length >= k && !(r.final.fired && r.years.length === k)); return xs.length >= n * 0.02 ? Math.round(quantile(xs.map((r) => r.years[k - 1]!.cash), 0.5)) : ''; }), +avg(rs, (r) => r.final.parcels.length).toFixed(1)]);
      M[`${bot.name}_paid5`] = paid(5); M[`${bot.name}_missed`] = missed; M[`${bot.name}_fired4`] = fired(4); M[`${bot.name}_fired8`] = fired(8);
    }
    tables.push({ id: '11a_loans', title: 'Loan outcomes by manager, % of runs', columns: ['manager', 'paid by yr 3', 'yr 4', 'yr 5', 'yr 6', 'yr 8', 'paid by yr 5 with no miss', 'missed a payment in 5 yrs', 'back in debt after payoff', 'fired by yr 3', 'yr 4', 'yr 5', 'yr 8'], rows });
    tables.push({ id: '11b_cash', title: 'Median cash after the winter, runs still going', columns: ['manager', 'yr 1', 'yr 2', 'yr 3', 'yr 4', 'yr 5', 'yr 6', 'yr 7', 'yr 8', 'parcels at end'], rows: cash });
  }

  // 12. Parcels
  {
    const rows: Cell[][] = [];
    const m = Math.min(n, 600);
    const policyFor = (id: string) => tweak((p) => { if (id === 'shuttle') p.parkAndRide = BOTS.balanced.policy(newFair(1, 'today'), null).parkAndRide; });
    for (const def of T.parcels) {
      const p = policyFor(def.id);
      const go = (own: boolean) => seeds(m).map((s) => {
        const st = newFair(s, 'today');
        if (own) { st.parcels = [{ id: def.id, opensYear: 1 }]; st.novelty += def.novelty; }
        return slim(runFair(s, fixedBot(p), 5, st, true));
      });
      const gain = (avg(go(true), fiveYear) - avg(go(false), fiveYear)) / 5;
      rows.push([def.name, def.effect, def.price, def.upkeep, def.build, Math.round(gain), gain > 0 ? +(def.price / gain + def.build).toFixed(1) : 'never']);
      M[`parcel_${def.id}`] = gain > 0 ? def.price / gain + def.build : 99;
    }
    tables.push({ id: '12_parcels', title: 'Parcels at default settings', note: 'Added yearly profit is after upkeep, averaged over five open seasons. Payback includes the build year. The shuttle lot is measured with weekend buses running.', columns: ['parcel', 'effect', 'price $', 'upkeep $', 'build years', 'added yearly profit $', 'payback years'], rows });
  }

  // 13. Sales by weather
  {
    const rows: Cell[][] = [];
    const st = (d: DayResult[]) => ({
      v: avg(d, (x) => x.visitors), drinks: avg(d, (x) => (x.food[0]![0]! + x.food[1]![0]!) / x.visitors), meals: avg(d, (x) => (x.food[0]![1]! + x.food[1]![1]!) / x.visitors),
      snacks: avg(d, (x) => (x.food[0]![2]! + x.food[1]![2]!) / x.visitors), out: avg(d, (x) => x.food[0]!.reduce((a, b) => a + b, 0)), inn: avg(d, (x) => x.food[1]!.reduce((a, b) => a + b, 0)),
      rides: avg(d, (x) => x.rides), gear: avg(d, (x) => x.rainGear),
    });
    const indoorStands = newFair(1, 'today').vendors.filter((v) => side(v) === 1).length, outdoor = newFair(1, 'today').vendors.length - indoorStands;
    for (const [label, day] of [['Tuesday', TUESDAY], ['Saturday', SATURDAY]] as const) {
      const fine = st(manyDays(n, defaultPolicy(), day, 'fine'));
      for (const w of T.weather.kinds) {
        const x = w === 'fine' ? fine : st(manyDays(n, defaultPolicy(), day, w));
        rows.push([label, w, Math.round(x.v), +x.drinks.toFixed(2), +x.meals.toFixed(2), +x.snacks.toFixed(2), +(x.drinks + x.meals + x.snacks).toFixed(2), Math.round(x.out / outdoor), Math.round(x.inn / indoorStands), Math.round(x.rides), Math.round(x.gear)]);
        if (w === 'hot') { M[`hotDrinks_${label}`] = x.drinks / fine.drinks - 1; M[`hotFood_${label}`] = (x.drinks + x.meals + x.snacks) / (fine.drinks + fine.meals + fine.snacks) - 1; M[`hotVisitors_${label}`] = x.v / fine.v - 1; }
        if (w === 'rain') { M[`rainOut_${label}`] = x.out / fine.out - 1; M[`rainIn_${label}`] = x.inn / fine.inn - 1; M[`rainRides_${label}`] = x.rides / fine.rides - 1; }
      }
    }
    tables.push({ id: '13_sales_by_weather', title: 'What sells in each kind of weather', columns: ['day', 'weather', 'visitors', 'drinks per head', 'meals per head', 'snacks per head', 'all food per head', 'sales per outdoor stand', 'sales per indoor stand', 'ride sales', 'rain gear'], rows });
    const hot = allDays.filter((d) => d.weather === 'hot'), rest = allDays.filter((d) => d.weather !== 'hot');
    const idx = (d: DayResult[]) => avg(d, (x) => x.visitors / T.demand.dayOfWeek[x.dow]!);
    M.hotVersusRest = idx(hot) / idx(rest) - 1;
  }

  // 14. Rushes
  {
    const tue = manyDays(n, defaultPolicy(), TUESDAY, 'normal'), sat = manyDays(n, defaultPolicy(), SATURDAY, 'fine');
    const rows: Cell[][] = [];
    for (let h = 0; h < 14; h++) rows.push([`${h + 9}:00`, ...[tue, sat].flatMap((ds) => [0, 1, 2].map((c) => Math.round(avg(ds, (d) => d.foodHourly[c]![h]!))))]);
    tables.push({ id: '14a_hourly_sales', title: 'Food sales by hour', columns: ['hour', 'Tue drinks', 'Tue meals', 'Tue snacks', 'Sat drinks', 'Sat meals', 'Sat snacks'], rows });
    // Windows are 11:30 to 13:30 and 17:30 to 19:30, so the edge hours count half.
    const window = (d: DayResult) => { const m = d.foodHourly[1]!; return (m[2]! / 2 + m[3]! + m[4]! / 2 + m[8]! / 2 + m[9]! + m[10]! / 2) / m.reduce((a, b) => a + b, 0); };
    M.rushTue = avg(tue, window); M.rushSat = avg(sat, window);
    const rows2: Cell[][] = [];
    const m = Math.min(n, 400);
    for (const scale of [0.7, 0.85, 1, 1.15, 1.3]) {
      const cells: Cell[] = [];
      for (const [day, w] of [[TUESDAY, 'normal'], [SATURDAY, 'fine']] as const) {
        const ds = seeds(m).map((s) => {
          const state = newFair(s, 'today'), p = defaultPolicy(), market = foodMarkets(state, p);
          market.capacity = market.capacity.map((r) => r.map((x) => x * scale));
          return simulateDay(state, p, market, parcelEffects(state), makeContext(s, 1, day, w));
        });
        const lost = avg(ds, (d) => d.foodLost[1]! / (d.foodLost[1]! + d.food[0]![1]! + d.food[1]![1]!));
        cells.push(+(100 * lost).toFixed(1), Math.round(avg(ds, (d) => d.foodLost.reduce((a, b) => a + b, 0))), Math.round(avg(ds, (d) => d.mealQueueMinutes)), +avg(ds, (d) => d.satisfactionLines.foodQueue).toFixed(1));
        if (scale === 1) M[day === TUESDAY ? 'lostTue' : 'lostSat'] = lost;
      }
      rows2.push([Math.round(134 * scale), ...cells]);
    }
    tables.push({ id: '14b_queues', title: 'Meal sales lost to queues by stand count (same mix of stands)', columns: ['stands', 'Tue meals lost %', 'Tue food lost $', 'Tue worst wait min', 'Tue satisfaction', 'Sat meals lost %', 'Sat food lost $', 'Sat worst wait min', 'Sat satisfaction'], rows: rows2 });
  }

  // 15. Cooling
  {
    const rows: Cell[][] = [];
    const plans: [number, number[]][] = [[0, [0, 0, 0, 0, 0, 0]], [2, [0, 1, 1, 0, 0, 0]], [4, [1, 1, 1, 1, 0, 0]]];
    for (const [label, day, w] of [['Hot Tuesday', TUESDAY, 'hot'], ['Hot Saturday', SATURDAY, 'hot'], ['Mild Tuesday', TUESDAY, 'normal'], ['Mild Saturday', SATURDAY, 'normal']] as const) {
      let zero = 0;
      for (const [k, cooling] of plans) {
        const ds = manyDays(n, tweak((p) => { p.cooling = cooling; p.coolingHotDaysOnly = false; }), day, w);
        const net = avg(ds, (d) => d.contribution) - (k * T.cooling.setup) / 12;
        if (k === 0) zero = net;
        rows.push([label, k, +avg(ds, (d) => d.guestHours / d.visitors).toFixed(2), +avg(ds, (d) => (foodOf(d) + d.rides) / d.visitors).toFixed(2), +avg(ds, (d) => (d.food[0]![0]! + d.food[1]![0]!) / d.visitors).toFixed(2), +avg(ds, (d) => d.satisfaction).toFixed(1), +avg(ds, (d) => d.heatEvents).toFixed(2), Math.round(net - zero)]);
        M[`cool_${label.replace(' ', '')}_${k}`] = net - zero;
      }
    }
    tables.push({ id: '15_cooling', title: 'Cooling stations', note: 'Running every day, with one twelfth of the setup cost charged to the day. The dollar column leaves out the reputation gain from happier guests.', columns: ['day', 'stations', 'stay hours', 'food and rides per head', 'drinks per head', 'satisfaction', 'heat events', 'net result $'], rows });
  }

  // 16. RV hookups
  {
    const row = (p: Policy, label: Cell, key: string): Cell[] => {
      const rs = steady(Math.min(n, 600), p, 4);
      const back = avg(rs, (r) => mean(r.years.slice(0, 3).map((y) => y.winter!.bigReturnRate)));
      const w = (f: (x: NonNullable<RunResult['years'][0]['winter']>) => number) => avg(rs, (r) => mean(r.years.slice(0, 3).map((y) => f(y.winter!))));
      const last = (f: (s: SeasonResult) => number) => avg(rs, (r) => f(r.years[3]!.season));
      M[key] = back;
      return [label, +(100 * avg(rs, (r) => r.years[0]!.winter!.bigReturnRate)).toFixed(1), +(100 * back).toFixed(1), +w((x) => x.applicants).toFixed(0), +w((x) => x.hiredQuality).toFixed(2), Math.round(last((s) => s.vendorCount)), +last((s) => s.vendorQuality).toFixed(3), +last((s) => s.iconicCount).toFixed(1), Math.round(last((s) => s.revenue.foodCommission)), Math.round(last((s) => s.revenue.rvFees)), Math.round(avg(rs, (r) => r.years.reduce((a, y) => a + y.season.net, 0)))];
    };
    const columns = ['setting', 'big vendors back, winter 1 %', 'big vendors back, 3-winter mean %', 'applicants', 'quality of vendors hired', 'vendors yr 4', 'vendor quality yr 4', 'iconic yr 4', 'commission yr 4', 'RV fees yr 4', 'four-season net'];
    tables.push({ id: '16a_rv_hookups', title: 'RV hookups (84 opening vendors need one)', columns, rows: [40, 55, 70, 84, 90, 110, 140].map((h) => row(tweak((p) => { p.rvHookups = h; }), `${h} hookups`, `rv${h}`)) });
    tables.push({ id: '16b_rv_fee', title: 'RV hookup fee at 90 hookups', columns, rows: [0, 300, 600, 1200, 2000, 3000, 4500].map((f) => row(tweak((p) => { p.rvFee = f; }), `$${f}`, `rvfee${f}`)) });
  }
  const more = runGrowthLab(n);
  const nights = runEventsLab(n);
  const themes = runThemesLab(n);
  return { tables: [...tables, ...more.tables, ...nights.tables, ...themes.tables], metrics: { ...M, ...more.metrics, ...nights.metrics, ...themes.metrics } };
}
