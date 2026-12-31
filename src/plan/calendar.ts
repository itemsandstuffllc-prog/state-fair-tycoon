import { CALENDAR_LABELS as C, PLAN_LABELS as W, SHOW_LABELS, calendarBill, calendarIdeaText, calendarLines, calendarNote, cardText, dayGuests, dayMarks, dayText, dealLines, dealText, forecastSpoken, noShowText, showLines, showPrice, trafficLine, trafficText, whoseCalendar, droppedLine, stageIdeaText, stageLines, themeNotes, yearsLines } from '../labels.ts';
import type { CalendarOutlook } from '../labels.ts';
import { el } from '../page.ts';
import type { CardId, FairState, Policy, ShowKind } from '@sim/core/types.ts';
import type { ManagerId } from '../settings.ts';
import { concertPart, paradePart } from './concerts.ts';
import type { ConcertHost } from './concerts.ts';
import { calendarIdeas, cardFacts, closedBeforeShow, dealFacts, dealLeaving, showFacts, themeFacts } from './events.ts';
import { PLAN, stepDeal } from './plan.ts';
import { CARDS, SCHEDULE, cleared, nothingRuns, ownCalendar, withDay } from './schedule.ts';
import type { FullCalendar } from './schedule.ts';
import { stageIdeas } from './stage.ts';
import type { StageSeason } from './stage.ts';
import { lineRows } from './vendors.ts';
import type { Years } from './years.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const FORECASTS = ['cal-forecast', 'cal-years', 'cal-days', 'cal-bill-list', 'cal-idea-list'], KINDS: readonly ShowKind[] = ['none', 'fireworks', 'drones'];

/** What the tab needs of a forecast. */
export type StageOutlook = CalendarOutlook & { stage: StageSeason };

/** What the page hands to the Calendar tab. */
export interface CalendarHost extends Pick<ConcertHost, 'concerts' | 'worth' | 'evenings'> {
  opening: FairState; manager: ManagerId;
  /** The manager's own calendar. */
  managers: FullCalendar;
  /** The fair's policy with the whole plan as it stands. */
  policy(): Policy;
  /** Sets the calendar and brings the page up to date. */
  set(calendar: FullCalendar): void;
  /** Whether orders given on the grounds are part of this season. The forecasts leave them out. */
  orders(): boolean;
  /** The forecast of this season with some calendar, with the rest of the plan as it stands, and the one over the years. They throw once they are no longer wanted. */
  look(calendar: FullCalendar): Promise<StageOutlook>;
  years(calendar: FullCalendar): Promise<Years>;
  /** Lets the page answer taps in the middle of the figures of a night. */
  pause(): Promise<void>;
  /** Asks for the forecasts again, which starts with the figures of the night that was opened. */
  again(): void;
  /** Called with the lines of a new forecast as soon as they are shown. */
  shown(spoken: string): void;
}

/** The Calendar tab: the twelve days with what is on them, the themes, the food deals, the closing show, the concerts, the parade, and what the forecasts say of them. */
export interface CalendarTab {
  /** Shows a calendar, and all that follows from it at once. */
  show(calendar: FullCalendar): void;
  /** Marks the forecasts as being worked out. */
  busy(say: string): void;
  /** Works out the forecasts of a calendar and shows them: this season first, then the years, then the changes the player might make. */
  expect(calendar: FullCalendar, signal: AbortSignal): Promise<void>;
}

/** Builds the Calendar tab in its panel, and gives what brings it up to date. */
export function calendarTab({ opening, manager, managers, policy, set, orders, look, years, shown, concerts, worth, evenings, pause, again }: CalendarHost): CalendarTab {
  let now = managers, picked: number | null = null;
  const own = (calendar: FullCalendar): boolean => ownCalendar(calendar, managers) !== undefined, press = (b: HTMLElement, on: boolean): void => { b.setAttribute('aria-pressed', String(on)); };
  const button = (pressed: () => void, ...inside: (Node | string)[]): HTMLButtonElement => { const b = el('button', { type: 'button' }, ...inside); b.addEventListener('click', pressed); return b; };

  // The picture of the season. Each day has room under its name for whatever is on it.
  const days = managers.themes.map((_, day) => {
    const marks = el('span', { class: 'marks' }), guests = el('small', { class: 'guests' }), b = button(() => { picked = picked === day ? null : day; showPicked(); }, el('strong', {}, dayText(day).short), marks, guests);
    b.setAttribute('aria-controls', 'cal-themes');
    return { b, marks, guests };
  });
  get('cal-days').append(...days.map(({ b }) => b));

  /** Gives the picked day a theme, or none. */
  const pick = (card: CardId | null): void => { if (picked !== null && now.themes[picked] !== card) set({ ...now, themes: now.themes.map((c, day) => (day === picked ? card : c)) }); };
  const cards = [{ card: null, b: button(() => pick(null), el('b', {}, C.none), el('small', {}, C.noneNote)) }, ...CARDS.map((card) => {
    const { name, price, offer, brings } = cardText(cardFacts(card, opening));
    return { card, b: button(() => pick(card), el('b', {}, name), el('span', { class: 'cost' }, price), el('small', {}, offer), el('small', {}, brings)) };
  })];
  get('cal-cards').append(...cards.map(({ b }) => b));

  function showPicked(): void {
    days.forEach(({ b }, day) => { b.setAttribute('aria-expanded', String(day === picked)); });
    get('cal-themes').hidden = picked === null;
    if (picked === null) return;
    get('cal-day').textContent = `${C.themeFor} ${dayText(picked).long}`;
    for (const { card, b } of cards) press(b, now.themes[picked] === card);
  }

  /** A row of the twelve days, each switched on or off. */
  const twelve = (id: string, on: string, change: (day: number) => void): ((which: readonly number[]) => void) => {
    const row = managers.themes.map((_, day) => { const said = el('span', {}), b = button(() => change(day), dayText(day).short, said); return { b, said }; });
    get(id).append(...row.map(({ b }) => b));
    return (which) => row.forEach(({ b, said }, day) => { const has = which.includes(day); press(b, has); said.textContent = has ? on : C.off; });
  };
  const showDealDays = twelve('deal-days', C.dealOn, (day) => set({ ...now, dealDays: withDay(now.dealDays, day) }));
  const step = (way: -1 | 1): HTMLButtonElement => { const b = button(() => { const dealPrice = stepDeal(now.dealPrice, way, managers.dealPrice); if (dealPrice !== now.dealPrice) set({ ...now, dealPrice }); }, way < 0 ? '\u2212' : '+'); b.setAttribute('aria-label', way < 0 ? C.dealLess : C.dealMore); return b; };
  const less = step(-1), more = step(1), price = el('output', { 'aria-label': C.dealSpoken });
  get('deal-price').append(el('div', {}, el('h3', {}, C.dealPrice), el('small', {}, C.dealPriceNote)), el('div', { class: 'hand' }, less, price, more));

  // A show has a kind and at least one night. The first kind that is picked starts on the nights of plan.json, and taking the last night away takes the show away.
  const kinds = KINDS.map((kind) => ({ kind, b: button(() => { if (kind !== now.show.kind) set({ ...now, show: { kind, days: kind === 'none' ? [] : now.show.days.length > 0 ? now.show.days : SCHEDULE.first.show } }); }, SHOW_LABELS[kind], el('small', {}, showPrice(kind))) }));
  get('show-kinds').setAttribute('aria-label', C.showKind);
  get('show-kinds').append(...kinds.map(({ b }) => b));
  const showNights = twelve('show-days', C.showOn, (day) => { const nights = withDay(now.show.days, day); set({ ...now, show: { kind: nights.length === 0 ? 'none' : now.show.kind, days: nights } }); });
  const crews = SCHEDULE.crew.map((crew) => { const { name, price: pay } = trafficText(crew); return { crew, b: button(() => { if (crew !== now.crew) set({ ...now, crew }); }, name, el('small', {}, pay)) }; });
  get('show-crew').append(...crews.map(({ b }) => b));

  // A part of the calendar without a bill or without a parade has none of its own.
  const bill = concertPart({ manager, concerts, worth, evenings, set: (acts) => { const { bill: _, ...rest } = now; set(acts ? { ...rest, bill: acts } : rest); } }, again), nights = concerts.filter((size) => size !== 'none').length;
  const showParade = paradePart((parade) => { const { parade: _, ...rest } = now; set(parade ? { ...rest, parade } : rest); });

  for (const [id, text] of [['cal-title', C.title], ['cal-note', C.note], ['deal-title', C.deal], ['deal-note', C.dealNote], ['show-title', C.show], ['show-nights-title', C.showNights], ['show-crew-title', C.crew], ['cal-ideas-title', W.ideas], ['cal-ideas-note', C.ideasNote], ['cal-expect-title', W.expect], ['cal-bill-title', C.bill], ['cal-reset', C.reset], ['cal-clear', C.clear]] as const) get(id).textContent = text;
  const list = (id: string, lines: readonly string[]): void => { get(id).replaceChildren(...lines.map((line) => el('li', {}, line))); };
  list('cal-theme-notes', themeNotes(themeFacts(opening)));
  get('cal-reset').addEventListener('click', () => { if (own(now)) set(managers); });
  get('cal-clear').addEventListener('click', () => { if (!nothingRuns(now)) set(cleared(now)); });

  const ready = (id: string, ...children: HTMLElement[]): void => { get(id).replaceChildren(...children); get(id).setAttribute('aria-busy', 'false'); };

  return {
    show(calendar) {
      now = calendar;
      const at = policy(), closes = closedBeforeShow(at), facts = showFacts(at), { least, most } = PLAN.calendar.deal, whose = get('cal-whose'), booked = now.show.days.length;
      whose.textContent = whoseCalendar(own(now), managers, manager, nights, now);
      whose.classList.toggle('own', own(now));
      days.forEach(({ marks }, day) => { marks.replaceChildren(...dayMarks(now, day, closes, concerts).map(({ kind, text }) => el('span', { 'data-mark': kind }, text))); });
      showPicked();
      showDealDays(now.dealDays);
      get('deal-price').hidden = now.dealDays.length === 0;
      price.textContent = dealText(now.dealPrice);
      less.setAttribute('aria-disabled', String(now.dealPrice <= least));
      more.setAttribute('aria-disabled', String(now.dealPrice >= most));
      list('deal-lines', dealLines(dealFacts(opening, at), dealLeaving(now.dealPrice)));
      for (const { kind, b } of kinds) press(b, kind === now.show.kind);
      get('show-set').hidden = booked === 0;
      showNights(now.show.days);
      for (const { crew, b } of crews) press(b, crew === now.crew);
      get('no-show').textContent = noShowText(closes, booked);
      const [stays, ...rest] = showLines(facts, now.show.kind);
      list('show-lines', [stays!, trafficLine(facts), ...rest]);
      bill.show(now);
      showParade(now);
      get('cal-reset').setAttribute('aria-disabled', String(!own(now)));
      get('cal-clear').setAttribute('aria-disabled', String(nothingRuns(now)));
    },
    busy(say) {
      for (const id of FORECASTS) get(id).setAttribute('aria-busy', 'true');
      get('cal-forecast-note').textContent = say;
      bill.busy();
    },
    async expect(at, signal) {
      await bill.figures(pause, signal);
      const changed = own(at), theirs = await look(managers), mine = await look(at);
      signal.throwIfAborted();
      const lines = [...calendarLines(mine, theirs, changed), ...stageLines(mine.stage, theirs.stage, changed)];
      bill.sales(mine.stage);
      ready('cal-forecast', ...lineRows(lines));
      ready('cal-bill-list', ...lineRows(calendarBill(mine.calendar.bill, theirs.calendar.bill, at, changed, { mine: mine.stage, theirs: theirs.stage })));
      days.forEach(({ guests }, day) => { const said = dayGuests(mine.calendar.days[day]!, theirs.calendar.days[day]!); guests.replaceChildren(`${said.guests} ${C.guests}`, ...(said.change ? [' ', el('b', {}, said.change)] : [])); });
      get('cal-days').setAttribute('aria-busy', 'false');
      get('cal-forecast-note').textContent = calendarNote(mine.season, manager, orders());
      const ahead = await years(at), later = [...yearsLines(ahead, await years(managers), changed, W.theirCalendar, C.these), droppedLine(ahead)].filter((line) => line !== '');
      signal.throwIfAborted();
      ready('cal-years', ...later.map((line) => el('p', {}, line)));
      shown(`${forecastSpoken(lines)} ${later.join(' ')}`);
      const ideas: HTMLElement[] = [], tell = ({ title, lines: said }: { title: string; lines: string[] }): void => { ideas.push(el('div', {}, el('dt', {}, title), ...said.map((line) => el('dd', {}, line)))); };
      for (const idea of calendarIdeas(at)) tell(calendarIdeaText(idea, await look(idea.calendar), mine));
      for (const idea of stageIdeas(at, concerts)) tell(stageIdeaText(idea, await look(idea.calendar), mine, at.bill !== undefined));
      signal.throwIfAborted();
      ready('cal-idea-list', ...ideas);
    },
  };
}
