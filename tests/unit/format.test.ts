import { describe, expect, it } from 'vitest';
import { formatCount, formatDay, formatHour, formatMoney, formatPercent, formatPoints, formatTime } from '../../src/format.ts';

describe('formatMoney', () => {
  it('rounds to whole dollars and groups thousands', () => {
    expect(formatMoney(1234567.4)).toBe('$1,234,567');
    expect(formatMoney(999.5)).toBe('$1,000');
  });
  it('puts the minus sign before the dollar sign', () => {
    expect(formatMoney(-1234.6)).toBe('-$1,235');
  });
  it('shows zero without a sign, even when a small loss rounds to it', () => {
    expect(formatMoney(0)).toBe('$0');
    expect(formatMoney(-0.4)).toBe('$0');
  });
});

describe('formatCount', () => {
  it('rounds to a whole number and groups thousands', () => {
    expect(formatCount(62210.5)).toBe('62,211');
    expect(formatCount(-0.2)).toBe('0');
  });
});

describe('formatPercent', () => {
  it('turns a share into a whole percentage', () => {
    expect(formatPercent(0.8)).toBe('80%');
    expect(formatPercent(1.004)).toBe('100%');
  });
  it('keeps the decimals it is asked for', () => {
    expect(formatPercent(0.8234, 1)).toBe('82.3%');
  });
});

describe('formatPoints', () => {
  it('always shows the sign and one decimal', () => {
    expect(formatPoints(3.25)).toBe('+3.3');
    expect(formatPoints(-2)).toBe('-2.0');
  });
  it('shows no sign on a value that rounds to zero', () => {
    expect(formatPoints(-0.04)).toBe('0.0');
  });
});

describe('formatDay', () => {
  it('counts days from one and names the weekday', () => {
    expect(formatDay(0, 2)).toBe('Day 1, Wed');
    expect(formatDay(11, 6)).toBe('Day 12, Sun');
  });
});

describe('formatHour', () => {
  it('uses the twelve hour clock', () => {
    expect(formatHour(9)).toBe('9 AM');
    expect(formatHour(12)).toBe('12 PM');
    expect(formatHour(22)).toBe('10 PM');
    expect(formatHour(24)).toBe('12 AM');
  });
});

describe('formatTime', () => {
  it('gives minutes, down to a step', () => {
    expect([9, 12, 15.5, 23].map((h) => formatTime(h))).toEqual(['9:00 AM', '12:00 PM', '3:30 PM', '11:00 PM']);
    expect(formatTime(14 + 59 / 60, 5)).toBe('2:55 PM');
    expect(formatTime(10 + 1 / 3, 10)).toBe('10:20 AM');
  });
});
