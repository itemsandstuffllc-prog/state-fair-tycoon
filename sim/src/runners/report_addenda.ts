/** Parts 2 to 4 of the report: Addenda 2, 3 and 4. */
import { TUNABLES as T } from '../tunables.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

export function addendumSections(lab: Lab, all: Target[]): string {
  const m = lab.metrics;
  const table = (id: string): Table => lab.tables.find((t) => t.id === id)!;
  /** Cell by the values of the leading columns and a column name. */
  const at = (id: string, row: Cell[], col: string): Cell => {
    const t = table(id), r = t.rows.find((x) => row.every((v, i) => String(x[i]) === String(v))), c = t.columns.indexOf(col);
    if (!r || c < 0) throw new Error(`no cell ${id} / ${row.join(' ')} / ${col}`);
    return r[c]!;
  };
  const mil = (x: Cell | undefined) => `${Number(x) < 0 ? '-' : ''}$${(Math.abs(Number(x)) / 1e6).toFixed(2)}M`;
  const usd = (x: Cell | undefined) => `${Number(x) < 0 ? '-' : ''}$${Math.abs(Math.round(Number(x))).toLocaleString('en-US')}`;
  const pct = (x: number | undefined) => `${(100 * x!).toFixed(1)}%`;
  const block = (id: string, text = '') => { const t = table(id); return `### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const targets = (lo: number, hi: number) => {
    const g = all.filter((t) => { const k = parseInt(t.id, 10); return k >= lo && k <= hi; }), miss = g.filter((t) => !t.hit);
    return `${g.length - miss.length} of ${g.length} checks hit.\n\n${md(['id', 'target', 'goal', 'measured', 'result'], g.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : `missed (${t.gap})`]))}\n${miss.length ? `\n${miss.map((t) => `- ${t.id} gave way: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}`).join('\n')}\n` : ''}`;
  };
  const arc = (bot: string, year: number, col: string) => at('17b_rundown_arc', [bot, year], col);
  const arcRow = (bot: string) => [bot, ...[1, 2, 4, 6, 8, 10].map((y) => table('17b_rundown_arc').rows.some((r) => r[0] === bot && r[1] === y) ? `${arc(bot, y, '% of today')}%` : 'fired')];
  const R = T.starts.rundown;

  return `# Part 2. Addendum 2: run-down start, grades, variety, halls, own stands, sponsors

## Targets 15 to 24

${targets(15, 24)}
Every CSV from experiments 1 to 16 is identical to the one made before this work. Two tests also hold the model to numbers taken from the earlier code.

## What matters most

1. **The rebuild takes most of a decade.** Attendance starts at ${pct(m.rd_visitors)} of today's. The balanced manager averages ${arc('balanced', 5, '% of today')}% in season five, ${arc('balanced', 8, '% of today')}% in season eight and ${arc('balanced', 10, '% of today')}% in season ten. It first reaches 90% in a median year of ${at('18_rundown_loans', ['balanced'], 'median year at 90%')}. It matches the real 2026 crowd within ten seasons in ${at('18_rundown_loans', ['balanced'], '100% of today by yr 10')}% of runs.
2. **Cash is the brake in years one to three.** The full repair list costs ${mil(m.rd_repairs)}. Balanced cannot afford much of it until year three, once the loan and the first good seasons leave something over.
3. **Commission sets the speed of the climb.** By season six ${pct(m.g150_high6)} of stands are grade 3 or 4 at 15%, ${pct(m.g200_high6)} at 20% and ${pct(m.g250_high6)} at 25%.
4. **Chasing rent backfires.** The highest-rent hall mix earns ${usd(m.hall_rent_rent! - m.hall_balanced_rent!)} more in year one and ${mil(m.hall_balanced_five! - m.hall_rent_five!)} less over five seasons.
5. **A fair at the bottom needed a new rule.** Reputation cannot fall below ${T.reputation.min}, so a greedy manager starting there had nothing to lose and got rich. A share of the public now stays away after seasons worse than the floor. This is an addition for the designer to approve.

${md(['attendance, % of today', 'yr 1', 'yr 2', 'yr 4', 'yr 6', 'yr 8', 'yr 10'], ['baseline', 'cautious', 'balanced', 'greedy', 'no_security'].map(arcRow))}

Averages are over runs still going, so later years leave out managers who were fired.

## Experiments

${block('17a_rundown_pnl', `The do-nothing manager keeps the settings the old fair had: a $${R.gatePrice} gate, a short concert list, 60% of today's officers and a ${usd(R.marketing)} marketing budget.`)}
${block('17b_rundown_arc', `Even the do-nothing fair improves a little, because vendors who sell well move up on their own. It stalls near ${arc('baseline', 10, '% of today')}% of today's crowd with half its lots shut.`)}
${block('17c_today_systems', `Season one is the same to the dollar. After that the live fair earns more than the neutral one, mostly because its best vendors keep climbing: ${mil(m.live_net8)} against ${mil(m.neutral_net8)} in season eight. Experiments 1 to 16 use the neutral version.`)}
${block('18_rundown_loans', `Balanced pays off by season six in ${pct(m.rd_balanced_paid6)} of runs and is fired within ten in ${pct(m.rd_balanced_fired10)}. Running without security is punished less here than at a full-size fair: ${pct(m.rd_no_security_paid6)} still pay off by season six, against ${pct(m.no_security_paid5)} by year five in the \`today\` start. Small crowds make less trouble. Those runs then stall, and none reaches 90% of today by season eight.`)}
${block('19_grades', `In a rebuild the lowest rate tested earned the most. In the \`today\` start 17.5% was best over five seasons, because there the good vendors are already in place. Eight-season net here was ${mil(m.g125_net8)} at 12.5%, ${mil(m.g150_net8)} at 15%, ${mil(m.g175_net8)} at 17.5%, ${mil(m.g200_net8)} at 20% and ${mil(m.g250_net8)} at 25%.`)}
${block('20_variety', 'The bunched list has two items in each category: lemonade, ice cream, corn dogs, burgers, fries and funnel cakes.')}
${block('21_rides', `Ohio's real list is already close to the best mix for this crowd, so matching earns no more than the list itself. The mostly kiddie lineup earns less but pleases families a little more. A lineup short on low-limit rides cuts family ride spending by ${pct(1 - m.ride_tall_family!)}.`)}
${block('22a_halls', `The guest-pleasing mix beats the balanced one over five seasons (${mil(m.hall_guest_five)} against ${mil(m.hall_balanced_five)}), because the rent gap between categories is small beside the value of a happier crowd.`)}
${block('22b_saturation', 'The rule reads the same share and the same cost for every category. The total differs only because categories differ in appeal and pushiness.')}
${block('23a_own_stands', 'An own stand at market price keeps the whole sale, so it wins on busy days and loses on wet ones. On an ordinary Tuesday it falls just short.')}
${block('23b_own_stands_seasons', `At market price own stands add ${usd(m.own_five_2_100! - m.own_five_0_100!)} (two) and ${usd(m.own_five_4_100! - m.own_five_0_100!)} (four) over five seasons. The stands' own profit is ${usd(5 * Number(at('23b_own_stands_seasons', [2, '100%'], 'own stand profit a season')))} and ${usd(5 * Number(at('23b_own_stands_seasons', [4, '100%'], 'own stand profit a season')))} of that, before the commission the lost private stands would have paid. The rest most likely comes from the local-products bonus lifting reputation. That split was not tested on its own.`)}
${block('24a_sponsor_income')}
${block('24b_sponsor_incident', 'Each season is replayed from the same start with one event added, so only the event differs.')}
${block('24c_deal_length', `Three-year deals cost ${usd(m.spons_sum_ok_1! - m.spons_sum_ok_3!)} over six ordinary seasons. With a washed-out second season they come out ${usd(Math.abs(m.spons_sum_bad_3! - m.spons_sum_bad_1!))} ${m.spons_sum_bad_3! >= m.spons_sum_bad_1! ? 'ahead' : 'behind'}. They work as insurance.`)}
${block('24d_exclusive', `The exclusive adds ${usd(m.deal_drinks_income! - m.deal_default_income!)} a season and costs drink vendors and two drink items. It still comes out ahead over five seasons. Selling every naming right does not, once the clutter wears on guests.`)}
## New settings that matter most

${md(['setting', 'value', 'where it comes from'], [
    ['Lots open at the start', `${R.lots.back + R.lots.prime + R.lots.hall} of 134`, 'spec, about half'],
    ['Grade 1 stands at the start', R.popups, 'design choice, over the 60% target'],
    ['Fixed cost share: site, crowd', `${T.site.costSite}, ${T.site.costCrowd}`, 'design choice. Sets how fast costs return as the fair grows'],
    ['Lot repair: back, hall, prime', `$${T.projects.lotRepair.back.toLocaleString('en-US')}, $${T.projects.lotRepair.hall.toLocaleString('en-US')}, $${T.projects.lotRepair.prime.toLocaleString('en-US')}`, 'design choice'],
    ['Yearly chance to climb from grade 1, 2, 3', T.grades.climb.join(', '), 'design choice, after two good seasons'],
    ['Take-home that counts as a good season', `${T.grades.goodYear} of normal`, 'design choice'],
    ['Crowd lost per unit below the reputation floor', T.reputation.shunPer, 'design choice, added'],
    ['Draw of n stands selling one item', `n^${T.items.duplicate}`, 'design choice'],
    ['Ride spend by class strength', `power ${T.rides.depth}`, 'design choice'],
    ['Saturation share, all categories', `${100 * T.halls.categories[0].saturation}%`, 'design choice'],
    ['Annoyance past saturation, all categories', T.halls.annoyance, 'design choice'],
    ['Own stand labor per day', `$${T.ownStands.laborPerDay.toLocaleString('en-US')}`, 'design choice'],
    ['Sponsor offer: crowd power, reputation power', `${T.sponsors.crowdPower}, ${T.sponsors.repPower}`, 'design choice'],
    ['Booth rents', '$900 to $1,450, mean $1,150', 'inside Ohio\'s 2026 range of $900 to $1,500'],
    ['Ride counts', '24 thrill, 14 family, 17 kiddie', 'Ohio 2026 list: 22, 12, 14 and 7 untagged'],
  ])}

## How Addendum 2 was read, and what was added

- **Neutral means switched off.** The \`today\` start has a switch for the new systems and it is off by default. With it on, season one is identical and later seasons drift as shown above. The run-down start always has it on.
- **The run-down fair opens with cheaper settings.** A $13 gate would be overpriced for what is there, so it opens at $${R.gatePrice}, with fewer concerts and officers.
- **Costs follow what is open and how big the crowd is.** Payroll grows at once with the crowd and shrinks slowly.
- **A step up is likely after two good seasons, not certain.** It takes a second roll, and grade 3 or better needs an RV hookup.
- **Better applicants can replace pop-ups** when no lot is free, if the player allows it. Otherwise a pop-up keeps its lot until it leaves or climbs.
- **Saturation is one number for every category.** The addendum gives each category its own share. All ten hold the same value, so no kind of booth is singled out.
- **The 7 untagged rides are classed by height limit**, as 2 thrill, 2 family and 3 kiddie.
- **Minimum height works by group.** Families are 45% small children at 40 inches, 30% older children and 25% parents. Teens, adults and seniors each have one height. Many kiddie rides also turn away anyone over 48 or 54 inches.
- **Real ride names live in \`src/data/ohio_rides.ts\`.** The budget carnival and later contracts use the same kinds of height limits with plain placeholder names. Ride ages are invented, since none are published.
- **The hall line counts time in the exhibit buildings only**, not the concert hall.
- **One sponsor covers all 12 days.** Day sponsorship is one asset, not 12.
- **Ohio does not grant exclusive products to vendors** (2026 vendor manual), though its bottled water and ice come from contracted suppliers. The exclusive drink deal is a game choice.

## What looked wrong or arbitrary in Addendum 2

- **Some choices have a clear best answer.** Own stands at market price, the guest-pleasing hall mix and the exclusive drink deal all pay in the long run with little cost.
- **Baseline survivors get rich.** The ${arc('baseline', 10, 'runs still going %')}% of do-nothing runs that last ten seasons hold a median ${mil(arc('baseline', 10, 'median cash'))}. They are safe and stuck.
- **Balanced sits on cash after season six** because land is bought one parcel a winter.
- **Weather decides the first two years.** A do-nothing fair misses a payment in ${pct(m.rd_baseline_missed)} of runs. Balanced does in ${pct(m.rd_balanced_missed)}.
- **Unknown real figures.** Ride ages, booth mix, sponsor prices, repair costs and vendor grades have no published source.

## Questions for the designer, Addendum 2

1. Is the "public stays away" rule right, or should reputation be allowed to fall below its floor in the run-down start?
2. Balanced first reaches 90% of today in a median year of ${at('18_rundown_loans', ['balanced'], 'median year at 90%')}. Should it be slower?
3. Should running without security hurt more at a small fair?
4. Should hall rents spread wider than Ohio's real range, so that hard-sell booths tempt the player more?
5. Should own stands cost management time or a capped number of lots, so they are not always worth having?

# Part 3. Addendum 3: food deal day and closing show

## Targets 25 to 33

${targets(25, 33)}
## What matters most

1. **Two deal days are a treat, twelve are a trap.** Two Thursdays add ${mil(m.deals2_five! - m.deals0_five!)} over five seasons. Twelve lose ${mil(m.deals0_five! - m.deals12_five!)}, because only ${pct(m.deals12_back4)} of signature stands come back each winter, against ${pct(m.deals0_back4)} with none.
2. **The fair keeps the gain and vendors pay for it.** On a $3 Thursday the fair is up ${usd(m.deal_Thursday_3_gain)} while a grade 4 stand's take-home falls from ${usd(at('25_deal_day', ['Thursday', 'No deal'], 'grade 4 take'))} to ${usd(at('25_deal_day', ['Thursday', '$3'], 'grade 4 take'))}.
3. **A closing show does raise satisfaction, if the exits work.** With a full exit crew fireworks add ${m.show_Saturday_fireworks_full_sat!.toFixed(1)} points on a Saturday. With a lean crew the queue to leave turns that into ${m.show_Saturday_fireworks_lean_sat!.toFixed(1)}.
4. **Fridays and Saturdays are the right nights.** They pay for themselves. A show every night costs ${usd(m.sched_none_net! - m.sched_nightly_net!)} in the first season for the highest satisfaction of the three.
5. **A show without officers is dangerous.** Serious incidents go from ${pct(m.night_none_none)} to ${pct(m.night_none_fireworks)} on a fine Saturday. Under the weighted plan they stay at ${pct(m.night_weighted_fireworks)}.

## Experiments

${block('25_deal_day', 'Purchases per head rise and the average sale falls, so spend per head barely moves. On a Saturday the lots are nearly full, so most of the extra draw has nowhere to park.')}
${block('26_deal_days')}
${block('27_deal_variety')}
${block('28_show_night')}
${block('29a_show_schedule', `Over five seasons every night still trails weekends (${mil(m.sched_nightly_five)} against ${mil(m.sched_weekend_five)}). A drone show needs its sponsor to match fireworks.`)}
${block('29b_event_managers', `Balanced does better with events: ${pct(m.ev_balanced_with_reach90)} of runs reach 90% of today by season eight, against ${pct(m.ev_balanced_without_reach90)}. Greedy falls faster.`)}
${block('30_show_trouble', 'A quarter fewer officers is enough to turn a safe show night into a risky one.')}
${block('31_show_weather')}
## New settings that matter most

${md(['setting', 'value', 'where it comes from'], [
    ['Default deal price', '$3', 'Ohio 2026 $3 Thursdays'],
    ['Extra visits on a $3 day', `${100 * T.dealDay.lift}% for average price sensitivity`, 'design choice, fitted to the target'],
    ['Extra cost per dollar sold on a deal day', `${100 * T.dealDay.thinMargin}%`, 'design choice'],
    ['Extra chance to quit per deal day past two: grade 3, 4', `${100 * T.dealDay.leave.established}%, ${100 * T.dealDay.leave.iconic}%`, 'design choice'],
    ['Fireworks and drone show, per night', '$12,000, $30,000', 'design choice, the spec\'s starting points. Neither needed changing'],
    ['Exit crew, per show night', usd(T.show.exitCrewCost), 'design choice'],
    ['Guests held back in the last three hours', `${100 * T.show.stay}% of those leaving`, 'design choice'],
    ['Extra evening arrivals, weekday and weekend', T.show.arrivals.map((x) => `${100 * x}%`).join(', '), 'design choice'],
    ['Drone sponsor', usd(T.sponsors.assets.find((a) => a.id === 'drones')!.value), 'design choice, a season'],
  ])}

## How Addendum 3 was read, and what was added

- **The managers with events are a separate set.** Adding events to the original bots would have changed every loan result, so the earlier tables keep the original bots.
- **Deal days fade.** Past two a season the extra draw thins, on top of the vendor effects.
- **Full days replace, not add.** The extra draw shrinks once the lots pass ${100 * T.dealDay.crowdedOut[0]}% use and is gone at ${100 * T.dealDay.crowdedOut[1]}%.
- **People spend less while they watch.** Food and ride sales in the show hour are cut to ${100 * T.show.showSpend}%. Without this, sales after 19:00 rose past the 12% limit.
- **Show tests use the weighted security plan.** The default plan is thin on a Saturday, and with it a show night caused enough trouble to cancel its own profit in early tests.
- **The exit crew is billed only on show nights** and defaults to full. A cancelled show still owes for it.
- **Deal prices are held between $2 and $5.**

## What looked wrong or arbitrary in Addendum 3

- **A $2 deal beats $3 on day profit for the fair.** The model has no direct reason for the player to stop at $3 beyond vendor take-home.
- **Year-one net keeps rising up to eight deal days.** Like commission, the damage shows only in later winters. The player needs a warning.
- **The show line hits its cap on most fine nights**, so a bigger show would add nothing yet.
- **No real figure exists for any show effect or cost.** The size of the Saturday gain is a guess that fits the target.

## Questions for the designer, Addendum 3

1. Should vendors complain during the season when deal days are too many, so the cost is visible before winter?
2. Should the exit crew be a season-long hire that also helps on concert nights?
3. Is it right that a show can lose satisfaction when the exits are understaffed?

# Part 4. Addendum 4: themed days

## Targets 34 to 44

${targets(34, 44)}
Targets 37 and 38 pull against each other. Deeper discounts make the everyday-discount plan fail as intended but also drag down the real calendar. Both hold with the prices below, and target 38's gate figure passes narrowly.

## What matters most

1. **The real calendar is worth running.** Season attendance rises ${pct(m.cal_real_vis! / m.cal_none_vis! - 1)}. Year-one net falls ${usd(m.cal_none_net! - m.cal_real_net!)}. Five-season net ends ${usd(m.cal_real_five! - m.cal_none_five!)} higher. With the two $3 Thursdays, ${usd(m.cal_realdeal_five! - m.cal_none_five!)} higher.
2. **Discounts every day are ruinous.** Gate per head falls ${pct(1 - m.cal_daily_yield! / m.cal_none_yield!)} and the first season loses ${mil(Math.abs(m.cal_daily_net!))}.
3. **Few cards pay on the day.** On a Tuesday, Kids Day, College Student Day and Charity Drive Day make money and Veterans Day breaks about even. Senior Day and Family Discount Day buy goodwill and crowds at a loss.
4. **Where a card goes matters.** Family Discount Day costs ${usd(-m.place_mon!)} on a Monday and ${usd(-m.place_sat!)} on a Saturday.
5. **Veterans and Military Day calms the night without replacing officers.** With none on duty, the chance of a serious incident falls ${pct(1 - m.vets_Sunday_card! / m.vets_Sunday_plain!)} on a Sunday and ${pct(1 - m.vets_Saturday_card! / m.vets_Saturday_plain!)} on a Saturday, which still leaves ${pct(m.vets_Saturday_card)}.

## Experiments

${block('32_cards', 'Senior Day and Free Morning run through the new cards and give the same numbers as experiment 8.')}
${block('33a_calendars', 'The two weekday discounts alone cost more than they return. The free cards and the money-making ones carry the full calendar.')}
${block('33b_theme_managers', 'While its crowd is under 85% of today, balanced runs only the cards that cost little or pay for themselves, then moves to the full calendar. An early version that ran every discount from year one paid off its loan less often. The cautious manager still does that, and it hurts.')}
${block('34_placement')}
${block('35a_senior_heat', 'Older guests are more at risk, so two cooling stations only bring heat events back to a normal hot day.')}
${block('35b_college_night')}
${block('35c_kids_day', 'The gain depends on rides that small children can use. A thrill-heavy lineup barely covers the setup cost.')}
${block('35d_veterans_night', 'The effect is presence and a different evening crowd. It never counts as officers and costs nothing in the security budget.')}
${block('36_repeats', 'Shifted visits also pull from the other card days, so a second use draws a little less than the 60% setting.')}
## New settings that matter most

${md(['setting', 'value', 'where it comes from'], [
    ['Share of extra visits taken from other days', `${100 * T.themes.shifted}%`, 'design choice, inside the target range'],
    ['Draw of each further use of a card', `${100 * T.themes.repeat}% of the last`, 'design choice'],
    ['Goodwill cap over a season', `${T.themes.goodwillCap} points`, 'design choice'],
    ['Family Discount Day, gate paid: families, adults', T.themes.cards.family.pays.slice(0, 2).map((x) => `${Math.round(100 * x)}%`).join(', '), 'design choice around Ohio\'s $10 adults and free children'],
    ['Family Discount Day wristband', '$20 until 17:00', 'Ohio 2026'],
    ['Veterans and Military Day calm', `${100 * T.themes.cards.veterans.calm.teens}% fewer unsupervised teens, ${T.themes.cards.veterans.calm.presence} tension an hour`, 'design choice, designer\'s idea'],
    ['Senior Day heat risk', `${T.themes.cards.senior.heatRisk} times normal`, 'design choice'],
  ])}

## How Addendum 4 was read, and what was added

- **Cards are data** in \`themes.cards\`, and the calendar holds one card a day. Experiment 8 also tested both old promotions on one day, so a combined card exists for that row only.
- **Senior Day's knock-ons come from the crowd mix.** Seniors already arrive early, stay indoors and skip rides in the model. Only the heat risk is new.
- **Shifted visits are worked out from the calendar before any weather**, so the order of play cannot change them.
- **The real calendar here is the cards alone.** The $3 Thursdays are shown as a separate row, because they belong to Addendum 3. The first Thursday was also a kids' day in Ohio. One card a day means it holds the sensory morning only.
- **The everyday-discount plan alternates Family Discount Day and Senior Day**, the two deepest cuts.
- **"A heavy load on kiddie rides" is not modeled.** Rides have no queues or capacity in this part. Addendum 5 adds them.
- **Health screenings and the free tribute concert** from Ohio's Senior Day are left out.

## What looked wrong or arbitrary in Addendum 4

- **Senior Day draws a lot.** It keeps the old 75% lift in seniors, which gives ${pct(m.card_senior_Tuesday_vis)} more visitors. No real figure was found.
- **Kids Day pays even on a Saturday**, so it may be too strong next to the other cards.
- **Sensory Friendly Morning and Cause Day have almost no downside**, so a player will always use them. The goodwill cap is the only limit.

## Questions for the designer, Addendum 4

1. Should cards be scarce, for example a set number of discount days a season?
2. Should Senior Day be a smaller draw, or cost less?
3. Should some guests dislike a calendar with too many cause and sponsor days?

## Next steps across Addenda 2 to 4

Addendum 5 has since done the first two.

1. **Give rides capacity and queues.** Family Discount Day and Kids Day should strain the kiddie rides, and today they cannot.
2. **Show vendor mood during the season.** Commission, deal days and cheap own stands all look like free money until winter.
3. **Test the systems together.** Each was tuned mostly on its own. The managers in the last tables of parts 3 and 4 are the only combined runs.
`;
}
