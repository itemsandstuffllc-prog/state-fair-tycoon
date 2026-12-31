import type { DayContext } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatDay, formatMoney } from '../format.ts';
import { GRADE_LABELS, listed, rateText } from '../labels.ts';
import { el } from '../page.ts';
import { inHour } from './clock.ts';
import type { DayController } from './controller.ts';
import { DAY } from './settings.ts';
import data from './stands.json';
import { easeMoney } from './stands.ts';
import type { StandBook, StandCause, StandNow, StandSums } from './stands.ts';

const W = data.labels;
/** The name of the panel and of its button. */
export const STANDS_TITLE = W.title;

/** The ways to order the list. */
export type StandOrder = keyof typeof data.orders;
type Days = readonly Pick<DayContext, 'day' | 'dow'>[];

const fill = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
/** Which of the simulation's four bands a mood is in, from 0 for a stand that is ready to leave. */
const bandOf = (mood: number): number => T.mood.bands.filter((edge) => mood >= edge).length;
/** Of a hundred stands, how many leave in the winter whatever the fair does. */
const ALWAYS = 100 * T.vendors.baseAttrition;

/** A mood as a word and a number. The words follow the simulation's own bands. */
export const moodText = (mood: number): string => `${data.moods[bandOf(mood)]!}, ${formatCount(mood)} of 100`;

/** Whether a stand looks like coming back. The simulation's mood is that very chance. */
export const backText = (mood: number): string => `${data.back[bandOf(mood)]!}, ${fill(W.in100, { count: formatCount(mood) })}`;

/** What weighs on a stand, in a few words. */
export const causeText = (cause: StandCause['cause'], { usual, category, found }: StandNow, days: Days): string =>
  fill(data.causes[cause], { usual: rateText(usual), category: data.categories[category]!, days: listed(found.map((d) => formatDay(d, days[d]!.dow))) });

/** What the player can do about it, or null where the game offers nothing. `checks` are the stands that are shut after a health check. */
export const hintText = (cause: StandCause['cause'], checks: number): string | null => (cause === 'longLines' && checks === 0 ? null : (data.hints as Partial<Record<StandCause['cause'], string>>)[cause] ?? null);

/** What there is to say beside the causes: that there are none, or that they do not make up all that is missing. The rest is the simulation's comparison of the stand's take-home with its needs. Null when the causes cover it. */
export function restText({ mood, causes }: StandNow): string | null {
  const left = 100 - mood! - ALWAYS - causes.reduce((sum, c) => sum + c.points, 0);
  if (left >= 1) return causes.length > 0 ? W.rest : W.books;
  return causes.length > 0 ? null : fill(W.nothing, { always: formatCount(ALWAYS) });
}

/** The stands in the order the player has picked. Those that are level stay in the order of their names. */
export function orderStands(stands: readonly StandNow[], order: StandOrder): StandNow[] {
  const named = [...stands].sort((a, b) => a.food.localeCompare(b.food) || a.name.localeCompare(b.name, 'en', { numeric: true }));
  return order === 'mood' ? named.sort((a, b) => (a.mood ?? 0) - (b.mood ?? 0)) : order === 'sales' ? named.sort((a, b) => b.today.sales - a.today.sales) : named;
}

/** The panel of the food stands: a list of all of them, and what is known of the one that is picked. It holds no rules. */
export class StandPanel {
  readonly body = el('div', { class: 'scroll' });
  private readonly day: DayController;
  private readonly rows = el('ul', { class: 'stands' });
  private readonly order = el('select', { 'aria-label': W.order }, ...Object.entries(data.orders).map(([value, text]) => el('option', { value }, text)));
  private readonly note = el('p', { class: 'soft' });
  private readonly list = el('div', {}, this.note, this.order, this.rows);
  private picked: number | null = null;
  /** The book that is written out, and the cells that count along with the clock. */
  private seen: StandBook | null = null;
  private cells: { of: (sums: StandSums) => number; cell: HTMLElement }[] = [];

  /** Builds the panel. Nothing is worked out before it is first shown. */
  constructor(day: DayController) {
    this.day = day;
    this.order.value = 'name';
    this.order.addEventListener('change', () => this.write());
    this.body.addEventListener('click', (e) => {
      const at = e.target as HTMLElement, chosen = at.closest<HTMLElement>('[data-stand]')?.dataset.stand;
      if (chosen !== undefined) this.pick(Number(chosen)); else if (at.closest('[data-back]')) this.pick(null);
    });
  }

  /** Writes what has changed since the last time. */
  update(): void {
    if (this.day.foodStands !== this.seen) this.write();
    else this.count();
  }

  /** Shows one stand, or the list again, and takes the keyboard along. */
  private pick(id: number | null): void {
    const last = this.picked;
    this.picked = id;
    this.write();
    if (id === null) this.focusRow(last);
    else { this.body.scrollTop = 0; this.body.querySelector<HTMLElement>('[data-back]')?.focus({ preventScroll: true }); }
  }

  private focusRow(id: number | null): void {
    const row = [...this.body.querySelectorAll<HTMLElement>('[data-stand]')].find((r) => r.dataset.stand === String(id));
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }

  private write(): void {
    const { body } = this, book = this.day.foodStands, stand = book.stands.find((s) => s.id === this.picked), top = body.scrollTop;
    const held = body.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null, row = held?.dataset.stand, back = held?.dataset.back !== undefined;
    this.seen = book;
    this.cells = [];
    if (stand) body.replaceChildren(...this.one(stand, book));
    else this.all(book);
    body.scrollTop = top;
    // What was written anew takes the keyboard back.
    if (row !== undefined && !stand) [...body.querySelectorAll<HTMLElement>('[data-stand]')].find((r) => r.dataset.stand === row)?.focus({ preventScroll: true });
    if (back && stand) body.querySelector<HTMLElement>('[data-back]')?.focus({ preventScroll: true });
    this.count();
  }

  /** Counts the money along with the clock. */
  private count(): void {
    const stand = this.seen?.stands.find((s) => s.id === this.picked);
    if (!stand) return;
    const sums = easeMoney(stand, this.day.over ? 1 : inHour(this.day.clock.hour));
    for (const { of, cell } of this.cells) cell.textContent = formatMoney(of(sums));
  }

  private all({ stands, own }: StandBook): void {
    const order = this.order.value as StandOrder;
    this.note.textContent = [W.tie, own.count > 0 && fill(W.own, { count: formatCount(own.count), sales: formatMoney(own.today) })].filter(Boolean).join(' ');
    this.rows.replaceChildren(...orderStands(stands, order).map((s) => el('li', {}, el('button', { type: 'button', 'data-stand': String(s.id) },
      el('span', {}, s.name, el('small', {}, [capital(GRADE_LABELS[s.grade]!.one), ...(s.found.includes(this.day.day) ? [W.brokenNow] : [])].join(', '))),
      el('b', s.mood === null || order === 'sales' ? {} : { 'data-band': String(bandOf(s.mood)) }, s.mood === null || order === 'sales' ? formatMoney(s.today.sales) : `${data.moods[bandOf(s.mood)]!}, ${formatCount(s.mood)}`)))));
    // The list stays in its place, so that an open choice of order is not shut by the clock.
    if (this.list.parentNode !== this.body || this.body.childNodes?.length !== 1) this.body.replaceChildren(this.list);
  }

  private one(s: StandNow, book: StandBook): HTMLElement[] {
    const { day } = this, closed = day.over || (day.reading !== null && day.reading.guests <= 0), soft = (text: string): HTMLElement => el('p', { class: 'soft' }, text);
    const now = [day.reading === null && W.waiting, closed && W.over, !closed && book.storm && s.side === 0 && W.storm].filter((t) => typeof t === 'string');
    const money = (key: keyof StandSums, what: 'sales' | 'share'): HTMLElement => { const cell = el('td', key === 'today' && what === 'sales' ? { 'data-today': '' } : {}); this.cells.push({ of: (sums) => sums[key][what], cell }); return cell; };
    const row = (key: keyof StandSums): HTMLElement => el('tr', {}, el('th', { scope: 'row' }, W[key]), money(key, 'sales'), money(key, 'share'));
    const line = s.line === null ? '-' : s.line >= DAY.lines.shortest ? `${formatCount(s.line)} ${W.minutes}` : W.noLine;
    return [
      el('button', { type: 'button', class: 'back', 'data-back': '' }, W.all),
      el('h3', { class: 'who' }, s.name),
      el('p', {}, `${capital(GRADE_LABELS[s.grade]!.one)}, ${fill(W.grade, { grade: String(s.grade + 1) })}, ${data.lots[s.lot]}. ${W.owner}`),
      ...now.map(soft),
      el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, W.sales), el('th', { scope: 'col' }, fill(W.share, { rate: rateText(s.rate) })))), el('tbody', {}, ...(day.over ? [] : [row('hour')]), row('today'), row('season'))),
      // Once the day is over it is the whole day that counts, and the hour is gone with its line.
      ...(day.over ? [] : [el('dl', { class: 'rows' }, el('div', {}, el('dt', {}, W.line, el('small', {}, `${s.kind}, ${W.lineNote}`)), el('dd', {}, line)))]),
      el('p', { class: 'soft fine' }, [fill(W.split, { kind: s.kind.toLowerCase() }), book.shut > 0 && fill(W.shut, { count: book.shut === 1 ? W.shutOne : fill(W.shutMany, { count: formatCount(book.shut) }) })].filter(Boolean).join(' ')),
      ...this.mood(s, book),
    ];
  }

  private mood(s: StandNow, { moodDay, checks }: StandBook): HTMLElement[] {
    const { contexts } = this.day;
    if (s.mood === null || moodDay === null) return [el('section', {}, el('h3', {}, W.mood), el('p', { class: 'soft' }, W.noMood))];
    const rest = restText(s), row = (name: string, note: string, value: string): HTMLElement => { const [word, number] = value.split(', '); return el('div', {}, el('dt', {}, name, el('small', {}, note)), el('dd', { 'data-band': String(bandOf(s.mood!)) }, `${word},`, el('span', {}, ` ${number}`))); };
    return [
      el('section', {}, el('dl', { class: 'rows' },
        row(W.mood, moodDay === this.day.day ? W.fromToday : fill(s.found.includes(this.day.day) ? W.fromFound : W.from, { day: formatDay(moodDay, contexts[moodDay]!.dow) }), moodText(s.mood)),
        row(W.back, W.backNote, backText(s.mood)))),
      el('section', {}, el('h3', {}, W.weighs), ...(s.causes.length > 0 ? [el('ul', { class: 'causes' }, ...s.causes.map(({ cause, points }) => {
        const hint = hintText(cause, checks);
        return el('li', {}, el('span', {}, causeText(cause, s, contexts), ...(hint ? [el('small', {}, hint)] : [])), el('b', {}, `${formatCount(points)} ${Math.round(points) === 1 ? W.point : W.points}`));
      }))] : []), ...(rest ? [el('p', {}, rest)] : []), ...(s.causes.length > 1 ? [el('p', { class: 'soft fine' }, W.apart)] : [])),
    ];
  }
}
