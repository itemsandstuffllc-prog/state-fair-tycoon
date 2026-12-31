/** Part 11 of the report: Addendum 11. */
import { TUNABLES as T } from '../tunables.ts';
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** The nights after closing and the rules about teens, in plain words. */
export function partEleven(lab: Lab, all: Target[]): string {
  const N = T.nights, v = (k: string): number => lab.metrics[`nt_${k}`]!, m = (k: string): number => lab.metrics[`nm_${k}`]!;
  const usd = (x: number) => `${Math.round(x / 1000) < 0 ? '-' : ''}$${(Math.round(Math.abs(x) / 1000) * 1000).toLocaleString('en-US')}`, mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`, pct = (x: number, d = 0) => `${(100 * x).toFixed(d)}%`, one = (x: number) => x.toFixed(1);
  const block = (id: string, text = '') => { const t: Table = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => parseInt(t.id, 10) >= 104 && parseInt(t.id, 10) <= 112), miss = mine.filter((t) => !t.hit);
  const takes = (k: string) => v(`${k}_plain_off_net1`) - v(`${k}_plain_on_net1`), takes6 = (k: string) => v(`${k}_plain_off_six`) - v(`${k}_plain_on_six`);
  const short = (place: string) => [['his own', 'own'], ['half', 'half'], ['none', 'none']].map(([label, k]) => [label!, one(v(`${place}_${k}_plain_on_nights`)), usd(takes(`${place}_${k}`)), mil(takes6(`${place}_${k}`)), mil(v(`${place}_${k}_plain_off_own6`)), mil(v(`${place}_${k}_plain_on_own6`)), pct(v(`${place}_${k}_plain_off_fired`), 1), pct(v(`${place}_${k}_plain_on_fired`), 1)]);
  const columns = ['night officers', 'nights with a find of 12', 'what the rule takes, season 1', 'over six', 'six seasons against his own officers, rule off', 'rule on', 'lender ends it, rule off', 'rule on'];
  const teen = (k: string) => `${one(v(`rd_half_${k}_peak`))} and ${usd(v(`rd_half_${k}_base1`))}`;

  return `# Part 11. Addendum 11: the nights after closing, and the rules about teens

One switch, \`balance.nights\`, off by default in the simulation and on in the game since December 29, 2026. With it off every table from before this part comes out the same. The rules, the candidates and the reasons are in \`design/balance/addendum-11-nights.md\`. The fairs here are the game's own, with \`RULES_BEFORE_NIGHTS\`, and this switch off and on.

### The short answer

The run-down fair:

${md(columns, short('rd'))}

Today's fair:

${md(columns, short('td'))}

- **After closing.** A zone that had too few officers in the evening may have something stolen or broken in the night. The morning finds a stand broken into, a ride or a building damaged, or a mess, and never more than ${N.most} things. Lights take ${pct(N.lights)} off the chance and cameras ${pct(N.cameras)}.
- **Halving the night officers no longer pays.** At the run-down fair it still brings ${usd(v('rd_half_plain_on_own1'))} more in the first season, and over six it comes to ${mil(v('rd_half_plain_on_own6'))} where it was ${mil(v('rd_half_plain_off_own6'))}.
- **A dollar lost early costs more than a dollar.** The balanced manager pays ${mil(v('rd_own_plain_on_all'))} for finds over six seasons and ends ${mil(takes6('rd_own'))} lower, because the money is missing for repairs and loan payments.
- **An hour for the chaperone rule works as asked.** With half the officers a night's highest tension is ${one(v('rd_half_off_peak'))} with no rule, ${one(v('rd_half_c9_peak'))} from 9 PM, ${one(v('rd_half_c8_peak'))} from 8 PM and ${one(v('rd_half_c6_peak'))} from 6 PM.
- **The curfew is the strongest step.** At 9 PM: ${teen('k9')} against no rule in the first season. An adult from 9 PM: ${teen('c9')}.
- **The night after a curfew is quieter,** since December 30, 2026, because fewer people are left on the grounds at closing. With half the officers a season has ${one(v('rd_half_off_nights'))} nights with a find with no rule and ${one(v('rd_half_k9_nights'))} with a curfew at 9 PM. So over six seasons it comes out about even there (${mil(v('rd_half_k9_base6'))}), it pays at today's fair (${mil(v('td_half_k9_base6'))}), and at a calm fair it still costs (${mil(v('rd_own_k9_base6'))}).

### Targets 104 to 112

${mine.length - miss.length} of ${mine.length} checks hit.

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.length === 0 ? '111 was restated on December 30, 2026, with the rule about the night after a curfew.' : miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The nights

${block('85a_nights')}
${block('85b_nights_today')}
${block('86_finds')}
${block('88_cover', 'His own officers are fewer than the zones need on quiet nights, which is why his own plan has a small chance too.')}
### The rules about teens

${block('87_teens')}
- **With no officers neither rule does anything,** because nobody is at the gates to ask. The fair pays for the checks and hears the complaints.

### The managers

${block('89_managers')}
- **What the switch does to a manager who changes nothing:** at the run-down fair the first season is ${usd(-m('rd_balanced_first'))} lower for the balanced manager, ${usd(-m('rd_cautious_first'))} for the cautious one and ${usd(-m('rd_baseline_first'))} for the default settings.

### Is it ready?

${miss.length === 0 ? '**Yes, as far as the numbers go.**' : `**As far as the numbers go, yes, with ${miss.length === 1 ? 'one miss' : `${miss.length} misses`} explained above.**`} The game plays by these rules. A change here changes its seasons.
`;
}
