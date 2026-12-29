import type { Department } from '@sim/core/day.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatHour, formatMoney } from '../format.ts';
import { CHANGE_LABELS as WORDS, DEPARTMENT_LABELS, MOOD_LABELS, ZONE_LABELS } from '../labels.ts';
import { el } from '../page.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';
import type { DayController } from './controller.ts';
import { canGive, costOf, holdsFrom, keyOf, standing } from './orders.ts';
import type { Given, Order, Standing } from './orders.ts';
import { DAY } from './settings.ts';

const DEPARTMENTS = Object.keys(DEPARTMENT_LABELS) as Department[];
const hourText = (hour: number): string => formatHour(FIRST_HOUR + hour);

/** What a change costs, in words. */
export const costText = (cost: number): string => (Math.abs(cost) < 0.5 ? WORDS.free : cost > 0 ? `${WORDS.costs} ${formatMoney(cost)}` : `${WORDS.saves} ${formatMoney(-cost)}`);

/** When a change takes hold and what it costs. */
const holdText = (hour: number, cost: number): string => `${WORDS.from} ${hourText(hour)}, ${costText(cost)}`;

/** A number with a button on each side. It shows what is planned, and what stands now if that differs. */
interface Stepper { row: HTMLElement; name: HTMLElement; note: HTMLElement; value: HTMLElement; less: HTMLButtonElement; more: HTMLButtonElement }

/** The panel of things a manager changes on the day. It shows where each one stands and gives orders to the controller. */
export class ChangesPanel {
  readonly body = el('div', { class: 'scroll' });
  private readonly day: DayController;
  private readonly changed: () => void;
  private readonly places: readonly string[];
  private readonly list = el('ul', { class: 'given', 'aria-live': 'polite' });
  /** What still holds of the day before. */
  private readonly carried = el('div', { id: 'change-carried', hidden: '' });
  private readonly controls = el('div');
  private readonly shut = el('p', { class: 'soft', hidden: '' }, WORDS.shut);
  private readonly sums: Record<string, HTMLElement> = {};
  private readonly officers: Stepper[];
  private readonly crews: Stepper[];
  private readonly lots: Stepper;
  private readonly staffNow = el('dl', { class: 'rows' });
  private readonly staffFrom = this.choice(WORDS.of, DEPARTMENTS.map((d) => [d, DEPARTMENT_LABELS[d]]));
  private readonly staffTo = this.choice(WORDS.to, DEPARTMENTS.map((d) => [d, DEPARTMENT_LABELS[d]]));
  private readonly staffCount: HTMLSelectElement;
  private readonly staffGo = el('button', { type: 'button', id: 'staff-go' }, WORDS.move);
  private readonly coolZone = this.zoneChoice();
  private readonly coolNote = el('p', { class: 'soft' });
  private readonly coolGo = el('button', { type: 'button', id: 'cool-go' }, WORDS.coolOpen);
  private readonly shutZone = this.zoneChoice();
  private readonly shutGo = el('button', { type: 'button', id: 'zone-go' }, WORDS.closeZone);
  private readonly closeHour = this.choice(WORDS.closeAt, []);
  private readonly closeGo = el('button', { type: 'button', id: 'close-go' }, WORDS.set);
  private readonly crewNote = el('p', { class: 'soft' }, WORDS.crewNote);
  private readonly holds: HTMLElement[] = [];
  private readonly dialog = el('dialog', { id: 'day-ask', class: 'card' });
  private seen = -1;

  /** Builds the panel. `places` are the names of the six zones on the map, and `changed` is called after an order is given or taken back. */
  constructor(day: DayController, places: readonly string[], changed: () => void) {
    this.day = day; this.places = places; this.changed = changed;
    const { staff } = DAY.steps, people = Array.from({ length: 10 }, (_, i) => String((i + 1) * staff));
    this.staffCount = this.choice(WORDS.people, people.map((n) => [n, n]));
    this.staffTo.value = 'sanitation';
    this.officers = ZONE_LABELS.map((name, zone) => this.stepper(name, (to) => ({ kind: 'officers', zone, to }), DAY.steps.officers));
    this.lots = this.stepper(WORDS.lotsRunning, (to) => ({ kind: 'lots', to }), DAY.steps.lots);
    this.crews = T.chairlift.stations.map((zone, station) => this.stepper(ZONE_LABELS[zone]!, (to) => ({ kind: 'crew', station, to }), T.chairlift.fullCrew));
    this.controls.append(
      this.part('officers', WORDS.officers, WORDS.officersNote, ...this.officers.map((s) => s.row)),
      this.part('staff', WORDS.staff, WORDS.staffNote, this.staffNow, el('div', { class: 'ask' }, this.staffCount, this.staffFrom, this.staffTo, this.staffGo), this.hold()),
      this.part('lots', WORDS.lots, WORDS.lotsNote, this.lots.row),
      this.part('cool', WORDS.cool, this.coolNote, el('div', { class: 'ask' }, this.coolZone, this.coolGo), this.hold()),
      this.part('zones', WORDS.zones, WORDS.zonesNote, el('div', { class: 'ask' }, this.shutZone, this.shutGo), this.hold()),
      this.part('grounds', WORDS.grounds, WORDS.groundsNote, el('div', { class: 'ask' }, this.closeHour, this.closeGo)),
      this.part('crew', WORDS.crew, this.crewNote, ...this.crews.map((s) => s.row)),
    );
    this.body.append(el('section', { class: 'first' }, this.carried, el('h3', {}, WORDS.today), this.list), this.shut, this.controls, this.dialog);

    this.staffGo.addEventListener('click', () => this.give(this.staffOrder()));
    this.coolGo.addEventListener('click', () => this.give({ kind: 'cool', zone: Number(this.coolZone.value) }));
    this.shutGo.addEventListener('click', () => this.ask(`${ZONE_LABELS[Number(this.shutZone.value)]}. ${WORDS.askZone}`, { kind: 'closeZone', zone: Number(this.shutZone.value) }));
    this.closeGo.addEventListener('click', () => { const hour = Number(this.closeHour.value); this.ask(`${hourText(hour)}. ${WORDS.askGrounds}`, { kind: 'closeGrounds', hour }); });
    for (const s of [this.staffFrom, this.staffTo, this.staffCount, this.coolZone, this.shutZone, this.closeHour]) s.addEventListener('change', () => { this.seen = -1; this.update(); });
    this.list.addEventListener('click', (e) => {
      const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key;
      if (key) { day.takeBack(key); this.changed(); }
    });
    // Only one part is open at a time, so the panel stays short.
    for (const part of this.controls.querySelectorAll('details')) part.addEventListener('toggle', () => { if (part.open) for (const other of this.controls.querySelectorAll('details')) if (other !== part) other.open = false; });
  }

  /** Writes where everything stands. It does nothing while the day has not moved on. */
  update(): void {
    const { day } = this;
    if (day.version === this.seen) return;
    this.seen = day.version;
    const { carried } = day;
    this.carried.hidden = carried.length === 0;
    this.carried.replaceChildren(el('h3', {}, WORDS.before), ...carried.map((text) => el('p', { class: 'soft' }, text)));
    const now = standing(day.state), planned = (o: Order): Order => day.queue.find((q) => q.key === keyOf(o))?.order ?? o, open = now.next < FAIR_HOURS && now.next < now.closeHour;
    this.shut.hidden = open;
    this.controls.hidden = !open;
    this.list.replaceChildren(...[...day.queue].map((q) => this.line(q, true)), ...[...day.done].reverse().map((q) => this.line(q, false)));
    if (this.list.childElementCount === 0) this.list.append(el('li', { class: 'soft' }, WORDS.none));
    if (!open) return;

    for (const text of this.holds) text.textContent = holdText(now.next, 0);
    let duty = 0;
    this.officers.forEach((s, zone) => {
      const order = planned({ kind: 'officers', zone, to: Math.round(now.officers[zone]!) }) as Order & { to: number }, mood = day.reading?.moods?.[zone];
      duty += order.to;
      this.fill(s, order, now.officers[zone]!, now, `${this.places[zone] ?? ''}${mood ? `, ${MOOD_LABELS[mood].toLowerCase()}` : ''}`);
    });
    this.sums.officers!.textContent = `${formatCount(duty)} ${WORDS.onDuty}`;

    this.staffNow.replaceChildren(...DEPARTMENTS.map((d) => {
      const moved = day.queue.reduce((n, { order: o }) => n + (o.kind !== 'staff' ? 0 : o.to === d ? o.people : o.from === d ? -o.people : 0), 0), n = Math.round(now.staff[d]);
      return el('div', {}, el('dt', {}, DEPARTMENT_LABELS[d]), el('dd', {}, moved ? `${formatCount(n + moved)}, ${WORDS.was} ${formatCount(n)}` : formatCount(n)));
    }));
    this.sums.staff!.textContent = `${formatCount(DEPARTMENTS.reduce((n, d) => n + now.staff[d], 0))} ${WORDS.onShift}`;
    this.staffGo.disabled = !canGive(this.staffOrder(), now);

    const lots = planned({ kind: 'lots', to: now.lots }) as Order & { to: number };
    this.fill(this.lots, lots, now.lots, now, '');
    this.sums.lots!.textContent = `${formatCount(lots.to)} ${WORDS.running}`;

    const hot = day.context.weather === 'hot', cool: Order = { kind: 'cool', zone: Number(this.coolZone.value) };
    this.coolNote.textContent = hot ? WORDS.coolNote : WORDS.coolMild;
    this.sums.cool!.textContent = `${formatCount(now.cooling.reduce((a, b) => a + b, 0))} ${WORDS.stations}`;
    this.nameZones(this.coolZone, now, (z) => (now.cooling[z]! > 0 ? `, ${formatCount(now.cooling[z]!)} now` : ''));
    this.coolGo.disabled = !canGive(cool, now) || day.queue.some((q) => q.key === keyOf(cool));
    this.holds[1]!.textContent = holdText(now.next, costOf(cool, day.state));

    const closed = now.closed.filter(Boolean).length, zone: Order = { kind: 'closeZone', zone: Number(this.shutZone.value) };
    this.nameZones(this.shutZone, now, () => '');
    this.sums.zones!.textContent = closed > 0 ? `${formatCount(closed)} ${WORDS.closedNow}` : WORDS.allOpen;
    this.shutGo.disabled = !canGive(zone, now) || day.queue.some((q) => q.key === keyOf(zone));

    const hours = Array.from({ length: Math.max(0, now.closeHour - now.next) }, (_, i) => now.next + i), chosen = Number(this.closeHour.value);
    this.closeHour.replaceChildren(...hours.map((h) => el('option', { value: String(h) }, hourText(h))));
    this.closeHour.value = String(hours.includes(chosen) ? chosen : hours.at(-1) ?? '');
    this.closeGo.disabled = hours.length === 0;
    this.sums.grounds!.textContent = `${WORDS.closesAt} ${hourText(now.closeHour)}`;

    const part = this.sums.crew!.closest('details')!;
    part.hidden = now.crew === null;
    if (now.crew) {
      let all = 0;
      this.crews.forEach((s, station) => { const o = planned({ kind: 'crew', station, to: now.crew![station]! }) as Order & { to: number }; all += o.to; this.fill(s, o, now.crew![station]!, now, ''); });
      this.sums.crew!.textContent = `${formatCount(all)} ${WORDS.working}`;
      this.crewNote.textContent = now.next < T.chairlift.lastHour ? WORDS.crewNote : WORDS.crewDone;
    }
  }

  private staffOrder(): Order { return { kind: 'staff', from: this.staffFrom.value as Department, to: this.staffTo.value as Department, people: Number(this.staffCount.value) }; }

  private give(order: Order): void { this.day.order(order); this.changed(); }

  /** Asks once before something is closed. */
  private ask(question: string, order: Order): void {
    const yes = el('button', { type: 'button', class: 'main' }, WORDS.yes), no = el('button', { type: 'button' }, WORDS.no);
    this.dialog.replaceChildren(el('p', {}, el('strong', {}, question)), el('p', { class: 'soft' }, `${WORDS.askNote} ${hourText(standing(this.day.state).next)}.`), el('div', { class: 'ask' }, no, yes));
    no.addEventListener('click', () => this.dialog.close());
    yes.addEventListener('click', () => { this.dialog.close(); this.give(order); });
    this.dialog.showModal();
  }

  /** One order in the list of today's changes. */
  private line(g: Given, waiting: boolean): HTMLElement {
    const text = el('span', {}, g.words, el('small', {}, g.order.kind === 'closeGrounds' ? costText(g.cost) : holdText(g.hour, g.cost)));
    return el('li', waiting ? { class: 'waiting' } : {}, text, ...(waiting ? [el('button', { type: 'button', 'data-key': g.key, 'aria-label': `${WORDS.takeBack}: ${g.words}` }, WORDS.takeBack)] : []));
  }

  /** A part of the panel that folds away. Its heading tells where things stand. */
  private part(id: string, title: string, note: string | HTMLElement, ...children: HTMLElement[]): HTMLElement {
    const sum = this.sums[id] = el('span', { class: 'soft' });
    return el('details', { id: `change-${id}` }, el('summary', {}, title, sum), el('div', { class: 'inside' }, typeof note === 'string' ? el('p', { class: 'soft' }, note) : note, ...children));
  }

  /** A line that tells what a change costs and when it takes hold. */
  private hold(): HTMLElement { const text = el('p', { class: 'hold' }); this.holds.push(text); return text; }

  private choice(label: string, options: readonly (readonly [string, string])[]): HTMLSelectElement { return el('select', { 'aria-label': label }, ...options.map(([value, text]) => el('option', { value }, text))); }

  private zoneChoice(): HTMLSelectElement { return this.choice(WORDS.zone, ZONE_LABELS.map((name, z) => [String(z), name])); }

  /** Writes a note behind each zone's name in a choice, and marks the closed ones. */
  private nameZones(select: HTMLSelectElement, now: Standing, note: (zone: number) => string): void {
    for (const o of select.options) { const z = Number(o.value); o.textContent = `${ZONE_LABELS[z]}${now.closed[z] ? `, ${WORDS.closedNow}` : note(z)}`; }
  }

  private stepper(name: string, order: (to: number) => Order, most: number): Stepper {
    const less = el('button', { type: 'button', 'aria-label': `${WORDS.less}: ${name}` }, '\u2212'), more = el('button', { type: 'button', 'aria-label': `${WORDS.more}: ${name}` }, '+');
    const value = el('output'), title = el('span', {}, name), note = el('small'), row = el('div', { class: 'step' }, el('div', {}, title, note), less, value, more);
    const by = (n: number) => (): void => { const to = Number(value.dataset.to) + n; if (to >= 0 && to <= Math.max(most, Number(value.dataset.now))) this.give(order(to)); };
    less.addEventListener('click', by(-1));
    more.addEventListener('click', by(1));
    row.dataset.most = String(most);
    return { row, name: title, note, value, less, more };
  }

  /** Shows a planned number, and under its name what the change costs and when it takes hold. */
  private fill(s: Stepper, order: Order & { to: number }, was: number, now: Standing, note: string): void {
    const planned = order.to !== Math.round(was), can = canGive(order, now);
    s.value.textContent = formatCount(order.to);
    s.value.dataset.to = String(order.to);
    s.value.dataset.now = String(Math.round(was));
    s.row.classList.toggle('planned', planned);
    s.note.textContent = planned ? `${WORDS.was} ${formatCount(was)}, ${holdText(holdsFrom(order, now), costOf(order, this.day.state))}` : note;
    s.less.disabled = !can || order.to <= 0;
    s.more.disabled = !can || order.to >= Math.max(Number(s.row.dataset.most), Math.round(was));
  }
}
