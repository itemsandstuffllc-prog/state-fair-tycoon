import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, openingStall, openingStand } from './day/address.ts';
import type { KeptOrder } from './day/faults.ts';
import { linesOf, sortRows, totalsOf } from './day/stand-books.ts';
import type { StandLines } from './day/stand-books.ts';
import { backText, causeText, moodText, placeText, restText } from './day/stand-panel.ts';
import { stallFacts, stallLines, stallPlace, stallTraffic } from './day/stall-panel.ts';
import { seasonStalls, stallTotal } from './day/stalls.ts';
import type { SeasonStall } from './day/stalls.ts';
import { lookingAt, spotOf, stallSpot } from './day/stand-spot.ts';
import data from './day/stands.json';
import { standBook } from './day/stands.ts';
import type { StandCause, StandNow } from './day/stands.ts';
import { formatCount, formatDay, formatMoney } from './format.ts';
import { brokenText, listed, rateText } from './labels.ts';
import { el } from './page.ts';
import { policyFor } from './season-run.ts';
import type { SeasonRun } from './season-run.ts';

// The books of every food stand and game stall for a whole season, on the season page. They are the books of the grounds page once every day has been played, so they come from
// the same place, in the same words. This file is fetched when the player opens them, and not before.

const W = data.labels, S = data.season, G = data.stalls;
const fill = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** A food stand at the end of a season: who it is, its statement, its mood, what weighs on it most, and the nights it was broken into. */
export interface SeasonStand extends StandNow {
  mood: number;
  lines: StandLines;
  /** The largest thing that weighs on it, in words. */
  weighs: string;
  /** Each break-in: the day it followed, and what the fair paid. */
  nights: { day: number; cost: number }[];
}

/** The books of all stands for a season. The fair's own stands are counted together, as the simulation does. */
export interface SeasonStands { stands: SeasonStand[]; total: StandLines; own: { count: number; sales: number } }

/** What a cause is called. A night after the last day was found out on no day of the fair, so it is told without one. */
function causeOf({ cause }: StandCause, s: Pick<StandNow, 'usual' | 'category' | 'found'>, days: SeasonRun['season']['days']): string {
  return cause === 'broken' ? fill(data.causes.broken, { days: listed(s.found.map((d) => (days[d] ? formatDay(d, days[d].dow) : S.after))) }) : causeText(cause, { ...s, found: [] } as unknown as StandNow, days);
}

/** The largest thing that weighs on a stand: one of the causes that the simulation names, or its own books where those take away more than any of them. */
export function heaviest(s: Pick<StandNow, 'causes' | 'usual' | 'category' | 'found'> & { mood: number }, days: SeasonRun['season']['days']): string {
  const first = s.causes[0], rest = 100 - s.mood - 100 * T.vendors.baseAttrition - s.causes.reduce((sum, c) => sum + c.points, 0);
  return rest >= 1 && rest > (first?.points ?? 0) ? W.books : first ? causeOf(first, s, days) : S.nothing;
}

/** The books of every stand for a season that has been played, in the simulation's order. Nothing in them is a projection: the simulation has settled every day of it. */
export function seasonStands({ settings, opening, season }: SeasonRun): SeasonStands {
  const { days } = season, book = standBook({ opening, policy: policyFor(settings, opening), days, books: null, was: null, crowd: null, over: true, board: null }), finds = season.nights?.finds ?? [];
  const stands = book.stands.map((s): SeasonStand => {
    const at = { ...s, mood: s.mood! };
    return { ...at, lines: linesOf(s.terms, s.season), weighs: heaviest(at, days), nights: finds.filter((f) => f.kind === 'stand' && f.stand === s.id).map(({ day, cost }) => ({ day, cost })) };
  });
  return { stands, total: totalsOf(stands.map((s) => s.lines)), own: { count: book.own.count, sales: season.revenue.ownStands } };
}

/** The line on the fair's own stands, which the simulation counts together. */
export const ownText = ({ count, sales }: SeasonStands['own']): string => (count > 0 ? fill(S.own, { count: formatCount(count), sales: formatMoney(sales) }) : S.ownNone);

/** The columns of the books, by what a stand has there. */
export const SEASON_COLUMNS = {
  name: (s: SeasonStand) => s.name, food: (s: SeasonStand) => s.food, grade: (s: SeasonStand) => s.grade, lot: (s: SeasonStand) => data.lots[s.lot],
  sales: (s: SeasonStand) => s.lines.sales, share: (s: SeasonStand) => s.lines.share, takes: (s: SeasonStand) => s.lines.takes, needs: (s: SeasonStand) => s.lines.needs, over: (s: SeasonStand) => s.lines.over,
  mood: (s: SeasonStand) => s.mood, back: (s: SeasonStand) => s.mood, weighs: (s: SeasonStand) => s.weighs,
} satisfies Record<string, (s: SeasonStand) => string | number>;
/** A column that the books can be sorted by. */
export type SeasonColumn = keyof typeof SEASON_COLUMNS;

const NAMES: Record<SeasonColumn, string> = { name: W.columns.name, food: S.food, grade: W.columns.grade, lot: S.lot, sales: W.sales, share: W.columns.share, takes: W.takes, needs: W.needs, over: W.gap, mood: W.mood, back: W.back, weighs: W.weighs };
const MONEY = ['sales', 'share', 'takes', 'needs', 'over'] as const;
const isMoney = (c: SeasonColumn): c is (typeof MONEY)[number] => (MONEY as readonly string[]).includes(c);
/** The columns of text start with the first of the alphabet, the others with the largest. */
const TEXT: readonly SeasonColumn[] = ['name', 'food', 'lot', 'weighs'];
const short = (amount: number): Record<string, string> => (Math.round(amount) < 0 ? { 'data-short': '' } : {});

/** A word and its number, such as a mood, on two lines, so that neither breaks. */
const twoLines = (text: string): (Node | string)[] => { const [word, number] = text.split(', '); return [`${word}, `, el('span', {}, number!)]; };

/** The statement of a stand for the season: the lines of the grounds page, with what the fair has from it. */
function statement({ lines: l, terms, rate }: SeasonStand): HTMLElement {
  const row = (label: string, name: string, amount: number, sum = false): HTMLElement => el('tr', sum ? { class: 'sum' } : {}, el('th', { scope: 'row' }, label), el('td', { 'data-line': name, ...(name === 'over' ? short(amount) : {}) }, formatMoney(amount)));
  return el('table', { class: 'statement' },
    el('tbody', {},
      row(W.sales, 'sales', l.sales), row(fill(W.share, { rate: rateText(rate) }), 'share', -l.share), row(W.left, 'left', l.left, true),
      row(W.supplies, 'supplies', -l.supplies), ...(Math.round(l.deals) > 0 ? [row(W.deals, 'deals', -l.deals)] : []), row(W.fixed, 'fixed', -l.fixed), row(W.stay[terms.stay], 'lodging', -l.lodging),
      row(W.takes, 'takes', l.takes, true), row(W.needs, 'needs', l.needs), row(W.gap, 'over', l.over, true)),
    el('tbody', {}, el('tr', {}, el('th', { scope: 'rowgroup', colspan: '2', class: 'head' }, W.fair)), row(W.shareLine, 'fair', l.share), row(W.fee, 'fee', terms.fee), row(W.both, 'both', l.share + terms.fee, true)));
}

/** All that is known of one stand at the end of the season, for the row that opens under it. */
function detailOf(s: SeasonStand, { settings, season: { days } }: SeasonRun, orders: readonly KeptOrder[]): HTMLElement[] {
  const spot = spotOf(s), rest = restText(s), note = (text: string): HTMLElement => el('p', { class: 'note' }, text);
  const pair = (name: string, value: string, more: string): HTMLElement => el('div', {}, el('dt', {}, name, el('small', {}, more)), el('dd', {}, ...twoLines(value)));
  return [
    el('p', {}, `${capital(s.food)}, ${fill(W.grade, { grade: String(s.grade + 1) })}, ${data.lots[s.lot]}. ${W.owner}`),
    note(placeText(s)),
    ...s.nights.map(({ day, cost }) => el('p', {}, `${fill(S.night, { day: formatDay(day, days[day]!.dow) })} ${brokenText(s.name, cost)}`)),
    ...(spot ? [el('p', {}, el('a', { href: openingStand(lookingAt(dayAddress(settings, days.at(-1)!.day, orders), spot, innerWidth / innerHeight), s.id) }, S.link))] : []),
    el('div', { class: 'lists' },
      el('section', {}, el('h3', {}, W.statement), statement(s), note(fill(W.split, { kind: s.kind.toLowerCase() }))),
      el('section', {},
        el('dl', { class: 'ends' }, pair(W.mood, moodText(s.mood), S.moodNote), pair(W.back, backText(s.mood), S.backNote)),
        el('h3', {}, W.weighs),
        ...(s.causes.length > 0 ? [el('ul', { class: 'causes' }, ...s.causes.map((c) => el('li', {}, el('span', {}, causeOf(c, s, days)), el('b', {}, `${formatCount(c.points)} ${Math.round(c.points) === 1 ? W.point : W.points}`))))] : []),
        ...(rest ? [el('p', {}, rest)] : []),
        ...(s.causes.length > 1 ? [note(W.apart)] : []),
        note(fill(W.weigh, { now: formatCount(100 * T.vendors.memory) })))),
  ];
}

/** A table of the season's books. Every column sorts it, and a row that is pressed opens another under it with all that is known of what it is about. */
interface BookTable<R extends { name: string }, C extends string> {
  rows: readonly R[];
  /** What a row has in each column, the names of the columns, and those that start with the first of the alphabet instead of the largest. The first column has the name. */
  columns: Record<C, (row: R) => string | number>; names: Record<C, string>; text: readonly C[];
  /** The column that sorts it at first. */
  first: C;
  /** What marks a row in the page, and the ids of the rows that open. */
  mark: 'stand' | 'stall'; keyOf(row: R): string;
  cell(row: R, column: C): HTMLElement;
  detail(row: R): HTMLElement[];
  /** The name of the last row and its other cells. */
  total: string; sum(column: C): HTMLElement;
}
function bookTable<R extends { name: string }, C extends string>({ rows, columns, names, text, first, mark, keyOf, cell, detail, total, sum }: BookTable<R, C>): HTMLElement {
  const all = Object.keys(columns) as C[], body = el('tbody'), across = String(all.length);
  // A row and the one that opens under it are made once, and move together when the table is sorted.
  const made = new Map(rows.map((r) => {
    const id = `season-${mark}-${keyOf(r)}`, button = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': id }, r.name), inside = el('td', { colspan: across }), under = el('tr', { class: 'stand-detail', id, hidden: '' }, inside);
    const row = el('tr', { [`data-${mark}`]: keyOf(r) }, el('th', { scope: 'row', 'data-column': 'name' }, button), ...all.slice(1).map((c) => cell(r, c)));
    let written = false;
    row.addEventListener('click', () => {
      if (!written) inside.append(...detail(r));
      written = true;
      under.hidden = !under.hidden;
      button.setAttribute('aria-expanded', String(!under.hidden));
    });
    return [r, [row, under]] as const;
  }));
  const heads = all.map((c) => el('th', { scope: 'col', 'data-column': c }, el('button', { type: 'button', 'data-sort': c }, names[c])));
  let column = first, down = true;
  const sort = (): void => {
    heads.forEach((h, i) => { if (all[i] === column) h.setAttribute('aria-sort', down ? 'descending' : 'ascending'); else h.removeAttribute('aria-sort'); });
    body.replaceChildren(...sortRows(rows, columns[column], down).flatMap((r) => made.get(r)!));
  };
  heads.forEach((h, i) => h.addEventListener('click', () => { const c = all[i]!; down = c === column ? !down : !text.includes(c); column = c; sort(); }));
  sort();
  return el('table', { class: 'stand-books' },
    el('thead', {}, el('tr', {}, ...heads)),
    body,
    el('tfoot', {}, el('tr', {}, el('th', { scope: 'row', 'data-column': 'name' }, total), ...all.slice(1).map(sum))));
}

/** The columns of the books of the game stalls for a season, by what a stall has there. */
export const SEASON_STALL_COLUMNS = {
  name: (s: SeasonStall) => s.name, plays: (s: SeasonStall) => s.plays, sales: (s: SeasonStall) => s.sales, prizes: (s: SeasonStall) => s.prizes, crew: (s: SeasonStall) => s.crew,
  share: (s: SeasonStall) => s.fairShare, keeps: (s: SeasonStall) => s.keeps, full: (s: SeasonStall) => s.fullHours,
};
/** A column that those books can be sorted by. */
export type SeasonStallColumn = keyof typeof SEASON_STALL_COLUMNS;
const STALL_NAMES: Record<SeasonStallColumn, string> = { name: G.columns.name, plays: G.plays, sales: W.sales, prizes: G.prizes, crew: G.crew, share: W.columns.share, keeps: G.season.keeps, full: G.season.full };

/** All that is known of one game stall at the end of the season, for the row that opens under it. */
function stallDetail(s: SeasonStall, { settings, season: { days } }: SeasonRun, orders: readonly KeptOrder[]): HTMLElement[] {
  const spot = stallSpot(s), note = (text: string): HTMLElement => el('p', { class: 'note' }, text), lines = stallLines(s), pair = (name: string, value: number): HTMLElement => el('div', {}, el('dt', {}, name), el('dd', {}, formatCount(value)));
  const row = ({ name, label, amount }: (typeof lines)[number]): HTMLElement => el('tr', name === 'keeps' || name === 'fair' ? { class: 'sum' } : {}, el('th', { scope: 'row' }, label), el('td', { 'data-line': name, ...(name === 'keeps' ? short(amount) : {}) }, formatMoney(amount)));
  return [
    el('p', {}, stallFacts(s)),
    note(stallPlace(s)),
    el('p', {}, stallTraffic(s)),
    ...(spot ? [el('p', {}, el('a', { href: openingStall(lookingAt(dayAddress(settings, days.at(-1)!.day, orders), spot, innerWidth / innerHeight), s.id) }, S.link))] : []),
    el('div', { class: 'lists' },
      el('section', {}, el('h3', {}, W.statement), el('table', { class: 'statement' }, el('tbody', {}, ...lines.slice(0, -1).map(row)), el('tbody', {}, el('tr', {}, el('th', { scope: 'rowgroup', colspan: '2', class: 'head' }, G.fair)), row(lines.at(-1)!))), note(G.season.crewNote)),
      el('section', {}, el('dl', { class: 'ends' }, pair(G.plays, s.plays), pair(G.lost, s.lost), pair(G.wentOn, s.wentOn), pair(G.cameOver, s.cameOver), pair(G.season.open, s.openHours), pair(G.season.fullHours, s.fullHours)), note(G.lostNote))),
  ];
}

/** The game stalls of the season, or nothing where the rules have no books for them. */
function stallsPart(run: SeasonRun, orders: readonly KeptOrder[]): HTMLElement[] {
  const stalls = seasonStalls(run.opening, run.season.games);
  if (stalls.length === 0) return [];
  const all = { ...stalls[0]!, ...stallTotal(stalls), openHours: stalls.reduce((n, s) => n + s.openHours, 0), fullHours: stalls.reduce((n, s) => n + s.fullHours, 0) };
  const cell = (s: SeasonStall, c: SeasonStallColumn): HTMLElement => el('td', { 'data-column': c, ...(c === 'keeps' ? short(s.keeps) : {}) }, c === 'full' ? fill(G.season.fullOf, { full: formatCount(s.fullHours), open: formatCount(s.openHours) }) : c === 'plays' ? formatCount(s.plays) : formatMoney(SEASON_STALL_COLUMNS[c](s) as number));
  return [
    el('h3', {}, G.title),
    el('p', { class: 'note' }, `${W.games} ${G.season.note}`),
    bookTable({
      rows: stalls, columns: SEASON_STALL_COLUMNS, names: STALL_NAMES, text: ['name'], first: 'sales', mark: 'stall', keyOf: (s) => s.id, cell, detail: (s) => stallDetail(s, run, orders),
      total: fill(G.total, { count: formatCount(stalls.length) }), sum: (c) => cell(all, c),
    }),
  ];
}

/** The part of the season page with the books of every stand and every game stall: two tables that sort by any column, with a statement under each row that is pressed. `orders` are those from the grounds that the season was played with. */
export function standsPart(run: SeasonRun, orders: readonly KeptOrder[] = []): HTMLElement {
  const { stands, total, own } = seasonStands(run);
  const cell = (s: SeasonStand, c: SeasonColumn): HTMLElement => {
    if (isMoney(c)) return el('td', { 'data-column': c, ...(c === 'over' ? short(s.lines.over) : {}) }, formatMoney(s.lines[c]));
    if (c === 'mood' || c === 'back') return el('td', { 'data-column': c }, ...twoLines(c === 'mood' ? moodText(s.mood) : backText(s.mood)));
    return el('td', { 'data-column': c }, c === 'grade' ? String(s.grade + 1) : c === 'weighs' ? s.weighs : capital(String(SEASON_COLUMNS[c](s))));
  };
  return el('div', {},
    el('p', { class: 'note' }, S.note),
    el('p', { class: 'note' }, ownText(own)),
    bookTable({
      rows: stands, columns: SEASON_COLUMNS as Record<SeasonColumn, (s: SeasonStand) => string | number>, names: NAMES, text: TEXT, first: 'sales', mark: 'stand', keyOf: (s) => String(s.id), cell, detail: (s) => detailOf(s, run, orders),
      total: fill(W.total, { count: formatCount(stands.length) }), sum: (c) => el('td', { 'data-column': c, ...(c === 'over' ? short(total.over) : {}) }, isMoney(c) ? formatMoney(total[c]) : ''),
    }),
    ...stallsPart(run, orders));
}
