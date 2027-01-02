import type { DayContext } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatDay, formatMoney } from '../format.ts';
import { LOOK_LABELS, listed, rateText } from '../labels.ts';
import { el } from '../page.ts';
import { rooms } from '../grounds/insides.json';
import map from '../grounds/map.json';
import { inHour } from './clock.ts';
import type { DayController } from './controller.ts';
import { DAY } from './settings.ts';
import { COLUMNS, UNKNOWN, linesOf, sortBooks, totalsOf } from './stand-books.ts';
import type { BookRow, Column, StandLines } from './stand-books.ts';
import data from './stands.json';
import { easeMoney } from './stands.ts';
import type { StandBook, StandCause, StandNow } from './stands.ts';
import { stallBooks, stallPage } from './stall-panel.ts';
import type { Counted, StallSort } from './stall-panel.ts';
import type { StallColumn } from './stalls.ts';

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

/** What the panel can be on beside its list: a stand by its number, the stands in a hall by the id of the building, or a game stall by its id. */
export type StandPick = { kind: 'stand'; id: number } | { kind: 'hall'; building: string } | { kind: 'stall'; id: string };

const hallName = (id: string): string => map.buildings.find((b) => b.id === id)?.name ?? '';
/** Where a stand is on the map, in words: the number on its lot and the row, or the hall it is in. The sign is told where it says something else than the name. */
export function placeText({ at, name, sign }: Pick<StandNow, 'at' | 'name' | 'sign'>): string {
  const where = !at ? W.nowhere : at.index === null ? fill(W.inside, { building: hallName(at.building!), row: at.place }) : fill(W.at, { number: String(at.index + 1), row: at.place });
  return [where, ...(sign === name.toUpperCase() ? [] : [fill(W.sign, { sign })])].join(' ');
}

/** The stands in the order the player has picked. Those that are level stay in the order of their names. */
export function orderStands(stands: readonly StandNow[], order: StandOrder): StandNow[] {
  const named = [...stands].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  return order === 'food' ? named.sort((a, b) => a.food.localeCompare(b.food)) : order === 'mood' ? named.sort((a, b) => (a.mood ?? 0) - (b.mood ?? 0)) : order === 'sales' ? named.sort((a, b) => b.today.sales - a.today.sales) : named;
}

/** The panel of the food stands and the game stalls: a list of the stands, the books of all, and what is known of the one that is picked. It holds no rules. */
export class StandPanel {
  readonly body = el('div', { class: 'scroll' });
  private readonly day: DayController;
  private readonly onPick: (pick: StandPick | null, show: boolean) => void;
  private readonly rows = el('ul', { class: 'stands' });
  private readonly order = el('select', { 'aria-label': W.order }, ...Object.entries(data.orders).map(([value, text]) => el('option', { value }, text)));
  private readonly note = el('p', { class: 'soft' });
  private readonly views = (['list', 'books'] as const).map((view) => el('button', { type: 'button', 'data-view': view, 'aria-pressed': String(view === 'list') }, W.view[view]));
  private readonly table = el('div');
  private readonly list = el('div', {}, this.note, el('div', { class: 'views', role: 'group', 'aria-label': W.views }, ...this.views), this.order, this.rows, this.table);
  private view: 'list' | 'books' = 'list';
  private sort: { column: Column; down: boolean } = { column: 'season', down: true };
  private stallSort: StallSort = { column: 'season', down: true };
  private picked: StandPick | null = null;
  /** The hall that a stand was picked from, to go back to. */
  private from: StandPick | null = null;
  /** The button that takes the roof off the hall that is shown, and the building whose roof is off. */
  private readonly look = el('button', { type: 'button', class: 'show', 'data-look': '', 'aria-expanded': 'false' }, LOOK_LABELS.open);
  private opened: string | null = null;
  /** The book that is written out, and the cells that count along with the clock. */
  private seen: StandBook | null = null;
  private cells: Counted[] = [];

  /** Builds the panel. Nothing is worked out before it is first shown. `onPick` hears what it is on, and whether the player wants to see that on the map. `onLook` hears that a building is to be looked into, or closed again. */
  constructor(day: DayController, onPick: (pick: StandPick | null, show: boolean) => void = () => {}, onLook: (building: string) => void = () => {}) {
    this.day = day;
    this.onPick = onPick;
    this.look.addEventListener('click', () => { if (this.picked?.kind === 'hall') onLook(this.picked.building); });
    this.order.value = 'name';
    this.order.addEventListener('change', () => this.write());
    this.body.addEventListener('click', (e) => {
      const at = e.target as HTMLElement, data = (name: string): string | undefined => at.closest<HTMLElement>(`[data-${name}]`)?.dataset[name], chosen = data('stand'), stall = data('stall'), games = data('gamesort') as StallColumn | undefined, view = data('view'), column = data('sort') as Column | undefined;
      if (chosen !== undefined) this.pick({ kind: 'stand', id: Number(chosen) }); else if (stall !== undefined) this.pick({ kind: 'stall', id: stall }); else if (data('back') !== undefined) this.pick(this.picked?.kind === 'stand' ? this.from : null);
      else if (data('show') !== undefined) this.onPick(this.picked, true);
      else if (view) { this.view = view as 'list' | 'books'; this.write(); this.body.scrollTop = 0; }
      // Numbers start with the largest, names with the first.
      else if (games) { this.stallSort = { column: games, down: this.stallSort.column === games ? !this.stallSort.down : games !== 'name' }; this.write(); }
      else if (column) { this.sort = { column, down: this.sort.column === column ? !this.sort.down : column !== 'name' }; this.write(); }
    });
  }

  /** Writes what has changed since the last time. */
  update(): void {
    if (this.day.foodStands !== this.seen) this.write();
    else this.count();
  }

  /** Goes to a stand, a hall or a game stall that was picked elsewhere. The keyboard stays where it is. */
  show(pick: StandPick): void { this.from = null; this.picked = pick; this.write(); this.body.scrollTop = 0; this.tell(); }

  /** Hears which building has its roof off. On a small screen the panel then keeps to its name and its button, so that there is room to see. */
  tellOpen(building: string | null): void {
    this.opened = building;
    const on = this.picked?.kind === 'hall' && this.picked.building === building;
    this.look.textContent = on ? LOOK_LABELS.close : LOOK_LABELS.open;
    this.look.setAttribute('aria-expanded', String(on));
    this.body.classList.toggle('looking', on);
  }

  /** Says once more what the panel is on. */
  tell(): void { this.onPick(this.picked, false); }

  /** Brings the keyboard to the top of what is shown. */
  focus(): void { this.body.querySelector<HTMLElement>('[data-back]')?.focus({ preventScroll: true }); }

  /** Shows one stand, or the list again, and takes the keyboard along. */
  private pick(to: StandPick | null): void {
    const last = this.picked;
    if (to?.kind === 'stand') this.from = last?.kind === 'hall' ? last : null;
    this.picked = to;
    this.write();
    this.tell();
    if (to?.kind !== 'stand' && last?.kind === 'stand') this.focusRow('stand', String(last.id));
    else if (!to && last?.kind === 'stall' && this.view === 'books') this.focusRow('stall', last.id);
    else { this.body.scrollTop = 0; this.focus(); }
  }

  private focusRow(kind: 'stand' | 'stall', id: string): void {
    const row = [...this.body.querySelectorAll<HTMLElement>(`[data-${kind}]`)].find((r) => r.dataset[kind] === id);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }

  private write(): void {
    const { body, picked } = this, book = this.day.foodStands, stand = picked?.kind === 'stand' ? book.stands.find((s) => s.id === picked.id) : undefined, stall = picked?.kind === 'stall' ? this.day.gameStalls.find((s) => s.id === picked.id) : undefined, top = body.scrollTop;
    // What was written anew takes the keyboard back.
    const held = body.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null, key = (['stand', 'stall', 'back', 'show', 'look', 'sort', 'gamesort'] as const).find((k) => held?.dataset[k] !== undefined), value = key && held!.dataset[key];
    this.seen = book;
    this.cells = [];
    this.tellOpen(this.opened);
    body.classList.toggle('books', !picked && this.view === 'books');
    if (stand) body.replaceChildren(...this.one(stand, book));
    else if (picked?.kind === 'hall') { const inside = book.stands.filter((s) => s.at?.building === picked.building); this.fillRows(inside); this.rows.hidden = false; body.replaceChildren(this.back(), el('h3', { class: 'who' }, fill(W.hall, { building: hallName(picked.building) })), ...(picked.building in rooms ? [this.look] : []), ...(inside.length === 0 ? [el('p', {}, W.nobody)] : []), this.rows); }
    else if (stall) body.replaceChildren(this.back(), ...stallPage(stall, this.day, (c) => this.cells.push(c)));
    else this.all(book);
    body.scrollTop = top;
    if (key) [...body.querySelectorAll<HTMLElement>(`[data-${key}]`)].find((r) => r.dataset[key] === value)?.focus({ preventScroll: true });
    this.count();
  }

  /** Counts the money along with the clock. */
  private count(): void {
    const share = this.day.over ? 1 : inHour(this.day.clock.hour);
    for (const { cell, text } of this.cells) { const now = text(share); if (cell.textContent !== now) cell.textContent = now; }
  }

  private back = (): HTMLElement => el('button', { type: 'button', class: 'back', 'data-back': '' }, this.picked?.kind === 'stand' && this.from?.kind === 'hall' ? hallName(this.from.building) : (this.picked?.kind === 'stand' || this.picked?.kind === 'stall') && this.view === 'books' ? W.view.books : W.all);

  private fillRows(stands: readonly StandNow[]): void {
    const order = this.order.value as StandOrder;
    this.rows.replaceChildren(...orderStands(stands, order).map((s) => el('li', {}, el('button', { type: 'button', 'data-stand': String(s.id) },
      el('span', {}, s.name, el('small', {}, [capital(s.food), `grade ${s.grade + 1}`, ...(s.found.includes(this.day.day) ? [W.brokenNow] : [])].join(', '))),
      el('b', s.mood === null || order === 'sales' ? {} : { 'data-band': String(bandOf(s.mood)) }, s.mood === null || order === 'sales' ? formatMoney(s.today.sales) : `${data.moods[bandOf(s.mood)]!}, ${formatCount(s.mood)}`)))));
  }

  private all({ stands, own }: StandBook): void {
    const books = this.view === 'books';
    this.note.textContent = [W.intro, ...(books ? [] : [W.games, W.gamesIn]), own.count > 0 && fill(W.own, { count: formatCount(own.count), sales: formatMoney(own.today) })].filter(Boolean).join(' ');
    for (const b of this.views) b.setAttribute('aria-pressed', String(b.dataset.view === this.view));
    this.order.hidden = this.rows.hidden = books;
    this.table.hidden = !books;
    if (books) { this.rows.replaceChildren(); this.table.replaceChildren(...this.books(stands), ...stallBooks(this.day.gameStalls, this.stallSort, (c) => this.cells.push(c))); } else { this.table.replaceChildren(); this.fillRows(stands); }
    // The list stays in its place, so that an open choice of order is not shut by the clock.
    if (this.list.parentNode !== this.body || this.body.childNodes?.length !== 1) this.body.replaceChildren(this.list);
  }

  /** The books of all stands: a row for each, which can be sorted by any column, and a row with all of them together. */
  private books(stands: readonly StandNow[]): HTMLElement[] {
    const names = Object.keys(COLUMNS) as Column[], money = names.filter((c) => c !== 'name' && c !== 'grade') as Exclude<Column, 'name' | 'grade'>[], { column, down } = this.sort;
    const rowOf = (s: StandNow, share: number): BookRow & { id: number } => { const sums = easeMoney(s, share); return { id: s.id, name: s.name, grade: s.grade, today: sums.today.sales, lines: linesOf(s.terms, sums.season), ahead: s.pace && linesOf(s.terms, s.pace) }; };
    const sorted = sortBooks(stands.map((s) => rowOf(s, 1)), column, down), order = new Map(sorted.map((r, i) => [r.id, i]));
    // Every cell of a picture is worked out from the same share of the hour, so all rows are worked out once for it. The last is the sum of the others.
    let at = NaN, rows: BookRow[] = [];
    const rowsAt = (share: number): BookRow[] => {
      if (share === at) return rows;
      const now = stands.map((s) => rowOf(s, share)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
      at = share;
      return (rows = [...now, { name: '', grade: 0, today: now.reduce((sum, r) => sum + r.today, 0), lines: totalsOf(now.map((r) => r.lines)), ahead: now.length > 0 && now.every((r) => r.ahead) ? totalsOf(now.map((r) => r.ahead!)) : null }]);
    };
    const count = (key: (typeof money)[number], i: number, sum = false): HTMLElement => { const cell = el('td', { 'data-column': key, ...(sum ? { 'data-total': key } : {}) }); this.cells.push({ cell, text: (share) => { const figure = COLUMNS[key](rowsAt(share)[i]!); return figure === UNKNOWN ? '-' : formatMoney(figure); } }); return cell; };
    return [
      el('table', { class: 'book' },
        el('thead', {}, el('tr', {}, ...names.map((c) => el('th', { scope: 'col', 'data-column': c, ...(c === column ? { 'aria-sort': down ? 'descending' : 'ascending' } : {}) }, el('button', { type: 'button', 'data-sort': c }, W.columns[c]))))),
        el('tbody', {}, ...sorted.map((s, i) => el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', 'data-stand': String(s.id) }, s.name)), el('td', { 'data-column': 'grade' }, String(s.grade + 1)), ...money.map((c) => count(c, i))))),
        el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, fill(W.total, { count: formatCount(stands.length) })), el('td', { 'data-column': 'grade' }), ...money.map((c) => count(c, sorted.length, true))))),
      el('p', { class: 'soft fine' }, W.booksNote),
    ];
  }

  private one(s: StandNow, book: StandBook): HTMLElement[] {
    const { day } = this, closed = day.over || (day.reading !== null && day.reading.guests <= 0), soft = (text: string): HTMLElement => el('p', { class: 'soft' }, text);
    const now = [day.reading === null && W.waiting, closed && W.over, !closed && book.storm && s.side === 0 && W.storm].filter((t) => typeof t === 'string');
    const money = (key: 'hour' | 'today', what: 'sales' | 'share'): HTMLElement => { const cell = el('td', key === 'today' && what === 'sales' ? { 'data-today': '' } : {}); this.cells.push({ cell, text: (share) => formatMoney(easeMoney(s, share)[key][what]) }); return cell; };
    const row = (key: 'hour' | 'today'): HTMLElement => el('tr', {}, el('th', { scope: 'row' }, W[key]), money(key, 'sales'), money(key, 'share'));
    const line = s.line === null ? '-' : s.line >= DAY.lines.shortest ? `${formatCount(s.line)} ${W.minutes}` : W.noLine;
    return [
      this.back(),
      el('h3', { class: 'who' }, s.name),
      el('p', {}, `${capital(s.food)}, ${fill(W.grade, { grade: String(s.grade + 1) })}, ${data.lots[s.lot]}. ${W.owner}`),
      soft(placeText(s)),
      ...(s.at ? [el('button', { type: 'button', class: 'show', 'data-show': '' }, W.show)] : []),
      ...now.map(soft),
      el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, W.sales), el('th', { scope: 'col' }, fill(W.share, { rate: rateText(s.rate) })))), el('tbody', {}, ...(day.over ? [] : [row('hour')]), row('today'))),
      // Once the day is over it is the whole day that counts, and the hour is gone with its line.
      ...(day.over ? [] : [el('dl', { class: 'rows' }, el('div', {}, el('dt', {}, W.line, el('small', {}, `${s.kind}, ${W.lineNote}`)), el('dd', {}, line)))]),
      ...(s.listed ? [soft(W.listed)] : []),
      ...this.statement(s),
      el('p', { class: 'soft fine' }, [fill(W.split, { kind: s.kind.toLowerCase() }), book.shut > 0 && fill(W.shut, { count: book.shut === 1 ? W.shutOne : fill(W.shutMany, { count: formatCount(book.shut) }) })].filter(Boolean).join(' ')),
      ...this.mood(s, book),
    ];
  }

  /** The statement of a stand, so far and for the season at this pace, and under it what the fair has from the stand. */
  private statement(s: StandNow): HTMLElement[] {
    const { terms } = s, ahead = s.pace && linesOf(terms, s.pace), so = (share: number): StandLines => linesOf(terms, easeMoney(s, share).season);
    const cells = (of: (l: StandLines) => number, name: string): HTMLElement[] => { const cell = el('td', { 'data-line': name }); this.cells.push({ cell, text: (share) => formatMoney(of(so(share))) }); return [cell, el('td', { 'data-pace': name }, ahead ? formatMoney(of(ahead)) : '-')]; };
    const row = (label: string, name: string, of: (l: StandLines) => number, { sum = false, whole = false } = {}): HTMLElement => el('tr', sum ? { class: 'sum' } : {}, el('th', { scope: 'row' }, label, ...(whole ? [el('small', {}, W.whole)] : [])), ...cells(of, name));
    const deals = Math.round(s.season.deals ?? 0) > 0 || Math.round(s.pace?.deals ?? 0) > 0;
    return [el('section', { class: 'statement' }, el('h3', {}, W.statement),
      el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, W.soFar), el('th', { scope: 'col' }, W.pace))),
        el('tbody', {},
          row(W.sales, 'sales', (l) => l.sales), row(fill(W.share, { rate: rateText(s.rate) }), 'share', (l) => -l.share), row(W.left, 'left', (l) => l.left, { sum: true }),
          row(W.supplies, 'supplies', (l) => -l.supplies), ...(deals ? [row(W.deals, 'deals', (l) => -l.deals)] : []),
          row(W.fixed, 'fixed', (l) => -l.fixed, { whole: true }), row(W.stay[terms.stay], 'lodging', (l) => -l.lodging, { whole: true }),
          row(W.takes, 'takes', (l) => l.takes, { sum: true }), row(W.needs, 'needs', (l) => l.needs, { whole: true }), row(W.gap, 'over', (l) => l.over, { sum: true })),
        el('tbody', {}, el('tr', {}, el('th', { scope: 'rowgroup', colspan: '3', class: 'head' }, W.fair)), row(W.shareLine, 'fair', (l) => l.share), row(W.fee, 'fee', () => terms.fee, { whole: true }), row(W.both, 'both', (l) => l.share + terms.fee, { sum: true }))),
      el('p', { class: 'soft fine' }, [W.grain, ...(ahead ? [W.paceNote, fill(W.weigh, { now: formatCount(100 * T.vendors.memory) })] : [W.noPace])].join(' ')))];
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
