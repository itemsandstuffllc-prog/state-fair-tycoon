import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { collectLoan, newFair } from '@sim/core/offseason.ts';
import { runFair } from '@sim/core/run.ts';
import { simulateSeason } from '@sim/core/season.ts';
import { ruleLine } from '../../src/labels.ts';
import { playSeason } from '../../src/season-run.ts';
import { MANAGERS } from '../../src/settings.ts';
import type { ManagerId } from '../../src/settings.ts';

const SEEDS = [1, 2, 3, 20260727];
const STARTS = ['rundown', 'today'] as const;
/** The game's rules by name, so that a change to them shows up here. */
const EIGHT = ['costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'shakedown', 'overcharge', 'nights'] as const;
/** The fair the game should open: the simulation's own, with the five fixes, the shakedown day, the overcharging rule and the night rules named. */
const fairWithEight = (seed: number, start: (typeof STARTS)[number]) => newFair(seed, start, start === 'rundown', start === 'rundown', start === 'rundown', EIGHT);

describe('the match test', () => {
  for (const start of STARTS) for (const seed of SEEDS) for (const manager of Object.keys(MANAGERS) as ManagerId[]) {
    it(`plays the same season as the simulation: ${start}, seed ${seed}, ${manager}`, async () => {
      const state = fairWithEight(seed, start);
      const policy = BOTS[manager].policy(state, null);
      const direct = simulateSeason(state, policy);
      const settled = collectLoan(state, direct, policy);
      const year = runFair(seed, BOTS[manager], 1, fairWithEight(seed, start)).years[0]!;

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
  for (const start of STARTS) it(`are the five balance fixes, the shakedown day, the overcharging rule, the night rules and nothing else: ${start}`, async () => {
    const { opening, season } = await playSeason({ seed: 1, start, manager: 'balanced' });
    expect(Object.entries(opening.balance).filter(([, on]) => on).map(([k]) => k)).toEqual(EIGHT);
    expect(opening).toHaveProperty('balance.shakedown', true);
    expect(season).toHaveProperty('shakedown');
    expect(season).toHaveProperty('nights');
  });

  it('are named on the season page in one line, only those that are on', () => {
    const rules = newFair(1, 'rundown', true, true, true, EIGHT).balance;
    expect(ruleLine(rules)).toBe('House rules: running costs follow the crowd, a limit on signature stands, a storm clause on the loan, chaperones need officers, high booth rent leaves booths empty, opening Wednesday is a small day with things to fix, overcharging keeps guests away, too few night officers can mean theft and damage after closing.');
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
