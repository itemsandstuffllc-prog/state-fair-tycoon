/** Part 10 of the report: Addendum 10. */
import { TUNABLES as T } from '../tunables.ts';
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** A ticket dearer than the fair is worth, in plain words. */
export function partTen(lab: Lab, all: Target[]): string {
  const O = T.overcharge, v = (k: string): number => lab.metrics[k]!, rd = (k: string) => v(`oc_rd_${k}`), td = (k: string) => v(`oc_td_${k}`);
  const usd = (x: number) => `${x < 0 ? '-' : ''}$${(Math.round(Math.abs(x) / 1000) * 1000).toLocaleString('en-US')}`, mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`;
  const pct = (x: number, d = 0) => `${(100 * x).toFixed(d)}%`, crowd = (x: number) => (Math.round(x / 1000) * 1000).toLocaleString('en-US');
  const block = (id: string, text = '') => { const t: Table = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => parseInt(t.id, 10) >= 98 && parseInt(t.id, 10) <= 103), miss = mine.filter((t) => !t.hit);
  const both = (label: string, k: string, f: (x: number) => string) => [label, f(rd(`25_off_${k}`)), f(rd(`25_on_${k}`)), f(td(`25_off_${k}`)), f(td(`25_on_${k}`))];
  const greedy = (place: string, k: string) => `${pct(v(`om_${place}_greedy_off_${k}`), 1)} to ${pct(v(`om_${place}_greedy_on_${k}`), 1)}`;

  return `# Part 10. Addendum 10: charging more than the fair is worth

One switch, \`balance.overcharge\`, off by default and not among the game's rules. With it off every table from before this part comes out the same. The rule, the candidates and the reasons are in \`design/balance/addendum-10-overcharging.md\`. The fairs here are the game's own: \`GAME_RULES\`, with this switch off and on.

### The short answer

A quarter over the worth, held for six seasons:

${md(['', 'run-down fair, rule off', 'rule on', "today's fair, rule off", 'rule on'], [
    both('First season against his own price', 'gain1', usd), both('Visitors, first season', 'visitors1', crowd), both('Six seasons against his own price', 'gain6', mil), both('Name after six seasons', 'name6', (x) => pct(x)), both('Lender ends the run', 'fired', (x) => pct(x, 1)),
  ])}

- **Right away.** Past ${usdCents(O.grace)} over the worth, more guests stay home the same season. At a name of ${pct(T.reputation.min)} the price curve starts out ${pct(O.steeper / T.demand.gateLinear)} steeper from there. The rule fades as the name gets better and is gone at ${pct(O.trusted)}.
- **Later.** When the fair's name is on its floor and cannot fall, what the floor swallows because of the price becomes a grudge: a few guests stay away, about ${Math.round(1000 * rd('once25_on_grudge1'))} in 1,000 after one season a quarter over. ${pct(O.kept)} of it is still there a year later, and every dear season adds to it.
- **Softer than at first.** The first numbers took all of the gain at a quarter over and had the lender end one run in three. The addendum says why they were changed.
- **Everybody else is left alone.** A price at or under the worth, or within ${usdCents(O.grace)} over it, changes nothing.

### Targets 98 to 103

${mine.length - miss.length} of ${mine.length} checks hit.

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The curve

${block('81a_overcharge')}
- **A dear ticket still earns more in the first season, and a big one does not.** At 10% over the run-down fair still earns ${usd(rd('10_on_gain1'))} more than at his own price, at a quarter ${usd(rd('25_on_gain1'))} and at half ${usd(rd('50_on_gain1'))}.
- **Holding his own price plus 50 cents costs money even with the rule off,** because he raises his price as the fair gets better and the held one stays behind. That is ${mil(rd('step_off_gain6'))}. The rule adds ${mil(rd('step_off_gain6') - rd('step_on_gain6'))} to it.
- **Part of the loss over six seasons is the lender.** With the rule off the extra money of the first season pays the first loan payments. With it on there is much less of it, and ${pct(rd('25_on_fired'), 1)} of runs end early against ${pct(rd('own_on_fired'), 1)} at his own price.

${block('81b_overcharge_today')}
- **A fair with a good name was already punished,** through its name, so the rule waits until the name has fallen below ${pct(O.trusted)}. The first season there does not change at all.

### Other ways to charge too much

${block('82a_overcharge_ways')}
${block('82b_overcharge_years', 'What one dear season leaves behind, and what holding the price does.')}
- **One dear season is felt for years.** It costs the run-down fair ${mil(-rd('once25_on_gain6'))} over six seasons against his own price. With the rule off it earned ${mil(rd('once25_off_gain6'))} more. The lender ends ${pct(rd('once25_on_fired'), 1)} of those runs, against ${pct(rd('own_on_fired'), 1)} for a manager who never does it.

### The managers

${block('83_honest')}
${block('84_greedy')}
- **The greedy manager** is hurt at the run-down fair, where the runs that end by year 4 go from ${greedy('rd', 'fired4')}. At today's fair his first season is the same and he is gone by year 4 as before.

### Is it ready?

${miss.length === 0 ? '**Yes, as far as the numbers go.**' : `**As far as the numbers go, yes, with ${miss.length === 1 ? 'one miss' : `${miss.length} misses`} explained above.**`} Nothing is switched on. To put it into the game, move \`overcharge\` from \`TrialSwitch\` to \`BalanceSwitch\`, add it to \`GAME_RULES\` and give it a label there.
`;
}
const usdCents = (x: number): string => (x < 1 ? `${Math.round(100 * x)} cents` : `$${x.toFixed(2)}`);
