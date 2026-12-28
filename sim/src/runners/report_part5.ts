/** Part 5 of the report: Addendum 5. */
import { TUNABLES as T } from '../tunables.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

export function partFive(lab: Lab, all: Target[]): string {
  const m = lab.metrics;
  const table = (id: string): Table => lab.tables.find((t) => t.id === id)!;
  const at = (id: string, row: Cell[], col: string): Cell => {
    const t = table(id), r = t.rows.find((x) => row.every((v, i) => String(x[i]) === String(v))), c = t.columns.indexOf(col);
    if (!r || c < 0) throw new Error(`no cell ${id} / ${row.join(' ')} / ${col}`);
    return r[c]!;
  };
  const mil = (x: Cell | undefined) => `${Number(x) < 0 ? '-' : ''}$${(Math.abs(Number(x)) / 1e6).toFixed(2)}M`;
  const usd = (x: Cell | undefined) => `${Number(x) < 0 ? '-' : ''}$${Math.abs(Math.round(Number(x))).toLocaleString('en-US')}`;
  const pct = (x: number | undefined) => `${(100 * x!).toFixed(1)}%`;
  const block = (id: string, text = '') => { const t = table(id); return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const targets = (ids: string[]) => {
    const g = all.filter((t) => ids.includes(t.id) || ids.includes(String(parseInt(t.id, 10)))), miss = g.filter((t) => !t.hit);
    return `${g.length - miss.length} of ${g.length} checks hit.\n\n${md(['id', 'target', 'goal', 'measured', 'result'], g.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : `missed (${t.gap})`]))}\n${miss.length ? `\n${miss.map((t) => `- ${t.id} gave way: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}`).join('\n')}\n` : ''}`;
  };
  const L = T.lines, A = T.acts, react = (k: string) => m[`react_${k}`];
  /** Smallest and largest ticket loss among the headliners on one night. */
  const starLoss = (night: 'tue' | 'sat') => { const xs = ['act21', 'act22', 'act23', 'act24'].map((a) => -m[`act_${a}_${night}_own`]!); return `${usd(Math.min(...xs))} to ${usd(Math.max(...xs))}`; };
  const bill = (name: string, col: string) => at('44_bills', [name], col);

  return `# Part 5. Addendum 5: hourly steps, ride lines, vendor mood and concert acts

Four parts, built in order. Experiments 1 to 36 and their targets still run with all of them off, and their files did not change by a byte.

## E1. Hourly steps

### Target 45

${targets(['45'])}
### What matters most

1. **The game can stop between any two hours.** \`beginDay\`, \`advanceHour\` and \`finishDay\` give the same day as one \`simulateDay\` call, down to the last digit.
2. **A saved game is plain JSON.** The test turns the day into text and back before every hour.
3. **The luck of a day is drawn before it starts**, so stopping, saving or replaying an hour cannot change it. Making a different choice at 20:00 and replaying meets the same luck.

### Experiments

${block('37_stepped')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [['Guests who go home when the player closes their zone', `${100 * T.midday.closeLeave}%`, 'design choice, under the 35% who leave after a fight']])}

### How E1 was read, and what was added

- **Officers can be changed at any hour but count and are paid only from 18:00**, as in the original plan. Extra ones cost the usual hourly rate from the hour they start.
- **Buses called mid-day reach only the guests still to come.** The lot is charged for the hours left.
- **A cool room is one more cooling station**, for that zone and day, charged for the hours left and with no setup cost.
- **Closing a zone** sends some of its guests home and the rest to the zones still open, which get more crowded. Closing the fair before 22:00 cancels a booked show, and half its price is still owed.
- **Staff move by headcount** between gate, sanitation and maintenance. Total wages stay the same.
- **Added:** the season loop was split the same way (\`beginSeason\`, \`openDay\`, \`closeDay\`, \`finishSeason\`), so a game does not have to copy the rules for bad press and shifted visits.

### What looked wrong or arbitrary in E1

- **Officers can be added at any hour with no call-out fee or delay.** A player could run bare until trouble shows, then flood a zone.
- **Closing early on a concert night refunds nobody.** The original early-close policy has the same gap.

### Questions for the designer, E1

1. Should officers called in at night cost more, or take an hour to arrive?
2. Should closing early on a concert night refund the tickets?

## E2. Ride capacity and lines

### Targets 46 to 49

${targets(['46a', '47', '48', '49'])}
Target 48 asks for a doubled wait. A normal Monday has almost no wait, so doubling alone would mean little. The check also asks for at least five minutes.

### What matters most

1. **Lines are a Saturday problem.** A fine Saturday loses ${pct(m.lines_real_sat)} of ride sales, mostly on thrill rides, and a normal Tuesday loses ${pct(m.lines_real_tue)}. Over a season it is ${at('39b_lines_seasons', ['on'], 'lost to lines yr 1 %')}%.
2. **A discount only sells what the rides can carry.** Family Discount Day loses ${usd(m.theme_family_real_card_lost)} of ride sales to lines. Eight more kiddie rides bring that down to ${usd(m.theme_family_more_card_lost)}.
3. **The old carnival is the choke point of the run-down fair.** At three quarters of today's crowd it loses ${pct(m.lines_old_sat)} of ride sales, so a better contract has to come before the crowd does.
4. **Mechanics earn their pay on busy days.** With none, a fine Saturday loses ${pct(m.lines_crew_0)} of ride sales. At the normal level it loses ${pct(m.lines_crew_1)}.

### Experiments

${block('38a_ride_lines')}
${block('38b_mechanics', 'Going from half a crew to a full one pays for itself in a day. Past the normal level the gain is smaller than the wages.')}
${block('39a_theme_lines', 'Family Discount Day was a sure crowd-pleaser in Part 4. With lines on it costs some satisfaction, and the ride money it was missing shows up as people walking away.')}
${block('39b_lines_seasons', 'Lines cost a little reputation each year, and most of the five-season loss comes from that rather than from lost ride sales.')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['Riders an hour', 'thrill 185, family 260, kiddie 155, others 110 to 335', 'design choice by kind of ride, in `src/data/ohio_rides.ts`. Not published'],
    ['Rides on one wristband', L.wristbandRides, 'design choice, about $3.17 a ride at $38'],
    ['Price of a single ride', `$${L.payPerRide.toFixed(2)}`, 'design choice around 3 credits at $1 (Ohio 2022)'],
    ['Patience: small children, older children, others', `${L.patience.join(', ')} minutes`, 'design choice'],
    ['Time to fix a ride', `${L.repairHours} hours at the normal crew`, 'design choice'],
    ['Breakdowns per year of age past 7', `+${100 * L.frailPerYear}%`, 'design choice'],
    ['Ride line score', `${L.satisfaction[0]} points per hour in line per visitor, at most ${L.satisfaction[1]}`, 'design choice'],
  ])}

### How E2 was read, and what was added

- **Lines switch on with the newer systems**, in the run-down start and in \`today\` with them on. The last argument of \`newFair\` turns them off. Experiments 1 to 36 use that.
- **Guests with the fewest rides open to them are placed first.** Everyone else walks to a shorter line. A small child cannot, so children wait longest.
- **A guest who gives up is a lost sale**, wristband or not. In life a wristband is already paid for, so the loss would come later, as fewer wristbands sold.
- **Breakdowns are now separate events.** The older average downtime still trims ride demand as before, and a broken ride also takes no riders until it is fixed. A small part of that is counted twice.
- **Added: older rides break more often.** Without it the run-down fair's rides lost just under 10%.
- **The South Midway parcel** adds the same share to capacity as it does to demand.

### What looked wrong or arbitrary in E2

- **The capacities are low for real rides.** Ride spending is anchored near $3.20 a guest, which works out to about one ride each. For 55 rides to fill up on that, each must carry only 110 to 335 people an hour.
- **Thrill rides hold the longest lines on Saturday**, at the 45 minute limit for most of the evening. Teens are 14% of guests and take over a third of the rides.
- **A longer wait does not send anyone to buy food or see an exhibit.** They stay on the Midway and keep spending as before.

### Questions for the designer, E2

1. Should the player be able to sell a pass that skips the line, or cap wristband sales on a busy day?
2. Should people in line spend less on food, or more?
3. Is a loss of about 7% on a fine Saturday enough for the player to notice?

## E3. Vendor mood during the season

### Targets 46 and 50 to 52

${targets(['46b', '50', '51', '52'])}
Target 51 does not name a start. It is measured in \`today\` with the newer systems on. In the run-down start the same 25% commission brings a warning in only ${pct(m.rundown_c250_d0_ever)} of first seasons, because pop-ups and plain trailers accept almost any terms and few of them leave. That is a true reading of the winter rule, not a fault in the mood.

### What matters most

1. **Mood tells the truth about winter.** Vendors in the lowest band leave ${pct(m.mood_low_left)} of the time and those in the highest ${pct(m.mood_high_left)}. It uses the same rule as the winter decision, and that rule did not change.
2. **Greed shows within days.** At 25% commission ${pct(m.warn_c250_d0_day4)} of fairs hear about it by day 4. Twelve deal days bring a note on day 1.
3. **Listening pays, except when nothing is wrong.** A manager who opens at 25% and answers warnings ends five seasons ${mil(react('today_c250_d0'))} better off than one who does not. With twelve deal days it is ${mil(react('today_c150_d12'))}. At sensible settings, answering the rare warning costs ${usd(-react('today_c150_d2')!)}.
4. **Rain makes some of the noise.** At 15% the few warnings that come are led by the weather, which the player cannot fix.

### Experiments

${block('40a_mood_by_grade')}
${block('40b_mood_bands')}
${block('41a_warnings')}
${block('41b_listening', 'One step for each warning is slow. A manager who opens with twelve deal days still runs several of them in year five.')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['Mood that counts as unhappy', `under ${T.mood.unhappyBelow}`, 'design choice'],
    ['Share of a grade for a note, a letter, a public complaint', T.mood.warnings.map((w) => `${Math.round(100 * w[1])}%`).join(', '), 'design choice'],
    ['Points lost to weather that nobody blames on the fair', `${100 * T.mood.weatherExcuse}%`, 'design choice'],
    ['Smallest grade that speaks up', `${T.mood.smallestGroup} stands`, 'design choice'],
  ])}

### How E3 was read, and what was added

- **Mood is the chance of coming back**, from 0 to 100. Each vendor takes its sales so far, assumes normal trade for the days left, and applies the winter rule. By closing day no guess is left.
- **A cause is worth the mood it would give back if it were taken away.** Weather is measured against fine days, commission against 15%.
- **There is one ladder of warnings a season**, one step a day at most, and the angriest grade speaks. The groups have placeholder names.
- **Vendors excuse the weather in part** before they write in. Without that, a wet week at fair terms set off as many warnings as target 51 allows.
- **The reading is only worked out for managers who ask for it**, which keeps every other run as fast as before.

### What looked wrong or arbitrary in E3

- **Grade 4 does nearly all the complaining.** There are 14 of them and they want the most, so four unhappy ones set off a note.
- **At 20% commission most first warnings blame the weather.** Rain tips over vendors whom the higher fee had already pushed to the edge. Commission comes second in those notes, and the fee is the part the player can change.
- **The second cause can be small.** Target 52 wants two, so a note about commission may name slow days that cost a point or two.
- **Twelve deal days are punished before they happen.** Vendors know the calendar, so the note comes on day 1.

### Questions for the designer, E3

1. Should the run-down fair's pop-ups complain more loudly, so a new player gets the lesson in year one?
2. Should answering a warning during the season calm vendors, or only a change for next year?
3. Should each grade have its own ladder?

## E4. Concert acts with booking prices

### Targets 53 to 58

${targets(['53', '54', '55', '56', '57', '58'])}
Targets 54 and 56 pull against each other. A star can charge more on a Saturday, which would make it pay on the very day the spec wants it to lose. Neither target gave way, because big names here draw almost the same crowd on any night (weight ${A.nightWeight.headliner} on the night factor).

### What matters most

1. **A star does not pay for itself in the hall.** Even at their best price, the four headliners lose ${starLoss('tue')} on tickets on a Tuesday and ${starLoss('sat')} on a packed Saturday. On the Tuesday their fans' other spending covers that. On the Saturday they take parking from guests who would have paid the gate.
2. **The middle of the bill makes the money.** Over five seasons the balanced bill nets ${mil(m.bill_balanced_five)}, star-heavy ${mil(m.bill_stars_five)}, all-local ${mil(m.bill_local_five)}.
3. **Deposits hurt before the show does.** The star-heavy bill leaves cash ${mil(-Number(bill('Star-heavy', 'cash change after first winter')))} lower after the first winter, in spite of the season's profit.
4. **Grandstand Field changes the answer.** With its extra seats the best headliner clears ${usd(m.field_best)} on tickets alone.
5. **Pricing 50% over the band always loses.** So does giving a costly show away.

### Experiments

${block('42_acts')}
${block('43_ticket_price', 'Below its best price the headliner simply sells out. Every dollar under it is given away.')}
${block('44_bills')}
${block('45_grandstand')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['The roster', '24 acts', 'design choice, in `src/data/acts.ts`. Ohio does not publish what it pays'],
    ['Price response', `power ${A.pricePower}`, 'design choice. Income peaks at the reference price when seats are no limit'],
    ['Headliners before they share the same fans', A.freshStars, 'design choice'],
    ['Lift in the whole fair from a big name', `about ${(100 * A.buzz * (11_600 - A.buzzFrom)).toFixed(1)}% for one headliner, ${100 * A.buzzCap}% at most`, 'design choice, small on purpose'],
    ['Deposit', `${100 * A.deposit}%`, 'spec'],
    ['Share of a free show\'s crowd that came for it', `${100 * A.freeOwnDraw}%`, 'design choice'],
  ])}

### How E4 was read, and what was added

- **A policy with no bill keeps the three original tiers**, numbers and all. That is still the default, so the scripted managers did not move. The game should set \`bill\`.
- **An act is an id, a level, an audience and four numbers.** A test fails if anyone adds a field. There is no name and no kind of music in the simulation.
- **An act reaches the night only through its crowd.** Teens and young adults raise the unsupervised share, older adults lower it, by the same rule as any other guest.
- **Friends come from the act's own audience.** The original tiers spread them over all guests.
- **Season one has no winter before it**, so its acts are paid in full at the fair. The first deposits fall due the next winter, before repairs and land.
- **An act the fair cannot put a deposit on is not booked**, in calendar order. Dropping a signed act forfeits the deposit.
- **Added: headliners share fans.** Past two a season each draws a little less, like deal days and closing shows.

### What looked wrong or arbitrary in E4

- **Deposits are heavy next to the real starting cash.** With the loan running, the balanced manager loses ${bill('Balanced', 'acts lost for want of a deposit, 5 yrs')} acts over five years on the balanced bill for want of a deposit, and ${bill('Star-heavy', 'acts lost for want of a deposit, 5 yrs')} on the star-heavy one.
- **The best price is almost always the reference price.** Only headliners in the hall have a real pricing decision, since they sell out.
- **Acts for teens lose some of their Saturday value** to trouble, because the default Saturday security is thin. With the weighted plan that should shrink. It was not tested here.
- **The Saturday loss on a headliner is small next to its price.** A few thousand dollars either way on a booking near $700,000 decides it, so a small change elsewhere in the model could tip it.
- **The effect on a packed Saturday leans on parking.** With a park-and-ride lot running, a Saturday headliner may pay. That was not tested either.

### Questions for the designer, E4

1. Should an act's price band be shown to the player, or learned from last year's sales?
2. When cash is short, should the fair keep the act it wants most instead of the first on the calendar?
3. Should the same act draw less if it comes back the next year?
`;
}
