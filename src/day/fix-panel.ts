import { CHANGE_LABELS } from '../labels.ts';
import { el } from '../page.ts';
import type { DayController } from './controller.ts';
import { isFaultOrder } from './faults.ts';
import type { FaultOrder, FixItem, FixList, Offers } from './faults.ts';
import words from './faults.json';
import { keyOf } from './orders.ts';

const W = words.labels;
/** The name of the panel and of its button. */
export const FIX_TITLE = W.title;

/** The panel of what is not ready in opening week. It shows the list as the controller gives it, in words, and passes orders on. It holds no rules. */
export class FixPanel {
  readonly body = el('div', { class: 'scroll' });
  /** How many things are open, or null on days without a list. */
  count: number | null = null;
  private readonly day: DayController;
  private readonly changed: () => void;
  private seen = -1;
  /** The order the player is looking at before giving it. */
  private asked: FaultOrder | null = null;

  /** Builds the panel. `changed` is called after an order is given or taken back. */
  constructor(day: DayController, changed: () => void) {
    this.day = day; this.changed = changed;
    this.body.addEventListener('click', (e) => { const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act; if (act) this.act(act); });
    this.body.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.asked) { e.stopPropagation(); this.act('no'); } });
  }

  /** Writes the list again if the day, its hour or its orders have moved on. */
  update(): void {
    if (this.day.version === this.seen) return;
    this.seen = this.day.version;
    this.write();
  }

  private write(): void {
    const { list, offers } = this.day, { body } = this, top = body.scrollTop, held = body.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.act : undefined;
    this.count = list?.count ?? null;
    // An order that can no longer be given is no longer asked about.
    if (this.asked && !this.offered(list, this.asked)) this.asked = null;
    body.replaceChildren(...(offers ? [this.before(offers)] : []), ...(list ? this.parts(list) : []));
    body.scrollTop = top;
    if (held) body.querySelector<HTMLElement>(`[data-act="${held}"]`)?.focus({ preventScroll: true });
  }

  private offered(list: FixList | null, o: FaultOrder): boolean {
    const all = [...(list?.items.flatMap((i) => i.actions) ?? []), ...(list?.overtime ? [list.overtime] : [])];
    return all.some((a) => JSON.stringify(a.order) === JSON.stringify(o));
  }

  /** What a button stands for. Things are told apart by their place on the list. */
  private act(act: string): void {
    const [what, how, place] = act.split(' '), { day } = this;
    if (what === 'inspect') { day.inspect(how === 'on'); this.changed(); return; }
    if (what === 'back') { day.takeBack(how!); this.changed(); this.focus(); return; }
    if (what === 'yes' && this.asked) { const order = this.asked; this.asked = null; day.order(order); this.changed(); this.focus(); return; }
    const last = this.asked && this.actOf(this.asked), order: FaultOrder | null = what === 'fix' ? { kind: 'fix', how: how as 'now', place: Number(place) } : what === 'overtime' ? { kind: 'overtime', on: how === 'on' } : null;
    // A second press on the same button puts the look ahead away again.
    this.asked = order && last !== act ? order : null;
    this.write();
    const next = this.asked ? body(this.body, 'yes') : last ? body(this.body, last) : null;
    next?.focus({ preventScroll: true });
    // On a low screen the buttons matter more than the top of the words.
    if (this.asked) for (const sight of ['.preview', '.preview .ask']) this.body.querySelector(sight)?.scrollIntoView({ block: 'nearest' });
  }

  /** Leaves the keyboard on what the order became, or on the next button there is. */
  private focus(): void { (body(this.body, 'back') ?? body(this.body, ''))?.focus({ preventScroll: true }); }

  private actOf(o: FaultOrder): string { return o.kind === 'overtime' ? `overtime ${o.on ? 'on' : 'off'}` : `fix ${o.how} ${o.place}`; }

  private button(act: string, label: string, more: Record<string, string> = {}): HTMLButtonElement { return el('button', { type: 'button', 'data-act': act, ...more }, label); }

  /** The choices before the gates open. */
  private before({ title, inspection: i, walk }: Offers): HTMLElement {
    return el('section', { id: 'fix-before' }, el('h3', {}, title),
      el('div', { class: 'offer' }, el('strong', {}, i.title), el('p', {}, i.price), el('p', { class: 'soft' }, i.buys), el('p', { class: i.booked ? 'hold' : 'soft' }, i.not), this.button(`inspect ${i.booked ? 'off' : 'on'}`, i.label)),
      el('div', { class: 'offer' }, el('strong', {}, walk.title), el('p', {}, walk.from), el('p', { class: 'soft' }, walk.buys)));
  }

  private parts(list: FixList): HTMLElement[] {
    const { items } = list, isOpen = items.filter((i) => i.open), done = items.filter((i) => !i.open), waiting = this.day.queue.filter((q) => isFaultOrder(q.order)), out: HTMLElement[] = [];
    if (list.verdict) out.push(el('section', { id: 'fix-verdict' }, el('h3', {}, W.result), el('p', {}, list.verdict)));
    if (list.empty) out.push(el('p', { id: 'fix-empty' }, list.empty));
    if (waiting.length > 0) out.push(el('section', {}, el('h3', {}, W.orders), el('ul', { class: 'given' }, ...waiting.map((q) => el('li', { class: 'waiting' }, el('span', {}, q.words), this.button(`back ${keyOf(q.order)}`, CHANGE_LABELS.takeBack, { 'aria-label': `${CHANGE_LABELS.takeBack}: ${q.words}` }))))));
    if (isOpen.length > 0) out.push(el('section', {}, el('h3', {}, W.open), ...(list.note ? [el('p', { class: 'soft' }, list.note)] : []), el('ul', { class: 'faults' }, ...isOpen.map((i) => this.item(i)))));
    if (list.overtime) {
      const { text, order, label } = list.overtime, act = this.actOf(order);
      out.push(el('section', { id: 'fix-overtime' }, el('h3', {}, W.overtime), el('p', { class: 'soft' }, text), el('div', { class: 'ask' }, this.button(act, label, this.pressed(act))), ...this.preview(act)));
    }
    if (list.crews.length > 0 && items.length > 0) out.push(el('section', {}, el('h3', {}, W.crews), rows(list.crews.map((c) => [c.name, c.job]))));
    if (list.crewNote && isOpen.length > 0) out.push(el('p', { class: 'soft' }, list.crewNote));
    if (done.length > 0) out.push(el('section', {}, el('h3', {}, W.over), el('ul', { class: 'faults done' }, ...done.map((i) => this.item(i)))));
    if (list.spent.length > 0) out.push(el('section', { id: 'fix-spent' }, el('h3', {}, W.spent), rows(list.spent.map((s) => [s.label, s.text]))));
    if (items.length > 0) out.push(el('p', { class: 'soft fine' }, W.estimate));
    return out;
  }

  private item(i: FixItem): HTMLElement {
    const buttons = i.actions.map((a) => { const act = this.actOf(a.order); return this.button(act, a.label, { 'aria-label': `${a.label}: ${i.where}`, ...this.pressed(act) }); });
    return el('li', {}, el('strong', {}, i.title), el('span', { class: 'where' }, i.where), el('span', { class: 'state' }, i.state),
      ...(i.open ? [el('small', {}, i.does)] : []), el('small', {}, `${i.met} ${i.cost}`),
      ...(buttons.length > 0 ? [el('div', { class: 'ask' }, ...buttons)] : []), ...i.actions.flatMap((a) => this.preview(this.actOf(a.order))));
  }

  private pressed(act: string): Record<string, string> { return { 'aria-expanded': String(!!this.asked && this.actOf(this.asked) === act) }; }

  /** What the order asked about would do, with a button to give it. Empty for any other order. */
  private preview(act: string): HTMLElement[] {
    if (!this.asked || this.actOf(this.asked) !== act) return [];
    const { title, price, lines } = this.day.preview(this.asked);
    return [el('div', { class: 'preview', role: 'group', 'aria-label': title }, el('strong', {}, `${title}, ${price}`), el('ul', {}, ...lines.map((l) => el('li', {}, l))), el('div', { class: 'ask' }, this.button('no', W.cancel), this.button('yes', W.confirm, { class: 'main' })))];
  }
}

/** Names and values in two columns. */
const rows = (list: readonly (readonly [string, string])[]): HTMLElement => el('dl', { class: 'rows' }, ...list.map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value))));
/** The first button whose act starts with some words, or the first of all with none. */
const body = (host: HTMLElement, act: string): HTMLElement | null => host.querySelector<HTMLElement>(act ? `[data-act^="${act}"]` : '[data-act]');
