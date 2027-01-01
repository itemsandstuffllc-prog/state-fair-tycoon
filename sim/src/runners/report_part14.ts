/** Part 14 of the report: Addendum 14. */
import type { Cell, Lab, Table } from './lab.ts';
import { md } from './report.ts';
import { KNOWN_MISSES } from './targets.ts';
import type { Target } from './targets.ts';

/** The game stalls in plain words. `again` is the table of the older goals, which a runner of its own measures. */
export function partFourteen(lab: Lab, all: Target[], again?: Table): string {
  const block = (id: string, text = '') => { const t = lab.tables.find((x) => x.id === id)!; return `#### ${t.title}\n\n${text ? `${text}\n\n` : ''}${md(t.columns, t.rows)}\n${t.note ? `\n${t.note}\n` : ''}`; };
  const mine = all.filter((t) => { const k = parseInt(t.id, 10); return k >= 172 && k <= 175; }), miss = mine.filter((t) => !t.hit), rows: Cell[][] = again?.rows ?? [], turned = rows.filter((r) => r[6] !== r[7]), hits = (c: number) => rows.filter((r) => r[c] === 'hit').length;
  return `# Part 14. Addendum 14: game stalls with books of their own

One rule, \`balance.games\`, off in every older run and part of the game's rules. The carnival brings game stalls. Guests in their zones play, and each stall has books by the hour, the day and the season. The fair gets the share of their sales that its contract gives it for rides, on a line of its own, \`revenue.games\`. A stall does nothing else. The numbers are in \`games\` in \`src/tunables.ts\`, and every one is a design choice, overseer's proposal of December 30. The reasons are in \`design/balance/addendum-14-games.md\`.

**The numbers of the stalls were set anew on December 31, in Addendum 15,** so that stalls get full. The tables and targets of this part were measured again with them. The goals for the size of the games were for the quieter stalls, and three of them are missed on purpose: Part 15 has the ones that took their place, and what was measured before.

The same rule calls off a closing show when the crowd is sent home, or every zone is closed, before the show's hour. Until now it was booked as gone up, at the full price.

### Targets 172 to 175

${md(['id', 'target', 'goal', 'measured', 'result'], mine.map((t) => [t.id, t.name, t.goal, t.measured, t.hit ? 'hit' : 'missed']))}

${miss.length === 0 ? `All ${mine.length} hit.` : miss.map((t) => `- ${t.id} is missed: ${KNOWN_MISSES[t.id] ?? 'not explained yet'}.`).join('\n')}

### The stalls

${block('109_game_kinds')}
${block('110_game_stalls')}
### A first season

${block('111_games_season')}
${block('112_games_by_kind')}
${block('113_games_by_stall')}
${block('114_games_by_hour')}
### Closing shows after the grounds have closed

${block('115_called_off_shows')}
### The older goals again

${again ? `#### ${again.title}\n\n${hits(7)} of ${rows.length} are hit, where ${hits(6)} were. ${turned.length === 0 ? 'None went from hit to missed or the other way.' : turned.map((r) => `${r[0]} was ${r[6]} and is now ${r[7]}`).join('. ') + '.'}\n\n${md(again.columns, rows)}\n\n${again.note}\n` : 'They are in 116_goals_again.csv, which `node src/runners/addendum14.ts` writes.\n'}`;
}
