import { TUNABLES as T } from '../tunables.ts';
import { HEIGHTS, canRide, wantsByHeight } from './rides.ts';
import { sum } from './rng.ts';
import type { Ride } from './types.ts';

const L = T.lines, BANDS = [0, 1, 2], CLASSES = [0, 1, 2];
/** Height bands: small children, older children, everyone else. */
export const bandOf = (height: number): number => (height < L.bands[0] ? 0 : height < L.bands[1] ? 1 : 2);
const BAND_HEIGHTS = BANDS.map((b) => HEIGHTS.filter((h) => bandOf(h) === b));

/** Everything the ride lines need for a season, worked out once from the lineup. */
export interface LinePlan {
  /** Share of a segment's ride buying that goes to each [segment][height band][class]. Each segment adds up to 1. */
  want: number[][][];
  rides: { cls: number; perHour: number; /** Height bands it admits. */ admits: boolean[]; /** Chance of a breakdown against a ride of ordinary age. */ frail: number }[];
}

/** Splits each segment's ride buying by height and class, and lists what each ride can take. */
export function linePlan(rides: readonly Ride[]): LinePlan {
  const want = T.segments.names.map((_, s) => {
    const cells = BANDS.map(() => CLASSES.map(() => 0));
    for (const { height, byClass } of wantsByHeight(rides, s)) byClass.forEach((x, k) => { cells[bandOf(height)]![k]! += x; });
    const all = sum(cells.flat());
    return cells.map((row) => row.map((x) => (all > 0 ? x / all : 0)));
  });
  return { want, rides: rides.map((r) => ({ cls: r.cls, perHour: r.perHour, admits: BANDS.map((b) => BAND_HEIGHTS[b]!.some((h) => canRide(r, h))), frail: Math.max(L.frailLeast, 1 + L.frailPerYear * (r.age - L.ordinaryAge)) })) };
}

/** Rides taken for a dollar of buying at normal prices. A wristband holder gets more rides for the money. */
export const ridesPerDollar = (segment: number): number => {
  const w = L.wristbandShare[segment as 0];
  return (w * L.wristbandRides) / T.prices.wristband + (1 - w) / L.payPerRide;
};
const PER_DOLLAR = [0, 1, 2, 3].map(ridesPerDollar);

export interface RideHour {
  /** New attempts, and what was sold: dollars, and purchases at normal prices. */
  attempts: number; dollars: number; units: number;
  /** Dollars given up by class. */
  lost: number[];
  /** Longest wait in minutes by class, and for small children on any class. */
  waits: number[]; smallWait: number;
  /** Hours spent in line, added up over guests. */
  pain: number;
  /** Who is still in line for the next hour. */
  line: number[][][];
}

/**
 * One hour on the rides. `wants` is each segment's buying as [dollars, purchases at normal prices], `line` who is still waiting,
 * `running` the share of the hour each ride runs. Guests with the fewest rides open to them are placed first, since the rest walk to a
 * shorter line. Whoever is left waits up to their patience and then gives up.
 */
export function serveRides(plan: LinePlan, wants: readonly (readonly number[])[], line: readonly (readonly (readonly number[])[])[], running: readonly number[], boost: number, openNext: boolean): RideHour {
  const out: RideHour = { attempts: 0, dollars: 0, units: 0, lost: [0, 0, 0], waits: [0, 0, 0], smallWait: 0, pain: 0, line: BANDS.map(() => CLASSES.map(() => [0, 0, 0])) };
  for (const k of CLASSES) {
    // Attempts, dollars and purchases by height band, with last hour's line on top.
    const asks = BANDS.map((b) => {
      const ask = [...line[b]![k]!];
      wants.forEach(([paid, bought], s) => {
        const part = plan.want[s]![b]![k]!, n = bought! * part * PER_DOLLAR[s]!;
        ask[0]! += n; ask[1]! += paid! * part; ask[2]! += bought! * part;
        out.attempts += n;
      });
      return ask;
    });
    // Seats left on each ride of this class.
    const rides: { admits: boolean[]; seats: number }[] = [];
    plan.rides.forEach((r, i) => { if (r.cls === k) rides.push({ admits: r.admits, seats: r.perHour * running[i]! * boost }); });
    const openTo = (b: number) => { let n = 0; for (const r of rides) if (r.admits[b]) n += r.seats; return n; };
    const total = BANDS.map(openTo);
    for (const b of [...BANDS].sort((x, y) => total[x]! - total[y]! || x - y)) {
      const [n, dollars, units] = asks[b] as [number, number, number];
      if (n <= 0) continue;
      const room = openTo(b), served = Math.min(n, room), left = n - served;
      if (room > 0) for (const r of rides) if (r.admits[b]) r.seats *= 1 - served / room;
      out.dollars += (dollars * served) / n;
      out.units += (units * served) / n;
      if (left <= 0) continue;
      const patience = L.patience[b as 0] / 60;
      const waiting = Math.min(left, served * patience), stay = openNext ? waiting : 0;
      out.line[b]![k] = [stay, (dollars * stay) / n, (units * stay) / n];
      out.lost[k]! += (dollars * (left - stay)) / n;
      // With no ride of the class running nobody lines up, so there is no wait to report.
      const wait = served > 0 ? waiting / served : 0;
      out.waits[k] = Math.max(out.waits[k]!, 60 * wait);
      if (b === 0) out.smallWait = Math.max(out.smallWait, 60 * wait);
      out.pain += wait * served + patience * (left - waiting);
    }
  }
  return out;
}
