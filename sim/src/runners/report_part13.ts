/** Part 13 of the report: Addendum 13. */
import { CALENDARS } from '../bots.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

const DAYS = ['Wednesday 1', 'Thursday 2', 'Friday 3', 'Saturday 4', 'Sunday 5', 'Monday 6', 'Tuesday 7', 'Wednesday 8', 'Thursday 9', 'Friday 10', 'Saturday 11', 'Sunday 12'];

/** Theme days that pay their way and the managers' calendars, in plain words. `older` has the tables and `all` the targets of Addendum 12, to set beside the new ones. */
export function partThirteen(lab: Lab, all: Target[], older: Table[]): string {
  const table = (id: string): Table => lab.tables.find((x) => x.id === id)!, was = (id: string): Table => older.find((x) => x.id === id)!;
  const block = (id: string, text = '') => { const t = table(id); return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const id = (t: Target) => parseInt(t.id, 10), mine = all.filter((t) => id(t) >= 135 && id(t) <= 171), old = all.filter((t) => id(t) >= 113 && id(t) <= 134), goals = mine.filter((t) => id(t) < 144), again = mine.filter((t) => id(t) >= 144), miss = mine.filter((t) => !t.hit);
  const result = (t: Target) => (t.hit ? 'hit' : 'missed');
  // The five managers before and now. Both tables list the same managers and levels in the same order.
  const pairs = ([['90a_levels', '102a_levels', 'run-down'], ['90b_levels_today', '102b_levels_today', "today's"]] as const).flatMap(([a, b, fair]) => was(a).rows.map((r, i): Cell[] => {
    const n = table(b).rows[i]!; if (String(n[0]) !== String(r[0]) || n[1] !== r[1]) throw new Error('the two tables do not line up');
    return [fair, r[0]!, r[1]!, ...[2, 5, 7, 8, 9, 10].flatMap((c) => [r[c]!, n[c]!])];
  }));
  return `# Part 13. Addendum 13: theme days that pay their way, and managers with a calendar

One rule, \`balance.calendar\`, off in every older run and part of the game's rules. It gives seven of the nine theme cards other numbers, which are in \`themes.now\` in \`src/tunables.ts\`, and the managers in \`BOTS\` a calendar of their own, which is in \`CALENDARS\` in \`src/bots.ts\`. On hard \`levels.hard.themes\` is 0, so every card there is as it was. The reasons are in \`design/balance/addendum-13-calendar.md\`.

### The calendars

${md(['day', 'balanced and no security', 'cautious', 'greedy'], DAYS.map((d, i) => [d, ...(['balanced', 'cautious', 'greedy'] as const).map((who) => { const c = CALENDARS[who], card = c.calendar[i]; return [...(card ? [T.themes.cards[card].name] : []), ...(c.dealDays.includes(i) ? ['food deal'] : []), ...(c.showDays.includes(i) ? [c.show] : [])].join(', ') || 'nothing'; })]))}

The default settings have an empty one.

### The five managers before and now

${md(['fair', 'manager', 'level', ...['season 1 net $', 'six seasons $M', 'lender ends it within six %', 'within ten %', 'loan paid by season six %', 'next fair within ten %'].flatMap((c) => [`${c}, before`, 'now'])], pairs)}

### Targets 135 to 143

${md(['id', 'target', 'goal', 'measured', 'result'], goals.map((t) => [t.id, t.name, t.goal, t.measured, result(t)]))}

### The goals of Addendum 12 again

Each of them with the calendar rule on, beside what it was. The old rows stay as they are.

${md(['id', 'old id', 'goal', 'before', 'now', 'before', 'now'], again.map((t, i) => [t.id, old[i]!.id, t.goal, old[i]!.measured, t.measured, result(old[i]!), result(t)]))}

${mine.length - miss.length} of the ${mine.length} checks of this part hit.

${miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The cards

${block('97a_card_numbers')}
${block('97b_card_money')}
${block('98_card_days')}
${block('99a_second_run')}
${block('99b_many_cards')}
${block('100_card_years')}
### The balanced manager's calendar

${block('101_calendars')}
### The tables of Addendum 12 with the calendar rule

${['102a_levels', '102b_levels_today', '103_parts', '104_plans', '105_wrong', '106_evenings', '107_hard_prices', '108_hard_managers'].map((x) => block(x)).join('\n')}`;
}
