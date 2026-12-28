import { DEFAULT_SETTINGS, parseSeed, startFromUrl } from '../settings.ts';
import type { Settings } from '../settings.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';

/** What the page's address asks of a day: `seed` and `start` as the season page has them, `day` from 1 to 12, and `clock` on the 24 hour clock, where the day is held. */
export interface DayAddress { settings: Settings; day: number; hour: number | null }

/** Reads the day from the page's address. Anything that makes no sense is left as the page opens. */
export function readDay(query: string): DayAddress {
  const q = new URLSearchParams(query), day = Number(q.get('day') ?? 1), clock = Number(q.get('clock') ?? NaN) - FIRST_HOUR;
  return {
    settings: { ...DEFAULT_SETTINGS, start: startFromUrl(query), seed: parseSeed(q.get('seed') ?? '') ?? DEFAULT_SETTINGS.seed },
    day: Number.isInteger(day) && day >= 1 && day <= 12 ? day - 1 : 0,
    hour: clock >= 0 && clock <= FAIR_HOURS ? clock : null,
  };
}

/** The address that opens one day of a season on the grounds page. `day` counts from 0 as the simulation does; the address counts from 1 as people do. The manager is left out: the grounds page plays the day by hand. */
export function dayAddress(settings: Settings, day: number): string {
  return `./grounds.html?${new URLSearchParams({ seed: String(settings.seed), start: settings.start, day: String(day + 1) })}`;
}
