import { describe, expect, it } from 'vitest';
import { ACTS, clipsOf, performClips } from '../../../src/crowd/acts.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import { benchesOf } from '../../../src/crowd/ground.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { MOST, actOn, castAt, performerOf } from '../../../src/crowd/performers.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { gateFiles } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { CLIP_NAMES, PEOPLE, isChild } from '../../../src/people/library.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, GAP = CROWD.places.gap, seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: height / 2 / Math.sin(0.698), height });
const crowds = ((): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' }); day.open(3); for (let h = 0; h < 14; h++) day.goTo(h + 1); return day.crowds; })();
const start = (seed = 1, most: number = CROWD.levels.high): Crowd => new Crowd(walks, most, seed, () => folkMaker(seed));
/** Runs a crowd from an hour to another while the camera looks, and shows every picture. */
const run = (crowd: Crowd, from: number, to: number, seen: Seen, each: (hour: number) => void, step = 0.1): void => { for (let t = from * HOUR; t <= to * HOUR; t += step) { crowd.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen); crowd.show(seen); each(t / HOUR); } };
/** Where each figure of the last picture is, by its number. */
const spots = (crowd: Crowd): Map<number, { x: number; z: number; speed: number; act: number; seat: number }> => { const { pose, move, speed, act, seat, count } = crowd.figures; return new Map(Array.from({ length: count }, (_, i) => [move[i * 4 + 3]!, { x: pose[i * 4]!, z: pose[i * 4 + 1]!, speed: speed[i]!, act: act[i]!, seat: seat[i]! }])); };
type Inner = { queues: Map<number, { line: Party[] }>; spot: Float32Array; goes: Float32Array; lined: Uint8Array; closeUp(q: unknown): void; now: number };

describe('a line', () => {
  const seen = seenAt(230, 70, 120), step = CROWD.line.step;
  it('keeps everybody a place apart, in order, and never faster than a walk', () => {
    const crowd = start(), inner = crowd as unknown as Inner;
    let pairs = 0, steps = 0, fast = 0;
    run(crowd, 9.9, 10.3, seen, () => {
      const at = spots(crowd);
      for (const [i, q] of inner.queues) {
        const folk = q.line.flatMap((p) => p.row).filter((f) => at.has(f) && inner.lined[f] === 2);
        folk.slice(1).forEach((f, k) => {
          const a = folk[k]!, p = at.get(a)!, r = at.get(f)!;
          pairs++;
          expect(inner.spot[f]! - inner.spot[a]!, walks.places[i]!.id).toBeGreaterThan(1 - 1e-3);
          // Round a bend the straight way is a little shorter than the way along the line.
          expect(Math.hypot(p.x - r.x, p.z - r.z), walks.places[i]!.id).toBeGreaterThan(GAP * 0.6);
        });
        for (const f of folk) { const s = at.get(f)!.speed; if (s > 0) steps++; fast = Math.max(fast, s); }
      }
    });
    expect(pairs).toBeGreaterThan(5000); expect(steps).toBeGreaterThan(300);
    expect(fast).toBeLessThan(CROWD.line.gate.pace + 0.05);
  }, 60_000);
  it('moves up one after another when its head leaves, and is a party shorter within a bounded time', () => {
    const crowd = start(), inner = crowd as unknown as Inner;
    let checked = 0;
    let q: { line: Party[] } | undefined;
    run(crowd, 9.9, 10.6, seen, () => { if (q) return; q = [...inner.queues.entries()].filter(([i]) => ['ride', 'stand'].includes(walks.places[i]!.kind)).map(([, v]) => v).find((v) => { const at = spots(crowd), folk = v.line.flatMap((p) => p.row); return v.line.length > 2 && folk.length > 6 && folk.every((f) => at.has(f) && inner.lined[f] === 2 && inner.spot[f] === inner.goes[f]); }); if (q) (q as unknown as { next: number }).next = Infinity; });
    expect(q).toBeDefined();
    if (!q) return;
    const line = q.line.shift()!, rest = q.line.flatMap((p) => p.row), was = rest.map((f) => inner.spot[f]!), began = rest.map(() => Infinity), most = rest.length * step.wait[1]! + (line.folk.length * GAP) / Math.min(step.pace, 0.8) + 1;
    inner.closeUp(q);
    let t = 10.6 * HOUR, done = Infinity;
    for (let s = 0; s < most; s += 0.05) { t += 0.05; crowd.advance(t / HOUR, crowds.slice(0, 11), seen); crowd.show(seen); rest.forEach((f, k) => { if (inner.spot[f]! < was[k]! - 1e-4) began[k] = Math.min(began[k]!, s); }); if (rest.every((f, k) => Math.abs(inner.spot[f]! - (was[k]! - line.folk.length)) < 1e-3)) done = Math.min(done, s); }
    began.slice(1).forEach((b, k) => { checked++; expect(b).toBeGreaterThanOrEqual(began[k]!); });
    // They do not all set off at once.
    expect(began.at(-1)! - began[0]!).toBeGreaterThan(rest.length * step.wait[0]! * 0.6);
    expect(checked).toBeGreaterThan(1); expect(done).toBeLessThan(most);
  }, 60_000);
  it('has a party stand together', () => { const crowd = start(); run(crowd, 9.9, 10, seen, () => { const inner = crowd as unknown as Inner; for (const q of inner.queues.values()) for (const p of q.line) p.row.slice(1).forEach((f, k) => expect(inner.goes[f]! - inner.goes[p.row[k]!]!).toBeLessThanOrEqual(1)); }); }, 30_000);
});

describe('the main gate', () => {
  const seen = seenAt(-25, -715, 150), main = walks.doors.filter((d) => d.kind === 'gate' && d.file);
  it('has a file in every opening that the towers and booths leave, clear of both', () => {
    const { inner, ends, booths } = STYLE.gate, files = gateFiles();
    expect(files).toHaveLength(8); expect(main).toHaveLength(8);
    for (const x of files) { for (const t of [...inner, ...ends]) for (const s of [-1, 1]) expect(Math.abs(x - t * s)).toBeGreaterThan(2.1); for (const b of booths) for (const s of [-1, 1]) expect(Math.abs(x - b * s)).toBeGreaterThan(4); }
    files.slice(1).forEach((x, i) => expect(x - files[i]!).toBeGreaterThan(1.5));
    expect(walks.places.filter((p) => p.kind === 'ticket')).toHaveLength(booths.length * 2);
  });
  it('spreads those who come over its files, with lines that stay short', () => {
    const crowd = start(), through = new Map<number, number>(), was = new Map<Party, number>();
    let longest = 0;
    run(crowd, 0.02, 2, seen, () => {
      for (const p of crowd.parties) { const i = p.place?.kind === 'entry' && p.doing === 'line' ? walks.places.indexOf(p.place) : -1, old = was.get(p); if (old !== undefined && old !== i) through.set(old, (through.get(old) ?? 0) + p.folk.length); if (i >= 0) was.set(p, i); else was.delete(p); }
      for (const q of (crowd as unknown as Inner).queues.entries()) if (walks.places[q[0]]!.kind === 'entry') longest = Math.max(longest, q[1].line.reduce((n, p) => n + p.folk.length, 0));
    }, 0.2);
    const all = [...through.values()].reduce((a, b) => a + b, 0);
    expect(through.size).toBe(8); expect(all).toBeGreaterThan(400);
    for (const n of through.values()) { expect(n / all).toBeGreaterThan(0.06); expect(n / all).toBeLessThan(0.2); }
    expect(longest).toBeLessThanOrEqual(CROWD.places.gate.files + 8);
  }, 90_000);
  it('changes nothing about how many are at the fair', () => {
    // Looked at or not, the count follows the simulation, as closely as it did before there were lines here: to the letter when nobody looks, and within a few in a hundred while people really have to walk.
    const looked = start(1, 3000), alone = start(1, 3000), rows: string[] = [];
    for (let t = 0; t <= 6 * HOUR; t += 0.25) {
      for (const [c, s] of [[looked, seen], [alone, null]] as const) { c.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), s); if (s) c.show(s); }
      if (t > 30 && t % 30 < 0.01) { const want = looked.wanted.total; for (const [c, off] of [[looked, 0.09], [alone, 0.01]] as const) { const here = [...c.have.flat(), ...c.outside].reduce((a, b) => a + b, 0); if (Math.abs(here - want) > Math.max(12, want * off)) rows.push(`${(t / HOUR).toFixed(1)}: ${here} for ${want.toFixed(0)}`); } }
    }
    expect(rows).toEqual([]);
  }, 90_000);
  it('lets people out by its files too when they go home', () => {
    const crowd = start(), used = new Set<string>();
    run(crowd, 12, 14, seen, () => { for (const p of crowd.parties) if (p.leaving && p.place?.kind === 'exit' && p.doing === 'line') used.add(p.place.id); }, 0.2);
    expect(used.size).toBeGreaterThan(5);
  }, 60_000);
});

describe('the stages', () => {
  const theaters = walks.places.flatMap((p, i) => (p.id === 'clocktower-amphitheater' ? [{ p, i, benches: benchesOf([p.deck!.x, p.deck!.z], p.deck!.turn) }] : [])), { p: place, i: index, benches } = theaters[0]!, seen = seenAt(place.deck!.x, place.deck!.z, 60);
  const inBench = (x: number, z: number): number => benches.findIndex((b) => inside([x, z], b.ring));
  it('have a way to every spot between the benches that crosses none of them', () => {
    expect(benches).toHaveLength(45);
    for (const s of place.slots) for (const way of s.ways!) {
      const line = [[place.at.x, place.at.z] as const, ...way, ...(s.seat ? [] : [[s.x, s.z] as const])];
      line.slice(1).forEach(([x, z], k) => { const [a, b] = line[k]!, n = Math.ceil(Math.hypot(x - a, z - b) / 0.1) + 1; for (let j = 0; j <= n; j++) expect(inBench(a + ((x - a) * j) / n, b + ((z - b) * j) / n)).toBe(-1); });
    }
  });
  it('have nobody walk through a bench, and nobody sit but on a front one', () => {
    const crowd = start();
    let seated = 0, crossed = 0, all = 0;
    run(crowd, 3.4, 6.5, seen, () => {
      const at = spots(crowd);
      for (const p of crowd.parties) p.folk.forEach((f, k) => {
        const s = at.get(f);
        if (!s) return;
        const bench = inBench(s.x, s.z);
        all++;
        if (s.seat > 0.3) { seated++; expect(benches[bench]!.row).toBe(0); } else if (bench >= 0) { const own = place.slots[p.spots[k]!]; if (!own?.seat || Math.hypot(own.x - s.x, own.z - s.z) > 1) crossed++; }
      });
    });
    expect(all).toBeGreaterThan(5000); expect(seated).toBeGreaterThan(200); expect(crossed).toBe(0);
  }, 90_000);
  it('have clapping and cheering only while an act is on', () => {
    const loud = ['cheer_01', 'claphands_01'].map((n) => CLIP_NAMES.indexOf(n));
    expect(clipsOf('interval').some((c) => loud.includes(c))).toBe(false); expect(clipsOf('stage').some((c) => loud.includes(c))).toBe(true);
    const crowd = start();
    let on = 0, off = 0;
    run(crowd, 3.4, 6.5, seen, () => { const at = spots(crowd); for (const p of crowd.parties) if (p.place === place && p.doing === 'stay') for (const f of p.folk) { const s = at.get(f); if (!s) continue; const act = ACTS[s.act]; if (act === 'stage') { on++; expect(crowd.playing(index)).toBe(true); } if (act === 'interval') { off++; expect(crowd.playing(index)).toBe(false); } } });
    expect(on).toBeGreaterThan(100); expect(off).toBeGreaterThan(50);
  }, 90_000);
});

describe('the performers', () => {
  const stages = walks.places.flatMap((p, i) => (p.deck ? [{ deck: p.deck, i }] : []));
  it('are on a stage exactly while an act is on: two to five, on the deck, apart, and turned to the audience once they stand', () => {
    expect(stages).toHaveLength(4);
    const crowd = start(), counts = new Set<number>();
    for (let h = 0; h < 14; h += 0.01) {
      crowd.advance(h, crowds.slice(0, Math.max(1, Math.ceil(h))), null);
      for (const { deck, i } of stages) {
        const cast = castAt(deck, i, h, 7);
        expect(cast.length > 0).toBe(crowd.playing(i)); expect(actOn(i, h) !== null).toBe(crowd.playing(i));
        if (!cast.length) continue;
        expect(cast.length).toBeGreaterThanOrEqual(2); expect(cast.length).toBeLessThanOrEqual(MOST); counts.add(cast.length);
        cast.forEach((p, k) => {
          const dx = p.x - deck.x, dz = p.z - deck.z, u = dx * Math.cos(deck.turn) - dz * Math.sin(deck.turn), v = dx * Math.sin(deck.turn) + dz * Math.cos(deck.turn);
          expect(Math.abs(u)).toBeLessThan(deck.wide / 2); expect(Math.abs(v)).toBeLessThan(deck.deep / 2); expect(p.high).toBe(deck.high);
          if (p.speed === 0) expect(p.turn).toBeCloseTo(deck.turn, 9);
          for (const q of cast.slice(k + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.5);
        });
      }
    }
    expect(counts.size).toBe(MOST - 1);
  }, 30_000);
  it('are an even draw from the adults, by seed and number only, whatever the stage and the act', () => {
    const adults = PEOPLE.flatMap((_, i) => (isChild(i) ? [] : [i])), many = Array.from({ length: 24000 }, (_, i) => performerOf(7, i)), share = (list: typeof many, who: number): number => (list.filter((g) => g.who === who).length * adults.length) / list.length;
    expect(many.every((g) => !isChild(g.who))).toBe(true);
    for (const who of adults) {
      expect(Math.abs(share(many, who) - 1)).toBeLessThan(0.1);
      // By place on the stage, by stage and by clothes.
      for (let k = 0; k < MOST; k++) expect(Math.abs(share(many.filter((_, i) => i % MOST === k), who) - 1)).toBeLessThan(0.2);
      for (let k = 0; k < 4; k++) expect(Math.abs(share(many.filter((_, i) => Math.floor(i / MOST) % 4 === k), who) - 1)).toBeLessThan(0.2);
      expect(Math.abs(share(many.filter((g) => g.top < 6), who) - 1)).toBeLessThan(0.2);
    }
    expect(performerOf(7, 5)).toEqual(performerOf(7, 5)); expect(Array.from({ length: 20 }, (_, i) => performerOf(8, i).who)).not.toEqual(many.slice(0, 20).map((g) => g.who));
  });
  it('talk, wave and clap, and do nothing else', () => { expect(performClips().map((c) => CLIP_NAMES[c]!).every((n) => /talk|wave|clap/.test(n))).toBe(true); });
});
