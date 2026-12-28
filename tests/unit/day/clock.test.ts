import { describe, expect, it } from 'vitest';
import { FAIR_HOURS, hoursDue, inHour, newClock, tickClock } from '../../../src/day/clock.ts';
import { DAY } from '../../../src/day/settings.ts';

const playing = (speed = 1) => ({ ...newClock(), playing: true, speed });

describe('the fair clock', () => {
  it('stands at 9:00 and does not run until told to', () => {
    expect(tickClock(newClock(), 60)).toEqual({ hour: 0, speed: 1, playing: false });
  });
  it('takes 90 real seconds for a fair hour, so 21 minutes for a day', () => {
    expect(DAY.secondsPerHour).toBe(90);
    expect(tickClock(playing(), 90).hour).toBeCloseTo(1, 9);
    expect((FAIR_HOURS * DAY.secondsPerHour) / 60).toBe(21);
  });
  it.each([[1, 45], [2, 22.5], [4, 11.25]])('passes half an hour at %dx in %d seconds', (speed, seconds) => {
    expect(tickClock(playing(speed), seconds).hour).toBeCloseTo(0.5, 9);
  });
  it('stands still through a pause and carries on from the same place', () => {
    const before = tickClock(playing(), 30), held = tickClock({ ...before, playing: false }, 500), after = tickClock({ ...held, playing: true }, 60);
    expect(held.hour).toBe(before.hour);
    expect(after.hour).toBeCloseTo(1, 9);
  });
  it('stops at 23:00', () => {
    expect(tickClock(playing(4), 1e6)).toEqual({ hour: FAIR_HOURS, speed: 4, playing: false });
  });
  it('ignores time that runs backward', () => { expect(tickClock(playing(), -5).hour).toBe(0); });
});

describe('which hours are due', () => {
  it('plays an hour once the clock is inside it', () => {
    expect([0, 0.001, 0.999, 1, 1.001, 13.5, 14].map(hoursDue)).toEqual([0, 1, 1, 1, 2, 14, 14]);
  });
  it('tells how far into the hour it is, whole at the end of it', () => {
    expect(inHour(0)).toBe(0);
    expect(inHour(2.25)).toBeCloseTo(0.25);
    expect(inHour(3)).toBe(1);
  });
});
