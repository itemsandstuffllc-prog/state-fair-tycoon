import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { along, foodUnder, gait, groundUnder, Herd, standsClear, wayTo } from '../../../src/grounds/herd.ts';
import type { Beast } from '../../../src/grounds/herd.ts';
import { pensOf } from '../../../src/grounds/layout.ts';
import { BODIES, breedOf, cornerAt, framePicture, FRAMES, hideOf, rowOf, secondsOf } from '../../../src/grounds/livestock.ts';
import type { ClipName } from '../../../src/grounds/livestock.ts';
import { companyOf } from '../../../src/grounds/cast.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { cornersOf, FARM } from '../../../src/grounds/pens.ts';
import { inside } from '../../../src/grounds/shapes.ts';

const map = sceneMap(readMap(data)), pens = pensOf(map), picture = framePicture(), CLIPS: ClipName[] = ['Idle', 'Walk', 'Eat', 'Call'], LIFE = FARM.life, KINDS = Object.keys(FARM.kinds);
const count = (herd: Herd, barn: string): Record<string, number> => { const out: Record<string, number> = {}; for (const b of herd.beasts) if (pens[b.pen]!.barn === barn) out[b.kind] = (out[b.kind] ?? 0) + 1; return out; };
/** Where every animal is, to the millimetre. */
const all = (herd: Herd, still = false): number[][] => herd.beasts.map((b) => Object.values(herd.show(b, still)).map((n: number) => +n.toFixed(3)));

describe('the baked animals on the page', () => {
  it('unpack to triangles whose corners all exist, each used', () => {
    for (const kind of BODIES) { const h = hideOf(kind), ids = new Set(Array.from(h.of, (_, i) => i)); expect(new Set(h.faces.subarray(0, h.full)), kind).toEqual(ids); expect([...h.faces.subarray(h.full)].every((i) => ids.has(i))).toBe(true); expect(h.faces.length).toBe(h.full + h.far); if (h.colors) expect(h.colors.every((c) => c.length === 3)).toBe(true); }
  });
  it('stand on the ground and stay in the room they are said to take, all through every clip', () => {
    for (const kind of BODIES) {
      const h = hideOf(kind), { room } = breedOf(kind);
      let low = 9, front = 0, back = 0, side = 0;
      for (const clip of CLIPS) for (let t = 0; t <= 1; t += 0.11) for (let i = 0; i < h.of.length; i += 3) { const [x, y, z] = cornerAt(h, picture, i, rowOf(kind, clip, secondsOf(kind, clip) * t)); low = Math.min(low, y); front = Math.max(front, z); back = Math.max(back, -z); side = Math.max(side, Math.abs(x)); }
      expect(Math.abs(low), kind).toBeLessThan(0.02);
      expect(front, kind).toBeLessThan(room.front + 0.02); expect(back, kind).toBeLessThan(room.back + 0.02); expect(side, kind).toBeLessThan(room.side + 0.02);
    }
  });
  it('have one row for each frame, none shared', () => {
    const rows = BODIES.filter((b, i) => BODIES.findIndex((c) => rowOf(c, 'Idle', 0) === rowOf(b, 'Idle', 0)) === i).flatMap((k) => CLIPS.flatMap((c) => [rowOf(k, c, 0), rowOf(k, c, 99)]));
    expect(rows[0]).toBe(0); expect(rows.at(-1)).toBe(FRAMES - 1);
    for (let i = 1; i < rows.length; i++) expect(rows[i]! - rows[i - 1]!).toBeGreaterThanOrEqual(1);
    expect(picture.height).toBe(FRAMES + 1); expect(picture.height).toBeLessThanOrEqual(2048);
  });
});

describe('walking', () => {
  it('covers its speed times the time its clip has played, at each kind\'s own speed and size', () => {
    const herd = new Herd(pens), seen = new Map<string, number>();
    for (let t = 0; t < 240; t += 0.5) {
      herd.advance(t);
      for (const b of herd.beasts) {
        if (herd.doing(b) !== 'Walk' || t - b.act.from < LIFE.ramp || b.act.to - t < LIFE.ramp + 0.25) continue;
        const a = herd.spotOf(b), later = along(b.act.way!, gait(t + 0.25 - b.act.from, b.act.to - b.act.from) * breedOf(b.body).speed * b.scale), gone = Math.hypot(later.u - a.u, later.v - a.v);
        // Round a bend the straight distance is a little less than the way walked.
        const want = breedOf(b.body).speed * b.scale * 0.25;
        expect(gone).toBeLessThan(want + 1e-6); expect(gone).toBeGreaterThan(want * 0.97);
        seen.set(b.kind, (seen.get(b.kind) ?? 0) + 1);
      }
    }
    expect([...seen.keys()].sort()).toEqual([...KINDS].sort());
  });
  it('starts and ends gently, and plays its clip for just the way there', () => {
    expect(gait(0, 5)).toBe(0); expect(gait(5, 5)).toBeCloseTo(5 - LIFE.ramp); expect(gait(9, 5)).toBeCloseTo(5 - LIFE.ramp);
    expect(gait(2.5, 5) - gait(2.4, 5)).toBeCloseTo(0.1); expect(gait(0.1, 5)).toBeLessThan(0.05); expect(5 - LIFE.ramp - gait(4.9, 5)).toBeLessThan(0.05);
  });
  it('goes round a bend to look where it is going, then straight there', () => {
    for (const [u, v] of [[4, 1], [-3, 2], [2, -5], [0, 6], [-4, -4]] as const) {
      const way = wayTo({ u: 0.5, v: -0.5, turn: 0.7 }, u, v, 0.8)!, end = along(way, way.bend + way.ahead);
      expect(end.u).toBeCloseTo(u); expect(end.v).toBeCloseTo(v);
      for (let s = 0; s < way.bend + way.ahead - 0.01; s += 0.01) { const a = along(way, s), b = along(way, s + 0.01); expect(Math.hypot(a.u - b.u, a.v - b.v)).toBeCloseTo(0.01, 4); expect(Math.abs(b.turn - a.turn)).toBeLessThan(0.027); }
    }
    expect(wayTo({ u: 0, v: 0, turn: 0 }, 0.8, 0.1, 0.8)).toBeNull();
  });
});

describe('the herd over a long time', () => {
  it('never leaves a pen, and never stands in a fence, a trough, a bale or another animal', () => {
    const herd = new Herd(pens), away = new Map<Beast, number>(), first = new Map(herd.beasts.map((b) => [b, herd.spotOf(b)]));
    for (let t = 0; t < 900; t += 0.9) {
      herd.advance(t, t > 600);
      const bodies = herd.beasts.map((b) => groundUnder(b.body, b.scale, herd.spotOf(b)));
      herd.beasts.forEach((b, i) => {
        if (!standsClear(pens[b.pen]!, b.body, b.scale, herd.spotOf(b))) throw new Error(`a ${b.kind} touches something in ${pens[b.pen]!.barn} at ${t}`);
        for (let j = i + 1; j < bodies.length && herd.beasts[j]!.pen === b.pen; j++) for (const [u, v, r] of bodies[i]!) for (const [x, y, q] of bodies[j]!) if (Math.hypot(u - x, v - y) < r + q - 0.02) throw new Error(`two in ${pens[b.pen]!.barn} touch at ${t}`);
        const at = herd.spotOf(b), from = first.get(b)!;
        away.set(b, Math.max(away.get(b) ?? 0, Math.hypot(at.u - from.u, at.v - from.v)));
      });
    }
    for (const b of herd.beasts) { const { x, z } = herd.show(b); expect(inside([x, z], cornersOf(pens[b.pen]!))).toBe(true); }
    // Those in the yards do get about.
    const yard = [...away].filter(([b]) => pens[b.pen]!.yard);
    expect(yard.filter(([, d]) => d > 1).length / yard.length).toBeGreaterThan(0.7);
  });
  it('lowers its mouth into the trough, not through it and not beside it', () => {
    const herd = new Herd(pens), fed = new Set<string>(), hides = new Map(BODIES.map((b) => [b, hideOf(b)])), heads = new Map([...hides].map(([b, h]) => [b, Array.from(h.of, (_, i) => i).filter((i) => cornerAt(h, picture, i, rowOf(b, 'Eat', breedOf(b).graze.from + 0.5))[2] > breedOf(b).chest)]));
    for (let t = 3; t < 400; t += 9) {
      herd.advance(t);
      for (const b of herd.beasts) {
        const { act } = b, pen = pens[b.pen]!, on = foodUnder(pen, b.body, b.scale, act.at);
        if (act.clip !== 'Eat') continue;
        expect(act.high).toBe(on);
        const { from, to } = breedOf(b.body).graze, gone = (t - act.from - (on ? LIFE.fade : 0)) * act.rate;
        if (!on || gone < from || gone > to) continue;
        const h = hides.get(b.body)!, { first, second, mix } = herd.show(b);
        let low = 9;
        for (const i of heads.get(b.body)!) { const p = cornerAt(h, picture, i, first), q = cornerAt(h, picture, i, second); low = Math.min(low, (p[1] + (q[1] - p[1]) * mix) * b.scale); }
        expect(low, `${b.body} ${on}`).toBeGreaterThan(on - 0.14); expect(low, `${b.body} ${on}`).toBeLessThan(Math.max(on, breedOf(b.body).mouth.down * b.scale) + 0.3);
        fed.add(b.kind);
      }
    }
    for (const kind of ['cow', 'horse', 'sheep', 'goat', 'chicken']) expect([...fed]).toContain(kind);
  });
  it('is mostly calm by day, and stands at night', () => {
    const herd = new Herd(pens), shares = (night: boolean, from: number): Record<string, number> => { const out: Record<string, number> = { Idle: 0, Walk: 0, Eat: 0, Call: 0 }; let n = 0; for (let t = from; t < from + 300; t += 3) { herd.advance(t, night); for (const b of herd.beasts) { out[herd.doing(b)]!++; n++; } } return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v / n])); };
    const day = shares(false, 0), night = shares(true, 360);
    expect(day.Walk).toBeLessThan(0.15); expect(day.Walk).toBeGreaterThan(0.01); expect(day.Eat).toBeGreaterThan(0.25); expect(day.Idle).toBeGreaterThan(0.25); expect(day.Call).toBeLessThan(0.05); expect(day.Call).toBeGreaterThan(0.001);
    expect(night.Idle).toBeGreaterThan(0.75); expect(night.Eat).toBeGreaterThan(0.01); expect(night.Walk).toBeLessThan(0.02);
  });
  it('keeps no two neighbours in step', () => {
    const herd = new Herd(pens);
    let same = 0, pairs = 0;
    for (let t = 1; t < 120; t += 4) {
      herd.advance(t);
      herd.beasts.forEach((b, i) => { const n = herd.beasts[i + 1]; if (!n || n.pen !== b.pen || n.kind !== b.kind) return; pairs++; if (Math.abs(herd.show(b).second - herd.show(n).second) < 0.2) same++; });
    }
    expect(same / pairs).toBeLessThan(0.03);
  });
  it('moves without a jump: no place or turn changes by more than a step from one picture to the next', () => {
    const herd = new Herd(pens);
    let last = all(herd);
    for (let t = 0; t < 60; t += 1 / 30) {
      herd.advance(t);
      const now = all(herd);
      now.forEach((s, i) => { const [x, , z, turn] = s as [number, number, number, number], o = last[i]!; if (t > 0 && (Math.hypot(x - o[0]!, z - o[2]!) > (breedOf(herd.beasts[i]!.body).speed * herd.beasts[i]!.scale) / 30 + 0.002 || Math.abs(turn - o[3]!) > 0.06)) throw new Error(`a ${herd.beasts[i]!.kind} jumps at ${t}`); });
      last = now;
    }
  });
});

describe('the same herd each time', () => {
  it('comes from the same seed, whatever steps the clock takes, and another seed gives another', () => {
    const a = new Herd(pens, 7), b = new Herd(pens, 7), c = new Herd(pens, 8), looks = (h: Herd): string => h.beasts.map((q) => `${q.body}${q.look}`).join();
    expect(all(a)).toEqual(all(b)); expect(looks(a)).toBe(looks(b)); expect(looks(a)).not.toBe(looks(c));
    a.advance(50);
    for (let t = 0; t <= 50; t += 0.37) b.advance(t);
    b.advance(50);
    expect(all(a)).toEqual(all(b));
    a.advance(80); a.advance(50);
    expect(all(a)).toEqual(all(b));
  });
  it('holds still with motion off, standing or eating, each in its own pose', () => {
    const herd = new Herd(pens);
    herd.advance(33);
    const still = all(herd, true);
    expect(all(herd, true)).toEqual(still);
    herd.beasts.forEach((b, i) => { const [, , , , first, second] = still[i]!; if (!b.act.high) expect(first).toBe(second); const from = rowOf(b.body, 'Walk', 0), to = rowOf(b.body, 'Walk', 99), call = rowOf(b.body, 'Call', 0); expect(first! >= from && first! <= to).toBe(false); expect(first!).toBeLessThan(call); });
    for (const kind of ['sheep', 'pig']) { const rows = herd.beasts.flatMap((b, i) => (b.kind === kind ? [still[i]![4]!.toFixed(1)] : [])); expect(new Set(rows).size, kind).toBeGreaterThan(rows.length * 0.5); }
  });
});

describe('which animals are where', () => {
  const herd = new Herd(pens);
  it('follows what each barn is for', () => {
    expect(Object.keys(count(herd, 'woolly-barn'))).toEqual(['sheep']);
    expect(Object.keys(count(herd, 'long-stable-complex'))).toEqual(['horse']);
    expect(Object.keys(count(herd, 'prairie-stock-center'))).toEqual(['cow']);
    expect(Object.keys(count(herd, 'happy-hog-barn'))).toEqual(['pig']);
    expect(Object.keys(count(herd, 'hutch-coop-pavilion')).sort()).toEqual(['chicken', 'duck', 'goat', 'goose', 'rabbit']);
    expect(Object.keys(count(herd, 'cluck-oink-yard')).sort()).toEqual(['alpaca', 'chicken', 'donkey', 'duck', 'pig']);
    expect(Object.keys(count(herd, 'young-sprouts-discovery-barn')).sort()).toEqual(['alpaca', 'goat', 'rabbit']);
    const donkeys = herd.beasts.filter((b) => b.kind === 'donkey').length;
    expect(donkeys).toBeGreaterThan(0); expect(donkeys).toBeLessThan(3);
    expect(new Set(herd.beasts.map((b) => b.kind))).toEqual(new Set(KINDS));
  });
  it('gives a pen one or two coats, and at most a few of the rare bodies', () => {
    pens.forEach((_, p) => { const mine = herd.beasts.filter((b) => b.pen === p); for (const kind of new Set(mine.map((b) => b.kind))) { const { few } = companyOf(kind, 'realistic'), own = mine.filter((b) => b.kind === kind); expect(new Set(own.filter((b) => b.body !== few?.body).map((b) => `${b.body}${b.look}`)).size).toBeLessThan(3); expect(own.filter((b) => b.body === few?.body).length).toBeLessThanOrEqual(few?.most ?? 0); } });
  });
  it('fills the pens without crowding them, a few hundred in all', () => { expect(herd.beasts.length).toBeGreaterThan(250); expect(herd.beasts.length).toBeLessThan(600); });
});
