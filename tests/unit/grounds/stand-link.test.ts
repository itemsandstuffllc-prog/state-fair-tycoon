import { afterEach, describe, expect, it, vi } from 'vitest';
import { dayAddress, followDay, openingStall, openingStand, planAddress, readDay, seasonAddress, stallAsked, standAsked, withoutStand } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { placeText } from '../../../src/day/stand-panel.ts';
import { lookingAt, spotOf, stallSpot } from '../../../src/day/stand-spot.ts';
import words from '../../../src/day/stands.json';
import { pixelOf } from '../../../src/grounds/camera.ts';
import type { Screen, View } from '../../../src/grounds/camera.ts';
import type { Target } from '../../../src/grounds/press.ts';
import { LOOK_LABELS } from '../../../src/labels.ts';
import { map } from '../crowd/grounds.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { LivePage } from '../live-dom.ts';
import { Live } from '../live-dom.ts';

// The page itself is run here, main.ts with its markup and all of its panels. Only the drawing is left out: this stands in for it, and keeps what it was asked to mark and to draw.
const drawn = vi.hoisted(() => ({ marks: [] as unknown[], views: [] as unknown[], seconds: [] as number[], broken: false }));
vi.mock('../../../src/grounds/world.ts', () => ({ World: class {
  markers = []; peopleTime = 0;
  constructor() { if (drawn.broken) throw new Error('no WebGL'); }
  mark(target: unknown): void { drawn.marks.push(target); }
  draw(view: unknown): object { drawn.views.push(view); return { calls: 0, triangles: 0 }; }
  watchStages(): boolean { return false; }
  warm(): void {} turn(): void {} settle(): void {} raise(): void {} dress(): void {} resize(): void {} setPeople(): void {} setAnimals(): void {} outline(): void {} setLight(): void {} setWeather(): void {} setShow(): void {} cool(): boolean { return false; } cook(): void {} parade(): void {} sing(): void {} park(): void {} pose(seconds: number): void { drawn.seconds.push(seconds); }
} }));
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); drawn.marks = []; drawn.views = []; drawn.broken = false; });

const markup = Object.values(import.meta.glob<string>('/grounds.html', { query: '?raw', import: 'default', eager: true }))[0]!;
/** Builds the page's own markup out of the elements of a test. */
function build(page: LivePage): void {
  const open: Live[] = [page.body];
  page.body.replaceChildren();
  for (const [, shut, tag, more, text] of markup.slice(markup.indexOf('<body>') + 6, markup.indexOf('</body>')).matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/g)) {
    if (text !== undefined) { if (text.trim()) open.at(-1)!.append(text); continue; }
    if (shut) { open.pop(); continue; }
    const made = new Live(tag!, page);
    for (const [, name, value] of more!.matchAll(/([a-z-]+)(?:="([^"]*)")?/g)) made.setAttribute(name!, value ?? '');
    open.at(-1)!.append(made);
    if (tag !== 'input') open.push(made);
  }
}

const WIDE: Screen = { width: 1366, height: 820 }, PHONE: Screen = { width: 390, height: 844 };
/** Where the open panel of the stands, the day picker and what stands round the view are on each screen, roughly as the styles put them. */
const boxOn = (phone: boolean, id: string): object => (id === '' ? { left: 8, right: phone ? 382 : 1358, top: 8, bottom: 76 } : id === 'day-bar' ? { left: 8, right: phone ? 290 : 1200, top: phone ? 740 : 752, bottom: 812 } : id === 'controls' ? { left: phone ? 220 : 1176, right: phone ? 382 : 1352, top: 566, bottom: 720 } : id === 'day-pick' ? { left: 8, right: 200, top: 100, bottom: 160 } : phone ? { left: 8, right: 382, top: 330, bottom: 730 } : { left: 14, right: 342, top: 90, bottom: 740 });

/** Opens the grounds page at an address, as a browser does. */
async function arrive(query: string, { phone = false, calm = false } = {}) {
  const page = new LivePage(), screen = phone ? PHONE : WIDE, kept: string[] = [], place = { search: query }, pictures: ((now: number) => void)[] = [];
  build(page);
  const find = (selector: string): Live => selector.split(' ').reduce((at, part) => at.querySelector(part), page.body);
  Object.assign(document, { querySelector: find, documentElement: { style: { setProperty() {} } } });
  for (const [name, value] of Object.entries({
    innerWidth: screen.width, innerHeight: screen.height, location: place, addEventListener() {}, requestAnimationFrame: (f: (now: number) => void) => pictures.push(f), cancelAnimationFrame() {}, ResizeObserver: class { observe(): void {} },
    history: { replaceState: (_: unknown, __: string, to: string) => { kept.push(to); place.search = to; } },
    matchMedia: (q: string) => ({ matches: /max-width|coarse/.test(q) ? phone : calm }),
  })) vi.stubGlobal(name, value);
  vi.spyOn(Live.prototype as unknown as { getBoundingClientRect(): object }, 'getBoundingClientRect').mockImplementation(function (this: unknown) { return boxOn(phone, (this as Live).id); });
  drawn.marks = []; drawn.views = [];
  vi.resetModules();
  await import('../../../src/grounds/main.ts');
  // A browser tells of a list that was opened by the page only after the page's own code has run.
  page.get('legend').dispatchEvent({ type: 'toggle' });
  await vi.waitFor(() => { expect(pictures.length).toBeGreaterThan(0); }, { timeout: 20_000 });
  /** Lets the next picture be drawn. */
  const picture = (): View => { pictures.at(-1)!(performance.now()); return drawn.views.at(-1) as View; };
  /** The same with the time of a frame that began long ago. */
  const early = (): void => { pictures.at(-1)!(performance.now() - 5000); };
  const isOpen = (id: string): boolean => page.get(id).classList.contains('open'), panel = page.get('day-stands');
  /** What the player does to find a place by its name: types it and presses the one that is found. */
  const search = (name: string): void => { page.get('find').value = name; page.get('find').dispatchEvent({ type: 'input' }); page.get('found').querySelectorAll('button').find((b) => b.children[0] === name)!.press(); };
  return { page, screen, kept, place, picture, early, isOpen, panel, search, marked: (): Target | null => (drawn.marks.at(-1) ?? null) as Target | null };
}
Object.assign(Live.prototype, { getBoundingClientRect: () => ({}) });

// The page is slow to fill with people, and they have no part in this.
const QUIET = '&people=none', FAIR = `seed=4&start=today&level=hard&day=12`;
/** The stands of an address as the season's link needs them. */
function standsOf(query: string) {
  const asked = readDay(`?${query}`), day = new DayController(asked.settings, undefined, { orders: asked.orders ?? [] });
  day.open(asked.day, true);
  return day.foodStands.stands;
}
type Stand = ReturnType<typeof standsOf>[number];
const inHall = (s: Stand): boolean => !!s.at && s.at.index === null, outdoors = (s: Stand): boolean => s.at?.index != null;
/** The query of the link on the season page to a stand. */
const linkTo = (query: string, s: Stand, screen = WIDE): string => { const { settings, day } = readDay(`?${query}`); return `?${openingStand(lookingAt(dayAddress(settings, day), spotOf(s)!, screen.width / screen.height), s.id).split('?')[1]!}${QUIET}`; };
const pixel = (view: View, t: Target, screen: Screen): readonly number[] => pixelOf(view, [t.x, 0, t.z], screen, STYLE.camera);

describe('a stand in the address of the grounds', () => {
  it('is written behind the address of a day and read back, and changes nothing else that it says', () => {
    const plain = dayAddress(readDay(`?${FAIR}`).settings, 11), search = (a: string): string => `?${a.split('?')[1]!}`;
    for (const id of [0, 7, 143]) {
      const with_ = search(openingStand(plain, id));
      expect(standAsked(with_)).toBe(id);
      expect(readDay(with_)).toEqual(readDay(search(plain)));
      expect(withoutStand(with_)).toBe(search(plain));
    }
    expect(standAsked(search(plain))).toBeNull();
    for (const old of ['', '?at=488,1620&night=1', search(plain)]) expect(withoutStand(old)).toBe(old);
  });
  it('is none for text that is no number of a stand', () => {
    for (const text of ['', 'x', '-1', '1.5', '1e2', ' 4', '4 ', '04', '0x4', '4,5', 'Tacos 1', '99999999999999999999']) expect(standAsked(`?stand=${encodeURIComponent(text)}`), text).toBeNull();
    expect(standAsked('')).toBeNull(); expect(standAsked('?stands=4')).toBeNull();
  });
  it('goes to neither of the other pages', () => { const { settings } = readDay(`?${FAIR}&stand=4`); expect(seasonAddress(settings) + planAddress(settings) + dayAddress(settings, 3)).not.toContain('stand'); });
});

describe('the grounds page that is asked for a stand', () => {
  for (const phone of [false, true]) for (const [where, is] of [['outdoors', outdoors], ['in a hall', inHall]] as const) it(`opens on a stand ${where} as Find a place does, ${phone ? 'on a phone' : 'on a wide screen'}`, async () => {
    const s = standsOf(FAIR).find(is)!, query = linkTo(FAIR, s, phone ? PHONE : WIDE), page = await arrive(query, { phone }), first = page.picture(), mark = page.marked()!, said = page.panel.whole, find = page.page.get('find').value;
    expect(page.isOpen('day-stands')).toBe(true);
    expect(page.page.get('day-stands-open').attributes.get('aria-pressed')).toBe('true');
    expect(page.panel.querySelector('h3').textContent).toBe(s.name);
    expect(page.panel.textContent).toContain(placeText(s)); expect(page.panel.textContent).toContain(words.labels.statement);
    expect([mark.kind, mark.key]).toEqual(is === inHall ? ['hall', s.at!.building] : ['stand', s.at!.index]);
    // It is there from the first picture on, in the part that the panel leaves free.
    const [x, y] = pixel(first, mark, page.screen) as [number, number], box = boxOn(phone, 'day-stands') as { right: number; top: number };
    expect(x).toBeGreaterThan(phone ? 0 : box.right); expect(x).toBeLessThan(page.screen.width); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(phone ? box.top : page.screen.height);
    // The same page without it, where the player finds the stand by its name.
    const other = await arrive(withoutStand(query), { phone, calm: true });
    expect(other.isOpen('day-stands')).toBe(false); expect(other.marked()).toBeNull();
    other.search(s.name);
    const found = other.picture();
    expect(other.panel.whole).toEqual(said); expect(other.marked()).toEqual(mark); expect(other.page.get('find').value).toBe(find); expect(find).toBe(s.name);
    for (const key of ['x', 'z', 'height', 'turn'] as const) expect(first[key], key).toBeCloseTo(found[key], 6);
  });
  it('shuts the panel of a zone when a stand is found by its name, so that one of the two is open at a time', async () => {
    const v = await arrive(`?${FAIR}${QUIET}`, { calm: true }), s = standsOf(FAIR).find(outdoors)!;
    v.page.get('zones').querySelectorAll('button')[0]!.press();
    expect(v.isOpen('day-zone')).toBe(true);
    v.search(s.name);
    expect(v.isOpen('day-zone')).toBe(false); expect(v.isOpen('day-stands')).toBe(true);
  });
  it('leaves the keyboard where it is, since nobody has pressed anything', async () => {
    const { page } = await arrive(linkTo(FAIR, standsOf(FAIR).find(outdoors)!));
    expect(page.focused).toEqual([]); expect(page.active).toBeNull();
  });
  it('takes the stand off its address at once, and opens without it there', async () => {
    const query = linkTo(FAIR, standsOf(FAIR).find(outdoors)!), v = await arrive(query);
    expect(v.kept[0]).toBe(withoutStand(query)); expect(standAsked(v.place.search)).toBeNull();
    const again = await arrive(v.place.search);
    expect(again.isOpen('day-stands')).toBe(false); expect(again.marked()).toBeNull(); expect(again.kept).toEqual([]);
  });
  it('does not come back to it when the panel is shut, the day is played on or another day comes', async () => {
    const early = FAIR.replace('day=12', 'day=2'), all = standsOf(early).filter(outdoors), v = await arrive(linkTo(early, all[0]!), { calm: true });
    v.panel.querySelector('.shut').press();
    const still = (): void => { v.picture(); expect(v.isOpen('day-stands')).toBe(false); expect(v.marked()).toBeNull(); expect(v.place.search).not.toMatch(/[?&]stand=/); };
    still();
    v.page.get('day-play').press(); still();
    v.page.get('day-list').querySelectorAll('[data-day]')[4]!.press(); still();
    expect(readDay(v.place.search).day).toBe(4);
    // Another stand that is picked stays picked.
    v.search(all[1]!.name);
    v.page.get('day-list').querySelectorAll('[data-day]')[5]!.press(); v.picture();
    expect(v.panel.querySelector('h3').textContent).toBe(all[1]!.name); expect(v.marked()!.key).toBe(all[1]!.at!.index);
  });
  it('passes over a stand that the day does not have, and text that is none, and opens as it does without', async () => {
    const plain = `?${FAIR}${QUIET}&at=488,1620&height=90`, seen = async (query: string): Promise<unknown> => { const v = await arrive(query), view = v.picture(); return [v.page.body.whole, view, v.marked(), v.page.focused]; }, without = await seen(plain);
    const none = Math.max(...standsOf(FAIR).map((s) => s.id)) + 1;
    for (const text of [String(none), 'x', '', '-1', '1.5']) expect(await seen(`${plain}&stand=${text}`), text).toEqual(without);
    // It is read once whatever it held, so a stand that is not there does not stay in the address either.
    for (const text of [String(none), 'x']) expect((await arrive(`${plain}&stand=${text}`)).place.search, text).not.toMatch(/[?&]stand=/);
  });
});

describe('a stand that is asked for on a morning with news', () => {
  /** A day of some season that arrives with something found after closing. The seeds are gone through until the simulation has one, so no night is written down here. */
  function morning(): string {
    for (let seed = 1; seed < 40; seed++) for (let day = 2; day <= 12; day++) {
      const query = `seed=${seed}&start=rundown&level=hard&plan=n0.0.0.0.0.0&day=${day}`, asked = readDay(`?${query}`), d = new DayController(asked.settings);
      d.open(asked.day, true);
      if (d.found.length > 0) return query;
    }
    throw new Error('no such morning');
  }
  it('stands beside the news on a wide screen, where there is room for both', async () => {
    const query = morning(), v = await arrive(linkTo(query, standsOf(query).find(outdoors)!));
    expect([v.isOpen('day-hour'), v.isOpen('day-stands')]).toEqual([true, true]);
  });
  it('is what a phone shows, with the news one press away', async () => {
    const query = morning(), v = await arrive(linkTo(query, standsOf(query).find(outdoors)!, PHONE), { phone: true }), hour = v.page.get('day-hour-open');
    expect([v.isOpen('day-hour'), v.isOpen('day-stands')]).toEqual([false, true]);
    expect(hour.hidden).toBe(false); hour.press();
    expect([v.isOpen('day-hour'), v.isOpen('day-stands')]).toEqual([true, false]);
    expect(v.page.get('day-hour').textContent).toContain('Overnight');
  });
  it('leaves the news its own rule: it opens without a stand, and stays shut where the player wants that', async () => {
    const query = morning(), link = linkTo(query, standsOf(query).find(outdoors)!);
    const plain = await arrive(withoutStand(link), { phone: true }); expect([plain.isOpen('day-hour'), plain.isOpen('day-stands')]).toEqual([true, false]);
    const shut = await arrive(`${link}&news=closed`); expect([shut.isOpen('day-hour'), shut.isOpen('day-stands')]).toEqual([false, true]);
  });
  it('is all that the link adds: nothing of a night or of opening week is in it', () => {
    const query = morning(), s = standsOf(query).find(outdoors)!, { settings, day } = readDay(`?${query}`), plain = dayAddress(settings, day), more = [...new URLSearchParams(linkTo(query, s)).keys()].filter((k) => !new URLSearchParams(plain.split('?')[1]).has(k));
    expect(more).toEqual(['at', 'height', 'stand', 'people']);
    expect(followDay(`?${plain.split('?')[1]!}`, settings, day, [])).not.toContain('stand');
  });
});

describe('a game stall in the address of the grounds', () => {
  const dayOf = (query: string): DayController => { const asked = readDay(`?${query}`), day = new DayController(asked.settings); day.open(asked.day, true); return day; };
  const link = (query: string, id: string, screen = WIDE): string => { const { settings, day } = readDay(`?${query}`), s = dayOf(query).stalls.find((x) => x.id === id)!; return `?${openingStall(lookingAt(dayAddress(settings, day), stallSpot(s)!, screen.width / screen.height), id).split('?')[1]!}${QUIET}`; };
  const RUNDOWN = 'seed=4&start=rundown&level=hard&day=12';
  it('is read back, changes nothing else that the address says, and is none for text that is no id', () => {
    const plain = dayAddress(readDay(`?${FAIR}`).settings, 11), with_ = `?${openingStall(plain, 'midway-main-2').split('?')[1]!}`;
    expect(stallAsked(with_)).toBe('midway-main-2'); expect(standAsked(with_)).toBeNull();
    expect(readDay(with_)).toEqual(readDay(`?${plain.split('?')[1]!}`)); expect(withoutStand(with_)).toBe(`?${plain.split('?')[1]!}`);
    for (const text of ['', 'x', '4', 'midway-main', 'midway-main-0', 'midway-main-02', 'Midway-main-1', 'midway-main-1 ', '-1']) expect(stallAsked(`?stall=${encodeURIComponent(text)}`), text).toBeNull();
  });
  for (const phone of [false, true]) it(`opens on it as Find a place does, ${phone ? 'on a phone' : 'on a wide screen'}`, async () => {
    for (const s of [dayOf(FAIR).stalls[1]!, dayOf(FAIR).stalls.at(-1)!]) {
      const query = link(FAIR, s.id, phone ? PHONE : WIDE), v = await arrive(query, { phone }), first = v.picture(), mark = v.marked()!, said = v.panel.whole;
      expect(v.isOpen('day-stands')).toBe(true); expect(v.panel.querySelector('h3').textContent).toBe(s.name); expect(v.panel.textContent).toContain(words.labels.statement);
      expect([mark.kind, mark.key]).toEqual(['stall', s.id]); expect(v.place.search).toBe(withoutStand(query)); expect(v.page.focused).toEqual([]);
      const [x, y] = pixel(first, mark, v.screen) as [number, number], box = boxOn(phone, 'day-stands') as { right: number; top: number };
      expect(x).toBeGreaterThan(phone ? 0 : box.right); expect(x).toBeLessThan(v.screen.width); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(phone ? box.top : v.screen.height);
      const other = await arrive(withoutStand(query), { phone, calm: true }); expect(other.isOpen('day-stands')).toBe(false);
      other.search(s.name); const found = other.picture();
      expect(other.panel.whole).toEqual(said); expect(other.marked()).toEqual(mark);
      for (const key of ['x', 'z', 'height', 'turn'] as const) expect(first[key], key).toBeCloseTo(found[key], 6);
    }
  });
  it('moves nothing backwards when the first picture carries a time from before the page was ready', async () => {
    // A slow browser stamps a picture with the moment its frame began. The games on a stall have no second before the first.
    const v = await arrive(link(FAIR, 'midway-main-2'), {}); drawn.seconds = [];
    v.early(); expect(drawn.seconds.length).toBeGreaterThan(0); expect(Math.min(...drawn.seconds)).toBeGreaterThanOrEqual(0);
  });
  it('is passed over where the fair has no such stall, and the search finds none by its name', async () => {
    const gone = dayOf(FAIR).stalls.filter((s) => !dayOf(RUNDOWN).stalls.some((r) => r.id === s.id)), names = new Set(dayOf(RUNDOWN).stalls.map((s) => s.name));
    expect(gone.length).toBeGreaterThan(0);
    const v = await arrive(`?${RUNDOWN}${QUIET}&stall=${gone[0]!.id}`); v.picture();
    expect(v.isOpen('day-stands')).toBe(false); expect(v.marked()).toBeNull(); expect(v.place.search).not.toMatch(/[?&]stall=/);
    const found = (name: string): (string | undefined)[] => { v.page.get('find').value = name; v.page.get('find').dispatchEvent({ type: 'input' }); return v.page.get('found').querySelectorAll('button').filter((b) => b.textContent.includes('Game stand')).map((b) => b.children[0] as string); };
    for (const s of gone) for (const name of found(s.name.split(' (')[0]!)) expect(names.has(name!), name).toBe(true);
    expect(found('Three In A Row')).toEqual([]); expect(found('Duck Pond')).toEqual(['Duck Pond']);
  });
});

describe('the wait for the grounds', () => {
  it('shows the picture of the gate until the map is drawn, and takes it away at once where less motion is asked for', async () => {
    for (const calm of [false, true]) {
      const { page, picture } = await arrive(`?${FAIR}${QUIET}`, { calm }), wait = page.get('wait');
      expect(wait.hidden).toBeFalsy(); expect(wait.classList.contains('gone')).toBe(false); expect(wait.textContent).toMatch(/Setting up the fair/);
      vi.useFakeTimers();
      picture();
      expect(drawn.views.length).toBe(1); expect(wait.classList.contains('gone')).toBe(true);
      vi.advanceTimersByTime(calm ? 1 : 700); expect(!!wait.hidden).toBe(calm);
      vi.advanceTimersByTime(200); expect(wait.hidden).toBe(true);
      vi.useRealTimers();
    }
  });
});

describe('the grounds while the people are still on their way', () => {
  it('are not drawn half done, and the picture of the gate stays', async () => {
    // Pictures that never come.
    vi.stubGlobal('Image', class { decode(): Promise<void> { return new Promise(() => {}); } });
    const { page, picture } = await arrive(`?${FAIR}&people=low&guests=realistic`);
    picture(); picture();
    expect(drawn.views).toEqual([]); expect(page.get('wait').classList.contains('gone')).toBe(false);
  });
});

describe('the grounds page where the 3D view cannot start', () => {
  it('says so, and the day still runs to its end', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    drawn.broken = true;
    const { page, picture } = await arrive(`?${FAIR}${QUIET}`);
    expect(page.get('wait').classList.contains('gone')).toBe(true); expect(page.get('notice').hidden).toBe(false); expect(page.get('notice').textContent).toMatch(/cannot show the 3D view.*day still runs/);
    let now = performance.now(); const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    page.get('day-play').press();
    for (let i = 0; i < 20_000 && page.body.dataset.phase !== 'over'; i++) { now += 100; picture(); }
    clock.mockRestore();
    expect(page.body.dataset.phase).toBe('over');
  });
});

describe('the button that looks inside', () => {
  const BARN = 'Woolly Barn', barn = map.buildings.find((b) => b.name === BARN)!.id, look = (page: LivePage): Live => page.get('day-stands').querySelector('[data-look]');
  for (const phone of [false, true]) it(`takes the view over the building and back, ${phone ? 'on a phone' : 'on a wide screen'}`, async () => {
    const v = await arrive(`?${FAIR}${QUIET}`, { phone, calm: true });
    v.search(BARN);
    const before = v.picture(), button = look(v.page);
    expect(v.marked()!.key).toBe(barn); expect(button.textContent).toBe(LOOK_LABELS.open); expect(button.attributes.get('aria-expanded')).toBe('false');
    button.press();
    const there = v.picture();
    expect(button.textContent).toBe(LOOK_LABELS.close); expect(button.attributes.get('aria-expanded')).toBe('true'); expect(v.page.active).toBe(button); expect(there).not.toEqual(before);
    const [x, y] = pixel(there, v.marked()!, v.screen) as [number, number];
    expect(x).toBeGreaterThan(phone ? 0 : 342); expect(x).toBeLessThan(v.screen.width); expect(y).toBeGreaterThan(60); expect(y).toBeLessThan(phone ? 330 : 750);
    button.press();
    expect(v.picture()).toEqual(before); expect(button.textContent).toBe(LOOK_LABELS.open);
    // The other way: the player zooms out.
    button.press(); v.picture(); expect(button.textContent).toBe(LOOK_LABELS.close);
    v.page.get('controls').querySelectorAll('button').find((b) => b.dataset.do === 'out')!.press();
    v.picture(); expect(button.textContent).toBe(LOOK_LABELS.open);
    expect(v.place.search).not.toMatch(/look|inside/);
  });
});
