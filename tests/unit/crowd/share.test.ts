import { describe, expect, it } from 'vitest';
import { nobody } from '../../../src/crowd/numbers.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { arrivalShares, drawnFor, wantedAt } from '../../../src/crowd/share.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { walks } from './grounds.ts';

const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0), hour = (zones: number[][], closed: boolean[] = []): HourCrowd => ({ ...nobody(3), zones, closed: zones.map((_, z) => closed[z] ?? false) });
const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' });
day.open(3); day.goTo(14);

describe('how many people are drawn', () => {
  it('draws as many on High as the approved example shows, more on Top and Ultra, and as few as ever on Low and Medium', () => expect(CROWD.levels).toEqual({ low: 1500, medium: 3000, high: 12000, top: 13500, ultra: 13500 }));
  it('grows with the crowd and never goes over the most', () => {
    for (const most of Object.values(CROWD.levels)) {
      expect(drawnFor(0, most)).toBe(0);
      let last = 0;
      for (let n = 500; n < 90000; n += 500) { const d = drawnFor(n, most); expect(d).toBeGreaterThanOrEqual(last); expect(d).toBeLessThanOrEqual(most); last = d; }
      expect(drawnFor(CROWD.share.full, most)).toBe(most);
    }
  });
  it('shares them out by the true crowd of each zone and its mix of kinds', () => {
    day.crowds.forEach((c, h) => {
      const w = wantedAt(day.crowds[h - 1], c, 1, 6000), guests = sum(c.zones.map(sum)), least = CROWD.share.floor * 6000;
      expect(w.total).toBeCloseTo(drawnFor(guests, 6000), 6);
      expect(sum(w.zones.map(sum))).toBeCloseTo(w.total, 6);
      c.zones.forEach((row, z) => {
        const mine = sum(w.zones[z]!), true_ = (sum(row) / guests) * w.total;
        if (true_ > least * 1.5) expect(Math.abs(mine / true_ - 1), `hour ${h} zone ${z}`).toBeLessThan(0.03);
        row.forEach((n, k) => expect(w.zones[z]![k]! / mine).toBeCloseTo(n / sum(row), 9));
      });
    });
  });
  it('gives an open zone a few people however empty it is, and a closed one nobody', () => {
    const w = wantedAt(undefined, hour([[4000, 1000, 0, 0], [0, 3, 0, 0], [0, 0, 0, 0], [900, 0, 100, 0], [2000, 2000, 500, 500], [0, 0, 0, 0]], [false, false, false, false, false, true]), 1, 6000), least = CROWD.share.floor * 6000;
    for (const z of [0, 1, 2, 3, 4]) expect(sum(w.zones[z]!)).toBeGreaterThanOrEqual(least - 1e-9);
    expect(sum(w.zones[5]!)).toBe(0);
    expect(sum(w.zones.map(sum))).toBeCloseTo(w.total, 6);
  });
  it('moves evenly from one hour to the next', () => {
    const a = day.crowds[3]!, b = day.crowds[4]!, at = (s: number): number => sum(wantedAt(a, b, s, 6000).zones[2]!);
    expect(at(0)).toBeCloseTo(sum(wantedAt(undefined, a, 1, 6000).zones[2]!), 6);
    for (let s = 0; s < 1; s += 0.1) expect(Math.abs(at(s + 0.1) - at(s))).toBeLessThan(0.2 * Math.abs(at(1) - at(0)) + 1);
    expect(sum(wantedAt(undefined, undefined, 0, 6000).zones.map(sum))).toBe(0);
  });
});

describe('where people come in', () => {
  it('sends the simulation\'s share by bus, the tractor its part of the main gate\'s, and the rest through the gates', () => {
    for (const bus of [0, 0.046, 0.2]) {
      const shares = arrivalShares(walks.doors, bus), of = (id: string): number => sum(walks.doors.map((d, i) => (d.id === id ? shares[i]! : 0)));
      expect(sum(shares)).toBeCloseTo(1, 9);
      expect(of('bus')).toBeCloseTo(bus, 9);
      const main = of('gate-1') + of('tractor');
      expect(main).toBeCloseTo((1 - bus) * CROWD.gates['gate-1'], 6);
      expect(of('tractor') / main).toBeCloseTo(CROWD.tractor, 9);
      expect(of('gate-8') / of('gate-2')).toBeCloseTo(CROWD.gates['gate-8'] / CROWD.gates['gate-2'], 6);
    }
  });
  it('has a share for every gate on the map', () => expect(Object.keys(CROWD.gates).sort()).toEqual([...new Set(walks.doors.filter((d) => d.kind === 'gate').map((d) => d.id))].sort()));
});
