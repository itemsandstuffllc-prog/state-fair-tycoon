import { describe, expect, it } from 'vitest';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Reason } from '../../../src/crowd/crowd.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { nextAct } from '../../../src/crowd/performers.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { arrivalShares } from '../../../src/crowd/share.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { inView } from '../../../src/grounds/camera.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { map, nearestThing, spotAt, walks } from './grounds.ts';

const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0), HOUR = DAY.secondsPerHour;
const seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: (height / 2) / Math.sin(0.698), height });
const VIEWS = { gate: seenAt(...spotAt(-25, -715), 112), street: seenAt(...spotAt(-10, 80), 112), midway: seenAt(...spotAt(230, 70), 170), park: seenAt(...spotAt(265, 625), 150), whole: seenAt(0, 0, 1900) };

/** The true crowds of a whole day. */
function crowdsOf(seed: number, start: Settings['start'], d: number, orders?: (day: DayController, hour: number) => void): HourCrowd[] {
  const day = new DayController({ ...DEFAULT_SETTINGS, seed, start });
  day.open(d);
  for (let h = 0; h < 14; h++) { orders?.(day, h); day.goTo(h + 1); }
  return day.crowds;
}
/** Runs people through some hours of a day, a few times a second. */
function run(crowd: Crowd, crowds: readonly HourCrowd[], from: number, to: number, seen: Seen | null, each?: (hour: number) => void, step = 0.2): void {
  for (let t = from * HOUR; t <= to * HOUR + 1e-9; t += step) { const hour = Math.min(14, t / HOUR); crowd.advance(hour, crowds.slice(0, Math.ceil(hour)), seen); each?.(hour); }
}
const saturday = crowdsOf(1, 'today', 3), wednesday = crowdsOf(1, 'rundown', 0);
/** The most any zone is off, over what it should have. A zone of fewer people than `few` counts as that many. */
const off = (c: Crowd, few = 60): number => Math.max(...c.have.map((row, z) => Math.abs(sum(row) - sum(c.wanted.zones[z]!)) / Math.max(few, sum(c.wanted.zones[z]!))));

describe('the people through a day', () => {
  it('follow the simulation in every zone, hour by hour, when nobody looks', () => {
    for (const crowds of [saturday, wednesday]) {
      const crowd = new Crowd(walks, 3000, 1), late: string[] = [];
      let kinds = 0;
      // From half past nine on, every zone is within a tenth of its number, or within ten people.
      run(crowd, crowds, 0, 14, null, (hour) => {
        if (hour < 0.5 || Math.round(hour * HOUR * 5) % 150) return;
        crowd.have.forEach((row, z) => { const want = sum(crowd.wanted.zones[z]!), has = sum(row); if (Math.abs(has - want) > Math.max(10, want * 0.1)) late.push(`${hour.toFixed(1)} zone ${z}: ${has} for ${want.toFixed(0)}`); });
        for (let k = 0; k < 4; k++) { const want = sum(crowd.wanted.zones.map((r) => r[k]!)), has = sum(crowd.have.map((r) => r[k]!)); kinds = Math.max(kinds, Math.abs(has - want) / Math.max(40, want)); }
      });
      expect(late.length, late.join('; ')).toBeLessThanOrEqual(3);
      expect(kinds).toBeLessThan(0.15);
      expect(crowd.total).toBeLessThanOrEqual(3000);
    }
  }, 60_000);
  it('follow it while the camera is on them too, though a walk across the fair takes time', () => {
    // On the closer map the small zones beside the view are partly in it, and people really have to walk over. Thirty people too many or too few in a zone of under 120 is as near as they come.
    for (const [name, least] of [['street', 0.25], ['midway', 0.25], ['park', 0.25]] as const) {
      const crowd = new Crowd(walks, 3000, 1);
      let worst = 0;
      run(crowd, saturday, 0, 13.9, VIEWS[name], (hour) => { if (hour > 3.5 && Math.round(hour * HOUR * 5) % 150 === 0) worst = Math.max(worst, off(crowd, 120)); });
      expect(worst, name).toBeLessThan(least);
    }
  }, 60_000);
  it('never go over the most, at any level', () => {
    for (const most of [CROWD.levels.low, CROWD.levels.high]) { const crowd = new Crowd(walks, most, 2); let top = 0; run(crowd, saturday, 6, 8, VIEWS.street, () => { top = Math.max(top, crowd.total); }, 0.5); expect(top).toBeLessThanOrEqual(most); expect(top).toBeGreaterThan(most * 0.8); }
  }, 60_000);
  it('come in through each gate, by bus and by tractor in their shares', () => {
    const crowd = new Crowd(walks, 3000, 1);
    run(crowd, saturday, 0, 6, null, undefined, 0.5);
    const all = sum(crowd.came), shares = arrivalShares(walks.doors, saturday[3]!.bus);
    expect(all).toBeGreaterThan(500);
    walks.doors.forEach((d, i) => expect(Math.abs(crowd.came[i]! - shares[i]! * all), d.id).toBeLessThan(6));
  }, 30_000);
  it('leave a zone that is closed, and everybody goes home when the grounds close early', () => {
    const crowds = crowdsOf(1, 'rundown', 3, (day, h) => { if (h === 5) day.order({ kind: 'closeZone', zone: 2 }); if (h === 8) day.order({ kind: 'closeGrounds', hour: 11 }); }), crowd = new Crowd(walks, 3000, 1);
    run(crowd, crowds, 4.5, 8.9, null);
    expect(sum(crowd.have[2]!)).toBeLessThan(12);
    for (const p of crowd.parties) if (p.place && p.bound < 0) expect(p.place.zone === 2 && p.doing !== 'walk').toBe(false);
    run(crowd, crowds, 8.9, 13, null);
    expect(crowd.total).toBeLessThan(30);
  }, 30_000);
});

describe('what the camera sees', () => {
  it('has nobody appear, vanish or jump in plain sight', () => {
    for (const [name, seen] of Object.entries(VIEWS)) {
      const crowd = new Crowd(walks, 3000, 1), wrong: string[] = [];
      let told = 0;
      const gates = walks.doors.filter((d) => d.kind !== 'bus').map((d) => walks.knots[d.knots[0]!]!), indoors = walks.places.filter((p) => p.inside);
      run(crowd, saturday, 1.5, 1.6, seen);
      const watch = (x: number, z: number, why: Reason, added: boolean): void => {
        told++;
        if (!inView(seen, { x, z }, 2)) return;
        // Beyond a gate, or just inside a door, or at the bus shelter.
        const out = gates.some((g) => Math.hypot(g.x - x, g.z - z) < 84) && !map.bounds.gatedGrounds.some((f) => inside([x, z], f.polygon)) || Math.hypot(walks.knots[walks.doors.at(-1)!.knots[0]!]!.x - x, walks.knots[walks.doors.at(-1)!.knots[0]!]!.z - z) < 4, door = indoors.some((p) => Math.hypot(p.at.x - x, p.at.z - z) < 3.5);
        if (!(out && why !== 'unseen') && !(door && why === 'inside')) wrong.push(`${added ? 'came' : 'went'} at ${x.toFixed(0)}, ${z.toFixed(0)}: ${why}`);
      };
      crowd.watch = watch; run(crowd, saturday, 1.6, 4.5, seen); crowd.watch = null;
      // And at closing time, when people go home.
      run(crowd, saturday, 11, 11.1, seen); crowd.watch = watch; run(crowd, saturday, 11.1, 13, seen);
      expect(told, name).toBeGreaterThan(100);
      expect(wrong.slice(0, 5), name).toEqual([]);
    }
  }, 60_000);
  it('has everybody drawn move smoothly, at a walking pace, clear of everything that stands', () => {
    for (const name of ['street', 'gate', 'park', 'midway'] as const) {
      const crowd = new Crowd(walks, 3000, 3), seen = VIEWS[name], last = new Map<object, [number, number]>();
      let far = 0, most = 0, within = 0, all = 0;
      run(crowd, saturday, 3, 3.6, seen, () => {
        const { pose, move, count } = crowd.show(seen), now = new Map<object, [number, number]>();
        most = Math.max(most, count);
        for (let i = 0; i < count; i++) {
          const x = pose[i * 4]!, z = pose[i * 4 + 1]!, who = crowd.who[move[i * 4 + 3]!]!, was = last.get(who);
          if (was && inView(seen, { x, z }, 0) && inView(seen, { x: was[0], z: was[1] }, 0)) far = Math.max(far, Math.hypot(x - was[0], z - was[1]));
          now.set(who, [x, z]);
          all++;
          // Whoever goes through a door, waits on a ride's own ground or sits before a stage is where they should be.
          const p = crowd.parties.find((q) => q.people.includes(who))!;
          if (i % 9 === 0 && p.doing === 'walk' && !p.entering && !p.coming && nearestThing(x, z, ['tree', 'lamp', 'ride', 'building', 'hut', 'lift']).far < -0.35) within++;
        }
        last.clear(); for (const [k, v] of now) last.set(k, v);
      }, 0.1);
      expect(most, name).toBeGreaterThan(20);
      // A tenth of a second at a quick walk, with a step aside.
      expect(far, name).toBeLessThan(0.36);
      expect(within / (all / 9), name).toBeLessThan(0.01);
    }
  }, 120_000);
  it('keeps people from walking through each other', () => {
    const crowd = new Crowd(walks, 6000, 3), seen = VIEWS.street;
    let close = 0, all = 0;
    run(crowd, saturday, 3, 3.5, seen, (hour) => {
      const { pose, move, count } = crowd.show(seen);
      if (Math.round(hour * HOUR * 20) % 40) return;
      for (let i = 0; i < count; i++) { all++; for (let j = 0; j < i; j++) if (Math.hypot(pose[i * 4]! - pose[j * 4]!, pose[i * 4 + 1]! - pose[j * 4 + 1]!) < 0.24 && !crowd.parties.some((p) => p.folk.includes(move[i * 4 + 3]!) && p.folk.includes(move[j * 4 + 3]!))) close++; }
    }, 0.05);
    expect(all).toBeGreaterThan(1000);
    expect(close / all).toBeLessThan(0.02);
  }, 60_000);
});

describe('the clock', () => {
  const pictureOf = (c: Crowd): number[] => { const { pose, move, count } = c.show(VIEWS.street); return [count, ...pose.slice(0, count * 4), ...move.slice(0, count * 4)]; };
  it('stands everybody still when it is held', () => {
    const crowd = new Crowd(walks, 1500, 1);
    run(crowd, saturday, 3, 3.1, VIEWS.street, () => crowd.show(VIEWS.street));
    // The steps add up to a hair less than the hour they end at, so the clock is put right on it before it is held.
    crowd.advance(3.1, saturday.slice(0, 4), VIEWS.street);
    const before = pictureOf(crowd);
    for (let i = 0; i < 30; i++) crowd.advance(3.1, saturday.slice(0, 4), VIEWS.street);
    expect(pictureOf(crowd)).toEqual(before);
  });
  it('moves people twice as far in a second when it runs at twice the speed', () => {
    const gone = (speed: number): number => {
      const crowd = new Crowd(walks, 1500, 1);
      run(crowd, saturday, 3, 3.05, null);
      const walkers = crowd.parties.filter((p) => p.doing === 'walk' && !p.entering && p.t1 > 3.05 * HOUR + 3).slice(0, 40), at = walkers.map((p) => (3.05 * HOUR - p.t0) / (p.t1 - p.t0) * Math.hypot(p.x1 - p.x0, p.z1 - p.z0));
      return sum(walkers.map((p, i) => ((3.05 * HOUR + speed - p.t0) / (p.t1 - p.t0)) * Math.hypot(p.x1 - p.x0, p.z1 - p.z0) - at[i]!));
    };
    expect(gone(2) / gone(1)).toBeCloseTo(2, 6);
  });
  it('has nobody taken out of the picture who walks beside the middle of a wide way while that is out of it', () => {
    const crowd = new Crowd(walks, 6000, 1), inner = crowd as unknown as { seen: Seen | null; skip(p: Crowd['parties'][number]): boolean; spotOf(p: Crowd['parties'][number]): readonly [number, number] }, told: string[] = [];
    run(crowd, saturday, 3, 3.5, VIEWS.whole);
    crowd.watch = (_x, _z, why) => { told.push(why); };
    let tried = 0;
    for (const p of [...crowd.parties]) {
      const at = walks.knots[p.knot]!, [x, z] = inner.spotOf(p), dx = x - at.x, dz = z - at.z, far = Math.hypot(dx, dz);
      if ((p.bound < 0 && !p.leaving) || p.doing !== 'walk' || far < 1) continue;
      // A camera whose edge lies between the two, close to the one that is in the picture.
      const half = 30, c = half + CROWD.walk.edge - 0.3, seen: Seen = { x: x + (dx / far) * c, z: z + (dz / far) * c, heading: Math.atan2(dx, dz), across: half, along: half, height: 40 };
      if (inView(seen, at, CROWD.walk.edge) || !inView(seen, { x, z }, CROWD.walk.edge)) continue;
      inner.seen = seen; tried++;
      expect(inner.skip(p)).toBe(false); expect(told).toEqual([]);
    }
    expect(tried).toBeGreaterThan(20);
  });
  it('takes one long frame in its stride: nobody in sight is moved but on foot', () => {
    const crowd = new Crowd(walks, 3000, 1), jumped: string[] = [];
    run(crowd, saturday, 3, 3.2, VIEWS.street);
    crowd.watch = (x, z, why) => { if (inView(VIEWS.street, { x, z }, 0) && why !== 'inside') jumped.push(why); };
    // Two seconds, the longest a frame counts for, at four times the speed.
    crowd.advance(3.2 + 8 / HOUR, saturday.slice(0, 4), VIEWS.street);
    expect(jumped).toEqual([]);
    expect(crowd.parties.every((p) => p.t1 >= 3.2 * HOUR)).toBe(true);
  });
  it('puts everybody in place when the day is opened in its middle, and nobody before the gates open', () => {
    const crowd = new Crowd(walks, 6000, 1);
    crowd.advance(0, [], VIEWS.street);
    expect(crowd.total).toBe(0);
    crowd.advance(6, saturday.slice(0, 6), VIEWS.street);
    expect(off(crowd)).toBeLessThan(0.08);
    expect(crowd.parties.some((p) => p.doing === 'inside') && crowd.parties.some((p) => p.doing === 'line') && crowd.parties.some((p) => p.doing === 'walk')).toBe(true);
    crowd.advance(0, [], null);
    expect(crowd.total).toBe(0);
  });
  it('gives the same people doing the same things from the same seed, and others from another', () => {
    const day = (seed: number): number[] => { const crowd = new Crowd(walks, 1500, seed); run(crowd, saturday, 0, 4, VIEWS.street, undefined, 0.5); return pictureOf(crowd); };
    const one = day(5);
    expect(one[0]).toBeGreaterThan(20);
    expect(day(5)).toEqual(one);
    expect(day(6)).not.toEqual(one);
  }, 30_000);
});

describe('what people do', () => {
  const at = (crowds: readonly HourCrowd[], hour: number, test: (c: Crowd) => number, zones?: number[]): number => { const crowd = new Crowd(walks, 6000, 1); let n = 0, all = 0; run(crowd, crowds, hour, hour + 0.9, null, (h) => { if (h > hour + 0.3) { n += test(crowd); all += zones ? sum(zones.map((z) => sum(crowd.have[z]!))) : crowd.total; } }, 1); return n / all; };
  const people = (c: Crowd, test: (p: Crowd['parties'][number]) => boolean): number => sum(c.parties.filter(test).map((p) => p.folk.length));
  it('eat more at lunch and dinner than in between', () => {
    const eating = (c: Crowd): number => people(c, (p) => p.place?.kind === 'stand');
    const lunch = at(saturday, 3, eating), quiet = at(saturday, 6, eating), dinner = at(saturday, 9, eating);
    expect(lunch).toBeGreaterThan(quiet * 1.2); expect(dinner).toBeGreaterThan(quiet * 1.1);
  }, 30_000);
  it('stand in long lines where the simulation has long waits, and in short ones where it has none', () => {
    // The run-down fair's opening Saturday has waits of three quarters of an hour at the thrill rides in the evening, and none in the afternoon.
    const day = crowdsOf(1, 'rundown', 3), longest = (hour: number, kind: string, sort: number): number => { const crowd = new Crowd(walks, 6000, 1); run(crowd, day, hour, hour + 0.95, null, undefined, 0.5); const n = new Map<string, number>(); for (const p of crowd.parties) if (p.doing === 'line' && p.place!.kind === kind && p.place!.sort === sort) n.set(p.place!.id, (n.get(p.place!.id) ?? 0) + p.folk.length); return sum([...n.values()]) / walks.places.filter((p) => p.kind === kind && p.sort === sort).length; };
    expect(day[10]!.waits.rides[0]).toBeGreaterThan(30); expect(day[5]!.waits.rides[0]).toBeLessThan(5);
    expect(longest(10, 'ride', 0)).toBeGreaterThan(2 * longest(5, 'ride', 0));
    expect(longest(10, 'ride', 0)).toBeGreaterThan(8);
  }, 30_000);
  it('rest in the shade on a hot day', () => {
    const shade = (c: Crowd): number => people(c, (p) => (p.place?.kind === 'shade' || p.place?.kind === 'cover') && [0, 1, 2, 3].includes(p.zone)), hot = crowdsOf(10, 'rundown', 0);
    expect(at(hot, 4, shade, [3])).toBeGreaterThan(1.5 * at(saturday, 4, shade, [3]));
  }, 30_000);
  it('go indoors in a storm, and to no barn once those have closed', () => {
    const storm = crowdsOf(10, 'rundown', 2), h = storm.findIndex((c) => c.storm), crowd = new Crowd(walks, 3000, 1);
    run(crowd, storm, h + 0.3, h + 0.9, null);
    expect(crowd.parties.some((p) => p.doing === 'line' && ['ride', 'stand'].includes(p.place!.kind) && !p.place!.inside && p.t0 > (h + 0.35) * HOUR)).toBe(false);
    const late = new Crowd(walks, 3000, 1);
    run(late, saturday, 12.4, 13.5, null, undefined, 0.5);
    expect(late.parties.some((p) => p.place?.kind === 'hall' && p.place.zone === 4 && p.doing === 'walk' && !p.through && p.t0 > 12.6 * HOUR)).toBe(false);
  }, 30_000);
  it('go to a stage only when an act is on or about to begin', () => {
    const crowd = new Crowd(walks, 3000, 1);
    let seen = 0;
    run(crowd, saturday, 2, 9, null, () => { for (const p of crowd.parties) if (p.place?.kind === 'stage' && !p.place.slots[0]!.ways && p.doing === 'stay' && p.t0 > (crowd as unknown as { now: number }).now - 0.3) { seen++; const i = walks.places.indexOf(p.place); expect(crowd.playing(i) || nextAct(i, crowd.hourNow)!.wait < 0.7 * HOUR).toBe(true); } }, 0.5);
    expect(seen).toBeGreaterThan(20);
  }, 30_000);
});
