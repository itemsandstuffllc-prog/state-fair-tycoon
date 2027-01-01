import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatMoney } from '../format.ts';
import { rateText } from '../labels.ts';
import { el } from '../page.ts';
import type { DayController } from './controller.ts';
import { sortRows } from './stand-books.ts';
import { STALL_COLUMNS, easeStall, stallTotal } from './stalls.ts';
import type { StallColumn, StallInfo, StallMoney, StallNow } from './stalls.ts';
import data from './stands.json';

// What the panel of the stands shows of the game stalls: the page of one, and the books of all. It holds no rules.

const W = data.labels, G = data.stalls;
const fill = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

/** A cell that counts along with the clock. `text` gives what it says when a share of the hour has gone by. */
export interface Counted { cell: HTMLElement; text(share: number): string }
type Count = (counted: Counted) => void;
/** The column that the books of the game stalls are sorted by, and which way. */
export interface StallSort { column: StallColumn; down: boolean }

/** Where a stall is, in words: the number on its lot card and the ride area. */
export const stallPlace = ({ lot, place }: Pick<StallInfo, 'lot' | 'place'>): string => fill(G.at, { lot: String(lot), place });
/** What a play costs and how many can play at once. */
export const stallFacts = ({ price, places }: Pick<StallInfo, 'price' | 'places'>): string => fill(G.price, { price: formatMoney(price), places: formatCount(places) });
/** How many guests walk past a stall, against a usual one. */
export function stallTraffic({ traffic }: Pick<StallInfo, 'traffic'>): string {
  const percent = Math.round((traffic - 1) * 100);
  return fill(G.traffic[percent > 0 ? 'more' : percent < 0 ? 'fewer' : 'usual'], { percent: String(Math.abs(percent)) });
}

/** The lines of a stall's statement, with their names. Costs are below zero. The last is what the fair has from it and stands on its own. */
export const stallLines = (m: StallMoney): { name: string; label: string; amount: number }[] => [
  { name: 'sales', label: W.sales, amount: m.sales }, { name: 'prizes', label: G.prizes, amount: -m.prizes }, { name: 'crew', label: G.crew, amount: -m.crew },
  { name: 'share', label: fill(W.share, { rate: rateText(T.midway.fairShare) }), amount: -m.fairShare }, { name: 'keeps', label: G.keeps, amount: m.keeps }, { name: 'fair', label: W.shareLine, amount: m.fairShare },
];

/** How the last hour stood, in a sentence. Why a stall is shut is told only where the grounds are closed for the night. */
export function stallState({ state }: Pick<StallNow, 'state'>, { over, reading }: Pick<DayController, 'over' | 'reading'>): string {
  if (over) return W.over;
  if (state === null) return W.waiting;
  return state === 'shut' && reading !== null && reading.guests <= 0 ? W.over : G.state[state];
}

/** The page of one stall: what it is, how the hour stands, its plays and sales, and its statement for the season so far and for today. */
export function stallPage(s: StallNow, day: DayController, count: Count): HTMLElement[] {
  const soft = (text: string): HTMLElement => el('p', { class: 'soft' }, text);
  const cell = (attribute: Record<string, string>, of: (sums: Pick<StallNow, 'hour' | 'today' | 'season'>) => string): HTMLElement => { const c = el('td', attribute); count({ cell: c, text: (share) => of(easeStall(s, share)) }); return c; };
  const row = (key: 'hour' | 'today'): HTMLElement => el('tr', {}, el('th', { scope: 'row' }, W[key]), cell({ 'data-plays': key }, (m) => formatCount(m[key].plays)), cell({ 'data-sold': key }, (m) => formatMoney(m[key].sales)), cell({ 'data-lost': key }, (m) => formatCount(m[key].lost)));
  const line = (i: number, { name, label }: { name: string; label: string }): HTMLElement => el('tr', name === 'keeps' || name === 'fair' ? { class: 'sum' } : {}, el('th', { scope: 'row' }, label),
    cell({ 'data-line': name }, (m) => formatMoney(stallLines(m.season)[i]!.amount)), cell({ 'data-now': name }, (m) => formatMoney(stallLines(m.today)[i]!.amount)));
  const moved = (key: 'wentOn' | 'cameOver'): HTMLElement => el('tr', {}, el('th', { scope: 'row' }, G[key]), cell({ 'data-moved': key }, (m) => formatCount(m.today[key])));
  const lines = stallLines(s.season).map((l, i) => line(i, l));
  return [
    el('h3', { class: 'who' }, s.name),
    el('p', {}, stallFacts(s)),
    soft(stallPlace(s)),
    el('p', {}, stallTraffic(s)),
    el('button', { type: 'button', class: 'show', 'data-show': '' }, W.show),
    el('p', { 'data-state': s.state ?? '' }, stallState(s, day)),
    // Once the day is over the hour is gone, and it is the whole day that counts.
    el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), ...[G.plays, W.sales, G.lost].map((name) => el('th', { scope: 'col' }, name)))), el('tbody', {}, ...(day.over ? [] : [row('hour')]), row('today'))),
    el('p', { class: 'soft fine' }, G.lostNote),
    el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col', style: 'text-align: start' }, G.moved), el('th', { scope: 'col' }, W.today))), el('tbody', {}, moved('wentOn'), moved('cameOver'))),
    el('section', { class: 'statement' }, el('h3', {}, W.statement),
      el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, W.soFar), el('th', { scope: 'col' }, W.today))),
        el('tbody', {}, ...lines.slice(0, -1)),
        el('tbody', {}, el('tr', {}, el('th', { scope: 'rowgroup', colspan: '3', class: 'head' }, G.fair)), lines.at(-1)!)),
      el('p', { class: 'soft fine' }, `${W.games} ${G.note}`)),
  ];
}

const COLUMNS = Object.keys(STALL_COLUMNS) as StallColumn[];

/** The books of all game stalls: a row for each, sorted by one of the columns, and a row with all of them together. Nothing where the rules have no books for them. */
export function stallBooks(stalls: readonly StallNow[], { column, down }: StallSort, count: Count): HTMLElement[] {
  if (stalls.length === 0) return [];
  // The order holds until the next hour, and every figure of a picture is worked out from the same share of it.
  const rows = sortRows(stalls, STALL_COLUMNS[column], down);
  const all = (share: number): StallNow => { const eased = stalls.map((s) => easeStall(s, share)); return { ...stalls[0]!, hour: stallTotal(eased.map((m) => m.hour)), today: stallTotal(eased.map((m) => m.today)), season: stallTotal(eased.map((m) => m.season)) }; };
  const cells = (at: (share: number) => StallNow, sum: boolean): HTMLElement[] => COLUMNS.filter((c) => c !== 'name').map((c) => { const cell = el('td', { 'data-column': c, ...(sum ? { 'data-gametotal': c } : {}) }); count({ cell, text: (share) => (c === 'plays' ? formatCount : formatMoney)(STALL_COLUMNS[c](at(share)) as number) }); return cell; });
  return [
    el('h3', {}, G.title),
    el('p', { class: 'soft' }, W.games),
    el('table', { class: 'book games' },
      el('thead', {}, el('tr', {}, ...COLUMNS.map((c) => el('th', { scope: 'col', 'data-column': c, ...(c === column ? { 'aria-sort': down ? 'descending' : 'ascending' } : {}) }, el('button', { type: 'button', 'data-gamesort': c }, G.columns[c]))))),
      el('tbody', {}, ...rows.map((s) => el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', 'data-stall': s.id }, s.name)), ...cells((share) => ({ ...s, ...easeStall(s, share) }), false)))),
      el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, fill(G.total, { count: formatCount(stalls.length) })), ...cells(all, true)))),
    el('p', { class: 'soft fine' }, G.booksNote),
  ];
}
