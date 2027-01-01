import { TUNABLES as T } from '../tunables.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';
import { addendumSections } from './report_addenda.ts';
import { partFive } from './report_part5.ts';
import { partSix } from './report_part6.ts';
import { partSeven } from './report_part7.ts';
import { partEight } from './report_part8.ts';
import { partNine } from './report_part9.ts';
import { partTen } from './report_part10.ts';
import { partEleven } from './report_part11.ts';
import { partTwelve } from './report_part12.ts';
import { partThirteen } from './report_part13.ts';
import { partFourteen } from './report_part14.ts';
import { partFifteen } from './report_part15.ts';
import { partSixteen } from './report_part16.ts';
import { partSeventeen } from './report_part17.ts';

export const show = (c: Cell): string => (typeof c !== 'number' ? c : c < 0 ? `-${Math.abs(c).toLocaleString('en-US')}` : c.toLocaleString('en-US'));
export const md = (columns: string[], rows: Cell[][]): string => [`| ${columns.join(' | ')} |`, `|${columns.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(show).join(' | ')} |`)].join('\n');

/** Target rows that belong to the spec and Addendum 1. */
const FIRST_TARGETS = 34;

/** `again` is table 116, the older goals measured again, which a runner of its own writes. `passing` and `twice` are tables 118 and 126 of Addendum 15, written the same way, `todays` is table 136 of Addendum 16 and `latest` table 141 of Addendum 17. */
export function buildReport(lab: Lab, all: Target[], n: number, again?: Table, passing?: Table, twice?: Table, todays?: Table, latest?: Table): string {
  // The first part of the report covers the spec and Addendum 1. Each later addendum has its own section and targets.
  const targets = all.slice(0, FIRST_TARGETS);
  const m = lab.metrics;
  const table = (id: string) => lab.tables.find((t) => t.id === id)!;
  /** Cell by row label and column name. */
  const at = (id: string, row: string, col: string): Cell => {
    const t = table(id), r = t.rows.find((x) => String(x[0]) === row);
    const c = t.columns.indexOf(col);
    if (!r || c < 0) throw new Error(`no cell ${id} / ${row} / ${col}`);
    return r[c]!;
  };
  const mil = (x: Cell | undefined) => `${Number(x) < 0 ? '-' : ''}$${(Math.abs(Number(x)) / 1e6).toFixed(2)}M`;
  const usd = (x: Cell | undefined) => `${Number(x) < 0 ? '-' : ''}$${Math.abs(Math.round(Number(x))).toLocaleString('en-US')}`;
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  const block = (t: Table, text = '') => `### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`;
  const hits = targets.filter((t) => t.hit).length;
  const group = (lo: number, hi: number) => all.filter((t) => { const k = parseInt(t.id, 10); return k >= lo && k <= hi; });
  const parts: Cell[][] = [['1. Spec and Addendum 1', 1, 14], ['2. Growth: run-down start, grades, variety, halls, own stands, sponsors', 15, 24], ['3. Food deal day and closing show', 25, 33], ['4. Themed days', 34, 44], ['5. Hourly steps, ride lines, vendor mood and concert acts', 45, 58], ['6. Restrooms, chairlift crews, butter display, dairy counter and shade', 59, 70], ['7. Balance fixes as switches', 71, 78], ['8. Things to buy, giving back and the next fair', 79, 88], ['9. Opening Wednesday as a shakedown day', 89, 97], ['10. Charging more than the fair is worth', 98, 103], ['11. The nights after closing, and the rules about teens', 104, 112], ['12. Three difficulty levels', 113, 134], ['13. Theme days that pay their way, and managers with a calendar', 135, 171], ['14. Game stalls with books of their own', 172, 175], ['15. Game stalls that get full, and differ by where they stand', 176, 185], ['16. Restrooms and shade at today\'s fair', 186, 192], ['17. Overcharging and hard that bite again', 193, 199]]
    .map(([name, lo, hi]) => { const g = group(Number(lo), Number(hi)); return [name!, `${lo} to ${hi}`, `${g.filter((t) => t.hit).length} of ${g.length}`]; });
  const sec = table('06_security').rows;
  const cheapest = (night: string) => sec.filter((r) => r[0] === night).reduce((a, b) => (Number(b[12]) < Number(a[12]) ? b : a));
  const tue = cheapest('Quiet Tuesday'), sat = cheapest('Packed Saturday');

  return `# State Fair Tycoon balance report: Ohio, model v0

Written by \`npm run experiments\` from ${n.toLocaleString('en-US')} seeds per distribution. Longer side tests use 300 to 600 seeds. Every table is also a CSV in this folder. With 1,000 seeds, a percentage near 50% carries about 1.6 points of sampling error and one near 20% about 1.3.

The report has seventeen parts. Part 1 is the spec and Addendum 1, run in the \`today\` start with every later system neutral. Parts 2 to 17 are Addenda 2 to 17, each with its own targets tables.

${md(['part', 'targets', 'checks hit'], parts)}

Dollar figures come from the model. Only the "real anchor" column and the constants marked ANCHOR in \`src/tunables.ts\` are real-world numbers.

# Part 1. The spec and Addendum 1

## Result

${hits} of ${targets.length} target checks hit. The nine targets in the spec and the five in Addendum 1 are split into parts below.

${md(['id', 'target', 'goal', 'measured', 'result'], targets.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : `missed (${t.gap})`]))}

${targets.some((t) => !t.hit) ? targets.filter((t) => !t.hit).map((t) => `- ${t.id} gave way: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}`).join('\n') : 'No two targets conflicted in the end. The hot day target (10c) needs a caveat: the drop is ' + pct(-m.hotVersusRest!) + ' against the average of all other days and ' + pct(-m.hotVisitors_Saturday!) + ' against a fine day. The 13% anchor sits between the two.'}

## What matters most

1. **Commission is a slow trap.** Raising the rate always pays in year one: ${mil(at('03_commission', '15%', 'net yr 1'))} at 15%, ${mil(at('03_commission', '25%', 'net yr 1'))} at 25%, ${mil(at('03_commission', '30%', 'net yr 1'))} at 30%. Over five seasons the best rate is 17.5% at ${mil(at('03_commission', '17.5%', 'five-season net'))}. 25% loses ${mil(Math.abs(Number(at('03_commission', '25%', 'five-season net'))))} in total. At 30%, ${at('03_commission', '30%', 'iconic after 2 winters')} of 14 iconic vendors remain after two winters.
2. **Security needs are uneven across the week.** With no night officers a packed Saturday has a ${pct(m.satNone!)} chance of a fight or panic and a quiet Tuesday ${pct(m.tueNone!)}. The cheapest tested coverage is ${tue[1]} officers per zone on Tuesday and ${sat[1]} on Saturday, once refunds and lost reputation are counted. Placing officers by zone works better: the sensible plan stops nearly all Saturday trouble with ${Math.round(T.security.nightOfficers.reduce((a, b) => a + b, 0) * 1.5)} officers in all, against ${Number(sat[1]) * 6} spread evenly.
3. **The loan separates managers.** Paid off by year 5: balanced ${pct(m.balanced_paid5!)}, baseline ${pct(m.baseline_paid5!)}, cautious ${pct(m.cautious_paid5!)}, no_security ${pct(m.no_security_paid5!)}, greedy ${pct(m.greedy_paid5!)}. Greedy earns the most cash in year one and is always gone by year 4.
4. **A normal year is thin and weather decides it.** The default fair nets ${mil(m.net!)} on ${mil(at('01_baseline_pnl', 'Total revenue', 'mean'))} of revenue. ${pct(m.lossRate!)} of seasons lose money. With no storm day that falls to ${pct(m.lossNoStorm!)}. With two or more weekend storms it is ${at('10_weather', 'Two or more weekend storms', 'losing year %')}%.

## Experiments

${block(table('01_baseline_pnl'), `Receipts leaving out parking and rentals are ${mil(m.fairReceipts!)}. Ohio's reported fair revenue was $10.5M to $11.6M in FY2024, when parking was free and the gate was $1 lower. The model runs richer than the real fair, and the reason cannot be pinned down because Ohio does not publish revenue by line.`)}
${block(table('02_attendance'), `A fine Saturday averages ${show(Math.round(m.fineSaturday!))} against the real record of 119,660. The on-site lots fill on ${pct(m.fineSaturdayFull!)} of them.`)}
${block(table('03_commission'), 'Year one looks best at the highest rate because vendors have already signed. They judge last season in the first winter.')}
${block(table('04a_gate_price'), `A 25% rise costs ${pct(1 - m['gate16.25_vis']! / m.gate13_vis!)} of visitors in year one. Year one rewards a higher price up to about $18. Over five seasons $13 to $14 is best, because an overpriced gate wears down reputation.`)}
${block(table('04b_parking_price'), '$12 to $15 beats $10. Free parking brings more visitors but costs more than they are worth.')}
${block(table('05_park_and_ride'), 'The second lot roughly breaks even on Saturday and loses on every other day.')}
${block(table('06_security'))}
${block(table('06b_security_plans'), 'The sensible plan spends slightly less than the flat default and moves officers from quiet nights to busy ones. "No officers" also removes the daytime patrol, which is why its Tuesday risk is higher than target 5b. That target counts night officers only. With no patrols at all, a quiet Tuesday goes over the 20% limit.')}
${block(table('07_policies'), `The chaperone rule does the most. With nights otherwise safe it cuts evening attendance ${pct(m.chapEvening!)} and day income ${pct(m.chapIncome!)}. Detectors lower serious incidents but cost more than they save at this fair. The late teen activity turns nobody away and earns back its cost when security is thin. These five-season gains apply only to a fair that is short of officers.`)}
${block(table('08_promotions'), 'Both promotions raise attendance and lose money on the day. A senior day costs more because seniors who would have paid come free.')}
${block(table('09_concerts'), 'Tickets alone never explain a concert. The mid act earns through companions who pay the gate. On a packed Saturday a top act pushes out paying visitors who cannot park.')}
${block(table('10_weather'))}
${block(table('11a_loans'), 'A payment missed after the loan is cleared counts under "back in debt". Any loan paid early is the balanced or no_security manager using spare cash.')}
${block(table('11b_cash'), 'Zero means the shortfall was rolled into the loan. Blank means fewer than 2% of runs were still going.')}
${block(table('12_parcels'))}
${block(table('13_sales_by_weather'), 'Storm rows include the hours lost to closure.')}
${block(table('14a_hourly_sales'), `Lunch and dinner windows carry ${pct(m.rushTue!)} of Tuesday meal sales and ${pct(m.rushSat!)} on Saturday. Saturday's peaks are flat because kitchens are full.`)}
${block(table('14b_queues'))}
${block(table('15_cooling'), 'Two stations go to Food Row and the Midway. Four add the Gate Plaza and Kiddieland.')}
${block(table('16a_rv_hookups'), `Too few hookups drives out established and iconic vendors, and the ones hired to replace them are weaker. The money effect is small, because locals fill the empty lots.`)}
${block(table('16b_rv_fee'), `Above $${T.rv.offsiteCost.toLocaleString('en-US')} nobody rents a hookup, since lodging off site is cheaper, and the vendor list falls apart. The fee works as a second, flat commission and raises more than it costs up to about $2,000.`)}
## Tunables that matter most

${md(['setting', 'value', 'where it comes from'], [
    ['Base daily draw', T.demand.baseDraw, 'design choice, fitted to 1.03M a season'],
    ['Gate price curve (linear, squared)', `${T.demand.gateLinear}, ${T.demand.gateQuad}`, 'design choice, fitted to the spec'],
    ['On-site spaces x turnover', `${T.access.onSiteSpaces.toLocaleString('en-US')} x ${T.access.turnover}`, 'design choice, real capacity unknown'],
    ['Reputation per satisfaction point', T.reputation.perPoint, 'design choice. Sets how fast greed is punished'],
    ['Satisfaction score that holds reputation level', T.satisfaction.reference, 'design choice, fitted to the default fair'],
    ['Vendor reservation, iconic', `${100 * T.vendors.reservation.iconic[0]}% of normal sales`, 'design choice. Sets where iconic stands walk'],
    ['Fee passed into menu prices', T.vendors.passThrough, 'design choice'],
    ['Units lost per 1% menu price rise', `${T.vendors.unitElasticity}%`, 'design choice'],
    ['Teen tension rate', T.tension.teen, 'design choice'],
    ['Officers per 1,000 guests for full coverage', T.security.needPerThousand, 'design choice'],
    ['Reputation lost per fight, per panic', `${T.incidents.brawlReputation}, ${T.incidents.panicReputation}`, 'design choice'],
    ['Starting cash after the loan is spent', `$${T.loan.startCash.toLocaleString('en-US')}`, 'design choice'],
    ['Year-round overhead', `$${T.money.overhead.toLocaleString('en-US')}`, 'derived from Ohio agency payroll'],
    ['Offseason rentals, net', `$${T.money.rentals.toLocaleString('en-US')}`, 'design choice'],
  ])}

## How the spec was read

- **The loan is already spent.** The $2.0M covered start-up costs before play begins. The player starts with $${T.loan.startCash.toLocaleString('en-US')} in cash.
- **Vendors react after a season.** Opening contracts are signed whatever the rate, so the first reaction comes in winter one. If the player changes the rate for next year, vendors judge last season's sales at the new rate.
- **A serious incident** is a brawl or a panic. Vandalism is counted separately.
- **Hookups are a strong need, not an absolute one.** A big vendor without one quits half the time each winter and otherwise pays for lodging. New established and iconic applicants cannot be hired without one.
- **Free mornings** cover eligible groups (35% of morning visitors), not everyone. An open free morning lost about $145,000 in one day in an early test.
- **Defaults are a starting point, not the real fair.** Real Ohio already runs park and ride, metal detectors and a chaperone rule. They start switched off so the player can choose them.
- **Early payoff is allowed** and the balanced manager uses it. A cleared loan resets the missed-payment count. If cash later goes below zero, the shortfall becomes a new loan.
- **Vendor Village** is one of the eight parcels, as the addendum allows.

## Added beyond the spec, and why

- **Concert companions.** ${T.concerts.companions} extra paying visitors per ticket. Without them no concert tier paid for itself, since ticket holders skip the gate.
- **A job for daytime officers.** Without one, cutting them was free money. A thin day patrol now costs some satisfaction and starts the night tenser.
- **Beer sales.** Stopping beer early now loses some drink income. It was a free win before.
- **Extra ticketed nights share an audience.** Past ten nights each show draws less. Otherwise a mid act every night was always right.
- **Other crews rent spare RV hookups**, which gives extra pads a use.

## What Addendum 1 changed

Addendum 1 arrived before the simulation code was running, so its features were built in from the start. Tuning them did force these changes:

- Stand capacity was cut about 5% so Saturday loses ${pct(m.lostSat!)} of meal sales to queues.
- Heat exits, heat illness cost and station costs were set so two stations pay on hot days. The margin is thin: ${usd(m.cool_HotTuesday_2!)} on a hot Tuesday and ${usd(m.cool_HotSaturday_2!)} on a hot Saturday.
- The RV test showed that vendor turnover was raising average quality. Newcomers now start weaker than the vendors they replace.

## What felt wrong or arbitrary

- **25% commission is ruinous here, while the real Texas fair charges at least that.** Texas draws about twice Ohio's crowd over twice as many days, so its vendors sell for longer. Each new fair may need its own vendor settings.
- **Weather can end a good run.** Balanced still misses a payment in ${pct(m.balanced_missed!)} of runs and is fired by year 8 in ${pct(m.balanced_fired8!)}. In a separate check, 86% of its missed payments came in years with a storm day, while 39% of all years had one.
- **Greedy and no_security collapse very fast.** Greedy is fired by year 3 in ${at('11a_loans', 'greedy', 'fired by yr 3')}% of runs. A player may not see the cause in time without clear warnings.
- **Cautious does no better than baseline.** It pays for safety and drops the headliner, and neither one grows the fair.
- **Park and ride earns on weekend days but can cost reputation.** Extra guests strain gates, cleaning and patrols. In a separate five-season test of weekend lots with no added staff, it lost about $0.2M overall. That is a good lesson if the daily report explains it.
- **Two parcels are weak buys.** The Armory Lot takes ${at('12_parcels', 'Armory Lot', 'payback years')} years to pay back and Vendor Village ${at('12_parcels', 'Vendor Village', 'payback years')}. They may do better at a fair that has outgrown its lots. That was not tested.
- **Unknown real figures.** Parking capacity, officer cost, park-and-ride cost, Ohio's midway share and teen numbers are guesses. The night odds are tuned to the spec, not to any record of real incidents.

## Three changes to make next

1. **Give the player a cushion against storms**, such as rain insurance or a reserve fund. Weather is the largest cause of failure and has no counterplay yet.
2. **Show vendor mood before winter.** Raising the rate looks like pure profit for a whole season. A midseason warning would make it a choice instead of a trap.
3. **Tie growth to upkeep.** Make staff and patrol needs visible as crowds grow, then retest park and ride, the Armory Lot and Vendor Village at a larger fair.

${addendumSections(lab, all)}
${partFive(lab, all)}
${partSix(lab, all)}
${partSeven(lab, all)}
${partEight(lab, all)}
${partNine(lab, all)}
${partTen(lab, all)}
${partEleven(lab, all)}
${partTwelve(lab, all)}
${partThirteen(lab, all, lab.tables)}
${partFourteen(lab, all, again)}
${partFifteen(lab, all, passing, twice)}
${partSixteen(lab, all, todays)}
${partSeventeen(lab, all, latest)}`;
}
