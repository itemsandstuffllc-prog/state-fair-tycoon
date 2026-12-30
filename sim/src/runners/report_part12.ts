/** Part 12 of the report: Addendum 12. */
import { TUNABLES as T } from '../tunables.ts';
import type { LevelNumber } from '../core/types.ts';
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** The three difficulty levels, in plain words. */
export function partTwelve(lab: Lab, all: Target[]): string {
  const E = T.levels.easy, H = T.levels.hard, v = (k: string): number => lab.metrics[`lv_${k}`]!, f = (k: string): number => lab.metrics[`lf_${k}`]!, h = (k: string): number => lab.metrics[k]!;
  const usd = (x: number) => `${Math.round(x / 1000) < 0 ? '-' : ''}$${(Math.round(Math.abs(x) / 1000) * 1000).toLocaleString('en-US')}`, mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`, pct = (x: number, d = 0) => `${(100 * x).toFixed(d)}%`;
  const block = (id: string, text = '') => { const t: Table = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => parseInt(t.id, 10) >= 113 && parseInt(t.id, 10) <= 134), miss = mine.filter((t) => !t.hit), name = { easy: 'Easy', standard: 'Standard', hard: 'Hard' } as const;
  const row = (place: string) => (['easy', 'standard', 'hard'] as const).map((l) => { const k = `${place}_balanced_${l}`; return [name[l], usd(v(`${k}_net1`)), pct(v(`${k}_paid1`)), mil(v(`${k}_six`)), pct(v(`${k}_end`), 1), pct(v(`${k}_loan6`)), pct(v(`${k}_next`))]; });
  const columns = ['level', 'first season', 'first payment not missed', 'six seasons', 'lender ends it within ten', 'loan paid by season six', 'next fair within ten'];
  const hours = (n: number, k: LevelNumber) => Math.round(n * H[k]), [lo, hi] = T.nights.damage.bill, careless = (l: string) => usd(f(`rd_none_${l}_net`) - f(`rd_own_${l}_net`));

  return `# Part 12. Addendum 12: three difficulty levels

A fair is started on easy, standard or hard and stays on it. A level changes numbers and no rule, and all its numbers are in \`levels\` in \`src/tunables.ts\`. Standard is the game as it was, and a fair on it carries no mark. The reasons are in \`design/balance/addendum-12-levels.md\`. The fairs here are the game's own, with \`RULES_BEFORE_LEVELS\`.

### The short answer

The balanced manager at the run-down fair:

${md(columns, row('rd'))}

At today's fair:

${md(columns, row('td'))}

What changes:

${md(['', 'easy', 'standard', 'hard'], [
    ['missed loan payments forgiven', T.loan.missesAllowed + E.moreMisses, T.loan.missesAllowed, T.loan.missesAllowed + H.moreMisses],
    ['interest a year', pct(T.loan.rate + E.interest), pct(T.loan.rate), pct(T.loan.rate + H.interest)],
    ['tension builds', `${pct(1 - E.unrest)} less`, 'as usual', `${pct(H.unrest - 1)} faster`],
    ['rides are down', `${pct(1 - E.breakdowns)} less of the time`, 'as usual', `${pct(H.breakdowns - 1)} more of the time`],
    ['a repair of 5 crew hours takes', '5', '5', `${hours(5, 'repairHours')}`],
    ['the bill for damage found in the morning', `${usd(lo)} to ${usd(hi)}`, `${usd(lo)} to ${usd(hi)}`, `${usd(lo * H.repairBill)} to ${usd(hi * H.repairBill)}`],
    ['chance of a find after closing', `${pct(1 - E.finds)} lower`, 'as usual', `${pct(H.finds - 1)} higher`],
    ['nobody minds a price over the worth by', `$${(T.overcharge.grace + E.room).toFixed(2)}`, `$${T.overcharge.grace.toFixed(2)}`, `$${(T.overcharge.grace + H.room).toFixed(2)}`],
    ['name at which guests forgive overcharging for the season', pct(T.overcharge.trusted), pct(T.overcharge.trusted), `none, it would take ${pct(T.overcharge.trusted + H.trusted)}`],
    ['guests stay home for a price past that', 'as usual', 'as usual', `${H.stayHome} times as steeply`],
  ])}

- **A careless plan costs more the harder the level.** No night officers in the first season at the run-down fair: ${careless('easy')} on easy, ${careless('standard')} on standard and ${careless('hard')} on hard, against the manager's own plan on the same level.
- **Easy forgives, and does not play for the player.** The greedy manager is still ended in ${pct(v('rd_greedy_easy_end'))} of runs. He lasts longer, so he can lose more money before it happens. The manager with no security ends his first season with ${usd(v('rd_no_security_easy_net1'))} and the balanced one, on the same seeds, with ${usd(v('rd_same_easy_net1'))}. Over six seasons he is ${mil(v('rd_same_easy_six') - v('rd_no_security_easy_six'))} behind.
- **On easy the evenings are calmer and rides break down less.** With half the night officers at today's fair a zone turns tense on ${h('le_td_half_easy_tense').toFixed(1)} nights of 12, and on standard on ${h('le_td_half_standard_tense').toFixed(1)}.
- **On hard a price over the worth loses money in the first season, from a tenth over.** Against the manager's own price a tenth over brings ${usd(h('lh_td_10_now_gain1'))} at today's fair and ${usd(h('lh_rd_10_now_gain1'))} at the run-down one. A quarter over brings ${usd(h('lh_td_25_now_gain1'))} at today's fair and ${usd(h('lh_rd_25_now_gain1'))} at the run-down one. Before guests stayed home more steeply a quarter over brought ${usd(h('lh_td_25_before_gain1'))} and ${usd(h('lh_rd_25_before_gain1'))}.
- **The luck is the same on every level:** the same weather, the same faults in opening week, the same summer.

### Targets 113 to 134

${mine.length - miss.length} of ${mine.length} checks hit.

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The levels

${block('90a_levels')}
${block('90b_levels_today')}
${block('91_parts')}
### Where a level is felt

${block('92_plans')}
${block('93_wrong')}
${block('94_evenings')}
### Overcharging on hard

${block('95_hard_prices')}
${block('96_hard_managers')}`;
}
