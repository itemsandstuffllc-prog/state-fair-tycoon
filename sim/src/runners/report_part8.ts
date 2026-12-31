/** Part 8 of the report: Addendum 8. */
import { TUNABLES as T } from '../tunables.ts';
import type { Lab, Table } from './lab.ts';
import { SUGGESTED_BAR } from './later.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** Addendum 8 in plain words: what was built, what it earns, and which numbers do not hold. */
export function partEight(lab: Lab, all: Target[]): string {
  const m = lab.metrics, v = (k: string): number => m[k]!, L = T.later;
  const table = (id: string): Table => lab.tables.find((t) => t.id === id)!;
  const mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`;
  const usd = (x: number) => `${x < 0 ? '-' : ''}$${(Math.round(Math.abs(x) / 1000) * 1000).toLocaleString('en-US')}`;
  const pct = (x: number, d = 0) => `${(100 * x).toFixed(d)}%`;
  const when = (x: number) => (x > 15 ? 'never' : `season ${+x.toFixed(1)}`), back = (x: number) => (x > 200 ? 'never pays back' : `pays back in ${x.toFixed(1)} seasons`);
  const block = (id: string, text = '') => { const t = table(id); return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => ['79', '80', '81', '82', '83', '84a', '84b', '85a', '85b', '86', '87', '88'].includes(t.id)), miss = mine.filter((t) => !t.hit);
  const five = (k: string) => v(`next_five_${k}`), none = (k: string) => v(`next_none_${k}`), buy = (k: string) => v(`buy_five_${k}_payback`);

  return `# Part 8. Addendum 8: things to buy, giving back, and the next fair

Everything in this part is something a manager chooses to buy or pledge. A fair that buys nothing plays exactly as before, and experiments 1 to 65 did not change by a byte. The rules are in \`design/balance/addendum-8-things-to-buy.md\`. Its starting numbers were used as they stand, and none was moved to make a target pass.

**Changed on December 28, 2026: the name for the next fair went from 1.10 to ${L.unlock.name.toFixed(2)},** after this part showed that nobody reaches 1.10. The designer: "the game shouldn't be impossible to beat." Tables 66a and 70a and target 80 moved with it. Tables 66b, 66c, 66d and 70b and every other table are what they were.

"The five fixes" are the first five balance switches of Part 7. The four new managers all start from the balanced manager at the run-down fair:

- **Saver:** buys nothing from the addendum. Pays for the next fair when it can.
- **Builder:** buys the five projects in order, best payback first, then land.
- **Giver:** the builder, plus all six pledges once the loan is cleared.
- **Showman:** the builder, plus a 2 p.m. parade every day with six floats.

### Targets 79 to 88

${mine.length - miss.length} of ${mine.length} checks hit.

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### What matters most

1. **At a name of 1.10 nobody would unlock the next fair, so the bar is now ${L.unlock.name.toFixed(2)}.** At 1.10 not one run in ${v('next_seeds')} got there for any of the four managers, with the fixes or without. That name needs an average score of about ${(T.satisfaction.reference + 0.1 / T.reputation.perPoint).toFixed(1)}, and these managers score about 73. With the five fixes on the builder has the loan paid and $5.0 million in the bank by ${when(five('builder_cash'))} in the middle run, with a name that ends near ${five('builder_name').toFixed(2)}.
2. **At ${L.unlock.name.toFixed(2)} the pace is what the addendum asked for.** The builder pays for the next fair in ${when(five('builder_median'))}, inside the 9 to 11 asked for, and ${pct(five('builder_15'))} of its runs get there within 15 seasons. The saver does it in ${when(five('saver_median'))}. **With none of the fixes on most runs still never do it:** ${pct(none('saver_15'))} of the saver's, ${pct(none('builder_15'))} of the builder's.
3. **Late money has a use, with the five fixes on.** After fifteen seasons the saver holds ${mil(five('saver_left15'))}, the builder ${mil(five('builder_left15'))} and the giver ${mil(five('giver_left15'))}.
4. **With no fixes on, the list is a trap.** The builder is fired in ${pct(none('builder_fired'))} of runs and the giver in ${pct(none('giver_fired'))}, against ${pct(none('saver_fired'))} for the saver. Money in the bank never lasts long enough.
5. **Most of the big projects do not pay.** With the five fixes on, Town Square ${back(buy('square'))} and the stage ${back(buy('stage'))}. The parking deck ${back(buy('deck'))} and the Showcase ${back(buy('showcase'))}. The free glasshouse ${back(buy('glasshouse'))}, and with its $2 entry it ${back(buy('glassfee'))}.
6. **The free community day costs far more than the addendum thought.** One weekday's gate is about ${usd(v('pledge_five_community_cost'))}. That is more than the other five pledges together, for a crowd 1% larger the next year.

### The two sentences in section 10

- *A player who earns what the balanced manager earns with the five fixes can pay for the next fair and about half the list.* **True for the money.** After ten seasons ${pct(v('half_five_10_both'))} of runs could pay for both if they bought no land, and ${pct(v('half_five_10_land'))} if they also bought land as the balanced manager does.
- *A player with no fixes on has to choose between the next fair and the projects.* **It is harder than that.** After ten seasons ${pct(v('half_none_10_both'))} of runs could pay for both, but only ${pct(v('half_none_10_unlock'))} could pay for the next fair at all, even with no land bought.

### The next fair

${block('66a_next_fair')}
${block('66b_name_bar', `The bar sets the pace. At ${SUGGESTED_BAR.toFixed(2)} a sound player gets there on time. At 1.00 it takes a manager who also looks after guests. At 1.05 only the guest-first plan does it.`)}
${block('66c_lower_bar')}
${block('66d_best_name', 'A plan that spends everything on guests can pass 1.10, but it loses money every year and so never has the $5.0 million. The guest-first plan is the best mix found of a high name and money in the bank.')}
### Projects

${block('67a_projects', 'A visitor who comes for a better fair is worth $5 to $6 a season with the five fixes on. Few of these buildings bring visitors, so there is not much to pay them back.')}
${block('67b_project_books')}
- **The parking deck solves a problem this fair does not have.** By season eleven its lots are 85% full on the busiest Saturday, on average. The model of the real 2026 fair fills on good Saturdays. The balanced manager's fair does not.
- **The food hall takes from the stands outside.** Half its sales are sales they would have made. That half is a guess made here. With no sales taken at all the Showcase would still need about 30 seasons (side test, 40 seeds).
- **The Showcase only makes sense with the events office,** where its $250,000 rent is what pays.

### Giving back

${block('68_pledges', 'With the five fixes on the staff bonus about breaks even and every other pledge costs more than it brings, which is what a pledge should do. With no fixes on, prize money and the staff bonus pay for themselves.')}
- **The park and tree fund and the scholarships do next to nothing.** Shade is already plentiful, and by the late game the name has settled, so climbing faster has no room to work. A top of 1.25 is out of reach when nobody passes ${five('giver_most').toFixed(2)}.
- **All six lift the name by about ${v('pledge_five_all_name').toFixed(2)}.** In the middle run the giver ends at ${five('giver_name').toFixed(3)} and the builder at ${five('builder_name').toFixed(3)}, which is too close to call. The giver buys its projects later and goes broke more often.

${block('74_evening', 'The program works. It slows everything that builds in its zone and does not look at who is there.')}
- **Elsewhere it changes almost nothing.** A few nights in a thousand go worse in another zone. A fight that does not happen closes nothing and sends nobody home, so there are more people on the grounds later that night.

### The parade

${block('69_parade', `A daily parade pays with floats and roughly breaks even in the long run without them. Dusk comes out ${usd(-v('parade_five_over_dusk'))} a season ahead of 2 p.m.`)}
### Where the money goes

${block('70a_money')}
${block('70b_enough')}
### Rides, buses, rentals and insurance

${block('71_owned', 'The rides do what the addendum says. The buses do not. The balanced manager runs six lot days a season, and once it owns the North Shuttle Lot its hired buses already cost less.')}
${block('72_rentals', 'Rent is free money once three halls are repaired. It costs $120,000 and brings $330,000 from the first year, with nothing to weigh up.')}
${block('73_insurance', 'With the storm clause price it is close to a fair bet. At $90,000 it costs about $30,000 a year on average, which is a normal price for peace of mind.')}
### Numbers set here, because the addendum gives only words

${md(['what', 'number', 'why'], [
    ['Families who visit the park', `${100 * L.glasshouse.parkShare}%`, 'the six extra minutes apply to them'],
    ['Glasshouse visits', `at most ${((L.glasshouse.shelter * L.glasshouse.openHours * 60) / L.glasshouse.visitMinutes).toLocaleString('en-US')} a day`, '150 inside at once, fifteen minutes each'],
    ['Town Square: families stay longer', `${L.square.minutes} minutes`, 'a little more than the glasshouse'],
    ['Town Square carousel', `$${L.square.carousel.toLocaleString('en-US')} a season in tickets, crew of ${L.square.carouselCrew}`, 'the real one: about 26,000 rides at $3'],
    ['Stage: more acts', `+${L.stage.satisfaction} points`, 'a small lift'],
    ['Stage: crowd spreads out, night tension', `${100 * L.stage.comfort}% more room, ${100 * L.stage.calm}% slower in its zone`, 'a little under the staffed evening program'],
    ['Showcase: history show', `+${L.showcase.name} on the name each winter`, 'about one hundredth in the long run'],
    ['Food hall: opening commission', `${100 * L.showcase.rate}%`, 'other Ohio halls charge 12.5% to 22%'],
    ['Food hall: kitchens', 'all six grade 4 up to 15%, about one fewer for each 3 points. Spots stand empty above 25%', 'a higher rate draws fewer of the best'],
    ['Food hall: sales taken from other stands', `${100 * L.showcase.taken}%`, 'guests have one appetite'],
    ['Swing tower and family coaster', '$500,000 and $850,000', 'to fill the space between the carousel and the wheel'],
    ['Owned ride sales', '$78,000 for each $350,000 of price', "the real carousel's sales, scaled"],
    ['Owned ride sales taken from the carnival', `${100 * L.rides.taken}%`, 'guests have one ride budget'],
    ['Big wheel', `+${100 * L.rides.list.wheel.draw}% visitors`, 'a small landmark'],
    ['Rent by hall', L.office.halls.map((x) => `$${x.toLocaleString('en-US')}`).join(', '), 'by booths, inside the range given'],
    ['Barn days', 'the six Monday to Thursday days', 'when judging can happen without the weekend crowd'],
    ['Prize money: points in the barns', L.pledges.prizes.satisfaction.join(', '), 'for a guest who spends the whole day there'],
    ['Scholarships: faster climb', `${100 * (T.reputation.adjust + L.pledges.scholarships.climb)}% of the gap each winter, was ${100 * T.reputation.adjust}%`, 'only on the way up'],
    ['Community day: ticket holders who would not have come', `${100 * L.pledges.community.fresh}%`, '10,000 more guests that day'],
    ['Staff bonus: fewer no-shows', `${100 * L.pledges.bonus.shows}% more staff on the ground`, 'the model has no no-shows of its own'],
    ['A pledge that stops', `${100 * L.pledges.fade}% of its lift for one more season`, 'then nothing'],
    ['Parade: slow walkway', `${100 * L.parade.slow}% less room on the route for the hour`, 'twenty minutes of the sixty'],
    ['Parade: 11 a.m.', `${100 * L.parade.times.morning.early}% more families and seniors before noon`, 'about 3% over everyone, moved and not added'],
    ['Parade: dusk', '20:00. Families leave at 85% of the usual rate from 17:00. Tension on the route drops by 4', 'measured at about twenty minutes'],
    ['Floats for part of a season', 'pay in proportion to the days', 'or one parade a year would earn $90,000'],
  ])}

### How the addendum was read

- **"1 winter" is taken at its word.** A project bought after a season is built that winter, opens the next season, and that season has 2% fewer visitors. The Showcase takes two winters and two such seasons. Several projects at once cost 2%, not 2% each, as with land.
- **The conditions are checked on closing day,** after the loan payment and before the winter's shopping. The name is the one the fair traded under that season.
- **Town Square and its stage are in Kiddieland and Park, and the Showcase is in Barns and Exhibits,** because the simulation still has six zones.
- **Hired buses are already cheaper with the North Shuttle Lot.** The two savings do not add up. The fleet's price per lot day replaces the hired one.
- **Insurance counts any storm on a Saturday or Sunday,** because every storm closes the grounds for some hours.
- **Rentals come on top of the rent the model already had,** $${(T.money.rentals / 1e6).toFixed(1)} million a year with every hall open. The two may be the same money. That needs a decision.

### Numbers that should move

1. **The name for the next fair: 1.10 to ${SUGGESTED_BAR.toFixed(2)}. Done on December 28, 2026.** Use 1.00 if the unlock should be a prize for looking after guests. Then the builder gets there in under half of runs.
2. **The dusk parade: a full point to half a point.** Then 2 p.m. beats dusk by about $52,000 a season with the five fixes on (side test, 40 seeds). A shorter stay at dusk alone does not do it.
3. **The free community day: the gate of one weekday to the 20,000 tickets themselves,** about $150,000 at the usual price per visit.
4. **The parking deck: give it something to do or drop it.** One idea: covered spaces at a higher price. 2,400 spaces used as today's are, at $10 more, would bring about $390,000 a season. That is arithmetic and was not run.
5. **The Showcase: upkeep $180,000 to $90,000, and a food hall that takes a quarter of its sales from others.** With both and the events office it pays back in about 12 seasons, and in about 36 without the office (side test, 40 seeds).
6. **The bus fleet: drop it, or make it much cheaper.** Even with upkeep cut to $20,000 it needs more than 100 seasons at six lot days.
7. **Do not turn this list on without the five fixes.** Without them there is no late money to spend.
`;
}
