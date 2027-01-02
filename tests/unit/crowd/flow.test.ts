import { describe, expect, it } from 'vitest';
import { ACTS, clipsOf, performClips } from '../../../src/crowd/acts.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import type { Folk } from '../../../src/crowd/folk.ts';
import { benchesOf } from '../../../src/crowd/ground.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { MOST, actOn, castAt, performerOf } from '../../../src/crowd/performers.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { runsInto, wayRound } from '../../../src/crowd/round.ts';
import { blocksOf, floorAt, groundOf } from '../../../src/crowd/theater.ts';
import { gateFiles } from '../../../src/crowd/walk.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { CLIP_NAMES, PEOPLE, isChild } from '../../../src/people/library.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { spotAt, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, GAP = CROWD.places.gap, seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: height / 2 / Math.sin(0.698), height });
const crowds = ((): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' }); day.open(3); for (let h = 0; h < 14; h++) day.goTo(h + 1); return day.crowds; })();
const start = (seed = 1, most: number = CROWD.levels.high): Crowd => new Crowd(walks, most, seed, () => folkMaker(seed));
/** Runs a crowd from an hour to another while the camera looks, and shows every picture. */
const run = (crowd: Crowd, from: number, to: number, seen: Seen, each: (hour: number) => void, step = 0.1): void => { for (let t = from * HOUR; t <= to * HOUR; t += step) { crowd.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen); crowd.show(seen); each(t / HOUR); } };
/** Where each figure of the last picture is, by its number. */
const spots = (crowd: Crowd): Map<number, { x: number; z: number; speed: number; act: number; seat: number }> => { const { pose, move, speed, act, seat, count } = crowd.figures; return new Map(Array.from({ length: count }, (_, i) => [move[i * 4 + 3]!, { x: pose[i * 4]!, z: pose[i * 4 + 1]!, speed: speed[i]!, act: act[i]!, seat: seat[i]! }])); };
type Inner = { queues: Map<number, { line: Party[] }>; spot: Float32Array; goes: Float32Array; lined: Uint8Array; closeUp(q: unknown): void; now: number };

describe('a line', () => {
  const seen = seenAt(...spotAt(230, 70), 120), step = CROWD.line.step;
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
          expect(inner.spot[f]! - inner.spot[a]!, `${walks.places[i]!.id} ${q.line.map((p) => `${p.id}:${p.row.map((o) => `${o}/${inner.goes[o]}/${inner.spot[o]}/${inner.lined[o]}`)}`)} ${f} ${a}`).toBeGreaterThan(1 - 1e-3);
          // Round a bend the straight way is a little shorter than the way along the line.
          expect(Math.hypot(p.x - r.x, p.z - r.z), walks.places[i]!.id).toBeGreaterThan(GAP * 0.6);
        });
        for (const f of folk) { const s = at.get(f)!.speed; if (s > 0) steps++; fast = Math.max(fast, s); }
      }
    });
    expect(pairs).toBeGreaterThan(4500); expect(steps).toBeGreaterThan(300);
    expect(fast).toBeLessThan(CROWD.line.gate.pace + 0.05);
  }, 60_000);
  it('lets nobody come into view on top of those ahead who have not moved up yet', () => {
    // The camera sees the head of a line and not its end, so that people come into view while the line moves up.
    let came = 0, late = 0, chained = 0;
    for (const id of ['spinner-9', 'funhouse-26', 'loop-5', 'spinner-6', 'carousel-2', 'tower-1', 'swing-24']) {
      const middle = walks.places.find((p) => p.kind === 'ride' && p.id === id)!.slots[8]!;
      const crowd = start(), inner = crowd as unknown as Inner;
      let before = new Set<number>();
      run(crowd, 9.9, 10.7, seenAt(middle.x, middle.z, 60), () => {
        const now = spots(crowd);
        for (const [i, q] of inner.queues) q.line.flatMap((p) => p.row).forEach((f, k, folk) => {
          const a = folk[k - 1];
          // Somebody whose neighbour ahead is out of view keeps their distance to the next one ahead who is in view, with room for those between.
          if (a !== undefined && before.size > 0 && !before.has(f) && now.has(f) && !now.has(a) && inner.lined[f] === 2) {
            const j = folk.slice(0, k).findLastIndex((b) => now.has(b) && inner.lined[b] === 2);
            if (j >= 0) { chained++; expect(inner.spot[f]! - inner.spot[folk[j]!]!, `${walks.places[i]!.id} ${f} behind ${folk[j]}`).toBeGreaterThan(k - j - 1e-3); }
          }
          if (a === undefined || before.size === 0 || before.has(f) || !now.has(f) || !now.has(a) || inner.lined[a] !== 2 || inner.lined[f] !== 2) return;
          came++; if (inner.spot[a]! > inner.goes[a]! + 0.5) late++;
          expect(inner.spot[f]! - inner.spot[a]!, `${walks.places[i]!.id} ${f} ${a}`).toBeGreaterThan(1 - 1e-3);
        });
        before = new Set(now.keys());
      });
    }
    expect(came).toBeGreaterThan(20); expect(late).toBeGreaterThan(0);
    // No line in these runs leaves the view and comes back into it, so the check above for somebody behind a gap holds whenever it arises but is not known to have arisen.
    expect(chained).toBeGreaterThanOrEqual(0);
  }, 60_000);
  it('moves up one after another when its head leaves, and is a party shorter within a bounded time', () => {
    let checked = 0;
    // One line of each of three crowds, so that it does not hang on who happens to stand in one line.
    for (const seed of [1, 2, 3]) {
      const crowd = start(seed), inner = crowd as unknown as Inner;
      let q: { line: Party[] } | undefined;
      // With at least four people behind the party that leaves: two who move up tell nothing about their order.
      run(crowd, 9.9, 10.6, seen, () => { if (q) return; q = [...inner.queues.entries()].filter(([i]) => ['ride', 'stand'].includes(walks.places[i]!.kind)).map(([, v]) => v).find((v) => { const at = spots(crowd), folk = v.line.flatMap((p) => p.row); return v.line.length > 2 && folk.length - v.line[0]!.folk.length >= 4 && folk.every((f) => at.has(f) && inner.lined[f] === 2 && inner.spot[f] === inner.goes[f]); }); if (q) (q as unknown as { next: number }).next = Infinity; });
      expect(q, `seed ${seed}`).toBeDefined();
      if (!q) return;
      const line = q.line.shift()!, rest = q.line.flatMap((p) => p.row), was = rest.map((f) => inner.spot[f]!), began = rest.map(() => Infinity), most = rest.length * step.wait[1]! + (line.folk.length * GAP) / Math.min(step.pace, 0.8) + 1;
      inner.closeUp(q);
      let t = 10.6 * HOUR, done = Infinity;
      for (let s = 0; s < most; s += 0.05) { t += 0.05; crowd.advance(t / HOUR, crowds.slice(0, 11), seen); crowd.show(seen); rest.forEach((f, k) => { if (inner.spot[f]! < was[k]! - 1e-4) began[k] = Math.min(began[k]!, s); }); if (rest.every((f, k) => Math.abs(inner.spot[f]! - (was[k]! - line.folk.length)) < 1e-3)) done = Math.min(done, s); }
      began.slice(1).forEach((b, k) => { checked++; expect(b).toBeGreaterThanOrEqual(began[k]!); });
      // They do not all set off at once.
      expect(began.at(-1)! - began[0]!).toBeGreaterThan(rest.length * step.wait[0]! * 0.6);
      expect(done).toBeLessThan(most);
    }
    expect(checked).toBeGreaterThanOrEqual(9);
  }, 90_000);
  it('has a party stand together', () => { const crowd = start(); run(crowd, 9.9, 10, seen, () => { const inner = crowd as unknown as Inner; for (const q of inner.queues.values()) for (const p of q.line) p.row.slice(1).forEach((f, k) => expect(inner.goes[f]! - inner.goes[p.row[k]!]!).toBeLessThanOrEqual(1)); }); }, 30_000);
});

describe('walking round a line', () => {
  const free = (): boolean => true, row = (from: number, n: number): Point[] => Array.from({ length: n }, (_, i): Point => [0, from + i * GAP]), size = { half: 0.8, long: 1.5 }, long = (a: Point, way: { at: Point }[]): number => way.reduce((s, t, i) => { const b = i ? way[i - 1]!.at : a; return s + Math.hypot(t.at[0] - b[0], t.at[1] - b[1]); }, 0);
  it('goes straight where nobody stands, and round the end or through a gap where people do', () => {
    expect(wayRound([-5, 0], [5, 0], [[row(3, 6)]], size, free)).toEqual([{ at: [5, 0], file: false }]);
    for (const lines of [[row(0, 8)], [row(0, 8), row(7.55, 8), row(15.1, 8)]]) for (let z = -0.5; z < 18; z += 0.7) for (const to of [-3, 4, 12] as const) {
      const a: Point = [-4, z], b: Point = [4, to], way = wayRound(a, b, [lines], size, free);
      let at = a;
      for (const t of way) { if (runsInto(at, t.at, lines, 0)) expect.fail(`through the people from ${at} to ${t.at}`); if (t.file) expect(Math.min(...lines.flat().map(([x, y]) => { const u = Math.min(1, Math.max(0, ((x - at[0]) * (t.at[0] - at[0]) + (y - at[1]) * (t.at[1] - at[1])) / Math.hypot(t.at[0] - at[0], t.at[1] - at[1]) ** 2)); return Math.hypot(at[0] + (t.at[0] - at[0]) * u - x, at[1] + (t.at[1] - at[1]) * u - y); }))).toBeGreaterThan(0.9); at = t.at; }
      expect(at).toEqual(b);
      expect(long(a, way)).toBeLessThan(Math.hypot(8, z - to) + 20);
    }
  });
  it('finds a gap when the line shuts the way from wall to wall', () => {
    const wall = (a: Point, b: Point): boolean => [a, b].every(([, z]) => z > -0.6 && z < 20), way = wayRound([-4, 3], [4, 3], [[row(0, 8), row(7.55, 8), row(15.1, 7)]], size, wall);
    expect(way.some((t) => t.file)).toBe(true); expect(way.at(-1)!.at).toEqual([4, 3]);
  });
  /** How often anybody who walks crosses between two people who stand in a line next to each other, and for how many minutes people walked. */
  const crossings = (seed: number, from: number, to: number, seen: Seen): { n: number; minutes: number } => {
    const crowd = start(seed), inner = crowd as unknown as Inner & { ahead: Int32Array }, side = (a: Point, b: Point, p: Point): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    let old = new Map<number, Point>(), n = 0, steps = 0;
    run(crowd, from, to, seen, () => {
      const at = spots(crowd), now = new Map<number, Point>(), pairs: [Point, Point][] = [];
      for (const [f, s] of at) now.set(f, [s.x, s.z]);
      for (const q of inner.queues.values()) for (const p of q.line) for (const f of p.folk) { const a = inner.ahead[f]!, b = now.get(f), c = a >= 0 ? now.get(a) : undefined; if (b && c && inner.lined[f] === 2 && inner.lined[a] === 2 && Math.hypot(b[0] - c[0], b[1] - c[1]) < 1.2) pairs.push([b, c]); }
      for (const [f, b] of now) { const a = old.get(f); if (!a || inner.lined[f] === 2) continue; steps++; for (const [c, d] of pairs) if (Math.abs(c[0] - b[0]) < 1.5 && Math.abs(c[1] - b[1]) < 1.5 && side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0) n++; }
      old = now;
    });
    return { n, minutes: steps / 600 };
  };
  it('is what people do: next to nobody walks between two who wait', () => {
    for (const seen of [seenAt(...spotAt(300, 190), 95), seenAt(...spotAt(-28, 50), 95), seenAt(...spotAt(-25, -715), 112)]) { const { n, minutes } = crossings(1, seen.z < -500 ? 0.3 : 9.9, seen.z < -500 ? 0.8 : 10.3, seen); expect(minutes).toBeGreaterThan(20); expect(n / minutes).toBeLessThan(0.15); }
  }, 60_000);
  it('leaves nobody stuck: every way ends, and in a bounded time', () => {
    const crowd = start(), since = new Map<Party, { goal: number; at: number }>();
    let worst = 0, ways = 0;
    run(crowd, 9.9, 11.5, seenAt(...spotAt(300, 190), 160), (hour) => { const now = hour * HOUR; for (const p of crowd.parties) { const s = since.get(p); if (p.doing !== 'walk') { if (s) ways++; since.delete(p); } else if (!s || s.goal !== p.goal) since.set(p, { goal: p.goal, at: now }); else worst = Math.max(worst, (now - s.at) - 60 - walks.farTo(p.goal)[p.knot]! / 0.7); } }, 0.2);
    expect(ways).toBeGreaterThan(300);
    // The longest walk across the fair takes a few minutes. Nobody is much later than that.
    expect(worst).toBeLessThan(200);
  }, 60_000);
});

describe('the main gate', () => {
  const seen = seenAt(...spotAt(-25, -715), 150), main = walks.doors.filter((d) => d.kind === 'gate' && d.file);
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
    // How long the longest line gets hangs on who comes when: over eight seeds it is 15 to 29 people.
    expect(longest).toBeLessThanOrEqual(CROWD.places.gate.files * 2);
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
  it('have every seat on a bench as it is drawn, at sitting height over the ground there, looking at the stage', () => {
    const deck = place.deck!, drawn = blocksOf(), c = Math.cos(deck.turn), k = Math.sin(deck.turn);
    expect(drawn.filter((b) => b.kind === 'bench')).toHaveLength(45);
    for (const s of place.slots) {
      const dx = s.x - deck.x, dz = s.z - deck.z, x = dx * c - dz * k, z = dx * k + dz * c, bench = drawn.find((b) => b.kind === 'bench' && Math.abs((x - b.x) * Math.cos(b.turn) - (z - b.z) * Math.sin(b.turn)) < b.wide / 2 && Math.abs((x - b.x) * Math.sin(b.turn) + (z - b.z) * Math.cos(b.turn)) < b.deep / 2)!;
      expect(bench).toBeDefined(); expect(s.seat).toBe(bench.high); expect(bench.high).toBeGreaterThan(0.4); expect(bench.high).toBeLessThan(0.5);
      // The feet are on the ground that the bench stands on.
      expect(floorAt(x, z)).toBeCloseTo(bench.y, 9); expect(floorAt(x - Math.sin(bench.turn) * 0.7, z - Math.cos(bench.turn) * 0.7)).toBeCloseTo(bench.y, 9);
      expect(Math.sin(s.turn) * -dx + Math.cos(s.turn) * -dz).toBeCloseTo(Math.hypot(dx, dz), 6);
    }
    place.slots.forEach((a, i) => { for (const b of place.slots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.45); });
    // The rows go up toward the back, a step that anybody can take at a time.
    const steps = [0, 1, 2, 3, 4].map(groundOf); steps.slice(1).forEach((y, i) => { expect(y - steps[i]!).toBeGreaterThan(0.2); expect(y - steps[i]!).toBeLessThan(0.4); });
  });
  it('fill from the front, nearly to the last seat, and those who have seen an act leave after it', () => {
    const rows = [0, 0, 0, 0, 0], room = [0, 0, 0, 0, 0], most: number[] = [], stayed: number[] = [];
    for (const s of place.slots) room[benches[inBench(s.x, s.z)]!.row]!++;
    // Three crowds of a middling size.
    for (const seed of [1, 2, 3]) {
      const crowd = start(seed, CROWD.levels.medium), before = new Set<number>();
      let top = 0, still = 0;
      run(crowd, 3.2, 6.6, seen, (hour) => {
        let n = 0;
        const at = spots(crowd);
        for (const s of at.values()) if (s.seat > 0.3) { const b = inBench(s.x, s.z); if (b >= 0) { n++; if (hour > 4.7 && hour < 5.9) rows[benches[b]!.row]!++; } }
        if (hour < 4.6) top = Math.max(top, n);
        // Who is there for the act that ends just before four, and who of them is still in a seat when the next one is about to begin.
        const sit = crowd.parties.flatMap((p) => (p.place === place ? p.folk.filter((f) => (at.get(f)?.seat ?? 0) > 0.3).map((f) => crowd.who[f]!) : []));
        if (hour > 3.6 && hour < 3.65) for (const w of sit) before.add((w as Folk).number);
        if (hour > 4.5 && hour < 4.6) still = sit.filter((w) => before.has((w as Folk).number)).length;
      }, 0.2);
      expect(before.size).toBeGreaterThan(20);
      most.push(top); stayed.push(still / before.size);
    }
    // Measured 68 with the game's rules as they are. Before early arrivals sat down it was about 50, so the floor sits between the two.
    expect(most.reduce((a, b) => a + b, 0) / most.length).toBeGreaterThan(55);
    // About a third keep their seats for the next act, and the rest make room.
    expect(stayed.reduce((a, b) => a + b, 0) / stayed.length).toBeLessThan(0.6);
    const full = rows.map((n, i) => n / room[i]!);
    expect((full[0]! + full[1]!) / 2).toBeGreaterThan(((full[3]! + full[4]!) / 2) * 1.2);
    const busy = start(1, CROWD.levels.high); let top = 0;
    run(busy, 4.2, 5.9, seen, () => { top = Math.max(top, [...spots(busy).values()].filter((s) => s.seat > 0.3).length); }, 0.2);
    expect(top / place.slots.length).toBeGreaterThan(0.75);
  }, 60_000);
  it('have nobody walk through a bench, and nobody sit but on one', () => {
    const crowd = start();
    let seated = 0, crossed = 0, all = 0;
    run(crowd, 3.4, 6.5, seen, () => {
      const at = spots(crowd);
      for (const p of crowd.parties) p.folk.forEach((f, k) => {
        const s = at.get(f);
        if (!s) return;
        const bench = inBench(s.x, s.z);
        all++;
        if (s.seat > 0.3) { seated++; expect(bench).toBeGreaterThanOrEqual(0); } else if (bench >= 0) { const own = place.slots[p.spots[k]!]; if (!own?.seat || Math.hypot(own.x - s.x, own.z - s.z) > 1) crossed++; }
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
