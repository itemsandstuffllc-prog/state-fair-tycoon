import { describe, expect, it } from 'vitest';
import { ACTS } from '../../../src/crowd/acts.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker, memberOf } from '../../../src/crowd/folk.ts';
import type { Folk } from '../../../src/crowd/folk.ts';
import { childShare } from '../../../src/crowd/kids.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { actOn, endOf, nextAct, performerOf } from '../../../src/crowd/performers.ts';
import { keepOut, runsInto } from '../../../src/crowd/round.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { easeFor } from '../../../src/crowd/spacing.ts';
import type { Ease, Mover } from '../../../src/crowd/spacing.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { guestOf } from '../../../src/people/guests.ts';
import { PEOPLE, isChild } from '../../../src/people/library.ts';
import { CROWD as SET } from '../../../src/people/settings.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { map, spotAt, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, GAP = CROWD.places.gap, seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: height / 2 / Math.sin(0.698), height });
const crowdsOf = (start: Settings['start'], order?: (d: DayController) => void): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start }); day.open(3); order?.(day); for (let h = 0; h < 14; h++) day.goTo(h + 1); return day.crowds; };
const saturday = crowdsOf('today'), evening = crowdsOf('rundown');
const start = (seed = 1, most: number = CROWD.levels.high): Crowd => new Crowd(walks, most, seed, () => folkMaker(seed));
/** Runs a crowd from an hour to another while the camera looks, or while nobody does. */
const run = (crowd: Crowd, crowds: readonly HourCrowd[], from: number, to: number, seen: Seen | null, each: (hour: number) => void, step = 0.1): void => { for (let t = from * HOUR; t <= to * HOUR; t += step) { crowd.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen); if (seen) crowd.show(seen); each(t / HOUR); } };
type Inner = { queues: Map<number, { line: Party[] }>; ahead: Int32Array; lined: Uint8Array; own: Uint8Array };
const side = (a: Point, b: Point, p: Point): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
/** True when a step goes between two neighbours. */
const between = (a: Point, b: Point, c: Point, d: Point): boolean => side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0;
/** Where each figure of the last picture is. */
const spots = (crowd: Crowd): Map<number, Point> => { const { pose, move, count } = crowd.figures; return new Map(Array.from({ length: count }, (_, i) => [move[i * 4 + 3]!, [pose[i * 4]!, pose[i * 4 + 1]!] as const])); };

describe('nobody walks through a line', () => {
  /** A line with a bend, and another whose tail comes close to its own. */
  const bent: Point[] = [...Array.from({ length: 6 }, (_, i): Point => [0, i * GAP]), ...Array.from({ length: 6 }, (_, i): Point => [(i + 1) * GAP, 5 * GAP])], other: Point[] = Array.from({ length: 7 }, (_, i): Point => [6 * GAP + 0.8 + i * GAP, 5 * GAP + 0.4]);
  const pairs = [bent, other].flatMap((row) => row.slice(1).flatMap((p, i) => [...row[i]!, ...p])), many = pairs.length / 4;
  it('at a bend, at its tail and between two lines: whoever makes straight for the other side is kept out', () => {
    let stopped = 0, through = 0, near = 0;
    for (let k = 0; k < 360; k += 3) {
      const a = (k * Math.PI) / 180, middle: Point = [3, 3];
      for (const off of [-3, -1, 0, 1, 3]) {
        let at: Point = [middle[0] + Math.sin(a) * 12 + Math.cos(a) * off, middle[1] + Math.cos(a) * 12 - Math.sin(a) * off];
        for (let t = 0; t < 260; t++) {
          const to: Point = [at[0] - Math.sin(a) * 0.12, at[1] - Math.cos(a) * 0.12], kept = keepOut(at, to, pairs, many, CROWD.walk.clear);
          if (kept) stopped++;
          const next = kept ?? to;
          for (let i = 0; i < many; i++) if (between(at, next, [pairs[i * 4]!, pairs[i * 4 + 1]!], [pairs[i * 4 + 2]!, pairs[i * 4 + 3]!])) through++;
          if (runsInto(next, next, [bent, other], CROWD.walk.clear * 0.6)) near++;
          at = next;
        }
      }
    }
    expect(stopped).toBeGreaterThan(1000); expect(through).toBe(0); expect(near).toBe(0);
  });
  it('lets a step go that is clear, and somebody who stands close get away', () => {
    expect(keepOut([-3, 1], [-2.9, 1], pairs, many, 0.32)).toBeNull();
    const out = keepOut([-0.1, 1], [-0.25, 1], pairs, many, 0.32);
    expect(out === null || out[0] <= -0.1).toBe(true);
  });
  it('on the food street at noon and at the midway in the evening', () => {
    for (const [crowds, from, seen] of [[saturday, 3.4, seenAt(...spotAt(-60, 170), 150)], [evening, 10.3, seenAt(...spotAt(320, 60), 150)]] as const) {
      const crowd = start(), inner = crowd as unknown as Inner;
      let old = new Map<number, Point>(), through = 0, steps = 0, waiting = 0;
      run(crowd, crowds, from, from + 0.6, seen, () => {
        const now = spots(crowd), lines: { a: Point; b: Point; p: Party; q: Party }[] = [], party = new Map<number, Party>();
        for (const p of crowd.parties) for (const f of p.folk) party.set(f, p);
        for (const q of inner.queues.values()) for (const p of q.line) for (const f of p.folk) { const o = inner.ahead[f]!, a = now.get(f), b = o >= 0 ? now.get(o) : undefined; if (a && b && inner.lined[f] === 2 && inner.lined[o] === 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2) lines.push({ a, b, p, q: party.get(o)! }); }
        waiting += lines.length;
        for (const [f, b] of now) { const a = old.get(f), p = party.get(f)!; if (!a || inner.lined[f] === 2) continue; steps++; for (const l of lines) if (Math.abs(l.a[0] - b[0]) < 1.5 && Math.abs(l.a[1] - b[1]) < 1.5 && !(l.p === p && l.q === p) && between(a, b, l.a, l.b)) through++; }
        old = now;
      });
      expect(waiting).toBeGreaterThan(1000); expect(steps).toBeGreaterThan(50_000); expect(through).toBe(0);
    }
  }, 90_000);
});

describe('passers-by keep their spacing', () => {
  const at = (x: number, z: number, turn: number, pace: number, id: number): Mover => ({ x, z, s: Math.sin(turn), c: Math.cos(turn), pace, half: 0.6, back: 0, id }), does = (me: Mover, ...others: Mover[]): Ease => { const out: Ease = { side: 0, keep: 1 }; for (const o of others) easeFor(me, o, out); return out; };
  it('pass somebody slower on the free side, or slow down behind them', () => {
    // Going toward +z, the right hand is toward -x.
    expect(does(at(0, 0, 0, 1.4, 1), at(-0.5, 3, 0, 0.8, 2)).side).toBeLessThan(0);
    expect(does(at(0, 0, 0, 1.4, 1), at(0.5, 3, 0, 0.8, 2)).side).toBeGreaterThan(0);
    const close = does(at(0, 0, 0, 1.4, 1), at(0.1, 1.6, 0, 0.8, 2));
    expect(close.keep).toBeLessThan(0.7); expect(close.keep).toBeGreaterThan(0);
    expect(does(at(0, 0, 0, 1.4, 1), at(0.1, 1.6, 0, 0.8, 2)).keep * 1.4).toBeLessThanOrEqual(0.8 + 1e-9);
  });
  it('go to the right of whoever comes toward them, and mind nobody who is far off or behind', () => {
    expect(does(at(0, 0, 0, 1.2, 1), at(0, 3, Math.PI, 1.2, 2)).side).toBeGreaterThan(0); expect(does(at(0, 3, Math.PI, 1.2, 2), at(0, 0, 0, 1.2, 1)).side).toBeGreaterThan(0);
    expect(does(at(0, 0, 0, 1.2, 1), at(0, 9, 0, 0.5, 2), at(0, -2, 0, 1.4, 3), at(4, 1, 0, 1, 4))).toEqual({ side: 0, keep: 1 });
  });
  it('have one of two give way where their ways cross, and never both', () => {
    const a = at(0, 0, 0, 1.2, 1), b = at(0.3, 1.2, Math.PI / 2, 1.2, 2), one = does(a, b), two = does(b, a);
    expect([one.keep, two.keep].filter((k) => k < 1).length).toBeLessThanOrEqual(1);
  });
  /** The most walkers in one knot, for each time looked: people of more than one party, none in a line, each within a metre of another. */
  const knots = (seed: number, crowds: readonly HourCrowd[], from: number, seen: Seen): number[] => {
    // With 6,000 people, which these numbers are for. What High draws now is looked at in many.test.ts, since a chain of people within a metre of the next grows with every one more on the same ground.
    const crowd = start(seed, 6000), inner = crowd as unknown as Inner, out: number[] = [];
    let n = 0;
    run(crowd, crowds, from, from + 0.6, seen, () => {
      if (++n % 40 || n < 200) return;
      const now = spots(crowd), list = crowd.parties.flatMap((p) => (p.doing === 'walk' ? p.folk.flatMap((f) => (now.has(f) && !inner.lined[f] ? [{ at: now.get(f)!, p }] : [])) : [])), done = new Set<number>();
      let most = 0;
      list.forEach((_, i) => { if (done.has(i)) return; const all = [i], who = new Set<Party>(); done.add(i); for (let k = 0; k < all.length; k++) { const a = list[all[k]!]!; who.add(a.p); list.forEach((b, j) => { if (!done.has(j) && Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) < 1) { done.add(j); all.push(j); } }); } if (who.size > 1) most = Math.max(most, all.length); });
      out.push(most);
    });
    return out.sort((a, b) => a - b);
  };
  it('do not bunch on the food street or at the midway at a busy hour', () => {
    // Before this was fixed the middle one was 17 to 19 on the street and 10 at the midway, and the largest 29 to 38 and 20. Three crowds of each, since the largest knot of one hangs on a moment.
    const street = [1, 2, 3].map((seed) => knots(seed, saturday, 3.3, seenAt(...spotAt(-10, 80), 150))), midway = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => knots(seed, evening, 10.3, seenAt(...spotAt(320, 60), 150))), mean = (list: number[][], of: (l: number[]) => number): number => list.reduce((n, l) => n + of(l), 0) / list.length, middle = (l: number[]): number => l[l.length >> 1]!, largest = (l: number[]): number => l.at(-1)!;
    expect(mean(street, middle)).toBeLessThanOrEqual(13); expect(mean(street, largest)).toBeLessThanOrEqual(26);
    // On the closer map the same people stand on less than half the ground, and the way in between two stands of the avenue is half as wide. The midway's knots are larger for it: 11 and 18, where the wide map had up to 9 and 16.
    // One knot in one crowd can be four times as large as in the next, so it is the mean of eight crowds: 18 with the ways to the halls, and 29 without.
    // Six lots of the midway's far edge went to the main gate, which makes them a little larger: 12.3 and 19.9, and not 11 and 18.
    expect(mean(midway, middle)).toBeLessThanOrEqual(13); expect(mean(midway, largest)).toBeLessThanOrEqual(21);
  }, 180_000);
  it('go on with their party when it does: nobody stays behind where it stood and talked', () => {
    const crowd = start(), seen = seenAt(...spotAt(-10, 80), 150);
    let far = 0, all = 0;
    run(crowd, saturday, 3.3, 3.8, seen, () => { const now = spots(crowd); for (const p of crowd.parties) if (p.doing === 'walk' && p.t0 < (crowd as unknown as { now: number }).now - 3) { const list = p.folk.flatMap((f) => (now.has(f) ? [now.get(f)!] : [])); for (const a of list) { all++; if (Math.hypot(a[0] - list[0]![0], a[1] - list[0]![1]) > 8 || Math.hypot(a[0] - p.x0, a[1] - p.z0) > Math.hypot(p.x1 - p.x0, p.z1 - p.z0) + 14) far++; } } }, 0.2);
    expect(all).toBeGreaterThan(10_000); expect(far / all).toBeLessThan(0.002);
  }, 60_000);
});

describe('the main gate', () => {
  it('has its files share those who come between half past nine and ten', () => {
    const files = walks.doors.filter((d) => d.kind === 'gate' && d.file), through = files.map(() => 0);
    // A file lets some thirty parties through in this half hour of one crowd, so it takes several to tell the files apart from chance.
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const crowd = start(seed), was = new Map<Party, number>();
      run(crowd, saturday, 0.02, 1, seenAt(...spotAt(-25, -715), 150), (hour) => { for (const p of crowd.parties) { const i = p.place?.kind === 'entry' && p.doing === 'line' ? files.findIndex((d) => walks.places[d.file!.entry] === p.place) : -1, old = was.get(p); if (hour > 0.5 && old !== undefined && old !== i) through[old]! += p.folk.length; if (i >= 0) was.set(p, i); else was.delete(p); } }, 0.2);
    }
    const all = through.reduce((a, b) => a + b, 0), even = 1 / files.length;
    expect(all).toBeGreaterThan(1600);
    for (const n of through) { expect(n / all).toBeGreaterThan(even * 0.65); expect(n / all).toBeLessThan(even * 1.35); }
    // The four files of the middle opening take their half and no more.
    expect(Math.abs(through.slice(2, 6).reduce((a, b) => a + b, 0) / all - 0.5)).toBeLessThan(0.07);
  }, 180_000);
});

describe('the audience of an act', () => {
  const stages = walks.places.flatMap((p, i) => (p.deck ? [{ p, i }] : []));
  it('knows which act comes next, when it begins and when it ends', () => {
    for (const { i } of stages) for (let h = 0.1; h < 13; h += 0.13) {
      const next = nextAct(i, h);
      if (!next) continue;
      expect(next.wait).toBeGreaterThan(0);
      const begins = h + next.wait / HOUR;
      expect(actOn(i, begins + 1e-6)?.number).toBe(next.number); expect(actOn(i, begins - 1e-6)?.number).not.toBe(next.number);
      expect(actOn(i, endOf(i, next.number) - 1e-6)?.number).toBe(next.number); expect(actOn(i, endOf(i, next.number) + 1e-6)?.number).not.toBe(next.number);
    }
  });
  it('is in place when it begins, does not clap before, and leaves little by little', () => {
    const loud = ACTS.indexOf('stage');
    for (const { p: place, i } of stages) for (const most of [CROWD.levels.medium, CROWD.levels.high]) {
      const crowd = start(1, most), inner = crowd as unknown as { x: Float32Array; z: Float32Array; shown: Uint8Array }, acts = new Map<number, { first: number; most: number; soon: number; late: number }>();
      let last = -1, ended = 0;
      run(crowd, saturday, 0.3, 9.5, seenAt(place.deck!.x, place.deck!.z, 60), (hour) => {
        const on = actOn(i, hour), here = crowd.parties.filter((q) => q.place === place && q.doing === 'stay' && !q.rising && (!on || q.show === on.number)).flatMap((q) => q.folk.map((f, k) => ({ f, s: place.slots[q.spots[k]!]! }))).filter(({ f, s }) => inner.shown[f] && Math.hypot(inner.x[f]! - s.x, inner.z[f]! - s.z) < 0.4).length, act = on;
        // Those who are there early for the next act are not counted with the audience of this one.
        if (act) {
          const a = acts.get(act.number) ?? { first: 0, most: 0, soon: 0, late: 0 };
          acts.set(act.number, a); last = act.number; ended = hour;
          // The first minute of the act.
          if (act.since < HOUR / 60) a.first = Math.max(a.first, here);
          a.most = Math.max(a.most, here);
        } else {
          const { figures } = crowd;
          if (acts.has(last)) { const a = acts.get(last)!, minutes = (hour - ended) * 60, left = crowd.parties.reduce((n, q) => n + (q.place === place && q.doing === 'stay' && !q.rising && q.show === last ? q.folk.length : 0), 0); if (minutes < 1.5) a.soon = left; if (minutes < 16) a.late = left; }
          const mine = new Set(crowd.parties.filter((q) => q.place === place).flatMap((q) => q.folk));
          for (let k = 0; k < figures.count; k++) if (figures.act[k] === loud) expect(mine.has(figures.move[k * 4 + 3]!)).toBe(false);
        }
      }, 0.2);
      const list = [...acts].filter(([n]) => endOf(i, n) < 9.2);
      expect(list.length).toBeGreaterThanOrEqual(3);
      for (const [n, a] of list) {
        const name = `${place.id} at ${most}, act ${n}: ${a.first} of ${a.most}`;
        // The small stage in the woods has five or six people, where one party is a third of them.
        if (a.most > 9) expect(a.first / a.most, name).toBeGreaterThanOrEqual(0.7); else expect(a.most - a.first, name).toBeLessThanOrEqual(4);
        if (a.most > 9) { expect(a.soon / a.most, name).toBeGreaterThan(0.6); expect(a.late / a.most, name).toBeLessThan(0.35); }
      }
    }
  }, 240_000);
  it('has nobody in the seat of somebody else', () => {
    const { p: place } = stages.find(({ p }) => p.id === 'clocktower-amphitheater')!, crowd = start(), inner = crowd as unknown as { x: Float32Array; z: Float32Array };
    let pairs = 0;
    run(crowd, saturday, 3.8, 6, seenAt(place.deck!.x, place.deck!.z, 60), () => { const { figures: f } = crowd, sit = Array.from({ length: f.count }, (_, k) => k).filter((k) => f.seat[k]! > 0.4).map((k) => f.move[k * 4 + 3]!); sit.forEach((a, k) => { for (const b of sit.slice(k + 1)) { pairs++; if (Math.hypot(inner.x[a]! - inner.x[b]!, inner.z[a]! - inner.z[b]!) < 0.3) expect.fail('two in one seat'); } }); }, 0.5);
    expect(pairs).toBeGreaterThan(1000);
  }, 60_000);
});

describe('how many of the guests are children', () => {
  const kids = PEOPLE.flatMap((_, i) => (isChild(i) ? [i] : [])), adults = PEOPLE.flatMap((_, i) => (isChild(i) ? [] : [i]));
  it('follows the numbers of the data by the hour, in the places for children and on Kids Day', () => {
    for (const [h, share] of SET.young.hours) { expect(childShare(h! - 9)).toBeCloseTo(share!, 9); expect(childShare(h! - 9, true)).toBeCloseTo(Math.min(SET.young.most, share! * SET.young.area), 9); expect(childShare(h! - 9, false, true)).toBeCloseTo(share! * SET.young.kidsDay, 9); }
    for (let h = 0; h < 14; h += 0.1) { expect(childShare(h + 0.1)).toBeLessThanOrEqual(childShare(h) + 1e-9); expect(childShare(h, true, true)).toBeLessThanOrEqual(SET.young.most); }
  });
  it('knows the day whose card is Kids Day', () => {
    const with0 = crowdsOf('today', (d) => { const { policy } = (d as unknown as { state: { inputs: { policy: { calendar: (string | null)[] } } } }).state.inputs; policy.calendar[3] = 'kids'; });
    expect(saturday.some((c) => c.kidsDay)).toBe(saturday.every((c) => c.kidsDay)); expect(with0.every((c) => c.kidsDay)).toBe(true);
  });
  it('finds the ground for children on the map', () => {
    const { buildings, attractions } = SET.young.map;
    for (const id of buildings) expect(map.buildings.some((b) => b.id === id), id).toBe(true);
    for (const id of attractions) expect(map.attractions.some((a) => a.id === id), id).toBe(true);
    expect(walks.young.ids).toEqual(expect.arrayContaining([...buildings, ...attractions])); expect(walks.young.ids.length).toBeGreaterThan(buildings.length + attractions.length);
    const small = walks.places.filter((p) => p.kind === 'ride' && p.sort === 2);
    expect(small.length).toBeGreaterThan(3); expect(small.every((p) => p.kids)).toBe(true); expect(walks.places.filter((p) => p.kind === 'ride' && p.sort === 0).some((p) => p.kids)).toBe(false);
  });
  it('gives each party its share, an adult, and even draws within the children and within the adults', () => {
    for (const young of [0.07, 0.13, 0.28, 0.5]) {
      const make = folkMaker(7), all = Array.from({ length: 16000 }, (_, i) => make(i, i % 4, young) as Folk[]);
      for (const p of all) expect(p.some((q) => !isChild(q.guest.who))).toBe(true);
      const people = all.flat(), few = people.filter((p) => isChild(p.guest.who));
      expect(Math.abs(few.length / people.length - young)).toBeLessThan(0.025);
      for (const who of kids) expect(Math.abs((few.filter((p) => p.guest.who === who).length * kids.length) / few.length - 1)).toBeLessThan(0.12);
      const grown = people.filter((p) => !isChild(p.guest.who));
      for (const who of adults) expect(Math.abs((grown.filter((p) => p.guest.who === who).length * adults.length) / grown.length - 1)).toBeLessThan(0.14);
      // The clothes, the size and the number say nothing about who it is.
      for (const p of people.slice(0, 200)) expect({ ...p.guest, who: 0 }).toEqual({ ...guestOf(7, p.number), who: 0 });
    }
    expect(memberOf(7, 5, 0.3)).toEqual(memberOf(7, 5, 0.3)); expect(isChild(memberOf(7, 5, 1).who)).toBe(true); expect(isChild(memberOf(7, 5, 0).who)).toBe(false);
  }, 60_000);
  it('is what is to be seen through a Saturday, in the places for children and elsewhere, with every person as likely as any other', () => {
    const hours = Array.from({ length: 14 }, () => ({ rest: [0, 0], area: [0, 0], want: 0, n: 0 })), counts = new Map<string, number>(), seenWho = new Map<number, Folk>();
    for (const seed of [1, 2, 3]) {
      const crowd = start(seed, CROWD.levels.high), known = new Set<string>();
      seenWho.clear();
      run(crowd, saturday, 0.3, 13.9, null, (hour) => {
        const h = hours[Math.floor(hour)]!, late = hour > 7 ? 'late' : 'early';
        h.want += childShare(hour); h.n++;
        for (const p of crowd.parties) {
          if (p.zone < 0 || p.leaving) continue;
          const area = p.place ? p.place.kids === true : walks.kidKnots.has(p.knot), t = area ? h.area : h.rest;
          t[0]! += p.children; t[1]! += p.folk.length;
          // Everybody counts once for each half of the day and each kind of place.
          for (const q of p.people as Folk[]) { const key = `${late} ${area ? 'area' : 'rest'}`, once = `${key} ${q.number}`; if (known.has(once)) continue; known.add(once); counts.set(`${key} ${q.guest.who}`, (counts.get(`${key} ${q.guest.who}`) ?? 0) + 1); }
        }
        // Nobody becomes anybody else while they are here.
        crowd.who.forEach((who) => { const f = who as Folk | null; if (!f) return; const was = seenWho.get(f.number); if (was) expect(was).toBe(f); else seenWho.set(f.number, f); });
      }, 6);
    }
    hours.forEach((h, k) => {
      const want = h.want / h.n, area = Math.min(SET.young.most, want * SET.young.area), name = `${k + 9} o'clock`;
      expect(Math.abs(h.rest[0]! / h.rest[1]! - want), name).toBeLessThan(0.03);
      expect(Math.abs(h.area[0]! / h.area[1]! - area), name).toBeLessThan(0.08);
      // Late in the evening more grown-ups walk past the children's rides, since the ways to the halls beside them are paved.
      expect(h.area[0]! / h.area[1]!, name).toBeGreaterThan((h.rest[0]! / h.rest[1]!) * (k + 9 < 21 ? 1.25 : 1.1));
    });
    for (const time of ['early', 'late']) for (const kind of ['area', 'rest']) for (const group of [kids, adults]) {
      const n = group.map((who) => counts.get(`${time} ${kind} ${who}`) ?? 0), mean = n.reduce((a, b) => a + b, 0) / n.length, free = n.length - 1;
      // Even within what chance gives. People of one party come together, which makes the counts a little less even.
      expect(n.reduce((s, c) => s + (c - mean) ** 2 / mean, 0) / free, `${time} ${kind} ${group.length}`).toBeLessThan(group.length < 5 ? 4.5 : 2.2);
    }
  }, 120_000);
  it('never touches the performers, who are adults', () => { for (let i = 0; i < 4000; i++) expect(isChild(performerOf(7, i).who)).toBe(false); });
});
