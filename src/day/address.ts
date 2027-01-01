import { TUNABLES as T } from '@sim/tunables.ts';
import { DEFAULT_SETTINGS, inspectionFromUrl, levelFromUrl, levelSetting, managerFromUrl, parseSeed, planFromUrl, settingsQuery, startFromUrl } from '../settings.ts';
import type { Settings } from '../settings.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';
import type { KeptOrder } from './faults.ts';
import type { Order } from './orders.ts';
import { PLAN, heavyWeights } from '../plan/plan.ts';
import { tabKeeper } from '../keeper.ts';
import { DAY } from './settings.ts';

/** What the page's address asks of a day: `seed` and `start` as the season page has them, `day` from 1 to 12, `clock` on the 24 hour clock, where the day is held, `level` for easy or hard, `manager` for anyone but the usual one, `inspection` for the ride inspection, `plan` for what the player set before opening and `fix` for every order given on the grounds, which began with those about the list of opening week. */
export interface DayAddress { settings: Settings; day: number; hour: number | null; orders?: KeptOrder[] }

/** Reads the day from the page's address. Anything that makes no sense is left as the page opens. */
export function readDay(query: string): DayAddress {
  const q = new URLSearchParams(query), day = Number(q.get('day') ?? 1), clock = Number(q.get('clock') ?? NaN) - FIRST_HOUR, orders = readOrders(q.get('fix') ?? ''), plan = planFromUrl(query);
  return {
    settings: { ...DEFAULT_SETTINGS, start: startFromUrl(query), seed: parseSeed(q.get('seed') ?? '') ?? DEFAULT_SETTINGS.seed, ...levelSetting(levelFromUrl(query)), manager: managerFromUrl(query), ...(inspectionFromUrl(query) ? { inspection: true } : {}), ...(plan ? { plan } : {}) },
    day: Number.isInteger(day) && day >= 1 && day <= 12 ? day - 1 : 0,
    hour: clock >= 0 && clock <= FAIR_HOURS ? clock : null,
    ...(orders.length > 0 ? { orders } : {}),
  };
}

/** Whether the hour panel opens by itself on a morning when something was found, or stays closed. */
export type NewsSetting = 'opens' | 'closed';

/** The choice that a word names, or null when it names none. */
const asNews = (said: string | null): NewsSetting | null => (said === 'opens' || said === 'closed' ? said : null);

/**
 * The choice for the news of the night: what the page's address asks for, or else what the player chose on an earlier visit (`kept`). The panel opens by
 * itself unless one of them says otherwise.
 */
export const newsAsked = (query: string, kept: string | null = null): NewsSetting => asNews(new URLSearchParams(query).get('news')) ?? asNews(kept) ?? 'opens';

/** The address that opens one day of a season on the grounds page. `day` counts from 0 as the simulation does; the address counts from 1 as people do. `orders` are those given so far. */
export function dayAddress(settings: Settings, day: number, orders: readonly KeptOrder[] = []): string {
  const { seed, start, ...more } = settingsQuery(settings);
  return `./grounds.html?${new URLSearchParams({ seed: seed!, start: start!, day: String(day + 1), ...more, ...(orders.length > 0 ? { fix: writeOrders(orders) } : {}) })}`;
}

/** A page's address brought up to date with the day: the day, the inspection, the orders and, when given, the hours played, so that a reload goes on from there. Whatever else it asks for stays, but for the time of another day. */
export function followDay(query: string, settings: Settings, day: number, orders: readonly KeptOrder[], hour: number | null = null): string {
  const q = new URLSearchParams(query), set = (key: string, value: string | null): void => { if (value) q.set(key, value); else q.delete(key); };
  if (readDay(query).day !== day) q.delete('clock');
  if (hour !== null) set('clock', hour > 0 ? String(FIRST_HOUR + hour) : null);
  set('day', String(day + 1));
  set('inspection', settings.inspection ? '1' : null);
  set('fix', writeOrders(orders));
  return `?${q}`;
}

/** Keeps the address of the tab's season, for the way back through its history. */
export const seasonKeeper = tabKeeper('state-fair-tycoon.season');

/** Writes a query into the page's own address, with no step in the history. A frame that forbids it only loses the way to open the same page again. */
export function keepAddress(query: string): void { seasonKeeper.write(query); try { history.replaceState(null, '', query); } catch (error) { console.warn(error); } }

/** The address of the season page with the settings of a day's season and the orders given in it. */
export const seasonAddress = (settings: Settings, orders: readonly KeptOrder[] = []): string => `./index.html?${new URLSearchParams({ ...settingsQuery(settings), ...(orders.length > 0 ? { fix: writeOrders(orders) } : {}) })}`;

// The planning page's button to run the season puts this in the address, and the season page takes it off as it arrives.
const RUN = 'run';

/** The address of the season page that also runs the season on arrival, for the planning page's button. */
export const runAddress = (settings: Settings, orders: readonly KeptOrder[] = []): string => `${seasonAddress(settings, orders)}&${RUN}=1`;

/** Whether the page's address asks to run the season on arrival. Only the planning page's button does. */
export const runAsked = (query: string): boolean => new URLSearchParams(query).get(RUN) === '1';

/** A page's address without the wish to run, so that a reload or a saved address waits for the player. */
export function withoutRun(query: string): string { const q = new URLSearchParams(query); q.delete(RUN); return `?${q}`; }

// The season page's link to a food stand puts its number in the address of the grounds page, and that to a game stall the stall's id. The page takes either off again as it arrives.
const STAND = 'stand', STALL = 'stall';

/** An address of the grounds page that also opens the books of one food stand, by its number in the fair. */
export const openingStand = (address: string, id: number): string => `${address}&${STAND}=${id}`;

/** The number of the food stand that the page's address asks to open, or null when it names none. Whether the fair has such a stand is for the page to see. */
export function standAsked(query: string): number | null {
  const said = new URLSearchParams(query).get(STAND) ?? '', id = /^(0|[1-9]\d*)$/.test(said) ? Number(said) : NaN;
  return Number.isSafeInteger(id) ? id : null;
}

/** An address of the grounds page that also opens the books of one game stall, by its id. */
export const openingStall = (address: string, id: string): string => `${address}&${STALL}=${id}`;

/** The id of the game stall that the page's address asks to open, or null when it names none. Whether the fair has such a stall is for the page to see. */
export function stallAsked(query: string): string | null { const said = new URLSearchParams(query).get(STALL) ?? ''; return /^[a-z]+(-[a-z]+)*-[1-9]\d?$/.test(said) ? said : null; }

/** A page's address without the stand or the game stall to open, so that a reload or a saved address does not bring back what the player has put away. One that asks for none stays as it is, letter for letter. */
export function withoutStand(query: string): string { const q = new URLSearchParams(query); if (!q.has(STAND) && !q.has(STALL)) return query; q.delete(STAND); q.delete(STALL); return `?${q}`; }

/** The address of the planning page with the settings of a season and the orders given in it. */
export const planAddress = (settings: Settings, orders: readonly KeptOrder[] = []): string => seasonAddress(settings, orders).replace('./index.html', './plan.html');

// An order is written as its day from 1, the hour it was carried out on the 24 hour clock, a letter for what it does, and the little that letter needs.
//   s, n, c and a place   send a crew now, put next in line, pay the call-in bonus: 111s2 is the second thing on the list at 11:00 on day one. The place is
//                         counted among the things that have turned up, so the address tells no more than the list does. o and x book overtime or not.
//   p zone number         officers: 112p314 is 14 in the third zone        l station number   chairlift crew: 113l23 is 3 at the second station
//   m from to number      staff between the departments g, r and c         b number           bus lots running
//   k zone, z zone        a cool room opened, a zone closed                e hour             the grounds close at that hour of the 24 hour clock
const LETTERS = { s: 'now', n: 'next', c: 'callIn' } as const;
const DEPARTMENTS = { g: 'gate', r: 'maintenance', c: 'sanitation' } as const;
const keyFor = <K extends string>(table: Record<K, string>, value: string): K => (Object.keys(table) as K[]).find((k) => table[k] === value)!;
/**
 * The most lots and officers in a zone that an address can ask for, as many as the panel lets a player set. The panel stops at its own number of officers, or at
 * those who stand there already. That can be more: officers added on the quietest night stay on top of the plan of the busiest one.
 */
const MOST = { lots: DAY.steps.lots, officers: DAY.steps.officers + Math.ceil(PLAN.security.night.most * (Math.max(...heavyWeights()) - Math.min(...heavyWeights()))) };

function writeOrder(o: Order): string {
  switch (o.kind) {
    case 'overtime': return o.on ? 'o' : 'x';
    case 'fix': return `${keyFor(LETTERS, o.how)}${o.place + 1}`;
    case 'officers': return `p${o.zone + 1}${o.to}`;
    case 'staff': return `m${keyFor(DEPARTMENTS, o.from)}${keyFor(DEPARTMENTS, o.to)}${o.people}`;
    case 'lots': return `b${o.to}`;
    case 'cool': return `k${o.zone + 1}`;
    case 'closeZone': return `z${o.zone + 1}`;
    case 'closeGrounds': return `e${FIRST_HOUR + o.hour}`;
    case 'crew': return `l${o.station + 1}${o.to}`;
  }
}

/** Reads what stands behind the day and the hour. Null for anything the panels could not have ordered. */
function readOrder(text: string, day: number, hour: number): Order | null {
  const letter = text[0]!, rest = text.slice(1), number = (from: number): number => (/^(0|[1-9]\d{0,2})$/.test(rest.slice(from)) ? Number(rest.slice(from)) : NaN), n = number(0);
  // The overtime and the call-in bonus of opening week are done with after the first weekend. Damage found overnight can be on the list on any day.
  if ('ox'.includes(letter)) return rest === '' && day < T.shakedown.monday ? { kind: 'overtime', on: letter === 'o' } : null;
  if (letter in LETTERS) return n >= 1 && n <= 99 && (letter !== 'c' || day < T.shakedown.monday) ? { kind: 'fix', how: LETTERS[letter as keyof typeof LETTERS], place: n - 1 } : null;
  const first = Number(rest[0]) - 1, second = number(1), zone = first >= 0 && first < T.zones.names.length;
  switch (letter) {
    case 'p': return zone && second <= MOST.officers ? { kind: 'officers', zone: first, to: second } : null;
    case 'm': {
      const from = DEPARTMENTS[rest[0] as 'g'], to = DEPARTMENTS[rest[1] as 'g'], people = number(2);
      return from && to && from !== to && people > 0 ? { kind: 'staff', from, to, people } : null;
    }
    case 'b': return n <= MOST.lots ? { kind: 'lots', to: n } : null;
    case 'k': case 'z': return zone && rest.length === 1 ? { kind: letter === 'k' ? 'cool' : 'closeZone', zone: first } : null;
    case 'e': return n - FIRST_HOUR >= hour && n - FIRST_HOUR < FAIR_HOURS ? { kind: 'closeGrounds', hour: n - FIRST_HOUR } : null;
    case 'l': return first >= 0 && first < T.chairlift.stations.length && second <= T.chairlift.fullCrew ? { kind: 'crew', station: first, to: second } : null;
    default: return null;
  }
}

/** Writes the orders for the page's address, a few letters each. */
export const writeOrders = (orders: readonly KeptOrder[]): string => orders.map(({ day, hour, order }) => `${day + 1}${String(FIRST_HOUR + hour).padStart(2, '0')}${writeOrder(order)}`).join('.');

/** Reads the orders back from the address. One that makes no sense is left out. */
export function readOrders(text: string): KeptOrder[] {
  return text.split('.').flatMap((part): KeptOrder[] => {
    const [, d, clock, said] = /^([1-9]|1[0-2])(\d\d)([a-z]\w*)$/.exec(part) ?? [], day = Number(d) - 1, hour = Number(clock) - FIRST_HOUR;
    if (!said || !(hour >= 0 && hour < FAIR_HOURS)) return [];
    const order = readOrder(said, day, hour);
    return order ? [{ day, hour, order }] : [];
  });
}
