import { afterEach, describe, expect, it, vi } from 'vitest';
import { faultBoard } from '@sim/core/shakedown.ts';
import { DayController } from '../../../src/day/controller.ts';
import type { KeptOrder } from '../../../src/day/faults.ts';
import { DayView } from '../../../src/day/view.ts';
import { DAY } from '../../../src/day/settings.ts';
import { DAY_LABELS } from '../../../src/labels.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { LivePage } from '../live-dom.ts';

const officers = (day: number): KeptOrder => ({ day, hour: 0, order: { kind: 'officers', zone: 2, to: 12 } });
/** An order for the first thing on the list that waits at 15:00 of a day, as a player gives it. */
function fix(day: number): KeptOrder {
  const c = new DayController(DEFAULT_SETTINGS); c.open(day); c.goTo(6);
  return { day, hour: 6, order: { kind: 'fix', how: 'now', place: faultBoard(c.state)!.faults.findIndex((f) => f.state === 'waiting') } };
}
const SEASON = [officers(0), officers(1), officers(2), officers(3), officers(5)];

/** Plays a day to its end, of a season that has orders before it, on it and after it. */
function played(day: number, orders: KeptOrder[] = SEASON): DayController {
  const c = new DayController(DEFAULT_SETTINGS, undefined, { orders });
  c.open(day, true); c.goTo(14);
  expect(c.orders).toEqual(orders);
  return c;
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('a finished day that is started again', () => {
  it('drops its own orders and keeps those of every other day', () => {
    const c = played(2); c.again();
    expect([c.day, c.clock.hour, c.orders]).toEqual([2, 0, SEASON.filter((o) => o.day !== 2)]);
    c.goTo(14); c.open(3); c.goTo(14);
    expect(c.done.map((g) => g.order)).toEqual([SEASON[3]!.order]);
  });
  it('drops later orders for the To fix list only when its own list is played another way', () => {
    // A place on the list means another job once an earlier job is no longer ordered.
    const own = played(0, [fix(0), officers(1), fix(1)]); own.again(); expect(own.orders).toEqual([officers(1)]);
    const none = played(0, [officers(0), fix(1)]); none.again(); expect(none.orders).toEqual([fix(1)]);
  });
  it('is the same when an earlier day is picked, and going on to a later day drops nothing', () => {
    const c = played(3); c.open(1); expect(c.orders).toEqual(SEASON.filter((o) => o.day !== 1));
    c.open(5); expect(c.orders).toEqual(SEASON.filter((o) => o.day !== 1));
    c.goTo(14); expect(c.done.map((g) => g.order)).toEqual([SEASON[4]!.order]);
  });
  it('is not started again by the space bar, which plays and holds a day that runs', () => {
    const c = new DayController(DEFAULT_SETTINGS, undefined, { orders: SEASON }); c.open(2, true);
    const page = new LivePage(), view = new DayView(page.host as unknown as HTMLElement, c, { places: DAY.zones, onPhase() {} });
    view.toggle(); expect(c.clock.playing).toBe(true);
    view.toggle(); expect(c.clock.playing).toBe(false);
    c.goTo(14); view.changed(); view.toggle();
    expect(c.over).toBe(true); expect(c.orders).toEqual(SEASON);
  });
  it('says what it drops on both of its buttons', () => {
    const c = played(2), page = new LivePage();
    new DayView(page.host as unknown as HTMLElement, c, { places: DAY.zones, onPhase() {} });
    expect(DAY_LABELS.againNote).toMatch(/drops the changes made on this day/);
    expect(page.get('day-again').textContent).toContain(DAY_LABELS.againNote);
    expect(page.get('day-report').querySelector('footer').querySelector('button').textContent).toContain(DAY_LABELS.againNote);
  });
});
