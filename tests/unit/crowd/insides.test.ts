import { describe, expect, it } from 'vitest';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Within } from '../../../src/crowd/crowd.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { intoBox, inside, grow } from '../../../src/grounds/shapes.ts';
import { legAt, outOf, roomsOf, stayIn } from '../../../src/grounds/insides-plan.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' });
day.open(3); day.goTo(14);
const crowds = day.crowds, red = roomsOf(map).find((r) => r.id === 'red-brick-marketplace')!, { x, z } = red.box, seen = { x, z, heading: 0.49, across: 75, along: 70, height: 90 };
const within: Within = {
  has: (p) => p.kind === 'hall' && p.id.startsWith('red-brick-marketplace-'),
  at: (p, now) => { const s = p.place!.at, { at, walks: on, way } = legAt(stayIn(red, intoBox([s.x + Math.sin(s.turn) * CROWD.places.inside, s.z + Math.cos(s.turn) * CROWD.places.inside], red.box), p.id, p.t1 - p.t0, p.pace), now - p.t0), [a, b] = outOf(at, red.box); return { x: a, z: b, turn: red.box.turn + way, walks: on }; },
};
const indoors = (c: Crowd): number => c.parties.reduce((n, p) => n + (p.doing === 'inside' && p.place && within.has(p.place) ? p.folk.length : 0), 0);
/** How many figures are drawn inside the walls. */
const drawnIn = (c: Crowd): number => { const { count, pose } = c.show(seen, false); let n = 0; for (let i = 0; i < count; i++) if (inside(intoBox([pose[i * 4]!, pose[i * 4 + 1]!], red.box), grow(red.ring, -0.3))) n++; return n; };

describe('the guests in a building without its roof', () => {
  const crowd = new Crowd(walks, 9000, 1);
  crowd.advance(4.2, crowds.slice(0, 5), seen);

  it('are not drawn while the roof is on', () => { expect(indoors(crowd)).toBeGreaterThan(40); expect(drawnIn(crowd)).toBeLessThan(6); });

  it('are all drawn inside its walls when it is off, as many as the crowd counts there, and nobody else is added', () => {
    const total = crowd.total, counted = [...crowd.indoors];
    crowd.within = within;
    const here = indoors(crowd), drawn = drawnIn(crowd);
    expect(drawn).toBeGreaterThanOrEqual(here - 2); expect(drawn).toBeLessThan(here + 12);
    expect(crowd.total).toBe(total); expect([...crowd.indoors]).toEqual(counted);
  });

  it('keep the sum of inside and outside as it was, hour after hour, and none of them disappears in plain sight', () => {
    const shut = new Crowd(walks, 3000, 2), open = new Crowd(walks, 3000, 2), gone: string[] = [];
    open.within = within;
    open.watch = (a, b, why) => { if (why === 'inside' && inside(intoBox([a, b], red.box), grow(red.ring, 2)) && Math.abs(a - x) < red.box.length / 2 - 4 && Math.abs(b - z) < red.box.width / 2 - 4) gone.push(`${a.toFixed(0)}, ${b.toFixed(0)}`); };
    for (let t = 4 * HOUR; t < 6 * HOUR; t += 0.2) for (const c of [shut, open]) c.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen);
    const sum = (c: Crowd): number => c.have.reduce((n, row) => n + row.reduce((a, b) => a + b, 0), 0);
    expect(Math.abs(sum(open) - sum(shut)) / sum(shut)).toBeLessThan(0.03);
    expect(open.indoors.reduce((a, b) => a + b, 0)).toBe(open.parties.reduce((n, p) => n + (p.doing === 'inside' && p.zone >= 0 ? p.folk.length : 0), 0));
    expect(indoors(open)).toBeGreaterThan(10);
    expect(gone).toEqual([]);
  }, 60_000);
});
