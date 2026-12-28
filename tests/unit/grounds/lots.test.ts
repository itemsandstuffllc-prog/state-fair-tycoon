import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { drawStalls } from '../../../src/grounds/games.ts';
import { stallsOf, standsOf } from '../../../src/grounds/layout.ts';
import { drawLotCards, lotsOf } from '../../../src/grounds/lots.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { drawStand, GRADES, standLook } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), lots = lotsOf(map), stands = map.foodLots.flatMap((r) => standsOf(r, map)), stalls = stallsOf(map);

describe('lot numbers', () => {
  it('count every stand and stall once, in the order of the map', () => {
    expect(lots).toHaveLength(stands.length + stalls.length);
    expect(lots.map((l) => l.number)).toEqual(lots.map((_, i) => i + 1));
    [...stands, ...stalls].forEach((s, i) => expect([lots[i]!.x, lots[i]!.z, lots[i]!.turn]).toEqual([s.x, s.z, s.turn]));
    // Each row's numbers follow on from the row before it.
    let first = 1;
    for (const row of map.foodLots) { const mine = lots.filter((l) => l.row === row.id); expect(mine.map((l) => l.number), row.id).toEqual(mine.map((_, i) => first + i)); expect(mine).toHaveLength(standsOf(row, map).length); first += mine.length; }
  });
  it('belong to the lot and not to what stands there', () => { for (const g of GRADES) expect(lotsOf(map, () => g).map((l) => l.number)).toEqual(lots.map((l) => l.number)); });
  it('are written on the cards in full', () => {
    for (const lot of lots) {
      const p = newParts();
      drawLotCards(p, [lot]);
      // Six corners make one figure. The figures are read from left to right as the guest sees them.
      const figures = Array.from({ length: p.signs.colors.length / 6 }, (_, i) => ({ text: JSON.parse(p.signs.colors[i * 6]!.replace(/#\d$/, '')).text as string, along: p.signs.points[i * 18]! * Math.cos(lot.turn) - p.signs.points[i * 18 + 2]! * Math.sin(lot.turn) }));
      expect(figures.sort((a, b) => a.along - b.along).map((f) => f.text).join('').trim()).toBe(String(lot.number));
    }
  });
});

describe('where the cards hang', () => {
  /** Whether a card's middle and edges have nothing before them, seen from as high up as the camera looks down, and whether something is close behind the middle or the upper edge. */
  function seen(points: readonly number[], [x, y, z]: readonly [number, number, number]): { clear: boolean; held: boolean } {
    const rise = Math.tan((STYLE.camera.pitch * Math.PI) / 180), { wide, high } = STANDS.card, spots = [[0, 0], [-0.45, 0], [0.45, 0], [0, 0.45], [0, -0.45]].map(([a, b]) => [x + a! * wide, y + b! * high] as const);
    let clear = true, held = false;
    // Leaning everything by the camera's own slope turns its slanted look into one from straight ahead.
    const leaned = points.map((v, i) => (i % 3 === 1 ? v - (points[i + 1]! - z) * rise : v));
    for (let i = 0; i < leaned.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = leaned.slice(i, i + 9) as [number, number, number, number, number, number, number, number, number], all = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(all) < 1e-9) continue;
      spots.forEach(([u, v], k) => {
        const p = ((by - cy) * (u - cx) + (cx - bx) * (v - cy)) / all, q = ((cy - ay) * (u - cx) + (ax - cx) * (v - cy)) / all, r = 1 - p - q;
        if (p < 0 || q < 0 || r < 0) return;
        const at = p * az + q * bz + r * cz;
        if (at > z - 0.002) clear = false; else if ((k === 0 || k === 3) && z - at < 0.3) held = true;
      });
    }
    return { clear, held };
  }
  it('is on the front of every body, with nothing before them', () => {
    for (const type of Object.keys(STANDS.types)) for (const grade of GRADES) for (const sign of STANDS.signs) {
      const p = newParts(), k = STANDS.scale, [x, y, z] = (STANDS.cards as unknown as Record<string, [number, number, number]>)[type]!;
      drawStand(p, { ...standLook(0, grade), type, sign }, 1, 'TEST NAME');
      expect(seen([...p.solid.points, ...p.glass.points, ...p.glow.points, ...p.signs.points], [x * k, y * k, z * k]), `${type} ${grade} ${sign}`).toEqual({ clear: true, held: true });
    }
  });
  it('is on the front of every stall, with nothing before them', () => {
    for (const s of stalls) {
      const p = newParts(), lot = lots.find((l) => l.x === s.x && l.z === s.z)!;
      drawStalls(p, [{ ...s, x: 0, z: 0, turn: 0 }]);
      expect(seen([...p.solid.points, ...p.glass.points, ...p.glow.points, ...p.signs.points], lot.card as [number, number, number]), s.kind).toEqual({ clear: true, held: true });
    }
  });
});
