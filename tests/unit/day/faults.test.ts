import { describe, expect, it } from 'vitest';
import { GAME_RULES } from '@sim/core/balance.ts';
import { advanceHour } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import { faultBoard, inspectionPrice } from '@sim/core/shakedown.ts';
import type { FaultBoard, FaultKind, FaultView } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import data from '../../../src/grounds/map.json';
import { furnitureOf, standsOf, withPlots } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { GATES, RESTROOMS, RIDES, STANDS_IN, placeOf } from '../../../src/day/fault-places.ts';
import { canOrder, coreOrders, listOf, matters, newsOf, offersOf, previewOf, verdictOf } from '../../../src/day/faults.ts';
import type { FaultOrder } from '../../../src/day/faults.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const RULES = [...new Set([...GAME_RULES, 'shakedown' as const])], S = T.shakedown;
const settings = (seed = 1, more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, seed, ...more });
const play = (seed = 1, more: Partial<Settings> = {}): DayController => new DayController(settings(seed, more), advanceHour, { rules: RULES });
const at = (seed: number, day: number, hour: number, more: Partial<Settings> = {}): DayController => { const c = play(seed, more); c.open(day); c.goTo(hour); return c; };

/** A board with made up faults on it, for the words. */
const fault = (kind: FaultKind, change: Partial<FaultView> = {}): FaultView => ({
  id: 7, kind, zone: { ride: 2, generator: 2, readers: 0, late: 1, check: 1, water: 4, noshow: null }[kind], where: 0.5, dept: kind === 'noshow' ? 'gate' : null, showed: { day: 0, hour: 1 }, early: false,
  state: 'waiting', trade: S.faults[kind].trade, work: 3, done: { day: 1, hour: 1 }, cost: 512.3, lately: 101.2, from: null, ...change,
});
const board = (faults: FaultView[], change: Partial<FaultBoard> = {}): FaultBoard => ({
  day: 0, hour: 3, faults, crews: [{ trade: 'maintenance', crew: 0, fault: null }, { trade: 'cleaning', crew: 0, fault: null }, { trade: 'inspector', crew: 0, fault: null }], weekend: false, clean: null,
  overtime: { price: S.overtime.price, hours: S.overtime.hours, can: true, booked: false, paid: false }, callIn: { price: S.callIn, can: [] },
  walk: { price: S.walk.price, from: S.walk.from, can: false, booked: false }, inspection: { price: 3_900, can: false, booked: false },
  spent: { overtime: 0, callIn: 0, walk: 0, inspection: 0, cover: 0, portables: 0 }, ...change,
});
const KINDS = Object.keys(S.faults) as FaultKind[];

describe('the names of what is broken', () => {
  const map = withPlots(sceneMap(readMap(data)));
  it('are of things that stand on the map', () => {
    expect(RIDES).toHaveLength(furnitureOf(map).rides.filter((r, i) => i < 28 && r.kind !== 'tents').length);
    expect(GATES.length).toBeGreaterThan(1);
    for (const gate of GATES) expect(data.gates.map((g) => g.name)).toContain(gate);
    const outdoors = map.foodLots.reduce((n, row) => n + standsOf(row, map).length, 0);
    expect(STANDS_IN.flat()).toHaveLength(outdoors);
    expect(RESTROOMS[4]).toContain('the restroom in Woolly Barn');
  });
  it('are the same every time and follow the number', () => {
    expect(placeOf(fault('readers', { where: 0 }))).toBe(`the ${GATES[0]}`);
    expect(placeOf(fault('readers', { where: 0.999 }))).toBe(`the ${GATES.at(-1)}`);
    expect(placeOf(fault('ride', { where: 0 }))).toBe('the big wheel');
    expect(placeOf(fault('late', { zone: 1, where: 0 }))).toBe('the Lemon Stop stand');
  });
  it('fall back to plain words where the map has nothing to name', () => {
    expect(placeOf(fault('late', { zone: 0 }), [[]])).toBe('one stand');
    expect(placeOf(fault('water', { zone: null }))).toBe('one restroom');
    expect(placeOf(fault('noshow', { dept: 'sanitation' }))).toBe('in cleaning');
  });
});

describe('the list', () => {
  it('says nothing of what may come before anything has turned up', () => {
    const list = listOf(board([]));
    expect(list.empty).toBe('Nothing to fix. If guests run into something that is not right, it is listed here with what you can do about it.');
    expect(list.items).toEqual([]);
    expect(list.empty).not.toMatch(/yet|soon|more|will|\d/i);
  });
  it.each(KINDS)('has words for every kind in every state: %s', (kind) => {
    for (const state of ['waiting', 'working', 'called', 'alone', 'done'] as const) for (const weekend of [false, true]) for (const hour of [3, 14]) {
      const { items: [item] } = listOf(board([fault(kind, { state })], { weekend, hour, day: weekend ? 3 : 0 }));
      const text = JSON.stringify(item);
      expect(text).not.toMatch(/undefined|NaN|\{\w+\}|null|—|–/);
      expect(item!.title.length).toBeGreaterThan(5);
      expect(item!.met).toMatch(/^Guests met it /);
    }
  });
  it('tells where, when, what happens and what it cost', () => {
    const [item] = listOf(board([fault('readers', { where: 0, state: 'working', done: { day: 0, hour: 5 } })])).items;
    expect(item).toMatchObject({ title: 'Card readers are down', where: `The ${GATES[0]}, Gate Plaza`, met: 'Guests met it at 10 AM.', state: 'A repair crew is on it. Done by 2 PM.', cost: 'Cost about $510 so far, about $100 in the last hour.', open: true });
    expect(item!.does).toContain(`${S.unpaid} guests an hour`);
  });
  it('gives the weekday of any other day, and says when it is night', () => {
    const say = (change: Partial<FaultView>, more: Partial<FaultBoard> = {}) => listOf(board([fault('water', change)], more)).items[0]!;
    expect(say({ done: { day: 1, hour: 1 } }).state).toBe('In line for the repair crew. Done by Thu 10 AM.');
    expect(say({ done: { day: 0, hour: 14 } }).state).toBe('In line for the repair crew. Done by the end of tonight.');
    expect(say({ state: 'done', done: { day: 0, hour: 14 } }, { day: 1 }).state).toBe('Repaired Wed night.');
    expect(say({ state: 'done', done: { day: 0, hour: 6 } }, { day: 1 }).state).toBe('Repaired Wed at 3 PM.');
    expect(say({}, { day: 1 }).met).toBe('Guests met it Wed at 10 AM.');
  });
  it('gives exact dollars where the simulation has them', () => {
    expect(listOf(board([fault('water')])).items[0]!.cost).toBe('Cost $512 so far, $101 in the last hour.');
    expect(listOf(board([fault('water', { cost: 0, lately: 0 })])).items[0]!.cost).toBe('No cost yet.');
  });
  it('says when things end by themselves, and when people are on their way', () => {
    const state = (f: FaultView): string => listOf(board([f])).items[0]!.state;
    expect(state(fault('late', { state: 'alone', done: { day: 0, hour: 4 } }))).toBe('Opens by itself at 1 PM.');
    expect(state(fault('noshow', { state: 'alone', done: { day: 0, hour: 14 } }))).toBe('Ends by itself when the gates close.');
    expect(state(fault('noshow', { state: 'called', done: { day: 0, hour: 4 } }))).toBe('People are on their way, at work from 1 PM.');
    expect(state(fault('ride', { state: 'done', early: true, showed: null, done: { day: -1, hour: 0 } }))).toBe('Signed off before the gates opened.');
  });
  it('puts what is open before what is done, and keeps each one\'s place', () => {
    const list = listOf(board([fault('water', { state: 'done' }), fault('ride')]));
    expect(list.items.map((i) => [i.place, i.open])).toEqual([[1, true], [0, false]]);
  });
  it('names each crew and what it works on', () => {
    const b = board([fault('water', { id: 9, state: 'working' })], { crews: [{ trade: 'maintenance', crew: 0, fault: 9 }, { trade: 'maintenance', crew: 1, fault: null }, { trade: 'cleaning', crew: 0, fault: null }] });
    const { crews } = listOf(b);
    expect(crews.map((c) => c.name)).toEqual(['Repair crew 1', 'Repair crew 2', 'Cleaning crew']);
    expect(crews[0]!.job).toMatch(/^The restroom/);
    expect(crews[1]!.job).toBe('Free');
  });
  it('adds up what the season has paid', () => {
    const { spent } = listOf(board([], { spent: { overtime: 4_000, callIn: 1_500, walk: 0, inspection: 3_900, cover: 250, portables: 120 } }));
    expect(spent.map((s) => s.text)).toEqual(['$4,000', '$1,500', '$3,900', '$250', '$120', '$9,770']);
    expect(spent.at(-1)!.label).toBe('Total');
    expect(listOf(board([])).spent).toEqual([]);
  });
  it('is there from Wednesday to Friday, and at the weekend while something is open', () => {
    const on = (day: number, faults: FaultView[] = []): boolean => matters(board(faults, { day }));
    expect([0, 1, 2, 3, 4, 5, 6].map((d) => on(d))).toEqual([true, true, true, false, false, false, false]);
    expect([3, 4, 5].map((d) => on(d, [fault('ride')]))).toEqual([true, true, false]);
    expect(on(3, [fault('ride', { state: 'done' })])).toBe(false);
  });
});

describe('Friday\'s result', () => {
  const friday = (faults: FaultView[], clean: boolean | null, hour = 0, day: number = S.friday) => verdictOf(board(faults, { day, hour, clean, weekend: day >= 2 }));
  const done = fault('ride', { state: 'done', done: { day: 1, hour: 5 } });
  it('is not there before Friday', () => { expect(friday([done], null, 5, 1)).toBeNull(); });
  it('is told at once when something the player knows of was open', () => {
    expect(friday([fault('ride', { done: { day: S.monday, hour: 0 } })], false)).toBe('left');
    expect(friday([done, fault('ride', { showed: { day: 2, hour: 2 }, done: { day: S.monday, hour: 0 } })], false, 3)).toBe('left');
  });
  it('is told on Friday morning when the list was clear', () => { expect([friday([done], true), friday([done], true, 9), friday([], true)]).toEqual(['clean', 'clean', 'clean']); });
  it('says nothing when only something that nobody has met was open', () => { expect([friday([done], false), friday([], false)]).toEqual([null, null]); });
  it('is in the list in words', () => {
    expect(listOf(board([done], { day: 2, clean: true, weekend: true })).verdict).toBe("The list was clear on Friday morning. That gives 1 point of satisfaction on Saturday and on Sunday, and the fair's name gains a little.");
    expect(listOf(board([fault('ride')], { day: 2, clean: false, weekend: true })).verdict).toBe('The list was not clear on Friday morning. Each thing still open takes half a point off satisfaction on Saturday and on Sunday.');
  });
});

/** The first hour of an opening week in which an order can be given, on a few seeds. */
function find(want: (b: FaultBoard, day: DayController) => FaultOrder | null, more: Partial<Settings> = {}): { day: DayController; order: FaultOrder; view: () => FaultView } {
  for (let seed = 1; seed < 30; seed++) {
    const c = play(seed, more);
    for (let d = 0; d < 2; d++) { c.open(d); for (let h = 0; h < 14; h++) { c.goTo(h); const order = want(faultBoard(c.state)!, c); if (order) return { day: c, order, view: () => faultBoard(c.state)!.faults[(order as { place: number }).place]! }; } }
  }
  throw new Error('no such hour');
}
const place = (b: FaultBoard, is: (f: FaultView) => boolean): number => b.faults.findIndex(is);
const fix = (how: 'now' | 'next' | 'callIn', is: (f: FaultView) => boolean) => (b: FaultBoard): FaultOrder | null => { const p = place(b, is); return p < 0 ? null : { kind: 'fix', how, place: p }; };

describe('orders from the list', () => {
  it('send a crew now: it leaves what it is on, and the work there is kept', () => {
    const { day, order, view } = find(fix('now', (f) => f.state === 'waiting' && f.trade === 'maintenance'));
    const before = faultBoard(day.state)!, was = before.faults.find((f) => f.state === 'working' && f.trade === 'maintenance')!;
    expect(day.order(order)).toBe(true);
    expect(view().state).toBe('waiting');
    day.goTo(day.clock.hour + 1);
    expect(view().work).toBe(before.faults[(order as { place: number }).place]!.work - 1);
    expect(faultBoard(day.state)!.faults.find((f) => f.id === was.id)!.work).toBe(was.work);
  });
  it('fix this next: the crew stays on what it is doing, and then comes here before the rest', () => {
    const { day, order, view } = find((b) => { const line = b.faults.filter((f) => f.state === 'waiting' && f.trade === 'maintenance'); return line.length > 1 ? { kind: 'fix', how: 'next', place: b.faults.indexOf(line.at(-1)!) } : null; });
    const before = faultBoard(day.state)!, on = before.faults.find((f) => f.state === 'working' && f.trade === 'maintenance')!, rest = before.faults.filter((f) => f.state === 'waiting' && f.trade === 'maintenance');
    day.order(order);
    day.goTo(day.clock.hour + 1);
    const after = faultBoard(day.state)!, time = (id: number): number => { const f = after.faults.find((x) => x.id === id)!; return f.done.day * 14 + f.done.hour; };
    expect(after.faults.find((f) => f.id === on.id)!.work).toBe(on.work - 1);
    expect(time(view().id)).toBeLessThan(time(rest[0]!.id));
    expect(time(on.id)).toBeLessThan(time(view().id));
  });
  it('pay the bonus: the people come an hour later and it is charged once', () => {
    const { day, order, view } = find(fix('callIn', (f) => f.kind === 'noshow'));
    expect(day.order(order)).toBe(true);
    expect(day.queue[0]).toMatchObject({ cost: S.callIn });
    day.goTo(day.clock.hour + 1);
    expect(view().state).toBe('done');
    expect(faultBoard(day.state)!.spent.callIn).toBe(S.callIn);
    expect(day.order(order)).toBe(false);
  });
  it('book overtime and take it back', () => {
    const c = at(1, 0, 6);
    expect(c.order({ kind: 'overtime', on: false })).toBe(false);
    expect(c.order({ kind: 'overtime', on: true })).toBe(true);
    expect(c.queue[0]).toMatchObject({ words: 'Overtime tonight', cost: S.overtime.price });
    expect(c.order({ kind: 'overtime', on: false })).toBe(true);
    expect(c.queue).toEqual([]);
    c.order({ kind: 'overtime', on: true });
    c.goTo(7);
    expect(faultBoard(c.state)!.overtime.booked).toBe(true);
    expect(c.order({ kind: 'overtime', on: true })).toBe(false);
    expect(c.order({ kind: 'overtime', on: false })).toBe(true);
    c.goTo(8);
    expect(faultBoard(c.state)!.overtime.booked).toBe(false);
  });
  it('are refused when they could do nothing, or are about a place that is not on the list', () => {
    const b = board([fault('water', { state: 'working' }), fault('late', { state: 'alone' }), fault('ride')]);
    expect(canOrder({ kind: 'fix', how: 'now', place: 0 }, b)).toBe(false);
    expect(canOrder({ kind: 'fix', how: 'now', place: 1 }, b)).toBe(false);
    expect(canOrder({ kind: 'fix', how: 'now', place: 2 }, b)).toBe(true);
    expect(canOrder({ kind: 'fix', how: 'now', place: 3 }, b)).toBe(false);
    expect(canOrder({ kind: 'fix', how: 'now', place: 2 }, { ...b, weekend: true })).toBe(false);
    expect(canOrder({ kind: 'fix', how: 'now', place: 2 }, { ...b, hour: 14 })).toBe(false);
    expect(canOrder({ kind: 'overtime', on: true }, null)).toBe(false);
  });
  it('send the inspector, who is no crew', () => { expect(listOf(board([fault('ride')])).items[0]!.actions.map((a) => a.label)).toEqual(['Send the inspector now']); });
  it('offer to fix a thing next only while another is in front of it', () => {
    const { items } = listOf(board([fault('water', { id: 1, done: { day: 0, hour: 9 } }), fault('water', { id: 2, done: { day: 1, hour: 0 } })]));
    expect(items.map((i) => i.actions.map((a) => a.label))).toEqual([['Send a crew now'], ['Send a crew now', 'Fix this next']]);
  });
  it('do not offer overtime while nothing is open that a crew could work on', () => {
    expect(listOf(board([fault('noshow', { state: 'alone' })])).overtime).toBeNull();
    expect(listOf(board([])).overtime).toBeNull();
    expect(listOf(board([fault('ride')])).overtime).toMatchObject({ order: { kind: 'overtime', on: true } });
    expect(listOf(board([fault('ride')], { overtime: { ...board([]).overtime, booked: true } })).overtime).toMatchObject({ order: { kind: 'overtime', on: false } });
    expect(listOf(board([fault('ride')], { overtime: { ...board([]).overtime, can: false } })).overtime).toBeNull();
  });
  it('given in one hour work together, the last one in front', () => {
    const c = find((b) => (b.faults.filter((f) => f.state === 'waiting' && f.trade === 'maintenance').length > 1 ? { kind: 'overtime', on: true } : null)).day, b = faultBoard(c.state)!;
    const [x, y] = b.faults.filter((f) => f.state === 'waiting' && f.trade === 'maintenance'), p = (f: FaultView): number => b.faults.indexOf(f);
    expect(coreOrders([{ kind: 'fix', how: 'now', place: p(x!) }, { kind: 'fix', how: 'now', place: p(y!) }, { kind: 'overtime', on: true }], c.state)).toEqual({ send: [y!.id, x!.id], overtime: true });
    expect(coreOrders([{ kind: 'fix', how: 'now', place: p(x!) }, { kind: 'fix', how: 'next', place: p(y!) }], c.state)!.send!.slice(0, 2)).toEqual([x!.id, y!.id]);
    expect(coreOrders([], c.state)).toBeUndefined();
  });
});

describe('the preview of an order', () => {
  it('gives the price, the hour and the new time before anything is ordered', () => {
    const { day, order } = find(fix('now', (f) => f.state === 'waiting' && f.trade === 'maintenance')), version = day.version;
    const p = previewOf(day.state, [], order);
    expect(p.price).toBe('no charge');
    expect(p.lines[0]).toMatch(/^Takes hold at \d+ [AP]M\.$/);
    expect(p.lines).toContain('The crew leaves what it is doing. Work done there is kept.');
    expect(p.lines.join(' ')).toMatch(/Done by .* Without this order it would be /);
    expect(p.lines.join(' ')).toMatch(/: done by .*, was /);
    expect([day.version, day.queue]).toEqual([version, []]);
    // What it says is what then happens.
    const then = faultBoard(day.state, coreOrders([order], day.state))!.faults[(order as { place: number }).place]!.done;
    day.order(order);
    day.goTo(day.clock.hour + 1);
    expect(faultBoard(day.state)!.faults[(order as { place: number }).place]!.done).toEqual(then);
  });
  it('says what a call-in bonus saves, and whether that is worth it', () => {
    const { day, order } = find(fix('callIn', (f) => f.kind === 'noshow'));
    const early = previewOf(day.state, [], order);
    expect(early.price).toBe('costs $1,500');
    expect(early.lines.join(' ')).toMatch(/That saves about \$3,000 of agency pay by closing time, more than the bonus costs\./);
    day.goTo(12);
    expect(previewOf(day.state, [], order).lines.join(' ')).toMatch(/less than the bonus costs/);
  });
  it('is right about the saving: the day costs that much less in agency pay', () => {
    const { day, order } = find(fix('callIn', (f) => f.kind === 'noshow')), hour = day.clock.hour, d = day.day, b = play(day.settings.seed);
    b.open(d);
    day.order(order); day.goTo(14); b.goTo(14);
    expect(faultBoard(b.state)!.spent.cover - faultBoard(day.state)!.spent.cover).toBeCloseTo((14 - hour - 1) * S.cover, 6);
  });
  it('shows what overtime gets done tonight', () => {
    const { day, order } = find((b) => (b.day === 0 && b.hour > 11 && b.faults.some((f) => f.state === 'working' && f.trade === 'maintenance' && f.done.day > 0) ? { kind: 'overtime', on: true } : null));
    const p = previewOf(day.state, [], order);
    expect(p.price).toBe('costs $4,000');
    expect(p.lines.join(' ')).toContain('You pay only if something on the list is still open at closing time.');
    expect(p.lines.join(' ')).toMatch(/done by the end of tonight, was Thu/);
    const none = previewOf(at(1, 0, 0).state, [], order);
    expect(none.lines).toContain('As the list stands, nothing gets done sooner.');
  });
});

describe('the choices before opening', () => {
  it('give the inspection\'s price for this fair\'s rides, and the walk from season two', () => {
    for (const start of ['rundown', 'today'] as const) {
      const c = play(1, { start }), offers = offersOf(c.state, false)!, rides = c.state.now.shake!.rides;
      expect(offers.inspection.price).toBe(`$${inspectionPrice({ rides: Array(rides).fill(0) as never }).toLocaleString('en-US')} for this fair's ${rides} rides, $150 each.`);
      expect(offers.inspection.buys).toContain('25% less often');
      expect(offers.walk.from).toBe('From season 2 on, for $2,500.');
      expect(offers.inspection.booked).toBe(false);
    }
  });
});

describe('the news of an hour', () => {
  it('tells what guests met, what was fixed and what it cost', () => {
    const a = board([fault('water', { id: 1 })]), b = board([fault('water', { id: 1, state: 'done' }), fault('readers', { id: 4, where: 0, lately: 310 })]);
    const news = newsOf(a, b);
    expect(news.said).toBe(`Guests met a problem: the card readers at the ${GATES[0]} are down. The restroom in ${placeOf(b.faults[0]!).slice('the restroom in '.length)} has water again.`);
    expect(news.cost).toBe('What is on the list cost about $410 this hour.');
  });
  it('is silent when nothing happened', () => { expect(newsOf(board([]), board([]))).toEqual({ said: null, cost: null }); });
  it('stays short when much happens at once', () => {
    const many = KINDS.map((k, id) => fault(k, { id }));
    const { said } = newsOf(board([]), board(many));
    expect(said).toMatch(/^Guests met 7 problems/);
    for (const k of KINDS) for (const j of KINDS) expect(newsOf(board([fault(j, { id: 1 })]), board([fault(j, { id: 1, state: 'done' }), fault(k, { id: 2 })])).said!.length).toBeLessThan(150);
  });
  it('is in the hour\'s story on opening day', () => {
    for (const seed of [1, 2, 3, 4]) {
      const c = at(seed, 0, 14);
      let met = 0;
      c.stories.forEach((story, h) => {
        const shown = c.boardAfter(h)!.faults.filter((f) => f.showed!.hour === h).length;
        met += shown;
        if (shown > 0) expect(story.join(' ')).toMatch(/Guests met/);
        const cost = c.boardAfter(h)!.faults.reduce((n, f) => n + f.lately, 0);
        if (cost >= 5) expect(story.join(' '), `${seed} ${h}`).toMatch(/cost about \$/);
        expect(story.length).toBeLessThanOrEqual(2);
        for (const line of story) expect(line.length).toBeLessThan(150);
      });
      expect(met).toBeGreaterThan(3);
    }
  });
});

/** The same moment without the faults nobody has met, as if they did not exist. */
function known(state: DayState): DayState {
  const copy = structuredClone({ now: state.now }), x = copy.now.shake!;
  x.faults = x.faults.filter((f) => f.shown || f.known);
  return { inputs: state.inputs, now: copy.now };
}

describe('nothing hidden is ever shown', () => {
  // Every text and all data that the panel, the changes list, the hour panel and the address get, over the whole opening week.
  for (const [seed, more] of [[1, {}], [2, {}], [3, { inspection: true }], [4, {}], [5, {}], [6, { start: 'today' }], [7, { start: 'today', inspection: true }]] as [number, Partial<Settings>][]) it(`seed ${seed}, ${more.start ?? 'rundown'}`, () => {
    const c = play(seed, more);
    for (let d = 0; d < 6; d++) {
      c.open(d);
      for (let h = 0; h <= 14; h++) {
        c.goTo(h);
        const hidden = c.state.now.shake!.faults.filter((f) => !f.shown && !f.known), list = c.list;
        const orders: FaultOrder[] = (faultBoard(c.state)!.faults).flatMap((_, p) => (['now', 'next', 'callIn'] as const).map((how): FaultOrder => ({ kind: 'fix', how, place: p }))).concat([{ kind: 'overtime', on: true }]).filter((o) => canOrder(o, faultBoard(c.state)));
        const previews = orders.map((o) => previewOf(c.state, [], o, c.standZones)), clear = known(c.state);
        expect(list).toEqual(matters(faultBoard(clear)!) ? listOf(faultBoard(clear)!, c.standZones) : null);
        expect(previews).toEqual(orders.map((o) => previewOf(clear, [], o, c.standZones)));
        // A place past the end of the list is refused, so nobody can sound out what is there.
        for (let k = 0; k < hidden.length; k++) expect(c.order({ kind: 'fix', how: 'now', place: faultBoard(c.state)!.faults.length + k })).toBe(false);
        const text = JSON.stringify([list, previews, c.stories, c.queue, c.done, c.orders]);
        expect(text).not.toMatch(/"id"|hidden|"clean"/);
        // From Monday on only what a night has damaged is still a matter for the list.
        if (list) expect(list.items).toHaveLength(c.state.now.shake!.faults.filter((f) => (d < 5 || f.overnight) && !hidden.includes(f)).length);
        if (d === 0 && h === 0 && !more.inspection) expect(list!.items).toEqual([]);
        if (orders[0] && h % 4 === 1 && d < 2) c.order(orders[0]);
      }
    }
  });
});
