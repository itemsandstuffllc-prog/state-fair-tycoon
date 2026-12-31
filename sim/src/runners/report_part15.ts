/** Part 15 of the report: Addendum 15. */
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** Stalls that get full, in plain words. `passing` is the table of the foot traffic and `twice` that of the older goals, which the runner of the addendum makes. */
export function partFifteen(lab: Lab, all: Target[], passing?: Table, twice?: Table): string {
  const show = (t: Table, text = '') => `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`, block = (id: string, text = '') => show(lab.tables.find((x) => x.id === id)!, text);
  const mine = all.filter((t) => { const k = parseInt(t.id, 10); return k >= 176 && k <= 185; }), miss = mine.filter((t) => !t.hit), rows: Cell[][] = twice?.rows ?? [], turned = rows.filter((r) => r[6] !== r[7]), hits = (c: number) => rows.filter((r) => r[c] === 'hit').length;
  return `# Part 15. Addendum 15: game stalls that get full, and differ by where they stand

The rule \`balance.games\` of Addendum 14 with new numbers and two additions. More guests want to play, most rounds take longer, and stalls fill up in the evening. Each stall has a number for the foot traffic past it, taken from the map, and draws players by it. Half of the guests who find a stall full try one other stall of the same zone, and the rest walk on. The numbers are in \`games\` in \`src/tunables.ts\`. The designer's words and the reasons are in \`design/balance/addendum-15-stalls-full.md\`.

### Targets 176 to 185

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.length === 0 ? `All ${mine.length} hit.` : miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The numbers

${block('117_stall_numbers')}
${passing ? show(passing) : 'The foot traffic is in 118_foot_traffic.csv, which `node src/runners/addendum15.ts` writes.\n'}
### How the stalls fill

${block('119_stalls_before_and_now')}
${block('120_full_by_kind')}
${block('121_full_by_stall')}
${block('122_full_by_hour')}
### Where a stall stands

${block('123_twins')}
${block('124_foot_traffic_order')}
### Sales

${block('125_sales_before_and_now')}
### The older goals again

${twice ? `#### ${twice.title}\n\n${hits(7)} of ${rows.length} are hit, where ${hits(6)} were. ${turned.length === 0 ? 'None went from hit to missed or the other way.' : turned.map((r) => `${r[0]} was ${r[6]} and is now ${r[7]}`).join('. ') + '.'}\n\n${md(twice.columns, rows)}\n\n${twice.note}\n` : 'They are in 126_goals_with_full_stalls.csv, which `node src/runners/addendum15.ts` writes.\n'}`;
}
