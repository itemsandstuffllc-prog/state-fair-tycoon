/** Part 9 of the report: Addendum 9. */
import { TUNABLES as T } from '../tunables.ts';
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { FIRST_HOURS } from './shakedown.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** The shakedown Wednesday in plain words: what was built, what it costs and earns, and which numbers do not hold. */
export function partNine(lab: Lab, all: Target[]): string {
  const S = T.shakedown, v = (k: string): number => lab.metrics[k]!;
  const usd = (x: number) => `${x < 0 ? '-' : ''}$${(Math.round(Math.abs(x) / 100) * 100).toLocaleString('en-US')}`;
  const mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`, pct = (x: number, d = 0) => `${(100 * x).toFixed(d)}%`;
  const block = (id: string, text = '') => { const t: Table = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => Number(t.id) >= 89 && Number(t.id) <= 97), miss = mine.filter((t) => !t.hit), own = mine.filter((t) => Number(t.id) >= 90 && Number(t.id) <= 94);
  const f = (k: string) => v(`sh_five_first_${k}`), g = (k: string) => v(`sh_five_good_${k}`), s2 = (k: string) => v(`sh_five_second_${k}`), ten = (k: string) => v(`ten_five_${k}`), none = (k: string) => v(`ten_none_${k}`), now = (k: string) => v(`num_now_${k}`), was = (k: string) => v(`num_first_${k}`), next = (k: string) => v(`next_${k}`);
  const worth = (at: (k: string) => number, k: string) => at(k) + at(`${k}_spent`), when = (x: number) => (x > 15 ? 'never in the middle run' : `season ${+x.toFixed(1)}`);
  const hours = (h: readonly number[]) => (h[0] === h[1] ? `${h[0]}` : `${h[0]} to ${h[1]}`), h = (k: keyof typeof FIRST_HOURS) => hours(S.faults[k].hours);
  const insp = (stage: string, fewer: number) => v(`insp_${stage}_${fewer}`), after = (stage: string, fewer: number) => insp(stage, fewer) - v(`insp_${stage}_${fewer}_price`);
  const over = Math.round(100 * S.inspection.fewer);

  return `# Part 9. Addendum 9: opening Wednesday as a shakedown day

One switch, \`balance.shakedown\`, off by default. With it off every table from before this part comes out the same. The rules are in \`design/balance/addendum-9-shakedown-wednesday.md\`. The numbers here are the ones the designer decided on December 28, 2026.

### The short answer

${md(['fixes 1 to 5 on', 'shakedown off', 'shakedown on'], [
    ['First season before the loan', usd(f('net_off')), `${usd(f('net_on'))}, which is ${usd(-f('cost'))} less`],
    ['List clean by Friday, first season', '', `${pct(f('clean'), 1)}, with overtime ${pct(f('overtime_clean'), 1)}`],
    ['A sound manager misses the first payment', pct(ten('off_missed1'), 1), pct(ten('nothing_missed1'), 1)],
    ['A sound manager is fired within ten seasons', pct(ten('off_fired'), 1), pct(ten('nothing_fired'), 1)],
    ['A careless manager misses the first payment', '', pct(ten('ignorer_missed1'), 1)],
    ['A careless manager is fired within ten seasons', '', pct(ten('ignorer_fired'), 1)],
    ['A sound manager\'s ten seasons', mil(ten('off_net')), mil(ten('nothing_net'))],
  ])}

The managers start from the balanced one at the run-down fair:

- **Nothing extra:** the crews work through the list in the order it shows itself.
- **Ignores the list:** no crew is sent to anything. The careless one.
- **Overtime and call-ins:** pays for four more hours on Wednesday night if anything is open, and the bonus when staff do not show.
- **Walk-through:** walks the grounds on Tuesday, from season two on.
- **Ride inspection:** has every ride inspected before each opening.
- **All of it.**

### First, then decided, then measured

${md(['', 'first proposed', 'decided', 'why'], [
    ['Those who skip opening Wednesday', 'are lost', 'come on a later day of the same season', 'the smaller crowd cost far more than the faults'],
    ['Ride without a sign-off', `${hours(FIRST_HOURS.ride)} hours`, `${h('ride')} hours`, 'the list was empty by Friday whatever the player did'],
    ['Failed health check', `${hours(FIRST_HOURS.check)} hour`, `${h('check')} hours`, 'the same'],
    ['Restroom without water', `${hours(FIRST_HOURS.water)} hours`, `${h('water')} hours`, 'the same'],
    ['Card readers down', `${hours(FIRST_HOURS.readers)} hour`, `${h('readers')} hours`, 'the same'],
    ['Generator', `${hours(FIRST_HOURS.generator)} hours`, `${h('generator')} hours`, 'the same'],
    ['Chance of a fault for each new thing', '20%', `${100 * S.newChance}%`, 'a fair that rebuilds was punished for it'],
    ['Ride inspection', 'a proposal', `in, at $${S.inspection.perRide} a ride and ${over}% fewer breakdowns`, '10% was the other choice, see below'],
    ['Opening day\'s extra crowd', 'lost', 'comes later as well', `today it draws ${pct(T.demand.openingDay)} of an ordinary Wednesday`],
    ['No-show, dead card readers, dry restroom', 'cost next to nothing', 'each has a price of its own', 'nobody would have fixed them'],
  ])}

${md(['measured, fixes 1 to 5 on', 'first numbers', 'decided numbers'], [
    ['First season, against no shakedown', usd(was('cost')), usd(now('cost'))],
    ['List clean by Friday, first season', pct(was('clean'), 1), pct(now('clean'), 1)],
    ['The same with overtime', pct(was('overtime_clean'), 1), pct(now('overtime_clean'), 1)],
    ['Faults in the second season', was('second').toFixed(1), now('second').toFixed(1)],
    ['First payment missed, sound manager', pct(ten('old_nothing_missed1'), 1), pct(ten('nothing_missed1'), 1)],
    ['First payment missed, careless manager', pct(ten('old_ignorer_missed1'), 1), pct(ten('ignorer_missed1'), 1)],
    ['Fired within ten seasons, sound manager', pct(ten('old_nothing_fired'), 1), pct(ten('nothing_fired'), 1)],
    ['Fired within ten seasons, careless manager', pct(ten('old_ignorer_fired'), 1), pct(ten('ignorer_fired'), 1)],
  ])}

### Targets 89 to 97

${mine.length - miss.length} of ${mine.length} checks hit. Of the addendum's own five, 90 to 94, ${own.filter((t) => t.hit).length} are hit.

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

Two yardsticks were changed earlier on the simulation's advice. The designer was not asked about them, because they are our own targets and not rules of the game:

- **94** asks for a clear list by Thursday night at a fair in good order. It asked for Wednesday night. A generator that trips at 20:00 now takes ${h('generator')} hours, so it cannot be fixed before the gates close.
- **90** keeps its range, and a little over 35% is accepted. Today's opening day draws ${pct(T.demand.openingDay)} of an ordinary Wednesday, so a crowd of ${pct(S.crowd.share[0])} of one is ${pct(1 - S.crowd.share[0] / T.demand.openingDay)} smaller, and the day's income falls about as much. The two decisions cannot both be met to the last point.

### What matters most

1. **The first season loses ${usd(-f('cost'))} of ${usd(f('net_off'))}.** With the first numbers it lost ${usd(-was('cost'))}. Everybody who stays away from the smaller Wednesday now comes on a later day, so a season has as many visitors as without the shakedown. What is still lost is the faults, and about $16,000 of concert tickets not sold that night (side test, 200 seeds). A fair in good order loses ${usd(-g('cost'))} of ${usd(g('net_off'))}.
2. **A sound manager is a little less safe.** The first payment is missed in ${pct(ten('nothing_missed1'), 1)} of runs against ${pct(ten('off_missed1'), 1)} with no shakedown, and ${pct(ten('nothing_fired'), 1)} are fired within ten seasons against ${pct(ten('off_fired'), 1)}. The storm clause lets some first payments wait a year, and those do not count as missed: ${pct(ten('nothing_delayed1'), 1)} against ${pct(ten('off_delayed1'), 1)}.
3. **The list is a contest now.** The crews have it empty by Friday in ${pct(f('clean'), 1)} of first seasons. Overtime lifts that to ${pct(f('overtime_clean'), 1)}.
4. **Ignoring the list hurts, and it adds up.** ${f('ignored_friday').toFixed(1)} faults are open on Friday. The weekend earns ${pct(-f('weekend'), 1)} less, the Saturday and Sunday score is ${(-f('points')).toFixed(1)} points lower, and the season ends ${usd(f('net'))} worse. Over ten seasons it costs ${mil(-ten('ignorer_gain'))}, because the fair's name stays lower. That is more than the ${usd(90_000)} we had aimed for at most, because of the next point.
5. **Every quiet fault now has a price.** Left alone through Wednesday a no-show costs ${usd(v('kind_noshow_wed'))}, a dry restroom ${usd(v('kind_water_wed'))} and dead card readers ${usd(v('kind_readers_wed'))}. Over the weekend the restroom costs another ${usd(v('kind_water_weekend'))} and the readers ${usd(v('kind_readers_weekend'))}. A no-show is over the next morning. The generator is still the one to fix first: ${usd(v('kind_generator_weekend'))} over the weekend.
6. **A fair that rebuilds no longer drowns in faults.** The balanced manager opens a second season with ${s2('new').toFixed(0)} new rides, stands and buildings on average. That makes ${s2('faults').toFixed(1)} faults, against ${f('faults').toFixed(1)} in the first season.

### Opening Wednesday

${block('75_opening')}
### The list and the first weekend

${block('76_list')}
${block('78_kinds', 'A no-show, a dry restroom and dead card readers cost money from their first hour. The generator is the one to fix before Friday.')}
### What the extras are worth

${block('77_extras')}
- **Overtime on Wednesday night is worth its price,** by about ${usd(f('overtime'))} in a first season and ${usd(s2('overtime'))} in a second.
- **The walk-through is worth its price too.** In a second season it brings ${usd(worth(s2, 'walk'))} for ${usd(s2('walk_spent'))}, and lifts a clean Friday from ${pct(s2('clean'), 1)} to ${pct(s2('walk_clean'), 1)}.
- **The call-in bonus is worth it now.** At $${S.callIn.toLocaleString('en-US')} it ends an agency bill of $${S.cover} an hour, so paid in the morning it saves about half. From 16:00 it no longer pays.
- **The walk-through and the inspection do not make each other pointless.** Together they are worth ${usd(worth(s2, 'both'))} in a second season, against ${usd(worth(s2, 'walk'))} and ${usd(worth(s2, 'inspection'))} apart. The walk finds things all over the grounds. The inspection is about rides only.

### The ride inspection at two strengths

${block('80b_inspection')}
- **At ${over}% fewer breakdowns it is always worth booking.** After its price it leaves ${usd(after('first', 0.25))} in the first season, ${usd(after('second', 0.25))} in the second and ${usd(after('good', 0.25))} at a fair in good order, so it about breaks even in the year. The name does the rest: ${usd(v('insp_ten_0.25'))} over ten seasons (+-${usd(v('insp_ten_0.25_se'))}).
- **At 10% it is a real choice.** It leaves ${usd(after('first', 0.1))}, ${usd(after('second', 0.1))} and ${usd(after('good', 0.1))}, so it costs money every year. Over ten seasons it comes out ${usd(v('insp_ten_0.1'))} ahead (+-${usd(v('insp_ten_0.1_se'))}), which could be nothing.
- **Decided: ${over}%.** The 10% rows are the road not taken.

### Ten seasons with the loan

${block('79_managers')}
- **The careless manager is punished enough, and mostly later.** The first season ends ${usd(ten('nothing_first') - ten('ignorer_first'))} lower than with crews at work, and ${pct(ten('ignorer_missed1'), 1)} miss the first payment against ${pct(ten('nothing_missed1'), 1)}. So a careless first season is usually hurt and not lost. Over ten seasons ${pct(ten('ignorer_fired'), 1)} are fired with the five fixes on, ${pct(none('ignorer_fired'), 1)} with none.
- **The five fixes matter more than the shakedown.** Without them ${pct(none('off_fired'), 1)} of sound managers are fired before the shakedown is even on.
- The rows with fixes 1 to 5 on use every seed, and the others a fifth of them, so do not compare the two halves closely.

### Other numbers

${block('80a_numbers', 'Each row changes one thing from the decided numbers, but for the second, which goes back to all the first ones.')}
### The next fair with the bar at ${T.later.unlock.name.toFixed(2)}

${md(['manager', 'fixes 1 to 5 on: season', 'within 10 seasons', 'within 15 seasons', 'no fixes on: season', 'within 10 seasons', 'within 15 seasons'], ['saver', 'builder', 'giver', 'showman'].map((w) => [w, ...['five', 'none'].flatMap((game) => [when(next(`${game}_${w}_median`)), pct(next(`${game}_${w}_10`), 1), pct(next(`${game}_${w}_15`), 1)])]))}

The season is the middle run's, over ${next('seeds')} seeds with the shakedown off. A fired run counts as never. **The game can now be won with the five fixes on, and mostly not without them.** Without them it is the money that is missing and not the name, so a lower bar would not help. The five fixes are what makes the next fair a goal that most players can reach.

The shakedown does not close that door. With the five fixes and the decided numbers the builder still gets there in season 10 in the middle run and in 94 of 100 runs within 15 seasons, against 93 with no shakedown. With the first numbers it was season 11 and 85 of 100 (side test, 100 seeds).

### Numbers set here, because the addendum gives only words

${md(['what', 'number', 'why'], [
    ['Hours at which faults show', 'staff and card readers 9:00, late stand and restroom 10:00, ride and health check 11:00, generator 20:00', 'when guests first need the thing'],
    ['One gate of several', `${S.gates} gates`, 'card readers go down at one. It serves half as fast'],
    ['One row of rides', `${100 * S.row}% of the rides`, 'five of 26 at the run-down fair'],
    ['Buying lost at a shut ride or stand', `${100 * S.lost}%`, 'the rest goes to another. Set with the row so that an ignored list costs a weekend 3% to 6%'],
    ['Card readers down', `${S.unpaid} guests an hour get in without paying`, 'it depends on the clerk with the cash box and not on the crowd, so a busy weekend does not blow it up'],
    ['Restroom without water', `$${S.portables} an hour for portable units`, 'about $1,500 for opening day'],
    ['No-show', `$${S.cover} an hour for agency workers, less when staff are moved in`, 'more than the bonus by the middle of the afternoon'],
    ['Maintenance crews', `one for each ${S.crewSize} people on the ground, one at least`, 'one at the run-down fair, two at full size'],
    ['Cleaning crew and inspector', 'one each', 'the addendum gives the inspector'],
    ['Weekend', 'no crew works on the list from Friday to Sunday, and what is left is fixed on Monday morning', '"stays through the weekend"'],
    ['Second fault', 'one roll a night for each open fault, one second fault at most, and a second sets off no third', 'or an ignored list would never stop growing'],
    ['What is new', 'a new ride can lack a sign-off, a new stand can be late or fail its check, a new building can lack water', 'the fault fits the thing'],
    ['Walk-through', `$${S.walk.price.toLocaleString('en-US')}, finds ${100 * S.walk.share}% of what can be found, crews start at 6:00`, 'a late stand and a no-show cannot be seen on Tuesday'],
    ['Ride inspection', `$${S.inspection.perRide} a ride, ${100 * S.inspection.fewer}% fewer breakdowns through the first Sunday`, 'the price is decided with the inspection itself. It does not change the rare serious accident'],
  ])}

### Is it ready?

**Yes, as far as the numbers go.** With the decided numbers and the five fixes on, the day does what it was meant to. The designer has said yes to switching it on once the opening Wednesday screen is there. The simulation's side of that screen is built: what it can read and order is in section J6 of \`sim/SPEC.md\`. The switch stays off until the screen is done.

Left for the designer: how hard a careless first season should be. Ignoring the whole list costs ${usd(f('net'))}, and ${pct(ten('ignorer_missed1'), 1)} of careless managers miss the first payment. If that is too much, let the portable units and the card readers cost the same on the weekend as in the week, not double. Not run.
`;
}
