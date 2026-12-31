import { dayAddress } from './day/address.ts';
import { dayIncome, nightNotes, openingLine, reportCosts, reportNet, satisfactionItems, seasonCosts, total, weatherText } from './day-report.ts';
import { formatCount, formatDay, formatMoney, formatPercent, formatPoints } from './format.ts';
import { LAST_NIGHT, REVENUE_LABELS, SEASON_STANDS, dayCalendarLines, dayComfortLines, dayConcertLine, dayParadeLine, morningBillText, onText, ruleLine, seasonCalendarLine, seasonComfortLine, seasonConcertLine, seasonParadeLine, stormClauseLines } from './labels.ts';
import { TUNABLES } from '@sim/tunables.ts';
import type { KeptOrder } from './day/faults.ts';
import type { MoneyLine } from './day-report.ts';
import { policyFor } from './season-run.ts';
import type { PlayedDay, SeasonRun } from './season-run.ts';
import type { Settings } from './settings.ts';

/** How many of the day's income lines get a column of their own. The rest share one. */
const MAIN_LINES = 5;

/** Makes an element with some attributes and children. Text is always set as text, never as markup. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** A two column list of names and values. */
function pairs(items: readonly { label: string; text: string }[]): HTMLElement {
  return el('dl', { class: 'pairs' }, ...items.map((i) => el('div', {}, el('dt', {}, i.label), el('dd', {}, i.text))));
}

/** Money lines as a list, largest first, without the empty ones. */
function moneyList(title: string, lines: readonly MoneyLine[]): HTMLElement {
  const shown = lines.filter((l) => Math.round(l.amount) !== 0).sort((a, b) => b.amount - a.amount);
  return el('section', {}, el('h3', {}, title), pairs([...shown, { label: 'Total', amount: total(lines) }].map((l) => ({ label: l.label, text: formatMoney(l.amount) }))));
}

/** What a day's report says of what was on: the theme, the food deal and the closing show, then the concert and the parade, and last the heat and the restrooms. */
const onLines = ({ result, on }: PlayedDay): string[] => [...dayCalendarLines(result, on), dayConcertLine(result, on), dayParadeLine(result, on), ...dayComfortLines(result)].filter((line) => line !== null);

/** The names of the day table's columns, in order. */
function columns(day: PlayedDay): string[] {
  return ['Day', 'Weather', 'Guests', ...dayIncome(day.result).slice(0, MAIN_LINES).map((l) => l.label), 'Other', 'Day costs', 'Day net', 'Satisfaction', 'Night'];
}

/** The table that days are added to. The table takes its columns from the first day. */
export class DayTable {
  readonly element = el('table', { role: 'table' });
  private readonly body = el('tbody', { role: 'rowgroup' });
  private readonly settings: Settings | null;
  private readonly orders: readonly KeptOrder[];

  /** Given a season's `settings`, each day's name opens that day of the same season on the grounds page, with the `orders` given there. Without them the name is plain text, as on the grounds page itself. */
  constructor(settings: Settings | null = null, orders: readonly KeptOrder[] = []) { this.settings = settings; this.orders = orders; }

  /** Adds one day: its row, and a closed row under it with the details. */
  add(day: PlayedDay): void {
    const { result } = day;
    const names = columns(day);
    if (!this.element.tHead) {
      const head = el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, ...names.map((n) => el('th', { scope: 'col', role: 'columnheader' }, n))));
      this.element.append(head, this.body);
    }
    const income = dayIncome(result), costs = reportCosts(day), name = formatDay(result.day, result.dow);
    const detailId = `day-${result.day}-detail`;
    const score = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': detailId, 'aria-label': `Satisfaction ${result.satisfaction.toFixed(1)}, show details` }, result.satisfaction.toFixed(1));
    const cells: (Node | string)[] = [
      this.settings ? el('a', { href: dayAddress(this.settings, result.day, this.orders), title: 'Watch this day on the grounds' }, name) : name, weatherText(day.context), formatCount(result.visitors),
      ...income.slice(0, MAIN_LINES).map((l) => formatMoney(l.amount)), formatMoney(total(income.slice(MAIN_LINES))),
      formatMoney(total(costs)), formatMoney(reportNet(day)), score,
      el('ul', {}, ...nightNotes(day).map((note) => el('li', {}, note))),
    ];
    const row = el('tr', { role: 'row', class: 'day' }, ...cells.map((cell, i) => i === 0
      ? el('th', { scope: 'row', role: 'rowheader' }, cell, ...(day.on ? [el('small', { class: 'on' }, onText(day.on))] : []))
      : el('td', { role: 'cell', 'data-label': names[i]!, ...(i >= 2 && i < names.length - 1 ? { class: 'number' } : {}) }, cell)));
    const calendar = this.settings ? onLines(day) : [];
    const detail = el('tr', { role: 'row', class: 'detail', id: detailId, hidden: '' }, el('td', { role: 'cell', colspan: String(names.length) },
      el('div', { class: 'lists' },
        el('section', {}, el('h3', {}, 'What made the score'), pairs([...satisfactionItems(result).map((s) => ({ label: s.label, text: formatPoints(s.points) })), { label: 'Score out of 100', text: result.satisfaction.toFixed(1) }])),
        moneyList('Income', income), moneyList('Day costs', costs)),
      ...(calendar.length > 0 ? [el('p', { class: 'calendar' }, calendar.join(' '))] : [])));
    score.addEventListener('click', () => {
      detail.hidden = !detail.hidden;
      score.setAttribute('aria-expanded', String(!detail.hidden));
    });
    this.body.append(row, detail);
  }
}

/** The report of one day on the grounds: its row with the details, and a line on its theme, food deal, closing show, concert, parade, heat and restrooms, and one on what its morning found if the fair paid for any of it. The report of the last day says where the season has what is found after it. */
export function dayReport(day: PlayedDay): HTMLElement {
  const table = new DayTable();
  table.add(day);
  const calendar = onLines(day);
  return el('div', { class: 'scroll' }, table.element, ...(calendar.length > 0 ? [el('p', { class: 'soft', id: 'day-report-calendar' }, calendar.join(' '))] : []), ...(day.bill ? [el('p', { class: 'soft', id: 'day-report-morning' }, morningBillText(day.bill))] : []), ...(day.result.day === TUNABLES.calendar.seasonDays - 1 ? [el('p', { class: 'soft', id: 'day-report-last' }, LAST_NIGHT)] : []));
}

/** The books of every food stand, shut until the player opens them. Only then are they fetched and worked out, so that the page opens and runs a season as fast as without them. */
function standBooks(run: SeasonRun, orders: readonly KeptOrder[]): HTMLElement {
  const body = el('div'), part = el('details', { id: 'season-stands' }, el('summary', {}, SEASON_STANDS.title), body);
  let asked = false;
  part.addEventListener('toggle', () => {
    if (!part.open || asked) return;
    asked = true;
    body.textContent = SEASON_STANDS.wait;
    import('./season-stands.ts').then(({ standsPart }) => { body.replaceChildren(standsPart(run, orders)); }).catch((error: unknown) => { asked = false; body.textContent = SEASON_STANDS.failed; console.error(error); });
  });
  return part;
}

/** The season summary: the main figures, then the full books and those of the stands on demand. `orders` are those from the grounds that the season was played with. */
export function seasonSummary(run: SeasonRun, orders: readonly KeptOrder[] = []): HTMLElement {
  const { season, loan, opening } = run;
  const loanText = loan.ended ? 'Missed. The lender ends the run.' : loan.missed ? `Missed. ${formatMoney(loan.paid)} paid.` : formatMoney(loan.paid);
  // Why the payment was smaller stands right under it. What that costs follows under all the figures.
  const storm = stormClauseLines(run.delay), calendar = seasonCalendarLine(season, policyFor(run.settings, opening)), concerts = seasonConcertLine(season), parade = seasonParadeLine(season);
  const figures = [
    { label: 'Attendance', text: formatCount(season.visitors) },
    { label: 'Net before the loan', text: formatMoney(season.net) },
    { label: 'Loan payment', text: loanText, note: storm[0] },
    { label: 'Cash at the end', text: formatMoney(run.cashAfter), note: `Started with ${formatMoney(opening.cash)}` },
    { label: 'Reputation', text: formatPercent(run.reputationAfter, 1), note: `Started at ${formatPercent(opening.reputation, 1)}` },
    { label: 'Satisfaction', text: season.satisfaction.toFixed(1), note: 'Out of 100' },
  ];
  const revenue = Object.entries(season.revenue).map(([k, amount]) => ({ label: REVENUE_LABELS[k as keyof typeof REVENUE_LABELS], amount }));
  return el('div', {},
    el('dl', { class: 'figures' }, ...figures.map((f) => el('div', {}, el('dt', {}, f.label), el('dd', {}, f.text), ...(f.note ? [el('dd', { class: 'note' }, f.note)] : [])))),
    ...(storm.length > 1 ? [el('p', { class: 'note' }, storm.slice(1).join(' '))] : []),
    ...(season.shakedown ? [el('p', { class: 'note', id: 'opening-week' }, openingLine(season.shakedown))] : []),
    ...(calendar ? [el('p', { class: 'note', id: 'season-calendar' }, calendar)] : []),
    ...(concerts ? [el('p', { class: 'note', id: 'season-concerts' }, concerts)] : []),
    ...(parade ? [el('p', { class: 'note', id: 'season-parade' }, parade)] : []),
    el('p', { class: 'note', id: 'season-comfort' }, seasonComfortLine(season)),
    el('p', { class: 'note' }, ruleLine(opening.balance)),
    el('details', {}, el('summary', {}, 'All income and costs for the season'), el('div', { class: 'lists' }, moneyList('Income', revenue), moneyList('Costs', seasonCosts(season)))),
    standBooks(run, orders));
}
