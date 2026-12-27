export interface Target { id: string; name: string; goal: string; measured: string; hit: boolean; gap: string }

/** Turns the lab's metrics into the spec's target list. */
export function checkTargets(m: Record<string, number>): Target[] {
  const out: Target[] = [];
  const num = (x: number, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const usd = (x: number, d = 2) => `${x < 0 ? '-' : ''}$${num(Math.abs(x), d)}`;
  const mil = (x: number) => `${x < 0 ? '-' : ''}$${num(Math.abs(x) / 1e6, 2)}M`;
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  const range = (id: string, name: string, key: string, lo: number, hi: number, f: (x: number) => string) => {
    const x = m[key]!;
    const hit = x >= lo && x <= hi;
    const goal = lo === -Infinity ? `at most ${f(hi)}` : hi === Infinity ? `at least ${f(lo)}` : `${f(lo)} to ${f(hi)}`;
    out.push({ id, name, goal, measured: f(x), hit, gap: hit ? '' : x < lo ? `${f(lo - x)} under` : `${f(x - hi)} over` });
  };
  const rule = (id: string, name: string, goal: string, measured: string, hit: boolean) => out.push({ id, name, goal, measured, hit, gap: hit ? '' : 'see measured value' });

  range('1a', 'Season attendance', 'visitors', 1_000_000, 1_050_000, num);
  range('1b', 'Fine Saturday attendance', 'fineSaturday', 115_000, 125_000, num);
  rule('1c', 'Parking cap binds on good Saturdays, not weekdays', 'fills on most fine Saturdays, never on Mon to Thu', `${pct(m.fineSaturdayFull!)} of fine Saturdays, ${pct(m.weekdayFull!)} of weekdays`, m.fineSaturdayFull! > 0.5 && m.weekdayFull! < 0.01);
  range('2a', 'Food spend per head', 'foodPerHead', 8.5, 9.5, usd);
  range('2b', 'Midway spend per head', 'ridesPerHead', 3, 3.5, usd);
  range('2c', 'Gate yield per head', 'gateYield', 6.5, 8, usd);
  range('3a', 'Baseline net before loan', 'net', 300_000, 600_000, mil);
  range('3b', 'Losing seasons', 'lossRate', 0.2, 0.35, pct);
  const rates = [100, 125, 150, 175, 200, 225, 250, 300];
  const best = rates.reduce((a, b) => (m[`c${b}_total`]! > m[`c${a}_total`]! ? b : a));
  rule('4a', 'Five-season net peaks at', '15% to 20%', `${best / 10}% (${mil(m[`c${best}_total`]!)})`, best >= 150 && best <= 200);
  rule('4b', '25% and above earn less than the peak', 'lower', `25%: ${mil(m.c250_total!)}, 30%: ${mil(m.c300_total!)}`, m.c250_total! < m[`c${best}_total`]! && m.c300_total! < m[`c${best}_total`]!);
  rule('4c', '10% leaves money behind but lifts reputation', 'less net, more reputation than 15%', `${mil(m.c100_total! - m.c150_total!)} net, ${(m.c100_rep! - m.c150_rep! >= 0 ? '+' : '')}${(m.c100_rep! - m.c150_rep!).toFixed(3)} reputation`, m.c100_total! < m.c150_total! && m.c100_rep! > m.c150_rep! + 0.005);
  rule('4d', 'Iconic vendors remaining at 30% after two winters', 'at most 7 of 14', `${m.c300_iconic2!.toFixed(1)} of 14`, m.c300_iconic2! <= 7);
  range('5a', 'No security, packed Saturday: serious incident', 'satNone', 0.6, Infinity, pct);
  range('5b', 'No security, quiet Tuesday: serious incident', 'tueNone', -Infinity, 0.2, pct);
  range('5c', 'Sensible coverage, packed Saturday', 'satSensible', -Infinity, 0.08, pct);
  range('5d', 'Sensible coverage, share of expenses', 'sensibleShare', 0.04, 0.07, pct);
  const wk = ['Mon', 'Tue', 'Wed', 'Thu'], we = ['Fri', 'Sat', 'Sun'];
  rule('6', 'One park-and-ride lot by day', 'pays Fri to Sun, loses Mon to Thu', [...wk, ...we].map((d) => `${d} ${usd(m[`pr_${d}`]!, 0)}`).join(', '), wk.every((d) => m[`pr_${d}`]! < 0) && we.every((d) => m[`pr_${d}`]! > 0));
  rule('7a', 'Mid-tier act (Tuesday)', 'near break-even on tickets, positive overall', `${usd(m.con_Tuesday_mid_own!, 0)} tickets, ${usd(m.con_Tuesday_mid_all!, 0)} overall`, Math.abs(m.con_Tuesday_mid_own!) < 20_000 && m.con_Tuesday_mid_all! > 0);
  rule('7b', 'Top act', 'loses on tickets, worth it only with spare capacity', `${usd(m.con_Tuesday_top_own!, 0)} tickets; overall Tue ${usd(m.con_Tuesday_top_all!, 0)}, Sat ${usd(m.con_Saturday_top_all!, 0)}`, m.con_Tuesday_top_own! < 0 && m.con_Tuesday_top_all! > 0 && m.con_Saturday_top_all! < 0);
  range('8a', 'balanced pays off by year 5', 'balanced_paid5', 0.7, Infinity, pct);
  range('8b', 'baseline misses a payment', 'baseline_missed', 0.4, Infinity, pct);
  range('8c', 'greedy fired by year 4', 'greedy_fired4', 0.6, Infinity, pct);
  rule('8d', 'no_security does clearly worse than balanced', 'much lower payoff rate', `${pct(m.no_security_paid5!)} against ${pct(m.balanced_paid5!)}`, m.no_security_paid5! < m.balanced_paid5! - 0.2);
  range('9a', 'Chaperone rule: fewer unsupervised teens', 'chapTeens', 0.55, 0.65, pct);
  range('9b', 'Chaperone rule: evening attendance lost', 'chapEvening', 0.03, 0.06, pct);
  rule('9c', 'Chaperone rule: revenue and tension', 'modest cost, clear drop', `${pct(m.chapIncome!)} of day income; peak tension ${m.chapTensionBefore!.toFixed(0)} to ${m.chapTensionAfter!.toFixed(0)}, serious incidents ${pct(m.chapSeriousBefore!)} to ${pct(m.chapSeriousAfter!)}`, m.chapIncome! > 0 && m.chapIncome! < 0.03 && m.chapTensionAfter! < m.chapTensionBefore! - 10);
  range('10a', 'Hot day: drinks per head against a fine day', 'hotDrinks_Saturday', 0.25, 0.4, pct);
  range('10b', 'Hot day: all food per head', 'hotFood_Saturday', -0.02, 0.08, pct);
  rule('10c', 'Hot day: attendance', 'down about 13%', `${pct(m.hotVersusRest!)} against all other days, ${pct(m.hotVisitors_Saturday!)} against a fine Saturday`, m.hotVersusRest! > -0.16 && m.hotVersusRest! < -0.1 || Math.abs(m.hotVisitors_Saturday! + 0.13) < 0.03);
  rule('11', 'Rain day against a fine day', 'outdoor stands down 25% or more, indoor up, rides sharply down', `outdoor ${pct(m.rainOut_Saturday!)}, indoor ${pct(m.rainIn_Saturday!)}, rides ${pct(m.rainRides_Saturday!)}`, m.rainOut_Saturday! <= -0.25 && m.rainIn_Saturday! > 0 && m.rainOut_Tuesday! <= -0.25 && m.rainIn_Tuesday! > 0 && m.rainRides_Saturday! < -0.35);
  rule('12a', 'Lunch and dinner windows', 'at least 45% of meal sales', `Tue ${pct(m.rushTue!)}, Sat ${pct(m.rushSat!)}`, Math.min(m.rushTue!, m.rushSat!) >= 0.45);
  rule('12b', 'Meal sales lost to queues', '5% to 10% Saturday, almost none weekday', `Sat ${pct(m.lostSat!)}, Tue ${pct(m.lostTue!)}`, m.lostSat! >= 0.05 && m.lostSat! <= 0.1 && m.lostTue! < 0.015);
  rule('13', 'Cooling stations (2)', 'pay on hot busy days, not on mild days', `hot Sat ${usd(m.cool_HotSaturday_2!, 0)}, hot Tue ${usd(m.cool_HotTuesday_2!, 0)}, mild Sat ${usd(m.cool_MildSaturday_2!, 0)}, mild Tue ${usd(m.cool_MildTuesday_2!, 0)}`, m.cool_HotSaturday_2! > 0 && m.cool_MildSaturday_2! < 0 && m.cool_MildTuesday_2! < 0);
  rule('14', 'Too few RV hookups', 'clearly lower return of established and iconic vendors', `40 hookups ${pct(m.rv40!)}, 70 hookups ${pct(m.rv70!)}, 90 hookups ${pct(m.rv90!)}`, m.rv40! < m.rv90! - 0.1);
  return out;
}

/** Targets that gave way, by id, with the reason. Empty means every target is met. */
export const KNOWN_MISSES: Record<string, string> = {};
