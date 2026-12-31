import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { TUNABLES as T } from '@sim/tunables.ts';
import names from '../../../assets/data/ohio/names.json';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { backText, causeText, hintText, moodText, orderStands, restText } from '../../../src/day/stand-panel.ts';
import type { StandNow } from '../../../src/day/stands.ts';
import { linesOf } from '../../../src/day/stand-books.ts';
import words from '../../../src/day/stands.json';
import map from '../../../src/grounds/map.json';
import { DayView, LEFT } from '../../../src/day/view.ts';
import { formatMoney } from '../../../src/format.ts';
import { LivePage } from '../live-dom.ts';
import type { Live } from '../live-dom.ts';

afterEach(() => { vi.unstubAllGlobals(); });
const BROKEN = 'seed=1&start=rundown&level=hard&plan=n4.5.8.3.3.4', HOURS = T.calendar.hours;

/** Opens the grounds at an address with the panel of the stands open. */
function visit(query: string, phone = false) {
  const page = new LivePage(phone), asked = readDay(`?${query}`), day = new DayController(asked.settings, undefined, { orders: asked.orders ?? [] });
  day.open(asked.day, true);
  if (asked.hour) day.goTo(asked.hour);
  const told: unknown[] = [], view = new DayView(page.host as unknown as HTMLElement, day, { places: DAY.zones, onPhase() {}, onStand: (...said) => { told.push(said); } }), panel = page.get('day-stands'), open = (): boolean => panel.classList.contains('open');
  const rows = (): Live[] => panel.querySelectorAll('[data-stand]'), pick = (id: number): void => rows().find((r) => r.dataset.stand === String(id))!.press(), back = (): Live => panel.querySelector('[data-back]');
  const escape = (from: Live): void => { (from as unknown as { hear(e: object): void }).hear({ type: 'keydown', key: 'Escape', bubbles: true, target: from, stopPropagation() {} }); };
  return { page, day, view, told, panel, open, rows, pick, back, escape, button: page.get('day-stands-open') };
}
const stand = (more: Partial<StandNow>): StandNow => ({ id: 1, name: 'Tacos 1', sign: 'TACOS', food: 'tacos', at: null, terms: { supplies: 0.45, fixed: 100, lodging: 0, needs: 50, stay: 'none', fee: 0 }, pace: null, listed: false, grade: 2, lot: 'back', side: 0, category: 1, kind: 'Meals, outside', rate: 0.25, usual: 0.15, hour: { sales: 0, share: 0 }, today: { sales: 0, share: 0 }, season: { sales: 0, share: 0 }, line: 0, mood: 80, causes: [], found: [], ...more });

describe('the words', () => {
  it('has a word for each band of the simulation', () => {
    const [a, b, c] = T.mood.bands as [number, number, number];
    expect([a - 1, a, b - 1, b, c - 1, c, 98].map((m) => moodText(m).split(',')[0])).toEqual(['Ready to leave', 'Very unhappy', 'Very unhappy', 'Unhappy', 'Unhappy', 'Settled', 'Settled']);
    expect(moodText(72.4)).toBe('Unhappy, 72 of 100');
    expect([10, 50, 72.4, 98].map(backText)).toEqual(['Unlikely, about 10 in 100', 'In doubt, about 50 in 100', 'Likely, about 72 in 100', 'Very likely, about 98 in 100']);
  });
  it('calls unhappy just the stands that the Vendors tab counts as unhappy', () => {
    // The Vendors tab counts a stand as unhappy under the simulation's own mark. The words here must not say otherwise of any mood.
    expect(T.mood.bands.at(-1)).toBe(T.mood.unhappyBelow);
    for (let mood = 0; mood <= 100; mood += 0.5) expect(moodText(mood).startsWith('Settled'), String(mood)).toBe(mood >= T.mood.unhappyBelow);
  });
  it('has plain words for every cause of the simulation, and a hint only where the game offers something', () => {
    const contexts = [{ day: 0, dow: 2 }, { day: 1, dow: 3 }, { day: 2, dow: 4 }], s = stand({ found: [2] });
    const said = Object.keys(words.causes).map((cause) => causeText(cause as 'broken', s, contexts));
    expect(said).toEqual(["The fair's share is over the usual 15%", 'Food deal days', "Cheap stands of the fair's own", 'It needs a power hookup and has none', 'Guests gave up on long lines for meals', 'Slow days from the weather', 'Broken into overnight, found on Day 3, Fri']);
    expect(causeText('broken', stand({ found: [1, 2] }), contexts)).toBe('Broken into overnight, found on Day 2, Thu and Day 3, Fri');
    expect(hintText('commission', 0)).toMatch(/lower share on the Vendors tab/);
    expect(hintText('broken', 0)).toMatch(/officers/);
    expect(hintText('longLines', 0)).toBeNull();
    expect(hintText('longLines', 1)).toMatch(/To fix/);
    for (const cause of ['dealDays', 'cheapStand', 'noHookup', 'weather'] as const) expect(hintText(cause, 1)).toBeNull();
  });
  it('says what is left of a low mood only when the causes do not make it up', () => {
    expect(restText(stand({ mood: 98 }))).toBe('Nothing weighs on it. About 2 in 100 stands leave every winter whatever the fair does.');
    expect(restText(stand({ mood: 60 }))).toMatch(/^It comes down to what the stand takes home against what it needs/);
    expect(restText(stand({ mood: 60, causes: [{ cause: 'commission', points: 38 }] }))).toBeNull();
    expect(restText(stand({ mood: 60, causes: [{ cause: 'commission', points: 20 }] }))).toMatch(/^The rest /);
  });
  it('names no word twice, since the second would hide the first', () => { const text = readFileSync(new URL('../../../src/day/stands.json', import.meta.url), 'utf8'), labels = text.slice(text.indexOf('"labels"')).replace(/\{[^{}]*:[^{}]*\}/g, '{}'), keys = [...labels.matchAll(/"(\w+)": /g)].map((m) => m[1]); expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]); });
  it('uses no em dash and never the word dear', () => { expect(JSON.stringify(words)).not.toMatch(/\u2014|\bdear\b/i); });
  it('orders the stands by name, by mood or by sales, with numbers in names as numbers', () => {
    const list = [stand({ id: 1, name: 'Tacos 10', mood: 50, today: { sales: 5, share: 1 } }), stand({ id: 2, name: 'Tacos 2', mood: 90, today: { sales: 9, share: 1 } }), stand({ id: 3, name: 'Beer', mood: 70, today: { sales: 7, share: 1 } })];
    expect(orderStands(list, 'name').map((s) => s.id)).toEqual([3, 2, 1]);
    expect(orderStands(list, 'mood').map((s) => s.id)).toEqual([1, 3, 2]);
    expect(orderStands(list, 'sales').map((s) => s.id)).toEqual([2, 3, 1]);
  });
});

describe('the panel of the stands', () => {
  for (const phone of [false, true]) it(`opens on a list of every stand, shows one, goes back and closes${phone ? ', on a phone' : ''}`, () => {
    const v = visit('seed=1&start=today&day=3&clock=13', phone);
    expect(v.open()).toBe(false);
    v.button.press();
    expect(v.open()).toBe(true);
    expect(v.rows()).toHaveLength(134);
    expect(v.panel.textContent).toContain(words.labels.intro);
    expect(v.panel.textContent).toContain(words.labels.games);
    v.pick(20);
    const s = v.day.foodStands.stands.find((x) => x.id === 20)!;
    expect(v.rows()).toHaveLength(0);
    for (const said of [s.name, 'grade', formatMoney(s.today.sales), formatMoney(s.season.share), moodText(s.mood!), backText(s.mood!)]) expect(v.panel.textContent).toContain(said);
    expect(v.page.active).toBe(v.back());
    v.back().press();
    expect(v.rows()).toHaveLength(134);
    expect(v.page.active!.dataset.stand).toBe('20');
    v.escape(v.page.active!);
    expect(v.open()).toBe(false);
    expect(v.page.active).toBe(v.button);
    v.button.press(); v.panel.querySelector('.shut').press();
    expect(v.open()).toBe(false);
  });
  it('calls every stand by its name, with what it sells under it, in the list and in its panel', () => {
    // The file names every stand of this fair, so the pizza names are taken out for this visit, to have stands without one.
    const all = names.food_stands, kept = [...all];
    all.splice(0, all.length, ...kept.filter((n) => n.item !== 'pizza'));
    onTestFinished(() => { all.splice(0, all.length, ...kept); });
    const v = visit('seed=1&start=today&day=3&clock=13'); v.button.press();
    for (const s of v.day.lots.stands) { const row = v.rows().find((r) => r.dataset.stand === String(s.id))!; expect(row.textContent.startsWith(s.name)).toBe(true); expect(row.textContent.toLowerCase()).toContain(s.food); }
    for (const s of [v.day.lots.stands[3]!, v.day.lots.stands.find((x) => x.lot!.building)!, v.day.lots.stands.find((x) => !x.named)!]) {
      v.pick(s.id);
      expect(v.panel.querySelector('h3').textContent).toBe(s.name);
      expect(v.panel.textContent).toContain(s.lot!.building ? `In ${map.buildings.find((b) => b.id === s.lot!.building)!.name}, ${s.lot!.place}.` : `Lot ${s.lot!.index! + 1}, ${s.lot!.place}.`);
      if (s.sign !== s.name.toUpperCase()) expect(v.panel.textContent).toContain(`Its sign reads ${s.sign}.`);
      v.back().press();
    }
    expect(v.panel.textContent).not.toMatch(/do not say which sign/);
  });
  it('has the statement of a stand, so far and for the whole season at this pace, each line as the simulation has it', () => {
    const v = visit('seed=1&start=today&plan=c20&day=5&clock=23'), cell = (kind: 'line' | 'pace', name: string): string => v.panel.querySelectorAll(`[data-${kind}]`).find((c) => c.dataset[kind] === name)!.textContent;
    v.button.press();
    for (const id of [2, 60, 100]) {
      v.pick(id);
      const s = v.day.foodStands.stands.find((x) => x.id === id)!;
      for (const [kind, sold] of [['line', s.season], ['pace', s.pace!]] as const) {
        const l = linesOf(s.terms, sold), says = { sales: l.sales, share: -l.share, left: l.left, supplies: -l.supplies, fixed: -l.fixed, lodging: -l.lodging, takes: l.takes, needs: l.needs, over: l.over, fair: l.share, fee: s.terms.fee, both: l.share + s.terms.fee };
        for (const [name, value] of Object.entries(says)) expect(cell(kind, name), `${id} ${kind} ${name}`).toBe(formatMoney(value));
      }
      // The amounts of a season stand there whole on every day, and say so.
      for (const name of ['fixed', 'lodging', 'needs', 'fee']) { expect(cell('line', name)).toBe(cell('pace', name)); expect(v.panel.querySelectorAll('[data-line]').find((c) => c.dataset.line === name)!.parent!.textContent).toContain(words.labels.whole); }
      v.back().press();
    }
    expect(v.panel.textContent).not.toContain(words.labels.deals);
  });
  it('knows no pace before the first day is over', () => {
    const v = visit('seed=1&start=today&clock=15'); v.button.press(); v.pick(4);
    expect(v.panel.querySelectorAll('[data-pace]').every((c) => c.textContent === '-')).toBe(true);
    expect(v.panel.textContent).toContain(words.labels.noPace);
    v.day.goTo(HOURS); v.view.changed();
    expect(v.panel.querySelectorAll('[data-pace]').some((c) => c.textContent === '-')).toBe(false);
  });
  it('writes a dash for what a stand takes home until the first day is over, and a figure for every stand after it', () => {
    const takes = (v: ReturnType<typeof visit>): string[] => v.panel.querySelectorAll('td').filter((c) => c.dataset.column === 'takes').map((c) => c.textContent);
    const first = visit('seed=1&start=rundown&day=1&clock=13');
    first.button.press(); first.panel.querySelectorAll('[data-view]').find((b) => b.dataset.view === 'books')!.press();
    expect(takes(first).length).toBe(first.day.foodStands.stands.length + 1); expect(new Set(takes(first))).toEqual(new Set(['-']));
    const later = visit('seed=1&start=rundown&day=3&clock=13');
    later.button.press(); later.panel.querySelectorAll('[data-view]').find((b) => b.dataset.view === 'books')!.press();
    expect(takes(later).every((text) => /^-?\$[\d,]+$/.test(text)), takes(later).slice(0, 3).join(' ')).toBe(true);
  });
  for (const start of ['rundown', 'today']) it(`has the books of all stands with a total that is the fair's own, at the ${start} fair`, () => {
    const v = visit(`seed=1&start=${start}&day=3&clock=13`), view = (name: string): Live => v.panel.querySelectorAll('[data-view]').find((b) => b.dataset.view === name)!, sorts = (name: string): Live => v.panel.querySelectorAll('[data-sort]').find((b) => b.dataset.sort === name)!;
    v.button.press(); expect(v.panel.querySelectorAll('[data-view]').map((b) => b.textContent)).toEqual(['The list', 'The books']); view('books').press();
    const { stands } = v.day.foodStands, total = (name: string): string => v.panel.querySelectorAll('[data-total]').find((c) => c.dataset.total === name)!.textContent, add = (of: (s: StandNow) => number): string => formatMoney(stands.reduce((n, s) => n + of(s), 0));
    expect(v.rows()).toHaveLength(stands.length);
    expect(total('today')).toBe(formatMoney(v.day.state.now.food.flat().reduce((a, b) => a + b, 0)));
    expect([total('season'), total('share')]).toEqual([add((s) => s.season.sales), add((s) => s.season.share)]);
    // What a stand takes home is told for the whole season at this pace, never so far: so far every stand has paid a season's fixed costs out of a few days' sales.
    expect([total('takes'), total('needs')]).toEqual([add((s) => linesOf(s.terms, s.pace!).takes), add((s) => s.terms.needs)]);
    expect(total('takes')).not.toBe(add((s) => linesOf(s.terms, s.season).takes));
    const takes = (id: number): number => { const s = stands.find((x) => x.id === id)!; return linesOf(s.terms, s.pace!).takes; };
    // Most sold first, then by whatever column is pressed, up and down.
    const first = (): number => Number(v.rows()[0]!.dataset.stand), best = (of: (s: StandNow) => number): number => stands.reduce((a, b) => (of(b) > of(a) ? b : a)).id;
    expect(first()).toBe(best((s) => s.season.sales));
    sorts('takes').press(); expect(takes(first())).toBe(takes(best((s) => takes(s.id)))); expect(v.page.active!.dataset.sort).toBe('takes');
    sorts('takes').press(); expect(takes(first())).toBe(takes(best((s) => -takes(s.id))));
    sorts('name').press(); expect(v.rows()[0]!.textContent).toBe([...stands].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))[0]!.name);
    const id = first(); v.rows()[0]!.press();
    expect(v.panel.querySelector('h3').textContent).toBe(stands.find((s) => s.id === id)!.name);
    v.back().press();
    expect(v.page.active!.dataset.stand).toBe(String(id)); expect(v.rows()).toHaveLength(stands.length);
    view('list').press(); expect(v.panel.querySelectorAll('[data-sort]')).toHaveLength(0);
  });
  it('opens on what is pressed on the map: a stand, a hall with its stands and a game stall, and says what is picked', () => {
    const v = visit('seed=1&start=rundown&day=2&clock=13'), hall = 'red-brick-marketplace', inside = v.day.lots.stands.filter((s) => s.lot!.building === hall);
    v.view.showStand({ kind: 'stand', id: 5 });
    expect(v.open()).toBe(true); expect(v.told.at(-1)).toEqual([{ kind: 'stand', id: 5 }, false]);
    expect(v.panel.querySelector('h3').textContent).toBe(v.day.lots.stands[5]!.name);
    v.panel.querySelector('[data-show]').press(); expect(v.told.at(-1)).toEqual([{ kind: 'stand', id: 5 }, true]);
    v.view.showStand({ kind: 'hall', building: hall });
    expect(v.rows().map((r) => Number(r.dataset.stand)).sort((a, b) => a - b)).toEqual(inside.map((s) => s.id));
    expect(v.panel.textContent).toContain('In Red Brick Marketplace');
    if (inside.length > 0) { v.rows()[0]!.press(); expect(v.back().textContent).toBe('Red Brick Marketplace'); v.back().press(); expect(v.rows()).toHaveLength(inside.length); }
    v.view.showStand({ kind: 'stall', id: v.day.stalls.find((s) => s.name === 'Duck Pond')!.id }, true);
    expect(v.panel.textContent).toContain('Duck Pond'); expect(v.panel.textContent).toContain(words.labels.games); expect(v.page.active).toBe(v.back());
    v.back().press(); expect(v.told.at(-1)).toEqual([null, false]); expect(v.rows()).toHaveLength(67);
    v.pick(9); v.escape(v.page.active!); expect(v.told.at(-1)).toEqual([null, false]);
    v.button.press(); expect(v.told.at(-1)).toEqual([{ kind: 'stand', id: 9 }, false]);
  });
  it('says of a stand that the To fix list names, and only of that one, that it is shut there', () => {
    let seen = 0;
    for (let seed = 1; seed <= 12 && seen < 2; seed++) {
      const v = visit(`seed=${seed}&start=today&level=hard`); v.button.press();
      expect(v.day.foodStands.stands.some((s) => s.listed)).toBe(false);
      v.day.goTo(4); v.view.changed();
      const listed = v.day.foodStands.stands.filter((s) => s.listed), items = v.day.list!.items.filter((i) => i.open).map((i) => i.where).join();
      if (v.day.foodStands.shut > 0) expect(listed.length).toBeGreaterThan(0);
      for (const s of listed) { expect(items).toContain(`${s.name.replace(/^The /, '')} stand`); v.pick(s.id); expect(v.panel.textContent).toContain(words.labels.listed); v.back().press(); seen++; }
      const other = v.day.foodStands.stands.find((s) => !s.listed)!; v.pick(other.id); expect(v.panel.textContent).not.toContain(words.labels.listed);
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('follows the clock and does not stop it', () => {
    const v = visit('seed=1&start=today&day=3');
    v.day.play(); v.button.press(); v.pick(20);
    const now = (): boolean => v.panel.textContent.includes(words.labels.hour);
    expect(now()).toBe(true);
    expect(v.day.clock.playing).toBe(true);
    expect(v.panel.textContent).toContain(words.labels.waiting);
    const seen = new Set<string>();
    while (!v.day.over) { v.view.tick(1); seen.add(v.panel.querySelector('[data-today]').textContent); expect(v.panel.querySelector('[data-back]')).toBeTruthy(); }
    expect(seen.size).toBeGreaterThan(50);
    expect(v.panel.querySelector('[data-today]').textContent).toBe(formatMoney(v.day.foodStands.stands.find((x) => x.id === 20)!.today.sales));
    expect(v.panel.textContent).toContain(words.labels.over);
    // The day's whole is left, without an hour or a line.
    expect(now()).toBe(false);
    expect(v.panel.textContent).not.toContain(words.labels.lineNote);
  });
  it('keeps the keyboard on the stand it was on when an hour passes', () => {
    const v = visit('seed=1&start=today&day=3');
    v.button.press();
    v.rows()[30]!.focus();
    const id = v.page.active!.dataset.stand;
    v.day.play(); while (v.day.clock.hour < 1.5) v.view.tick(1);
    expect(v.page.active!.dataset.stand).toBe(id);
    expect(v.panel.contains(v.page.active)).toBe(true);
  });
  it('shares the left side with the panels there, and a phone with all of them', () => {
    expect(LEFT).toContain('day-stands');
    const wide = visit('seed=1'), shown = (v: typeof wide, id: string): boolean => v.page.get(id).classList.contains('open');
    wide.button.press(); wide.page.get('day-changes-open').press();
    expect([wide.open(), shown(wide, 'day-changes')]).toEqual([false, true]);
    const phone = visit('seed=1', true);
    phone.page.get('day-hour-open').press(); phone.button.press();
    expect([phone.open(), shown(phone, 'day-hour')]).toEqual([true, false]);
  });
  it('says nothing of a break-in on the evening before, and marks the stand in the list and in its panel from the morning on', () => {
    const v = visit(`${BROKEN}&day=2&clock=23`), said = /broken into/i;
    v.button.press();
    expect(v.panel.textContent).not.toMatch(said);
    v.day.open(2); v.view.changed();
    const hit = v.rows().filter((r) => said.test(r.textContent));
    expect(hit).toHaveLength(1);
    const id = Number(hit[0]!.dataset.stand);
    v.pick(id);
    expect(v.panel.textContent).toContain('Broken into overnight, found on Day 3, Fri');
    expect(v.panel.textContent).toContain('with what this morning found');
    v.day.open(1); v.view.changed();
    expect(v.panel.textContent).not.toMatch(said);
    v.day.goTo(HOURS); v.view.changed();
    expect(v.panel.textContent).not.toMatch(said);
  });
  it('says before the first day is over that no mood is known yet', () => {
    const v = visit('seed=1'); v.button.press(); v.pick(v.day.foodStands.stands[0]!.id);
    expect(v.panel.textContent).toContain(words.labels.noMood);
    expect(v.panel.textContent).not.toMatch(/in 100|of 100/);
  });
  it('says that outdoor stands cannot sell in a storm, and only those', () => {
    let checked = 0;
    for (let seed = 1; seed < 40 && !checked; seed++) for (const c of new DayController(readDay(`?seed=${seed}`).settings).contexts) if (c.weather === 'storm' && !checked) {
      const v = visit(`seed=${seed}&start=today&day=${c.day + 1}`); v.day.goTo(c.stormFrom + 1); v.view.changed(); v.button.press();
      for (const side of [0, 1]) { const s = v.day.foodStands.stands.find((x) => x.side === side)!; v.pick(s.id); if (side === 0) expect(s.hour.sales).toBeCloseTo(0, 6); expect(v.panel.textContent.includes(words.labels.storm)).toBe(side === 0); v.back().press(); }
      checked++;
    }
    expect(checked).toBe(1);
  });
});
