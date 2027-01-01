import { afterEach, describe, expect, it, vi } from 'vitest';
import { gamesShare } from '@sim/core/games.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { sortRows } from '../../../src/day/stand-books.ts';
import { stallState, stallTraffic } from '../../../src/day/stall-panel.ts';
import { STALL_COLUMNS, stallTotal } from '../../../src/day/stalls.ts';
import type { StallColumn } from '../../../src/day/stalls.ts';
import words from '../../../src/day/stands.json';
import { DayView } from '../../../src/day/view.ts';
import { zonesIn } from '../../../src/day/zone-hour.ts';
import { dayIncome } from '../../../src/day-report.ts';
import { formatCount, formatMoney } from '../../../src/format.ts';
import { LivePage } from '../live-dom.ts';
import type { Live } from '../live-dom.ts';

afterEach(() => { vi.unstubAllGlobals(); });
const G = words.stalls, W = words.labels, HOURS = T.calendar.hours;

/** The grounds at an address, with the panel of the stands. */
function visit(query: string) {
  const page = new LivePage(), asked = readDay(`?${query}`), day = new DayController(asked.settings); day.open(asked.day, true); if (asked.hour) day.goTo(asked.hour);
  const told: unknown[] = [], view = new DayView(page.host as unknown as HTMLElement, day, { places: DAY.zones, onPhase() {}, onStand: (...said) => { told.push(said); } }), panel = page.get('day-stands');
  const cell = (name: string, value: string): string => panel.querySelectorAll(`[data-${name}]`).find((c) => c.dataset[name] === value)!.textContent, rows = (): Live[] => panel.querySelectorAll('[data-stall]');
  const books = (): void => { page.get('day-stands-open').press(); panel.querySelectorAll('[data-view]').find((b) => b.dataset.view === 'books')!.press(); }, state = (): string => panel.querySelector('[data-state]').textContent;
  return { page, day, view, told, panel, cell, rows, books, state };
}

describe('the panel of a game stall', () => {
  for (const start of ['rundown', 'today']) it(`has its price, its places, its plays and its statement, each as the simulation has it, at the ${start} fair`, () => {
    const v = visit(`seed=3&start=${start}&day=4&clock=20`);
    for (const s of v.day.gameStalls) {
      v.view.showStand({ kind: 'stall', id: s.id });
      expect(v.panel.querySelector('h3').textContent).toBe(s.name); expect(v.told.at(-1)).toEqual([{ kind: 'stall', id: s.id }, false]);
      for (const text of [`A play costs $${T.games.kinds[s.kind].price}.`, `${T.games.kinds[s.kind].places} can play at once.`, `Lot ${s.lot}, ${s.place}.`, W.games, G.fair]) expect(v.panel.textContent).toContain(text);
      expect(v.state()).toBe(G.state[s.state!]);
      for (const key of ['hour', 'today'] as const) expect([v.cell('plays', key), v.cell('sold', key), v.cell('lost', key)]).toEqual([formatCount(s[key].plays), formatMoney(s[key].sales), formatCount(s[key].lost)]);
      for (const [kind, m] of [['line', s.season], ['now', s.today]] as const) for (const [name, value] of Object.entries({ sales: m.sales, prizes: -m.prizes, crew: -m.crew, share: -m.fairShare, keeps: m.keeps, fair: m.fairShare })) expect(v.cell(kind, name), `${s.id} ${kind} ${name}`).toBe(formatMoney(value));
      expect(v.panel.textContent).toContain(`The fair's ${T.midway.fairShare * 100}%`);
      expect(v.panel.textContent).not.toMatch(/mood|next season|owner|grade/i);
    }
  });
  it('says how many guests walk past it, against a usual stall', () => {
    expect(stallTraffic({ traffic: 1.25 })).toBe('About 25% more guests walk past it than past a usual stall.');
    expect(stallTraffic({ traffic: 0.55 })).toBe('About 45% fewer guests walk past it than past a usual stall.');
    expect(stallTraffic({ traffic: 1 })).toBe('About as many guests walk past it as past a usual stall.');
    const v = visit('seed=3&start=today&day=4&clock=20');
    for (const s of v.day.gameStalls) { expect(s.traffic).toBe(T.games.traffic[s.id as 'midway-main-1']); v.view.showStand({ kind: 'stall', id: s.id }); expect(v.panel.textContent).toContain(stallTraffic(s)); }
  });
  it('tells the plays that went on to another stall from those that came over, and a zone loses none on the way', () => {
    const v = visit('seed=3&start=today&day=4&clock=23'), stalls = v.day.gameStalls;
    for (const s of stalls) { v.view.showStand({ kind: 'stall', id: s.id }); for (const key of ['wentOn', 'cameOver'] as const) expect(v.cell('moved', key), s.id).toBe(formatCount(s.today[key])); }
    for (const zone of new Set(stalls.map((s) => s.zone))) { const here = stallTotal(stalls.filter((s) => s.zone === zone).map((s) => s.today)); expect(here.cameOver).toBeCloseTo(here.wentOn, 6); }
    expect(stallTotal(stalls.map((s) => s.today)).wentOn).toBeGreaterThan(0);
  });
  it('says how the hour stands: waiting, open, full, shut, in a storm, and over', () => {
    const v = visit('seed=1&start=today&day=4'), id = v.day.stalls[0]!.id; v.view.showStand({ kind: 'stall', id }); expect(v.state()).toBe(W.waiting);
    const seen = new Set<string>(), look = (): void => { v.view.changed(); const s = v.day.gameStalls.find((x) => x.id === (v.told.at(-1) as [{ id: string }])[0].id)!; seen.add(v.state()); if (!v.day.over && s.state !== 'shut') expect(v.state()).toBe(G.state[s.state!]); };
    for (const s of v.day.stalls) { v.view.showStand({ kind: 'stall', id: s.id }); v.day.again(); for (let h = 1; h <= HOURS; h++) { v.day.goTo(h); look(); } expect(v.state()).toBe(W.over); }
    expect([...seen]).toEqual(expect.arrayContaining([G.state.open, G.state.full]));
    // A zone that is closed by order: the stall says that it is shut, and no more. Its neighbours in the other zone go on.
    v.day.again(); v.day.goTo(3); const s = v.day.stalls[0]!; v.day.order({ kind: 'closeZone', zone: s.zone }); v.day.goTo(4); v.view.showStand({ kind: 'stall', id: s.id }); expect(v.state()).toBe(G.state.shut);
    const other = v.day.stalls.find((x) => x.zone !== s.zone)!; v.view.showStand({ kind: 'stall', id: other.id }); expect(v.state()).not.toBe(G.state.shut);
    for (let seed = 1; seed < 40; seed++) { const c = new DayController(readDay(`?seed=${seed}&start=today`).settings).contexts.find((x) => x.weather === 'storm'); if (!c) continue;
      const w = visit(`seed=${seed}&start=today&day=${c.day + 1}`); w.day.goTo(c.stormFrom + 1); w.view.showStand({ kind: 'stall', id }); expect(w.state()).toBe(G.state.storm); expect(w.cell('plays', 'hour')).toBe('0'); return; }
    throw new Error('no storm');
  });
  it('says that the grounds are closed for the night only when they are, and a storm without a guest stays a storm', () => {
    const v = visit('seed=1&start=today&day=4&clock=16'), s = v.day.gameStalls[0]!; v.view.showStand({ kind: 'stall', id: s.id });
    v.day.order({ kind: 'closeGrounds', hour: 8 }); v.day.goTo(8); v.view.changed(); expect(v.state()).toBe(G.state[v.day.gameStalls[0]!.state!]); expect(v.state()).not.toBe(W.over);
    v.day.goTo(10); v.view.changed(); expect(v.day.gameStalls[0]!.state).toBe('shut'); expect(v.day.over).toBe(false); expect(v.state()).toBe(W.over);
    expect(stallState({ state: 'storm' }, { over: false, reading: { ...v.day.reading!, guests: 0 } })).toBe(G.state.storm);
  });
  it('counts along with the clock, and has only the whole day once it is over', () => {
    const v = visit('seed=1&start=today&day=3'); v.view.showStand({ kind: 'stall', id: v.day.stalls[0]!.id }); v.day.play();
    const seen = new Set<string>(); while (!v.day.over) { v.view.tick(1); seen.add(v.cell('sold', 'today')); }
    expect(seen.size).toBeGreaterThan(50); expect(v.cell('sold', 'today')).toBe(formatMoney(v.day.gameStalls[0]!.today.sales)); expect(v.panel.textContent).not.toContain(W.hour);
  });
});

describe('the hour in the address', () => {
  it('is the start of the hour on the clock, from 9:00 to the end of the day, and never one that is still to come', () => {
    const page = new LivePage(), day = new DayController(readDay('?seed=1&start=today').settings), seen: number[] = []; day.open(1, true);
    const view = new DayView(page.host as unknown as HTMLElement, day, { places: DAY.zones, onPhase() {}, onAddress() { expect(day.hoursDone).toBeLessThanOrEqual(day.clock.hour); seen.push(day.hoursDone); } });
    day.play(); while (!day.over) view.tick(1); view.tick(1);
    expect(seen).toEqual(Array.from({ length: HOURS }, (_, h) => h + 1));
  });
});

describe('the game stalls in the books', () => {
  for (const start of ['rundown', 'today']) it(`have a row each and a total that is the day's games line, at the ${start} fair`, () => {
    const v = visit(`seed=1&start=${start}&day=3&clock=23`); v.page.get('day-stands-open').press(); expect(v.rows()).toHaveLength(0); expect(v.panel.textContent).toContain(W.gamesIn); v.page.get('day-stands-open').press(); v.books();
    const stalls = v.day.gameStalls, line = dayIncome(v.day.report!.result).find((l) => l.label === 'Game stalls')!.amount, season = stallTotal(stalls.map((s) => s.season));
    expect(gamesShare(stalls.map((s) => s.today))).toBeCloseTo(line, 2);
    expect(v.cell('gametotal', 'dayShare')).toBe(formatMoney(line)); expect(['season', 'share', 'keeps'].map((c) => v.cell('gametotal', c))).toEqual([season.sales, season.fairShare, season.keeps].map(formatMoney));
    expect(v.rows()).toHaveLength(stalls.length);
    const order = (): string[] => v.rows().map((r) => r.dataset.stall!), press = (c: string): void => v.panel.querySelectorAll('[data-gamesort]').find((b) => b.dataset.gamesort === c)!.press();
    expect(order()).toEqual(sortRows(stalls, STALL_COLUMNS.season, true).map((s) => s.id));
    const food = v.panel.querySelectorAll('[data-stand]').map((r) => r.dataset.stand);
    for (const c of Object.keys(STALL_COLUMNS) as StallColumn[]) for (const turn of [false, true]) {
      // Sales this season is what they are sorted by already.
      const down = (c === 'name') === turn; if (c === 'season' && !turn) press('name');
      press(c); expect(order(), c).toEqual(sortRows(stalls, STALL_COLUMNS[c], down).map((s) => s.id)); expect(v.page.active!.dataset.gamesort).toBe(c);
    }
    expect(v.panel.querySelectorAll('[data-stand]').map((r) => r.dataset.stand)).toEqual(food);
    const id = order()[2]!; v.rows()[2]!.press(); expect(v.panel.querySelector('h3').textContent).toBe(stalls.find((s) => s.id === id)!.name);
    expect(v.panel.querySelector('[data-back]').textContent).toBe(W.view.books); v.panel.querySelector('[data-show]').press(); expect(v.told.at(-1)).toEqual([{ kind: 'stall', id }, true]);
    v.panel.querySelector('[data-back]').press(); expect(v.page.active!.dataset.stall).toBe(id);
  });
});

describe('the fair\'s income from the games', () => {
  it('is counted in the zones that the stalls are in, and in no other', () => {
    const day = new DayController(readDay('?seed=1&start=today&day=4').settings); day.open(3); day.goTo(8);
    const inner = day as unknown as { states: Parameters<typeof zonesIn>[0][]; books: NonNullable<Parameters<typeof zonesIn>[4]['before']>; booksWere: Parameters<typeof zonesIn>[4]['before'] }, [was, now] = inner.states.slice(-2) as [Parameters<typeof zonesIn>[0], Parameters<typeof zonesIn>[0]];
    const { games: _, ...bare } = inner.books, { games: __, ...before } = inner.booksWere!, args = [was, now, day.crowds.at(-1)!, day.reading!] as const, full = zonesIn(...args, { before: inner.booksWere, after: inner.books }), without = zonesIn(...args, { before, after: bare });
    full.forEach((z, i) => expect(z.money - without[i]!.money, String(i)).toBeCloseTo(day.gameStalls.filter((s) => s.zone === i).reduce((n, s) => n + s.hour.fairShare, 0), 4));
    expect(full[2]!.money).toBeGreaterThan(without[2]!.money);
  });
});
