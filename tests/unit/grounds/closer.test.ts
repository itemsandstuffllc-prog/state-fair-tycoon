import { describe, expect, it } from 'vitest';
import source from '../../../assets/data/ohio/map.json';
import names from '../../../assets/data/ohio/names.json';
import closer from '../../../tools/map/closer.json';
import gate from '../../../tools/map/gate-stands.json';
import looks from '../../../tools/map/looks.json';
import { pullCloser, shrink } from '../../../tools/map/closer.ts';
import { makeGameMap } from '../../../tools/map/game-map.ts';
import saved from '../../../src/grounds/map.json';
import { readMap } from '../../../src/grounds/map.ts';
import type { GroundsMap, Point } from '../../../src/grounds/map.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';

const wide = readMap(makeGameMap(source, names, looks)), near = readMap(saved);
const size = (ring: readonly Point[]): [number, number] => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };

describe('the closer map', () => {
  it('has distances of 55 to 70 percent of the site, over the whole of it', () => {
    const { width, height } = wide.bounds.frame, now = near.bounds.frame;
    expect(now.width / width).toBeGreaterThan(0.55); expect(now.width / width).toBeLessThan(0.75);
    expect(now.height / height).toBeGreaterThan(0.55); expect(now.height / height).toBeLessThan(0.75);
    expect(Math.sqrt((now.width * now.height) / (width * height))).toBeLessThan(0.7);
  });
  it('keeps everything in its order, so that nothing changes sides', () => {
    for (const bands of [closer.east, closer.north]) {
      expect(bands[0]![0]).toBe(0); for (const [i, [from, share]] of bands.entries()) { expect(share).toBeGreaterThan(0.4); expect(share).toBeLessThanOrEqual(1); if (i) expect(from).toBeGreaterThan(bands[i - 1]![0]!); }
      for (let m = 1; m < 1900; m++) { const step = shrink(m, bands) - shrink(m - 1, bands); expect(step).toBeGreaterThan(0.4); expect(step).toBeLessThanOrEqual(1 + 1e-9); }
    }
    expect(shrink(30, [[0, 0.5], [10, 1], [20, 0.25]])).toBeCloseTo(5 + 10 + 2.5);
  });
  it('loses nothing: as many of everything as on the source map, by the same ids', () => {
    const lists = (m: GroundsMap): Record<string, string[]> => Object.fromEntries(Object.entries(m).flatMap(([k, v]) => (Array.isArray(v) ? [[k, v.map((f: { id?: string }) => f.id ?? '')]] : [])));
    expect(Object.keys(lists(wide)).length).toBeGreaterThan(8); 
    // The ways to the halls come after it, and the source map has none (see hall-paths.test.ts).
    const { hallPaths = [], ...all } = near; expect(hallPaths.length).toBeGreaterThan(0);
    // The rows behind the main gate come after it too. Their lots are from other rows (see gate-stands.test.ts).
    const moved = gate.rows.map((r) => r.id), old = { ...all, foodLots: all.foodLots.filter((r) => !moved.includes(r.id)) }; expect(lists(old)).toEqual(lists(wide));
    const lots = (m: GroundsMap): number => m.foodLots.reduce((n, r) => n + r.count, 0); expect(lots(near)).toBe(lots(wide));
  });
  it('shrinks the halls and barns less than the ground between them, keeps small buildings whole, and lets none overlap', () => {
    const shares = wide.buildings.map((b, i) => { const [w, d] = size(b.polygon), [u, v] = size(near.buildings[i]!.polygon); expect(u / w, b.id).toBeCloseTo(v / d, 1); return { id: b.id, share: u / w, long: Math.max(w, d) }; }), own = closer.buildings.own as Record<string, number>;
    for (const { id, share, long } of shares) { expect(share, id).toBeGreaterThanOrEqual(closer.buildings.least - 0.01); expect(share, id).toBeLessThan(1.02); if (long > closer.buildings.small && own[id] === undefined) expect(share, id).toBeLessThan(closer.buildings.most + 0.02); }
    expect(shares.reduce((n, s) => n + s.share, 0) / shares.length).toBeGreaterThan(0.75);
    near.buildings.forEach((a, i) => near.buildings.slice(i + 1).forEach((b) => expect(a.polygon.some((p) => inside(p, b.polygon)) || b.polygon.some((p) => inside(p, a.polygon)), `${a.id} and ${b.id}`).toBe(false)));
  });
  it('moves what is in a hall along with the hall', () => {
    const pulled = pullCloser(wide, closer);
    for (const s of pulled.guestServices) if (s.building && inside(wide.guestServices.find((q) => q.id === s.id)!.at, wide.buildings.find((b) => b.id === s.building)!.polygon)) { const ring = pulled.buildings.find((b) => b.id === s.building)!.polygon; expect(inside(s.at, ring) || nearestOn(s.at, closed(ring)).distance < 0.2, s.id).toBe(true); }
  });
  it('has the main gate in the fence, with the fenced ground right behind it', () => {
    const [x, y] = near.gates.find((g) => g.main)!.at, clear = (d: number): boolean => near.bounds.gatedGrounds.some((g) => inside([x + d, y - 6], g.polygon));
    for (const d of [-20, -10, 0, 10, 20]) expect(clear(d), `${d} m along`).toBe(true);
  });
  it('is the same every time, and leaves the source map as it was', () => {
    const before = JSON.stringify(wide); expect(pullCloser(wide, closer)).toEqual(pullCloser(wide, closer)); expect(JSON.stringify(wide)).toBe(before);
  });
  it('says so when a building has no room', () => {
    expect(() => pullCloser(wide, { ...closer, east: [[0, 0.1]], north: [[0, 0.1]] })).toThrow(/no room for/);
  });
});
