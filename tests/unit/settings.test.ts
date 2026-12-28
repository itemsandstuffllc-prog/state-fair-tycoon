import { describe, expect, it } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { DEFAULT_SETTINGS, MANAGERS, parseSeed, startFromUrl } from '../../src/settings.ts';
import { fairName } from '../../src/fair-name.ts';

describe('startFromUrl', () => {
  it('loads the run-down fair unless the URL asks for today', () => {
    expect(startFromUrl('')).toBe('rundown');
    expect(startFromUrl('?start=other')).toBe('rundown');
    expect(startFromUrl('?start=today')).toBe('today');
  });
});

describe('parseSeed', () => {
  it('accepts whole numbers', () => {
    expect(parseSeed(' 42 ')).toBe(42);
    expect(parseSeed('0')).toBe(0);
    expect(parseSeed('2147483647')).toBe(2147483647);
  });
  it('rejects anything the simulation would not keep apart', () => {
    for (const text of ['', '1.5', '-3', 'corn', '1e3', '2147483648']) expect(parseSeed(text)).toBeNull();
  });
});

describe('the choices on the page', () => {
  it('offers every manager the simulation has and starts on balanced', () => {
    expect(Object.keys(MANAGERS).sort()).toEqual(Object.keys(BOTS).sort());
    expect(DEFAULT_SETTINGS.manager).toBe('balanced');
  });
  it('shows the recommended fair name', () => {
    expect(fairName([{ name: 'A', recommended: false }, { name: 'B', recommended: true }])).toBe('B');
  });
  it('fails when no fair name is recommended', () => {
    expect(() => fairName([{ name: 'A', recommended: false }])).toThrow();
  });
});
