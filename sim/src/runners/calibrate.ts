/** Prints the baseline season beside the anchors. Used while tuning. */
import { newFair } from '../core/offseason.ts';
import { simulateSeason } from '../core/season.ts';
import { defaultPolicy } from '../core/policy.ts';
import { mean, quantile, share } from './stats.ts';

const n = Number(process.argv[2] ?? 1000);
const rs = Array.from({ length: n }, (_, i) => simulateSeason(newFair(i + 1, 'today'), defaultPolicy()));
const fmt = (x: number) => Math.round(x).toLocaleString('en-US');
const m = (f: (r: (typeof rs)[0]) => number) => mean(rs.map(f));
console.log('visitors', fmt(m((r) => r.visitors)), 'p10/p90', rs.length ? [0.1, 0.9].map((q) => fmt(quantile(rs.map((r) => r.visitors), q))) : '');
console.log('net', fmt(m((r) => r.net)), [0.1, 0.5, 0.9].map((q) => fmt(quantile(rs.map((r) => r.net), q))), 'loss rate', share(rs.map((r) => r.net < 0)));
console.log('sat', m((r) => r.satisfaction).toFixed(2));
console.log('per head: gate', (m((r) => r.revenue.gate) / m((r) => r.visitors)).toFixed(2), 'food', (m((r) => r.foodSpend) / m((r) => r.visitors)).toFixed(2), 'rides', (m((r) => r.rideSpend) / m((r) => r.visitors)).toFixed(2));
for (const k of Object.keys(rs[0]!.revenue) as (keyof (typeof rs)[0]['revenue'])[]) console.log('  +', k, fmt(m((r) => (r.revenue[k] ?? 0))));
for (const k of Object.keys(rs[0]!.costs) as (keyof (typeof rs)[0]['costs'])[]) console.log('  -', k, fmt(m((r) => (r.costs[k] ?? 0))));
console.log('market sales', [0, 1].map((s) => [0, 1, 2].map((c) => fmt(m((r) => r.days.reduce((a, d) => a + d.food[s]![c]!, 0))))));
for (const w of ['fine', 'normal', 'hot', 'rain', 'storm'] as const) {
  const d = rs.flatMap((r) => r.days).filter((x) => x.weather === w);
  const sat = d.filter((x) => x.dow === 5), wk = d.filter((x) => x.dow < 4 && x.day > 0);
  const avg = (xs: typeof d, f: (x: (typeof d)[0]) => number) => mean(xs.map(f));
  console.log(w, 'sat', fmt(avg(sat, (x) => x.visitors)), 'wkday', fmt(avg(wk, (x) => x.visitors)), 'cap sat', avg(sat, (x) => x.capUsed).toFixed(2),
    'peak crowd sat', fmt(avg(sat, (x) => Math.max(...x.hourlyCrowd))), 'stay', avg(wk, (x) => x.guestHours / x.visitors).toFixed(2),
    'drinks/hd', avg(wk, (x) => (x.food[0]![0]! + x.food[1]![0]!) / x.visitors).toFixed(2),
    'food/hd', avg(wk, (x) => (x.food[0]!.concat(x.food[1]!).reduce((a, b) => a + b)) / x.visitors).toFixed(2),
    'meal lost sat', avg(sat, (x) => x.foodLost[1]! / (x.foodLost[1]! + x.food[0]![1]! + x.food[1]![1]!)).toFixed(3),
    'wk', avg(wk, (x) => x.foodLost[1]! / (x.foodLost[1]! + x.food[0]![1]! + x.food[1]![1]!)).toFixed(3),
    'serious sat', avg(sat, (x) => (x.incidents.some((i) => i.kind !== 'vandalism') ? 1 : 0)).toFixed(3), 'wk', avg(wk, (x) => (x.incidents.some((i) => i.kind !== 'vandalism') ? 1 : 0)).toFixed(3),
    'tension', avg(sat, (x) => x.peakTension[2]!).toFixed(0), avg(wk, (x) => x.peakTension[2]!).toFixed(0), 'sat', avg(sat, (x) => x.satisfaction).toFixed(1), avg(wk, (x) => x.satisfaction).toFixed(1));
}
const lines: Record<string, number> = {};
for (const r of rs) for (const d of r.days) for (const [k, v] of Object.entries(d.satisfactionLines)) lines[k] = (lines[k] ?? 0) + v / rs.length / 12;
console.log(Object.entries(lines).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
