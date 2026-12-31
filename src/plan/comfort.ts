import { COMFORT_LABELS as C, PLAN_LABELS as W, ZONE_LABELS, attendantLines, attendantsText, buildingsText, comfortBill, comfortIdeaText, comfortLines, comfortNote, conditionLine, coolingLines, forecastSpoken, hotDaysLine, noRestroomsText, restroomLines, unitsText, waitCells, whoseComfort, yearsLines, zoneCover } from '../labels.ts';
import type { ComfortOutlook } from '../labels.ts';
import { el } from '../page.ts';
import type { FairState, Policy } from '@sim/core/types.ts';
import type { ManagerId } from '../settings.ts';
import { attendantPay, comfortFacts, comfortIdeas, heldAttendants, managersAttendants, unitBill, waitMark } from './care.ts';
import { stepStations, stepUnits, withPlan } from './plan.ts';
import { RELIEF, ownComfort } from './relief.ts';
import type { DayKind, FullComfort } from './relief.ts';
import { stepper } from './security.ts';
import { lineRows } from './vendors.ts';
import type { Years } from './years.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const FORECASTS = ['com-forecast', 'com-years', 'cool-hot', 'room-table', 'room-clean', 'com-bill-list', 'com-idea-list'], KINDS: readonly DayKind[] = ['week', 'weekend'];

/** What the page hands to the Comfort tab. */
export interface ComfortHost {
  opening: FairState;
  /** The manager's own policy for the fair, his id, and the comfort in it. */
  policy: Policy; manager: ManagerId; managers: FullComfort;
  /** Sets the comfort and brings the page up to date. */
  set(comfort: FullComfort): void;
  /** Whether orders given on the grounds are part of this season. The forecasts leave them out. */
  orders(): boolean;
  /** The forecast of this season with some comfort, with the rest of the plan as it stands, and the one over the years. They throw once they are no longer wanted. */
  look(comfort: FullComfort): Promise<ComfortOutlook>;
  years(comfort: FullComfort): Promise<Years>;
  /** Called with the lines of a new forecast as soon as they are shown. */
  shown(spoken: string): void;
}

/** The Comfort tab: cooling stations, portable restroom units and attendants, and what the forecasts say of them. */
export interface ComfortTab {
  /** Shows some comfort, and all that follows from it at once. */
  show(comfort: FullComfort): void;
  /** Marks the forecasts as being worked out. */
  busy(say: string): void;
  /** Works out the forecasts of some comfort and shows them: this season first, then the years, then the changes the player might make. */
  expect(comfort: FullComfort, signal: AbortSignal): Promise<void>;
}

/** Builds the Comfort tab in its panel, and gives what brings it up to date. */
export function comfortTab({ opening, policy, manager, managers, set, orders, look, years, shown }: ComfortHost): ComfortTab {
  let now = managers;
  const own = (comfort: FullComfort): boolean => ownComfort(comfort, managers) !== undefined, facts = comfortFacts(opening), crew = managersAttendants(opening, policy), { stations: S, units: U, attendants: A } = RELIEF;
  const swap = (list: readonly number[], zone: number, n: number): number[] => list.map((x, z) => (z === zone ? n : x)), theirs = (changed: boolean, n: number): string => (changed ? `${C.managers} ${n}` : '');

  const cool = ZONE_LABELS.map((name, zone) => {
    const hand = stepper(`${name}, ${C.cooling.toLowerCase()}`, `${C.less}: ${name}`, `${C.more}: ${name}`, (way) => { const n = stepStations(now.stations[zone]!, way); if (n !== now.stations[zone]) set({ ...now, stations: swap(now.stations, zone, n) }); }), his = el('small', { class: 'theirs' });
    get('cool-zones').append(el('div', { class: 'zone' }, el('div', {}, el('h3', {}, name), el('small', {}, zoneCover(zone, facts)), his), hand.hand));
    return { hand, his };
  });
  const runs = [false, true].map((daily) => { const b = el('button', { type: 'button' }, daily ? C.daily : C.hotOnly); b.addEventListener('click', () => { if (now.daily !== daily) set({ ...now, daily }); }); return { daily, b }; });
  get('cool-runs').append(...runs.map(({ b }) => b));

  // A phone takes the rows apart, so the roles of the table are named, as on the Security tab.
  const td = (attributes: Record<string, string>, ...inside: (Node | string)[]): HTMLElement => el('td', { role: 'cell', ...attributes }, ...inside), th = (...name: (Node | string)[]): HTMLElement => el('th', { role: 'columnheader', scope: 'col' }, ...name);
  const rooms = facts.buildings?.map((buildings, zone) => {
    const name = ZONE_LABELS[zone]!, his = el('small', { class: 'theirs' }), cells = ([C.week, C.weekend, C.peak] as const).map((day) => td({ class: 'wait', 'data-day': day }));
    const hand = stepper(`${name}, ${C.units.toLowerCase()}`, `${C.fewerUnits}: ${name}`, `${C.moreUnits}: ${name}`, (way) => { const n = stepUnits(now.units[zone]!, way, managers.units[zone]!); if (n !== now.units[zone]) set({ ...now, units: swap(now.units, zone, n) }); });
    return { hand, his, cells, row: el('tr', { role: 'row' }, el('th', { role: 'rowheader', scope: 'row' }, name, el('small', {}, buildingsText(buildings)), his), td({ class: 'set' }, hand.hand), ...cells) };
  }) ?? [];
  if (rooms.length > 0) get('room-table').append(el('table', { role: 'table', 'aria-labelledby': 'room-title' },
    el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, ...[C.zone, C.units, C.week, C.weekend, C.peak].map((name) => th(name)))), el('tbody', { role: 'rowgroup' }, ...rooms.map((r) => r.row))));

  const crews = KINDS.map((kind) => {
    const move = (by: number): void => { const from = heldAttendants(now.attendants[kind], crew[kind]), to = heldAttendants(from + by, crew[kind]); if (to !== from) set({ ...now, attendants: { ...now.attendants, [kind]: to } }); };
    const jump = (way: -1 | 1): HTMLButtonElement => { const b = el('button', { type: 'button', 'aria-label': `${A.jump} ${way < 0 ? C.fewer : C.extra}: ${C.kinds[kind]}` }, `${way < 0 ? '\u2212' : '+'}${A.jump}`); b.addEventListener('click', () => move(way * A.jump)); return b; };
    const hand = stepper(`${C.attendants}, ${C.kinds[kind]}`, `1 ${C.fewer.slice(0, -1)}: ${C.kinds[kind]}`, `1 ${C.extra.slice(0, -1)}: ${C.kinds[kind]}`, (way) => move(way * A.by)), pay = el('small', {}), his = el('small', { class: 'theirs' }), less = jump(-1), more = jump(1);
    hand.hand.replaceChildren(less, ...hand.hand.children, more);
    get('tend-days').append(el('div', { class: 'zone' }, el('div', {}, el('h3', {}, C.kinds[kind]), pay, his), hand.hand));
    return { kind, hand, pay, his, less, more };
  });

  for (const [id, text] of [['cool-title', C.cooling], ['cool-note', C.coolingNote], ['cool-runs-title', C.runs], ['room-title', C.restrooms], ['room-note', facts.buildings ? C.restroomsNote : noRestroomsText(facts)], ['tend-title', C.attendants], ['com-ideas-title', W.ideas], ['com-ideas-note', C.ideasNote], ['com-expect-title', W.expect], ['com-bill-title', C.bill], ['com-reset', C.reset]] as const) get(id).textContent = text;
  const list = (id: string, lines: readonly string[]): void => { get(id).replaceChildren(...lines.map((line) => el('li', {}, line))); };
  list('cool-lines', coolingLines(facts)); list('room-lines', facts.buildings ? restroomLines(facts) : []); list('tend-lines', attendantLines());
  for (const id of ['room-whose', 'room-table', 'room-all', 'room-lines', 'com-attendants']) get(id).hidden = facts.buildings === null;
  get('com-reset').addEventListener('click', () => { if (own(now)) set(managers); });

  const ready = (id: string, ...children: (Node | string)[]): void => { get(id).replaceChildren(...children); get(id).setAttribute('aria-busy', 'false'); };
  const whose = (id: string, changed: boolean, what: 'stations' | 'units' | 'attendants'): void => { get(id).textContent = whoseComfort(changed, what, manager); get(id).classList.toggle('own', changed); };

  return {
    show(comfort) {
      now = comfort;
      const mine = ownComfort(now, managers);
      whose('cool-whose', mine?.stations !== undefined || mine?.daily !== undefined, 'stations'); whose('room-whose', mine?.units !== undefined, 'units'); whose('tend-whose', mine?.attendants !== undefined, 'attendants');
      cool.forEach(({ hand, his }, zone) => { const n = now.stations[zone]!, changed = n !== managers.stations[zone]; hand.show(n, changed, S.least, S.most); his.textContent = theirs(changed, managers.stations[zone]!); });
      for (const { daily, b } of runs) b.setAttribute('aria-pressed', String(daily === now.daily));
      rooms.forEach(({ hand, his }, zone) => { const n = now.units[zone]!, changed = n !== managers.units[zone]; hand.show(n, changed, U.least, U.most); his.textContent = theirs(changed, managers.units[zone]!); });
      get('room-all').textContent = unitsText(unitBill(withPlan(policy, { comfort: { units: now.units } })));
      for (const { kind, hand, pay, his, less, more } of crews) {
        const by = heldAttendants(now.attendants[kind], crew[kind]), people = crew[kind] + by, least = crew[kind] + heldAttendants(-Infinity, crew[kind]), most = crew[kind] + A.more;
        hand.show(people, by !== 0, least, most);
        less.setAttribute('aria-disabled', String(people <= least)); more.setAttribute('aria-disabled', String(people >= most));
        pay.textContent = attendantsText(people, attendantPay(people)); his.textContent = theirs(by !== 0, crew[kind]);
      }
      get('com-reset').setAttribute('aria-disabled', String(!own(now)));
    },
    busy(say) {
      for (const id of FORECASTS) get(id).setAttribute('aria-busy', 'true');
      get('com-forecast-note').textContent = say;
    },
    async expect(at, signal) {
      const changed = own(at), his = await look(managers), mine = await look(at), { restrooms } = mine.comfort;
      signal.throwIfAborted();
      const lines = comfortLines(mine, his, changed);
      ready('com-forecast', ...lineRows(lines));
      ready('com-bill-list', ...lineRows(comfortBill(mine.comfort.bill, his.comfort.bill, at, changed)));
      ready('cool-hot', hotDaysLine(mine.comfort));
      rooms.forEach(({ cells }, zone) => {
        waitCells(restrooms!.zones[zone]!).forEach(({ minutes, text, when }, i) => { const mark = waitMark(minutes); cells[i]!.dataset.mark = mark; cells[i]!.replaceChildren(el('b', {}, text), el('span', { class: 'mark' }, el('i', { 'aria-hidden': 'true' }), C.marks[mark]), ...(when ? [' ', el('span', { class: 'when' }, when)] : [])); });
      });
      get('room-table').setAttribute('aria-busy', 'false');
      ready('room-clean', restrooms ? conditionLine(restrooms) : '');
      get('com-forecast-note').textContent = comfortNote(mine.season, manager, orders());
      const later = yearsLines(await years(at), await years(managers), changed, W.theirComfort, C.these);
      signal.throwIfAborted();
      ready('com-years', ...later.map((line) => el('p', {}, line)));
      shown(`${forecastSpoken(lines)} ${later.join(' ')}`);
      const ideas: HTMLElement[] = [];
      for (const idea of comfortIdeas(at, restrooms)) { const { title, lines: said } = comfortIdeaText(idea, await look(idea.comfort), mine); ideas.push(el('div', {}, el('dt', {}, title), ...said.map((line) => el('dd', {}, line)))); }
      signal.throwIfAborted();
      ready('com-idea-list', ...ideas);
    },
  };
}
