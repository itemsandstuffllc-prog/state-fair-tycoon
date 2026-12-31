import { describe, expect, it } from 'vitest';
import { ACTS } from '../../../src/crowd/acts.ts';
import { guestSetting } from '../../../src/crowd/address.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import type { Folk } from '../../../src/crowd/folk.ts';
import { childShare } from '../../../src/crowd/kids.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { guestOf } from '../../../src/people/guests.ts';
import { CROWD as SET } from '../../../src/people/settings.ts';
import { PEOPLE, isChild } from '../../../src/people/library.ts';
import { walks } from './grounds.ts';

/** How far the counts of pairs are from what two things that do not know each other would give, for each way to be free. Near one is chance. */
function tied(pairs: readonly (readonly [string | number, string | number])[]): number {
  const n = pairs.length, both = new Map<string, number>(), a = new Map<unknown, number>(), b = new Map<unknown, number>();
  for (const [x, y] of pairs) { a.set(x, (a.get(x) ?? 0) + 1); b.set(y, (b.get(y) ?? 0) + 1); both.set(`${x}|${y}`, (both.get(`${x}|${y}`) ?? 0) + 1); }
  let sum = 0;
  for (const [x, p] of a) for (const [y, q] of b) { const want = (p * q) / n; sum += ((both.get(`${x}|${y}`) ?? 0) - want) ** 2 / want; }
  return sum / Math.max(1, (a.size - 1) * (b.size - 1));
}
/** The share of each person of the set in a list, against an even share. */
const shares = (list: readonly Folk[]): number[] => PEOPLE.map((_, who) => (list.filter((p) => p.guest.who === who).length * PEOPLE.length) / list.length);

const make = folkMaker(7), parties = Array.from({ length: 24000 }, (_, i) => ({ kind: i % 4, people: make(i, i % 4) as Folk[] })), all = parties.flatMap(({ kind, people }) => people.map((p) => ({ ...p, kind, many: people.length })));

describe('who comes to the grounds', () => {
  it('is every guest of the draw, one after another, with nobody passed over', () => {
    expect([...all.map((p) => p.number)].sort((a, b) => a - b)).toEqual(all.map((_, i) => i));
    for (const p of all.slice(0, 500)) expect(p.guest).toEqual(guestOf(7, p.number));
  });
  it('is an even draw from the whole set, in every kind of party too', () => {
    for (const list of [all, ...[0, 1, 2, 3].map((k) => all.filter((p) => p.kind === k))]) for (const s of shares(list as Folk[])) { expect(s).toBeGreaterThan(0.88); expect(s).toBeLessThan(1.12); }
  });
  it('has nothing to do with the kind of party, the clothes, the size or what is carried', () => {
    expect(tied(all.map((p) => [p.guest.who, p.kind]))).toBeLessThan(1.7);
    expect(tied(all.map((p) => [p.guest.who, p.guest.top]))).toBeLessThan(1.3);
    expect(tied(all.map((p) => [p.guest.who, p.guest.bottom]))).toBeLessThan(1.4);
    expect(tied(all.map((p) => [p.guest.who, Math.floor(p.guest.size * 100)]))).toBeLessThan(1.4);
    expect(tied(all.filter((p) => p.thing !== 'stroller').map((p) => [p.guest.who, p.thing ?? '']))).toBeLessThan(2);
    // A stroller goes with an adult, and any adult will do.
    expect(tied(all.filter((p) => p.kind === 0 && p.age > 0).map((p) => [p.guest.who, p.thing === 'stroller' ? 1 : 0]))).toBeLessThan(2.2);
  });
  it('has every child beside an adult of its party, and nobody in the same spot', () => {
    let children = 0;
    for (const { people } of parties) people.forEach((p, i) => {
      if (isChild(p.guest.who)) { children++; expect(Math.min(...people.filter((q) => !isChild(q.guest.who)).map((q) => Math.hypot(q.right - p.right, q.ahead - p.ahead)))).toBeLessThan(people.length > 6 ? 1.8 : 1.1); }
      for (const q of people.slice(i + 1)) expect(Math.hypot(q.right - p.right, q.ahead - p.ahead)).toBeGreaterThan(0.45);
    });
    expect(children / all.length).toBeCloseTo(PEOPLE.filter((_, i) => isChild(i)).length / PEOPLE.length, 1);
  });
  it('is the same from the same seed, and somebody else from another', () => {
    const again = folkMaker(7), other = folkMaker(8);
    for (let i = 0; i < 50; i++) expect(again(i, i % 4)).toEqual(parties[i]!.people);
    expect(Array.from({ length: 50 }, (_, i) => other(i, i % 4))).not.toEqual(parties.slice(0, 50).map((p) => p.people));
  });
});

describe('the realistic crowd on the grounds', () => {
  const HOUR = DAY.secondsPerHour, seen: Seen = { x: -10, z: 80, heading: 0.49, across: 90, along: 87, height: 112 };
  const crowds = ((): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' }); day.open(3); for (let h = 0; h < 14; h++) day.goTo(h + 1); return day.crowds; })();
  /** Runs a crowd from an hour to another, ten times a second. */
  const run = (crowd: Crowd, from: number, to: number, each: () => void, step = 0.1): void => { for (let t = from * HOUR; t <= to * HOUR; t += step) { crowd.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen); each(); } };
  const start = (seed = 1, most = 6000): Crowd => new Crowd(walks, most, seed, () => folkMaker(seed));

  it('has who somebody is know nothing of where they are, what they do or how they do it', () => {
    const zone: [number, string][] = [], act: [number, string][] = [], place: [number, string][] = [];
    // Children walk with adults, so an adult can be alone and a child cannot. That is the one thing that may show, so adults and children are looked at apart.
    for (let seed = 1; seed <= 6; seed++) {
      const crowd = start(seed, 10000);
      crowd.advance(4, crowds.slice(0, 4), null);
      for (const p of crowd.parties) for (const q of p.people as Folk[]) { if (isChild(q.guest.who)) continue; zone.push([q.guest.who, `${p.zone}`]); act.push([q.guest.who, p.doing === 'stay' ? p.busy : p.doing]); place.push([q.guest.who, p.place?.kind ?? 'none']); }
    }
    for (const pairs of [zone, act, place]) { expect(pairs.length).toBeGreaterThan(20000); expect(tied(pairs)).toBeLessThan(1.5); }
    const everyone = start(3, 10000);
    everyone.advance(4, crowds.slice(0, 4), null);
    // How many are children follows the hour, and is higher in the two zones with places for them.
    const young = childShare(4), kids = (test: (p: Crowd['parties'][number]) => boolean): number => { const list = everyone.parties.filter(test).flatMap((p) => p.people as Folk[]); return list.filter((p) => isChild(p.guest.who)).length / list.length; };
    for (const z of [1, 2, 4, 5]) expect(Math.abs(kids((p) => p.zone === z) - young), `zone ${z}`).toBeLessThan(0.05);
    for (const z of [0, 3]) { expect(kids((p) => p.zone === z), `zone ${z}`).toBeGreaterThan(young - 0.02); expect(kids((p) => p.zone === z), `zone ${z}`).toBeLessThan(young * SET.young.area); }
  }, 30_000);
  it('keeps every child in reach of an adult of its party', () => {
    const crowd = start();
    let children = 0, far = 0, most = 0;
    run(crowd, 3, 3.25, () => {
      const { pose, move, count } = crowd.show(seen), at = new Map<number, number>();
      for (let i = 0; i < count; i++) at.set(move[i * 4 + 3]!, i);
      for (const p of crowd.parties) p.folk.forEach((f, k) => {
        const i = at.get(f), adults = p.folk.flatMap((g, m) => ((p.people[m] as Folk).age > 0 && at.has(g) ? [at.get(g)!] : []));
        if (i === undefined || (p.people[k] as Folk).age > 0 || !adults.length) return;
        const d = Math.min(...adults.map((j) => Math.hypot(pose[i * 4]! - pose[j * 4]!, pose[i * 4 + 1]! - pose[j * 4 + 1]!)));
        children++; most = Math.max(most, d); if (d > 2.7) far++;
      });
    });
    expect(children).toBeGreaterThan(5000);
    expect(far / children).toBeLessThan(0.002);
    expect(most).toBeLessThan(6);
  }, 60_000);
  it('tells how fast each figure really goes, and what it does', () => {
    const crowd = start(), last = new Map<number, [number, number]>(), acts = new Set<number>();
    let checked = 0;
    crowd.advance(3, crowds.slice(0, 3), seen); crowd.show(seen);
    run(crowd, 3 + 0.1 / HOUR, 3.2, () => {
      const { pose, move, speed, act, count } = crowd.show(seen), now = new Map<number, [number, number]>();
      for (let i = 0; i < count; i++) {
        const f = move[i * 4 + 3]!, x = pose[i * 4]!, z = pose[i * 4 + 1]!, was = last.get(f);
        now.set(f, [x, z]); acts.add(act[i]!);
        if (act[i] === ACTS.indexOf('walk') && was && checked++ > -1) { const gone = Math.hypot(x - was[0], z - was[1]) / 0.1; if (gone < 4) expect(Math.abs(speed[i]! - gone)).toBeLessThan(0.02); } else if (act[i] !== ACTS.indexOf('walk')) expect(speed[i]).toBe(0);
      }
      last.clear(); for (const [k, v] of now) last.set(k, v);
    });
    expect(checked).toBeGreaterThan(5000);
    expect(acts.size).toBeGreaterThan(4);
  }, 60_000);
  it('gives the same crowd from the same seed', () => {
    const day = (): (number | undefined)[] => { const crowd = start(5, 1500); run(crowd, 2, 2.3, () => crowd.show(seen), 0.5); const { pose, act, count } = crowd.figures; return [count, ...pose.slice(0, count * 4), ...act.slice(0, count), ...crowd.who.map((p) => (p as Folk | null)?.number)]; };
    expect(day()).toEqual(day());
  }, 30_000);
  it('comes to the fence of the cattle yards and stands there', () => {
    const crowd = start();
    let at = 0, times = 0;
    run(crowd, 2, 5, () => { times++; for (const p of crowd.parties) if (p.doing === 'stay' && p.place?.id.includes('-yard-')) at += p.folk.length; }, 1);
    expect(at / times).toBeGreaterThan(6);
  }, 60_000);
});

describe('the switch', () => {
  it('starts with realistic guests unless the address asks for the others', () => { expect(['', '?guests=code', '?guests=realistic', '?guests=x&day=4'].map((q) => guestSetting(q))).toEqual(['realistic', 'code', 'realistic', 'realistic']); });
});
