import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { NightFind } from '@sim/core/types.ts';
import { dayAddress, followDay, newsAsked, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { setUpNews } from '../../../src/day/news.ts';
import { browserKeeper } from '../../../src/keeper.ts';
import type { Keeper } from '../../../src/keeper.ts';
import { DAY } from '../../../src/day/settings.ts';
import { DayView } from '../../../src/day/view.ts';
import type { DayHooks } from '../../../src/day/view.ts';
import { NEWS_LABELS, NOTHING_FOUND, QUIET_NIGHT } from '../../../src/labels.ts';
import { LivePage } from '../live-dom.ts';
import type { Live } from '../live-dom.ts';

// Stands between the page and the simulation, so that one night can be made to leave something or nothing, with all the rest of the season the same.
const night = vi.hoisted(() => ({ day: -1, finds: [] as unknown[] }));
vi.mock('../../../src/season-run.ts', async (load) => {
  const real = await load<typeof import('../../../src/season-run.ts')>();
  return { ...real, bookDay: (...given: Parameters<typeof real.bookDay>) => {
    const booked = real.bookDay(...given), last = booked.progress.days.at(-1)!;
    if (last.day !== night.day) return booked;
    // The simulation books the bill on the day itself, so the day's net moves with it.
    const finds = night.finds as NightFind[], bill = (list: readonly NightFind[]): number => list.reduce((sum, f) => sum + f.cost, 0);
    const result = { ...last, contribution: last.contribution + bill(last.overnight!.finds) - bill(finds), overnight: { ...last.overnight!, finds } }, progress = { ...booked.progress, days: [...booked.progress.days.slice(0, -1), result] };
    return { progress, played: { ...booked.played, result, found: real.foundAfter(progress) } };
  } };
});

const LAST = T.calendar.seasonDays - 1, PLAN = 'start=rundown&level=hard&plan=n4.5.8.3.3.4', SEED1 = `?seed=1&${PLAN}`, SEED2 = `?seed=2&${PLAN}`;
const source = (path: string): string => readFileSync(new URL(`../../..${path}`, import.meta.url), 'utf8');

beforeEach(() => { Object.assign(night, { day: -1, finds: [] }); });
afterEach(() => { vi.unstubAllGlobals(); });

/** Opens the grounds at an address, as the page does: the day of the address with its orders, and the hour if it names one. */
function visit(search: string, { phone = false, hooks = {} }: { phone?: boolean; hooks?: Partial<DayHooks> } = {}) {
  const page = new LivePage(phone), asked = readDay(search), day = new DayController(asked.settings, undefined, { orders: asked.orders ?? [] });
  day.open(asked.day, true);
  if (asked.hour) day.goTo(asked.hour);
  const view = new DayView(page.host as unknown as HTMLElement, day, { places: DAY.zones, onPhase() {}, ...hooks }), panel = page.get('day-hour');
  const shut = (): void => panel.querySelector('.shut').press(), isOpen = (id = 'day-hour'): boolean => page.get(id).classList.contains('open');
  const pick = (d: number): void => page.get('day-list').querySelectorAll('[data-day]')[d]!.press();
  /** Lets the clock run to an hour of the day, a second at a time. */
  const run = (hour: number): void => { day.play(); while (day.clock.hour < hour) view.tick(1); };
  /** What the panel says of the hour. */
  const says = (): string => panel.below.find((e) => e.attributes.get('role') === 'status')!.textContent;
  return { page, day, view, panel, shut, isOpen, pick, run, says };
}
type Visit = ReturnType<typeof visit>;

describe('a day that arrives with something found after closing', () => {
  for (const phone of [false, true]) describe(phone ? 'on a phone' : 'on a wide screen', () => {
    const expectNews = (v: Visit): void => { expect(v.isOpen()).toBe(true); expect(v.page.get('day-hour-open').attributes.get('aria-pressed')).toBe('true'); expect(v.says()).toMatch(/^Overnight /); expect(v.panel.below.some((e) => e.dataset.first === 'story')).toBe(true); };
    it('opens the panel when the address brings it, with or without its first hour named', () => {
      for (const q of [`${SEED2}&day=9`, `${SEED1}&day=3`, `${SEED1}&day=3&clock=9`]) expectNews(visit(q, { phone }));
      const v = visit(`${SEED1}&day=3`, { phone }), hit = v.day.foodStands.stands.find((s) => s.found.includes(2))!;
      expect(v.says()).toContain(`${hit.name} was broken into`);
    });
    it('opens it when a link of the season page brings it', () => {
      const { settings } = readDay(SEED2);
      expectNews(visit(`?${dayAddress(settings, 8).split('?')[1]!}`, { phone }));
    });
    it('opens it when the player goes on to that day, and the clock runs as it did', () => {
      const v = visit(`${SEED2}&day=8`, { phone });
      if (v.isOpen()) v.shut();
      v.run(14); v.page.get('day-report').close(); v.pick(8);
      expectNews(v); expect(v.day.clock.playing).toBe(true); expect(v.day.clock.hour).toBe(0);
    });
    it('opens it when the day is started again, from the list, from the day report and with the space bar at the end', () => {
      const v = visit(`${SEED2}&day=9`, { phone });
      v.shut(); v.page.get('day-again').press(); expectNews(v); expect(v.day.clock.playing).toBe(false);
      v.shut(); v.run(14); expect(v.isOpen()).toBe(false);
      v.page.get('day-report').querySelector('footer').querySelector('button').press(); expectNews(v);
      v.shut(); v.run(14); v.view.toggle(); expectNews(v);
    });
  });
  it('has the panel open before the news is written, so its status region tells it as it tells any other', () => {
    const v = visit(`${SEED2}&day=8`), status = v.panel.below.find((e) => e.attributes.get('role') === 'status')!, was = status.replaceChildren.bind(status), open: boolean[] = [];
    if (v.isOpen()) v.shut();
    status.replaceChildren = (...now) => { open.push(v.isOpen()); was(...now); };
    v.pick(8);
    expect(open.length).toBeGreaterThan(0); expect(open.every(Boolean)).toBe(true);
  });
  it('leaves the keyboard, the page and the clock alone', () => {
    for (const phone of [false, true]) {
      const v = visit(`${SEED2}&day=9`, { phone });
      expect(v.page.focused).toEqual([]); expect(v.page.active).toBeNull(); expect(v.page.scrolled).toBe(0); expect(v.day.clock).toMatchObject({ playing: false, hour: 0 });
      v.shut(); v.page.focused.length = 0;
      const again = v.page.get('day-again'); again.press();
      expect(v.isOpen()).toBe(true); expect(v.page.focused).toEqual([]); expect(v.page.active).toBe(again); expect(v.page.scrolled).toBe(0);
    }
  });
  it('makes room for the panel on a phone, and shares a wide screen with the panel of changes', () => {
    for (const phone of [false, true]) {
      const v = visit(`${SEED2}&day=8`, { phone });
      if (v.isOpen()) v.shut();
      v.page.get('day-changes-open').press(); v.pick(8);
      expect(v.isOpen()).toBe(true); expect(v.isOpen('day-changes')).toBe(!phone);
    }
  });
});

describe('every other morning and hour', () => {
  it('leaves the panel closed on each day of these fairs whose morning found nothing, and opens it on each that found something', () => {
    let found = 0, quiet = 0, trouble = 0, officers = 0;
    for (const search of [SEED1, SEED2, '?seed=3', `?seed=17&start=rundown&plan=n0.0.0.0.0.0`]) for (let d = 0; d <= LAST; d++) {
      const v = visit(`${search}&day=${d + 1}`);
      expect(v.isOpen(), `${search}, day ${d + 1}`).toBe(v.day.found.length > 0);
      if (d === 0) expect(v.isOpen()).toBe(false);
      if (v.day.found.length > 0) { found++; continue; }
      if (v.day.morning[0] === QUIET_NIGHT) quiet++;
      if (v.day.morning[0] === NOTHING_FOUND) trouble++;
      if (v.day.morning.length > 1) officers++;
    }
    expect(found).toBeGreaterThan(5); expect(quiet).toBeGreaterThan(5); expect(trouble).toBeGreaterThan(0); expect(officers).toBeGreaterThan(1);
  }, 30_000);
  it('leaves it closed after a quiet night with a line about officers', () => {
    const v = visit(`${SEED2}&day=3`);
    expect(v.day.morning).toHaveLength(2); expect(v.day.morning[0]).toBe(QUIET_NIGHT); expect(v.isOpen()).toBe(false);
  });
  it('leaves it closed on a day that the address opens at a later hour, though the first hour still tells of the night', () => {
    for (const clock of [10, 11, 18, 23]) expect(visit(`${SEED2}&day=9&clock=${clock}`).isOpen(), String(clock)).toBe(false);
    expect(visit(`${SEED2}&day=9&clock=10`).day.found).not.toEqual([]);
  });
  it('leaves a panel that the player opened as it is', () => {
    const v = visit(`${SEED2}&day=2`);
    if (v.isOpen()) v.shut();
    v.page.get('day-hour-open').press(); v.pick(2);
    expect(v.day.found).toEqual([]); expect(v.isOpen()).toBe(true);
  });
  it('puts away a panel that had opened by itself, so that a quiet morning is as it always was', () => {
    const v = visit(`${SEED1}&day=3`);
    expect(v.isOpen()).toBe(true); v.pick(0); expect(v.isOpen()).toBe(false);
    // Once the player has closed it and opened it, it is his.
    v.pick(2); expect(v.isOpen()).toBe(true); v.shut(); v.page.get('day-hour-open').press(); v.pick(0); expect(v.isOpen()).toBe(true);
  });
});

describe('a panel that the player closes', () => {
  it('stays closed for the rest of that morning, and back at 9:00', () => {
    for (const phone of [false, true]) {
      const v = visit(`${SEED2}&day=9`, { phone });
      v.shut(); expect(v.isOpen()).toBe(false);
      for (const hour of [0, 1, 2, 1, 0]) { v.day.goTo(hour); v.view.changed(); expect(v.isOpen(), String(hour)).toBe(false); }
      expect(v.day.found).not.toEqual([]);
      v.run(2); expect(v.isOpen()).toBe(false);
      v.page.get('day-again').press(); expect(v.isOpen()).toBe(true);
    }
  });
});

describe('the setting', () => {
  /** A place for the choice that a test can look into: what it holds, and everything that was written to it. */
  function keeper(held: string | null = null): Keeper & { held: string | null; writes: string[] } {
    const k = { held, writes: [] as string[], read: () => k.held, write: (value: string) => { k.writes.push(value); k.held = value; } };
    return k;
  }
  /** The part of the page that main.ts hands the setting to, and the page's buttons. */
  function setting(search: string, kept: Keeper = keeper()) {
    const page = new LivePage();
    for (const id of ['news-title', ...DAY.news.map((n) => `news-${n}`)]) { const e = new (page.body.constructor as new (tag: string, page: LivePage) => Live)('button', page); e.setAttribute('id', id); page.body.append(e); }
    return { page, news: setUpNews(search, kept), pressed: () => DAY.news.map((n) => page.get(`news-${n}`).attributes.get('aria-pressed')) };
  }
  it('is on unless the address says otherwise, as the other choices of the page are read', () => {
    for (const q of ['', '?day=4', '?news=', '?news=x', '?news=constructor', '?news=opens']) expect(newsAsked(q), q).toBe('opens');
    expect(newsAsked('?news=closed')).toBe('closed');
    // Each choice is one the address could ask for as well, so a press and an address end up at the same setting.
    for (const n of DAY.news) expect(newsAsked(`?news=${n}`)).toBe(n);
  });
  it('says in plain words what is chosen, and follows a press', () => {
    const { page, news, pressed } = setting('');
    expect([page.get('news-title').textContent, page.get('news-opens').textContent, page.get('news-closed').textContent]).toEqual(['Morning news', 'Opens by itself', 'Stays closed']);
    expect(NEWS_LABELS.title).toBe('Morning news');
    expect(news.opens).toBe(true); expect(pressed()).toEqual(['true', 'false']);
    page.get('news-closed').press(); expect(news.opens).toBe(false); expect(pressed()).toEqual(['false', 'true']);
    page.get('news-opens').press(); expect(news.opens).toBe(true); expect(pressed()).toEqual(['true', 'false']);
    const off = setting('?news=closed'); expect(off.news.opens).toBe(false); expect(off.pressed()).toEqual(['false', 'true']);
  });
  it('keeps the panel closed on every way in while it is off, and changes nothing until a day arrives', () => {
    for (const phone of [false, true]) {
      let on = false;
      const v = visit(`${SEED2}&day=9`, { phone, hooks: { newsOpens: () => on } });
      expect(v.isOpen()).toBe(false);
      v.page.get('day-again').press(); expect(v.isOpen()).toBe(false);
      v.pick(8); expect(v.isOpen()).toBe(false);
      v.run(14); v.view.toggle(); expect(v.isOpen()).toBe(false);
      on = true; v.view.changed(); expect(v.isOpen()).toBe(false);
      v.page.get('day-again').press(); expect(v.isOpen()).toBe(true);
      on = false; v.view.changed(); expect(v.isOpen()).toBe(true);
    }
  });
  it('remembers a press for the next visit, and writes nothing but a press', () => {
    const k = keeper(), first = setting('', k);
    expect(first.news.opens).toBe(true); expect(k.writes).toEqual([]);
    first.page.get('news-closed').press(); expect(k.writes).toEqual(['closed']);
    // The next visit, with an address that says nothing about it.
    const next = setting('?seed=2&day=9', k);
    expect(next.news.opens).toBe(false); expect(next.pressed()).toEqual(['false', 'true']); expect(k.writes).toEqual(['closed']);
    next.page.get('news-opens').press(); expect(k.writes).toEqual(['closed', 'opens']);
    expect(setting('', k).news.opens).toBe(true);
    // Only the name of a choice is ever kept: nothing of a day, a night or a fair.
    for (const written of k.writes) expect(DAY.news).toContain(written);
  });
  it('lets the address have the last word for one visit, and leaves what is remembered as it was', () => {
    const closed = keeper('closed'), opens = keeper('opens');
    expect(setting('?news=opens', closed).news.opens).toBe(true); expect(setting('?news=closed', opens).news.opens).toBe(false);
    expect([closed.held, opens.held, closed.writes, opens.writes]).toEqual(['closed', 'opens', [], []]);
    // An address that names no choice leaves it to what is remembered.
    for (const q of ['', '?news=', '?news=x']) { expect(newsAsked(q, 'closed'), q).toBe('closed'); expect(newsAsked(q, 'opens'), q).toBe('opens'); }
  });
  it('opens by itself when what was kept is no choice at all', () => {
    for (const held of [null, '', 'x', 'OPENS', 'constructor', '0']) { expect(newsAsked('', held), String(held)).toBe('opens'); expect(setting('', keeper(held)).news.opens).toBe(true); }
  });
  it('keeps it in the browser under its own name, and goes without where the browser keeps nothing', () => {
    const held = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); } });
    const k = browserKeeper(DAY.kept.news);
    expect(k.read()).toBeNull(); k.write('closed'); expect(k.read()).toBe('closed'); expect([...held.keys()]).toEqual([DAY.kept.news]);
    expect(DAY.kept.news).toMatch(/^[a-z][a-z.-]+$/);
    // A browser that refuses, and one that has no such place.
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('refused'); }, setItem: () => { throw new Error('refused'); } });
    const refused = browserKeeper(DAY.kept.news);
    expect(refused.read()).toBeNull(); expect(() => refused.write('closed')).not.toThrow();
    vi.stubGlobal('localStorage', undefined);
    const none = browserKeeper(DAY.kept.news);
    expect(none.read()).toBeNull(); expect(() => none.write('closed')).not.toThrow();
    // The page uses it without being told to.
    expect(source('/src/day/news.ts')).toMatch(/keeper: Keeper = browserKeeper\(DAY\.kept\.news\)/);
  });
  it('is read from the address like the other choices, which stays as it was while the days go by, and is in no link', () => {
    const { settings } = readDay(`${SEED2}&day=9&news=closed&motion=0`);
    expect(followDay(`${SEED2}&day=9&news=closed&motion=0`, settings, 9, [])).toMatch(/news=closed&motion=0/);
    for (const link of [dayAddress(settings, 8), seasonAddress(settings), planAddress(settings)]) expect(link).not.toMatch(/news|motion/);
  });
  it('stands with the choices of the Settings panel, and the page hands it to the day', () => {
    const page = source('/grounds.html'), panel = page.slice(page.indexOf('id="graphics-choices"'), page.indexOf('id="foot"')), main = source('/src/grounds/main.ts');
    expect(panel).toMatch(/role="group" aria-labelledby="news-title"/);
    for (const n of DAY.news) expect(panel).toMatch(new RegExp(`<button id="news-${n}" type="button" aria-pressed="(true|false)">`));
    expect(main).toMatch(/news = setUpNews\(location\.search\)/); expect(main).toMatch(/newsOpens: \(\) => news\.opens/);
  });
  it('leaves the Motion choice to say whether the panel slides', () => {
    expect(source('/src/grounds/main.ts')).toMatch(/function setMotion\(on: boolean\): void \{[^}]*document\.body\.dataset\.motion = /);
    expect(source('/src/day/day.css')).toMatch(/body\[data-motion="off"\] #day-hour \{ transition: none; \}/);
  });
});

describe('the evening before', () => {
  const FIND: NightFind = { zone: 2, kind: 'stand', cost: 900, stand: 1 }, MESS: NightFind = { zone: 1, kind: 'mess', cost: 300 };
  /** Everything on the page and in its addresses at each hour of a day, as it runs from its first hour to its last. */
  function evening(search: string, d: number, finds: NightFind[], phone: boolean) {
    Object.assign(night, { day: d, finds });
    const told: string[] = [], v = visit(`${search}&day=${d + 1}`, { phone, hooks: { onAddress: () => { told.push('address'); }, onPhase: (p) => { told.push(p); } } });
    const pages: string[] = [], look = (): void => { pages.push(JSON.stringify([v.page.body.whole, told, v.page.focused, followDay(search, v.day.settings, v.day.day, v.day.orders), dayAddress(v.day.settings, v.day.day, v.day.orders), seasonAddress(v.day.settings, v.day.orders), planAddress(v.day.settings, v.day.orders)])); };
    look();
    for (let h = 1; h <= 14; h++) { v.run(h); look(); }
    return { v, pages };
  }
  it('is the same page with the same addresses whatever the night will bring, and only the morning is the first to tell', () => {
    for (const phone of [false, true]) for (const [search, d] of [[SEED1, 1], [SEED2, 7], [SEED2, 0], ['?seed=3', 4]] as const) {
      const none = evening(search, d, [], phone), some = evening(search, d, [FIND, MESS], phone);
      expect(some.pages).toEqual(none.pages);
      expect(none.v.day.day).toBe(d);
      Object.assign(night, { day: d, finds: [FIND, MESS] }); some.v.pick(d + 1); expect(some.v.isOpen()).toBe(true); expect(some.v.says()).toContain(`Overnight ${some.v.day.lots.stands.find((s) => s.id === FIND.stand)!.name} was broken into`);
      Object.assign(night, { day: d, finds: [] }); if (none.v.isOpen()) none.v.shut(); none.v.pick(d + 1); expect(none.v.isOpen()).toBe(false);
    }
  }, 30_000);
  it('is the same on the last day, whose night has no morning on the grounds', () => {
    const none = evening(SEED2, LAST, [], false), some = evening(SEED2, LAST, [FIND, MESS], false);
    expect(some.pages).toEqual(none.pages); expect(some.v.isOpen()).toBe(none.v.isOpen());
  });
});
