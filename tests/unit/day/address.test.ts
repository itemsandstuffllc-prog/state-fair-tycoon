import { describe, expect, it } from 'vitest';
import { dayAddress, readDay, readOrders } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { standing } from '../../../src/day/orders.ts';
import { DAY } from '../../../src/day/settings.ts';
import { PLAN } from '../../../src/plan/plan.ts';
import type { Plan } from '../../../src/plan/plan.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

describe('the day in the page\'s address', () => {
  it('opens on day 1 with the season page\'s settings', () => { expect(readDay('')).toEqual({ settings: DEFAULT_SETTINGS, day: 0, hour: null }); });
  it('takes a seed, a start, a day and a time', () => {
    expect(readDay('?seed=10&start=today&day=3&clock=15.5')).toEqual({ settings: { ...DEFAULT_SETTINGS, seed: 10, start: 'today' }, day: 2, hour: 6.5 });
  });
  it('leaves out what makes no sense', () => { expect(readDay('?seed=x&day=13&clock=8')).toEqual(readDay('')); });
});

describe('the address that opens one day on the grounds', () => {
  const settings = { ...DEFAULT_SETTINGS, seed: 10, start: 'today' as const };
  it('names the grounds page, the seed, the start and the day as people count it', () => {
    expect(dayAddress(settings, 3)).toBe('./grounds.html?seed=10&start=today&day=4');
  });
  it('is read back as the same day of the same season', () => {
    for (const day of [0, 3, 11]) {
      const query = dayAddress(settings, day).slice(dayAddress(settings, day).indexOf('?'));
      expect(readDay(query)).toEqual({ settings, day, hour: null });
    }
  });
  it('carries nothing but those three', () => {
    expect([...new URLSearchParams(dayAddress(DEFAULT_SETTINGS, 0).split('?')[1]).keys()]).toEqual(['seed', 'start', 'day']);
  });
});

describe('officers in the address', () => {
  /** What the Changes panel lets a player ask for: its own limit, or as many as stand there now where the plan and the days before have more. */
  const mostOf = (day: DayController, zone: number): number => Math.max(DAY.steps.officers, Math.round(standing(day.state).officers[zone]!));
  const plans: (Plan | undefined)[] = [undefined, ...(['even', 'busy', 'heavy'] as const).map((weight): Plan => ({ security: { night: Array(6).fill(PLAN.security.night.most), weight } }))];
  it('are carried up to the most the panel lets a player set, under every manager and plan', () => {
    let top = 0;
    for (const manager of Object.keys(MANAGERS) as ManagerId[]) for (const start of ['rundown', 'today'] as const) for (const plan of plans) {
      const settings: Settings = { ...DEFAULT_SETTINGS, manager, start, ...(plan ? { plan } : {}) }, c = new DayController(settings), zone = 2;
      // As many as the panel gives on a quiet day, and then the Saturday of the same week, whose plan has more on top.
      c.goTo(1); c.order({ kind: 'officers', zone, to: mostOf(c, zone) }); c.open(3); c.goTo(1);
      const to = mostOf(c, zone) - 1;
      expect(c.order({ kind: 'officers', zone, to })).toBe(true); top = Math.max(top, to);
      const back = readDay(`?${dayAddress(settings, 3, c.orders).split('?')[1]!}`);
      expect(back.orders, `${manager} ${start} ${to}`).toEqual(c.orders);
    }
    // It was 60, and any number above that was lost.
    expect(top).toBeGreaterThan(DAY.steps.officers);
  });
  it('are read as before up to 60, and dropped when no panel could have asked for them', () => {
    expect(readOrders('412p360')).toEqual([{ day: 3, hour: 3, order: { kind: 'officers', zone: 2, to: 60 } }]);
    expect(readOrders('412p361')).toHaveLength(1);
    for (const bad of ['412p3999', '412p3500', '412p3200']) expect(readOrders(bad), bad).toEqual([]);
  });
});
