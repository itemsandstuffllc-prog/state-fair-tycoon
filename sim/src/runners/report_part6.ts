/** Part 6 of the report: Addendum 6. */
import { TUNABLES as T } from '../tunables.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

export function partSix(lab: Lab, all: Target[]): string {
  const m = lab.metrics, v = (k: string): number => m[k]!;
  const table = (id: string): Table => lab.tables.find((t) => t.id === id)!;
  const at = (id: string, row: Cell[], col: string): number => {
    const t = table(id), r = t.rows.find((x) => row.every((c, i) => String(x[i]) === String(c))), c = t.columns.indexOf(col);
    if (!r || c < 0) throw new Error(`no cell ${id} / ${row.join(' ')} / ${col}`);
    return Number(r[c]);
  };
  const mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`;
  const usd = (x: number) => `${x < 0 ? '-' : ''}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`;
  const pct = (x: number, d = 1) => `${(100 * x).toFixed(d)}%`;
  const block = (id: string, text = '') => { const t = table(id); return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const targets = (ids: string[]) => {
    const g = all.filter((t) => ids.includes(t.id)), miss = g.filter((t) => !t.hit);
    return `${g.length - miss.length} of ${g.length} checks hit.\n\n${md(['id', 'target', 'goal', 'measured', 'result'], g.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : `missed (${t.gap})`]))}\n${miss.length ? `\n${miss.map((t) => `- ${t.id} gave way: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}`).join('\n')}\n` : ''}`;
  };
  const R = T.restrooms, C = T.chairlift, B = T.butter, D = T.dairy, S = T.shade;
  const units = R.test.portables.reduce<number>((a, b) => a + b, 0);

  return `# Part 6. Addendum 6: restrooms, chairlift crews, the butter display, the dairy counter and shade

Five parts, built in order. Each has its own switch. Experiments 1 to 45 and their targets still run with all five off, and their files did not change by a byte.

### Targets 59 and 60

${targets(['59', '60'])}
### What the five parts do together

${block('54b_all_parts', `With everything on, the \`today\` fair nets ${usd(v('whole_on_net') - v('whole_off_net'))} more in year one. Most of that is ${usd(v('whole_on_lift'))} from the chairlift, which the earlier parts never counted as income. Satisfaction drops from ${v('whole_off_sat').toFixed(1)} to ${v('whole_on_sat').toFixed(1)}, mainly from restrooms. Over five seasons the lower name takes the extra money back: ${mil(v('whole_on_five'))} on against ${mil(v('whole_off_five'))} off.`)}
## F1. Restrooms

### Targets 61 to 64

${targets(['61', '62', '63', '64'])}
### What matters most

1. **Food Row and the Midway have no restrooms, so they feel it first.** On a normal Tuesday those guests only walk next door. On a fine Saturday the wait there reaches ${v('wc_sat_longest').toFixed(1)} minutes.
2. **Repair, do not rent.** ${units} portable units clear the run-down fair's lines for ${usd(at('47a_rundown_restrooms', ['8 closed, portable units'], 'rent for the season $'))} a season. Reopening all 8 buildings costs ${usd(8 * R.repair)} once. Over five seasons, repairing comes out ${usd(v('rwc_five_repair') - v('rwc_five_rent'))} ahead of renting.
3. **A fair that never improves does best by doing nothing.** With default settings, leaving the 8 buildings shut nets ${mil(v('rwc_five_nothing'))} over five seasons. Repairing them without ever renting nets ${mil(v('rwc_five_bare'))}. The name of that fair is already on the floor, so happier guests bring in little.
4. **A fair that is growing gains a lot.** Under the balanced manager the same repair adds ${mil(v('grow_reopen_five') - v('grow_leave_five'))} over five seasons and ${mil(v('grow_reopen_eight') - v('grow_leave_eight'))} over eight.
5. **Attendants are the cheapest satisfaction on the grounds.** A full complement costs ${usd(at('48_attendants', ['Full'], 'wages for the day $'))} on a fine Saturday and is worth ${(v('attend_0') - v('attend_1')).toFixed(1)} points.

### Experiments

${block('46a_restrooms')}
${block('46b_restroom_hours')}
${block('47a_rundown_restrooms', 'Portable units end the lines. They do not end the complaints, since guests mark them down however clean they are.')}
${block('47b_rent_or_repair')}
${block('47c_repair_and_grow')}
${block('48_attendants', 'Half a crew helps far less than half as much. The buildings get dirty faster than half a crew can clean, so they are bad by mid-afternoon either way.')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['Visits per guest-hour: families, adults, seniors, teens', R.visitsPerHour.join(', '), 'design choice. The gaps come only from age'],
    ['One building', `${R.fixtures} fixtures at ${R.visitsPerFixture} visits an hour`, 'design choice'],
    ['One portable unit', `${R.visitsPerPortable} visits an hour, ${usd(R.unitRent)} a season, ${usd(R.accessibleRent)} if accessible`, 'design choice'],
    ['Accessible units', `at least ${100 * R.accessibleShare}% in every zone, rounded up`, 'U.S. Access Board guide to the ADA standards'],
    ['Longest a guest will wait', `${R.patience} minutes in line, plus a ${R.walk} minute walk to another zone`, 'design choice'],
    ['Restroom lines score', `${R.lines[0]} points per hour of waiting per visitor, at most ${R.lines[1]}`, 'design choice'],
    ['Condition: lost in a busy hour, restored by a full crew', `${R.wear}, ${R.restore}`, 'design choice. The gap between them decides how a busy day goes'],
    ['Attendants', `${R.attendantsPerBuilding} a building at the seasonal wage`, 'design choice'],
    ['Reopen a building, build a new one', `${usd(R.repair)}, ${usd(R.build)}`, 'design choice'],
  ])}

### How F1 was read, and what was added

- **A zone's own guests go first.** Guests from other zones get what is left. That is why Food Row and the Midway wait longest.
- **Which zones are neighbors is data**, in \`src/data/ohio_restrooms.ts\`, beside the building counts. The Midway can reach the barns side.
- **Giving up sends ${100 * R.goHome}% of those guests home.** The rest hold on. They count as having waited the full tolerance.
- **The walk counts as waiting**, so the lines score is never quite zero while Food Row has no building of its own.
- **Attendants are a level for each day**, like the other staff. Extra ones above a full complement still help.
- **The one-in-twenty rule is applied zone by zone** and rounds up, so a single unit in a zone is an accessible one.
- **No other difference between guests enters the visit rate.** A test checks that it has one number for each existing group.

### What looked wrong or arbitrary in F1

- **The waits sit on their limit.** On a busy day most lines reach the ${R.patience} minute tolerance and stay there. The player sees how many hours it lasts more than how bad it is.
- **The run-down fair is as short of restrooms as \`today\` is on a Saturday.** Losing 8 of 23 buildings and drawing a smaller crowd cancel out.
- **The Barns never have a line.** They hold 15 buildings, and the overflow only takes what is spare.

### Questions for the designer, F1

1. Should a new building in Food Row cost less, since that is where the lines are?
2. Should the balanced manager learn to reopen restrooms early? Today it leaves them shut.
3. Is a sharp drop between a full and a half crew the lesson you want?

## F2. Chairlift crews

### Targets 65 and 66

${targets(['65', '66'])}
### What matters most

1. **Match the crew to the day.** On a fine Saturday a crew of 3 sells ${pct(v('lift_sat_3_short'))} less than a crew of 5 and the full crew nets ${usd(v('lift_sat_5_net') - v('lift_sat_3_net'))} more. On a normal Tuesday 3 is enough and saves ${usd(v('lift_tue_3_net') - v('lift_tue_5_net'))}.
2. **Two is too few on any day.** It loses ${pct(v('lift_tue_2_short'))} of ticket sales even on a Tuesday.
3. **The fourth attendant does most of the work.** On a Saturday the step from 3 to 4 adds ${usd(v('lift_sat_4_net') - v('lift_sat_3_net'))}. The step from 4 to 5 adds ${usd(v('lift_sat_5_net') - v('lift_sat_4_net'))}.
4. **The real price is the best price.** The day's net peaks at $${v('lift_best')} one way.

### Experiments

${block('49_chairlift_crews')}
${block('50_chairlift_price')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['One way, round trip', `$${C.oneWay}, $${C.roundTrip}`, 'Ohio 2026'],
    ['Hours', '9:00 to 22:00', 'Ohio 2026'],
    ['Riders an hour each way, full crew', C.capacity, 'design choice. Not published'],
    ['Tickets wanted per guest-hour', C.perGuestHour, 'design choice, about 1 ticket for every 21 visitors'],
    ['Capacity lost for each attendant short of five', `${100 * C.perMissing}%`, 'design choice'],
    ['Longest a guest will wait', `${C.patience} minutes`, 'design choice'],
    ['Before the overhaul', `capacity down ${Math.round(50 * C.wornCapacity)}%, demand down ${Math.round(50 * C.wornDemand)}%`, 'design choice'],
  ])}

### How F2 was read, and what was added

- **Buyers start at either end in equal numbers.** Each station has its own line, crew and capacity.
- **A round trip needs two seats.** The rider comes back an hour later, has already paid and boards first. Anyone still away at 22:00 walks, with no refund.
- **Fewer people want a round trip as its price nears two single tickets**, and nobody does at that point.
- **The chairlift stops if either station's zone is closed**, as well as in a storm. The crew is still paid.
- **Its line adds to the same score as the carnival's lines.**

### What looked wrong or arbitrary in F2

- **It is nearly free money.** Crew wages are the only cost charged to it. Power and upkeep are assumed to be in the fixed running costs. It clears ${usd(v('whole_on_lift'))} a season.
- **Chairlift tickets do not take money from other rides or food.** In life some would.
- **Wages are small next to ticket sales**, so a wrong crew on a Tuesday costs only a few hundred dollars.

### Questions for the designer, F2

1. Should the chairlift carry its own yearly inspection and power bill?
2. Should a broken chairlift be an event, as with the carnival rides?

## F3. The butter display

### Target 67

${targets(['67'])}
### What matters most

1. **A new theme pays at a healthy fair.** It brings ${pct(v('butter_every_lift'), 2)} more visitors that season. New every year ends five seasons ${mil(v('butter_every_five') - v('butter_never_five'))} ahead of never.
2. **Every other year gets ${pct((v('butter_other_five') - v('butter_never_five')) / (v('butter_every_five') - v('butter_never_five')), 0)} of that gain** for three new themes instead of five. It never lets the display go stale.
3. **The presenter is a modest extra**, about ${usd(v('butter_sponsor'))} a season.

### Experiments

${block('51_butter')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['Display cost: keep, extra for a new theme', `${usd(B.keepCost)}, ${usd(B.newCost)}`, 'design choice. Not published'],
    ['Extra visits on opening day', `${100 * B.lift}%, then ${100 * B.fade}% of the day before`, 'design choice'],
    ['Landmark points from a new theme', B.points, 'design choice'],
    ['Landmark points lost from the third year', `${B.stale[0]} a year, at most ${B.stale[1]}`, 'design choice'],
    ['Presenter of the display', `${usd(B.sponsor.value)} at today's crowd in the barns`, 'design choice'],
  ])}

### How F3 was read, and what was added

- **The fair opens with a theme in its second year**, which neither helps nor hurts. That keeps season one the same for a player who has had no winter yet.
- **The display is paid for in the season it is shown**, not in the winter before.
- **Every other year** here means new themes in years 1, 3 and 5.

### What looked wrong or arbitrary in F3

- **There is no real decision at a healthy fair.** New every year is always best there. Money pressure in the first years is what makes it a choice.
- **The lift falls on opening week whatever the calendar holds.** A new theme and a discount day on opening day simply add up.

### Questions for the designer, F3

1. Should the player pick a theme by name, with some that suit families or seniors better?
2. Should the price of a new theme rise with the size of the fair?

## F4. The dairy counter

### Target 68

${targets(['68'])}
### What matters most

1. **It earns a little every day and a lot in the heat.** It nets ${usd(v('dairy_tue_100_net'))} on a mild Tuesday and ${usd(v('dairy_hot_100_net'))} on a hot Saturday.
2. **Cheap milk is a gift with a price.** At 40% of market it loses ${usd(-v('dairy_tue_40_net'))} on a mild Tuesday. It also takes ${pct(-v('dairy_tue_40_rivals'), 0)} of the sales of the indoor drink stands.
3. **On a hot Saturday those stands barely notice.** They lose ${pct(-v('dairy_hot_40_rivals'))}, because the cheap counter is already serving all it can.

### Experiments

${block('52_dairy')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['Visits to the display per guest-hour: families, adults, seniors, teens', D.visits.join(', '), 'design choice'],
    ['Spent at the counter per visit to the display', `$${D.spend.toFixed(2)}`, 'design choice'],
    ['Visits to the display on a hot day, on a rainy day', `${D.visitWeather.hot} and ${D.visitWeather.rain} times normal`, 'design choice, after A1'],
    ['Most it can sell in an hour', usd(D.capacityPerHour), 'design choice'],
    ['Stock, labor, setup, effect of a low price', "the same as the fair's other stands", 'B5'],
  ])}

### How F4 was read, and what was added

- **Heat works twice.** The A1 rule lifts frozen sales by half. A cool building also draws more people to the display. With the first alone, a hot Saturday sold under 1.5 times a mild one, because fewer people come in the heat.
- **"Nearby vendors" are the drink and frozen stands indoors.** The model keeps one market for the halls, so a stand by the concert hall feels it too.
- **It counts as one more fair-run stand for satisfaction**, and a low price also makes indoor drink vendors a little more likely to leave.

### What looked wrong or arbitrary in F4

- **The hit to private stands at 40% is large.** The B5 rule sends 65% of the extra cheap sales out of their tills, and there are few indoor drink stands to share it.
- **At market price the counter takes nothing from anyone.** All its customers are assumed to be extra.

### Questions for the designer, F4

1. Should a famous cheap price, like New York's 25 cent milk, bring visitors to the fair by itself?

## F5. Shade

### Targets 69 and 70

${targets(['69', '70'])}
### What matters most

1. **Shade helps a little and cooling stations help a lot.** On a heat wave Saturday shade alone cuts early exits ${pct(v('heat_shade'))} and a station in every zone cuts them ${pct(v('heat_cool'))}. With both it is ${pct(v('heat_both'))}.
2. **Rest costs the stands.** A guest in the shade spends $${v('rest_spend').toFixed(2)} an hour against $${v('rest_other').toFixed(2)} for others outdoors. The fair takes in ${usd(at('53_shade', ['No relief'], 'day contribution $') - at('53_shade', ['Shade only'], 'day contribution $'))} less that day than it would with no shade at all.
3. **Trees are a slow buy.** Planted in Food Row, they are still ${usd(-v('trees_3'))} behind after season three and ${usd(v('trees_8'))} ahead after season eight.

### Experiments

${block('53_shade')}
${block('54_trees', 'The gain comes on hot days, so it depends on the weather. In a separate check of 400 fairs, the trees had paid for themselves by season eight in about six of ten.')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['Depth of shade: Gate Plaza, Food Row, Midway, Kiddieland and Park', S.value.join(', '), 'design choice'],
    ['Places to rest, in the same order', S.places.map((x) => x.toLocaleString('en-US')).join(', '), 'design choice'],
    ['Outdoor guests who look for shade in a hot hour', `${100 * S.seek}%`, 'design choice'],
    ['Heat relief in the deepest shade', `${100 * S.relief}%`, 'design choice, just under a cooling station'],
    ['Spending while resting', `${100 * S.restSpend}% of normal on food, none of it extra later`, 'design choice'],
    ['Shade trees', `${usd(S.trees.price)}, then ${S.trees.places} places and ${S.trees.value} of shade a season for ${S.trees.seasons} seasons`, 'design choice'],
  ])}

### How F5 was read, and what was added

- **Guests use shade in their own zone first**, then walk to wherever there is room. Most of them end up in the park.
- **Resting guests do not crowd the paths.** They are left out of the crowding score.
- **How much a place helps depends on how deep its zone's shade is.** A bench by a bare fence is worth little.
- **One planting a zone.** The season after the winter they are planted in is their first, and they add nothing in it.

### What looked wrong or arbitrary in F5

- **Shade never pays on the day.** What it earns is satisfaction, a third of a point on a hot day. The player will see lower sales in the park and may think shade is a mistake.
- **With a station in every zone, shade adds almost nothing** except lost sales.

### Questions for the designer, F5

1. Should guests spend more later in the day after a rest? That would make shade worth having on the day itself.
2. Should trees also lift the look of a zone, so they are worth something in a cool summer?
`;
}
