import { DEFAULT_SETTINGS, inspectionFromUrl, parseSeed, settingsQuery, startFromUrl } from '../settings.ts';
import type { Settings } from '../settings.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';
import type { FaultOrder, KeptOrder } from './faults.ts';

/** What the page's address asks of a day: `seed` and `start` as the season page has them, `day` from 1 to 12, `clock` on the 24 hour clock, where the day is held, `inspection` for the ride inspection and `fix` for the orders about the list of opening week. */
export interface DayAddress { settings: Settings; day: number; hour: number | null; orders?: KeptOrder[] }

/** Reads the day from the page's address. Anything that makes no sense is left as the page opens. */
export function readDay(query: string): DayAddress {
  const q = new URLSearchParams(query), day = Number(q.get('day') ?? 1), clock = Number(q.get('clock') ?? NaN) - FIRST_HOUR, orders = readOrders(q.get('fix') ?? '');
  return {
    settings: { ...DEFAULT_SETTINGS, start: startFromUrl(query), seed: parseSeed(q.get('seed') ?? '') ?? DEFAULT_SETTINGS.seed, ...(inspectionFromUrl(query) ? { inspection: true } : {}) },
    day: Number.isInteger(day) && day >= 1 && day <= 12 ? day - 1 : 0,
    hour: clock >= 0 && clock <= FAIR_HOURS ? clock : null,
    ...(orders.length > 0 ? { orders } : {}),
  };
}

/** The address that opens one day of a season on the grounds page. `day` counts from 0 as the simulation does; the address counts from 1 as people do. The manager is left out: the grounds page plays the day by hand. `orders` are those given about the list so far. */
export function dayAddress(settings: Settings, day: number, orders: readonly KeptOrder[] = []): string {
  const { seed, start, ...more } = settingsQuery(settings);
  return `./grounds.html?${new URLSearchParams({ seed: seed!, start: start!, day: String(day + 1), ...more, ...(orders.length > 0 ? { fix: writeOrders(orders) } : {}) })}`;
}

/** A page's address brought up to date with the day: the day, the inspection and the orders about the list. Whatever else it asks for stays, but for the time of another day. */
export function followDay(query: string, settings: Settings, day: number, orders: readonly KeptOrder[]): string {
  const q = new URLSearchParams(query), set = (key: string, value: string | null): void => { if (value) q.set(key, value); else q.delete(key); };
  if (readDay(query).day !== day) q.delete('clock');
  set('day', String(day + 1));
  set('inspection', settings.inspection ? '1' : null);
  set('fix', writeOrders(orders));
  return `?${q}`;
}

/** Writes a query into the page's own address, with no step in the history. A frame that forbids it only loses the way to open the same page again. */
export function keepAddress(query: string): void { try { history.replaceState(null, '', query); } catch (error) { console.warn(error); } }

/** The address of the season page with the settings of a day's season. */
export const seasonAddress = (settings: Settings): string => `./index.html?${new URLSearchParams(settingsQuery(settings))}`;

// An order is written as its day from 1, its hour on the 24 hour clock, a letter for what it does and the place on the list from 1: 111s2 sends a crew to
// the second thing at 11:00 on day one. The place is counted among the things that have turned up, so the address tells no more than the list does.
const LETTERS = { s: 'now', n: 'next', c: 'callIn' } as const;

/** Writes the orders about the list for the page's address, a few letters each. */
export function writeOrders(orders: readonly KeptOrder[]): string {
  const letter = (how: string): string => Object.entries(LETTERS).find(([, h]) => h === how)![0];
  return orders.map(({ day, hour, order: o }) => `${day + 1}${String(FIRST_HOUR + hour).padStart(2, '0')}${o.kind === 'overtime' ? (o.on ? 'o' : 'x') : `${letter(o.how)}${o.place + 1}`}`).join('.');
}

/** Reads the orders back from the address. One that makes no sense is left out. */
export function readOrders(text: string): KeptOrder[] {
  return text.split('.').flatMap((part): KeptOrder[] => {
    const [, day, clock, how, place] = /^([1-5])(\d\d)(?:([snc])([1-9]\d?)|[ox])$/.exec(part) ?? [], hour = Number(clock) - FIRST_HOUR;
    if (!(hour >= 0 && hour < FAIR_HOURS)) return [];
    const order: FaultOrder = how ? { kind: 'fix', how: LETTERS[how as keyof typeof LETTERS], place: Number(place) - 1 } : { kind: 'overtime', on: part.endsWith('o') };
    return [{ day: Number(day) - 1, hour, order }];
  });
}
