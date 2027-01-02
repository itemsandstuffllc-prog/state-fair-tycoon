import { describe, expect, it } from 'vitest';
import { coversOf } from '../../../src/crowd/cover.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { actOn } from '../../../src/crowd/performers.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import type { Place } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { SHOWCASE, showcasesOf } from '../../../src/grounds/showcase-plan.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, spotAt, walks } from './grounds.ts';

// The polish pass on how guests behave: the theater before a show, a day opened in its middle, the children's places, the midway, hot days, the rain on the food street and the plaza umbrella.

const HOUR = DAY.secondsPerHour, sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0), folk = (list: readonly Party[]): number => sum(list.map((p) => p.folk.length));
const seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: (height / 2) / Math.sin(0.698), height });
function crowdsOf(seed: number, start: 'today' | 'rundown', day: number): HourCrowd[] { const d = new DayController({ ...DEFAULT_SETTINGS, seed, start }); d.open(day - 1); d.goTo(14); return d.crowds; }
const saturday = crowdsOf(1, 'today', 4), hot = crowdsOf(10, 'rundown', 1), rain = crowdsOf(10, 'today', 6), storm = crowdsOf(10, 'today', 7);
const start = (most: number = CROWD.levels.top, seed = 1): Crowd => new Crowd(walks, most, seed, () => folkMaker(seed));
function run(crowd: Crowd, crowds: readonly HourCrowd[], from: number, to: number, seen: Seen | null, each?: (hour: number) => void, step = 0.2): void { for (let t = from * HOUR; t <= to * HOUR + 1e-9; t += step) { const hour = t / HOUR; crowd.advance(hour, crowds.slice(0, Math.ceil(hour)), seen); if (seen) crowd.show(seen); each?.(hour); } }
const open = (crowds: readonly HourCrowd[], hour: number, seen: Seen | null = null, seed = 1): Crowd => { const crowd = start(CROWD.levels.top, seed); crowd.advance(hour, crowds.slice(0, Math.ceil(hour)), seen); return crowd; };
type Inner = { queues: Map<number, { place: Place; line: Party[]; most: number; minutes: number; folk: number }>; taken: Map<number, Uint8Array>; hidden(p: Party): boolean };
const stage = walks.places.findIndex((p) => p.id === 'clocktower-amphitheater'), theater = walks.places[stage]!;

describe('the theater before a show', () => {
  const seen = seenAt(theater.deck!.x, theater.deck!.z, 75), STEP = 0.2;
  for (const [most, seed] of [[CROWD.levels.top, 1], [CROWD.levels.high, 2]] as const) it(`has those who come early in their seats, and lets them come little by little, with ${most} people`, () => {
    const crowd = start(most, seed), still = new Map<number, number>(), sat = new Map<string, { at: number; many: number }>(), least = new Map<number, number>();
    let longest = 0;
    run(crowd, saturday, 2.4, 6.7, seen, (hour) => {
      const { figures: f } = crowd, at = new Map(Array.from({ length: f.count }, (_, i) => [f.move[i * 4 + 3]!, i] as const));
      let seated = 0;
      for (const p of crowd.parties) if (p.place === theater) for (const g of p.folk) {
        const i = at.get(g);
        if (i === undefined) continue;
        const up = f.seat[i]! < 0.3;
        if (!up) seated++;
        // Near the benches, on its feet and not on its way.
        if (up && f.speed[i]! < 0.1 && Math.hypot(f.pose[i * 4]! - theater.deck!.x, f.pose[i * 4 + 1]! - theater.deck!.z) < 30) { still.set(g, (still.get(g) ?? 0) + STEP); longest = Math.max(longest, still.get(g)!); } else still.delete(g);
        const key = `${p.id} ${p.show}`;
        if (!up && !sat.has(key)) sat.set(key, { at: hour, many: p.folk.length });
      }
      // A quarter of the way into each break and later.
      if (!actOn(stage, hour) && actOn(stage, hour - 0.17) === null) { const n = Math.floor(hour / 2); least.set(n, Math.min(least.get(n) ?? Infinity, seated)); }
    }, STEP);
    expect(longest).toBeLessThan(10);
    expect(least.size).toBeGreaterThanOrEqual(2);
    // Before this was changed there were 1 to 14 seated there, with about a hundred on their way round the benches.
    for (const [n, seated] of least) expect(seated, `break ${n}`).toBeGreaterThan(24);
    // Those who take their seats between the middle of one act and the start of the next.
    const shares: number[] = [];
    for (const [from, to] of [[3.9, 4.66], [5.7, 6.66]] as const) {
      const list = [...sat.values()].filter((s) => s.at > from && s.at < to), all = sum(list.map((s) => s.many)), tenth = 10 / HOUR;
      expect(all).toBeGreaterThan(20);
      let busiest = 0;
      for (let h = from; h < to; h += tenth / 5) busiest = Math.max(busiest, sum(list.filter((s) => s.at >= h && s.at < h + tenth).map((s) => s.many)));
      shares.push(busiest / all);
    }
    // The most who sit down within ten seconds. It was about a half of them.
    expect(sum(shares) / shares.length).toBeLessThan(0.46);
  }, 120_000);
});

describe('a day that is opened in its middle', () => {
  it('has its audiences in their places', () => {
    for (const hour of [3.1, 5.083, 5.9, 7.5, 9.2]) for (const seen of [null, seenAt(theater.deck!.x, theater.deck!.z, 75)]) {
      const crowd = open(saturday, hour, seen);
      walks.places.forEach((p, i) => { if (!p.deck || !actOn(i, hour)) return; const here = folk(crowd.parties.filter((q) => q.place === p && q.doing === 'stay')), full = p.slots.length * p.fill!; expect(here / full, `${p.id} at ${hour}`).toBeGreaterThan(p.slots.length > 20 ? 0.9 : 0.5); });
      crowd.show(seen ?? seenAt(0, 0, 1900));
      if (actOn(stage, hour)) expect([...crowd.figures.seat.subarray(0, crowd.figures.count)].filter((h) => h > 0.4).length).toBeGreaterThan(80);
    }
  }, 60_000);
  it('has as many in the shade as the simulation counts, and nobody who waits out in the rain near a roof with room', () => {
    for (const hour of [3.5, 4.5, 6.5]) {
      const crowd = open(hot, hour), { resting } = hot[Math.floor(hour)]!;
      let all = 0, asked = 0;
      for (const z of [0, 1, 2, 3]) {
        const want = resting[z]! * sum(crowd.have[z]!), here = folk(crowd.parties.filter((p) => p.zone === z && p.doing === 'stay' && (p.place?.kind === 'shade' || p.place?.kind === 'cover')));
        all += here; asked += want;
        // The middle of the midway has no shade within reach, so fewer than that find some there.
        if (z !== 2) expect(here / want, `zone ${z} at ${hour}`).toBeGreaterThan(0.6);
        expect(here / want, `zone ${z} at ${hour}`).toBeLessThan(1.25);
      }
      // It was a half of that or less.
      expect(all / asked, `at ${hour}`).toBeGreaterThan(0.65);
    }
    for (const [crowds, hour] of [[rain, 3.1], [rain, 5.1], [storm, 5.5]] as const) { const crowd = open(crowds, hour), idle = crowd.parties.filter((p) => crowd.waitsAbout(p)); expect(folk(idle.filter((p) => crowd.sheltered(p)))).toBeGreaterThan(80); expect(idle.filter((p) => !crowd.sheltered(p) && crowd.coverFor(p) >= 0)).toEqual([]); }
  }, 60_000);
});

describe("the children's places and the midway", () => {
  it('hold more of the guests through the day, and every zone keeps its number', () => {
    const crowd = start(), day: number[] = [], evening: number[] = [];
    run(crowd, saturday, 0.5, 13, null, (hour) => {
      const here = crowd.parties.filter((p) => p.zone >= 0 && !p.leaving), area = folk(here.filter((p) => p.doing !== 'inside' && (p.place ? p.place.kids === true : walks.kidKnots.has(p.knot)))) / folk(here);
      if (hour > 1 && hour < 9) day.push(area); else if (hour > 9) evening.push(area);
      if (hour > 1) crowd.have.forEach((row, z) => { const want = sum(crowd.wanted.zones[z]!); if (Math.abs(sum(row) - want) > Math.max(25, want * 0.12)) expect.fail(`zone ${z} at ${hour}: ${sum(row)} for ${want}`); });
    }, 1);
    // It was 5.6 in a hundred by day and 4.1 in the evening, and is about 8.3 and 5.5.
    expect(sum(day) / day.length).toBeGreaterThan(0.068); expect(Math.min(...day)).toBeGreaterThan(0.05); expect(sum(evening) / evening.length).toBeGreaterThan(0.047);
  }, 60_000);
  it('have people at the rides: a line of its usual length and no longer, and riders who wait', () => {
    for (const hour of [5, 11]) {
      const crowd = start(), { queues } = crowd as unknown as Inner, rides = [...queues.values()].filter((q) => q.place.kind === 'ride' && q.place.zone === 2);
      let at = 0, times = 0;
      run(crowd, saturday, hour - 1.5, hour, seenAt(...spotAt(231, 110), 170), (h) => {
        for (const q of rides) if (q.minutes <= 4) expect(q.folk, q.place.id).toBeLessThanOrEqual(Math.max(q.most, 12) + 6);
        if (h < hour - 0.4) return;
        times++; at += sum(rides.map((q) => q.folk)) + folk(crowd.parties.filter((p) => p.zone === 2 && p.doing === 'stay' && p.busy === 'board'));
      }, 0.5);
      // It was one or two at each ride.
      expect(at / times / rides.length, `${hour + 9} o'clock`).toBeGreaterThan(4);
    }
  }, 60_000);
});

describe('the shade on a hot day', () => {
  const treeOf = (p: Place | null): string | null => (p ? /^tree-(?:shade-)?(\d+)$/.exec(p.id)?.[1] ?? null : null), spot = new Map(walks.places.flatMap((p) => { const t = treeOf(p); return t ? [[t, p.at] as const] : []; }));
  it('is shared: nobody joins others under a tree while one close by is empty', () => {
    for (const from of [3, 5]) {
      const crowd = start(), first = new Map<number, string>();
      let joined = 0, alone = 0;
      run(crowd, hot, from, from + 1, null, () => {
        const under = new Map<string, Party[]>();
        for (const p of crowd.parties) { const t = treeOf(p.place); if (t) under.set(t, [...(under.get(t) ?? []), p]); }
        for (const [t, list] of under) for (const p of list) {
          if (first.get(p.id) === t) continue;
          first.set(p.id, t);
          if (crowd.hourNow < from + 0.1) continue;
          if (list.length === 1) { alone++; continue; }
          // Whoever has just set off for a tree where others are: is there an empty one within a few steps of it?
          const a = spot.get(t)!, zone = p.zone;
          if ([...spot].some(([o, b]) => !under.has(o) && Math.hypot(a.x - b.x, a.z - b.z) < 9 && walks.places.some((q) => treeOf(q) === o && q.zone === zone && q.slots.length >= p.folk.length))) joined++;
        }
      }, 0.5);
      expect(alone).toBeGreaterThan(40); expect(joined / (joined + alone), `from ${from}`).toBeLessThan(0.05);
    }
  }, 60_000);
  it('has few trees that more than one party shares, and more trees in use', () => {
    // With 10,000 people, which these numbers are for. More of them have the same trees, so more trees are shared.
    const crowd = start(10_000), trees: number[] = [], shared: number[] = [], many: number[] = [];
    let n = 0;
    run(crowd, hot, 3.5, 5.5, null, (hour) => {
      if (hour < 4 || ++n % 10) return;
      const under = new Map<string, Party[]>();
      for (const p of crowd.parties) { const t = treeOf(p.place); if (t && p.doing === 'stay') under.set(t, [...(under.get(t) ?? []), p]); }
      const lists = [...under.values()];
      trees.push(lists.length); shared.push(lists.filter((l) => l.length > 1).length / lists.length); many.push(folk(lists.flat()) / lists.length);
    }, 0.5);
    const mean = (list: number[]): number => sum(list) / list.length;
    // It was 82 trees, over a third of them shared, with 3.9 people under each. The closer map has room for two thirds of the trees.
    // By the seed of the crowd it is 48 to 54 trees.
    expect(mean(trees)).toBeGreaterThan(folk(crowd.parties) * 0.0145); expect(mean(shared)).toBeLessThan(0.22); expect(mean(many)).toBeLessThan(3.6);
  }, 60_000);
});

describe('the food street in the rain', () => {
  const covers = walks.places.flatMap((p, i) => (p.dry ? [{ p, i }] : []));
  it('has no more people under a cover than it has room for, and nobody who waits in the open by a full one', () => {
    for (const [from, seen] of [[2.6, seenAt(...spotAt(-30, 100), 110)], [3.6, seenAt(...spotAt(-43, 85), 50)]] as const) {
      const crowd = start(), { taken } = crowd as unknown as Inner, wet = new Map<number, number>();
      let under = 0, longest = 0;
      run(crowd, rain, from, from + 0.6, seen, () => {
        const full: Place[] = [], here = new Map<Place, number>();
        for (const p of crowd.parties) if (p.place?.dry) here.set(p.place, (here.get(p.place) ?? 0) + p.folk.length);
        for (const { p, i } of covers) { const n = here.get(p) ?? 0; under += n; expect(n, p.id).toBeLessThanOrEqual(p.slots.length); expect(Math.max(...taken.get(i)!), p.id).toBeLessThanOrEqual(1); if (n >= p.slots.length - 1) full.push(p); }
        for (const p of crowd.parties) {
          if (!crowd.waitsAbout(p) || crowd.sheltered(p) || !full.some((f) => Math.hypot(f.at.x - p.x1, f.at.z - p.z1) < 8)) { wet.delete(p.id); continue; }
          wet.set(p.id, (wet.get(p.id) ?? 0) + 0.2); longest = Math.max(longest, wet.get(p.id)!);
        }
      });
      expect(under).toBeGreaterThan(1000); expect(longest).toBeLessThan(1.5);
    }
  }, 60_000);
  it('has no heap of people in it', () => {
    for (const seen of [seenAt(...spotAt(-30, 100), 110), seenAt(...spotAt(-43, 85), 50)]) {
      const crowd = start(), most: number[] = [];
      let n = 0;
      run(crowd, rain, 2, 4.2, seen, (hour) => {
        if (hour < 2.9 || ++n % 40) return;
        const { figures: f } = crowd, at = Array.from({ length: f.count }, (_, i) => [f.pose[i * 4]!, f.pose[i * 4 + 1]!] as const).filter(([x, z]) => Math.abs(x + 29) < 45 && Math.abs(z - 96) < 90);
        most.push(Math.max(...at.map(([x, z]) => at.filter(([u, v]) => Math.hypot(u - x, v - z) < 5).length)));
      });
      // Within five metres of somebody there were 48 to 58 people on average where it was fullest.
      expect(sum(most) / most.length).toBeLessThan(36);
    }
  }, 90_000);
});

describe('the big umbrella on the plaza', () => {
  const site = showcasesOf(map)[0]!, { at } = site.standing.find((s) => s.kind === 'umbrella')!, { r } = SHOWCASE.umbrella.shade, dry = coversOf(map).find((c) => c.kind === 'umbrella')!.dry!;
  it('keeps dry what is under it as it is drawn, and no more', () => {
    for (const p of dry) expect(Math.hypot(p[0] - at[0], p[1] - at[1])).toBeCloseTo(r, 6);
    for (let a = 0; a < 6.3; a += 0.3) { const on = (d: number): boolean => inside([at[0] + Math.sin(a) * d, at[1] + Math.cos(a) * d], dry); expect(on(r * 0.95)).toBe(true); expect(on(r * 1.05)).toBe(false); }
  });
  it('covers those who sit at its tables only as far as it reaches over their seats', () => {
    const tables = walks.places.find((p) => p.id === `${site.id}-tables`)!;
    expect(tables.slots).toHaveLength(SHOWCASE.umbrella.tables * 2);
    expect(tables.dry === true).toBe(tables.slots.every((s) => inside([s.x, s.z], dry)));
  });
});
