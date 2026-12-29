import { describe, expect, it } from 'vitest';
import { MeshBasicMaterial } from 'three';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { duck } from '../../../src/grounds/first-games.ts';
import { GAMES, drawStalls } from '../../../src/grounds/games.ts';
import { stallsOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { Model } from '../../../src/grounds/model.ts';
import { StallPlay } from '../../../src/grounds/play.ts';
import { ROW, playSpots } from '../../../src/grounds/stalls.ts';
import { HEADINGS, hits, toCamera } from './sight.ts';

const stalls = stallsOf(sceneMap(readMap(data))), play = new StallPlay(stalls, new MeshBasicMaterial()), mesh = play.meshes.find((m) => m.name.includes('duck'))!, names = mesh.name.split(' '), at = mesh.geometry.getAttribute('position'), shape = mesh.geometry.getAttribute('shape');
/** The corners of a moving shape that belong to its shade, or to the thing itself. */
const corners = (name: string, shade: boolean): number[][] => Array.from({ length: at.count }, (_, i) => i).filter((i) => Math.round(shape.getX(i)) === names.indexOf(name) && (shape.getX(i) % 1 !== 0) === shade).map((i) => [at.getX(i), at.getY(i), at.getZ(i)]);

describe('the shade of the ponies and the ducks', () => {
  it('lies under each duck, flat on the water, and shows round its body', () => {
    const shade = corners('duck', true), body = corners('duck', false);
    expect(shade.length).toBeGreaterThan(5);
    for (const [x, y, z] of shade) { expect(y).toBeGreaterThan(0.034); expect(y).toBeLessThan(0.07); expect(Math.hypot(x!, z!)).toBeLessThan(0.45); }
    // It is wider than the body on both sides.
    expect(Math.max(...shade.map((v) => v[0]!))).toBeGreaterThan(Math.max(...body.map((v) => v[0]!)) + 0.03);
  });
  it('lies behind each pony, between it and the board, a little lower', () => {
    const shade = corners('pony', true), body = corners('pony', false).filter((v) => v[1]! > 0.1), low = (l: number[][]): number => Math.min(...l.map((v) => v[1]!));
    expect(shade.length).toBeGreaterThan(5);
    for (const v of shade) { expect(v[2]).toBeLessThan(0); expect(v[2]).toBeGreaterThan(-0.05); }
    expect(Math.max(...shade.map((v) => v[1]!))).toBeLessThan(Math.max(...body.map((v) => v[1]!)));
    expect(low(shade)).toBeLessThan(low(corners('pony', false).filter((v) => v[1]! > 0)) + 0.05);
  });
  it('costs no draw call and no more triangles than the games had', () => { expect(play.meshes).toHaveLength(7); expect((at.count / 3) * mesh.count).toBeLessThanOrEqual(141 * 53); });
});

describe('the duck that is tipped', () => {
  it('stays the colour of a duck, with a small pale mark, two feet and a bill that shows from below', () => {
    const m = new Model(); duck(m, 1, '#ffd23a', true);
    let whole = 0; const by: Record<string, number> = {};
    for (let i = 0; i < m.points.length; i += 9) {
      const [ax, , az, bx, , bz, cx, , cz] = m.points.slice(i, i + 9) as [number, number, number, number, number, number, number, number, number], down = -((bz - az) * (cx - ax) - (bx - ax) * (cz - az)) / 2;
      if (down <= 0) continue;
      whole += down; const color = m.colors[i / 3]!; by[color] = (by[color] ?? 0) + down;
    }
    expect(by[GAMES.colors.belly]! / whole).toBeGreaterThan(0.02); expect(by[GAMES.colors.belly]! / whole).toBeLessThan(0.25);
    expect(by['#ffd23a']! / whole).toBeGreaterThan(0.5);
    expect(by[GAMES.colors.beak]! / whole).toBeGreaterThan(0.09);
    // Both feet look down.
    const feet = Array.from({ length: m.colors.length / 3 }, (_, t) => t).filter((t) => m.colors[t * 3] === GAMES.colors.beak && [1, 4, 7].every((k) => m.points[t * 9 + k]! < 0.03));
    expect(feet).toHaveLength(2);
    for (const t of feet) { const [ax, , az, bx, , bz, cx, , cz] = m.points.slice(t * 9, t * 9 + 9) as [number, number, number, number, number, number, number, number, number]; expect((bz - az) * (cx - ax) - (bx - ax) * (cz - az)).toBeLessThan(0); }
  });
});

describe('the posts of the pony stall', () => {
  const p = newParts(), { ponies } = playSpots('pony-dash'), size = GAMES.pony.size;
  drawStalls(p, [{ kind: 'pony-dash', area: '', x: 0, z: 0, turn: 0 }]);
  const still = [...p.solid.points, ...p.glow.points].map((v) => v / ROW.scale), BODY = [[-0.32, -0.2], [0.3, -0.2], [0, 0.08], [-0.42, 0.1], [0.48, 0.24], [0.3, 0.44]] as const;
  it('hide no pony from a side turn: never more than two of six points of one, and few of all', () => {
    for (const s of stalls.filter((q) => q.kind === 'pony-dash')) for (const h of HEADINGS) {
      const a = h - s.turn; if (Math.cos(a) < 0.4 || Math.cos(a) > 0.8) continue;
      let blocked = 0, all = 0;
      ponies.forEach(({ start, finish }) => { for (let i = 0; i <= 24; i++) { const x = start[0] + ((finish[0] - start[0]) * i) / 24, hidden = BODY.filter(([u, v]) => hits(still, [x + u * size, start[1] + 0.21 + v * size, start[2] + 0.02], toCamera(a)).length > 0).length; expect(hidden, `${i} of 24`).toBeLessThanOrEqual(2); blocked += hidden; all += BODY.length; } });
      expect(blocked / all).toBeLessThan(0.02);
    }
  });
});
