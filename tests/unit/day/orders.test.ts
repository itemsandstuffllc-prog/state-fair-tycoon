import { describe, expect, it } from 'vitest';
import { advanceHour } from '@sim/core/day.ts';
import type { HourChange } from '@sim/core/day.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { DayController } from '../../../src/day/controller.ts';
import type { Order } from '../../../src/day/orders.ts';
import { orderWords, standing } from '../../../src/day/orders.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { ManagerId } from '../../../src/settings.ts';

/** A day held at an hour, with the changes each hour was played with. */
function held(hour: number, { seed = 1, day = 0, manager = 'balanced' as ManagerId } = {}): { day: DayController; changes: (HourChange | undefined)[] } {
  const changes: (HourChange | undefined)[] = [], c = new DayController({ ...DEFAULT_SETTINGS, seed, manager }, (s, change) => { changes.push(change); return advanceHour(s, change); });
  c.open(day);
  c.goTo(hour);
  return { day: c, changes };
}
/** The end of a day that had some orders given at an hour, beside the same day left alone. */
function compare(hour: number, orders: Order[], options = {}): { with: DayController; without: DayController } {
  const a = held(hour, options).day, b = held(hour, options).day;
  for (const o of orders) expect(a.order(o)).toBe(true);
  a.goTo(14); b.goTo(14);
  return { with: a, without: b };
}
const LOTS: Order = { kind: 'lots', to: 1 };

describe('giving an order', () => {
  it('waits for the next hour, then takes hold once', () => {
    const { day, changes } = held(3.5);
    day.order(LOTS);
    day.play();
    day.tick(30);
    expect(day.queue).toHaveLength(1);
    expect(standing(day.state).lots).toBe(0);
    expect(changes).toEqual([undefined, undefined, undefined, undefined]);
    day.tick(20);
    expect(day.queue).toHaveLength(0);
    expect(day.done).toHaveLength(1);
    expect(day.done[0]!.hour).toBe(4);
    expect(standing(day.state).lots).toBe(1);
    day.goTo(14);
    expect(changes.filter(Boolean)).toEqual([{ parkAndRide: 1 }]);
  });
  it('takes hold at the first of several hours that pass in one long frame', () => {
    const { day, changes } = held(3.5);
    day.order(LOTS);
    day.play();
    day.tick(400);
    expect(changes.findIndex(Boolean)).toBe(4);
    expect(changes.filter(Boolean)).toHaveLength(1);
  });
  it('can be given at 9:00, before the gates open', () => {
    const { day, changes } = held(0);
    day.order(LOTS);
    day.play();
    day.tick(1);
    expect(changes[0]).toEqual({ parkAndRide: 1 });
  });
  it('can be taken back, and then nothing changes', () => {
    const { day, changes } = held(3.5);
    day.order(LOTS);
    day.order({ kind: 'cool', zone: 1 });
    day.takeBack(day.queue[0]!.key);
    day.takeBack(day.queue[0]!.key);
    expect(day.queue).toEqual([]);
    day.goTo(14);
    expect(changes.every((c) => c === undefined)).toBe(true);
    const plain = held(14).day;
    expect(day.report).toStrictEqual(plain.report);
  });
  it('replaces an order for the same thing, and drops it when it goes back to how things stand', () => {
    const { day } = held(3.5);
    day.order({ kind: 'officers', zone: 2, to: 12 });
    day.order({ kind: 'officers', zone: 2, to: 15 });
    expect(day.queue.map((q) => q.order)).toEqual([{ kind: 'officers', zone: 2, to: 15 }]);
    // 8.8 officers stand there under the plan, and the page shows 9.
    day.order({ kind: 'officers', zone: 2, to: 9 });
    expect(day.queue).toEqual([]);
  });
  it('adds up staff moved the same way, and never moves more than there are', () => {
    const { day } = held(3.5), gate = standing(day.state).staff.gate;
    day.order({ kind: 'staff', from: 'gate', to: 'sanitation', people: 20 });
    day.order({ kind: 'staff', from: 'gate', to: 'sanitation', people: 5 });
    expect(day.queue.map((q) => q.order)).toEqual([{ kind: 'staff', from: 'gate', to: 'sanitation', people: 25 }]);
    const before = standing(day.state).staff;
    day.goTo(5);
    const after = standing(day.state).staff;
    expect(before.gate - after.gate).toBeCloseTo(25);
    expect(after.sanitation - before.sanitation).toBeCloseTo(25);
    day.order({ kind: 'staff', from: 'gate', to: 'maintenance', people: 5_000 });
    expect((day.queue[0]!.order as { people: number }).people).toBeLessThanOrEqual(gate);
  });
  it('is refused when it cannot do anything', () => {
    const { day } = held(5);
    expect(day.order({ kind: 'closeGrounds', hour: 3 })).toBe(false);
    expect(day.order({ kind: 'closeGrounds', hour: 14 })).toBe(false);
    expect(day.order({ kind: 'staff', from: 'gate', to: 'gate', people: 5 })).toBe(false);
    expect(day.order({ kind: 'closeZone', zone: 2 })).toBe(true);
    day.goTo(6);
    expect(day.order({ kind: 'closeZone', zone: 2 })).toBe(false);
    day.goTo(13.5);
    expect(day.order({ kind: 'crew', station: 0, to: 2 })).toBe(false);
    day.goTo(14);
    expect(day.order(LOTS)).toBe(false);
  });
  it('is forgotten when the day starts again', () => {
    const { day } = held(5);
    day.order(LOTS);
    day.goTo(6);
    day.order({ kind: 'cool', zone: 1 });
    day.again();
    expect([day.queue, day.done]).toEqual([[], []]);
    day.goTo(14);
    expect(day.report).toStrictEqual(held(14).day.report);
  });
});

describe('what an order costs', () => {
  it.each<[string, Order, number]>([
    ['more buses', LOTS, 4.5], ['a cool room', { kind: 'cool', zone: 1 }, 4.5], ['officers', { kind: 'officers', zone: 2, to: 20 }, 4.5],
    ['officers late at night', { kind: 'officers', zone: 2, to: 20 }, 11.5], ['fewer officers', { kind: 'officers', zone: 2, to: 0 }, 4.5],
    ['a smaller chairlift crew', { kind: 'crew', station: 0, to: 3 }, 4.5], ['staff moved', { kind: 'staff', from: 'gate', to: 'sanitation', people: 20 }, 4.5],
  ])('is what the simulation charges: %s', (_, order, hour) => {
    const { day } = held(hour);
    day.order(order);
    const { cost } = day.queue[0]!;
    day.goTo(14);
    const r = day.report!.result, q = held(14).day.report!.result, spent = (x: typeof r): number => x.securityCost + x.busCost + x.coolingCost + x.grounds!.chairlift!.crewCost;
    expect(spent(r) - spent(q)).toBeCloseTo(cost, 4);
  });
  it('shows on the panel as it is spent, and adds up at 23:00', () => {
    const { with: a, without: b } = compare(4.5, [LOTS, { kind: 'cool', zone: 1 }]);
    expect(a.readings[4]!.costs - b.readings[4]!.costs).toBeCloseTo(0, 6);
    expect(a.readings[6]!.costs).toBeGreaterThan(b.readings[6]!.costs);
    const r = a.report!.result;
    expect(a.readings[13]!.net).toBeCloseTo(r.contribution, 4);
    expect(a.readings[13]!.costs - a.readings[12]!.costs).toBeLessThan(r.busCost + r.coolingCost);
  });
});

describe('what an order does', () => {
  it('more officers in a zone lower its tension', () => {
    const { with: a, without: b } = compare(8.5, [{ kind: 'officers', zone: 2, to: 40 }], { seed: 1, day: 10, manager: 'no_security' });
    expect(a.state.now.peakTension[2]!).toBeLessThan(b.state.now.peakTension[2]!);
  });
  it('a cool room on a hot day keeps guests longer', () => {
    const { with: a, without: b } = compare(2.5, [{ kind: 'cool', zone: 0 }, { kind: 'cool', zone: 3 }, { kind: 'cool', zone: 4 }], { seed: 10, day: 1 });
    expect(a.report!.context.weather).toBe('hot');
    expect(a.report!.result.guestHours).toBeGreaterThan(b.report!.result.guestHours);
    expect(a.readings[2]!.guests).toBe(b.readings[2]!.guests);
    expect(a.readings[9]!.guests).toBeGreaterThan(b.readings[9]!.guests);
  });
  it('a bus lot brings more visitors', () => {
    const { with: a, without: b } = compare(1.5, [LOTS], { day: 3 });
    expect(a.report!.result.visitors).toBeGreaterThan(b.report!.result.visitors);
  });
  it('a closed zone reads as closed at night and takes no rides', () => {
    const { with: a, without: b } = compare(4.5, [{ kind: 'closeZone', zone: 2 }]);
    expect(a.readings[10]!.moods![2]).toBe('closed');
    expect(a.report!.result.rides).toBeLessThan(b.report!.result.rides);
  });
  it('closing early empties the grounds at that hour and not before', () => {
    const { day } = held(4.5);
    day.order({ kind: 'closeGrounds', hour: 11 });
    day.goTo(14);
    expect(day.readings[10]!.guests).toBeGreaterThan(0);
    expect(day.readings.slice(11).map((r) => r.guests)).toEqual([0, 0, 0]);
    expect(day.stories[11]).toEqual(['The grounds are closed for the night.']);
  });
  it('a chairlift with too small a crew stops', () => {
    const { with: a, without: b } = compare(4.5, [{ kind: 'crew', station: 1, to: 1 }]);
    expect(a.report!.result.grounds!.chairlift!.rides).toBeLessThan(b.report!.result.grounds!.chairlift!.rides);
  });
  it('is told in the hour it takes hold', () => {
    const { day } = held(4.5);
    day.order(LOTS);
    day.goTo(6);
    expect(day.stories[4]!.join(' ')).not.toMatch(/you/i);
    expect(day.stories[5]![0]).toMatch(/^You /);
  });
});

describe('the words for an order', () => {
  it.each<[Order, number | null, string]>([
    [{ kind: 'officers', zone: 2, to: 12 }, 8.8, 'Midway: 12 officers, was 9'],
    [{ kind: 'staff', from: 'gate', to: 'sanitation', people: 25 }, null, '25 staff from gates to cleaning'],
    [{ kind: 'lots', to: 1 }, 0, 'Park and ride: 1 lot, was 0'],
    [{ kind: 'cool', zone: 1 }, null, 'Cool room in Food Row'],
    [{ kind: 'closeZone', zone: 5 }, null, 'Concert Hall closed for the day'],
    [{ kind: 'closeGrounds', hour: 11 }, null, 'Grounds close at 8 PM'],
    [{ kind: 'crew', station: 1, to: 3 }, 5, 'Chairlift crew at Gate Plaza: 3, was 5'],
  ])('are plain', (order, was, words) => { expect(orderWords(order, was)).toBe(words); });
  it('names every zone the simulation has', () => { expect(T.zones.names).toHaveLength(6); });
});
