import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import map from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { GAMES, drawStalls } from '../../../src/grounds/games.ts';
import { stallsOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { StallPlay, duckAt, lateOf, liftAt, ponyAt, raceClock, winnerOf } from '../../../src/grounds/play.ts';
import { ROW, playSpots, ponyBoard, trough } from '../../../src/grounds/stalls.ts';

const R = ROW.times.ponies, D = ROW.times.ducks, whole = R.wait + R.run + R.won + R.back, { ponies, ducks } = { ponies: playSpots('pony-dash').ponies, ducks: playSpots('duck-pond').ducks }, lanes = ponies.length;
const RACES = Array.from({ length: 420 }, (_, r) => r), SEEDS = [1, 5, 7, 13];

describe('the pony race', () => {
  it('waits, runs, shows its winner and goes back, over and over', () => {
    const parts = [0, R.wait + 0.01, R.wait + R.run + 0.01, whole - 0.01, whole + 0.01].map((t) => raceClock(t, R));
    expect(parts.map((p) => p.part)).toEqual(['wait', 'run', 'won', 'back', 'wait']);
    expect(parts.map((p) => p.race)).toEqual([0, 0, 0, 0, 1]);
  });
  it('keeps every pony between the start and the finish, and none turns round while it runs', () => {
    for (const seed of SEEDS) for (let lane = 0; lane < lanes; lane++) {
      let last = 0;
      for (let t = 0; t < whole * 6; t += 0.13) {
        const { along } = ponyAt(t, lane, lanes, seed), { part } = raceClock(t, R);
        expect(along).toBeGreaterThanOrEqual(0); expect(along).toBeLessThanOrEqual(1);
        if (part === 'wait') expect(along).toBe(0);
        if (part === 'run') expect(along).toBeGreaterThanOrEqual(last - 1e-9);
        last = part === 'run' ? along : 0;
      }
    }
  });
  it('has exactly one winner in each race, and it is the one that was drawn', () => {
    for (const seed of SEEDS) for (const r of RACES) {
      const ends = ponies.map((_, k) => ponyAt(r * whole + R.wait + R.run + 0.1, k, lanes, seed).along);
      expect(ends.filter((e) => e === 1)).toHaveLength(1);
      expect(ends.indexOf(1)).toBe(winnerOf(r, lanes, seed));
      expect(ends.filter((e) => e > 0.97)).toHaveLength(1);
    }
  });
  it('favours no lane over a few hundred races', () => {
    // Every lane wins 60 of 420 on average. Four times the spread of a fair draw is about 29.
    for (const seed of SEEDS) { const wins = ponies.map((_, k) => RACES.filter((r) => winnerOf(r, lanes, seed) === k).length); for (const n of wins) { expect(n).toBeGreaterThan(31); expect(n).toBeLessThan(89); } }
  });
  it('changes its leader in nearly every race', () => {
    const leaders = RACES.slice(0, 100).map((r) => new Set(Array.from({ length: 40 }, (_, i) => { const at = ponies.map((_, k) => ponyAt(r * whole + R.wait + (R.run * (i + 4)) / 45, k, lanes, 7).along); return at.indexOf(Math.max(...at)); })).size);
    expect(leaders.filter((n) => n > 1).length).toBeGreaterThan(90);
  });
  it('follows from the time, the lane and the seed alone', () => { for (const t of [3, 9.7, 200.4]) expect(ponyAt(t, 2, lanes, 7)).toEqual(ponyAt(t, 2, lanes, 7)); expect(RACES.some((r) => winnerOf(r, lanes, 7) !== winnerOf(r, lanes, 13))).toBe(true); });
  it('runs in lanes that lie on the board, from the numbers to the finish line', () => {
    const { left, right, lane } = ponyBoard();
    expect(lanes).toBe(GAMES.pony.lanes);
    ponies.forEach((p) => { expect(p.start[0]).toBeGreaterThan(left + 0.3); expect(p.finish[0]).toBeLessThan(right); expect(p.rest[0]).toBeGreaterThan(p.start[0]); expect(p.rest[0]).toBeLessThan(p.finish[0]); expect(p.start.slice(1)).toEqual(p.finish.slice(1)); });
    expect(ponies[1]!.start[1] - ponies[0]!.start[1]).toBeCloseTo(lane * Math.cos(GAMES.pony.lean));
  });
});

/** The three circles that hold a duck, seen from above. */
const hull = (k: number, t: number, seed: number): { x: number; z: number; r: number }[] => { const { at, turn } = duckAt(t, k, seed); return (D.hull as [number, number][]).map(([ahead, r]) => ({ x: at[0] + Math.sin(turn) * ahead, z: at[2] + Math.cos(turn) * ahead, r })); };

describe('the duck pond', () => {
  const { half, back, front } = trough(), n = ducks.length, corner = [half - 0.08, front - 0.04] as const, times = Array.from({ length: 500 }, (_, i) => i * 0.37);
  it('keeps every duck on the water, clear of the edge, but for the one that is lifted over the counter', () => {
    for (const seed of SEEDS) for (const t of times) for (let k = 0; k < n; k++) if (duckAt(t, k, seed).up === 0) for (const c of hull(k, t, seed)) {
      expect(Math.abs(c.x) + c.r).toBeLessThan(half); expect(c.z - c.r).toBeGreaterThan(back); expect(c.z + c.r).toBeLessThan(front);
      // The posts of the front stand in the two corners.
      expect(Math.abs(c.x) + c.r > corner[0] && c.z + c.r > corner[1]).toBe(false);
    }
  });
  it('lets no two of them overlap', () => {
    let least = Infinity;
    for (const seed of SEEDS) for (const t of times) { const all = ducks.map((_, k) => hull(k, t, seed)); for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (const p of all[a]!) for (const q of all[b]!) least = Math.min(least, Math.hypot(p.x - q.x, p.z - q.z) - p.r - q.r); }
    expect(least).toBeGreaterThan(0.02);
  });
  it('carries them all the way round, slowly, with their bills ahead', () => {
    for (const k of [0, 6]) {
      const path = Array.from({ length: 700 }, (_, i) => duckAt(i * 0.1, k, 3));
      expect(Math.max(...path.map((p) => p.at[0]))).toBeGreaterThan(half - 0.6); expect(Math.min(...path.map((p) => p.at[0]))).toBeLessThan(0.6 - half);
      path.slice(1).forEach((p, i) => { const q = path[i]!; if (p.up || q.up) return; const dx = p.at[0] - q.at[0], dz = p.at[2] - q.at[2], step = Math.hypot(dx, dz); expect(step).toBeLessThan(0.05); expect(step).toBeGreaterThan(0.005); expect((dx * Math.sin(p.turn) + dz * Math.cos(p.turn)) / step).toBeGreaterThan(0.8); });
    }
  });
  it('bobs each a little, not all together', () => { const up = (k: number): number[] => times.slice(0, 60).map((t) => duckAt(t, k, 3).bob); for (let k = 0; k < n; k++) { expect(Math.max(...up(k).map(Math.abs))).toBeLessThanOrEqual(D.bob); expect(Math.max(...up(k)) - Math.min(...up(k))).toBeGreaterThan(D.bob); } expect(up(0)).not.toEqual(up(1)); });
  it('lifts one now and then, and sets it back on the water', () => {
    const lifted = new Set<number>(), { every, up, hold, high } = D.lift;
    expect(up * 2 + hold).toBeLessThan(every);
    for (let c = 0; c < 60; c++) {
      const at = (t: number): number[] => ducks.map((_, k) => duckAt(c * every + t, k, 3).up), top = at(up + hold / 2);
      expect(top.filter((v) => v > 0)).toHaveLength(1); expect(Math.max(...top)).toBeCloseTo(high);
      const k = top.indexOf(Math.max(...top)); lifted.add(k);
      expect(liftAt((c + 0.1) * every, 3).duck).toBe(k);
      // It is one of those that pass the players.
      expect(duckAt(c * every + up + hold / 2, k, 3).at[2]).toBeGreaterThan((back + front) / 2);
      for (const t of [0, up * 2 + hold + 0.01, every - 0.01]) expect(Math.max(...at(t))).toBe(0);
    }
    expect(lifted.size).toBeGreaterThan(5);
  });
  it('follows from the time, the number and the seed alone', () => { expect(duckAt(41.3, 4, 3)).toEqual(duckAt(41.3, 4, 3)); expect(duckAt(41.3, 4, 3)).not.toEqual(duckAt(41.3, 4, 4)); });
  it('has nothing of the still stall in the way of the ducks', () => {
    const p = newParts(), s = ROW.scale; let inWay = 0;
    drawStalls(p, [{ kind: 'duck-pond', area: '', x: 0, z: 0, turn: 0 }]);
    const v = p.solid.points.map((q) => q / s), low = GAMES.duck.tank[2]! + 0.03, up = low + 0.42;
    for (let i = 0; i < v.length; i += 9) {
      const a = v.slice(i, i + 3), b = v.slice(i + 3, i + 6), c = v.slice(i + 6, i + 9), long = Math.max(...[[a, b], [b, c], [c, a]].map(([m, o]) => Math.hypot(...m!.map((w, k) => w - o![k]!)))), parts = Math.ceil(long / 0.06);
      for (let m = 0; m <= parts; m++) for (let o = 0; o + m <= parts; o++) { const [x, y, z] = a.map((w, k) => w + ((b[k]! - w) * m) / parts + ((c[k]! - w) * o) / parts) as [number, number, number]; if (Math.abs(x) < half - 0.02 && !(Math.abs(x) > corner[0] && z > corner[1]) && z > back + 0.01 && z < front - 0.01 && y > low && y < up) inWay++; }
    }
    expect(inWay).toBe(0);
  });
});

describe('the older stalls on the grounds', () => {
  const stalls = stallsOf(sceneMap(readMap(map))), all = { x: 0, z: 0, heading: 0, across: 9000, along: 9000, height: 60 }, play = new StallPlay(stalls, new MeshBasicMaterial());
  const mesh = play.meshes.find((m) => m.name.includes('duck'))!;
  /** Where the copies of one shape are that belong to a stall, in the stall's own metres. */
  const spots = (shape: 'pony' | 'duck', stall: number): Vector3[] => {
    const s = stalls[stall]!, of = mesh.geometry.getAttribute('which'), number = mesh.name.split(' ').indexOf(shape), m = new Matrix4(), out: Vector3[] = [];
    for (let i = 0; i < mesh.count; i++) { if (of.getX(i) !== number) continue; mesh.getMatrixAt(i, m); const v = new Vector3().setFromMatrixPosition(m); v.x -= s.x; v.z -= s.z; v.applyAxisAngle(new Vector3(0, 1, 0), -s.turn).divideScalar(ROW.scale); if (Math.hypot(v.x, v.z) < 6) out.push(v); }
    return out;
  };
  const of = (kind: string): number[] => stalls.flatMap((s, i) => (s.kind === kind ? [i] : []));
  it('rest where they always stood while motion is off', () => {
    for (const t of [0, 77.7]) {
      play.pose(t, true, all);
      for (const i of of('duck-pond')) { const at = spots('duck', i); expect(at).toHaveLength(ducks.length); at.forEach((v, k) => { expect(v.distanceTo(new Vector3(...ducks[k]!.at))).toBeLessThan(1e-3); expect(v.x).toBeCloseTo(-3.15 + 0.42 * (k + 0.5), 3); expect(v.y).toBeCloseTo(0.92, 3); expect(v.z).toBeCloseTo(0.61 + ((k * 0.41) % 0.62), 3); }); }
      for (const i of of('pony-dash')) { const at = spots('pony', i); expect(at).toHaveLength(lanes); at.forEach((v, k) => { expect(v.distanceTo(new Vector3(...ponies[k]!.rest))).toBeLessThan(1e-3); expect(v.x).toBeCloseTo(-3.35 + 6.6 * GAMES.pony.runs[k]!, 3); }); }
    }
  });
  it('light the lane and the place of the winner for a moment, and nothing else', () => {
    const names = mesh.name.split(' '), which = mesh.geometry.getAttribute('which'), m = new Matrix4(), late = [0, lateOf(1, whole)], lit = (shape: string): number => { let n = 0; for (let i = 0; i < mesh.count; i++) if (names[which.getX(i)] === shape) { mesh.getMatrixAt(i, m); if (m.elements[0] || m.elements[5]) n++; } return n; };
    for (let t = 0; t < whole * 2; t += 0.71) {
      play.pose(t, false, all);
      const won = late.filter((l) => { const { part, share } = raceClock(t + l, R); return part === 'won' && share > 0.5; }).length, most = late.filter((l) => raceClock(t + l, R).part === 'won').length;
      for (const shape of ['light', 'burst']) { expect(lit(shape)).toBeGreaterThanOrEqual(won); expect(lit(shape)).toBeLessThanOrEqual(most); }
    }
    play.pose(R.wait + R.run + R.won * 0.8, true, all); expect(lit('light') + lit('burst')).toBe(0);
  });
  it('are out of step with another stall of the same game', () => {
    for (const [kind, shape] of [['pony-dash', 'pony'], ['duck-pond', 'duck']] as const) {
      const [a, b] = of(kind) as [number, number]; let apart = 0;
      for (let t = 0; t < 120; t += 4.3) { play.pose(t, false, all); const p = spots(shape, a), q = spots(shape, b); if (Math.max(...p.map((v, k) => v.distanceTo(q[k]!))) > 0.5) apart++; }
      expect(apart, kind).toBeGreaterThan(22);
    }
    for (const long of [whole, D.lift.every]) for (let a = 0; a < 6; a++) for (let b = 0; b < a; b++) { const d = Math.abs(lateOf(a, long) - lateOf(b, long)); expect(Math.min(d, long - d)).toBeGreaterThan(long * 0.05); }
  });
  it('add no mesh to the ones the play had, and few triangles', () => {
    expect(play.meshes).toHaveLength(7);
    expect((mesh.geometry.getAttribute('position').count / 3) * mesh.count).toBeLessThan(7500);
    expect(mesh).toBeInstanceOf(InstancedMesh);
    expect(mesh.geometry.getAttribute('shape').count).toBe(mesh.geometry.getAttribute('position').count);
  });
  it('are drawn within the circles that keep the ducks apart', () => {
    const at = mesh.geometry.getAttribute('position'), shape = mesh.geometry.getAttribute('shape'), number = mesh.name.split(' ').indexOf('duck');
    for (let i = 0; i < at.count; i++) if (shape.getX(i) === number) expect(Math.min(...(D.hull as [number, number][]).map(([ahead, r]) => Math.hypot(at.getX(i), at.getZ(i) - ahead) - r))).toBeLessThan(0.005);
  });
  it('do not take work while no stall is in view', () => { play.pose(5, false, { ...all, x: 1e6 }); expect(play.meshes.every((m) => !m.visible)).toBe(true); });
});
