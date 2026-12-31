import { describe, expect, it } from 'vitest';
import { TUNABLES } from '@sim/tunables.ts';
import { stormClauseLines } from '../../src/labels.ts';
import { playSeason } from '../../src/season-run.ts';

const play = (seed: number) => playSeason({ seed, start: 'rundown', manager: 'balanced' });

describe('the storm clause beside the loan payment', () => {
  it('says how much of the payment moved, to when, and why, in plain words', () => {
    expect(stormClauseLines({ moved: 314567, due: 500912.9, lent: 0, stormDays: 3, rate: 0.08 })).toEqual([
      'The storm clause moved $314,567 of the $500,913 payment to next season, after 3 storm days. There is no penalty.',
      'What moved is paid off over the payments from then on, at the usual 8% interest, and the last one comes a year later.',
    ]);
  });
  it('says it when the whole payment moved, and what the lender put in when the season ended short of cash', () => {
    expect(stormClauseLines({ moved: 500912.9, due: 500912.9, lent: 17507, stormDays: 4, rate: 0.08 })).toEqual([
      'The storm clause moved the whole $500,913 payment to next season, after 4 storm days. There is no penalty.',
      'What moved is paid off over the payments from then on, at the usual 8% interest, and the last one comes a year later.',
      'The fair ended the season $17,507 short of cash. That was added to the loan too.',
    ]);
  });
  it('says nothing when nothing was moved', () => { expect(stormClauseLines(null)).toEqual([]); });

  it('takes its numbers from a season in which part of the payment waited', async () => {
    const { opening, season, loan, delay } = await play(10);
    expect(delay!.due).toBeCloseTo(opening.loan.payment, 6);
    expect(delay!.moved + loan.paid).toBeCloseTo(delay!.due, 6);
    expect(delay!.moved).toBeGreaterThan(1000);
    expect(delay!.lent).toBe(0);
    expect(delay!.stormDays).toBe(season.days.filter((d) => d.weather === 'storm').length);
    expect(delay!.stormDays).toBeGreaterThanOrEqual(TUNABLES.loan.stormDays);
    expect(loan.missed).toBe(false);
  });
  it('and from one that ended without any cash, down to the last dollar of the loan', async () => {
    const { opening, loan, delay } = await play(19);
    expect(loan.paid).toBe(0); expect(delay!.moved).toBe(delay!.due); expect(delay!.lent).toBeGreaterThan(1);
    // What is owed is last year's balance with its interest and what the lender put in. Nothing else was added.
    expect(loan.balance).toBeCloseTo(opening.loan.balance * (1 + TUNABLES.loan.rate) + delay!.lent, 4);
  });
  it('is not there when the payment was made in full', async () => { for (const seed of [1, 2, 3]) { const run = await play(seed); if (run.loan.paid >= run.opening.loan.payment - 1 || run.loan.missed) expect(run.delay).toBeNull(); } });
  it('is there exactly when the simulation marks the loan, over many seeds', async () => {
    let moved = 0;
    for (let seed = 1; seed <= 24; seed++) { const run = await play(seed), short = !run.loan.missed && run.loan.paid < run.opening.loan.payment - 1; expect(run.delay !== null, `seed ${seed}`).toBe(short); if (short) moved++; }
    expect(moved).toBeGreaterThan(1);
  });
});
