/** Experiments 42 to 45 from Addendum 5: concert acts with booking prices. No file access. */
import { TUNABLES as T } from '../tunables.ts';
import { BOTS } from '../bots.ts';
import { ACTS } from '../data/acts.ts';
import type { Act, ActLevel } from '../data/acts.ts';
import { actOf, concertOn } from '../core/acts.ts';
import { makeContext } from '../core/context.ts';
import { fixedBot, runFair } from '../core/run.ts';
import type { Booking, DayResult, FairState, Policy, Weather } from '../core/types.ts';
import { SATURDAY, TUESDAY, avg, fiveYear, runDay, serious, slim, tweak } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { linedToday } from './lines.ts';
import { mean, seeds, share } from './stats.ts';

type Bill = (Booking | null)[];
const LEVELS: ActLevel[] = ['local', 'regional', 'national', 'headliner'];
const pc = (x: number) => +(100 * x).toFixed(1);
const withField = (s: FairState): void => { s.parcels.push({ id: 'grandstand', opensYear: 1 }); };

export const onlyAct = (day: number, act: string, price: number): Bill => Array.from({ length: 12 }, (_, d) => (d === day ? { act, price } : null));
export const withBill = (bill: Bill, f: (p: Policy) => void = () => {}): Policy => tweak((p) => { p.bill = bill; f(p); });

/** Mean ticket income of an act on one night at a price, over the luck of many seeds. Seats are the only limit. */
export function ticketIncome(act: Act, price: number, day: number, field = false, w: Weather = 'normal', n = 200): number {
  const seats = T.concerts.seats + (field ? T.concerts.grandstandSeats : 0), state = linedToday(1);
  return mean(seeds(n).map((s) => {
    const ctx = makeContext(s, 1, day, w);
    return price * Math.min(seats, concertOn(state, withBill(onlyAct(day, act.id, price)), ctx).demand * ctx.concertNoise * (field ? T.concerts.grandstandDraw : 1));
  }));
}

/** The whole-dollar ticket price with the highest income, looked for from half the band's floor to twice its top. */
export function bestPrice(act: Act, day: number, field = false, w: Weather = 'normal'): { price: number; income: number } {
  let best = { price: 0, income: 0 };
  for (let price = Math.floor(act.band[0] / 2); price <= act.band[1] * 2; price++) {
    const income = ticketIncome(act, price, day, field, w, 60);
    if (income > best.income) best = { price, income };
  }
  return best;
}

/** Sample bills, by night from opening Wednesday. All three leave two nights dark, like Ohio's ten ticketed concerts in 2026. */
export const BILLS: Record<'local' | 'balanced' | 'stars', (string | null)[]> = {
  local: ['act02', 'act04', 'act06', 'act05', 'act08', null, 'act07', 'act03', 'act01', 'act04', 'act06', null],
  balanced: ['act10', 'act12', 'act14', 'act13', 'act15', null, 'act19', 'act23', 'act17', 'act18', 'act09', null],
  stars: ['act16', 'act22', 'act18', 'act19', 'act20', null, 'act23', 'act24', 'act17', 'act21', 'act14', null],
};
const priced = new Map<string, number>();
/** A bill with every ticket at its best price for the night, held inside the act's band. */
export function priceBill(ids: readonly (string | null)[]): Bill {
  return ids.map((id, day) => {
    if (!id) return null;
    const act = actOf(id), key = `${id} ${day}`;
    if (!priced.has(key)) priced.set(key, Math.min(act.band[1], Math.max(act.band[0], bestPrice(act, day).price)));
    return { act: id, price: priced.get(key)! };
  });
}

/** Extra cash that keeps deposits and losses from ever stopping a run, so bills can be compared on equal terms. */
const CUSHION = 20_000_000;
const freeOfDebt = (s: FairState, cash: number): FairState => ({ ...s, cash, loan: { balance: 0, payment: 0, yearsLeft: 0, misses: 0, paidOffYear: 0 } });

export function runActsLab(n = 1000): Lab {
  const tables: Table[] = [], M: Record<string, number> = {}, m = Math.min(n, 400), few = Math.min(n, 300);
  const days = (count: number, p: Policy, day: number, w: Weather, field = false): DayResult[] =>
    seeds(count).map((s) => runDay(s, p, makeContext(s, 1, day, w), linedToday(s, field ? withField : undefined)));
  const dark: Bill = Array(12).fill(null);

  // 42. Every act on two nights
  {
    const rows: Cell[][] = [], inBand: boolean[] = [], pastTop: boolean[] = [], perTicket: Record<string, number[]> = {};
    const base = { tue: days(m, withBill(dark), TUESDAY, 'normal'), sat: days(m, withBill(dark), SATURDAY, 'fine') };
    for (const act of ACTS) {
      const row: Cell[] = [act.id, act.level, act.audience, act.draw, act.booking, +(act.booking / act.draw).toFixed(1), `$${act.band[0]} to $${act.band[1]}`];
      for (const [k, day, w] of [['tue', TUESDAY, 'normal'], ['sat', SATURDAY, 'fine']] as const) {
        const best = bestPrice(act, day, false, w), ds = days(m, withBill(onlyAct(day, act.id, best.price)), day, w);
        const own = avg(ds, (d) => d.concertRevenue) - act.booking, all = avg(ds, (d) => d.contribution) - avg(base[k], (d) => d.contribution);
        inBand.push(best.price >= act.band[0] && best.price <= act.band[1]);
        pastTop.push(ticketIncome(act, act.band[1] * 1.5, day, false, w) < ticketIncome(act, best.price, day, false, w));
        M[`act_${act.id}_${k}_own`] = own; M[`act_${act.id}_${k}_all`] = all;
        row.push(`$${best.price}`, Math.round(avg(ds, (d) => d.concertTickets)), Math.round(own), Math.round(all));
        if (k === 'sat') row.push(pc(share(ds.map(serious))));
      }
      (perTicket[act.level] ??= []).push(act.booking / act.draw);
      rows.push(row);
    }
    M.acts_inBand = share(inBand); M.acts_pastTop = share(pastTop);
    for (const l of LEVELS) { M[`acts_per_${l}_min`] = Math.min(...perTicket[l]!); M[`acts_per_${l}_max`] = Math.max(...perTicket[l]!); M[`acts_per_${l}`] = mean(perTicket[l]!); }
    M.acts_darkSaturdayRisk = share(base.sat.map(serious));
    tables.push({ id: '42_acts', title: 'Every act on a Tuesday and on a packed Saturday, at its best price', note: `Default settings, one concert in the season. The effect on the day is against the same day with the hall dark, after the booking price. A Saturday with no concert has a ${pc(M.acts_darkSaturdayRisk)}% chance of a serious incident under the same default security.`, columns: ['act', 'level', 'audience', 'draw', 'booking price', 'booking per expected ticket', 'price band', 'Tue price', 'Tue tickets', 'Tue ticket profit', 'Tue effect on the day', 'Sat price', 'Sat tickets', 'Sat ticket profit', 'Sat effect on the day', 'Sat serious incident %'], rows });
  }

  // 43. Ticket price curves
  {
    const rows: Cell[][] = [];
    const base = avg(days(m, withBill(dark), TUESDAY, 'normal'), (d) => d.contribution);
    for (const id of ['act13', 'act23']) {
      const act = actOf(id), [lo, hi] = act.band;
      for (const [label, price] of [['free with admission', 0], ['half the floor', lo / 2], ['floor of the band', lo], ['reference', act.price], ['top of the band', hi], ['25% over the top', hi * 1.25], ['50% over the top', hi * 1.5]] as const) {
        const p = Math.round(price), ds = days(m, withBill(onlyAct(TUESDAY, id, p)), TUESDAY, 'normal');
        rows.push([id, act.level, label, `$${p}`, Math.round(avg(ds, (d) => d.hallGuests)), pc(avg(ds, (d) => d.hallGuests) / T.concerts.seats), Math.round(avg(ds, (d) => d.concertRevenue)), Math.round(avg(ds, (d) => d.concertRevenue) - act.booking), Math.round(avg(ds, (d) => d.visitors)), Math.round(avg(ds, (d) => d.contribution) - base)]);
      }
    }
    tables.push({ id: '43_ticket_price', title: 'Ticket price for a regional act and a headliner, Tuesday', columns: ['act', 'level', 'price point', 'ticket', 'people in the hall', 'seats filled %', 'ticket income', 'ticket profit', 'fair visitors', 'effect on the day'], rows });
  }

  // 44. A season's bill
  {
    const rows: Cell[][] = [];
    for (const [name, key] of [['All local', 'local'], ['Balanced', 'balanced'], ['Star-heavy', 'stars']] as const) {
      const bill = priceBill(BILLS[key]), p = withBill(bill);
      const booking = bill.reduce((a, b) => a + (b ? actOf(b.act).booking : 0), 0);
      const rs = seeds(few).map((s) => slim(runFair(s, fixedBot(p), 5, freeOfDebt(linedToday(s), CUSHION)), 1));
      const y1 = (f: (r: (typeof rs)[0]['years'][0]['season']) => number) => avg(rs, (r) => f(r.years[0]!.season));
      // Cash after a winter's deposits, against the day the run began.
      const low = avg(rs, (r) => Math.min(...r.years.map((y) => y.cash)) - CUSHION), first = avg(rs, (r) => r.years[0]!.cash - CUSHION);
      const real = seeds(few).map((s) => slim(runFair(s, { ...BOTS.balanced, policy: (st, last) => { const q = BOTS.balanced.policy(st, last); q.bill = bill; return q; } }, 5, linedToday(s))));
      const dropped = real.map((r) => r.years.reduce((a, y) => a + (y.winter?.actsDropped ?? 0), 0));
      const paid = share(real.map((r) => (r.years.find((l) => l.loanBalance <= 0)?.year ?? 99) <= 5));
      M[`bill_${key}_vis`] = avg(rs, (r) => mean(r.years.map((y) => y.season.visitors))); M[`bill_${key}_low`] = low; M[`bill_${key}_first`] = first; M[`bill_${key}_five`] = avg(rs, fiveYear);
      rows.push([name, booking, Math.round(y1((s) => s.days.reduce((a, d) => a + d.concertTickets, 0))), Math.round(y1((s) => s.days.reduce((a, d) => a + d.concertRevenue - d.concertCost, 0))), Math.round(y1((s) => s.visitors)), Math.round(M[`bill_${key}_vis`]!), Math.round(y1((s) => s.net)), +y1((s) => s.satisfaction).toFixed(2), Math.round(first), Math.round(low), +avg(rs, (r) => r.years[4]!.reputation).toFixed(3), Math.round(M[`bill_${key}_five`]!), +mean(dropped).toFixed(1), pc(paid)]);
    }
    tables.push({ id: '44_bills', title: "A season's bill, today start", note: 'Ten nights at the best ticket price for each night. The run has no loan and enough cash that no deposit is ever missed, so the winter cash figures are changes from opening day. The last two columns use the balanced manager with the real loan and the real starting cash.', columns: ['bill', 'booking prices', 'tickets yr 1', 'ticket profit yr 1', 'visitors yr 1', 'visitors, 5-yr mean', 'net yr 1', 'satisfaction yr 1', 'cash change after first winter', 'lowest winter cash change', 'reputation after yr 5', 'five-season net', 'acts lost for want of a deposit, 5 yrs', 'balanced: loan paid by yr 5 %'], rows });
  }

  // 45. Grandstand Field
  {
    const rows: Cell[][] = [];
    for (const act of ACTS.filter((a) => a.level === 'headliner')) for (const field of [false, true]) {
      const best = bestPrice(act, TUESDAY, field), ds = days(m, withBill(onlyAct(TUESDAY, act.id, best.price)), TUESDAY, 'normal', field);
      const none = avg(days(m, withBill(dark), TUESDAY, 'normal', field), (d) => d.contribution), own = avg(ds, (d) => d.concertRevenue) - act.booking;
      M[`field_${act.id}_${field ? 'with' : 'without'}`] = own;
      rows.push([act.id, act.audience, field ? 'with' : 'without', T.concerts.seats + (field ? T.concerts.grandstandSeats : 0), `$${best.price}`, Math.round(avg(ds, (d) => d.concertTickets)), Math.round(own), Math.round(avg(ds, (d) => d.contribution) - none)]);
    }
    M.field_best = Math.max(...ACTS.filter((a) => a.level === 'headliner').map((a) => M[`field_${a.id}_with`]!));
    M.field_bestWithout = Math.max(...ACTS.filter((a) => a.level === 'headliner').map((a) => M[`field_${a.id}_without`]!));
    const parcel = T.parcels.find((x) => x.id === 'grandstand')!;
    tables.push({ id: '45_grandstand', title: 'Headliners with and without Grandstand Field, Tuesday', note: `The parcel costs $${parcel.price.toLocaleString('en-US')} and $${parcel.upkeep.toLocaleString('en-US')} a year to keep, not counted here.`, columns: ['act', 'audience', 'Grandstand Field', 'seats', 'best price', 'tickets', 'ticket profit', 'effect on the day'], rows });
  }
  return { tables, metrics: M };
}
