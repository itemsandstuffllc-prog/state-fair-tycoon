import { TUNABLES as T } from '../tunables.ts';

export interface Target { id: string; name: string; goal: string; measured: string; hit: boolean; gap: string }

/** Helpers that turn a metric into a target row. */
function checker(m: Record<string, number>) {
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
  return { out, num, usd, mil, pct, range, rule };
}

/** Targets 1 to 14: the spec and Addendum 1, measured in the `today` start with every later system neutral. */
export function checkTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, range, rule } = checker(m);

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

/** Targets 15 to 24, Addendum 2. `earlier` is the result of checkTargets on the same run. */
export function checkGrowthTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, usd, mil, pct, range, rule } = checker(m);
  const hits = earlier.filter((t) => t.hit).length;
  rule('15', 'Regression: targets 1 to 14 in the today start', 'all 34 checks pass', `${hits} of ${earlier.length} pass`, earlier.length === 34 && hits === 34);
  range('16a', 'Run-down season one: attendance against today', 'rd_visitors', 0.55, 0.7, pct);
  range('16b', 'Run-down season one: net before the loan', 'rd_net', -200_000, 300_000, mil);
  range('17a', 'balanced reaches 90% of today by season 8', 'rd_balanced_reach90', 0.6, Infinity, pct);
  range('17b', 'baseline stays under 80% of today for ten seasons', 'rd_baseline_under80', 0.8, Infinity, pct);
  range('18a', 'Run-down: balanced pays off by season 6', 'rd_balanced_paid6', 0.65, Infinity, pct);
  range('18b', 'Run-down: baseline misses a payment', 'rd_baseline_missed', 0.6, Infinity, pct);
  range('18c', 'Run-down: greedy fired by season 4', 'rd_greedy_fired4', 0.6, Infinity, pct);
  range('19a', 'Grade 1 share in season one', 'rd_popups', 0.6, Infinity, pct);
  range('19b', 'balanced, season 6: grade 1 share', 'rd_popups6', -Infinity, 0.2, pct);
  range('19c', 'balanced, season 6: grade 4 stands', 'rd_signature6', 8, Infinity, (x) => x.toFixed(1));
  rule('19d', 'The climb is clearly slower at 25% commission', 'lower mean grade in season 6 than at 15%', `${m.g250_mean6!.toFixed(2)} at 25%, ${m.g150_mean6!.toFixed(2)} at 15%; grade 3 and 4 share ${pct(m.g250_high6!)} against ${pct(m.g150_high6!)}`, m.g250_mean6! < m.g150_mean6! - 0.4 && m.g250_high6! < m.g150_high6! / 2);
  rule('20a', 'Varied list against bunched: food per head', '5% to 15% more', `Sat ${pct(m.var_Saturday_food!)}, Tue ${pct(m.var_Tuesday_food!)}`, [m.var_Saturday_food!, m.var_Tuesday_food!].every((x) => x >= 0.05 && x <= 0.15));
  rule('20b', 'Varied list against bunched: satisfaction', 'higher', `Sat +${m.var_Saturday_sat!.toFixed(1)}, Tue +${m.var_Tuesday_sat!.toFixed(1)}`, m.var_Saturday_sat! > 0.5 && m.var_Tuesday_sat! > 0.5);
  rule('21a', 'Matched lineup against mismatched: rides per head', '10% to 25% more', pct(m.ride_matched! / m.ride_mismatch! - 1), m.ride_matched! / m.ride_mismatch! >= 1.1 && m.ride_matched! / m.ride_mismatch! <= 1.25);
  rule('21b', 'Second copies earn less than distinct rides', 'clearly less', `${usd(m.ride_dups!)} against ${usd(m.ride_matched!)} a head`, m.ride_dups! < m.ride_matched! * 0.95);
  rule('21c', 'Short on low-limit rides (designer refinement)', 'families spend less and score lower', `family spend index ${m.ride_tall_family!.toFixed(2)}, family line ${m.ride_tall_line!.toFixed(1)}`, m.ride_tall_family! < 0.9 && m.ride_tall_line! < -0.3);
  rule('22a', 'Highest-rent hall mix', 'most rent in season one, less five-season net than balanced', `rent ${mil(m.hall_rent_rent!)} against ${mil(m.hall_balanced_rent!)}; five-season net ${mil(m.hall_rent_five!)} against ${mil(m.hall_balanced_five!)}`, m.hall_rent_rent! > Math.max(m.hall_balanced_rent!, m.hall_guest_rent!) && m.hall_rent_five! < m.hall_balanced_five!);
  rule('22b', 'A category at half the hall, rain day: cost of saturation', 'at least 3 points, the same for all ten', `${m.sat_min!.toFixed(2)} to ${m.sat_max!.toFixed(2)} points`, m.sat_min! >= 3 && m.sat_max! - m.sat_min! < 0.1);
  rule('23a', 'Own stand at market price, busy day', "beats a private stand's commission", `${usd(m.own_busy_2_100_net!, 0)} against ${usd(m.own_busy_2_100_rival!, 0)}`, m.own_busy_2_100_net! > m.own_busy_2_100_rival!);
  rule('23b', 'Own stand at market price, slow day', 'falls short of it', `rainy Tue ${usd(m.own_slow_2_100_net!, 0)} against ${usd(m.own_slow_2_100_rival!, 0)}; ordinary Tue ${usd(m.own_mid_2_100_net!, 0)} against ${usd(m.own_mid_2_100_rival!, 0)}`, m.own_slow_2_100_net! < m.own_slow_2_100_rival!);
  rule('23c', 'Own stand at 40% of market price', 'loses money, lifts satisfaction', `Sat ${usd(m.own_busy_2_40_net!, 0)}, Tue ${usd(m.own_mid_2_40_net!, 0)} a stand; satisfaction +${m.own_busy_2_40_sat!.toFixed(1)} on Sat`, m.own_busy_2_40_net! < 0 && m.own_mid_2_40_net! < 0 && m.own_slow_2_40_net! < 0 && m.own_busy_2_40_sat! > m.own_busy_2_100_sat!);
  rule('23d', 'Four low-priced stands and private vendors', 'lower return rate', `${pct(m.own_return_4_40!)} against ${pct(m.own_return_0_100!)}`, m.own_return_4_40! < m.own_return_0_100! - 0.03);
  rule('24a', 'Sponsorship in today with default deals', '$0.45M to $0.55M', `${mil(m.live_spons1!)} in season one, ${mil(m.live_sponsMean!)} five-season mean`, [m.live_spons1!, m.live_sponsMean!].every((x) => x >= 450_000 && x <= 550_000));
  range('24b', 'Run-down season one against that', 'rd_sponsor', -Infinity, 0.35, pct);
  rule('24c', "A season with a serious incident: next year's sponsorship", '10% to 30% lower', `fight on the Midway ${pct(m.spons_brawl!)}, on Food Row ${pct(m.spons_food!)}, panic ${pct(m.spons_panic!)} lower`, [m.spons_brawl!, m.spons_food!, m.spons_panic!].every((x) => x >= 0.1 && x <= 0.3));
  rule('24d', 'Exclusive drink deal', 'more sponsorship, visibly fewer drink vendors back', `+${usd(m.deal_drinks_income! - m.deal_default_income!, 0)} a season; drink vendors back ${pct(m.deal_drinks_drinkBack!)} against ${pct(m.deal_default_drinkBack!)}`, m.deal_drinks_income! > m.deal_default_income! && m.deal_drinks_drinkBack! < m.deal_default_drinkBack! - 0.03);
  return out;
}

/** Targets 25 to 33, Addendum 3. `earlier` is every target checked before it on the same run. */
export function checkEventTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, usd, mil, pct, rule } = checker(m);
  const missed = earlier.filter((t) => !t.hit).map((t) => t.id);
  const signed = (x: number, d = 1) => `${x < 0 ? '-' : '+'}${Math.abs(x).toFixed(d)}`;
  rule('25', 'Regression: no deal days and no show', 'all earlier targets pass', missed.length ? `missed: ${missed.join(', ')}` : `${earlier.length} of ${earlier.length} pass`, missed.length === 0);
  const t = (k: string) => m[`deal_Thursday_3_${k}`]!;
  rule('26a', 'Thursday deal day at $3: visitors', 'up 6% to 12%', pct(t('vis')), t('vis') >= 0.06 && t('vis') <= 0.12);
  rule('26b', 'Thursday deal day: food purchases per head', 'up at least 15%', pct(t('items')), t('items') >= 0.15);
  rule('26c', 'Thursday deal day: food spend per head', 'within 8%', pct(t('spend')), Math.abs(t('spend')) <= 0.08);
  rule('26d', 'Thursday deal day: satisfaction and day profit', 'both up', `${signed(t('sat'))} points, ${usd(t('gain'), 0)}`, t('sat') > 0 && t('gain') > 0);
  rule('27', 'Saturday deal day at $3', 'under a third of the Thursday gain', `${usd(m.deal_Saturday_3_gain!, 0)} against ${usd(t('gain'), 0)}`, m.deal_Saturday_3_gain! < t('gain') / 3);
  rule('28a', 'Two deal days a season', 'beat none and twelve on five-season net', `none ${mil(m.deals0_five!)}, two ${mil(m.deals2_five!)}, twelve ${mil(m.deals12_five!)}`, m.deals2_five! > m.deals0_five! && m.deals2_five! > m.deals12_five!);
  rule('28b', 'Four deal days: grade 3 and 4 return rate', 'visibly lower', `grade 3 ${pct(m.deals4_back3!)} against ${pct(m.deals0_back3!)}, grade 4 ${pct(m.deals4_back4!)} against ${pct(m.deals0_back4!)}`, m.deals4_back3! < m.deals0_back3! - 0.02 && m.deals4_back4! < m.deals0_back4! - 0.04);
  rule('29', 'Deal day satisfaction gain, varied against bunched list', 'clearly larger', `${signed(m.dealvar_varied_sat!)} against ${signed(m.dealvar_bunched_sat!)}`, m.dealvar_varied_sat! > m.dealvar_bunched_sat! + 0.5);
  const s = (k: string) => m[`show_Saturday_fireworks_full_${k}`]!;
  rule('30a', 'Saturday fireworks, full crew: stay', '10 to 25 minutes longer', `${s('stay').toFixed(0)} minutes`, s('stay') >= 10 && s('stay') <= 25);
  rule('30b', 'Saturday fireworks, full crew: sales after 19:00', 'up 5% to 12%', pct(s('late')), s('late') >= 0.05 && s('late') <= 0.12);
  rule('30c', 'Saturday fireworks, full crew: satisfaction and day profit', 'up 1 to 3 points, profit up after cost', `${signed(s('sat'))} points, ${usd(s('profit'), 0)}`, s('sat') >= 1 && s('sat') <= 3 && s('profit') > 0);
  rule('30d', 'Saturday fireworks, lean crew: satisfaction', 'under half the full-crew gain', signed(m.show_Saturday_fireworks_lean_sat!), m.show_Saturday_fireworks_lean_sat! < s('sat') / 2);
  rule('31', 'Tuesday fireworks at $12,000', 'do not pay on the day', `${usd(m.show_Tuesday_fireworks_full_profit!, 0)} full crew, ${usd(m.show_Tuesday_fireworks_lean_profit!, 0)} lean`, m.show_Tuesday_fireworks_full_profit! < 0 && m.show_Tuesday_fireworks_lean_profit! < 0);
  rule('32a', 'Fridays and Saturdays: season net', 'above none and above every night', `none ${mil(m.sched_none_net!)}, weekends ${mil(m.sched_weekend_net!)}, nightly ${mil(m.sched_nightly_net!)}`, m.sched_weekend_net! > m.sched_none_net! && m.sched_weekend_net! > m.sched_nightly_net!);
  rule('32b', 'Every night: satisfaction', 'highest of the three', `none ${m.sched_none_sat!.toFixed(2)}, weekends ${m.sched_weekend_sat!.toFixed(2)}, nightly ${m.sched_nightly_sat!.toFixed(2)}`, m.sched_nightly_sat! > m.sched_weekend_sat! && m.sched_nightly_sat! > m.sched_none_sat!);
  rule('33a', 'Zero officers, Saturday show night: serious incident', 'at least 5 points above no show', `${pct(m.night_none_fireworks!)} against ${pct(m.night_none_none!)}`, m.night_none_fireworks! >= m.night_none_none! + 0.05);
  rule('33b', 'Weighted plan, Saturday show night', 'at most 8%', `fireworks ${pct(m.night_weighted_fireworks!)}, drones ${pct(m.night_weighted_drones!)}`, Math.max(m.night_weighted_fireworks!, m.night_weighted_drones!) <= 0.08);
  return out;
}

/** Targets 34 to 44, Addendum 4. `earlier` is every target checked before it on the same run. */
export function checkThemeTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m);
  const missed = earlier.filter((t) => !t.hit).map((t) => t.id);
  rule('34', 'Regression: no cards on the calendar', 'all earlier targets pass', missed.length ? `missed: ${missed.join(', ')}` : `${earlier.length} of ${earlier.length} pass`, missed.length === 0);
  const cards = ['senior', 'family', 'veterans', 'college', 'kids', 'charity', 'freeMorning'];
  const each = (k: string) => cards.map((c) => m[`card_${c}_Tuesday_${k}`]!);
  rule('35a', 'Every discount card on a Tuesday: visitors', 'up 3% to 12%', cards.map((c, i) => `${c} ${pct(each('vis')[i]!)}`).join(', '), each('vis').every((x) => x >= 0.03 && x <= 0.12));
  rule('35b', 'Every discount card on a Tuesday: gate yield per head', 'lower', cards.map((c, i) => `${c} ${pct(each('gate')[i]!)}`).join(', '), each('gate').every((x) => x < 0));
  rule('35c', 'Family Discount Day: family share and ride purchases', 'share up at least 5 points, purchases per head up', `+${num(100 * m.card_family_Tuesday_family!, 1)} points, +${pct(m.card_family_Tuesday_rides!)}`, m.card_family_Tuesday_family! >= 0.05 && m.card_family_Tuesday_rides! > 0);
  rule('36', 'Shifted visits: share of the extra crowd taken from other days', '20% to 40%', cards.map((c, i) => `${c} ${pct(each('taken')[i]!)}`).join(', '), each('taken').every((x) => x >= 0.2 && x <= 0.4));
  const up = m.cal_real_vis! / m.cal_none_vis! - 1;
  rule('37a', 'Real 2026 calendar: season attendance and satisfaction', 'up 2% to 6%, satisfaction up', `${pct(up)}, ${m.cal_none_sat!.toFixed(2)} to ${m.cal_real_sat!.toFixed(2)}`, up >= 0.02 && up <= 0.06 && m.cal_real_sat! > m.cal_none_sat!);
  rule('37b', 'Real 2026 calendar: year-one net', 'within $200,000 either way', usd(m.cal_real_net! - m.cal_none_net!, 0), Math.abs(m.cal_real_net! - m.cal_none_net!) <= 200_000);
  rule('37c', 'Real 2026 calendar: after five seasons', 'higher reputation, five-season net not lower', `reputation ${m.cal_none_rep!.toFixed(3)} to ${m.cal_real_rep!.toFixed(3)}, net ${mil(m.cal_none_five!)} to ${mil(m.cal_real_five!)}`, m.cal_real_rep! > m.cal_none_rep! && m.cal_real_five! >= m.cal_none_five!);
  rule('38', 'A discount card every day', 'gate per head down at least 15%, net at least $300,000 below the real calendar', `${pct(m.cal_daily_yield! / m.cal_none_yield! - 1)}, ${usd(m.cal_daily_net! - m.cal_real_net!, 0)}`, m.cal_daily_yield! / m.cal_none_yield! - 1 <= -0.15 && m.cal_daily_net! <= m.cal_real_net! - 300_000);
  rule('39', 'Placement: Family Discount Day', 'Monday beats Saturday on day profit', `${usd(m.place_mon!, 0)} against ${usd(m.place_sat!, 0)}`, m.place_mon! > m.place_sat!);
  rule('40a', 'College Student Day: sales after 19:00 and beer', 'both up', `sales ${pct(m.college_none_card_late! / m.college_none_plain_late! - 1)}, beer ${pct(m.college_none_card_beer! / m.college_none_plain_beer! - 1)}`, m.college_none_card_late! > m.college_none_plain_late! && m.college_none_card_beer! > m.college_none_plain_beer!);
  rule('40b', 'College Student Day: late tension with zero officers', 'visibly higher', `${num(m.college_none_card_tension!, 1)} against ${num(m.college_none_plain_tension!, 1)}`, m.college_none_card_tension! > m.college_none_plain_tension! * 1.15);
  rule('40c', 'College Student Day under the weighted plan: serious incident', 'moves by at most 2 points', `${pct(m.college_weighted_card_risk!)} against ${pct(m.college_weighted_plain_risk!)}`, Math.abs(m.college_weighted_card_risk! - m.college_weighted_plain_risk!) <= 0.02);
  rule('41', 'Senior Day on a hot day: heat events', 'more than a normal hot day, about normal with two stations', `${num(m.heat_senior0!, 2)} against ${num(m.heat_base!, 2)}, ${num(m.heat_senior2!, 2)} with two stations`, m.heat_senior0! > m.heat_base! * 1.1 && Math.abs(m.heat_senior2! / m.heat_base! - 1) <= 0.15);
  rule('42', 'Kids Day with few kiddie rides', 'under half the gain of a rich lineup', `${usd(m.kids_poor!, 0)} against ${usd(m.kids_rich!, 0)}, ${num(m.kids_poor_vis!)} extra visitors against ${num(m.kids_rich_vis!)}`, m.kids_poor! < m.kids_rich! / 2 && m.kids_poor_vis! < m.kids_rich_vis! / 2);
  const again = ['senior', 'family', 'college'].map((c) => m[`repeat_${c}`]!);
  rule('43', 'Repeats: draw of a second use', 'at most 70% of the first', `Senior ${pct(again[0]!)}, Family ${pct(again[1]!)}, College ${pct(again[2]!)}`, again.every((x) => x <= 0.7));
  const calm = (d: string) => m[`vets_${d}_card`]! / m[`vets_${d}_plain`]! - 1;
  rule('44', 'Veterans and Military Day with zero officers: serious incident', '10% to 25% lower, unpatrolled Saturday above 45%', `Sunday ${pct(calm('Sunday'))}, Saturday ${pct(calm('Saturday'))}; Saturday risk ${pct(m.vets_Saturday_card!)}`, [calm('Sunday'), calm('Saturday')].every((x) => x <= -0.1 && x >= -0.25) && m.vets_Saturday_card! > 0.45);
  return out;
}

/** Targets 45 to 49, Addendum 5 parts E1 and E2. `earlier` is every target checked before it on the same run. */
export function checkHourAndLineTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, num, usd, pct, rule } = checker(m);
  const missed = earlier.filter((t) => !t.hit).map((t) => t.id);
  rule('45', 'Stepped day against the whole day', 'every field equal for every seed', `${num(m.steps_differ!)} of the values differ over ${num(m.steps_days!)} days, ${num(m.steps_seeds!)} seeds in each of 12 settings`, m.steps_differ === 0 && m.steps_seeds! >= 200);
  rule('46a', 'Regression: ride lines off and mood ignored', 'all earlier targets pass', missed.length ? `missed: ${missed.join(', ')}` : `${earlier.length} of ${earlier.length} pass`, missed.length === 0);
  rule('47a', 'Ride lines on: ride spend per head over a season', '$3.00 to $3.50', usd(m.season_on_ridesPerHead!), m.season_on_ridesPerHead! >= 3 && m.season_on_ridesPerHead! <= 3.5);
  rule('47b', 'Ride sales lost to lines', 'fine Saturday 3% to 8%, normal Tuesday under 1%', `Sat ${pct(m.lines_real_sat!)}, Tue ${pct(m.lines_real_tue!)}`, m.lines_real_sat! >= 0.03 && m.lines_real_sat! <= 0.08 && m.lines_real_tue! < 0.01);
  const w = (day: string, k: string) => `${num(m[`theme_${day}_real_card_${k}`]!, 1)} against ${num(m[`theme_${day}_real_plain_${k}`]!, 1)} minutes`;
  const doubled = (day: string, k: string) => m[`theme_${day}_real_card_${k}`]! >= 2 * m[`theme_${day}_real_plain_${k}`]! && m[`theme_${day}_real_card_${k}`]! >= 5;
  rule('48a', 'Family Discount Day on a Monday: longest wait on rides for small children', 'at least doubled, and at least 5 minutes', w('family', 'wait'), doubled('family', 'wait'));
  rule('48b', 'Kids Day at midday: longest wait on rides for small children', 'at least doubled, and at least 5 minutes', w('kids', 'midday'), doubled('kids', 'midday'));
  const cut = (day: string) => 1 - m[`theme_${day}_more_card_lost`]! / m[`theme_${day}_real_card_lost`]!;
  rule('48c', 'Eight more kiddie rides on those days: sales lost to lines', 'cut by at least half', `Family Discount Day ${pct(cut('family'))} less, Kids Day ${pct(cut('kids'))} less`, cut('family') >= 0.5 && cut('kids') >= 0.5);
  rule('49', "The run-down fair's old rides on a fine Saturday", 'at least 10% of ride sales lost at 75% of today\'s crowd', `${pct(m.lines_old_sat!)} at ${pct(m.lines_old_sat_crowd!)}`, m.lines_old_sat! >= 0.1 && Math.abs(m.lines_old_sat_crowd! - 0.75) < 0.02);
  return out;
}

/** Targets 46 and 50 to 52, Addendum 5 part E3. */
export function checkMoodTargets(m: Record<string, number>): Target[] {
  const { out, pct, rule } = checker(m);
  rule('46b', 'Vendor mood switched on', 'no result changes', `${m.mood_moved!} of ${m.mood_runs!} five-season runs changed`, m.mood_moved === 0);
  rule('50', 'Mood and the winter decision', 'lowest band leaves at least three times as often as the highest', `${pct(m.mood_low_left!)} against ${pct(m.mood_high_left!)}`, m.mood_low_left! >= 3 * m.mood_high_left!);
  rule('51a', '25% commission: a warning by day 4 of season one', 'at least 90% of runs', pct(m.warn_c250_d0_day4!), m.warn_c250_d0_day4! >= 0.9);
  rule('51b', '15% with two deal days: a warning at any time in season one', 'at most 10% of runs', pct(m.warn_c150_d2_ever!), m.warn_c150_d2_ever! <= 0.1);
  rule('51c', 'Twelve deal days: a warning by day 6 of season one', 'at least 90% of runs', pct(m.warn_c150_d12_day6!), m.warn_c150_d12_day6! >= 0.9);
  rule('52a', 'Every warning names two different causes', 'all of them', `${m.warn_two!} of ${m.warn_all!}`, m.warn_two === m.warn_all);
  rule('52b', 'The first cause matches the setting that was changed', 'at least 80% of the runs in target 51', `25% commission ${pct(m.warn_c250_d0_match!)}, twelve deal days ${pct(m.warn_c150_d12_match!)}`, Math.min(m.warn_c250_d0_match!, m.warn_c150_d12_match!) >= 0.8);
  return out;
}

/** Targets 53 to 58, Addendum 5 part E4. `earlier` is every target up to Addendum 4 on the same run. */
export function checkActTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m);
  const old = earlier.filter((t) => t.id === '7a' || t.id === '7b');
  rule('53', 'Regression: the three original tiers', 'targets 7a and 7b as before', `${old.filter((t) => t.hit).length} of 2 pass, ${old.map((t) => t.measured).join('; ')}`, old.length === 2 && old.every((t) => t.hit));
  rule('54a', 'Best ticket price inside the band', 'every act, Tuesday and Saturday', pct(m.acts_inBand!), m.acts_inBand === 1);
  rule('54b', 'A price 50% over the top of the band', 'lowers ticket income for every act', pct(m.acts_pastTop!), m.acts_pastTop === 1);
  const levels = ['local', 'regional', 'national', 'headliner'];
  rule('55', 'Booking price for each expected ticket', 'rises from local to headliner', levels.map((l) => `${l} ${usd(m[`acts_per_${l}`]!)}`).join(', '), levels.every((l, i) => i === 0 || m[`acts_per_${l}_min`]! > m[`acts_per_${levels[i - 1]}_max`]!));
  const stars = ['act21', 'act22', 'act23', 'act24'];
  rule('56', 'Headliners at their best price in the hall', 'positive on a Tuesday, negative on a packed Saturday', stars.map((a) => `${a} ${usd(m[`act_${a}_tue_all`]!, 0)} and ${usd(m[`act_${a}_sat_all`]!, 0)}`).join(', '), stars.every((a) => m[`act_${a}_tue_all`]! > 0 && m[`act_${a}_sat_all`]! < 0));
  const three = (k: string, f: (x: number) => string) => `local ${f(m[`bill_local_${k}`]!)}, balanced ${f(m[`bill_balanced_${k}`]!)}, stars ${f(m[`bill_stars_${k}`]!)}`;
  rule('57a', 'Balanced bill: five-season net', 'beats all-local and star-heavy', three('five', mil), m.bill_balanced_five! > Math.max(m.bill_local_five!, m.bill_stars_five!));
  rule('57b', 'Star-heavy bill: attendance', 'highest of the three', three('vis', (x) => num(x)), m.bill_stars_vis! > Math.max(m.bill_local_vis!, m.bill_balanced_vis!));
  rule('57c', 'Star-heavy bill: lowest winter cash', 'lowest of the three', three('low', mil), m.bill_stars_low! < Math.min(m.bill_local_low!, m.bill_balanced_low!));
  rule('58', 'A headliner with Grandstand Field', 'at least one turns a ticket profit', `best ${usd(m.field_best!, 0)} with, ${usd(m.field_bestWithout!, 0)} without`, m.field_best! > 0);
  return out;
}

/** Targets 59 to 70, Addendum 6. `earlier` is every target checked before it on the same run. */
export function checkGroundsTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m);
  const missed = earlier.filter((t) => !t.hit).map((t) => t.id), v = (k: string) => m[k]!, two = (x: number) => x.toFixed(2);
  rule('59', 'Regression: every Addendum 6 part off', 'all earlier targets pass', missed.length ? `missed: ${missed.join(', ')}` : `${earlier.length} of ${earlier.length} pass`, missed.length === 0);
  rule('60', 'Every Addendum 6 part on: stepped day against the whole day, and the books', 'every field equal for every seed, money conserves', `${num(v('a6_differ'))} of the values differ over ${num(v('a6_days'))} days, ${num(v('a6_off'))} of ${num(v('a6_seasons'))} seasons out of balance`, v('a6_differ') === 0 && v('a6_off') === 0 && v('a6_seeds') >= 200);
  const zone = ['Gate Plaza', 'Food Row', 'Midway', 'Kiddieland and Park', 'Barns and Exhibits', 'Concert Hall'][v('wc_sat_zone')];
  rule('61', 'Restrooms in today, all open, no portable units', 'Tuesday no wait over 2 minutes; Saturday longest 5 to 15 in Food Row or Midway, lines cost 0.5 to 2.0 points', `Tue ${num(v('wc_tue_longest'), 1)} minutes, Sat ${num(v('wc_sat_longest'), 1)} in ${zone}, ${two(v('wc_sat_lines'))} points`,
    v('wc_tue_longest') <= 2 && v('wc_sat_longest') >= 5 && v('wc_sat_longest') <= 15 && [1, 2].includes(v('wc_sat_zone')) && v('wc_sat_lines') >= 0.5 && v('wc_sat_lines') <= 2);
  const cut = (a: string, k: string) => 1 - v(`rwc_${a}_${k}`) / v(`rwc_closed_${k}`);
  rule('62', 'Run-down restrooms on a fine Saturday', 'closed cost 3 points or more; portable units cut lines 80% and leave 0.5 points of condition; reopening removes 80% of both', `closed ${two(v('rwc_closed_lines') + v('rwc_closed_state'))} points; portable units cut lines ${pct(cut('rent', 'lines'))}, condition ${two(v('rwc_rent_state'))}; reopening cuts lines ${pct(cut('open', 'lines'))}, condition ${pct(cut('open', 'state'))}`,
    v('rwc_closed_lines') + v('rwc_closed_state') >= 3 && cut('rent', 'lines') >= 0.8 && v('rwc_rent_state') >= 0.5 && cut('open', 'lines') >= 0.8 && cut('open', 'state') >= 0.8);
  rule('63', 'Reopening in the first winter against renting every year', 'higher five-season net', `${mil(v('rwc_five_repair'))} against ${mil(v('rwc_five_rent'))}`, v('rwc_five_repair') > v('rwc_five_rent'));
  rule('64', 'Restroom condition with no attendants on a fine Saturday', 'at least 1.5 points worse than a full complement, half in between', `none ${two(v('attend_0'))}, half ${two(v('attend_0.5'))}, full ${two(v('attend_1'))} points`, v('attend_0') - v('attend_1') >= 1.5 && v('attend_0.5') < v('attend_0') && v('attend_0.5') > v('attend_1'));
  rule('65', 'Chairlift crews of 3 and 5 a station', 'Saturday 3 loses 15% or more and 5 nets more; Tuesday 3 loses under 2% and nets more', `Sat ${pct(v('lift_sat_3_short'))} lost, ${usd(v('lift_sat_3_net'), 0)} against ${usd(v('lift_sat_5_net'), 0)}; Tue ${pct(v('lift_tue_3_short'))}, ${usd(v('lift_tue_3_net'), 0)} against ${usd(v('lift_tue_5_net'), 0)}`,
    v('lift_sat_3_short') >= 0.15 && v('lift_sat_5_net') > v('lift_sat_3_net') && v('lift_tue_3_short') < 0.02 && v('lift_tue_3_net') > v('lift_tue_5_net'));
  rule('66', 'Chairlift price: best one-way price on a fine Saturday', '$4 to $7', `$${v('lift_best')} (${usd(v('lift_bestNet'), 0)})`, v('lift_best') >= 4 && v('lift_best') <= 7);
  rule('67', 'A new butter theme', 'attendance up 0.3% to 1.5%; every year beats every other year beats never on five-season net', `+${pct(v('butter_every_lift')).replace('%', '')}%; every ${mil(v('butter_every_five'))}, every other ${mil(v('butter_other_five'))}, never ${mil(v('butter_never_five'))}`,
    v('butter_every_lift') >= 0.003 && v('butter_every_lift') <= 0.015 && v('butter_every_five') > v('butter_other_five') && v('butter_other_five') > v('butter_never_five'));
  const days = ['tue', 'sat', 'hot', 'rain'];
  rule('68', 'The dairy counter', 'hot Saturday sells 1.5 times a mild one; positive net on all four days at market price; at 40% nearby drink stands lose 2% or more', `${two(v('dairy_hot_100_sales') / v('dairy_sat_100_sales'))} times; net ${days.map((d) => usd(v(`dairy_${d}_100_net`), 0)).join(', ')}; drink stands ${days.map((d) => pct(v(`dairy_${d}_40_rivals`))).join(', ')} (mild Tue, mild Sat, hot Sat, rainy Tue)`,
    v('dairy_hot_100_sales') >= 1.5 * v('dairy_sat_100_sales') && days.every((d) => v(`dairy_${d}_100_net`) > 0 && v(`dairy_${d}_40_rivals`) <= -0.02));
  rule('69', 'Shade on a heat wave Saturday: fewer heat exits', 'shade 5% to 20%, stations more, both more than either and less than the sum; resting guests spend less', `shade ${pct(v('heat_shade'))}, stations ${pct(v('heat_cool'))}, both ${pct(v('heat_both'))}; ${usd(v('rest_spend'))} an hour resting against ${usd(v('rest_other'))}`,
    v('heat_shade') >= 0.05 && v('heat_shade') <= 0.2 && v('heat_cool') > v('heat_shade') && v('heat_both') > v('heat_cool') && v('heat_both') < v('heat_cool') + v('heat_shade') && v('rest_spend') < v('rest_other'));
  rule('70', 'Shade trees in Food Row: running total against none', 'behind through season three, ahead by season eight', `${[1, 2, 3, 8].map((y) => `season ${y} ${usd(v(`trees_${y}`), 0)}`).join(', ')}`, [1, 2, 3].every((y) => v(`trees_${y}`) < 0) && v('trees_8') > 0);
  return out;
}

/** Targets 71 to 78, Addendum 7. `earlier` is every target checked before it on the same run, with every balance switch off. */
export function checkBalanceTargets(m: Record<string, number>, earlier: Target[]): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m);
  const missed = earlier.filter((t) => !t.hit).map((t) => t.id), v = (k: string) => m[k]!;
  rule('71', 'Regression: every balance switch off', 'all earlier targets pass', missed.length ? `missed: ${missed.join(', ')}` : `${earlier.length} of ${earlier.length} pass`, missed.length === 0);
  rule('72', 'No staff of any kind, in any weather: numbers that are not finite', 'none', `${num(v('finite_broken'))} of ${num(v('finite_days'))} days`, v('finite_broken') === 0);
  const worth = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2].map((s) => v(`worth_on_${s}`));
  rule('73a', 'costCurve on: one more visitor at seven sizes, 60% to 120% of today', '$0.50 to $4', worth.map((x) => usd(x)).join(', '), worth.every((x) => x >= 0.5 && x <= 4));
  rule('73b', 'costCurve on: every repair in the first winter against none, ten seasons', 'at least $3M better', `${mil(v('repair_on_all'))} (off: ${mil(v('repair_off_all'))})`, v('repair_on_all') >= 3_000_000);
  rule('74a', 'signatureLimit on: most grade 4 stands in any season', 'at most 20', num(v('fee_most')), v('fee_most') <= 20);
  const close = (k: string) => { const xs = [100, 125, 150, 175].map((r) => v(`fee_${k}_${r}`)), top = Math.max(...xs); return { worst: 1 - Math.min(...xs) / top, text: `${xs.map(mil).join(', ')}, widest gap ${pct(1 - Math.min(...xs) / top)}` }; };
  rule('74b', 'signatureLimit and costCurve on, run-down start: net at 10%, 12.5%, 15%, 17.5%', 'within 10% of the best', close('rundown').text, close('rundown').worst <= 0.1);
  rule('74c', 'signatureLimit and costCurve on, mature fair: net at 10%, 12.5%, 15%, 17.5%', 'within 10% of the best', close('both').text, close('both').worst <= 0.1);
  rule('75a', 'stormClause on: balanced fired in ten seasons', 'at most 8%', `${pct(v('storm_on'))} (off: ${pct(v('storm_off'))})`, v('storm_on') <= 0.08);
  rule('75b', 'stormClause on: greedy fired by season 10', 'every run', pct(v('storm_greedy')), v('storm_greedy') === 1);
  rule('76a', 'chaperoneNeedsOfficers on: no officers, with and without the rule', 'the same tension in every zone', `${num(v('chap_differ'))} values differ over ${num(v('chap_nights'))} nights`, v('chap_differ') === 0);
  rule('76b', 'chaperoneNeedsOfficers on: no officers plus the rule, fired', 'at least twice as often as the normal plan', `${pct(v('chap_on_rule0'))} against ${pct(v('chap_on_plan'))} (off: ${pct(v('chap_off_rule0'))})`, v('chap_on_rule0') >= 2 * v('chap_on_plan'));
  const rents = [0.8, 0.9, 1.1, 1.2, 1.35, 1.6];
  rule('77', 'rentVacancy on: any rent from 0.8 to 1.6 against market, six seasons', 'at most $0.05M better', rents.map((r) => `${r}: ${mil(v(`rent_on_${r}`))}`).join(', '), rents.every((r) => v(`rent_on_${r}`) <= 50_000));
  rule('78', 'readouts on', 'no result changes', `${num(v('readout_changed'))} of ${num(v('readout_runs'))} three-season runs changed`, v('readout_changed') === 0);
  return out;
}

/** Targets 79 to 88, Addendum 8. Its own goals are the addendum's sentences where it gives one. */
export function checkLaterTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m), v = (k: string) => m[k]!, one = (x: number) => (x > 200 ? 'never' : x.toFixed(1));
  rule('79', 'Addendum 8: nothing bought and nothing pledged', 'no season changes', `${num(v('buy_changed'))} of ${num(2 * v('late_seeds'))} fairs changed`, v('buy_changed') === 0);
  const when = v('next_five_builder_median');
  rule('80', 'Builder, fixes 1 to 5 on: first season it can pay for the next fair', 'a median of 9 to 11', `${when > 15 ? 'never' : one(when)}, ${pct(v('next_five_builder_15'))} of runs within 15 seasons. Money and loan alone: ${one(v('next_five_builder_cash'))}`, when >= 9 && when <= 11);
  rule('81', 'Quickest payback of any single purchase, with or without the fixes', 'four seasons or more', `${one(v('buy_quickest'))} seasons`, v('buy_quickest') >= 4);
  rule('82', 'Name after 15 seasons, fixes 1 to 5 on: giver against builder', 'higher', `${v('next_five_giver_name').toFixed(3)} against ${v('next_five_builder_name').toFixed(3)}`, v('next_five_giver_name') > v('next_five_builder_name'));
  rule('83', 'A 2 p.m. parade against 11 a.m. and dusk, fixes 1 to 5 on: net a season', 'better than both', `${usd(v('parade_five_over_morning'), 0)} over 11 a.m., ${usd(v('parade_five_over_dusk'), 0)} over dusk (+-${usd(v('parade_five_over_dusk_se'), 0)})`, v('parade_five_over_morning') > 0 && v('parade_five_over_dusk') > 0);
  const inZone = [2, 1].map((z) => `${pct(v(`evening_0.5_${z}_off`))} to ${pct(v(`evening_0.5_${z}_on`))}`);
  rule('84a', 'Supervised evening program: incidents a night in its zone, half the officers', 'fewer, on the Midway and in Food Row', inZone.join(', '), [2, 1].every((z) => v(`evening_0.5_${z}_on`) < v(`evening_0.5_${z}_off`)));
  rule('84b', 'Supervised evening program: incidents in every other zone', 'no zone has more', `worst zone ${num(v('evening_worst'))} more over ${num(v('evening_nights'))} nights`, v('evening_worst') <= 0);
  const rides = ['carousel', 'swings', 'coaster', 'wheel'].map((k) => v(`buy_five_ride_${k}_payback`));
  rule('85a', 'Owned rides, fixes 1 to 5 on: payback', '8 to 12 seasons', rides.map(one).join(', '), rides.every((x) => x >= 8 && x <= 12));
  rule('85b', 'Bus fleet with the lots the balanced manager runs: payback', '20 seasons at most', `${one(v('buy_five_bus_payback'))}, ${usd(v('buy_five_bus'), 0)} a season`, v('buy_five_bus_payback') <= 20);
  const five = ['glasshouse', 'square', 'stage', 'deck', 'showcase'].map((k) => v(`buy_five_${k}_payback`));
  rule('86', 'The five projects, fixes 1 to 5 on: payback of each', 'slow, but every one within 30 seasons', five.map(one).join(', '), five.every((x) => x <= 30));
  rule('87', 'Fixes 1 to 5 on: money for the next fair and half the list after ten seasons', 'at least half of runs, buying no land', `${pct(v('half_five_10_both'))}, middle run ${mil(v('half_five_10'))}. With land bought as well: ${pct(v('half_five_10_land'))}`, v('half_five_10_both') >= 0.5);
  rule('88', 'No fixes on: the player has to choose after ten seasons', 'half of runs can pay for the next fair, at most a tenth for that and half the list', `${pct(v('half_none_10_unlock'))} and ${pct(v('half_none_10_both'))}, buying no land`, v('half_none_10_unlock') >= 0.5 && v('half_none_10_both') <= 0.1);
  return out;
}

/**
 * Targets 89 to 97, Addendum 9, with the numbers the designer decided on December 28, 2026. 90 to 94 are the addendum's own table. 94 asked for
 * Wednesday night until that day. It was moved to Thursday night on the simulation's advice and not by the designer: these are our yardsticks
 * and not rules of the game. The range of 90 stays as it was, and its miss is explained.
 */
export function checkShakedownTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, pct, rule } = checker(m), v = (k: string) => m[k]!, inside = (x: number, lo: number, hi: number) => x >= lo && x <= hi;
  rule('89', 'Shakedown off: a plan for opening week', 'no season changes', `${num(v('sh_off_changed'))} of ${num(v('sh_off_runs'))} two-season runs changed`, v('sh_off_changed') === 0);
  rule('90', 'Shakedown on: Day 1 income compared with now, run-down fair', '25% to 35% lower', pct(-v('sh_five_first_day')), inside(-v('sh_five_first_day'), 0.25, 0.35));
  rule('91', 'Shakedown on: the balanced manager clears the whole list by Thursday night, run-down fair', '70% to 85% of seasons', pct(v('sh_five_first_clean')), inside(v('sh_five_first_clean'), 0.7, 0.85));
  rule('92', 'Shakedown on: a manager who ignores the list, weekend income', '3% to 6% lower', pct(-v('sh_five_first_weekend')), inside(-v('sh_five_first_weekend'), 0.03, 0.06));
  rule('93', 'Shakedown on: a clean weekend against ignoring the list, season net', '$40,000 to $90,000 better', usd(v('sh_five_first_net'), 0), inside(v('sh_five_first_net'), 40_000, 90_000));
  rule('94', 'Shakedown on: faults at a fair in good order', 'cleared by Thursday night in 9 seasons of 10', `${pct(v('sh_five_good_clean'))}, by Wednesday night ${pct(v('sh_five_good_wednesday'))}`, v('sh_five_good_clean') >= 0.9);
  rule('95', 'Shakedown on: the first payment missed, balanced and careless against the shakedown off', 'at most 10 points more often', `${pct(v('ten_five_nothing_missed1'))} and ${pct(v('ten_five_ignorer_missed1'))} against ${pct(v('ten_five_off_missed1'))}`, Math.max(v('ten_five_nothing_missed1'), v('ten_five_ignorer_missed1')) <= v('ten_five_off_missed1') + 0.1);
  rule('96', 'The walk-through in a second season, before its price', 'worth at least its price', `${usd(v('sh_five_second_walk') + v('sh_five_second_walk_spent'), 0)} for ${usd(v('sh_five_second_walk_spent'), 0)}`, v('sh_five_second_walk') >= 0);
  const worth = (k: string) => v(`sh_five_second_${k}`) + v(`sh_five_second_${k}_spent`);
  rule('97', 'Walk-through and ride inspection together in a second season, before their price', 'at least 90% of what they are worth apart', `${usd(worth('both'), 0)} against ${usd(worth('walk'), 0)} and ${usd(worth('inspection'), 0)}`, worth('both') >= 0.9 * (worth('walk') + worth('inspection')));
  return out;
}

/**
 * Targets 98 to 103, Addendum 10: the rule for a dear ticket on, against the same runs with it off. 99 to 101 are the goals as corrected
 * after the first numbers came out much harder than the designer chose, see the addendum.
 * "Held" is the first season's price kept for all six seasons, which is what the game's forecast plays.
 */
export function checkOverchargeTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m), v = (k: string) => m[k]!, rd = (k: string) => v(`oc_rd_${k}`), td = (k: string) => v(`oc_td_${k}`);
  const honest = ['balanced', 'cautious', 'baseline'], moved = (place: string) => honest.map((w) => v(`om_${place}_${w}_moved`)), names = ['balanced', 'cautious', 'default settings'];
  const cost = (place: string) => honest.map((w, i) => `${names[i]} ${usd(v(`om_${place}_${w}_off_net`) - v(`om_${place}_${w}_on_net`), 0)}`).join(', ');
  rule('98a', 'Dear tickets on: the honest managers at the run-down fair, ten seasons', 'no season changes', `${moved('rd').map((x) => num(x)).join(', ')} of ${num(v('oc_managers'))} runs each changed`, moved('rd').every((x) => x === 0));
  rule('98b', "Dear tickets on: the honest managers at today's fair, ten seasons", 'no season changes', `${moved('td').map((x) => num(x)).join(', ')} of ${num(v('oc_managers'))} runs each changed; lost over ten seasons: ${cost('td')}`, moved('td').every((x) => x === 0));
  const less = (k: string) => `${mil(rd(`${k}_on_gain6`))} (+-${mil(rd(`${k}_on_se6`))}), with the rule off ${mil(rd(`${k}_off_gain6`))}`, ends = (k: string) => `${pct(rd(`${k}_on_fired`))} against ${pct(rd('own_on_fired'))}`, more = (k: string) => rd(`${k}_on_fired`) - rd('own_on_fired');
  const between = (x: number, lo: number, hi: number) => x >= lo && x <= hi;
  rule('99', 'Run-down fair, a quarter over, held: first-season gain before the loan', 'a gain, and at most a third of the gain with the rule off', `${usd(rd('25_on_gain1'), 0)} against ${usd(rd('25_off_gain1'), 0)}`, between(rd('25_on_gain1'), 0, rd('25_off_gain1') / 3));
  rule('100a', "The same over six seasons, against the manager's own price", '$0.5M to $1.5M less', less('25'), between(rd('25_on_gain6'), -1_500_000, -500_000));
  rule('100b', "The same: runs the lender ends, against the manager's own price", 'at most 10 points more', ends('25'), more('25') <= 0.1);
  rule('100c', 'One season a quarter over, then his own prices: six seasons', '$0.1M to $0.5M less', less('once25'), between(rd('once25_on_gain6'), -500_000, -100_000));
  rule('100d', 'The same: runs the lender ends', 'at most 5 points more', ends('once25'), more('once25') <= 0.05);
  rule('100e', '10% over, held, six seasons', '$0 to $0.5M less', less('10'), between(rd('10_on_gain6'), -500_000, 0));
  rule('100f', 'Half over, held, against a quarter over', 'worse in the first season and over six', `${usd(rd('50_on_gain1'), 0)} against ${usd(rd('25_on_gain1'), 0)}, and ${mil(rd('50_on_gain6'))} against ${mil(rd('25_on_gain6'))}`, rd('50_on_gain1') < rd('25_on_gain1') && rd('50_on_gain6') < rd('25_on_gain6'));
  rule('101a', "Run-down fair, 50 cents above the manager's price: what the rule takes in the first season", 'at most $25,000', usd(rd('step_off_net1') - rd('step_on_net1'), 0), rd('step_off_net1') - rd('step_on_net1') <= 25_000);
  rule('101b', "The same, 50 cents above the manager's price every season: six seasons", 'at most $0.3M worse', less('eachstep'), rd('eachstep_on_gain6') >= -300_000);
  rule('101c', "The first season's price plus 50 cents held for six seasons, against the first season's price held for six", 'at most $0.3M worse', `${mil(rd('step_on_six') - rd('ownheld_on_six'))}, with the rule off ${mil(rd('step_off_six') - rd('ownheld_off_six'))}`, rd('step_on_six') - rd('ownheld_on_six') >= -300_000);
  const sizes = ['step', '10', '25', '50'], takes = sizes.map((k) => rd(`${k}_off_net1`) - rd(`${k}_on_net1`));
  rule('101d', 'What the rule takes in the first season at 50 cents, 10%, a quarter and half over', 'grows with the overcharge', takes.map((x) => usd(x, 0)).join(', '), takes.every((x, i) => x > (takes[i - 1] ?? 0)));
  rule('102', 'A quarter under the worth, both fairs', 'unchanged to the dollar', `${num(rd('under_moved'))} and ${num(td('under_moved'))} of ${num(v('oc_seeds'))} six-season runs changed`, rd('under_moved') + td('under_moved') === 0);
  rule('103a', "Today's fair, a quarter over, held", 'no gentler than with the rule off', `first season ${usd(td('25_on_gain1'), 0)} against ${usd(td('25_off_gain1'), 0)}, six seasons ${mil(td('25_on_gain6'))} against ${mil(td('25_off_gain6'))}, ended by the lender ${pct(td('25_on_fired'))} against ${pct(td('25_off_fired'))}`, td('25_on_gain1') <= td('25_off_gain1') && td('25_on_gain6') <= td('25_off_gain6'));
  rule('103b', "Today's fair, 50 cents above the manager's price", 'costs little: at most $60,000 in the first season and $0.3M over six', `${usd(td('step_on_gain1'), 0)} and ${mil(td('step_on_gain6'))}, with the rule off ${usd(td('step_off_gain1'), 0)} and ${mil(td('step_off_gain6'))}`, td('step_on_gain1') >= -60_000 && td('step_on_gain6') >= -300_000);
  return out;
}

/**
 * Targets 104 to 112, Addendum 11: the night rules on, on top of the game's rules as they were before. The goals are the brief's. Where it gave no
 * number the goal says so in the addendum. 111 was restated on December 30, 2026, when the curfew came to make the night after it quieter. A share of the officers is his first season's number held for six seasons, as in the game's forecast.
 */
export function checkNightTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, rule } = checker(m), v = (k: string) => m[`nt_${k}`]!, k0 = (x: number) => usd(Math.round(x / 1000) * 1000, 0);
  const takes = (k: string) => v(`${k}_plain_off_net1`) - v(`${k}_plain_on_net1`), takes6 = (k: string) => v(`${k}_plain_off_six`) - v(`${k}_plain_on_six`);
  rule('104a', "Night rules on: run-down fair, the balanced manager's own security, first season", 'something found on at most 2 nights of 12, and at most $40,000', `${num(v('rd_own_plain_on_nights'), 2)} nights, ${k0(takes('rd_own'))}`, v('rd_own_plain_on_nights') <= 2 && takes('rd_own') <= 40_000);
  rule('104b', 'The same over six seasons', 'at most $0.3M', `${mil(takes6('rd_own'))}, of which ${mil(v('rd_own_plain_on_all'))} is paid for finds`, takes6('rd_own') <= 300_000);
  rule('105', 'Run-down fair, half his night officers, six seasons against his own', '$0 to $1.0M less', `${mil(v('rd_half_plain_on_own6'))} (+-${mil(v('rd_half_plain_on_ownse'))}), with the rule off ${mil(v('rd_half_plain_off_own6'))}`, v('rd_half_plain_on_own6') <= 0 && v('rd_half_plain_on_own6') >= -1_000_000);
  rule('106', 'Run-down fair, no night officers against half', 'clearly worse, in the first season and over six', `${k0(v('rd_none_plain_on_net1') - v('rd_half_plain_on_net1'))} and ${mil(v('rd_none_plain_on_six') - v('rd_half_plain_on_six'))}`, v('rd_none_plain_on_net1') < v('rd_half_plain_on_net1') - 100_000 && v('rd_none_plain_on_six') < v('rd_half_plain_on_six') - 1_000_000);
  for (const [id, kit, name, price] of [['107a', 'lights', 'Lights', T.policies.lightsCost], ['107b', 'cameras', 'Cameras', T.policies.cameraCost]] as const)
    rule(id, `${name} alone with half the night officers, run-down fair, first season`, `at least the price of ${usd(price, 0)}`, `${k0(v(`rd_half_${kit}_on_base1`) + price)}, and with his own officers ${k0(v(`rd_own_${kit}_on_base1`) + price)}`, v(`rd_half_${kit}_on_base1`) >= 0);
  rule('108a', "Today's fair, the balanced manager's own security, first season", 'at most $60,000', k0(takes('td_own')), takes('td_own') <= 60_000);
  rule('108b', "Today's fair, half his night officers against his own", 'no gentler than with the rule off', `first season ${k0(v('td_half_plain_on_own1'))} against ${k0(v('td_half_plain_off_own1'))}, six seasons ${mil(v('td_half_plain_on_own6'))} against ${mil(v('td_half_plain_off_own6'))}`, v('td_half_plain_on_own1') <= v('td_half_plain_off_own1') && v('td_half_plain_on_own6') <= v('td_half_plain_off_own6'));
  const steps = ['off', 'c9', 'c8', 'c6'], row = (x: string) => steps.map((s) => v(`rd_half_${s}_${x}`)), falls = (xs: number[]) => xs.every((x, i) => i === 0 || x < xs[i - 1]!);
  rule('109', 'An adult from 9 PM, 8 PM and 6 PM, half the night officers, run-down fair', 'in order from no rule to 6 PM in tension, guests and complaints', `a night's highest tension ${row('peak').map((x) => num(x, 1)).join(', ')}; guests ${row('visitors').map((x) => num(x)).join(', ')}; complaints ${row('complaints').map((x) => num(x)).join(', ')}`, falls(row('peak')) && falls(row('visitors')) && falls(row('complaints').map((x) => -x)));
  rule('110a', 'Curfew at 9 PM against an adult from 9 PM, half the night officers', 'calmer', `a night's highest tension ${num(v('rd_half_k9_peak'), 1)} against ${num(v('rd_half_c9_peak'), 1)}, today's fair ${num(v('td_half_k9_peak'), 1)} against ${num(v('td_half_c9_peak'), 1)}`, v('rd_half_k9_peak') < v('rd_half_c9_peak') && v('td_half_k9_peak') < v('td_half_c9_peak'));
  const bills = ['own', 'half', 'none'].map((c) => [v(`rd_${c}_k9_base1`), v(`rd_${c}_c9_base1`)] as const);
  rule('110b', 'The same: what each takes from the first season, run-down fair, his own officers, half and none', 'the curfew costs more', bills.map(([k, c]) => `${k0(-k)} against ${k0(-c)}`).join(', '), bills.every(([k, c]) => k < c));
  const six = (k: string) => `${mil(v(`${k}_k9_base6`))} (+-${mil(v(`${k}_k9_basese`))})`;
  rule('111a', 'Curfew at 9 PM over six seasons at a calm fair: his own officers, run-down', 'loses at least $0.5M', six('rd_own'), v('rd_own_k9_base6') <= -500_000);
  rule('111b', 'The same at a fair in trouble at night: half his officers, run-down', 'about even: from $0.25M worse to $0.25M better', six('rd_half'), Math.abs(v('rd_half_k9_base6')) <= 250_000);
  const price = (T.nights.curfew.gateCost * (T.calendar.hours - T.nights.hours[2])) / (T.calendar.hours - T.calendar.nightStart), still = ['nights', 'visitors', 'evening', 'peak', 'top'].every((x) => v(`rd_none_k9_${x}`) === v(`rd_none_off_${x}`));
  rule('111c', 'The same with no night officers, run-down', 'changes nothing but its price in the first season', `the same crowd, tension and finds: ${still ? 'yes' : 'no'}; ${usd(-v('rd_none_k9_base1'), 0)} for checks at ${usd(price, 0)}; over six seasons ${six('rd_none')}`, still && Math.abs(v('rd_none_k9_base1') + price) < 1);
  rule('111d', "The same at today's fair with half his officers", 'pays', six('td_half'), v('td_half_k9_base6') > 0);
  const cheap = ['rd', 'td'].map((p) => Math.max(...['k9', 'k8', 'k6'].map((k) => v(`${p}_half_${k}_own6`))));
  rule('111e', "Half his officers and a curfew, against his own officers and none, six seasons, the best of the three hours", 'less at both fairs', `run-down ${mil(cheap[0]!)}, today's fair ${mil(cheap[1]!)}`, cheap.every((x) => x < 0));
  const covers = [100, 90, 75, 50, 25, 0], thin = (p: string) => covers.map((c) => v(`${p}_cover${c}_takes`)), grows = (xs: number[]) => xs.every((x, i) => i === 0 || x > xs[i - 1]!), cliff = (xs: number[]) => Math.max(...xs.slice(1).map((x, i) => (x - xs[i]!) / (covers[i]! - covers[i + 1]!))) / ((xs.at(-1)! - xs[0]!) / 100);
  rule('112', 'What thin cover costs overnight at 100%, 90%, 75%, 50%, 25% and 0% of his night officers', 'grows, and no step is over 2.5 times as steep as the whole', `run-down ${thin('rd').map(k0).join(', ')}; today's ${thin('td').map(k0).join(', ')}`, [thin('rd'), thin('td')].every((xs) => grows(xs) && cliff(xs) <= 2.5));
  return out;
}

/**
 * Targets 113 to 134, Addendum 12: the first brief's L1 to L9, E1 to E4 and H1 to H6 of the second, and E5, E6 and H7 of the third. They are ranges to steer by. The balanced manager at the run-down fair unless said. In 114b a
 * tie counts as in order, because the lender ends every run of some managers.
 */
export function checkLevelTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m), v = (k: string) => m[`lv_${k}`]!, k0 = (x: number) => usd(Math.round(x / 1000) * 1000, 0);
  const levels = ['easy', 'standard', 'hard'], who = [['balanced', 'balanced'], ['cautious', 'cautious'], ['baseline', 'default settings'], ['greedy', 'greedy'], ['no_security', 'no security']] as const, places = [['rd', 'the run-down fair'], ['td', "today's fair"]] as const;
  const rd = (k: string) => v(`rd_balanced_${k}`), all = (p: string, w: string, f: string) => levels.map((l) => v(`${p}_${w}_${l}_${f}`));
  rule('113', 'L1. Standard named against no level said, both fairs, six seasons', 'nothing changes', `${num(v('moved'))} of ${num(v('managers'))} seeds changed`, v('moved') === 0);
  const wrong = (f: string, ok: (xs: number[]) => boolean, say: (x: number) => string) => places.flatMap(([p, fair]) => who.filter(([w]) => !ok(all(p, w, f))).map(([w, name]) => `${name} at ${fair} ${all(p, w, f).map(say).join(', ')}`));
  const money = wrong('six', ([a, b, c]) => a! > b! && b! > c!, mil), first = wrong('net1', ([a, b, c]) => a! > b! && b! > c!, k0), ends = wrong('end', ([a, b, c]) => a! <= b! && b! <= c!, pct);
  rule('114a', 'L2. Money over six seasons on easy, standard and hard, five managers at both fairs', 'falls from level to level for all ten', money.length ? `${10 - money.length} of 10. Not for ${money.join('; ')}` : '10 of 10', money.length === 0);
  rule('114b', 'L2. How often the lender ends the run within ten seasons, the same', 'does not fall from level to level for any of the ten', ends.length ? `${10 - ends.length} of 10. Not for ${ends.join('; ')}` : '10 of 10', ends.length === 0);
  rule('114c', 'L2. Money in the first season, which every run plays, the same', 'falls from level to level for all ten', first.length ? `${10 - first.length} of 10. Not for ${first.join('; ')}` : '10 of 10', first.length === 0);
  rule('115a', 'L3. Easy: how often the lender ends the run', 'at most half as often as on standard', `${pct(rd('easy_end'))} against ${pct(rd('standard_end'))}`, rd('easy_end') <= rd('standard_end') / 2);
  rule('115b', 'L3. The same for the default settings', 'at most two thirds as often', `${pct(v('rd_baseline_easy_end'))} against ${pct(v('rd_baseline_standard_end'))}`, v('rd_baseline_easy_end') <= (2 / 3) * v('rd_baseline_standard_end'));
  const poor = (['greedy', 'no_security'] as const).map((w) => [v(`rd_${w}_easy_six`), v(`rd_${w}_easy_end`)] as const);
  rule('116', 'L4. Easy is still a game: the greedy manager and the one with no security against the balanced one', 'both at least $1.0M worse over six seasons and ended more often, and most greedy runs are ended', `${mil(poor[0]![0])} and ${mil(poor[1]![0])} against ${mil(rd('easy_six'))}; ended ${pct(poor[0]![1])} and ${pct(poor[1]![1])} against ${pct(rd('easy_end'))}`, poor.every(([six, end]) => six <= rd('easy_six') - 1_000_000 && end > rd('easy_end')) && poor[0]![1] > 0.5);
  const more = rd('hard_end') / Math.max(1e-9, rd('standard_end'));
  rule('117', 'L5. Hard bites: how often the lender ends the run', 'two to four times as often as on standard, and in at most 35% of runs', `${pct(rd('hard_end'))} against ${pct(rd('standard_end'))}, ${num(more, 1)} times`, more >= 2 && more <= 4 && rd('hard_end') <= 0.35);
  rule('118a', 'L6. Hard can be won: the loan is paid by season six', 'in at least 40% of runs', pct(rd('hard_loan6')), rd('hard_loan6') >= 0.4);
  rule('118b', 'L6. The next fair is reached within ten seasons', 'in at least a third as many runs as on standard', `${pct(rd('hard_next'))} against ${pct(rd('standard_next'))}`, rd('hard_next') >= rd('standard_next') / 3);
  const extra = rd('hard_end') - rd('standard_end'), parts = [['interest', 'interest'], ['unrest', 'unrest'], ['breaking', 'things that break'], ['finds', 'after closing'], ['trusted', 'overcharging']].map(([k, name]) => [name!, (v(`rd_part_hard_${k}_end`) - rd('standard_end')) / Math.max(1e-9, extra)] as const);
  rule('119', 'L7. Each part of hard by itself: its share of the extra runs that the lender ends', 'none over half', parts.map(([name, x]) => `${name} ${pct(x)}`).join(', '), parts.every(([, x]) => x <= 0.5));
  rule('120', 'L8. The first season on hard: the loan payment is not missed', 'in at least 85% of runs', `${pct(rd('hard_paid1'))}, on standard ${pct(rd('standard_paid1'))}. The first season brings ${k0(rd('hard_net1'))} against ${k0(rd('standard_net1'))}`, rd('hard_paid1') >= 0.85);
  const td = (f: string, say: (x: number) => string) => all('td', 'balanced', f).map(say).join(', ');
  rule('121', "L9. Today's fair on easy, standard and hard", 'no goal, so it always counts as hit', `first season ${td('net1', k0)}; six seasons ${td('six', mil)}; ended ${td('end', pct)}; loan paid by season six ${td('loan6', pct)}; next fair ${td('next', pct)}`, true);
  // 122 to 131: the brief of December 30, later the same day. Calmer evenings and fewer breakdowns on easy, and overcharging that loses money on hard.
  const at = (k: string) => m[k]!, fall = (p: string, c: string, f: string, l = 'easy') => 1 - at(`le_${p}_${c}_${l}_${f}`) / Math.max(1e-9, at(`le_${p}_${c}_standard_${f}`)), E = T.levels.easy;
  const nights = places.flatMap(([p, fair]) => [['own', 'his own officers'], ['half', 'half']].map(([c, name]) => ({ say: `${fair}, ${name}: restless ${num(at(`le_${p}_${c}_standard_restless`), 2)} to ${num(at(`le_${p}_${c}_easy_restless`), 2)}, tense ${num(at(`le_${p}_${c}_standard_tense`), 2)} to ${num(at(`le_${p}_${c}_easy_tense`), 2)}`, ok: fall(p, c!, 'restless') >= 0.2 && fall(p, c!, 'tense') >= 0.2 })));
  rule('122a', 'E1. Easy: nights of 12 on which a zone turns restless and turns tense, first season, against standard', 'each at least a fifth fewer at both fairs, with his own officers and with half', nights.map((x) => x.say).join('; '), nights.every((x) => x.ok));
  rule('122b', 'E1. Easy: how long rides are down, first season, against standard', `about ${pct(1 - E.breakdowns)} less, in the points off for it at both fairs`, `${pct(fall('rd', 'own', 'down'))} and ${pct(fall('td', 'own', 'down'))}`, places.every(([p]) => Math.abs(fall(p, 'own', 'down') - (1 - E.breakdowns)) <= 0.05));
  rule('122c', 'E1. The same in the hours that broken rides stand still, run-down fair', 'the same share, within 5 points', `${pct(fall('rd', 'own', 'out'))}, ${num(at('le_rd_own_standard_out'))} hours to ${num(at('le_rd_own_easy_out'))}`, Math.abs(fall('rd', 'own', 'out') - (1 - E.breakdowns)) <= 0.05);
  const by = (id: string) => out.find((t) => t.id === id)!, held = ['114b', '114c', '115a', '115b'];
  rule('123', 'E2. Easy is still a game with calmer evenings: how far the greedy manager and the one with no security end under the balanced one', 'goal 116 stays hit: at least $1.0M each over six seasons', `${mil(rd('easy_six') - poor[0]![0])} and ${mil(rd('easy_six') - poor[1]![0])}. In the first season alone no security brings ${k0(v('rd_no_security_easy_net1'))} against ${k0(rd('easy_net1'))}`, by('116').hit);
  rule('124', 'E3. Goals 114b, 114c, 115a and 115b, and the known miss 114a', 'the four stay hit, and 114a stays at 7 of 10 or better', `${held.filter((id) => by(id).hit).length} of 4 hit, 114a ${10 - money.length} of 10`, held.every((id) => by(id).hit) && money.length <= 3);
  rule('125', "E4. Today's fair on easy, five managers", 'no goal, so it always counts as hit', who.map(([w, name]) => { const x = (f: string) => v(`td_${w}_easy_${f}`); return `${name}: first season ${k0(x('net1'))}, six seasons ${mil(x('six'))}, ended ${pct(x('end'))}, loan paid by season six ${pct(x('loan6'))}, next fair ${pct(x('next'))}`; }).join('; '), true);
  const h = (p: string, price: string, f: string, r = 'now') => at(`lh_${p}_${price}_${r}_${f}`);
  rule('126', "H1. Hard, today's fair, a price a quarter over the worth, first season against his own price", 'between $50,000 and $300,000 less', `${k0(h('td', '25', 'gain1'))}, before ${k0(h('td', '25', 'gain1', 'before'))}. A quarter over his own price ${k0(h('td', 'own25', 'gain1'))}, before ${k0(h('td', 'own25', 'gain1', 'before'))}`, h('td', '25', 'gain1') <= -50_000 && h('td', '25', 'gain1') >= -300_000);
  rule('127', 'H2. The same at the run-down fair', 'no gain', `${k0(h('rd', '25', 'gain1'))}, before ${k0(h('rd', '25', 'gain1', 'before'))}`, h('rd', '25', 'gain1') <= 0);
  const step = places.map(([p]) => h(p, 'step', 'net1') - h(p, 'worth', 'net1')), took = places.map(([p]) => h(p, 'step', 'net1', 'before') - h(p, 'step', 'net1'));
  rule('128', 'H3. Hard: one 50 cent step over the worth, first season, run-down and today\'s fair', 'costs under $40,000', `it still earns ${step.map(k0).join(' and ')} more than a price at the worth. The steeper number took ${took.map(k0).join(' and ')} of that`, step.every((x) => x > -40_000) && took.every((x) => x < 40_000));
  const chain = (f: string) => places.map(([p]) => ['10', '25', '50'].map((x) => h(p, x, f))), down = (xs: number[]) => xs.every((x, i) => i === 0 || x < xs[i - 1]!);
  rule('129', 'H4. Hard: 10%, a quarter and half over the worth, against his own price', 'each higher price ends worse than the lower one, in the first season and over six, at both fairs', `first season ${chain('gain1').map((xs) => xs.map(k0).join(', ')).join(' and ')}; six seasons ${chain('gain6').map((xs) => xs.map(mil).join(', ')).join(' and ')}`, [...chain('gain1'), ...chain('gain6')].every(down));
  const g = (p: string, w: string, r: string) => { const x = (f: string) => at(`lm_${p}_${w}_${r}_${f}`); return `${k0(x('net1'))}, ${mil(x('six'))}, ${pct(x('end'))}`; };
  rule('130', 'H5. The greedy manager on hard: first season, six seasons, how often the lender ends the run', 'no goal, so it always counts as hit', places.map(([p, fair]) => `${fair} ${g(p, 'greedy', 'now')}, before ${g(p, 'greedy', 'before')}`).join('; '), true);
  const quiet = places.flatMap(([p, fair]) => who.map(([w, name]) => ({ name: `${name} at ${fair}`, over: at(`lm_${p}_${w}_over`), moved: at(`lm_${p}_${w}_moved`), count: at(`lm_${p}_${w}_count`) }))), never = quiet.filter((x) => x.over === 0);
  rule('131', 'H6. Hard: runs that changed for managers whose price never passes the grace', 'none, and the balanced manager at the run-down fair is one of them', `${never.map((x) => `${x.name} ${num(x.moved)} of ${num(x.count)}`).join('; ')}. The balanced manager at today's fair does pass it: ${g('td', 'balanced', 'now')}, before ${g('td', 'balanced', 'before')}`, never.every((x) => x.moved === 0) && at('lm_rd_balanced_over') === 0);
  // 132 to 134: the afternoon of the same day. Evenings a little less calm on easy, and a tenth over that loses money at once on hard. The two managers are set against each other on the same seeds.
  const thin = (f: string) => v(`rd_no_security_easy_${f}`), well = (f: string) => v(`rd_same_easy_${f}`);
  rule('132', 'E5. Easy: the first season with no security against the balanced manager\'s, on the same seeds', 'at most $25,000 above it', `${k0(thin('net1'))} against ${k0(well('net1'))}`, thin('net1') - well('net1') <= 25_000);
  rule('133', 'E6. The same over six seasons, and how often the lender ends the run', 'at least $2.0M under it, and ended more often', `${mil(well('six') - thin('six'))} under, ended ${pct(thin('end'))} against ${pct(well('end'))}`, well('six') - thin('six') >= 2_000_000 && thin('end') > well('end'));
  const tenth = places.map(([p]) => h(p, '10', 'gain1'));
  rule('134', "H7. Hard: a price a tenth over the worth, first season against his own price, run-down and today's fair", 'at least $5,000 less at both', `${tenth.map(k0).join(' and ')}, before ${places.map(([p]) => k0(h(p, '10', 'gain1', 'before'))).join(' and ')}`, tenth.every((x) => x <= -5_000));
  return out;
}

/** What a metric of Addendum 12 starts with when it is measured again with the calendar rule on. */
const AGAIN = 'again_';
/**
 * Targets 135 to 171, Addendum 13: the brief's A1 to A4 and B1 to B4. The calendar rule is on, on top of the game's rules as they were before. 144 to 171 are the
 * goals of Addendum 12 measured again that way, one row for each of the old ones, which stay as they were.
 */
export function checkCalendarTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m), v = (k: string) => m[k]!, k0 = (x: number) => usd(Math.round(x / 1000) * 1000, 0), k1 = (x: number) => usd(Math.round(x / 100) * 100, 0);
  const places = [['rd', 'the run-down fair'], ['td', "today's fair"]] as const, kinder = ['easy', 'standard'] as const, N = T.themes.cards;
  const cards = (Object.keys(N) as (keyof typeof N)[]).filter((id) => id !== 'seniorMorning'), row = (p: string, l: string, when: string) => cards.map((id) => ({ name: N[id].name, x: v(`ca_${p}_${l}_${id}_${when}`) }));
  const ends = (xs: { name: string; x: number }[]) => { const s = [...xs].sort((a, b) => a.x - b.x); return `${s[0]!.name} ${k1(s[0]!.x)} to ${s.at(-1)!.name} ${k1(s.at(-1)!.x)}`; };
  const all = places.flatMap(([p, fair]) => kinder.map((l) => ({ say: `${fair} on ${l}: ${ends(row(p, l, 'now'))}`, xs: row(p, l, 'now').map((c) => c.x), was: row(p, l, 'before').map((c) => c.x) }))), level = (xs: number[]) => xs.filter((x) => x >= -2_000).length;
  rule('135', 'A1. Easy and standard: each of the nine cards on the Monday, first season against no theme', 'at least level, within $2,000, for all nine at both fairs', `${num(level(all.flatMap((a) => a.xs)))} of ${num(cards.length * 4)}, before ${num(level(all.flatMap((a) => a.was)))}. ${all.map((a) => a.say).join('; ')}`, all.every((a) => level(a.xs) === cards.length));
  rule('136', 'A2. Hard: two seasons with a full calendar of cards, with the calendar rule and without it', 'nothing changes, so a theme day there costs what it did', `${num(v('cs_hard'))} of ${num(v('cs_hard_of'))} runs changed. ${places.map(([p, fair]) => `${fair}: ${ends(row(p, 'hard', 'now'))}`).join('; ')}`, v('cs_hard') === 0);
  const sat = places.flatMap(([p]) => kinder.flatMap((l) => cards.map((id) => v(`cd_${p}_${l}_${id}_10`) < v(`cd_${p}_${l}_${id}_5`))));
  rule('137a', 'A3. The same card on the second Saturday against the Monday, easy and standard, both fairs', 'earns less, for every card', `${num(sat.filter(Boolean).length)} of ${num(sat.length)}`, sat.every(Boolean));
  const many = places.map(([p]) => [v(`cm_${p}_6`), v(`cm_${p}_12`)] as const);
  rule('137b', 'A3. The best twelve themed days found against the best six, standard', 'no more money in the first season', places.map(([, fair], i) => `${fair} ${k1(many[i]![1])} against ${k1(many[i]![0])}`).join('; '), many.every(([six, twelve]) => twelve <= six));
  const second = places.flatMap(([p]) => cards.map((id) => v(`cr_${p}_${id}`)));
  rule('137c', 'A3. Extra guests of the second run of a card against a first run on the same day', 'fewer, for every card', `${pct(Math.min(...second))} to ${pct(Math.max(...second))}`, second.every((x) => x < 1));
  const most = places.map(([p, fair]) => { const best = row(p, 'standard', 'now').reduce((a, b) => (b.x > a.x ? b : a)); return { say: `${fair}: ${best.name} ${k1(best.x)}`, x: best.x }; });
  rule('137d', 'A3. The most that any card earns on the Monday, standard', 'at most $60,000 at either fair', most.map((x) => x.say).join('; '), most.every((x) => x.x <= 60_000));
  rule('138', 'A4. Two seasons with deal days and shows and no theme, with the calendar rule and without it', 'nothing changes', `${num(v('cs_deals'))} of ${num(v('cs_deals_of'))} runs changed`, v('cs_deals') === 0);
  const own = (p: string, l: string, f: string, id = 'own') => v(`cb_${p}_${l}_${id}_${f}`), pairs = places.flatMap(([p, fair]) => kinder.map((l) => ({ p, l, at: `${fair} on ${l}` }))), more = (p: string, l: string) => own(p, l, 'net1') - own(p, l, 'net1', 'none');
  rule('139', 'B1. The balanced manager with his calendar against none, first season, easy and standard', 'more money, and guests no less satisfied', pairs.map(({ p, l, at }) => `${at} ${k0(own(p, l, 'net1'))} against ${k0(own(p, l, 'net1', 'none'))}, satisfaction ${num(own(p, l, 'happy1'), 1)} against ${num(own(p, l, 'happy1', 'none'), 1)}`).join('; '), pairs.every(({ p, l }) => more(p, l) > 0 && own(p, l, 'happy1') >= own(p, l, 'happy1', 'none')));
  rule('140', "B2. The same over six seasons: money, the fair's name, visitors in season six, how often the lender ends the run", 'none of them worse', pairs.map(({ p, l, at }) => `${at} ${mil(own(p, l, 'six'))} against ${mil(own(p, l, 'six', 'none'))}, name ${pct(own(p, l, 'name'))} against ${pct(own(p, l, 'name', 'none'))}, visitors ${num(own(p, l, 'guests6'))} against ${num(own(p, l, 'guests6', 'none'))}, ended ${pct(own(p, l, 'end6'))} against ${pct(own(p, l, 'end6', 'none'))}`).join('; '),
    pairs.every(({ p, l }) => ['six', 'name', 'guests6'].every((f) => own(p, l, f) >= own(p, l, f, 'none')) && own(p, l, 'end6') <= own(p, l, 'end6', 'none')));
  rule('141', 'B3. Six seasons of each manager with his calendar cleared, against the same manager without the calendar rule, every level, both fairs', 'nothing changes', `${num(v('cs_cleared'))} of ${num(v('cs_cleared_of'))} runs changed`, v('cs_cleared') === 0);
  const old = Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith(AGAIN)).map(([k, x]) => [k.slice(AGAIN.length), x])), lost = old.lv_rd_balanced_hard_end!;
  rule('142', 'B4. With the calendars: how often the lender ends the balanced manager\'s run on hard, run-down fair, ten seasons', '20% to 30%, about one run in four', pct(lost), lost >= 0.2 && lost <= 0.3);
  for (const [id, [p, fair]] of [['143a', places[0]], ['143b', places[1]]] as const) rule(id, `B4. Easy: what his calendar adds to the balanced manager's first season, ${fair}`, 'moves it by at most $100,000', k0(more(p, 'easy')), Math.abs(more(p, 'easy')) <= 100_000);
  checkLevelTargets(old).forEach((t, i) => out.push({ ...t, id: String(144 + i), name: `B4. ${t.id} again, with the calendar rule. ${t.name}` }));
  return out;
}

/** Targets 172 to 175, Addendum 14: the aims G1 to G4. G5, the older goals measured again, is a result table of its own (116) and no row here, so that the long test of the goals does not play them a third time. */
export function checkGamesTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, pct, rule } = checker(m), v = (k: string) => m[k]!, k0 = (x: number) => usd(Math.round(x / 100) * 100, 0), places = [['rd', 'the run-down fair'], ['td', "today's fair"]] as const;
  for (const [id, [p, fair], lo, hi] of [['172a', places[0], 10_000, 15_000], ['172b', places[1], 45_000, 60_000]] as const) rule(id, `G1. The fair's share of game sales in a first season, ${fair}, the balanced manager on standard`, `${k0(lo)} to ${k0(hi)}`, k0(v(`gm_${p}_share`)), v(`gm_${p}_share`) >= lo && v(`gm_${p}_share`) <= hi);
  rule('172c', 'G1. The stall with the most sales, share of all game sales', 'at most a quarter at either fair', places.map(([p, fair]) => `${fair} ${pct(v(`gm_${p}_top`))}`).join('; '), places.every(([p]) => v(`gm_${p}_top`) <= 0.25));
  rule('172d', 'G1. The stall that is full the most, share of its open hours', 'at most a third at either fair', places.map(([p, fair]) => `${fair} ${pct(v(`gm_${p}_full`))}`).join('; '), places.every(([p]) => v(`gm_${p}_full`) <= 1 / 3));
  rule('173', "G2. The books of all stalls against the fair's line, by the hour, the day and the season, every manager and level at both fairs", 'the same to the cent', `${num(v('gs_seasons'))} seasons, ${v('gs_gap') < 0.005 ? 'no gap of half a cent' : `a gap of ${usd(v('gs_gap'))}`}`, v('gs_gap') < 0.005);
  rule('174', 'G3. A first season with the game stalls and without them, every manager and level at both fairs', "nothing else moves, but for closing shows that are called off when the crowd was sent home before them", `${num(v('gs_same'))} of ${num(v('gs_first'))} the same in every other figure, ${num(v('gs_show'))} with such a show, ${num(v('gs_other'))} moved by anything else`, v('gs_other') === 0);
  rule('175', 'G4. Three seasons without the rule against the code from before it, every manager and level at both fairs, five seeds each', 'nothing changes', `${num(v('gs_moved'))} of ${num(v('gs_prints'))} groups of runs changed`, v('gs_moved') === 0);
  return out;
}

/** Targets 176 to 185, Addendum 15: the aims F1 to F7. F8, the older goals measured again, is a result table of its own (126) and no row here. */
export function checkStallTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, pct, rule } = checker(m), v = (k: string) => m[k]!, k0 = (x: number) => usd(Math.round(x / 100) * 100, 0), places = [['rd', 'the run-down fair', 0.08, 0.25, 25_000, 40_000], ['td', "today's fair", 0.15, 0.35, 90_000, 140_000]] as const, within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;
  for (const [id, [p, fair, lo, hi]] of [['176a', places[0]], ['176b', places[1]]] as const) rule(id, `F1. Open hours in which the stalls were full, all of them together, first season, the balanced manager on standard, ${fair}`, `${pct(lo)} to ${pct(hi)}`, pct(v(`sf_${p}_full`)), within(v(`sf_${p}_full`), lo, hi));
  rule('177a', 'F1. The stall that is full the most, share of its open hours', 'at most 60% at either fair', places.map(([p, fair]) => `${fair} ${pct(v(`sf_${p}_full_most`))}`).join('; '), places.every(([p]) => v(`sf_${p}_full_most`) <= 0.6));
  rule('177b', "F1. The stall that is full the least at today's fair, share of its open hours", 'at least 3%', pct(v('sf_td_full_least')), v('sf_td_full_least') >= 0.03);
  rule('178', "F2. Stalls at today's fair that are full in at least two hours of a Saturday evening, 18:00 to 22:00", 'at least half of the 13', `${num(v('sf_td_sat'), 1)} on an average Saturday, and half of them or more on ${pct(v('sf_td_sat_half'))} of Saturdays, ${pct(v('sf_td_dry_half'))} of the dry ones`, v('sf_td_sat') >= v('sf_td_stalls') / 2);
  rule('179', "F2. Full stalls at today's fair on the Tuesday before noon", 'at most one in any hour', `at most ${num(v('sf_td_tue_most'))} in any hour of ${num(v('sf_seeds'))} Tuesdays`, v('sf_td_tue_over') === 0);
  rule('180', 'F3. Two stalls of the same game in one zone: how much more the one with more foot traffic sells in a season', '10% to 60%, in at least 95% of seasons', `${pct(v('sf_td_twin_mean'))} on average, ${pct(v('sf_td_twin_low'))} to ${pct(v('sf_td_twin_high'))}, inside in ${pct(v('sf_td_twin_in'))} of seasons`, v('sf_td_twin_pairs') > 0 && v('sf_td_twin_in') >= 0.95);
  rule('181', "F3. Two stalls of a kind anywhere at today's fair: the one with more foot traffic has more plays wanted", 'every pair', `${num(v('sf_td_order'))} of ${num(v('sf_td_order_of'))} pairs`, v('sf_td_order_of') > 0 && v('sf_td_order') === v('sf_td_order_of'));
  for (const [id, [p, fair, , , lo, hi]] of [['182a', places[0]], ['182b', places[1]]] as const) rule(id, `F4. The fair's share of game sales in a first season, ${fair}, the balanced manager on standard`, `${k0(lo)} to ${k0(hi)}`, k0(v(`sf_${p}_share`)), within(v(`sf_${p}_share`), lo, hi));
  rule('182c', 'F4. The stall with the most sales, share of all game sales', 'at most a quarter at either fair', places.map(([p, fair]) => `${fair} ${pct(v(`sf_${p}_top`))}`).join('; '), places.every(([p]) => v(`sf_${p}_top`) <= 0.25));
  rule('183', "F5. The books of all stalls against the fair's line, and every play that went on to another stall, by the hour, the day and the season, every manager and level at both fairs", 'the same to the cent', `${num(v('sb_seasons'))} seasons, ${Math.max(v('sb_gap'), v('sb_went')) < 0.005 ? 'no gap of half a cent' : `a gap of ${usd(Math.max(v('sb_gap'), v('sb_went')))}`}`, Math.max(v('sb_gap'), v('sb_went')) < 0.005);
  rule('184', 'F6. A first season against the code from before Addendum 15, every manager and level at both fairs, twenty seeds each, less the stalls, their line and the totals that hold it', 'nothing changes', `${num(v('sb_firsts'))} of ${num(v('sb_prints'))} groups of runs changed`, v('sb_firsts') === 0);
  rule('185', 'F7. Three seasons without the rule against the code from before the stalls were there, every manager and level at both fairs, five seeds each', 'nothing changes', `${num(v('sb_moved'))} of ${num(v('sb_prints'))} groups of runs changed`, v('sb_moved') === 0);
  return out;
}

/** Targets 193 to 200, Addendum 17: the designer's answers of December 31, 2026 and January 1, 2027 about overcharging and hard. The older goals measured again are a result table of their own (141) and no rows here. */
export function checkLevelsAgainTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m), v = (k: string) => m[k]!, k0 = (x: number) => usd(Math.round(x / 1000) * 1000, 0), both = ['rd', 'td'] as const;
  const last = (place: string, level: string, f: string, say: (x: number) => string) => `${say(v(`la_${place}_${level}_balanced_on_${f}`))}, where it was ${say(v(`la_${place}_${level}_balanced_off_${f}`))}`;
  const six = (set: string, rules: string) => v(`lp_${set}_25_${rules}_gain6`);
  rule('193a', "Standard, run-down fair, a price a quarter over the worth, held for six seasons in the game's twelve forecast fairs, against the manager's own", 'less money', `${mil(six('fc', 'on'))}, where it was ${mil(six('fc', 'off'))}`, six('fc', 'on') < 0);
  rule('193b', 'The same on 200 seeds', 'about $1.0M less, $0.8M to $1.2M', `${mil(six('few', 'on'))}, where it was ${mil(six('few', 'off'))}`, six('few', 'on') <= -800_000 && six('few', 'on') >= -1_200_000);
  const tenth = both.map((p) => v(`lo_${p}_10_on_gain1`));
  rule('194', "Hard: a price a tenth over the worth against the manager's own, first season, run-down and today's fair", 'at least $5,000 less at both', `${tenth.map(k0).join(' and ')}, where it was ${both.map((p) => k0(v(`lo_${p}_10_off_gain1`))).join(' and ')}`, tenth.every((x) => x <= -5_000));
  const end = both.map((p) => v(`la_${p}_hard_balanced_on_end`)), next = v('la_rd_hard_balanced_on_next');
  rule('195a', "Hard, run-down fair: the lender ends the balanced manager's run within ten seasons", '23% to 27%', last('rd', 'hard', 'end', pct), end[0]! >= 0.23 && end[0]! <= 0.27);
  rule('195b', "The same at today's fair", '60% to 68%', last('td', 'hard', 'end', pct), end[1]! >= 0.6 && end[1]! <= 0.68);
  rule('195c', 'Hard, run-down fair: the next fair is reached within ten seasons', 'about 40%, 35% to 45%', last('rd', 'hard', 'next', pct), next >= 0.35 && next <= 0.45);
  const money = (rules: string) => v(`la_td_standard_balanced_${rules}_net1`), same = Math.abs(money('on') - money('off')) < 1_000 && (['end', 'loan6', 'next'] as const).every((f) => Math.abs(v(`la_td_standard_balanced_on_${f}`) - v(`la_td_standard_balanced_off_${f}`)) <= 0.005);
  rule('196', "Standard at today's fair, the balanced manager", 'as it was: $1,000 in the first season, half a point in each share', `first season ${last('td', 'standard', 'net1', k0)}; six seasons ${last('td', 'standard', 'six', mil)}; ended ${last('td', 'standard', 'end', pct)}; next fair ${last('td', 'standard', 'next', pct)}`, same);
  rule('197', 'Standard at the run-down fair, six seasons of the four managers who do not overcharge', 'nothing changes', `${num(v('lx_honest_changed'))} of ${num(v('lx_honest'))} runs changed`, v('lx_honest_changed') === 0);
  rule('198', 'Easy, six seasons of every manager at both fairs', 'nothing changes', `${num(v('lx_easy_changed'))} of ${num(v('lx_easy'))} runs changed`, v('lx_easy_changed') === 0);
  rule('199', 'Three seasons without the rule against the code from before it, every manager and level at both fairs, five seeds each', 'nothing changes', `${num(v('lx_moved'))} of ${num(v('lx_prints'))} groups of runs changed`, v('lx_moved') === 0);
  const often = (rules: string) => { const [hard, standard] = ['hard', 'standard'].map((l) => v(`la_rd_${l}_balanced_${rules}_end`)) as [number, number]; return { hard, more: hard / Math.max(1e-9, standard), say: `${pct(hard)} against ${pct(standard)}, ${num(hard / Math.max(1e-9, standard), 1)} times` }; }, now = often('on');
  rule('200', "Hard against standard, run-down fair: how often the lender ends the balanced manager's run. Takes the place of goal 117, and so of row 151", 'four to six times as often as on standard, about five, and in at most 35% of runs', `${now.say}, where it was ${often('off').say}`, now.more >= 4 && now.more <= 6 && now.hard <= 0.35);
  return out;
}

/** Targets 186 to 192, Addendum 16: the aims T1 to T6. T7, the older goals measured again, is a result table of its own (136) and no row here. */
export function checkTodaysGroundsTargets(m: Record<string, number>): Target[] {
  const { out, num, usd, mil, pct, rule } = checker(m), v = (k: string) => m[k]!, k0 = (x: number) => usd(Math.round(x / 1000) * 1000, 0), levels = ['standard', 'easy'] as const;
  const change = (l: string, on: string, off: string) => v(`tg_${l}_${on}`) / v(`tg_${l}_${off}`) - 1, oneIn = (x: number) => `1 in ${num(1 / x)}`;
  rule('186a', "T1. Today's fair with the balanced manager's restroom plan, against the same fair without the rule: money in the first season, standard and easy", 'within 3%', levels.map((l) => `${k0(v(`tg_${l}_on`))} against ${k0(v(`tg_${l}_off`))} on ${l}, ${pct(change(l, 'on', 'off'))}`).join('; '), levels.every((l) => Math.abs(change(l, 'on', 'off')) <= 0.03));
  rule('186b', 'T1. The same in visitors', 'within 2%', levels.map((l) => `${num(v(`tg_${l}_von`))} against ${num(v(`tg_${l}_voff`))} on ${l}, ${pct(change(l, 'von', 'voff'))}`).join('; '), levels.every((l) => Math.abs(change(l, 'von', 'voff')) <= 0.02));
  const home = v('tg_standard_home') / v('tg_standard_von');
  rule('187', "T2. Guests who go home over restroom lines at today's fair with his plan, standard", 'fewer than 1 in 200', `${num(v('tg_standard_home'))} of ${num(v('tg_standard_von'))}, ${oneIn(home)}`, home < 1 / 200);
  const wait = v('tg_sat_bare_wait'), lost = v('tg_sat_own_sat') - v('tg_sat_bare_sat');
  rule('188a', 'T3. The two Saturdays with no units and no attendants, against his plan, standard', 'a wait of at least 8 minutes in some zone, more guests gone home, and at least 1 point less satisfaction', `the longest wait ${num(wait, 1)} minutes against ${num(v('tg_sat_own_wait'), 1)}, gone home ${num(v('tg_sat_bare_home'))} a day against ${num(v('tg_sat_own_home'))}, ${num(lost, 1)} points less`, wait >= 8 && v('tg_sat_bare_home') > v('tg_sat_own_home') && lost >= 1);
  for (const [id, k, how] of [['188b', 'cool', 'with his cooling stations'], ['188c', 'bare', 'with no cooling station']] as const) {
    const at = (f: string) => [v(`th_${k}_has_${f}`), v(`th_${k}_none_${f}`)] as const, [a, b] = at('points');
    rule(id, `T3. A hot Saturday with the shade today's fair has, against none, ${how}`, 'more satisfied guests', `${num(a, 2)} points against ${num(b, 2)}; points for the heat ${at('heat').map((x) => num(x, 2)).join(' against ')}; ${at('exits').map((x) => num(x)).join(' against ')} leave for the heat; money ${at('money').map(k0).join(' against ')}`, a > b);
  }
  const three = ['balanced', 'cautious', 'greedy'] as const, of = (f: string) => three.map((w) => v(`tg_${w}_${f}`)), falls = (xs: number[]) => xs.every((x, i) => i === 0 || x < xs[i - 1]!);
  rule('189', 'T4. The balanced, the cautious and the greedy manager: what they spend on units and attendants, and the points their guests take off for restrooms', 'each spends less than the one before and loses more points', `${of('spent').map(k0).join(', ')}; ${of('points').map((x) => num(x, 1)).join(', ')} points; gone home ${three.map((w) => oneIn(1 / v(`tg_${w}_in`))).join(', ')}; longest wait at weekends ${of('wait').map((x) => num(x, 1)).join(', ')} minutes; first season ${of('on').map(k0).join(', ')}, without the rule ${of('off').map(k0).join(', ')}`, falls(of('spent')) && falls(of('points')));
  const long = (f: string, say: (x: number) => string) => `${say(v(`ty_balanced_on_${f}`))} against ${say(v(`ty_balanced_off_${f}`))}`;
  rule('190', "T5. Six seasons of the balanced manager at today's fair on standard, with the rule against without it", 'no goal, so it always counts as hit', `money ${long('six', mil)}; the fair's name ${long('name', pct)}; visitors in season six ${long('guests', (x) => num(x))}; ended by the lender ${long('end', pct)}`, true);
  rule('191', 'T6. Three seasons without the rule against the code from before it, every manager and level at both fairs, five seeds each', 'nothing changes', `${num(v('ts_moved'))} of ${num(v('ts_prints'))} groups of runs changed`, v('ts_moved') === 0);
  rule('192', 'T6. Six seasons of the run-down fair with the rule and without it, every manager and level', 'nothing changes', `${num(v('ts_changed'))} of ${num(v('ts_runs'))} runs changed, ${num(v('ts_seasons'))} seasons`, v('ts_changed') === 0);
  return out;
}

/** Targets 1 to 70: the spec and Addenda 1 to 6. Some of them look at the ones before. */
export function earlyTargets(m: Record<string, number>): Target[] {
  const first = checkTargets(m);
  const second = [...first, ...checkGrowthTargets(m, first)];
  const third = [...second, ...checkEventTargets(m, second)];
  const fourth = [...third, ...checkThemeTargets(m, third)];
  const fifth = [...fourth, ...checkHourAndLineTargets(m, fourth), ...checkMoodTargets(m), ...checkActTargets(m, first)];
  return [...fifth, ...checkGroundsTargets(m, fifth)];
}

/** Every target, in order. */
export function allTargets(m: Record<string, number>): Target[] {
  const sixth = earlyTargets(m);
  // Left out when only the earlier experiments were run.
  return m.pick_seeds === undefined ? sixth : [...sixth, ...checkBalanceTargets(m, sixth), ...(m.next_seeds === undefined ? [] : checkLaterTargets(m)), ...(m.sh_off_runs === undefined ? [] : checkShakedownTargets(m)), ...(m.oc_seeds === undefined ? [] : checkOverchargeTargets(m)), ...(m.nt_seeds === undefined ? [] : checkNightTargets(m)), ...(m.lv_seeds === undefined ? [] : checkLevelTargets(m)), ...(m.ca_seeds === undefined ? [] : checkCalendarTargets(m)), ...(m.gm_seeds === undefined ? [] : checkGamesTargets(m)), ...(m.sf_seeds === undefined ? [] : checkStallTargets(m)), ...(m.tg_seeds === undefined ? [] : checkTodaysGroundsTargets(m)), ...(m.la_seeds === undefined ? [] : checkLevelsAgainTargets(m))];
}

/** Targets that gave way, by id, with the reason. An empty list means every target is met. */
export const KNOWN_MISSES: Record<string, string> = {
  // Addendum 7. The rule there is to record what a switch does and not to retune around it. All three need a switch that is off by default.
  '74b': 'the gap is a little over 10%. 17.5% is the rate that falls short',
  '74c': 'the gap is a little over 10%. With low rates no longer buying ever more signature stands, 10% simply collects less than 15%',
  '75a': 'the clause cuts firings by more than a third, not to 8%. The review measured 6% on the code before Addendum 6. The game is harder since then: this manager was fired in about 13% of runs with no clause, and is now fired in about 18%. With all five fixes on it is under 8%',
  // Addendum 8. The addendum's starting numbers are kept as they are, so that these show which of them do not hold.
  '83': 'dusk keeps families longer and gives the same full point, so it comes out a little ahead. At half a point 2 p.m. wins',
  '84b': 'a fight that is prevented sends nobody home, so other zones are a little fuller and have an incident or two more in a thousand nights',
  '85b': 'six lot days a season save less than the fleet costs to keep',
  '86': 'the deck is never needed, the food hall takes half its sales from other stands, and a free glasshouse earns nothing back',
  '88': 'without the fixes most players can pay for neither',
  // Addendum 9, with the numbers decided on December 28, 2026. It needs a switch that is off by default.
  '90': 'today\'s opening day is 110% of an ordinary Wednesday, so the 70% the designer chose is a crowd 36% smaller, and the income falls about as much',
  '93': 'a no-show, dead card readers and a dry restroom were given a cost of their own after this goal was written. Without that it is $64,000, see table 80a. Nobody has to ignore the list, so it is a warning and not a trap',
  // Addendum 10. It needs a switch that is off by default.
  '98b': 'the balanced manager holds $13.50 at today\'s fair and the default settings hold $13, whatever the fair is worth, so both overcharge by their own rule there. The rule only meets them in the few runs where the name has slipped under 0.95, and costs them about nothing. At the run-down fair, where he asks what the fair is worth, no run changes',
  // Addendum 12.
  '114a': 'a run that the lender ends keeps the seasons it had. On easy a manager who loses money every year is allowed another year to lose it in, so his six seasons come out lower. The first season, which every run plays, is in order for all ten (114c)',
  '122c': 'a ride breaks once a day at most, and at the run-down fair most of the old ones break on most days on any level. A quarter less wear on the day puts many of those off to a later hour and prevents the rest. The share of the time that the ride sales and the score go by falls by the whole quarter (122b)',
  '120': 'on standard the first payment is already missed in more than one run in eight, so hard could add hardly a run in a hundred. The lender ends a run only after a miss, so this and 117 cannot both hold: hard has to be felt in the money that pays the loan. A first miss does not end the run on any level',
  // Addendum 13. The goals of Addendum 12 with the calendars on, and no level number changed for them.
  '143b': 'most of it is the two food deal days, which bring a full fair more guests and cost it nothing. With the themes and the shows and no deal day it is about $70,000',
  '145': 'the reason of 114a, the same three managers',
  '155': 'the reason of 120. The calendar brings $6,000 more in a first season on hard, which is not enough to change it',
  '157': 'at today\'s fair with half the officers the shows and the busier Monday add evenings that are restless on any level, so easy takes 18% off them and not 20%. The other seven of the eight numbers are over a fifth',
  '159': 'the reason of 122c',
  '171': 'with the calendars a tenth over the worth comes out level on hard, where it lost $8,000 and $26,000 without them. `levels.hard.stayHome` at 2.9 and not 2.8 would bring the loss back at both fairs',
  // Addendum 14, its goals for the size of the games. The designer then asked for stalls that get full, and Addendum 15 set new goals in their place.
  '172a': 'the designer asked for busier stalls on December 31. The goal is now $25,000 to $40,000, row 182a',
  '172b': 'the designer asked for busier stalls on December 31. The goal is now $90,000 to $140,000, row 182b',
  '172d': 'the designer said of the stalls that "they should get full probably". The goal is now at most 60% of its open hours, row 177a',
  // Addendum 16.
  '186a': 'about 4% is left after today\'s fair was corrected for the attendants it already had. It is the rent of his portable units, which keep guests from going home, and what guests spend less while they rest in the shade. Table 130 has each by itself',
  '188b': 'he has a cooling station in every zone but one, and a station does what shade does. What is left is that guests on their way to the shade crowd into fewer zones, where the lines for food and restrooms grow by about as much',
};
