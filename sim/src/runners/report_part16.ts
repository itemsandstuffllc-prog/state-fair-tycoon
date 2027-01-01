/** Part 16 of the report: Addendum 16. */
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** Restrooms and shade at today's fair in plain words. `again` is the table of the older goals, which a runner of its own measures. */
export function partSixteen(lab: Lab, all: Target[], again?: Table): string {
  const block = (id: string, text = '') => { const t = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => { const k = parseInt(t.id, 10); return k >= 186 && k <= 195; }), miss = mine.filter((t) => !t.hit), rows: Cell[][] = again?.rows ?? [], turned = rows.filter((r) => r[6] !== r[7]), hits = (c: number) => rows.filter((r) => r[c] === 'hit').length;
  return `# Part 16. Addendum 16: restrooms and shade that count at today's fair

One rule, \`balance.todaysGrounds\`, off in every older run and part of the game's rules. With it restrooms and shade count at a fair that starts as today's has, by the rules of the run-down fair. Until now nobody waited for a restroom there and its shade did nothing. The chairlift, the butter display and the dairy counter stay as they were. The managers have a restroom plan for that fair, and the default settings keep the full crew of attendants they always had. The numbers are in \`todaysGrounds\` in \`src/tunables.ts\`, and the reasons are in \`design/balance/addendum-16-todays-grounds.md\`.

### Targets 186 to 192

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.length === 0 ? `All ${mine.length} hit.` : miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### What the fair has and what the managers do

${block('127_todays_grounds')}
${block('128_restroom_plans')}
### A first season

${block('129_todays_first_season')}
${block('130_what_it_costs')}
${block('131_todays_waits')}
${block('132_todays_shade')}
${block('133_todays_managers')}
### Six seasons

${block('134_todays_years')}
${block('135_plans_tried')}
### The older goals that speak of today's fair

${again ? `#### ${again.title}\n\n${hits(7)} of ${rows.length} are hit, where ${hits(6)} were. ${turned.length === 0 ? 'None went from hit to missed or the other way.' : turned.map((r) => `${r[0]} was ${r[6]} and is now ${r[7]}`).join('. ') + '.'}\n\n${md(again.columns, rows)}\n\n${again.note}\n` : 'They are in 136_todays_goals.csv, which `node src/runners/addendum16.ts` writes.\n'}`;
}
