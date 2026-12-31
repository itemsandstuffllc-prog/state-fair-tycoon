import { vi } from 'vitest';
import { Fake } from './page-dom.ts';

type Listener = (event: unknown) => unknown;
interface Heard { type: string; target?: Live; bubbles?: boolean; [more: string]: unknown }

/** An element that also knows where it stands, which classes it has, who has the keyboard and what a press on it does. Enough to run the whole day view of the grounds in a test. */
export class Live extends Fake {
  parent: Live | null = null;
  open = false; scrollTop = 0;
  readonly classes = new Set<string>();
  override readonly classList = {
    add: (...names: string[]): void => { for (const n of names) this.classes.add(n); },
    toggle: (name = '', on = !this.classes.has(name)): void => { if (on) this.classes.add(name); else this.classes.delete(name); },
    contains: (name?: string): boolean => name !== undefined && this.classes.has(name),
  };
  private readonly ears: [string, Listener][] = [];
  private readonly page: LivePage;
  constructor(tag: string, page: LivePage) { super(tag); this.page = page; }

  get id(): string { return this.attributes.get('id') ?? ''; }
  /** All that is in it, text too, as a browser lists it. */
  get childNodes(): readonly unknown[] { return this.children; }
  override setAttribute(name: string, value: string): void {
    super.setAttribute(name, value);
    if (name === 'class') for (const n of value.split(' ')) this.classes.add(n);
    if (name.startsWith('data-')) this.dataset[name.slice(5)] = value;
  }
  removeAttribute(name: string): void { this.attributes.delete(name); if (name.startsWith('data-')) delete this.dataset[name.slice(5)]; }
  private take(more: (Fake | string)[]): void { for (const c of more) if (c instanceof Live) c.parent = this; }
  override append(...more: (Fake | string)[]): void { super.append(...more); this.take(more); }
  override replaceChildren(...now: (Fake | string)[]): void { super.replaceChildren(...now); this.take(now); }
  override addEventListener(type: string, listener: Listener): void { this.ears.push([type, listener]); }
  dispatchEvent(event: { type: string; bubbles?: boolean; detail?: unknown }): void { this.hear({ type: event.type, detail: event.detail, bubbles: event.bubbles ?? false, target: this }); }
  private hear(event: Heard): void { for (const [t, listener] of this.ears) if (t === event.type) listener(event); if (event.bubbles) this.parent?.hear(event); }
  /** A press by the player. One on a button takes the keyboard there, as a browser does. */
  press(): void { this.page.active = this; this.hear({ type: 'click', target: this, bubbles: true }); }
  override focus(): void { this.page.active = this; this.page.focused.push(this.id || this.tag); }
  override scrollIntoView(): void { this.page.scrolled++; }
  showModal(): void { this.open = true; }
  close(): void { this.open = false; }
  /** Every element under this one. */
  get below(): Live[] { return this.children.flatMap((c) => (c instanceof Live ? [c, ...c.below] : [])); }
  private is(selector: string): boolean { return selector.startsWith('.') ? this.classes.has(selector.slice(1)) : selector.startsWith('#') ? this.id === selector.slice(1) : selector.startsWith('[') ? this.attributes.has(selector.slice(1, -1)) : this.tag === selector; }
  closest(selector: string): Live | null { return this.is(selector) ? this : this.parent?.closest(selector) ?? null; }
  contains(other: unknown): boolean { return other === this || this.below.includes(other as Live); }
  override querySelectorAll(selector: string): Live[] { return this.below.filter((e) => e.is(selector)); }
  override querySelector(selector: string): Live { return this.querySelectorAll(selector)[0]!; }
  /** All of the page under this one as it stands: what is written, what is hidden and every state that a reader or a style could tell. */
  get whole(): unknown { return [this.tag, this.hidden, this.disabled, this.open, [...this.classes].sort(), [...this.attributes], this.dataset, this.children.map((c) => (c instanceof Live ? c.whole : c))]; }
}

/** A page of such elements, with a wide screen or a phone's. */
export class LivePage {
  active: Live | null = null;
  /** Everything that the page's own code has given the keyboard to. */
  readonly focused: string[] = [];
  scrolled = 0;
  readonly body = new Live('body', this);
  readonly host = new Live('div', this);
  constructor(phone = false) {
    const page = this;
    this.body.append(this.host);
    vi.stubGlobal('document', { createElement: (tag: string) => new Live(tag, page), addEventListener(): void {}, getElementById: (id: string) => page.get(id), body: this.body, get activeElement() { return page.active; } });
    vi.stubGlobal('matchMedia', () => ({ matches: phone }));
  }
  /** The element with an id. */
  get(id: string): Live { const found = this.body.below.find((e) => e.id === id); if (!found) throw new Error(`no ${id} on the page`); return found; }
}
