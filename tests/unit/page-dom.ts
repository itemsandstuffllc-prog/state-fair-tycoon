import { vi } from 'vitest';

type Child = Fake | string;

/** As much of a page's element as the game's panels use, so that a test can build one and read what it says. */
export class Fake {
  children: Child[] = [];
  hidden = false; disabled = false; value = ''; href = ''; title = ''; ariaExpanded = '';
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, unknown> = { setProperty(): void {} };
  readonly dataset: Record<string, string> = {};
  readonly classList = { add(): void {}, toggle(): void {}, contains: (): boolean => false };
  tabIndex = 0;
  private readonly heard: [string, (event: unknown) => unknown][] = [];
  readonly tag: string;
  constructor(tag = 'div') { this.tag = tag; }

  setAttribute(name: string, value: string): void { this.attributes.set(name, value); if (name === 'hidden') this.hidden = true; }
  append(...more: Child[]): void { this.children.push(...more); }
  replaceChildren(...now: Child[]): void { this.children = [...now]; }
  addEventListener(type: string, listener: (event: unknown) => unknown): void { this.heard.push([type, listener]); }
  /** Lets everybody who listens for something hear it. */
  async tell(type: string): Promise<void> { for (const [t, listener] of this.heard) if (t === type) await listener({ preventDefault() {}, target: this }); }
  /** The panels put some parts behind another. Here they are only kept, since nothing knows what it stands in. */
  after(...more: Child[]): void { this.append(...more); }
  querySelectorAll(tag: string): Fake[] { while (this.all(tag).length < 6) this.append(new Fake(tag)); return this.all(tag); }
  focus(): void {}
  /** How often the page has brought this into sight. */
  shown = 0;
  scrollIntoView(): void { this.shown++; }
  get tHead(): Fake | null { return this.all('thead')[0] ?? null; }
  get options(): Fake[] { return this.all('option'); }
  get textContent(): string { return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
  set textContent(text: string) { this.children = text === '' ? [] : [text]; }
  /** The first element with a tag, which comes into being when there is none. */
  querySelector(tag: string): Fake { const has = this.all(tag)[0]; if (has) return has; const made = new Fake(tag); this.append(made); return made; }
  /** Every element under this one with a tag, in order. */
  all(tag: string): Fake[] { return this.children.flatMap((c) => (typeof c === 'string' ? [] : [...(c.tag === tag ? [c] : []), ...c.all(tag)])); }
  /** What can be read without opening anything. */
  get seen(): string { return this.hidden ? '' : this.children.map((c) => (typeof c === 'string' ? c : c.seen)).join('|'); }
}

/** Puts a page in place whose elements come into being when they are asked for. Gives the element with an id, and every address that the page has kept. */
export function fakePage(search = ''): { get(id: string): Fake; kept: string[] } {
  const byId = new Map<string, Fake>(), kept: string[] = [];
  const get = (id: string): Fake => { if (!byId.has(id)) byId.set(id, new Fake()); return byId.get(id)!; };
  vi.stubGlobal('document', { createElement: (tag: string) => new Fake(tag), getElementById: get, title: '', body: new Fake('body') });
  vi.stubGlobal('window', { setTimeout: (go: () => void, wait: number) => setTimeout(go, wait) });
  vi.stubGlobal('location', { search });
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('history', { replaceState: (_state: unknown, _title: string, address: string) => { kept.push(address); } });
  return { get, kept };
}
