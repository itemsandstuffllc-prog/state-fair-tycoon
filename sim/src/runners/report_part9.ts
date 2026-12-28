/** Part 9 of the report: Addendum 9. */
import { TUNABLES as T } from '../tunables.ts';
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { ADVISED } from './shakedown.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** The shakedown Wednesday in plain words: what was built, what it costs and earns, and which numbers do not hold. */
export function partNine(lab: Lab, all: Target[]): string {
  const S = T.shakedown, v = (k: string): number => lab.metrics[k]!;
  const usd = (x: number) => `${x < 0 ? '-' : ''}$${(Math.round(Math.abs(x) / 100) * 100).toLocaleString('en-US')}`;
  const mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`, pct = (x: number, d = 0) => `${(100 * x).toFixed(d)}%`;
  const block = (id: string, text = '') => { const t: Table = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => Number(t.id) >= 89), miss = mine.filter((t) => !t.hit), own = mine.filter((t) => Number(t.id) >= 90 && Number(t.id) <= 94);
  const f = (k: string) => v(`sh_five_first_${k}`), g = (k: string) => v(`sh_five_good_${k}`), s2 = (k: string) => v(`sh_five_second_${k}`), ten = (k: string) => v(`ten_five_${k}`), none = (k: string) => v(`ten_none_${k}`), a = (k: string) => v(`num_advised_${k}`), next = (k: string) => v(`next_${k}`);
  const worth = (at: (k: string) => number, k: string) => at(k) + at(`${k}_spent`), when = (x: number) => (x > 15 ? 'never in the middle run' : `season ${+x.toFixed(1)}`);
  const h = (k: keyof typeof ADVISED) => (ADVISED[k][0] === ADVISED[k][1] ? `${ADVISED[k][0]}` : `${ADVISED[k][0]} to ${ADVISED[k][1]}`);

  return `# Part 9. Addendum 9: opening Wednesday as a shakedown day

One switch, \`balance.shakedown\`, off by default. With it off every table from before this part came out the same, but for the two that follow the lower bar for the next fair (Part 8). The rules are in \`design/balance/addendum-9-shakedown-wednesday.md\`. Its numbers were used as they stand, and none was moved to make a target pass. Where it gives only words, a number was set here, and the last table lists them.

The managers start from the balanced one at the run-down fair:

- **Nothing extra:** the crews work through the list in the order it shows itself.
- **Ignores the list:** no crew is sent to anything. The careless one.
- **Overtime and call-ins:** pays for four more hours on Wednesday night if anything is open, and the bonus when staff do not show.
- **Walk-through:** walks the grounds on Tuesday, from season two on.
- **Ride inspection:** has every ride inspected before each opening. A proposal, not a decision.
- **All of it.**

### Targets 89 to 97

${mine.length - miss.length} of ${mine.length} checks hit. Of the addendum's own five, 90 to 94, ${own.filter((t) => t.hit).length} are hit.

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### What matters most

1. **The smaller crowd is the real price, not the faults.** Opening Wednesday at the run-down fair earns ${pct(-f('day'))} less, and what is left after the day's costs falls by ${pct(-f('left'))}. That takes ${usd(-f('cost'))} out of a first season that nets ${usd(f('net_off'))} without it. At a fair in good order it takes ${usd(-g('cost'))} a season. Today's opening day draws 10% more than an ordinary Wednesday, so 70% of an ordinary one is a drop of ${pct(1 - 0.7 / T.demand.openingDay)}.
2. **That is enough to put a sound first season at risk.** With the loan and the five fixes the balanced manager misses the first payment in ${pct(ten('nothing_missed1'), 1)} of runs against ${pct(ten('off_missed1'), 1)}, and is fired within ten seasons in ${pct(ten('nothing_fired'), 1)} against ${pct(ten('off_fired'), 1)}.
3. **With the addendum's repair hours the list is no contest.** One crew has it empty by Friday in ${pct(f('clean'))} of first seasons. Overtime, the call-in bonus and the walk-through then have next to nothing to do.
4. **Ignoring the list hurts, and it adds up.** ${f('ignored_friday').toFixed(1)} faults are open on Friday. The weekend earns ${pct(-f('weekend'), 1)} less, the Saturday and Sunday score is ${(-f('points')).toFixed(1)} points lower, and the season ends ${usd(f('net'))} worse. Over ten seasons it costs ${mil(-ten('ignorer_gain'))}, because the fair's name stays lower, and ${pct(ten('ignorer_fired'))} of runs end in a firing.
5. **Several faults cost next to nothing on Wednesday.** On a thin day a gate at half speed has no line, and the other restrooms take the load. The generator is the one that matters: left over the weekend it costs ${usd(v('kind_generator_weekend'))}.
6. **A fair that rebuilds gets more faults, not fewer.** The balanced manager opens a second season with ${s2('new').toFixed(0)} new rides, stands and buildings on average. At 20% each that makes ${s2('faults').toFixed(1)} faults, against ${f('faults').toFixed(1)} in the first. A manager who repairs all the lots in one winter can open with 70 new things, which is 14 extra faults.

### Opening Wednesday

${block('75_opening')}
### The list and the first weekend

${block('76_list')}
${block('78_kinds', 'A no-show, a dry restroom and a card reader are nearly free on a quiet Wednesday. The generator is the one to fix before Friday.')}
### What the extras are worth

${block('77_extras')}
- **The walk-through is not worth its price yet.** In a second season it brings ${usd(worth(s2, 'walk'))} for ${usd(s2('walk_spent'))}. With repairs that take longer it earns its place, see the next section.
- **The ride inspection breaks about even in the season and pays later.** It costs $${S.inspection.perRide} a ride and brings ${usd(worth(f, 'inspection'))} for ${usd(f('inspection_spent'))} at the run-down fair, ${usd(worth(g, 'inspection'))} for ${usd(g('inspection_spent'))} at one in good order. Nearly all of it comes from fewer breakdowns. Finding the missing sign-offs is worth only a few hundred dollars. The name gains ${f('inspection_name').toFixed(4)} on top. With the five fixes that adds up to ${mil(ten('inspector_gain'))} over ten seasons (+-${mil(ten('inspector_se'))}), so a manager who looks ahead will always book it.
- **Neither makes the other pointless.** Together they are worth ${usd(worth(s2, 'both'))} in a second season, against ${usd(worth(s2, 'walk'))} and ${usd(worth(s2, 'inspection'))} apart. The walk finds things all over the grounds. The inspection is about rides only.

### Ten seasons with the loan

${block('79_managers')}
- **Is the careless manager punished enough?** Yes, and mostly later. The first season ends ${usd(ten('nothing_first') - ten('ignorer_first'))} lower than with crews at work, and ${pct(ten('ignorer_missed1'), 1)} miss the first payment against ${pct(ten('nothing_missed1'), 1)} with crews at work and ${pct(ten('off_missed1'), 1)} with no shakedown. So a careless first season is usually hurt and not lost, and about half of the extra missed payments come from the smaller crowd and not from the carelessness. Over ten seasons it is a hard punishment: ${pct(ten('ignorer_fired'))} are fired with the five fixes on, ${pct(none('ignorer_fired'))} with none.
- **With the advised numbers** the first season keeps ${usd(ten('adv_nothing_first'))} of the ${usd(ten('off_first'))}, the first payment is missed in ${pct(ten('adv_nothing_missed1'), 1)} of runs, and ${pct(ten('adv_nothing_fired'), 1)} are fired. The careless are fired in ${pct(ten('adv_ignorer_fired'))}.

### Other numbers

${block('80a_numbers', `The advised row takes repair hours of ${h('ride')} for a ride, ${h('check')} for a failed check, ${h('water')} for water, ${h('readers')} for card readers and ${h('generator')} for a generator, 5% for each new thing, and lets those who stay away on Wednesday come on a later day.`)}
${block('80b_inspection')}
### The next fair with the bar at ${T.later.unlock.name.toFixed(2)}

${md(['manager', 'fixes 1 to 5 on: season', 'within 10 seasons', 'within 15 seasons', 'no fixes on: season', 'within 10 seasons', 'within 15 seasons'], ['saver', 'builder', 'giver', 'showman'].map((w) => [w, ...['five', 'none'].flatMap((game) => [when(next(`${game}_${w}_median`)), pct(next(`${game}_${w}_10`), 1), pct(next(`${game}_${w}_15`), 1)])]))}

The season is the middle run's, over ${next('seeds')} seeds with the shakedown off. A fired run counts as never. **The game can now be won with the five fixes on, and mostly not without them.** Without them it is the money that is missing and not the name, so a lower bar would not help. The five fixes are what makes the next fair a goal that most players can reach.

The shakedown does not close that door. With the five fixes and the advised numbers the builder still gets there in season 10 in the middle run and in 91 of 100 runs within 15 seasons, against 93 with no shakedown. With the addendum's own numbers it is season 11 and 85 of 100 (side test, 100 seeds).

### Numbers set here, because the addendum gives only words

${md(['what', 'number', 'why'], [
    ['Hours at which faults show', 'staff and card readers 9:00, late stand and restroom 10:00, ride and health check 11:00, generator 20:00', 'when guests first need the thing'],
    ['One gate of several', `${S.gates} gates`, 'card readers go down at one. It serves half as fast'],
    ['One row of rides', `${100 * S.row}% of the rides`, 'five of 26 at the run-down fair'],
    ['Buying lost at a shut ride or stand', `${100 * S.lost}%`, 'the rest goes to another. Set with the row so that an ignored list costs a weekend 3% to 6%'],
    ['Maintenance crews', `one for each ${S.crewSize} people on the ground, one at least`, 'one at the run-down fair, two at full size'],
    ['Cleaning crew and inspector', 'one each', 'the addendum gives the inspector'],
    ['Weekend', 'no crew works on the list from Friday to Sunday, and what is left is fixed on Monday morning', '"stays through the weekend"'],
    ['Second fault', 'one roll a night for each open fault, one second fault at most, and a second sets off no third', 'or an ignored list would never stop growing'],
    ['What is new', 'a new ride can lack a sign-off, a new stand can be late or fail its check, a new building can lack water', 'the fault fits the thing'],
    ['Walk-through', `$${S.walk.price.toLocaleString('en-US')}, finds ${100 * S.walk.share}% of what can be found, crews start at 6:00`, 'a late stand and a no-show cannot be seen on Tuesday'],
    ['Ride inspection', `$${S.inspection.perRide} a ride, ${100 * S.inspection.fewer}% fewer breakdowns through the first Sunday`, 'so that it about pays for itself. It does not change the rare serious accident'],
  ])}

### Advice

1. **Do not switch it on with these numbers.** The day works and the faults do what they should, but the smaller crowd costs too much and the list is too easy.
2. **Let those who stay away on Wednesday come later in the season.** Keep the 70% the designer chose. Set \`crowd.back\` from 0 to 1. The first season then loses ${usd(-v('num_back_cost'))} instead of ${usd(-v('num_now_cost'))}.
3. **Make repairs take about two and a half times as long:** ride ${h('ride')} hours, failed check ${h('check')}, water ${h('water')}, card readers ${h('readers')}, generator ${h('generator')}. With all the advice taken the list is clean by Friday in ${pct(a('clean'))} of first seasons, overtime lifts that to ${pct(a('overtime_clean'))}, and in a second season the walk-through lifts ${pct(a('second_clean'))} to ${pct(a('walk_clean'))}.
4. **Cut the chance for each new thing from 20% to 5%.**
5. **Change two targets.** With longer repairs a fair in good order cannot be done by Wednesday night when a generator trips at 20:00 (${pct(a('wednesday'))}). By Thursday night it is done in ${pct(a('good_clean'))}. And at 70% of an ordinary Wednesday the income of Day 1 will always fall a little more than 35%, because today's opening day is 110% of one.
6. **Give the free faults a price of their own.** A gate without card readers could lose some sales, and a no-show could be a third of a department. Not run.
7. **The ride inspection can go in,** if the designer likes it. As it stands it is always worth booking. At 10% fewer breakdowns and the same $${S.inspection.perRide} a ride it would be a real choice, since it then brings about half its price in the season and the rest later.
8. **With 2, 3 and 4 done and the five fixes on, it is ready to be switched on.** The five fixes come first. Without them ${pct(none('adv_nothing_fired'), 1)} are fired with the advised numbers, about what it is with no shakedown (${pct(none('off_fired'), 1)}), but that game is already too hard to win. Even then the shakedown makes the game a little harder: with the five fixes ${pct(ten('adv_nothing_fired'), 1)} are fired against ${pct(ten('off_fired'), 1)}.
`;
}
