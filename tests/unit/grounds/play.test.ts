import { describe, expect, it } from 'vitest';
import { MeshBasicMaterial, Matrix4, Vector3 } from 'three';
import { GAMES } from '../../../src/grounds/games.ts';
import { StallPlay, balloonSize, bottleAt, hitAgo, raceAt, raceClock, stackDown, throwAt, winnerOf } from '../../../src/grounds/play.ts';
import { ROW, playSpots } from '../../../src/grounds/stalls.ts';

const T = ROW.times, race = T.race, whole = race.wait + race.run + race.won + race.back, lanes = ROW.water.lanes;

describe('the water race', () => {
  it('waits, runs, shows its winner and goes back, over and over', () => {
    expect(raceClock(0)).toEqual({ part: 'wait', share: 0, race: 0 });
    expect(raceClock(race.wait + race.run / 2).part).toBe('run');
    expect(raceClock(whole - 0.01).part).toBe('back');
    expect(raceClock(whole * 3 + 0.01)).toMatchObject({ part: 'wait', race: 3 });
  });
  it('has one winner, whose marker reaches the top, and no marker that goes back while it runs', () => {
    for (let r = 0; r < 12; r++) {
      const start = r * whole + race.wait, won = winnerOf(r, lanes, 4);
      for (let lane = 0; lane < lanes; lane++) {
        let last = 0;
        for (let t = 0; t < race.run; t += 0.2) { const { high, jet } = raceAt(start + t, lane, lanes, 4); expect(jet).toBe(true); expect(high).toBeGreaterThanOrEqual(last - 1e-9); expect(high).toBeLessThanOrEqual(1); last = high; }
        const end = raceAt(start + race.run + 0.1, lane, lanes, 4);
        if (lane === won) expect(end.high).toBe(1); else expect(end.high).toBeLessThan(0.95);
        expect(end.jet).toBe(false);
      }
    }
    expect(new Set(Array.from({ length: 40 }, (_, r) => winnerOf(r, lanes, 4))).size).toBeGreaterThan(5);
  });
  it('gives the same picture for the same second', () => { for (const t of [3, 9.7, 200.4]) expect(raceAt(t, 2, lanes, 7)).toEqual(raceAt(t, 2, lanes, 7)); });
});

describe('throws', () => {
  it('reach every target in turn', () => { for (const n of [3, 5, 6, 7, 9]) expect(new Set(Array.from({ length: n * 3 }, (_, k) => throwAt((k + 0.5) * T.throw, n).target)).size, `${n}`).toBe(n); });
  it('hit when they land and not before', () => {
    const { target } = throwAt(T.throw * 4 + 0.1, 6);
    expect(hitAgo(T.throw * 4 + T.fly + 0.05, target, 6)).toBeCloseTo(0.05);
    expect(hitAgo(T.throw * 4 + T.fly - 0.05, target, 6)).toBeGreaterThan(1);
    expect(hitAgo(0, 0, 6)).toBe(Infinity);
  });
  it('burst a balloon, which is whole again later', () => {
    expect(balloonSize(Infinity, 9)).toBe(1);
    expect(balloonSize(T.burst / 2, 9)).toBeGreaterThan(1);
    expect(balloonSize(T.burst + 0.1, 9)).toBe(0);
    expect(balloonSize(T.throw * 3 + T.blow, 9)).toBe(1);
  });
  it('knock a stack down, which is set up again before its next turn', () => {
    expect(stackDown(0)).toBe(0); expect(stackDown(T.fall)).toBe(1); expect(stackDown(Infinity)).toBe(0);
    expect(stackDown(T.throw * 3)).toBe(0);
    for (let k = 0; k < 5; k++) { expect(bottleAt(k, 0)).toMatchObject({ tip: expect.closeTo(0) as number }); const down = bottleAt(k, 1); expect(Math.abs(down.tip)).toBeGreaterThan(1.4); expect(down.y).toBeGreaterThan(0); }
  });
});

describe('what moves on the stalls', () => {
  const kinds = Object.keys(GAMES.sizes), stalls = kinds.map((kind, i) => ({ kind, area: '', x: i * 20, z: 0, turn: i }));
  const seen = { x: 60, z: 0, heading: 0, across: 400, along: 400, height: 60 };
  const spots = (play: StallPlay): string => JSON.stringify(play.meshes.map((m) => [...m.instanceMatrix.array].map((v) => Math.round(v * 1e4))));
  const play = new StallPlay(stalls, new MeshBasicMaterial());
  const pose = (t: number, still: boolean): string => { play.pose(t, still, seen); return spots(play); };
  it('takes one mesh for each kind of thing, however many stalls there are', () => {
    expect(play.meshes.length).toBeLessThanOrEqual(7);
    expect(new StallPlay([...stalls, ...stalls], new MeshBasicMaterial()).meshes).toHaveLength(play.meshes.length);
  });
  it('moves with the clock, and stays put while motion is off', () => { expect(pose(5, false)).not.toBe(pose(6, false)); expect(pose(5, false)).toBe(pose(5, false)); expect(pose(5, true)).toBe(pose(6, true)); });
  it('keeps every moving part over the ground, within a stall and its players', () => {
    const m = new Matrix4(), v = new Vector3();
    for (const t of [0.2, 3.1, 7.7, 12.4]) { pose(t, false); for (const mesh of play.meshes) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (m.elements[0] === 0 && m.elements[5] === 0) continue; const near = Math.min(...stalls.map((s) => Math.hypot(s.x - v.x, s.z - v.z))); expect(near, mesh.name).toBeLessThan(8.5); expect(v.y, mesh.name).toBeGreaterThan(0); } }
  });
  it('belongs to the new stalls only', () => { for (const kind of kinds) { const s = playSpots(kind), n = s.balloons.length + s.stacks.length + s.pegs.length + s.lanes.length; if (['balloons', 'bottles', 'water-race', 'three-games'].includes(kind)) expect(n, kind).toBeGreaterThan(5); else expect(n, kind).toBe(0); } });
});
