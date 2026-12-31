import { PLAN_LABELS as W, STAFF_LABELS as S, crewIdeaText, crewText, dayText, daysNote, fewText, figureText, forecastSpoken, openingText, payrollLines, staffLines, staffNote, wearText, whoseCrew, yearsLines } from '../labels.ts';
import type { CrewIdeaOutlook, CrewOutlook } from '../labels.ts';
import { el } from '../page.ts';
import type { FairState, Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { ManagerId } from '../settings.ts';
import { crewIdeas, crewSize, markOf, repairCrews, wearFrom } from './crews.ts';
import { CREWS, SIZES, sizeOf, withCrew, withPlan } from './plan.ts';
import type { Crew, Crews, Size } from './plan.ts';
import { lineRows } from './vendors.ts';
import type { Years } from './years.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const FORECASTS = ['crew-forecast', 'crew-years', 'crew-marks', 'pay-list', 'crew-idea-list'];

/** What the page hands to the Staff tab. */
export interface StaffHost {
  opening: FairState;
  /** The manager's own policy for the fair, and its id. */
  policy: Policy; manager: ManagerId;
  /** Sets the sizes and brings the page up to date. */
  set(staff: Crews): void;
  /** Whether orders given on the grounds are part of this season. The forecasts leave them out. */
  orders(): boolean;
  /** The forecast of this season with some sizes, with the rest of the plan as it stands, and the one over the years. They throw once they are no longer wanted. */
  look(staff: Crews): Promise<CrewOutlook>;
  years(staff: Crews): Promise<Years>;
  /** Called with the lines of a new forecast as soon as they are shown. */
  shown(spoken: string): void;
}

/** The Staff tab: the size of each crew, the twelve days, and what the forecasts say of them. */
export interface StaffTab {
  /** Shows the sizes, and all that follows from them at once. */
  show(staff: Crews): void;
  /** Marks the forecasts as being worked out. */
  busy(say: string): void;
  /** Works out the forecasts of some sizes and shows them: this season first, then the years, then the other sizes. */
  expect(staff: Crews, signal: AbortSignal): Promise<void>;
}

/** Builds the Staff tab in its panel, and gives what brings it up to date. */
export function staffTab({ opening, policy, manager, set, orders, look, years, shown }: StaffHost): StaffTab {
  let staff: Crews = {};
  /** The manager's policy with some sizes over it. */
  const sized = (crews: Crews): Policy => withPlan(policy, { staff: crews }), byDay = opening.live, columns = CREWS.filter((crew) => crew !== 'maintenance' || byDay);
  const own = (): boolean => Object.keys(staff).length > 0;

  const rows = CREWS.map((crew) => {
    const cost = el('p', { class: 'cost' }), whose = el('p', { class: 'whose' }), few = el('p', { class: 'few soft' }, fewText(crew, byDay));
    const buttons = SIZES.map((size) => {
      const people = String(Math.round(crewSize(opening, sized({ [crew]: size }), crew).people)), b = el('button', { type: 'button', 'aria-label': `${S.sizes[size]}, ${people} people` }, S.sizes[size], el('small', {}, people));
      b.addEventListener('click', () => { if (sizeOf(staff, crew) !== size) set(withCrew(staff, crew, size)); });
      return b;
    });
    get('crew-list').append(el('div', { class: 'crew', 'data-crew': crew }, el('h3', {}, S.crews[crew]), cost, el('div', { class: 'sizes', role: 'group', 'aria-label': `${S.crews[crew]}, ${S.of}` }, ...buttons), few, whose));
    return (): void => {
      const size: Size = sizeOf(staff, crew), at = sized(staff);
      SIZES.forEach((s, i) => buttons[i]!.setAttribute('aria-pressed', String(s === size)));
      cost.textContent = crewText(crewSize(opening, at, crew));
      whose.textContent = whoseCrew(size, crewSize(opening, policy, crew).people, manager);
      whose.classList.toggle('own', size !== 'normal');
      if (crew === 'maintenance') few.textContent = `${fewText(crew, byDay)} ${wearText(wearFrom(at))}`;
    };
  });

  // The layout takes the table apart on a wide page, so its roles are named. Otherwise some browsers would no longer read it out as a table.
  const cells = Array.from({ length: T.calendar.seasonDays }, () => columns.map((crew) => ({ crew, cell: el('td', { role: 'cell' }) })));
  const table = el('table', { role: 'table', 'aria-labelledby': 'crew-days-title' },
    el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, el('th', { role: 'columnheader', scope: 'col' }, S.day), ...columns.map((crew) => el('th', { role: 'columnheader', scope: 'col' }, S.columns[crew])))),
    el('tbody', { role: 'rowgroup' }, ...cells.map((row, day) => el('tr', { role: 'row' }, el('th', { role: 'rowheader', scope: 'row', 'aria-label': dayText(day).long }, dayText(day).short), ...row.map(({ cell }) => cell)))));
  table.style.setProperty('--rows', String(columns.length + 1));
  get('crew-marks').append(table);

  for (const [id, text] of [['crews-title', S.title], ['crews-note', S.note], ['crew-days-title', S.days], ['crew-ideas-title', W.ideas], ['crew-ideas-note', S.ideasNote], ['crew-expect-title', W.expect], ['payroll-title', S.pay], ['opening-week-title', S.opening], ['crew-reset', S.reset]] as const) get(id).textContent = text;
  get('crew-days-note').append(...daysNote(byDay).map((line) => el('li', {}, line)));
  get('crew-reset').addEventListener('click', () => { if (own()) set({}); });

  /** What the simulation's rules say of one crew at some sizes, beside the forecast of them. */
  const facts = (found: CrewOutlook, crews: Crews, crew: Crew): CrewIdeaOutlook => {
    const at = sized(crews);
    return { season: found.season, crews: found.crews, people: crewSize(opening, at, crew).people, repair: repairCrews(opening, at).crews, wear: wearFrom(at) };
  };
  const ready = (id: string, ...children: HTMLElement[]): void => { get(id).replaceChildren(...children); get(id).setAttribute('aria-busy', 'false'); };

  return {
    show(now) {
      staff = now;
      for (const showRow of rows) showRow();
      get('repair-crews').textContent = openingText(repairCrews(opening, sized(staff)));
      get('crew-reset').setAttribute('aria-disabled', String(!own()));
    },
    busy(say) {
      for (const id of FORECASTS) get(id).setAttribute('aria-busy', 'true');
      get('crew-forecast-note').textContent = say;
    },
    async expect(at, signal) {
      const changed = Object.keys(at).length > 0, theirs = await look({}), mine = await look(at);
      signal.throwIfAborted();
      const lines = staffLines(mine, theirs, changed);
      ready('crew-forecast', ...lineRows(lines));
      ready('pay-list', ...lineRows(payrollLines(mine.crews.pay, theirs.crews.pay, changed)));
      cells.forEach((row, day) => { for (const { crew, cell } of row) {
        const figure = mine.crews.days[day]![crew]!, mark = markOf(crew, figure);
        cell.dataset.mark = mark;
        cell.replaceChildren(el('i', { 'aria-hidden': 'true' }), S.marks[mark], ' ', el('small', {}, figureText(crew, figure)));
      } });
      get('crew-marks').setAttribute('aria-busy', 'false');
      get('crew-forecast-note').textContent = staffNote(mine.season, manager, orders());
      const later = yearsLines(await years(at), await years({}), changed, W.theirSizes, S.these);
      signal.throwIfAborted();
      ready('crew-years', ...later.map((line) => el('p', {}, line)));
      shown(`${forecastSpoken(lines)} ${later.join(' ')}`);
      const ideas: HTMLElement[] = [];
      for (const idea of crewIdeas(at)) {
        const { title, lines: said } = crewIdeaText(idea, facts(await look(idea.staff), idea.staff, idea.crew), facts(mine, at, idea.crew));
        ideas.push(el('div', { 'data-crew': idea.crew }, el('dt', {}, title), ...said.map((line) => el('dd', {}, line))));
      }
      signal.throwIfAborted();
      ready('crew-idea-list', ...ideas);
    },
  };
}
