import { GRADE_LABELS, PLAN_LABELS as W, VENDOR_LABELS as V, foodText, forecastSpoken, gradeLines, rateIdeaText, rateLines, rateNotes, rateStepText, rateText, shabbyLine, standsLine, trapText, unhappyText, whoseRate, yearsNote } from '../labels.ts';
import type { Line, RateOutlook } from '../labels.ts';
import { el } from '../page.ts';
import type { FairState, Policy } from '@sim/core/types.ts';
import type { ManagerId } from '../settings.ts';
import { PLAN, heldRate, ratesWith, stepRate } from './plan.ts';
import { looksShabby, rateRules, standsOf } from './stands.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** The forecast lines as the page has them: the name and the figure on one row, and the sentence under them. */
export const lineRows = (lines: readonly Line[]): HTMLElement[] => lines.map(({ label, text, note }) => el('div', {}, el('dt', {}, label), el('dd', {}, text), ...(note ? [el('dd', { class: 'soft' }, note)] : [])));

/** The other rates the page tells about: a step down, a step up and the high one of plan.json, without the one that is chosen. */
export function rateIdeas(rate: number, managers: number): number[] {
  return [...new Set([stepRate(rate, -1, managers), stepRate(rate, 1, managers), heldRate(PLAN.ideas.rate / 100)])].filter((r) => r !== rate).sort((a, b) => a - b);
}

/** The two rates the slow trap is told of: a high one, which is the chosen rate when that is high already, and a lower one that has been worked out too. */
export function trapPair(rate: number, managers: number): { low: number; high: number } {
  const high = Math.max(rate, heldRate(PLAN.ideas.rate / 100));
  return { high, low: rate < high ? rate : managers < high ? managers : rateIdeas(rate, managers)[0]! };
}

/** What the page hands to the Vendors tab. */
export interface VendorsHost {
  opening: FairState;
  /** The manager's own policy for the fair, its id and the rate in it. */
  policy: Policy; manager: ManagerId; managers: number;
  /** Sets the rate and brings the page up to date. */
  set(rate: number): void;
  /** The forecast of a rate, with the rest of the plan as it stands. It throws once it is no longer wanted. */
  outlook(rate: number): Promise<RateOutlook>;
  /** Called with the lines of a new forecast as soon as they are shown. */
  shown(spoken: string): void;
}

/** The Vendors tab: the rate, the stands, and what the forecasts say of them. */
export interface VendorsTab {
  /** Shows a rate, and all that follows from it at once. */
  show(rate: number): void;
  /** Marks the forecasts as being worked out. */
  busy(say: string): void;
  /** Works out the forecasts of a rate and shows them, the one that was chosen first. */
  expect(rate: number): Promise<void>;
}

/** Builds the Vendors tab in its panel, and gives what brings it up to date. */
export function vendorsTab({ opening, policy, manager, managers, set, outlook, shown }: VendorsHost): VendorsTab {
  const { least, most } = PLAN.rate, lots = Object.keys(V.lots) as (keyof typeof V.lots)[], lists = standsOf(opening);
  let rate = managers;
  const button = (way: -1 | 1): HTMLButtonElement => {
    const b = el('button', { type: 'button', 'aria-label': rateStepText(way) }, way > 0 ? '+' : '\u2212');
    b.addEventListener('click', () => { const next = stepRate(rate, way, managers); if (next !== rate) set(next); });
    return b;
  };
  const less = button(-1), more = button(1), output = el('output', { 'aria-label': V.spoken }), whose = el('small', { class: 'whose' });
  get('commission').append(el('div', {}, el('h2', { id: 'commission-title' }, V.rate), el('small', {}, V.rateNote)), el('div', { class: 'hand' }, less, output, more), whose);
  const row = ratesWith(managers).map((r) => {
    const b = el('button', { type: 'button', 'aria-label': `${rateText(r)}${r === managers ? `, ${V.managersOwn}` : ''}` }, rateText(r), ...(r === managers ? [el('small', {}, V.managers)] : []));
    b.addEventListener('click', () => { if (r !== rate) set(r); });
    return { r, b };
  });
  get('rates').setAttribute('aria-label', V.row);
  get('rates').append(...row.map(({ b }) => b));
  get('stands-title').textContent = V.stands;
  get('stands-line').textContent = [standsLine(lists), ...(looksShabby(opening, policy) ? [shabbyLine()] : [])].join(' ');
  const unhappy = lists.map((list) => {
    const { grade, count, foods } = list, moods = el('small', {});
    const table = el('table', {}, el('thead', {}, el('tr', {}, ...[V.food, V.count, ...lots.map((lot) => V.lots[lot])].map((name) => el('th', { scope: 'col' }, name)))),
      el('tbody', {}, ...foods.map((f) => el('tr', {}, el('th', { scope: 'row' }, foodText(f.food)), el('td', {}, String(f.count)), ...lots.map((lot) => el('td', {}, String(f.where[lot])))))));
    get('grades').append(el('details', { 'data-grade': String(grade) }, el('summary', {}, `${count} ${count === 1 ? GRADE_LABELS[grade]!.one : GRADE_LABELS[grade]!.many}`, moods), ...gradeLines(list).map((line) => el('p', { class: 'soft' }, line)), table));
    return { grade, count, moods };
  });
  get('rate-ideas-title').textContent = W.ideas;
  get('trap-title').textContent = V.trap;
  get('rate-reset').textContent = V.reset;
  get('rate-reset').addEventListener('click', () => { if (rate !== managers) set(managers); });

  return {
    show(now) {
      rate = now;
      output.textContent = rateText(rate);
      whose.textContent = whoseRate(rate, managers, manager);
      whose.classList.toggle('own', rate !== managers);
      less.setAttribute('aria-disabled', String(rate <= least / 100));
      more.setAttribute('aria-disabled', String(rate >= most / 100));
      for (const { r, b } of row) b.setAttribute('aria-pressed', String(r === rate));
      get('rate-notes').replaceChildren(...rateNotes(rateRules(opening, policy, rate), opening.reputation).map((line) => el('li', {}, line)));
      get('rate-reset').setAttribute('aria-disabled', String(rate === managers));
    },
    busy(say) {
      for (const id of ['rate-forecast', 'rate-idea-list', 'trap']) get(id).setAttribute('aria-busy', 'true');
      // The figures still on the page are of the rate before, so the heading names no rate until the new ones are there.
      get('rate-expect-title').textContent = `${W.expect}. ${say}`;
    },
    async expect(at) {
      const theirs = await outlook(managers), mine = await outlook(at);
      const groups = rateLines(mine, theirs, lists), box = get('rate-forecast');
      box.replaceChildren(...groups.flatMap(({ title, lines }) => [el('h3', {}, title), el('dl', { class: 'forecast' }, ...lineRows(lines))]));
      box.setAttribute('aria-busy', 'false');
      get('rate-expect-title').textContent = `${W.expect} at ${rateText(at)}`;
      get('rate-forecast-note').textContent = yearsNote(mine.years, manager);
      for (const { grade, count, moods } of unhappy) moods.textContent = unhappyText(mine.stands.unhappy[grade]!, count);
      shown(forecastSpoken(groups.flatMap((g) => g.lines)));
      const known = new Map([[managers, theirs], [at, mine]]), ideas: HTMLElement[] = [];
      for (const idea of rateIdeas(at, managers)) {
        const found = await outlook(idea), { title, lines } = rateIdeaText(found, mine);
        known.set(idea, found);
        ideas.push(el('div', {}, el('dt', {}, title), ...lines.map((line) => el('dd', {}, line))));
      }
      get('rate-idea-list').replaceChildren(...ideas);
      get('rate-idea-list').setAttribute('aria-busy', 'false');
      const { low, high } = trapPair(at, managers), text = trapText(known.get(low)!, known.get(high)!);
      get('trap').hidden = text === null;
      get('trap-text').textContent = text ?? '';
      get('trap').setAttribute('aria-busy', 'false');
    },
  };
}
