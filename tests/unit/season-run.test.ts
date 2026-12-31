import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { collectLoan, newFair } from '@sim/core/offseason.ts';
import { runFair } from '@sim/core/run.ts';
import { simulateSeason } from '@sim/core/season.ts';
import { RULE_LABELS, ruleLine } from '../../src/labels.ts';
import { playSeason } from '../../src/season-run.ts';
import { MANAGERS } from '../../src/settings.ts';
import type { ManagerId } from '../../src/settings.ts';

const SEEDS = [1, 2, 3, 20260727];
const STARTS = ['rundown', 'today'] as const;
/** The fair the game should open: the simulation's own, with the game's rules as the simulation lists them. */
const gameFair = (seed: number, start: (typeof STARTS)[number]) => newFair(seed, start, start === 'rundown', start === 'rundown', start === 'rundown', GAME_RULES);

describe('the match test', () => {
  for (const start of STARTS) for (const seed of SEEDS) for (const manager of Object.keys(MANAGERS) as ManagerId[]) {
    it(`plays the same season as the simulation: ${start}, seed ${seed}, ${manager}`, async () => {
      const state = gameFair(seed, start);
      const policy = BOTS[manager].policy(state, null);
      const direct = simulateSeason(state, policy);
      const settled = collectLoan(state, direct, policy);
      const year = runFair(seed, BOTS[manager], 1, gameFair(seed, start)).years[0]!;

      const run = await playSeason({ seed, start, manager });

      expect(run.season).toStrictEqual(direct);
      expect(run.loan).toStrictEqual({ paid: settled.paid, missed: settled.missed, balance: settled.state.loan.balance, ended: settled.state.fired });
      expect(run.cashAfter).toBe(settled.state.cash);
      expect(run.reputationAfter).toBe(year.reputation);
      expect(run.season).toStrictEqual(year.season);
    });
  }

  it('gives a different season for a different seed', async () => {
    const [a, b] = await Promise.all([1, 2].map((seed) => playSeason({ seed, start: 'rundown', manager: 'balanced' })));
    expect(a!.season.visitors).not.toBe(b!.season.visitors);
  });
});

describe('the house rules', () => {
  for (const start of STARTS) it(`are the simulation\'s list for the game and nothing else: ${start}`, async () => {
    const { opening, season } = await playSeason({ seed: 1, start, manager: 'balanced' });
    expect(Object.entries(opening.balance).filter(([, on]) => on).map(([k]) => k).sort()).toEqual([...GAME_RULES].sort());
    for (const rule of ['costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'shakedown', 'overcharge', 'nights', 'calendar'] as const) expect(opening.balance, rule).toHaveProperty(rule, true);
    expect(season).toHaveProperty('shakedown');
    expect(season).toHaveProperty('nights');
  });

  it('are named on the season page in one line, only those that are on', () => {
    const rules = newFair(1, 'rundown', true, true, true, GAME_RULES).balance, line = ruleLine(rules);
    expect(line).toContain('House rules: running costs follow the crowd, a limit on signature stands, a storm clause on the loan, chaperones need officers, high booth rent leaves booths empty, opening Wednesday is a small day with things to fix, overcharging keeps guests away, too few night officers can mean theft and damage after closing, most theme days cost more on hard and most managers run a calendar of their own');
    // Every rule the game plays by has its sentence, each on its own and all of them in the line.
    for (const rule of GAME_RULES) { expect(RULE_LABELS[rule], rule).toMatch(/^[a-z][^.\u2014]{10,}$/); expect(line).toContain(RULE_LABELS[rule]); expect(ruleLine(newFair(1, 'rundown', true, true, true, [rule]).balance)).toBe(`House rules: ${RULE_LABELS[rule]}.`); }
    expect(new Set(GAME_RULES.map((rule) => RULE_LABELS[rule])).size).toBe(GAME_RULES.length);
    expect(ruleLine(newFair(1).balance)).toBe('House rules: none.');
    expect(ruleLine(newFair(1, 'rundown', true, true, true, ['stormClause']).balance)).toBe('House rules: a storm clause on the loan.');
  });
});

describe('playing in steps', () => {
  it('hands over each day in order and pauses after each one', async () => {
    const seen: number[] = [];
    let pauses = 0;
    const run = await playSeason({ seed: 1, start: 'rundown', manager: 'balanced' }, {
      onDay: (day) => { expect(pauses).toBe(seen.length); seen.push(day.result.day); },
      pause: async () => { pauses++; },
    });
    expect(seen).toEqual(run.season.days.map((d) => d.day));
    expect(pauses).toBe(run.season.days.length);
  });
});
