/** Part 17 of the report: Addendum 17. */
import type { Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** Overcharging and hard in plain words. `again` is the table of the older goals, which a runner of its own measures. */
export function partSeventeen(lab: Lab, all: Target[], again?: Table): string {
  const block = (id: string) => { const t = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => { const k = parseInt(t.id, 10); return k >= 193 && k <= 200; }), miss = mine.filter((t) => !t.hit), rows = again?.rows ?? [], turned = rows.filter((r) => r[6] !== r[7]), hits = (c: number) => rows.filter((r) => r[c] === 'hit').length;
  return `# Part 17. Addendum 17: overcharging and hard that bite again

One rule, \`balance.levelsAgain\`, off in every older run and part of the game's rules. It changes no rule of the fair, only some numbers of the levels standard and hard, which are in \`levelsAgain\` in \`src/tunables.ts\`. Easy is as it was. The reasons are in \`design/balance/addendum-17-hard-again.md\`.

### Targets 193 to 200

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.length === 0 ? `All ${mine.length} hit.` : miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The numbers

${block('137_levels_again')}
### The managers

${block('138_managers_again')}
### Overcharging

${block('139_overcharging_again')}
${block('140_hard_prices_again')}
### The older goals

${again ? `#### ${again.title}\n\n${hits(7)} of ${rows.length} are hit, where ${hits(6)} were. ${turned.length === 0 ? 'None went from hit to missed or the other way.' : turned.map((r) => `${r[0]} was ${r[6]} and is now ${r[7]}`).join('. ') + '.'}\n\n${md(again.columns, rows)}\n\n${again.note}\n` : 'They are in 141_goals_with_levels_again.csv, which `node src/runners/addendum17.ts` writes.\n'}`;
}
