import { describe, expect, it } from 'vitest';
import { dayAddress, readDay } from '../../../src/day/address.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';

describe('the day in the page\'s address', () => {
  it('opens on day 1 with the season page\'s settings', () => { expect(readDay('')).toEqual({ settings: DEFAULT_SETTINGS, day: 0, hour: null }); });
  it('takes a seed, a start, a day and a time', () => {
    expect(readDay('?seed=10&start=today&day=3&clock=15.5')).toEqual({ settings: { ...DEFAULT_SETTINGS, seed: 10, start: 'today' }, day: 2, hour: 6.5 });
  });
  it('leaves out what makes no sense', () => { expect(readDay('?seed=x&day=13&clock=8')).toEqual(readDay('')); });
});

describe('the address that opens one day on the grounds', () => {
  const settings = { ...DEFAULT_SETTINGS, seed: 10, start: 'today' as const };
  it('names the grounds page, the seed, the start and the day as people count it', () => {
    expect(dayAddress(settings, 3)).toBe('./grounds.html?seed=10&start=today&day=4');
  });
  it('is read back as the same day of the same season', () => {
    for (const day of [0, 3, 11]) {
      const query = dayAddress(settings, day).slice(dayAddress(settings, day).indexOf('?'));
      expect(readDay(query)).toEqual({ settings, day, hour: null });
    }
  });
  it('carries nothing but those three', () => {
    expect([...new URLSearchParams(dayAddress(DEFAULT_SETTINGS, 0).split('?')[1]).keys()]).toEqual(['seed', 'start', 'day']);
  });
});
