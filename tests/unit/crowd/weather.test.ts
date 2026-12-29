import { describe, expect, it } from 'vitest';
import { TUNABLES } from '@sim/tunables.ts';
import { BROLLIES, brollyFor } from '../../../src/crowd/brolly.ts';
import { coversOf, dryInto } from '../../../src/crowd/cover.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import type { Folk } from '../../../src/crowd/folk.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { PEOPLE, isChild } from '../../../src/people/library.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, nearestThing, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: (height / 2) / Math.sin(0.698), height });

/** A real day. Seed 10 of today's fair is hot on days 1, 2 and 5, has a storm from 14:00 to 19:00 on day 7 and rain on day 6. */
function crowdsOf(d: number, start: 'today' | 'rundown' = 'today'): HourCrowd[] { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 10, start }); day.open(d - 1); day.goTo(14); return day.crowds; }
const hot = crowdsOf(1), rain = crowdsOf(6), storm = crowdsOf(7), STORM = storm.findIndex((c) => c.storm);
function run(crowd: Crowd, crowds: readonly HourCrowd[], from: number, to: number, seen: Seen | null, each?: () => void, step = 0.5): void { for (let t = from * HOUR; t <= to * HOUR + 1e-9; t += step) { const hour = t / HOUR; crowd.advance(hour, crowds.slice(0, Math.ceil(hour)), seen); each?.(); } }
const folk = (list: readonly Party[]): number => sum(list.map((p) => p.folk.length));
/** The same hours with nothing overhead: the same people in the same zones, who do not know that it is hot. */
const mild = (crowds: readonly HourCrowd[]): HourCrowd[] => crowds.map((c) => ({ ...c, sky: null, resting: c.resting.map(() => 0) }));

describe('the places to wait out of the weather', () => {
  const covers = walks.places.filter((p) => p.kind === 'cover');
  it('are in every outdoor zone, under a roof or under a tree', () => {
    for (const z of [0, 1, 2, 3]) expect(sum(covers.filter((p) => p.zone === z && p.dry).map((p) => p.slots.length)), `zone ${z}`).toBeGreaterThan(40);
    expect(covers.some((p) => !p.dry)).toBe(true);
    // The umbrella on the plaza is drawn smaller now, and its seats stand outside it. So no place to rest is dry any more: whoever sits there goes under a roof when it rains.
    expect(walks.places.some((p) => p.kind === 'shade' && p.dry)).toBe(false);
  });
  it('stand on ground that the roof over them keeps dry, and in nothing solid', () => {
    const dry = coversOf(map).flatMap((c) => (c.dry ? [c.dry] : []));
    for (const p of covers) for (const s of p.slots) {
      if (p.dry) expect(dry.some((ring) => inside([s.x, s.z], ring)), `${p.id} ${s.x.toFixed(1)},${s.z.toFixed(1)}`).toBe(true);
      expect(nearestThing(s.x, s.z).far, p.id).toBeGreaterThan(0.15);
    }
  });
  it('can all be reached, and nobody strolls to one', () => {
    for (const p of covers.filter((_, i) => i % 40 === 0)) expect(Number.isFinite(walks.farTo(p.knot)[0]!)).toBe(true);
    expect(covers.every((p) => p.knot >= walks.own)).toBe(true);
  });
  it('change no way that people take on a dry day: no way between other knots leads through one', () => {
    for (let goal = 0; goal < walks.own; goal += 97) { const way = walks.wayTo(goal); for (let k = 0; k < walks.own; k++) expect(way[k]!).toBeLessThan(walks.own); }
    for (let k = walks.own; k < walks.knots.length; k++) { expect(walks.links[k]).toHaveLength(1); expect(walks.links[k]![0]!.to).toBeLessThan(walks.own); }
  });
  it('are written into the picture of the ground as dry, softly at their edges', () => {
    const bytes = new Uint8Array(10 * 10 * 4).fill(255);
    dryInto(bytes, [[[-4, -4], [3, -4], [3, 4], [-4, 4]]], { width: 20, height: 20 }, 10, 10);
    const at = (x: number, z: number): number => bytes[(z * 10 + x) * 4 + 3]!;
    expect(at(4, 4)).toBe(0); expect(at(0, 0)).toBe(255); expect(at(6, 4)).toBeGreaterThan(100); expect(at(6, 4)).toBeLessThan(155);
    expect(bytes[(4 * 10 + 4) * 4]).toBe(255);
  });
});

describe('guests on a hot day', () => {
  /** Of those who only wait in the outdoor zones, the share in shade, and everybody by zone, over most of an hour. */
  const look = (crowds: readonly HourCrowd[]): { shaded: number; open: number; zones: number[] } => { const crowd = new Crowd(walks, 6000, 1); let on = 0, off = 0; const zones = Array<number>(6).fill(0); run(crowd, crowds, 4, 4.9, null, () => { if (crowd.hourNow < 4.3) return; const idle = crowd.parties.filter((p) => p.zone >= 0 && p.zone < 4 && crowd.waitsAbout(p)); const s = folk(idle.filter((p) => p.place?.kind === 'shade' || p.place?.kind === 'cover')); on += s; off += folk(idle) - s; crowd.have.forEach((row, z) => { zones[z]! += sum(row); }); }, 1); return { shaded: on / (on + off), open: off, zones }; };
  it('rest in the shade more than on a normal day, and fewer stand in the sun, while every zone keeps its number', () => {
    // The simulation works out how many rest in the shade at the run-down fair, and not at today's.
    const old = crowdsOf(1, 'rundown');
    expect(sum(old[4]!.resting)).toBeGreaterThan(0);
    for (const crowds of [hot, old]) {
      const a = look(crowds), b = look(mild(crowds));
      expect(a.shaded).toBeGreaterThan(b.shaded * 1.3);
      expect(a.open).toBeLessThan(b.open * 0.85);
      a.zones.forEach((n, z) => expect(Math.abs(n - b.zones[z]!) / b.zones[z]!, `zone ${z}`).toBeLessThan(0.05));
    }
  }, 60_000);
  it('do not go under cover beyond what the simulation says, nor on a normal day', () => {
    const crowd = new Crowd(walks, 6000, 1);
    run(crowd, mild(hot), 4, 4.8, null);
    expect(crowd.parties.some((p) => p.place?.kind === 'cover')).toBe(false);
  }, 30_000);
});

describe('guests in the rain', () => {
  const bad = (crowd: Crowd): string[] => crowd.parties.filter((p) => p.zone >= 0 && crowd.waitsAbout(p) && !crowd.sheltered(p) && crowd.coverFor(p) >= 0).map((p) => `${p.busy} at ${p.x1.toFixed(0)},${p.z1.toFixed(0)}`);
  it('do not wait in the open while there is room under cover within reach', () => {
    for (const [name, crowds, from, seen] of [['rain', rain, 4.2, null], ['rain in sight', rain, 4.2, seenAt(-10, 80, 112)], ['storm', storm, STORM + 0.1, seenAt(0, 0, 1900)]] as const) {
      const crowd = new Crowd(walks, 4000, 1);
      let under = 0, looked = 0;
      run(crowd, crowds, from, from + 0.7, seen, () => { looked++; under += folk(crowd.parties.filter((p) => crowd.waitsAbout(p) && crowd.sheltered(p))); if (looked % 9 === 0) expect(bad(crowd), name).toEqual([]); }, 0.6);
      expect(under / looked, name).toBeGreaterThan(20);
    }
  }, 60_000);
  it('leave the hourly numbers of every zone as the simulation has them', () => {
    const wet = new Crowd(walks, 4000, 1), dry = new Crowd(walks, 4000, 1);
    run(wet, rain, 4, 5.9, null); run(dry, mild(rain), 4, 5.9, null);
    expect(wet.wanted).toEqual(dry.wanted);
    wet.have.forEach((row, z) => expect(Math.abs(sum(row) - sum(wet.wanted.zones[z]!)), `zone ${z}`).toBeLessThan(Math.max(12, sum(wet.wanted.zones[z]!) * 0.12)));
  }, 60_000);
  it('stand in shorter lines at the rides and the drinks, by as much as the simulation says fewer want them', () => {
    /** How long the lines at a kind of place are meant to be, all together. */
    const meant = (crowds: readonly HourCrowd[], kind: string, sort: number): number => { const crowd = new Crowd(walks, 3000, 1); run(crowd, crowds, 4, 4.5, null); return sum([...(crowd as unknown as { queues: Map<number, { place: { kind: string; sort: number }; most: number }> }).queues.values()].filter((q) => q.place.kind === kind && q.place.sort === sort).map((q) => q.most)); };
    const { rideMood, foodMood } = TUNABLES.weather;
    expect(rain[4]!.waits.rides[0]).toBe(0);
    expect(meant(rain, 'ride', 0) / meant(mild(rain), 'ride', 0)).toBeCloseTo(rideMood.rain, 5);
    expect(meant(rain, 'stand', 0) / meant(mild(rain), 'stand', 0)).toBeCloseTo(foodMood.rain[0], 5);
    expect(meant(hot, 'stand', 0)).toBeGreaterThan(meant(mild(hot), 'stand', 0));
  }, 60_000);
  it('hold up umbrellas only in the rain and only in the open', () => {
    const seen = seenAt(-10, 80, 60), up = (crowds: readonly HourCrowd[], from: number): number => { const crowd = new Crowd(walks, 6000, 1); run(crowd, crowds, from, from + 0.3, seen); const f = crowd.show(seen); return [...f.brolly.subarray(0, f.count)].filter((b) => b > 0).length / f.count; };
    expect(up(hot, 4.2)).toBe(0);
    expect(up(rain, 4.2)).toBeGreaterThan(CROWD.cover.umbrella.share * 0.5);
    expect(up(rain, 4.2)).toBeLessThan(CROWD.cover.umbrella.share * 1.25);
  }, 60_000);
});

describe('who does what in the weather', () => {
  it('has nothing to do with who a guest is: an umbrella and its colour come from a draw of their own', () => {
    const make = folkMaker(3), all = PEOPLE.map(() => 0), with_ = PEOPLE.map(() => 0), colors = BROLLIES.map(() => 0);
    for (let party = 0; party < 40_000; party++) make(party, party % 4).forEach((p, m) => { const { who } = (p as Folk).guest, b = brollyFor(3, party, m); all[who]!++; if (b) { with_[who]!++; colors[b - 1]!++; } });
    const { share } = CROWD.cover.umbrella;
    PEOPLE.forEach((_, who) => { const sd = Math.sqrt((share * (1 - share)) / all[who]!); expect(Math.abs(with_[who]! / all[who]! - share), `person ${who}`).toBeLessThan(4.5 * sd); });
    for (const n of colors) expect(n / sum(colors)).toBeCloseTo(1 / BROLLIES.length, 2);
  });
  it('sends every person of the set under cover as often as any other', () => {
    // Children come with adults and keep to their own places, so the children are weighed against each other, and the adults against each other.
    const under = PEOPLE.map(() => 0), out = PEOPLE.map(() => 0);
    for (let seed = 1; seed <= 4; seed++) {
      const crowd = new Crowd(walks, 6000, seed, () => folkMaker(seed)), met = new Set<string>();
      // Each party counts once for each thing it does.
      run(crowd, rain, 3.2, 6, null, () => { for (const p of crowd.parties) { if (p.zone < 0 || p.zone > 3 || !crowd.waitsAbout(p)) continue; const on = crowd.sheltered(p), key = `${p.id}${on}`; if (met.has(key)) continue; met.add(key); for (const q of p.people) (on ? under : out)[(q as Folk).guest.who]!++; } }, 2);
    }
    for (const kids of [true, false]) {
      const list = PEOPLE.flatMap((_, who) => (isChild(who) === kids ? [who] : [])), share = sum(list.map((w) => under[w]!)) / sum(list.map((w) => under[w]! + out[w]!));
      expect(share).toBeGreaterThan(0.2);
      // Those of one party do the same, which makes the counts less even than single draws.
      for (const w of list) { const n = under[w]! + out[w]!; expect(Math.abs(under[w]! / n - share), `person ${w} of ${n}`).toBeLessThan(5 * Math.sqrt((share * (1 - share)) / n)); }
    }
  }, 120_000);
  it('is the same for the same seed', () => {
    const run_ = (): string => { const crowd = new Crowd(walks, 2000, 5); run(crowd, rain, 4, 4.6, null); return JSON.stringify(crowd.parties.map((p) => [p.id, p.doing, p.place?.id, +p.x1.toFixed(3)])); };
    expect(run_()).toBe(run_());
  }, 30_000);
});
