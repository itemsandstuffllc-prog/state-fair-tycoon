import { ACTS } from '@sim/data/acts.ts';
import type { Booking, ConcertTier } from '@sim/core/types.ts';
import { STAGE_LABELS as S, actPriceLine, actText, billWhose, concertNotes, dayText, floatText, nightLines, paradeLines, paradeTimeText, sizeText, ticketText, worthOfBill } from '../labels.ts';
import { actName } from '../act-names.ts';
import { el } from '../page.ts';
import type { ManagerId } from '../settings.ts';
import { DARK, MOST_FLOATS, PARADE_TIMES, billLike, stepTicket, topTicket, withNight } from './bill.ts';
import type { Bill, Parade } from './bill.ts';
import { SCHEDULE, withDay } from './schedule.ts';
import type { FullCalendar } from './schedule.ts';
import type { Evenings, StageSeason } from './stage.ts';
import { lineRows } from './vendors.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const button = (pressed: () => void, ...inside: (Node | string)[]): HTMLButtonElement => { const b = el('button', { type: 'button' }, ...inside); b.addEventListener('click', pressed); return b; };
const press = (b: HTMLElement, on: boolean): void => { b.setAttribute('aria-pressed', String(on)); };
const list = (id: string, lines: readonly string[]): void => { get(id).replaceChildren(...lines.map((line) => el('li', {}, line))); };

/** What the page hands to the concerts. */
export interface ConcertHost {
  manager: ManagerId;
  /** The manager's own sizes, night for night. */
  concerts: readonly ConcertTier[];
  /** Sets the bill, or goes back to the manager's concerts without one. */
  set(bill: Bill | undefined): void;
  /** What guests think the gate is worth with the calendar as it is, and with the manager's. */
  worth(): { mine: number; theirs: number };
  /** What tells about a single night, with the rest of the plan as it stands. */
  evenings(): Evenings;
}

/** The concerts on the Calendar tab. */
export interface ConcertPart {
  /** Shows a calendar's bill, or the manager's sizes. What an open night comes to is worked out in `figures`. */
  show(calendar: FullCalendar): void;
  /** Marks the figures of the open night as being worked out. */
  busy(): void;
  /** Works out the figures of the open night and of every act on it, letting the page answer in between. */
  figures(pause: () => Promise<void>, signal: AbortSignal): Promise<void>;
  /** Shows what each of the manager's nights sells. */
  sales(season: StageSeason): void;
}

/** Builds the concerts in their card. `again` is asked for when another night is opened, whose figures are not there yet. */
export function concertPart({ manager, concerts, set, worth, evenings }: ConcertHost, again: () => void): ConcertPart {
  let bill: Bill | undefined, picked: number | null = null;
  const nights = DARK.map((_, day) => {
    const act = el('span', {}), more = el('small', {}), b = button(() => { if (!bill) return; picked = picked === day ? null : day; showPicked(); if (picked !== null) again(); }, el('strong', {}, dayText(day).short), act, more);
    return { b, act, more };
  });
  get('bill-nights').append(...nights.map(({ b }) => b));
  const book = (booking: Booking | null): void => { if (bill && picked !== null) set(withNight(bill, picked, booking)); };
  const acts = ACTS.map(({ id, price }) => {
    const { name, level, audience, booking } = actText(id), sells = el('small', {}), comes = el('small', {});
    return { id, sells, comes, b: button(() => { if (picked !== null && bill?.[picked]?.act !== id) book({ act: id, price }); }, el('b', {}, name), el('span', { class: 'cost' }, booking), el('small', {}, `${level}. ${audience}`), sells, comes) };
  });
  get('bill-acts').append(...acts.map(({ b }) => b));
  const step = (way: -1 | 1): HTMLButtonElement => {
    const b = button(() => { const now = picked === null ? null : bill?.[picked]; if (now) { const price = stepTicket(now.act, now.price, way); if (price !== now.price) book({ ...now, price }); } }, way < 0 ? '\u2212' : '+');
    b.setAttribute('aria-label', way < 0 ? S.less : S.more);
    return b;
  };
  const less = step(-1), more = step(1), price = el('output', { 'aria-label': S.priceSpoken });
  get('bill-price').append(el('h4', {}, S.price), el('div', { class: 'hand' }, less, price, more));
  for (const [id, text] of [['bill-title', S.concerts], ['bill-note', S.concertsNote], ['bill-start', S.start], ['bill-start-note', S.startNote], ['bill-back', S.back], ['bill-dark', S.dark], ['bill-acts-title', S.acts], ['bill-acts-note', S.actsNote], ['bill-figures-note', S.figures]] as const) get(id).textContent = text;
  list('bill-notes', concertNotes());
  get('bill-start').addEventListener('click', () => { if (!bill) set(billLike(concerts)); });
  get('bill-back').addEventListener('click', () => { if (bill) { picked = null; set(undefined); } });
  get('bill-dark').addEventListener('click', () => { if (picked !== null && bill?.[picked]) book(null); });

  function showPicked(): void {
    const now = picked === null ? null : bill?.[picked] ?? null, open = bill !== undefined && picked !== null;
    nights.forEach(({ b }, day) => { b.setAttribute('aria-expanded', String(bill !== undefined && day === picked)); });
    get('bill-edit').hidden = !open;
    if (!open) return;
    get('bill-day').textContent = dayText(picked!).long;
    get('bill-act').textContent = now ? actName(now.act) : S.dark;
    get('bill-price').hidden = now === null;
    get('bill-figures').hidden = now === null;
    get('bill-figures-note').hidden = now === null;
    get('bill-line').textContent = now ? actPriceLine(now) : '';
    if (now) { price.textContent = ticketText(now.price); less.setAttribute('aria-disabled', String(now.price <= 0)); more.setAttribute('aria-disabled', String(now.price >= topTicket(now.act))); }
    press(get('bill-dark'), now === null);
    for (const { id, b } of acts) press(b, now?.act === id);
  }

  return {
    show(calendar) {
      bill = calendar.bill;
      get('bill-whose').textContent = billWhose(bill, concerts, manager);
      get('bill-whose').classList.toggle('own', bill !== undefined);
      get('bill-start').hidden = bill !== undefined;
      get('bill-start-note').textContent = bill ? S.pick : S.startNote;
      get('bill-back').hidden = bill === undefined;
      nights.forEach(({ b, act, more: under }, day) => {
        const now = bill?.[day], size = sizeText(bill ? 'none' : concerts[day]!);
        act.textContent = now ? actName(now.act) : size.name;
        under.textContent = now ? ticketText(now.price) : bill ? '' : size.price;
        b.setAttribute('aria-disabled', String(!bill));
      });
      const { mine, theirs } = worth();
      get('bill-worth').textContent = bill ? worthOfBill(mine, theirs) : '';
      showPicked();
    },
    busy() { for (const id of ['bill-figures', 'bill-acts']) get(id).setAttribute('aria-busy', 'true'); },
    async figures(pause, signal) {
      const day = picked, now = bill;
      if (day !== null && now) {
        const at = evenings(), booking = now[day];
        if (booking) get('bill-figures').replaceChildren(...lineRows(nightLines(booking, at(day, booking, now))));
        get('bill-figures').setAttribute('aria-busy', 'false');
        for (const { id, sells, comes } of acts) {
          await pause();
          signal.throwIfAborted();
          const said = actText(id, at(day, { act: id, price: ACTS.find((act) => act.id === id)!.price }, now));
          sells.textContent = said.sells; comes.textContent = said.comes;
        }
      }
      for (const id of ['bill-figures', 'bill-acts']) get(id).setAttribute('aria-busy', 'false');
    },
    sales({ days }) { if (!bill) nights.forEach(({ more: under }, day) => { const { price: text } = sizeText(concerts[day]!), sold = days[day]!.tickets; under.textContent = text && sold > 0 ? `${text}. ${S.sells(sold)}` : text; }); },
  };
}

/** The parade on the Calendar tab: none or a time of day, and then its days and its floats. `set` is given no parade when the last day is taken away. */
export function paradePart(set: (parade: Parade | undefined) => void): (calendar: FullCalendar) => void {
  let now: Parade | undefined;
  const { days: first, floats: most } = SCHEDULE.first.parade, change = (more: Partial<Parade>): void => { if (now) { const next = { ...now, ...more }; set(next.days.length === 0 ? undefined : next); } };
  const times = [{ time: null, b: button(() => { if (now) set(undefined); }, S.none, el('small', {}, S.noneNote)) }, ...PARADE_TIMES.map((time) => {
    const { name, at } = paradeTimeText(time);
    return { time, b: button(() => { if (now?.time !== time) set({ time, days: now?.days ?? first, floats: now?.floats ?? most }); }, name, el('small', {}, at)) };
  })];
  get('parade-times').append(...times.map(({ b }) => b));
  const days = DARK.map((_, day) => { const said = el('span', {}), b = button(() => { if (now) change({ days: withDay(now.days, day) }); }, dayText(day).short, said); return { b, said }; });
  get('parade-days').append(...days.map(({ b }) => b));
  const step = (way: -1 | 1): HTMLButtonElement => { const b = button(() => { if (now) { const floats = Math.min(MOST_FLOATS, Math.max(0, now.floats + way)); if (floats !== now.floats) change({ floats }); } }, way < 0 ? '\u2212' : '+'); b.setAttribute('aria-label', way < 0 ? S.fewer : S.another); return b; };
  const less = step(-1), more = step(1), count = el('output', { 'aria-label': S.floatsSpoken }), sum = el('small', {});
  get('parade-floats').append(el('div', {}, el('h3', {}, S.floats), sum), el('div', { class: 'hand' }, less, count, more));
  for (const [id, text] of [['parade-title', S.parade], ['parade-days-title', S.days]] as const) get(id).textContent = text;
  list('parade-lines', paradeLines());
  return ({ parade }) => {
    now = parade;
    for (const { time, b } of times) press(b, (parade?.time ?? null) === time);
    list('parade-does', PARADE_TIMES.filter((time) => !parade || parade.time === time).map((time) => { const { name, at, text } = paradeTimeText(time); return `${name}, ${at}: ${text}`; }));
    get('parade-set').hidden = parade === undefined;
    if (!parade) return;
    days.forEach(({ b, said }, day) => { const on = parade.days.includes(day); press(b, on); said.textContent = on ? S.on : S.off; });
    count.textContent = String(parade.floats);
    sum.textContent = floatText(parade);
    less.setAttribute('aria-disabled', String(parade.floats <= 0));
    more.setAttribute('aria-disabled', String(parade.floats >= MOST_FLOATS));
  };
}
