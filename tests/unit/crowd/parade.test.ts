import { describe, expect, it, vi } from 'vitest';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { DESIGNS, PARADE, kerbsBy, onStreet, paradeOf, passingAt, spotOn, streetOf } from '../../../src/crowd/parade.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, street = streetOf(map.foodSpine.line), six = paradeOf(1, 3, 6), SEEN = { x: -29, z: -26, heading: 0.49, across: 400, along: 400, height: 150 };

describe('what goes out in a parade', () => {
  it('has exactly as many floats as the plan, each design once', () => {
    for (let n = 0; n <= 6; n++) for (const seed of [1, 2, 9]) { const { floats } = paradeOf(seed, 3, n); expect(floats).toHaveLength(n); expect(new Set(floats.map((f) => f.design)).size).toBe(n); }
    expect(DESIGNS.length).toBeGreaterThanOrEqual(6);
  });
  it('is the same on the same day and another on another day', () => {
    expect(paradeOf(5, 2, 4)).toEqual(paradeOf(5, 2, 4));
    const orders = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((day) => paradeOf(5, day, 4).floats.map((f) => f.design).join())); expect(orders.size).toBeGreaterThan(5);
  });
  it('has a band in one uniform that starts its step together, flags, a few who wave on each float and somebody at each wheel', () => {
    const of = (role: string) => six.members.filter((m) => m.role === role), dressed = [...of('band'), ...of('flag'), ...of('lead'), ...of('banner')];
    expect(of('band').length).toBeGreaterThanOrEqual(16); expect(of('flag')).toHaveLength(PARADE.flags.many); expect(new Set(dressed.map((m) => `${m.guest.top} ${m.guest.bottom} ${m.guest.start}`)).size).toBe(1);
    expect(new Set(of('band').map((m) => m.thing)).size).toBeGreaterThanOrEqual(5);
    for (const { design, back } of six.floats) expect(of('ride').filter((m) => Math.abs(m.back - back) < 3.3)).toHaveLength(PARADE.designs[design].riders.length);
    expect(of('drive')).toHaveLength(six.floats.filter((f) => PARADE.designs[f.design].tow === 'tractor').length);
  });
  it('has nobody in front of a float or on top of somebody else, and all of it on the brick', () => {
    for (let day = 0; day < 11; day++) {
      const { members, floats, long } = paradeOf(1, day, 6), walk = members.filter((m) => m.high === 0);
      for (const m of members) { expect(Math.abs(m.side)).toBeLessThan(2.4); expect(m.back).toBeGreaterThanOrEqual(0); expect(m.back).toBeLessThanOrEqual(long); }
      for (const m of walk) for (const f of floats) expect(m.back > f.back - PARADE.float.front + 0.2 && m.back < f.back + PARADE.float.tail - 0.2).toBe(false);
      members.forEach((a, i) => members.slice(i + 1).forEach((b) => { expect(Math.hypot(a.back - b.back, a.side - b.side)).toBeGreaterThan(0.7); }));
    }
  });
});

describe('where the parade is', () => {
  it('goes down the whole street in its hour: nothing of it is there as the hour begins, and all of it is gone as it ends', () => {
    const start = passingAt(0, six, street), end = passingAt(1, six, street), half = passingAt(0.5, six, street);
    expect(start.head).toBeLessThanOrEqual(0); expect(end.head - end.long).toBeCloseTo(street.long); expect(half.head).toBeCloseTo((start.head + end.head) / 2);
    expect(end.head - start.head).toBeCloseTo(half.pace * HOUR);
  });
  it('runs along the brick, and a spot of it is found again', () => {
    expect(spotOn(street, 0, 0)).toEqual(map.foodSpine.line[0]); const q = onStreet(street, ...(spotOn(street, 77, -4) as [number, number])); expect(q.at).toBeCloseTo(77); expect(q.side).toBeCloseTo(-4);
    for (const k of kerbsBy(street, 50, 2).slice(0, 40)) { expect(Math.abs(k.side)).toBeGreaterThan(5); const to = (Math.sin(k.turn) * street.along[1] - Math.cos(k.turn) * street.along[0]) * k.side; expect(to).toBeLessThan(-5); }
  });
});

describe('guests and the parade', () => {
  const crowds = ((): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' }); day.open(3); day.goTo(14); return day.crowds; })(), H = 5;
  const until = (hour: number): HourCrowd[] => crowds.slice(0, Math.ceil(hour)), now = (c: Crowd, hour: number, on = true): void => { const share = hour - H; c.parade = on && share > 0 && share < 1 ? passingAt(share, six, street) : null; c.advance(hour, until(hour), SEEN); };
  const sums = (c: Crowd): number[] => c.have.map((row) => row.reduce((a, b) => a + b, 0));
  /** Figures beside the parade on the open street, and how many of them stand where it goes or on the brick. */
  const beside = (c: Crowd): { near: number; hit: number; brick: number; off: number } => {
    const { pose, count } = c.show(SEEN), { head, long } = c.parade!, r = { near: 0, hit: 0, brick: 0, off: 0 };
    for (let i = 0; i < count; i++) { const { at, side } = onStreet(street, pose[i * 4]!, pose[i * 4 + 1]!), to = Math.abs(side); if (at < Math.max(0, head - long) || at > Math.min(street.long, head) || to > 12) continue; r.near++; if (to < 1.9) r.hit++; if (to < 4) r.brick++; else if (to < 9) r.off++; }
    return r;
  };
  it('make way for it: nobody stands where it goes, the brick beside it is all but empty and many watch, and all go on after it', () => {
    const c = new Crowd(walks, 6000, 1), plain = new Crowd(walks, 6000, 1); let near = 0, hit = 0, brick = 0, watch = 0, most = 0;
    for (let t = (H - 0.2) * HOUR; t < (H + 1.15) * HOUR; t += 0.2) {
      now(c, t / HOUR); now(plain, t / HOUR, false);
      if (!c.parade || Math.round(t * 5) % 10) continue;
      const b = beside(c); near += b.near; hit += b.hit; brick += b.brick; watch = c.parties.filter((p) => p.aside === 2).length; most = Math.max(most, watch);
      for (const p of c.parties) if (p.aside === 2) { const q = onStreet(street, p.x1, p.z1); expect((Math.sin(p.turn) * street.along[1] - Math.cos(p.turn) * street.along[0]) * q.side).toBeLessThan(0); }
    }
    expect(near).toBeGreaterThan(3000); expect(hit / near).toBeLessThan(0.0005); expect(brick / near).toBeLessThan(0.02); expect(most).toBeGreaterThan(40);
    expect(c.parties.filter((p) => p.aside)).toHaveLength(0);
    // Nobody is lost to a zone by it: each has about as many as without a parade.
    const a = sums(c), b = sums(plain); a.forEach((n, i) => { expect(Math.abs(n - b[i]!)).toBeLessThan(Math.max(60, b[i]! * 0.08)); });
  }, 240_000);
  it('never cross in front of it, even where one edge has no room for anybody', () => {
    const { ground } = walks, plain = ground.roomAt.bind(ground), c = new Crowd(walks, 12000, 1); let cut = 0, over = 0;
    now(c, (H * HOUR - 20) / HOUR);
    const spy = vi.spyOn(ground, 'roomAt').mockImplementation((x, z) => { const { side } = onStreet(street, x, z); return side > 5 && side < 9 ? 0 : plain(x, z); });
    for (let t = H * HOUR; t < (H + 0.9) * HOUR; t += 0.2) {
      now(c, t / HOUR); if (!c.parade) continue;
      const { head, long } = c.parade;
      for (const p of c.parties) if (p.aside === 1) { const { at, side } = onStreet(street, p.x0, p.z0); if (side * onStreet(street, p.x1, p.z1).side >= 0) continue; over++; if (at < head + 3 && at > head - long) cut++; }
    }
    spy.mockRestore(); expect(over).toBeGreaterThan(20); expect(cut).toBe(0);
  }, 120_000);
  it('are out of its way at once when the clock jumps into its hour', () => {
    const c = new Crowd(walks, 6000, 1); now(c, H - 1); now(c, H + 0.5); const b = beside(c);
    expect(b.near).toBeGreaterThan(20); expect(b.hit).toBe(0); expect(c.parties.some((p) => p.aside === 2)).toBe(true);
  }, 60_000);
  it('do not move for it while the clock stands still', () => {
    const c = new Crowd(walks, 3000, 1); let at = 0; for (let t = (H + 0.3) * HOUR; t < (H + 0.4) * HOUR; t += 0.2) now(c, at = t / HOUR);
    const places = (): string => c.parties.map((p) => [p.aside, p.x1, p.z1, p.t1, p.turn].join()).join(' '), was = places(); expect(was).toContain(' 2,');
    for (let k = 0; k < 20; k++) now(c, at); expect(places()).toBe(was);
  }, 60_000);
});
