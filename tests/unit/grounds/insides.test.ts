import { describe, expect, it } from 'vitest';
import { openFair } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { DayController } from '../../../src/day/controller.ts';
import { SEATS, boothsOfHalls, concertNow } from '../../../src/day/halls.ts';
import { INSIDES, boothsIn, legAt, roomOn, roomsOf, seatRows, seatsOf, stayIn, wayIn } from '../../../src/grounds/insides-plan.ts';
import type { Room } from '../../../src/grounds/insides-plan.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { inside, intoBox } from '../../../src/grounds/shapes.ts';
import { map, walks } from '../crowd/grounds.ts';

const rooms = roomsOf(map), room = (id: string): Room => rooms.find((r) => r.id === id)!, sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const fair = (start: 'today' | 'rundown') => openFair({ ...DEFAULT_SETTINGS, start }, GAME_RULES);
/** The doors of a building in its own terms, as far inside as people come. */
const doorsOf = (r: Room): Point[] => walks.places.filter((p) => p.inside && p.id.slice(0, p.id.lastIndexOf('-')) === r.id).map((p) => intoBox([p.at.x + Math.sin(p.at.turn) * 2.6, p.at.z + Math.cos(p.at.turn) * 2.6], r.box));
/** Whether a spot is well inside something that stands there. */
const blocked = (r: Room, [u, v]: Point, by = 0.1): boolean => r.rows.some((q) => Math.abs(v - q.v) < q.deep / 2 - by && q.parts.some(([a, b]) => u > a + by && u < b - by)) || (r.stage !== null && u > r.stage.from + by && u < r.stage.to - by && Math.abs(v) < r.stage.half - by);

describe('the rooms of the big buildings', () => {
  it('has one for every building that guests go into, and for no other', () => {
    const entered = new Set(walks.places.flatMap((p) => (p.inside && p.kind === 'hall' ? [p.id.slice(0, p.id.lastIndexOf('-'))] : [])));
    expect(rooms.map((r) => r.id).sort()).toEqual(map.buildings.map((b) => b.id).filter((id) => entered.has(id)).sort());
    expect(rooms.length).toBe(18);
  });

  it.each(rooms.map((r) => [r.id, r] as const))('keeps the rows of %s inside its walls, with room to walk between them', (_, r) => {
    expect(r.wide).toBeGreaterThan(1.7);
    for (const q of r.rows) for (const [a, b] of q.parts) { expect(b - a).toBeGreaterThan(5); for (const u of [a, b]) for (const v of [q.v - q.deep / 2, q.v + q.deep / 2]) expect(inside([u, v], r.ring), `${q.kind} at ${u}, ${v}`).toBe(true); }
    for (const v of r.aisles) for (const u of r.crosses) expect(inside([u, v], r.ring), `aisle at ${u}, ${v}`).toBe(true);
    for (const c of r.crosses) for (let v = r.aisles[0]!; v <= r.aisles.at(-1)!; v += 0.5) expect(blocked(r, [c, v])).toBe(false);
  });

  it('has the food court on the side where the map has it', () => {
    for (const lot of map.foodLots.filter((l) => l.building)) { const r = room(lot.building!), at = intoBox((lot as unknown as { at: Point }).at, r.box)[1], mid = (r.v[0] + r.v[1]) / 2; expect(Math.sign(r.rows.find((q) => q.kind === 'food')!.v - mid)).toBe(Math.sign(at - mid)); }
  });
});

describe('the booths of the exhibit halls', () => {
  it('shares out exactly the booths that the simulation has let, by category', () => {
    for (const start of ['today', 'rundown'] as const) {
      const state = fair(start), halls = boothsOfHalls(state, map);
      expect([...halls.keys()]).toEqual(['red-brick-marketplace', 'attic-treasures-market']);
      expect(state.booths.map((_, k) => sum([...halls.values()].map((h) => h.lets[k]!)))).toEqual(state.booths);
      for (const [id, h] of halls) { const list = boothsIn(room(id), h.places, h.lets); expect(list.length).toBe(h.places); expect(h.lets.map((_, k) => list.filter((b) => b.category === k).length)).toEqual(h.lets); expect(list.filter((b) => b.category < 0).length).toBe(h.places - sum(h.lets)); }
    }
  });

  it('opens one hall after another, as the repairs go', () => {
    const at = (hallStage: number, booths: number[]) => [...boothsOfHalls({ booths, hallStage }, map).values()].map((h) => [h.open, sum(h.lets)]), even = (n: number): number[] => Array<number>(10).fill(n / 10);
    expect(at(0, even(50))).toEqual([[50, 50], [0, 0]]);
    expect(at(1, even(100))).toEqual([[100, 100], [0, 0]]);
    expect(at(2, even(160))).toEqual([[160, 160], [0, 0]]);
    expect(at(3, even(220))).toEqual([[160, 160], [60, 60]]);
    // With half of them let, every open hall is half empty.
    expect(at(3, even(110))).toEqual([[160, 80], [60, 30]]);
  });

  it('follows another mix', () => {
    const booths = [40, 0, 20, 30, 10, 20, 30, 30, 20, 20], halls = boothsOfHalls({ booths, hallStage: 3 }, map);
    for (const h of halls.values()) { expect(h.lets[1]).toBe(0); expect(h.lets[0]! / sum(h.lets)).toBeCloseTo(40 / 220, 1); }
  });

  it('puts no booth in another or outside its row', () => {
    for (const [id, h] of boothsOfHalls(fair('today'), map)) {
      const r = room(id), list = boothsIn(r, h.places, h.lets);
      list.forEach((b, i) => {
        expect(r.rows.some((q) => q.kind === 'booths' && Math.abs(b.v - q.v) + b.deep / 2 <= q.deep / 2 + 1e-6 && q.parts.some(([a, c]) => b.u - b.wide / 2 >= a - 1e-6 && b.u + b.wide / 2 <= c + 1e-6))).toBe(true);
        expect(b.wide).toBeGreaterThan(4);
        for (const c of list.slice(i + 1)) expect(Math.abs(b.u - c.u) >= (b.wide + c.wide) / 2 - 1e-6 || Math.abs(b.v - c.v) >= (b.deep + c.deep) / 2 - 1e-6).toBe(true);
      });
    }
  });
});

describe('the concert hall', () => {
  const hall = room('starlight-pavilion'), seats = seatsOf(hall, SEATS);

  it('has every seat of the simulation, in rows that look at the stage', () => {
    expect(seats.length).toBe(T.concerts.seats);
    expect(seatRows(hall, SEATS).pitch).toBeGreaterThan(0.65);
    const own = new Set(seats.map(([u, v]) => `${u.toFixed(2)},${v.toFixed(2)}`));
    expect(own.size).toBe(SEATS);
    for (const [u, v] of seats) expect(hall.rows.some((q) => Math.abs(v - q.v) <= q.deep / 2 && u >= q.parts[0]![0] - 0.01 && u <= q.parts[0]![1] + 0.01)).toBe(true);
  });

  it('is full only of those whom the simulation has sold a seat, on a booked night, once its doors are open', () => {
    const day = new DayController({ ...DEFAULT_SETTINGS, start: 'today' });
    for (const d of [0, 4, 5, 7]) {
      day.open(d); day.goTo(5);
      expect(concertNow(day)).toBe(null);
      day.goTo(9); expect(concertNow(day)).toBe(null);
      day.goTo(10.5);
      const on = concertNow(day), sold = day.state.inputs.tickets;
      if (sold > 0) { expect(on!.people).toBe(Math.min(SEATS, Math.round(sold))); expect(on!.since).toBeCloseTo(1.5); } else expect(on).toBe(null);
      day.goTo(14); expect(concertNow(day)).toBe(null);
    }
    day.open(5); day.goTo(10.5); expect(day.state.inputs.hallGuests).toBe(0);
  });
});

describe('when a roof comes off', () => {
  const at = (r: Room, height: number, x = r.box.x, z = r.box.z) => ({ x, z, height, turn: 0 }), red = rooms.findIndex((r) => r.id === 'red-brick-marketplace'), { open, shut } = INSIDES;
  it('opens the building under a close view, and closes it a little later than it opened', () => {
    const r = rooms[red]!;
    expect(roomOn(rooms, at(r, open), 1.6, -1)).toBe(red);
    expect(roomOn(rooms, at(r, open + 1), 1.6, -1)).toBe(-1);
    expect(roomOn(rooms, at(r, shut), 1.6, red)).toBe(red);
    expect(roomOn(rooms, at(r, shut + 1), 1.6, red)).toBe(-1);
    // On a phone the narrow side counts.
    expect(roomOn(rooms, at(r, open * 2), 0.5, -1)).toBe(red);
    // Over open ground no roof is off.
    expect(roomOn(rooms, at(r, 40, 0, 0), 1.6, red)).toBe(-1);
  });
  it('opens it from further off while its panel is open', () => {
    const r = rooms[red]!;
    expect(roomOn(rooms, at(r, 140), 1.6, -1, r.id)).toBe(red);
    expect(roomOn(rooms, at(r, 140), 1.6, -1, 'harvest-center')).toBe(-1);
  });
  it('opens one at a time, for every building', () => { rooms.forEach((r, k) => expect(roomOn(rooms, at(r, 60), 1.6, -1)).toBe(k)); });
});

describe('the ways of the guests inside', () => {
  it.each(rooms.map((r) => [r.id, r] as const))('lead from every door of %s to any aisle and never through what stands there', (_, r) => {
    const doors = doorsOf(r);
    expect(doors.length).toBeGreaterThan(0);
    for (const d of doors) r.aisles.forEach((v, aisle) => {
      for (let k = 0; k <= 10; k++) {
        const u = r.crosses[0]! + ((r.crosses.at(-1)! - r.crosses[0]!) * k) / 10, way = wayIn(r, d, aisle, u);
        expect(way[0]).toEqual(d); expect(way.at(-1)![0]).toBeCloseTo(u); expect(way.at(-1)![1]).toBeCloseTo(v);
        way.slice(1).forEach((q, i) => { const p = way[i]!, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5); for (let t = 0; t <= n; t++) expect(blocked(r, [p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n]), `${d} to ${u}, ${v}`).toBe(false); });
      }
    });
  });

  it('bring everybody back to their door in time, in one unbroken walk', () => {
    for (const r of rooms) for (const d of doorsOf(r)) for (let seed = 1; seed < 40; seed++) {
      const seconds = 2 + ((seed * 17) % 160), legs = stayIn(r, d, seed, seconds, 1.1);
      expect(legs[0]!.from).toEqual(d); expect(legs.at(-1)!.to).toEqual(d);
      expect(legs.at(-1)!.t1).toBeLessThan(seconds + 0.01);
      expect(legs.at(-1)!.t1).toBeGreaterThan(seconds - 0.01);
      legs.slice(1).forEach((l, i) => { expect(l.t0).toBeCloseTo(legs[i]!.t1); expect(l.from).toEqual(legs[i]!.to); });
      for (const l of legs) expect(blocked(r, l.to)).toBe(false);
      const half = legAt(legs, seconds / 2); expect(legAt(legs, seconds / 2)).toEqual(half); expect(blocked(r, half.at)).toBe(false);
    }
  });
});
