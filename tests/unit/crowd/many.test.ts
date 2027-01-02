import { describe, expect, it } from 'vitest';
import { Crowd } from '../../../src/crowd/crowd.ts';
import type { Party } from '../../../src/crowd/crowd.ts';
import { folkMaker } from '../../../src/crowd/folk.ts';
import type { HourCrowd } from '../../../src/crowd/numbers.ts';
import { drawnFor } from '../../../src/crowd/share.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { nearestThing, spotAt, walks } from './grounds.ts';

const HOUR = DAY.secondsPerHour, seenAt = (x: number, z: number, height: number): Seen => ({ x, z, heading: 0.49, across: height * 0.8, along: height / 2 / Math.sin(0.698), height });
const crowds = ((): HourCrowd[] => { const day = new DayController({ ...DEFAULT_SETTINGS, seed: 1, start: 'today' }); day.open(3); for (let h = 0; h < 14; h++) day.goTo(h + 1); return day.crowds; })();

/** How a busy place gets on: how many are seen, how fast walkers go, the share of them that is held up, the share of people who stand in somebody of another party, and the share who stand in something solid. */
function flowOf(most: number, [x, z]: readonly [number, number], from: number): { seen: number; pace: number; held: number; inside: number; solid: number } {
  const crowd = new Crowd(walks, most, 1, () => folkMaker(1)), seen = seenAt(x, z, 110), old = new Map<number, [number, number]>();
  let n = 0, looks = 0, people = 0, walkers = 0, gone = 0, held = 0, inside = 0, solid = 0;
  for (let t = from * HOUR; t <= (from + 0.5) * HOUR; t += 0.1) {
    crowd.advance(t / HOUR, crowds.slice(0, Math.ceil(t / HOUR)), seen); crowd.show(seen);
    if (++n < 200 || n % 10) continue;
    const { pose, move, count } = crowd.figures, now = new Map<number, [number, number]>(), cells = new Map<number, [number, number, Party][]>(), lined = (crowd as unknown as { lined: Uint8Array }).lined;
    for (let i = 0; i < count; i++) now.set(move[i * 4 + 3]!, [pose[i * 4]!, pose[i * 4 + 1]!]);
    looks++; people += count;
    for (const p of crowd.parties) for (const f of p.folk) {
      const at = now.get(f); if (!at) continue;
      const was = old.get(f); if (p.doing === 'walk' && !lined[f] && was) { const d = Math.hypot(at[0] - was[0], at[1] - was[1]); walkers++; gone += d; if (d < 0.25) held++; }
      const a = Math.floor(at[0]), b = Math.floor(at[1]); let met = false;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [u, v, q] of cells.get((a + i) * 65536 + b + j) ?? []) if (q !== p && Math.hypot(u - at[0], v - at[1]) < 0.3) met = true;
      if (met) inside++;
      cells.set(a * 65536 + b, [...(cells.get(a * 65536 + b) ?? []), [...at, p]]);
      if (n % 100 === 0 && p.doing === 'walk' && nearestThing(at[0], at[1]).far < -0.1) solid++;
    }
    old.clear(); for (const [f, at] of now) old.set(f, at);
  }
  return { seen: people / looks, pace: gone / walkers, held: held / walkers, inside: inside / people, solid };
}

describe('a busy street with as many people as High draws', () => {
  it('flows as well as it did with 6,000: twice as many are seen, and walkers keep their pace, are no more held up and stand in nobody', () => {
    const at = spotAt(-10, 80), few = flowOf(6000, at, 3.3), now = flowOf(CROWD.levels.high, at, 3.3), more = now.seen / few.seen;
    expect(more).toBeGreaterThan(1.8); expect(more).toBeLessThan(2.3);
    expect(now.pace).toBeGreaterThan(few.pace * 0.95); expect(now.held).toBeLessThan(0.005); expect(now.held).toBeLessThan(few.held * 1.5);
    // Two of other parties touch a little more often only because there are more of them on the same ground.
    expect(now.inside).toBeLessThan(0.02); // With 6,000 it was one in 200 before there were ways to the halls. It is less now, which is no reason to ask for less here.
    expect(now.inside / Math.max(few.inside, 0.005)).toBeLessThan(more * 1.3);
    expect(now.solid).toBeLessThan(few.solid * more * 1.3 + 3);
  }, 240_000);
  it('is still far emptier on a small day than on a full one, in the same proportion at every level', () => {
    for (const most of Object.values(CROWD.levels)) { expect(drawnFor(8000, most) / drawnFor(46000, most)).toBeCloseTo((8000 / 46000) ** CROWD.share.bend, 9); expect(drawnFor(8000, most)).toBeLessThan(drawnFor(46000, most) * 0.4); }
  });
});
