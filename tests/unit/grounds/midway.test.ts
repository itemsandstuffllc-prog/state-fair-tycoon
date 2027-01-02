import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { Crowd } from '../../../src/crowd/crowd.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import type { Place } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { FURNISH, furnish, standIn } from '../../../src/grounds/furnish.ts';
import { furnitureOf } from '../../../src/grounds/layout.ts';
import main from '../../../src/grounds/main.ts?raw';
import type { Point } from '../../../src/grounds/map.ts';
import { drawRails, drawTicketBooths } from '../../../src/grounds/midway-draw.ts';
import { MIDWAY, emptyLots, fillMidway, railsOf } from '../../../src/grounds/midway.ts';
import { Model } from '../../../src/grounds/model.ts';
import { inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { gradesOn } from '../../../src/grounds/stands.ts';
import { lotsWorn } from '../../../src/grounds/wear.ts';
import worldCode from '../../../src/grounds/world.ts?raw';
import { TICKETS } from '../../../src/labels.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map, nearestThing, spotAt } from '../crowd/grounds.ts';

type Start = 'rundown' | 'today';
/** A fair with its midway as the page lays it. */
function fairAt(start: Start, seed = 1) {
  const day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), worn = start === 'rundown', gradeOf = gradesOn(day.lots.onLot), walks = new Walks(map, gradeOf), things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, gradeOf)), plain = Object.fromEntries(Object.entries(things).map(([k, l]) => [k, l.length]));
  standIn(walks.ground, things);
  const booths = fillMidway(map, walks, things, worn);
  return { day, worn, walks, things, plain, booths, rails: railsOf(walks) };
}
const today = fairAt('today'), run = fairAt('rundown'), both = [today, run], { rides } = furnitureOf(map), real = rides.flatMap((r, i) => (r.kind === 'tents' ? [] : [i]));
const far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]), middle = ([a, b]: readonly [Point, Point]): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Whether two straight pieces cross. */
function cross(a: Point, b: Point, c: Point, d: Point): boolean { const side = (p: Point, q: Point, r: Point): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; }
const placeOf = (walks: Walks, ride: number): Place => walks.places.find((p) => p.rail?.ride === ride)!;

describe('the fences round the rides', () => {
  it('stand round every ride of the ride areas, with two openings wide enough for a party and no other gap', () => {
    for (const { rails } of both) {
      expect(rails.map((r) => r.ride).sort((a, b) => a - b)).toEqual(real);
      for (const { panels, entry, exit } of rails) {
        // Every post but those at the openings has a panel on both sides.
        const ends = new Map<string, number>(); for (const q of panels.flat()) { const k = `${q[0].toFixed(3)},${q[1].toFixed(3)}`; ends.set(k, (ends.get(k) ?? 0) + 1); }
        const key = (q: Point): string => `${q[0].toFixed(3)},${q[1].toFixed(3)}`, loose = [...ends].filter(([, n]) => n === 1).map(([k]) => k).sort();
        expect(loose).toEqual([...entry, ...exit].map(key).sort());
        for (const o of [entry, exit]) expect(far(...o)).toBeGreaterThan(1.9);
        for (const [a, b] of panels) expect(far(a, b)).toBeLessThan(MIDWAY.fence.panel * 1.5);
      }
    }
  });
  it('stand on ground that the crowd knows as solid, and off everybody\'s spot', () => {
    for (const { rails, walks } of both) for (const { panels } of rails) for (const [a, b] of panels) {
      const near = nearestThing(...middle([a, b])); expect(['ride', 'building']).toContain(near.what); expect(near.far).toBeLessThanOrEqual(0); expect(walks.ground.roomAt(...middle([a, b]))).toBeLessThan(CROWD.ground.body);
      for (const p of walks.places) if (far([p.at.x, p.at.z], a) < 60) for (const s of p.slots) expect(nearestOn([s.x, s.z], [a, b]).distance, p.id).toBeGreaterThan(CROWD.ground.body);
      for (const w of map.walkways) expect(nearestOn(middle([a, b]), w.line).distance).toBeGreaterThan((w.width ?? 9) / 2);
    }
  });
  it('let the line in and the riders out: every line is reached from every gate, and every way out leads back to every gate', () => {
    for (const { rails, walks, booths } of both) for (const r of rails) {
      const place = placeOf(walks, r.ride), head: Point = [place.at.x, place.at.z], out: Point = [r.out.x, r.out.z], knot = walks.knots[r.knot]!, to: Point = [knot.x, knot.z], clear = (a: Point, b: Point): boolean => !rails.some((q) => q.panels.some(([c, d]) => cross(a, b, c, d)));
      expect(far(head, middle(r.entry))).toBeLessThan(1.2); expect(far(out, middle(r.exit))).toBeLessThan(1.6); expect(far(middle(r.entry), middle(r.exit))).toBeGreaterThan(4);
      // Straight through each opening, and on to the network, with nothing in the way and nobody's spot in the way out.
      const within = r.ring?.at ?? rides[r.ride]!.at;
      expect(clear(head, within)).toBe(true); expect(clear(out, middle(r.exit))).toBe(true); expect(clear(out, to)).toBe(true); expect(walks.ground.roomAlong(out, to)).toBeGreaterThan(CROWD.ground.body);
      for (const b of booths) expect(nearestOn([b.x, b.z], [out, to]).distance).toBeGreaterThan(MIDWAY.booths.room);
      for (const p of walks.places) for (const s of p.slots) expect(far([s.x, s.z], out), p.id).toBeGreaterThan(1);
      for (const door of walks.doors) { expect(Number.isFinite(walks.farTo(place.knot)[door.knots[0]!]!)).toBe(true); expect(Number.isFinite(walks.farTo(door.knots[0]!)[r.knot]!)).toBe(true); }
    }
  });
});

describe('the ticket booths', () => {
  it('keep off an empty lot that is laid right where one of them would stand', () => {
    // No lot of today's map lies there, so one is made for each booth in turn.
    let tried = 0;
    for (const b of run.booths) {
      const more = { ...map, foodLots: [...map.foodLots, { ...map.foodLots[0]!, id: 'made-up', count: 1, line: [[b.x - 8, b.z], [b.x + 8, b.z]] as [number, number][] }] };
      const walks = new Walks(map, () => null), lot = emptyLots(more, walks).at(-1)!, far = ({ x, z }: { x: number; z: number }): number => Math.hypot(x - lot.x, z - lot.z) - lot.r;
      if (far(b) >= MIDWAY.booths.room) continue;
      const things = furnish(map, walks, CROWD.ground.body, true, lotsWorn(map, () => null)); standIn(walks.ground, things);
      tried++; for (const booth of fillMidway(more, walks, things, true)) expect(far(booth)).toBeGreaterThanOrEqual(MIDWAY.booths.room);
    }
    expect(tried).toBeGreaterThan(2);
  });
  it('stand in the open in every ride area, clear of every way, line, door and thing', () => {
    const { room, size, areas } = MIDWAY.booths, body = size * 1.1;
    for (const { booths, walks, things } of both) {
      for (const a of map.rideAreas) { const n = booths.filter((b) => inside([b.x, b.z], a.polygon)).length; expect(n, a.id).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual((areas as Record<string, number>)[a.id]!); }
      for (const { x, z } of booths) {
        expect(map.rideAreas.some((a) => inside([x, z], a.polygon))).toBe(true); expect(nearestThing(x, z).far).toBeGreaterThan(body);
        for (const w of map.walkways) expect(nearestOn([x, z], w.line).distance).toBeGreaterThan((w.width ?? 9) / 2 + body);
        walks.links.forEach((list, i) => { const a = walks.knots[i]!; if (far([a.x, a.z], [x, z]) < 40) for (const l of list) { const b = walks.knots[l.to]!; expect(nearestOn([x, z], [[a.x, a.z], [b.x, b.z]]).distance).toBeGreaterThan(l.room + body); } });
        for (const p of walks.places) for (const s of p.slots) expect(far([s.x, s.z], [x, z]), p.id).toBeGreaterThan(body + 0.5);
        for (const k of Object.keys(things) as (keyof typeof things)[]) for (const t of things[k]) expect(far([t.x, t.z], [x, z]), k).toBeGreaterThan(body + FURNISH.kinds[k].room * 0.5);
        expect(walks.ground.roomAt(x + room * 0.8, z)).toBeLessThan(CROWD.ground.body);
      }
    }
  });
  it('have their word on all four sides, from the labels', () => {
    const p = newParts(); drawTicketBooths(p, today.booths, false);
    expect(paintsOf(p.signs).map((q) => JSON.parse(q).text as string)).toEqual([TICKETS]); expect(p.signs.triangles).toBe(today.booths.length * 8); expect(TICKETS).toMatch(/^[A-Z ]+$/);
  });
});

describe('the corners by the rides', () => {
  it('have seats and flowers that stand clear of everybody, fewer at the run-down fair', () => {
    const added = ({ things, plain }: typeof today) => (['bench', 'table', 'planter', 'bin'] as const).flatMap((k) => things[k].slice(plain[k]).map((t) => ({ k, ...t })));
    expect(added(today).length).toBeGreaterThan(60); expect(added(run).length).toBeLessThan(added(today).length * 0.6); expect(added(run).length).toBeGreaterThan(20);
    for (const f of both) for (const { k, x, z } of added(f)) { const { room } = FURNISH.kinds[k]; expect(nearestThing(x, z).far, k).toBeGreaterThan(room * 0.9); for (const p of f.walks.places) for (const s of p.slots) expect(far([s.x, s.z], [x, z]), `${k} at ${p.id}`).toBeGreaterThan(room + 0.3); for (const { out, knot } of f.rails) { const to = f.walks.knots[knot]!; expect(nearestOn([x, z], [[out.x, out.z], [to.x, to.z]]).distance, k).toBeGreaterThan(room + 0.5); } }
  });
  it('are the same every time the same fair is opened, and so is the rest of the midway', () => {
    const again = fairAt('today'); expect(again.booths).toEqual(today.booths); expect(again.things).toEqual(today.things); expect(again.rails).toEqual(today.rails);
  });
});

describe('a played hour', () => {
  /** The simulation's own numbers of six hours of day 3, as they were before there was a fence: guests, waits and all else that a panel tells. */
  const SIM: Record<string, string> = { 'today 1': '2bf1cb35a7e8c192', 'today 6': 'b696eef42895d570', 'today 9': 'a46b8ef1285b1a06', 'rundown 1': '5f9a16e6c8dea976', 'rundown 6': '483848f37090dca8', 'rundown 9': '5f56001ca368794e' };
  it.each([['today', 1, 236, 90], ['today', 6, 220, 220], ['today', 9, -130, 545], ['today', 5, 210, 290], ['rundown', 1, 236, 90], ['rundown', 6, 250, -20], ['rundown', 9, -130, 545]] as const)('has nobody walk through a fence or a booth, and everybody on and off the rides by the openings: %s, seed %i, round %i, %i', (start, seed, east, south) => {
    const [x, z] = spotAt(east, south);
    const { walks, rails, booths } = start === 'today' ? today : run, day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), H = DAY.secondsPerHour, crowd = new Crowd(walks, 6000, seed), view: Seen = { x, z, heading: 0.49, across: 300, along: 300, height: 160 };
    day.open(3); for (let h = 0; h < 6; h++) day.goTo(h + 1);
    const close = new Map<string, readonly (readonly [Point, Point])[]>(), gates = rails.map((r) => ({ r, in: 0, out: 0 })), last = new Map<number, [Point, object]>(), lined = new Set<string>();
    for (const r of rails) for (const s of r.panels) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(s[0][0] / 5) + i},${Math.floor(s[0][1] / 5) + j}`; close.set(k, [...(close.get(k) ?? []), s]); }
    let steps = 0, through = 0, hit = 0;
    for (let t = 4 * H; t < 5 * H; t += 0.25) {
      crowd.advance(t / H, day.crowds.slice(0, 5), view);
      const { pose, move, count } = crowd.show(view), now = new Map<number, [Point, object]>();
      for (let i = 0; i < count; i++) {
        const f = move[i * 4 + 3]!, at: Point = [pose[i * 4]!, pose[i * 4 + 1]!], who = crowd.who[f]!, was = last.get(f);
        now.set(f, [at, who]);
        for (const b of booths) if (Math.max(Math.abs(at[0] - b.x), Math.abs(at[1] - b.z)) < 1.1) hit++;
        // A number that changed hands, or somebody who was put elsewhere out of sight, took no step.
        if (!was || was[1] !== who || far(was[0], at) > 1.2) continue;
        steps++;
        for (const [a, b] of close.get(`${Math.floor(at[0] / 5)},${Math.floor(at[1] / 5)}`) ?? []) if (cross(was[0], at, a, b)) through++;
        for (const g of gates) if (far(at, g.r.ring?.at ?? g.r.entry[0]) < 20) { if (g.r.ring && cross(was[0], at, ...g.r.entry)) { if (far(at, g.r.ring.at) < far(was[0], g.r.ring.at)) g.in++; else g.out += 100; } if (g.r.ring && cross(was[0], at, ...g.r.exit)) { if (far(at, g.r.ring.at) > far(was[0], g.r.ring.at)) g.out++; else g.in += 100; } }
      }
      last.clear(); for (const [f, v] of now) last.set(f, v);
      for (const p of crowd.parties) if (p.doing === 'line' && p.place?.rail) lined.add(p.place.id);
    }
    expect(steps).toBeGreaterThan(20000); expect(through).toBe(0); expect(hit).toBe(0);
    // Every ride in the picture had a line, and riders who went in and came out again.
    const seen = gates.filter(({ r }) => r.ring && far(r.ring.at, [x, z]) < 80);
    expect(seen.length).toBeGreaterThan(seed === 5 ? 2 : 4);
    for (const g of seen) { expect(lined.has(placeOf(walks, g.r.ride).id)).toBe(true); expect(g.in, `ride ${g.r.ride}`).toBeGreaterThan(0); expect(g.in).toBeLessThan(100); expect(g.out, `ride ${g.r.ride}`).toBeGreaterThan(0); expect(g.out).toBeLessThan(100); }
    // Seed 5 is here for its crush by the rides, and has no numbers from before.
    if (seed !== 5) expect(createHash('sha256').update(JSON.stringify(day.crowds)).digest('hex').slice(0, 16)).toBe(SIM[`${start} ${seed}`]);
  }, 120_000);
});

describe('what they cost and when they are shown', () => {
  const size = (worn: boolean, f: typeof today): number => { const p = newParts(); drawRails(p.solid, f.rails, worn); drawTicketBooths(p, f.booths, worn); return p.solid.triangles + p.glow.triangles + p.signs.triangles; };
  it('stay far inside the budget, in two draw calls', () => {
    expect(size(false, today)).toBeLessThan(30_000); expect(size(true, run)).toBeLessThan(30_000);
    const raise = worldCode.slice(worldCode.indexOf('  raise('), worldCode.indexOf('  /** Sets how much detail')); expect(raise.match(/new Mesh\(/g)).toHaveLength(2); expect(raise).not.toContain('things.fine');
  });
  it('are shown on every level, since the crowd walks round them', () => {
    expect(worldCode.slice(worldCode.indexOf('  private level()'), worldCode.indexOf('  /** Puts everything that moves'))).not.toMatch(/raise|rail|booth/i);
    expect(main).toContain("if (crowd === 'none') return layNetwork();"); expect(main).toContain('const booths = fillMidway(map, walks, things, worn);'); expect(main).toContain('world.raise(railsOf(walks), booths);');
  });
  it('are tidy at today\'s fair, and faded and leaning at the run-down one', () => {
    const drawn = (worn: boolean): Model => { const m = new Model(); drawRails(m, today.rails, worn); return m; }, tidy = drawn(false), worn = drawn(true);
    expect(tidy.triangles).toBe(worn.triangles); expect(tidy.points).not.toEqual(worn.points); expect(tidy.colors).toContain(MIDWAY.colors.rail); expect(worn.colors).not.toContain(MIDWAY.colors.rail); expect(tidy.colors).toContain(MIDWAY.colors.in); expect(tidy.colors).toContain(MIDWAY.colors.out);
  });
});
