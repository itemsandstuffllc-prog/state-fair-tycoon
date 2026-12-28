import { describe, expect, it } from 'vitest';
import { readDay } from '../../../src/day/address.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';

describe('the day in the page\'s address', () => {
  it('opens on day 1 with the season page\'s settings', () => { expect(readDay('')).toEqual({ settings: DEFAULT_SETTINGS, day: 0, hour: null }); });
  it('takes a seed, a start, a day and a time', () => {
    expect(readDay('?seed=10&start=today&day=3&clock=15.5')).toEqual({ settings: { ...DEFAULT_SETTINGS, seed: 10, start: 'today' }, day: 2, hour: 6.5 });
  });
  it('leaves out what makes no sense', () => { expect(readDay('?seed=x&day=13&clock=8')).toEqual(readDay('')); });
});
