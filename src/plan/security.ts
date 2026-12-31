import { NIGHT_LABELS, PLAN_LABELS as W, SECURITY_LABELS as S, ZONE_LABELS, atHour, bothRulesText, coverText, curfewText, dayPatrolNote, forecastSpoken, nightRuleText, securityBill, securityIdeaText, securityLines, securityNote, warningSteps, weightName, weightNote, whoseNight, whosePatrol, yearsLines } from '../labels.ts';
import type { SecurityOutlook } from '../labels.ts';
import { formatCount, formatMoney, formatPercent } from '../format.ts';
import { el } from '../page.ts';
import type { Policy } from '@sim/core/types.ts';
import type { ManagerId } from '../settings.ts';
import { KINDS, coverMark, nightPlan, securityIdeas } from './nights.ts';
import { PLAN, RULES, TEEN_HOURS, ownSecurity, stepDay, stepNight, waysFor, withPlan } from './plan.ts';
import type { FullSecurity } from './plan.ts';
import { lineRows } from './vendors.ts';
import type { Years } from './years.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const FORECASTS = ['guard-forecast', 'guard-years', 'night-table', 'patrol-need', 'guard-bill-list', 'guard-idea-list'], SATURDAY = 2;

/** What the page hands to the Security tab. */
export interface SecurityHost {
  /** The manager's own policy for the fair, his id, and the security in it. */
  policy: Policy; manager: ManagerId; managers: FullSecurity;
  /** Sets the security and brings the page up to date. */
  set(security: FullSecurity): void;
  /** Whether orders given on the grounds are part of this season. The forecasts leave them out. */
  orders(): boolean;
  /** The forecast of this season with some security, with the rest of the plan as it stands, and the one over the years. They throw once they are no longer wanted. */
  look(security: FullSecurity): Promise<SecurityOutlook>;
  years(security: FullSecurity): Promise<Years>;
  /** Called with the lines of a new forecast as soon as they are shown. */
  shown(spoken: string): void;
}

/** The Security tab: the day patrol, the night plan, the rules for the night, and what the forecasts say of them. */
export interface SecurityTab {
  /** Shows some security, and all that follows from it at once. */
  show(security: FullSecurity): void;
  /** Marks the forecasts as being worked out. */
  busy(say: string): void;
  /** Works out the forecasts of some security and shows them: this season first, then the years, then the changes the player might make. */
  expect(security: FullSecurity, signal: AbortSignal): Promise<void>;
}

/** A minus, a number and a plus. Gives them, and what shows a number in them. */
export function stepper(name: string, less: string, more: string, step: (way: -1 | 1) => void): { hand: HTMLElement; show(n: number, own: boolean, least: number, most: number): void } {
  const button = (way: -1 | 1): HTMLButtonElement => { const b = el('button', { type: 'button', 'aria-label': way < 0 ? less : more }, way < 0 ? '\u2212' : '+'); b.addEventListener('click', () => step(way)); return b; };
  const fewer = button(-1), extra = button(1), output = el('output', { 'aria-label': name });
  return { hand: el('div', { class: 'hand' }, fewer, output, extra), show(n, own, least, most) {
    output.textContent = formatCount(n);
    output.classList.toggle('own', own);
    fewer.setAttribute('aria-disabled', String(n <= least));
    extra.setAttribute('aria-disabled', String(n >= most));
  } };
}

/** Builds the Security tab in its panel, and gives what brings it up to date. */
export function securityTab({ policy, manager, managers, set, orders, look, years, shown }: SecurityHost): SecurityTab {
  let now = managers;
  const own = (security: FullSecurity): boolean => ownSecurity(security, managers) !== undefined, planOf = (security: FullSecurity) => nightPlan(withPlan(policy, { security }));

  const patrol = stepper(S.daySpoken, S.dayLess, S.dayMore, (way) => { const day = stepDay(now.day, way, managers.day); if (day !== now.day) set({ ...now, day }); });
  const dayText = el('small', {}), dayWhose = el('small', { class: 'whose' });
  get('day-patrol').append(el('div', {}, el('h2', { id: 'patrol-title' }, S.day), dayText), patrol.hand, dayWhose);

  // An older address can ask for the balanced manager's weighting under another one. That has a button too, which shows once it is in use.
  const ways = [...new Set([...waysFor(managers.weight), 'busy' as const])].map((weight) => {
    const b = el('button', { type: 'button' }, weightName(weight, managers.weight), el('small', {}, `${weightNote(weight)}${weight === managers.weight && weight === 'even' ? ` ${S.theirs}` : ''}`));
    b.addEventListener('click', () => { if (now.weight !== weight) set({ ...now, weight }); });
    b.hidden = !waysFor(managers.weight).includes(weight);
    return { weight, b };
  });
  get('night-weights').setAttribute('aria-label', S.weighting);
  get('night-weights').append(...ways.map(({ b }) => b));

  // On a phone the layout takes the rows apart, so the roles of the table are named. Otherwise some browsers would no longer read it out as one.
  const th = (role: string, scope: string, ...inside: (Node | string)[]): HTMLElement => el('th', { role, scope }, ...inside), td = (attributes: Record<string, string>, ...inside: (Node | string)[]): HTMLElement => el('td', { role: 'cell', ...attributes }, ...inside);
  const shares = KINDS.map(() => el('small', {})), marked = (day: string): Record<string, string> => ({ 'data-day': day });
  const zones = ZONE_LABELS.map((name, zone) => {
    const hand = stepper(`${name}, ${S.set.toLowerCase()}`, `${S.less}: ${name}`, `${S.more}: ${name}`, (way) => { const n = stepNight(now.night[zone]!, way); if (n !== now.night[zone]) set({ ...now, night: now.night.map((x, z) => (z === zone ? n : x)) }); });
    const theirs = el('small', { class: 'theirs' }), cells = NIGHT_LABELS.map(({ short }) => { const count = el('b', {}), mark = el('span', { class: 'mark' }); return { cell: td(marked(short), count, mark), count, mark }; }), packed = td({ class: 'packed', 'data-day': S.packed });
    return { hand, theirs, cells, packed, row: el('tr', { role: 'row' }, th('rowheader', 'row', name, theirs), td({ class: 'set' }, hand.hand), ...cells.map((c) => c.cell), packed) };
  });
  const sums = ([[S.all, 'all'], [S.cost, 'cost']] as const).map(([name, of]) => { const cells = NIGHT_LABELS.map(({ short }) => td(marked(short))); return { of, cells, row: el('tr', { role: 'row' }, th('rowheader', 'row', name), td({ class: 'none' }), ...cells, td({ class: 'none' })) }; });
  get('night-table').append(el('table', { role: 'table', 'aria-labelledby': 'night-title' },
    el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, ...[S.zone, S.set].map((name) => th('columnheader', 'col', name)), ...NIGHT_LABELS.map(({ short, long }, kind) => el('th', { role: 'columnheader', scope: 'col', 'aria-label': long }, short, shares[kind]!)), th('columnheader', 'col', S.packed))),
    el('tbody', { role: 'rowgroup' }, ...zones.map((z) => z.row)), el('tfoot', { role: 'rowgroup' }, ...sums.map((s) => s.row))));
  get('night-notes').append(...S.tableNote.map((line) => el('li', {}, line)));

  const switches = RULES.map((rule) => {
    const name = el('h3', { id: `rule-${rule}` }), price = el('p', { class: 'cost' }), text = el('p', { id: `rule-${rule}-text`, class: 'soft' }), b = el('button', { type: 'button', role: 'switch', 'aria-labelledby': `rule-${rule}`, 'aria-describedby': `rule-${rule}-text` });
    b.addEventListener('click', () => set({ ...now, rules: { ...now.rules, [rule]: !now.rules[rule] } }));
    get('rule-list').append(el('div', { class: 'rule', 'data-rule': rule }, name, price, b, text));
    return { rule, b, name, price, text };
  });
  // The two rules about teens can start at three hours. The chaperone rule shows its hours while it is on, and the curfew is off or has one.
  const hourButton = (hour: number | null, pick: () => void): { hour: number | null; b: HTMLButtonElement } => { const b = el('button', { type: 'button' }, hour === null ? S.off : atHour(hour)); b.addEventListener('click', pick); return { hour, b }; };
  const from = TEEN_HOURS.map((hour) => hourButton(hour, () => { if (now.chaperoneHour !== hour) set({ ...now, chaperoneHour: hour }); }));
  const home = [null, ...TEEN_HOURS].map((hour) => hourButton(hour, () => { if (now.curfew !== hour) set({ ...now, curfew: hour }); }));
  const fromRow = el('div', { class: 'hours', role: 'group', 'aria-label': S.chaperoneAt }, ...from.map((h) => h.b)), curfewName = el('h3', {}), curfewPrice = el('p', { class: 'cost' }), curfewLine = el('p', { class: 'soft' }), both = el('p', { id: 'both-rules', role: 'status' });
  switches.find(({ rule }) => rule === 'chaperone')!.text.after(fromRow);
  get('rule-list').querySelector('[data-rule="chaperone"]')!.after(el('div', { class: 'rule', 'data-rule': 'curfew' }, curfewName, curfewPrice, el('div', { class: 'hours', role: 'group', 'aria-label': S.curfewAt }, ...home.map((h) => h.b)), curfewLine, both));

  for (const [id, text] of [['night-title', S.night], ['rules-title', S.rules], ['rules-note', S.rulesNote], ['guard-expect-title', W.expect], ['guard-bill-title', S.bill], ['wrong-title', S.wrong], ['wrong-note', S.wrongNote], ['wrong-can', S.can], ['guard-ideas-title', W.ideas], ['guard-ideas-note', S.ideasNote], ['guard-open', S.open], ['guard-run-link', W.run], ['guard-reset', S.reset], ['patrol-few', S.dayFew]] as const) get(id).textContent = text;
  get('warnings').append(...warningSteps().map((line) => el('li', {}, line)));
  get('wrong-actions').append(...S.actions.map(([name, line]) => el('li', {}, el('strong', {}, `${name}. `), line!)));
  get('guard-reset').addEventListener('click', () => { if (own(now)) set(managers); });

  const ready = (id: string, ...children: HTMLElement[]): void => { get(id).replaceChildren(...children); get(id).setAttribute('aria-busy', 'false'); };

  return {
    show(security) {
      now = security;
      const { kinds, dayCost } = planOf(now), { security: { byDay } } = withPlan(policy, { security: now }), whose = get('night-whose');
      patrol.show(now.day, now.day !== managers.day, PLAN.security.day.least, PLAN.security.day.most);
      dayText.textContent = `${S.dayNote} ${formatMoney(dayCost)} a day.`;
      dayWhose.textContent = whosePatrol(now.day, managers.day, manager);
      dayWhose.classList.toggle('own', now.day !== managers.day);
      whose.textContent = whoseNight(now, managers, manager);
      whose.classList.toggle('own', now.weight !== managers.weight || now.night.some((n, zone) => n !== managers.night[zone]));
      for (const { weight, b } of ways) { b.setAttribute('aria-pressed', String(weight === now.weight)); if (weight === now.weight) b.hidden = false; }
      shares.forEach((share, kind) => { share.textContent = formatPercent(byDay[kind as 0]); });
      zones.forEach(({ hand, theirs, cells }, zone) => {
        const n = now.night[zone]!, changed = n !== managers.night[zone];
        hand.show(n, changed, PLAN.security.night.least, PLAN.security.night.most);
        theirs.textContent = changed ? `${S.managers} ${formatCount(managers.night[zone]!)}` : '';
        cells.forEach(({ count }, kind) => { count.textContent = formatCount(kinds[kind]!.officers[zone]!); });
      });
      for (const { of, cells } of sums) cells.forEach((cell, kind) => { cell.textContent = of === 'all' ? formatCount(kinds[kind]!.all) : formatMoney(kinds[kind]!.cost); });
      for (const { rule, b, name, price, text } of switches) {
        const said = nightRuleText(rule, now);
        b.setAttribute('aria-checked', String(now.rules[rule]));
        b.textContent = now.rules[rule] ? S.on : S.off;
        name.textContent = said.name; price.textContent = said.price; text.textContent = said.text;
      }
      fromRow.hidden = !now.rules.chaperone;
      for (const [list, hour] of [[from, now.chaperoneHour], [home, now.curfew]] as const) for (const h of list) h.b.setAttribute('aria-pressed', String(h.hour === hour));
      const curfew = curfewText(now);
      curfewName.textContent = curfew.name; curfewPrice.textContent = curfew.price; curfewLine.textContent = curfew.text;
      both.textContent = bothRulesText(now);
      get('guard-reset').setAttribute('aria-disabled', String(!own(now)));
    },
    busy(say) {
      for (const id of FORECASTS) get(id).setAttribute('aria-busy', 'true');
      get('guard-forecast-note').textContent = say;
    },
    async expect(at, signal) {
      const changed = own(at), theirs = await look(managers), mine = await look(at), { nights } = mine;
      signal.throwIfAborted();
      const lines = securityLines(mine, theirs, changed), saturday = planOf(at).kinds[SATURDAY]!.officers;
      ready('guard-forecast', ...lineRows(lines));
      ready('guard-bill-list', ...lineRows(securityBill(nights.bill, theirs.nights.bill, at, changed)));
      const sign = (tension: number): (Node | string)[] => [el('i', { 'aria-hidden': 'true' }), S.marks[coverMark(tension)]];
      zones.forEach(({ cells, packed }, zone) => {
        cells.forEach(({ cell, mark }, kind) => { const tension = nights.kinds[kind]![zone]!; cell.dataset.mark = coverMark(tension); mark.replaceChildren(...sign(tension)); });
        const p = nights.packed[zone]!, text = coverText(p, saturday[zone]!);
        packed.dataset.mark = coverMark(p.tension);
        packed.replaceChildren(el('span', { class: 'mark' }, ...sign(p.tension)), ...(text ? [' ', el('small', {}, text)] : []));
      });
      get('night-table').setAttribute('aria-busy', 'false');
      get('patrol-need').textContent = dayPatrolNote(nights);
      get('patrol-need').setAttribute('aria-busy', 'false');
      get('guard-forecast-note').textContent = securityNote(mine.season, manager, orders());
      const later = yearsLines(await years(at), await years(managers), changed, W.theirSecurity, S.these);
      signal.throwIfAborted();
      ready('guard-years', ...later.map((line) => el('p', {}, line)));
      shown(`${forecastSpoken(lines)} ${later.join(' ')}`);
      const ideas: HTMLElement[] = [];
      for (const idea of securityIdeas(at, nights.busiest)) {
        const { title, lines: said } = securityIdeaText(idea, await look(idea.security), mine);
        ideas.push(el('div', {}, el('dt', {}, title), ...said.map((line) => el('dd', {}, line))));
      }
      signal.throwIfAborted();
      ready('guard-idea-list', ...ideas);
    },
  };
}
