import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { collectLoan, newFair } from '@sim/core/offseason.ts';
import { runFair } from '@sim/core/run.ts';
import { simulateSeason } from '@sim/core/season.ts';
import { playSeason } from '../../src/season-run.ts';
import { MANAGERS } from '../../src/settings.ts';
import type { ManagerId } from '../../src/settings.ts';

const SEEDS = [1, 2, 3, 20260727];
const STARTS = ['rundown', 'today'] as const;

describe('the match test', () => {
  for (const start of STARTS) for (const seed of SEEDS) for (const manager of Object.keys(MANAGERS) as ManagerId[]) {
    it(`plays the same season as the simulation: ${start}, seed ${seed}, ${manager}`, async () => {
      const state = newFair(seed, start);
      const policy = BOTS[manager].policy(state, null);
      const direct = simulateSeason(state, policy);
      const settled = collectLoan(state, direct, policy);
      const year = runFair(seed, BOTS[manager], 1, newFair(seed, start)).years[0]!;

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
