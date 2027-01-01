import { RULES_BEFORE_TODAYS_GROUNDS } from '@sim/core/balance.ts';
import { describe, expect, it } from 'vitest';
import type { FaultBoard, FaultView } from '@sim/core/types.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, readDay, readOrders, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { listOf, matters, newsOf, verdictOf } from '../../../src/day/faults.ts';
import type { FixItem, KeptOrder } from '../../../src/day/faults.ts';
import { reportNet } from '../../../src/day-report.ts';
import { foundText } from '../../../src/labels.ts';
import { playSeason } from '../../../src/season-run.ts';
import type { PlayedDay } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const { friday: FRIDAY, monday: MONDAY } = T.shakedown, LAST = T.calendar.seasonDays - 1;
const fair = (seed: number, night: number[], more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, seed, plan: { security: { night } }, ...more });
/** Half the balanced manager's night officers at the run-down fair, and none. */
const HALF = [4, 5, 8, 3, 3, 4], NONE = [0, 0, 0, 0, 0, 0];
const days = async (s: Settings, orders: KeptOrder[] = []): Promise<PlayedDay[]> => { const list: PlayedDay[] = []; await playSeason(s, { onDay: (d) => list.push(d) }, undefined, orders); return list; };
const at = (s: Settings, day: number, hour: number): DayController => { const c = new DayController(s); c.open(day); c.goTo(hour); return c; };
/** What the grounds say of the things a night left: the words of the season page, but for a stand, which has a name there. */
const tellAt = (c: DayController, found: PlayedDay['found']): string[] => found.map((f) => { if (f.kind !== 'stand') return foundText(f); const { name } = c.lots.stands.find((s) => s.id === f.stand)!; return foundText(f).replace(/ a stand .* was broken into/, ` ${name} was broken into`); });
const FAIRS = [fair(2, HALF), fair(1, NONE), fair(3, NONE), fair(5, NONE, { start: 'today' }), fair(1, NONE, { start: 'today' }), { ...DEFAULT_SETTINGS }];

describe('the morning after a night', () => {
  for (const s of FAIRS) it(`tells at 9:00 and in the first hour what the season page tells under Night, and nothing later: seed ${s.seed}, ${s.start}, ${s.plan ? 'thin' : 'his own'}`, async () => {
    const played = await days(s), c = new DayController(s);
    expect(c.found).toEqual([]);
    for (let d = 1; d <= LAST; d++) {
      c.open(d);
      const told = tellAt(c, played[d - 1]!.found);
      expect(c.found, `day ${d + 1}`).toEqual(told);
      c.goTo(1); expect(c.found).toEqual(told);
      c.goTo(2); expect(c.found).toEqual([]);
    }
  });
  it('never shows a night that has not happened: a day reads the same whatever its morning after will find', () => {
    for (const s of FAIRS) {
      const c = new DayController(s);
      for (let d = 0; d <= LAST; d++) {
        c.open(d);
        for (let h = 0; h <= 14; h++) {
          c.goTo(h);
          const text = JSON.stringify([c.stories, c.list, c.report, c.readings, c.zones, c.carried, c.orders, dayAddress(c.settings, c.day, c.orders), seasonAddress(c.settings, c.orders)]);
          expect(text).not.toMatch(/overnight":\{|"finds"|Overnight/);
          if (c.report) { expect(c.report.found).toEqual([]); expect(c.reading!.net).toBeCloseTo(reportNet(c.report), 4); }
          // Whatever the list has of damage was found on this morning or before.
          for (const f of faultBoard(c.state)!.faults) if (f.overnight) expect(f.showed!.day).toBeLessThanOrEqual(d);
        }
      }
    }
  });
});

describe('damage found overnight, on the list', () => {
  const now = (c: DayController): FaultBoard => faultBoard(c.state)!, open = (c: DayController): FixItem[] => c.list?.items.filter((i) => i.open) ?? [];
  it('is there on any day it was found, in the zone the morning named, until it is fixed', async () => {
    let late = 0, weekend = 0;
    for (const s of FAIRS) {
      const played = await days(s), c = new DayController(s);
      for (let d = 1; d <= LAST; d++) {
        const shut = played[d - 1]!.found.filter((f) => f.shut);
        c.open(d); c.goTo(1);
        const fresh = now(c).faults.filter((f) => f.overnight && f.showed!.day === d);
        expect(fresh.map((f) => [f.kind === 'ride', f.zone])).toEqual(shut.map((f) => [f.what === 'ride', f.zone]));
        if (shut.length === 0) continue;
        expect(open(c).length).toBeGreaterThanOrEqual(shut.length); expect(open(c).filter((i) => /damaged overnight$/.test(i.title) && i.met.startsWith('Found this morning'))).toHaveLength(shut.length);
        if (d >= MONDAY) late++; else if (d >= FRIDAY) weekend++;
        if (d < MONDAY) continue;
        for (const i of open(c)) expect(i.state).toMatch(/^(The inspector is on it|A repair crew is on it|In line for the (inspector|repair crew))\. Done by \d+ [AP]M\.$/);
        c.goTo(14); expect(open(c)).toEqual([]);
      }
    }
    expect(late).toBeGreaterThan(8); expect(weekend).toBeGreaterThan(1);
  });
  it('is gone from the bar the day after it was fixed, and other late days have no list, as before', () => {
    // Half his officers and seed 2: a restroom on the morning of day 9 and a ride on that of day 11.
    const c = new DayController(FAIRS[0]!), shown = Array.from({ length: 12 }, (_, d) => { c.open(d); c.goTo(8); return c.list !== null; });
    expect(shown).toEqual([true, true, true, false, false, false, false, false, true, false, true, false]);
    const none = new DayController({ ...DEFAULT_SETTINGS });
    for (let d = MONDAY; d <= LAST; d++) for (const h of [0, 1, 7, 14]) { none.open(d); none.goTo(h); expect(none.list).toBeNull(); }
  });
  it('is all that the list has after opening week: nothing of the first days, and no result of Friday', () => {
    const c = at(FAIRS[0]!, 8, 2), list = c.list!;
    expect(list.items).toHaveLength(1); expect(list.count).toBe(1); expect(list.verdict).toBeNull(); expect(list.note).toBeNull();
    expect(list.items[0]).toMatchObject({ title: 'A restroom was damaged overnight', where: expect.stringMatching(/, Barns and Exhibits$/), met: 'Found this morning, and the repairs are paid for.', does: 'It is shut, so lines grow at the others, and portable units cost $120 an hour.', state: 'A repair crew is on it. Done by 2 PM.' });
    expect(list.crews.some((x) => x.job.startsWith('The restroom'))).toBe(true);
    c.goTo(7);
    expect(c.list).toMatchObject({ count: 0, items: [{ open: false, state: 'Repaired at 2 PM.' }] });
    expect(c.stories.flat().join(' ')).toMatch(/is repaired and open\./);
    const ride = at(FAIRS[0]!, 10, 1).list!.items[0]!;
    expect(ride).toMatchObject({ title: 'A ride was damaged overnight', does: 'The ride is shut until it is repaired and an inspector has signed it off.', state: 'The inspector is on it. Done by 2 PM.' });
  });
  it('takes the orders of the list, which hold and come back from the address', () => {
    // Two restrooms on the morning of day 9, and one repair crew.
    const s = fair(17, NONE), c = at(s, 8, 1), [first, second] = open(c), plain = at(s, 8, 14);
    expect([first!.state, second!.state]).toEqual(['A repair crew is on it. Done by 2 PM.', 'In line for the repair crew. Done by 7 PM.']);
    expect(second!.actions.map((a) => a.label)).toEqual(['Send a crew now']);
    expect(c.preview(second!.actions[0]!.order).lines.join(' ')).toContain('Without this order it would be 7 PM.');
    expect(c.order(second!.actions[0]!.order)).toBe(true); c.goTo(14);
    const done = (day: DayController): number[] => now(day).faults.filter((f) => f.overnight && f.showed!.day === 8).map((f) => f.done.hour);
    expect(done(plain)[0]!).toBeLessThan(done(plain)[1]!); expect(done(c)[0]!).toBeGreaterThan(done(c)[1]!);
    const asked = readDay(`?${dayAddress(s, 8, c.orders).split('?')[1]!}`), again = new DayController(asked.settings, undefined, { orders: asked.orders! });
    expect(asked.orders).toEqual(c.orders); expect(c.orders).toHaveLength(1); again.open(8, true); again.goTo(14);
    expect(again.done).toEqual(c.done); expect(again.report).toStrictEqual(c.report);
  });
  it('names the zone on the list at today\'s fair too, also by rules whose own list has none', () => {
    const s = fair(17, NONE, { start: 'today', plan: { security: { night: NONE }, staff: { maintenance: 'lean' } } }), zones = (c: DayController) => now(c).faults.filter((f) => f.overnight && f.showed!.day === 8).map((f) => f.zone), c = new DayController(s, undefined, { rules: RULES_BEFORE_TODAYS_GROUNDS });
    c.open(8); c.goTo(1); expect(zones(at(s, 8, 1))).toEqual([4, 5]); expect(zones(c)).toEqual([null, null]);
    expect(open(c).map((i) => i.where.split(', ').at(-1))).toEqual(['Barns and Exhibits', 'Concert Hall']);
  });
  it('has its orders in the address on any day, and those of opening week only then', () => {
    expect(readOrders('909s7.1210n1')).toEqual([{ day: 8, hour: 0, order: { kind: 'fix', how: 'now', place: 6 } }, { day: 11, hour: 1, order: { kind: 'fix', how: 'next', place: 0 } }]);
    for (const bad of ['609c1', '609o', '609x', '1209c1']) expect(readOrders(bad), bad).toEqual([]);
    expect(readOrders('509c1.509o')).toHaveLength(2);
  });
});

describe('the words for it', () => {
  const fault = (change: Partial<FaultView>): FaultView => ({ id: 7, kind: 'ride', zone: 2, where: 0, dept: null, showed: { day: 1, hour: 0 }, early: false, state: 'waiting', trade: 'inspector', work: 5, done: { day: 1, hour: 5 }, cost: 0, lately: 0, from: null, overnight: true, ...change });
  const board = (faults: FaultView[], change: Partial<FaultBoard> = {}): FaultBoard => ({ ...faultBoard(new DayController({ ...DEFAULT_SETTINGS }).state)!, day: 1, hour: 2, faults, ...change });
  const state = (change: Partial<FaultView>, more: Partial<FaultBoard> = {}): string => listOf(board([fault(change)], more)).items.map((i) => i.state).join();
  it('say when it will be done on every kind of day', () => {
    expect(state({})).toBe('In line for the inspector. Done by 2 PM.');
    expect(state({ done: { day: MONDAY, hour: 0 } })).toBe('Not repaired yet. Fixed on Monday morning.');
    expect(state({ showed: { day: 3, hour: 0 }, done: { day: MONDAY, hour: 0 } }, { day: 3, weekend: true })).toBe('Not repaired yet. Fixed on Monday morning.');
    expect(state({ showed: { day: 7, hour: 0 }, done: { day: 8, hour: 1 } }, { day: 7 })).toBe('In line for the inspector. Done by Thu 10 AM.');
    expect(state({ showed: { day: 11, hour: 0 }, done: { day: 12, hour: 0 } }, { day: 11 })).toBe('Not repaired yet. No crew gets to it before the fair is over.');
    expect(listOf(board([fault({ showed: { day: 0, hour: 0 } })])).items[0]!.met).toBe('Found Wed morning, and the repairs are paid for.');
  });
  it('are no news that guests bring, since the morning has told it, but its repair is', () => {
    const a = board([]), b = board([fault({})]), c = board([fault({ state: 'done' })]);
    expect(newsOf(a, b).said).toBeNull(); expect(newsOf(b, c).said).toBe('The big wheel is repaired and open.');
  });
  it('never let it tell that something nobody has met was open on Friday', () => {
    // The simulation leaves such damage out when it counts. So with only this on the list, a list that was not clear would tell of something else.
    const b = board([fault({ showed: { day: 2, hour: 0 }, done: { day: MONDAY, hour: 0 } })], { day: FRIDAY, clean: false, weekend: true });
    expect(verdictOf(b)).toBeNull(); expect(matters(b)).toBe(true);
    expect(verdictOf({ ...b, clean: true })).toBe('clean');
  });
});
