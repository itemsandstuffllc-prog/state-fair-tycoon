/** Part 7 of the report: Addendum 7. */
import { TUNABLES as T } from '../tunables.ts';
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

export function partSeven(lab: Lab, all: Target[]): string {
  const m = lab.metrics, v = (k: string): number => m[k]!;
  const table = (id: string): Table => lab.tables.find((t) => t.id === id)!;
  const mil = (x: number) => `${x < 0 ? '-' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}M`;
  const pct = (x: number, d = 1) => `${(100 * x).toFixed(d)}%`;
  const block = (id: string, text = '') => { const t = table(id); return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const targets = (ids: string[]) => {
    const g = all.filter((t) => ids.includes(t.id)), miss = g.filter((t) => !t.hit);
    return `${g.length - miss.length} of ${g.length} checks hit.\n\n${md(['id', 'target', 'goal', 'measured', 'result'], g.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : `missed (${t.gap})`]))}\n${miss.length ? `\n${miss.map((t) => `- ${t.id} gave way: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}`).join('\n')}\n` : ''}`;
  };
  const B = T.balance, S = T.site;
  const net = (k: string) => mil(v(`pick_${k}_balanced_net`)), fired = (k: string) => pct(v(`pick_${k}_balanced_fired`));

  return `# Part 7. Addendum 7: balance fixes as switches

Nine switches, all off. An independent review (\`design/balance/balance-audit.md\`) found that the ten-season game does not hold up, and the designer asked to see every fix before picking. Nothing here is part of the game until its name goes into \`balance.on\` in \`src/tunables.ts\`. Experiments 1 to 54 still run with every switch off, and their files did not change by a byte. The plain-words version of this part is \`design/balance/fix-pick-list.md\`.

### Targets 71 to 78

Targets 73 to 77 are measured with the named switch on. They do not have to hold with it off.

${targets(['71', '72', '73a', '73b', '74a', '74b', '74c', '75a', '75b', '76a', '76b', '77', '78'])}
### What matters most

1. **The running cost curve is the fix that matters.** The balanced manager's ten-season net goes from ${net('none')} to ${net('costCurve')}, and every repair done in the first winter goes from ${mil(v('repair_off_all'))} to ${mil(v('repair_on_all'))}.
2. **It also makes money plentiful.** The balanced manager ends season ten with a median ${mil(v('pick_costCurve_cash'))} in cash instead of ${mil(v('pick_none_cash'))}. Nothing in the game yet uses that much.
3. **The storm clause helps, but misses its target alone.** Over ${v('storm_seeds')} seeds the balanced manager is fired in ${pct(v('storm_on'))} of runs instead of ${pct(v('storm_off'))}. The goal was 8%. A greedy one is still always fired, but later.
4. **The signature limit ends the race to the lowest rate, by making low rates earn less.** At the mature fair 8% falls from ${mil(v('fee_off_80'))} to ${mil(v('fee_limit_80'))} and the best rate moves to 15%. It belongs beside the cost curve, which gives every rate more to earn.
5. **The cost curve breaks the real 2026 calendar (target 37c).** Its discount days bring visitors who pay less than they now cost. The storm clause breaks the target on how soon greed is punished (18c). The pick list has every broken target with old and new values.
6. **All five together** take the balanced manager from ${net('none')} and ${fired('none')} fired to ${net('the five fixes')} and ${fired('the five fixes')}.

### Experiments

${block('55a_switches')}
${block('55b_balanced')}
${block('56a_visitor_value', 'With the switch off a visitor is worth less and less, then costs money, then suddenly pays well once the crowd passes today\'s and the cost stops growing.')}
${block('56b_repairs', `Lots alone still do not pay for themselves with the switch on (${mil(v('repair_on_lots'))}). They pay as part of a full rebuild.`)}
${block('57_commission')}
${block('58_storm_clause')}
${block('59_chaperone', `With the switch off, sending every officer home and buying the $${T.policies.chaperoneGateCost.toLocaleString('en-US')} rule is safer than the normal plan. The table also shows that doubling officers is the surest way to be fired.`)}
${block('60_booth_rent')}
${block('61a_coverage')}
${block('61b_loan_warning', `Over all three managers a season that was warned about ended in a missed payment ${pct(v('warned_missed'))} of the time, and one with no warning ${pct(v('calm_missed'))}.`)}
${block('62_hall_mix', 'The crowd at the two Ohio starts is nearly the same, so the best mix is too. H7 works as asked, but Ohio gives it almost nothing to follow.')}
${block('63_carnival', 'With every other switch off, a bigger carnival already loses money before it has a price, because hosting it raises running costs. Its price makes sense only once the cost curve is straight.')}
${block('64_cooling')}
${block('65_free_settings', 'These are the two settings the review called free. Trailers replacing pop-ups is always right. The variety preference does next to nothing.')}
### New settings that matter

${md(['setting', 'value', 'where it comes from'], [
    ['H1. Running cost: floor, site, crowd, power', `${B.cost.floor}, ${B.cost.site}, ${B.cost.crowd}, ${B.cost.power}`, `the audit, was ${S.costFloor}, ${S.costSite}, ${S.costCrowd}, ${S.costCrowdPower}`],
    ['H1. Weight of lots, booths, landmarks, carnival', Object.values(B.cost.weights).join(', '), `the audit, was ${Object.values(S.weights).join(', ')}`],
    ['H2. Signature spots, lowest commission', `${T.vendors.maxIconic}, ${100 * B.commissionFloor}%`, 'the audit'],
    ['H3. Storm days that let one payment wait', T.loan.stormDays, 'the audit'],
    ['H4. Officers per 100,000 visitors wanted', B.chaperoneOfficers, 'the audit. At 60 it would break target 9c'],
    ['H5. Booths left empty per +100% rent', `${100 * T.halls.vacancy}%, the same for every category`, 'the audit'],
    ['H6. Poor summers tried for the loan warning', B.warning.seasons, 'design choice'],
    ['H8. Guarantee: budget, regional, major', B.carnival.guarantee.map((x) => `$${x.toLocaleString('en-US')}`).join(', '), 'design choice. Real contracts are private'],
    ['H8. A carnival steps down below', `${100 * B.carnival.keep}% of the crowd it asked to see first`, 'design choice'],
    ['H9. Guests one station serves', `${B.cooling.guestsPerStation.toLocaleString('en-US')}, was ${T.cooling.guestsPerStation.toLocaleString('en-US')}`, 'design choice'],
    ['H9. Staff on each station', B.cooling.staff, 'design choice'],
  ])}

### How the addendum was read, and what was added

- **The crash is fixed outright.** An empty gate now counts as one guest an hour, so an hour with no arrivals has no line. No staff level was given a minimum, since that would have moved earlier files.
- **H1 changes running costs only.** The audit's prototype changed the weights in one shared table, which also narrowed the paths of a restored fair by 4%, and its lower cost cut outdoor booth rent by 17%. Here both stay as they were.
- **H2 holds the slider and every vendor's own rate at 10%.** A signature stand's discount cannot take it lower. The winter report counts the stands turned away for want of a spot.
- **H3 adds the delayed year at the end of the loan.** Clearing the loan clears the clause, so a later loan gets its own.
- **H4 uses the plan made before the season.** An officer sent home at 18:00 during live play does not weaken the rule yet. With nobody to enforce it, the rule also turns no families away. Its cost and complaints stay.
- **H6 coverage is recorded by the day itself**, in \`coverage\` on the day's result. The loan warning tries the plan on ${B.warning.seasons} rough summers from other seeds, so it cannot give away the real weather.
- **H7 keeps the default mix neutral for every crowd.** Tastes are by age group, as for rides. Storm days count as rain.
- **H8 drops a contract one step a year at most**, and also when the player asks for less.

### What looked wrong or arbitrary

- **More money for everyone is not a design.** With the cost curve on, the late game has no pressure left until something costs more.
- **Doubling the officers is still a trap.** H6 shows where they stop helping, but does not make them cheaper.
- **The best hall mix is still one mix**, because one crowd comes to Ohio whatever the player does.
- **One cooling station a zone is still the best number** with H9 on. It is just worth less.
`;
}
