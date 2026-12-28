import { describe, expect, it } from 'vitest';
import type { Point } from '../../../src/grounds/map.ts';
import { cableHeight, chairAt, chairCount, dropHeight, onLoop, roundCorners, turnAt, trolleyAt } from '../../../src/grounds/motion.ts';
import { lengthOf } from '../../../src/grounds/shapes.ts';
import { MOTION, STYLE } from '../../../src/grounds/style.ts';

const line: Point[] = [[0, 0], [0, 700]], { apart, low, height } = STYLE.lift;
const loop: Point[] = [[0, 0], [200, 0], [200, 100], [0, 100]];
const far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('rides in motion', () => {
  it('turns a ride once in its own time, the same way for the same second', () => {
    const { wheel } = MOTION.turning;
    expect(turnAt('wheel', 0)).toBe(0);
    expect(turnAt('wheel', wheel / 4)).toBeCloseTo(Math.PI / 2);
    expect(turnAt('wheel', wheel * 7.5)).toBeCloseTo(Math.PI);
    expect(turnAt('wheel', 12.3)).toBe(turnAt('wheel', 12.3));
    expect(turnAt('wheel', 0, 0.5)).toBeCloseTo(Math.PI);
  });
  it('gives a ride with no time of its own no turn', () => { expect(turnAt('funhouse', 100)).toBe(0); });
  it('lifts the drop tower slowly, holds it, and lets it fall', () => {
    const { low: bottom, high, rise, hold, fall, rest } = MOTION.drop, all = rise + hold + fall + rest;
    expect(dropHeight(0)).toBe(bottom);
    expect(dropHeight(rise + hold / 2)).toBe(high);
    expect(dropHeight(rise + hold + fall)).toBeCloseTo(bottom);
    expect(dropHeight(all - 0.01)).toBeCloseTo(bottom);
    expect(dropHeight(all * 3 + 4)).toBeCloseTo(dropHeight(4));
    for (let t = 0; t < all * 2; t += 0.1) { expect(dropHeight(t)).toBeGreaterThanOrEqual(bottom - 1e-9); expect(dropHeight(t)).toBeLessThanOrEqual(high + 1e-9); }
    expect(fall).toBeLessThan(rise / 4);
  });
});

describe('the chairlift', () => {
  const count = chairCount(line);
  it('lifts the cable out of each station and never lets it touch the ground', () => {
    expect([cableHeight(0, 720), cableHeight(720, 720)]).toEqual([low, low]);
    expect(Math.min(...Array.from({ length: 721 }, (_, d) => cableHeight(d, 720)))).toBe(low);
    expect(cableHeight(360, 720)).toBeGreaterThan(height - 1);
  });
  it('sends chairs out on one side and back on the other, facing the way they go', () => {
    const quarter = 350 / MOTION.chairs.speed, out = chairAt(line, 0, count, quarter), back = chairAt(line, 0, count, quarter + (700 + Math.PI * apart) / MOTION.chairs.speed);
    expect(out.z).toBeCloseTo(350); expect(back.z).toBeCloseTo(350);
    expect(Math.abs(out.x)).toBeCloseTo(apart); expect(out.x).toBeCloseTo(-back.x);
    expect(Math.cos(out.turn)).toBeCloseTo(1); expect(Math.cos(back.turn)).toBeCloseTo(-1);
  });
  it('spaces the chairs evenly at any second, also round the wheels', () => {
    const around = 2 * 700 + 2 * Math.PI * apart, gap = around / count;
    expect(gap).toBeGreaterThan(STYLE.lift.chairEvery * 0.9);
    // Chair k is where chair 0 will be after k gaps.
    for (const k of [1, 17, count - 1]) for (const t of [0, 63.7]) { const a = chairAt(line, k, count, t), b = chairAt(line, 0, count, t + (k * gap) / MOTION.chairs.speed); expect(far([a.x, a.z], [b.x, b.z])).toBeLessThan(1e-6); expect(a.y).toBeCloseTo(b.y); }
  });
  it('moves without a jump, at a walking pace, with the seat low enough to board at each station', () => {
    let last = chairAt(line, 0, count, 0);
    for (let t = 0.5; t < (2 * 700 + 2 * Math.PI * apart) / MOTION.chairs.speed + 1; t += 0.5) {
      const now = chairAt(line, 0, count, t);
      expect(far([now.x, now.z], [last.x, last.z])).toBeLessThan(MOTION.chairs.speed * 0.5 + 0.01);
      if (now.z < -0.01 || now.z > 700.01) expect(now.y).toBe(low);
      last = now;
    }
    expect(low - STYLE.lift.seat).toBeGreaterThan(0.3); expect(low - STYLE.lift.seat).toBeLessThan(0.7);
  });
});

describe('the tractor', () => {
  const route = { line: roundCorners(loop, 9), stop: 40 }, length = onLoop(route.line, 0).length, { wait, speed, hitch } = MOTION.trolley;
  it('rounds the corners of its loop and comes back to its start', () => {
    expect(route.line[0]).toEqual(route.line.at(-1));
    expect(lengthOf(route.line)).toBeLessThan(600); expect(lengthOf(route.line)).toBeGreaterThan(560);
    expect(Math.min(...route.line.map((p) => far(p, [200, 0])))).toBeGreaterThan(3);
  });
  it('waits at its stop, then drives off', () => {
    const start = trolleyAt(route, 0), waiting = trolleyAt(route, wait - 0.1), off = trolleyAt(route, wait + 10);
    expect(start.stopped).toBe(true); expect(waiting).toEqual(start);
    expect(start.at).toEqual(onLoop(route.line, 40).at);
    expect(off.stopped).toBe(false); expect(far(off.at, start.at)).toBeGreaterThan(10);
  });
  it('comes round to the same stop each time, without a jump and never too fast', () => {
    const lap = trolleyAt(route, 0).lap;
    expect(trolleyAt(route, lap * 3 + 5)).toEqual(trolleyAt(route, 5));
    expect(lap).toBeGreaterThan(wait + length / speed);
    let last = trolleyAt(route, 0);
    for (let t = 0.25; t < lap + 1; t += 0.25) { const now = trolleyAt(route, t); expect(far(now.at, last.at)).toBeLessThan(speed * 0.25 + 0.01); expect(Math.cos(now.turn - last.turn)).toBeGreaterThan(0.95); last = now; }
  });
  it('faces along the loop and pulls the wagon a hitch behind', () => {
    const t = wait + 20, tractor = trolleyAt(route, t), wagon = trolleyAt(route, t, hitch);
    expect(Math.sin(tractor.turn)).toBeCloseTo(1);
    expect(tractor.at[0] - wagon.at[0]).toBeCloseTo(hitch);
  });
});
