import { describe, expect, it } from 'vitest';
import { GAME_RULES } from '@sim/core/balance.ts';
import type { SeasonResult } from '@sim/core/types.ts';
import { openingLine } from '../../src/day-report.ts';
import { inspectionText, ruleLine } from '../../src/labels.ts';
import { openFair, playSeason, inspectionPriceFor } from '../../src/season-run.ts';
import { DEFAULT_SETTINGS, inspectionFromUrl, settingsQuery } from '../../src/settings.ts';

const RULES = [...new Set([...GAME_RULES, 'shakedown' as const])];
type Week = NonNullable<SeasonResult['shakedown']>;
const fault = (day: number, change: Partial<Week['faults'][number]> = {}): Week['faults'][number] => ({ id: 0, kind: 'water', where: 0, dept: 'gate', day: 0, hour: 1, work: 0, shown: true, known: false, started: true, fixed: { day, hour: 3 }, from: null, cost: 0, lately: 0, ...change });
const week = (faults: Week['faults'], clean: boolean, paid = 1_234): Week => ({ faults, clean, openFriday: 0, spent: { overtime: 0, callIn: 0, walk: 0, inspection: 0, cover: paid, portables: 0 } });

describe('the season page\'s line on opening week', () => {
  it('counts what turned up and what was fixed, with the cost and the result', () => {
    expect(openingLine(week([fault(0), fault(1), fault(5)], false))).toBe('Opening week: 3 things turned up, and 2 of them were dealt with before Friday. The list was not clear on Friday. Repairs, stand-ins and checks cost $1,234.');
    expect(openingLine(week([fault(0), fault(1)], true))).toBe('Opening week: 2 things turned up, and all of them were dealt with before Friday. The list was clear on Friday. Repairs, stand-ins and checks cost $1,234.');
    expect(openingLine(week([fault(0)], true))).toBe('Opening week: 1 thing turned up, and it was dealt with before Friday. The list was clear on Friday. Repairs, stand-ins and checks cost $1,234.');
    expect(openingLine(week([fault(5)], false))).toContain('1 thing turned up, and it was not dealt with before Friday.');
    expect(openingLine(week([fault(5), fault(5)], false))).toContain('2 things turned up, and none of them was dealt with before Friday.');
    expect(openingLine(week([], true, 0))).toBe('Opening week: nothing turned up. The list was clear on Friday. Repairs, stand-ins and checks cost $0.');
  });
  it('leaves out what nobody ever met', () => { expect(openingLine(week([fault(0), fault(5, { shown: false })], false))).toContain('1 thing turned up'); });
  it('fits the season that was played', async () => {
    for (const start of ['rundown', 'today'] as const) {
      const { season } = await playSeason({ ...DEFAULT_SETTINGS, start }, {}, RULES), s = season.shakedown!;
      expect(openingLine(s)).toContain(`${s.faults.filter((f) => f.shown || f.known).length} things turned up`);
      expect(openingLine(s)).toContain(`$${Math.round(season.costs.shakedown!).toLocaleString('en-US')}.`);
    }
  });
});

describe('the ride inspection in the settings', () => {
  it('is in the address only when it is booked', () => {
    expect(settingsQuery(DEFAULT_SETTINGS)).toEqual({ seed: '1', start: 'rundown' });
    expect(settingsQuery({ ...DEFAULT_SETTINGS, inspection: true })).toEqual({ seed: '1', start: 'rundown', inspection: '1' });
    expect(['', '?inspection=1', '?inspection=yes', '?inspection=0'].map(inspectionFromUrl)).toEqual([false, true, false, false]);
  });
  it('has the price for the rides of each fair, and is what the season then pays', async () => {
    for (const start of ['rundown', 'today'] as const) {
      const settings = { ...DEFAULT_SETTINGS, start, inspection: true }, price = inspectionPriceFor(settings, RULES)!, { season } = await playSeason(settings, {}, RULES);
      expect(season.shakedown!.spent.inspection).toBe(price);
      expect(inspectionText(price).price).toBe(`$${price.toLocaleString('en-US')} for this fair's ${openFair(settings, RULES).rides.length} rides, $150 each.`);
    }
    expect(inspectionPriceFor(DEFAULT_SETTINGS, [])).toBeNull();
  });
});

describe('the house rules line', () => {
  it('names the opening Wednesday in plain words', () => { expect(ruleLine(openFair(DEFAULT_SETTINGS, RULES).balance)).toMatch(/, opening Wednesday is a small day with things to fix, overcharging keeps guests away, too few night officers can mean theft and damage after closing(, |\.$)/); });
});
