import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { drawStalls, stallGround } from '../../../src/grounds/games.ts';
import { stallsOf } from '../../../src/grounds/layout.ts';
import type { SignPaint } from '../../../src/grounds/signs.ts';
import { lightBoards, poolOf } from '../../../src/grounds/stand-lights.ts';
import { STANDS } from '../../../src/grounds/style.ts';
import { map } from '../crowd/grounds.ts';

const stalls = stallsOf(map), kinds = [...new Set(stalls.map((s) => s.kind))], drawn = (kind: string): Parts => { const p = newParts(); drawStalls(p, [{ kind, area: 'a', x: 0, z: 0, turn: 0 }], map.signs?.games); return p; };
/** The ways in which a stall's own name looks, from high on it. */
const ways = (p: Parts): [number, number][] => Array.from({ length: p.signs.colors.length / 6 }, (_, i) => i * 6).flatMap((i) => { const c = p.signs.colors[i]!, q = JSON.parse(c.slice(0, c.lastIndexOf('#'))) as SignPaint, [ax, , az] = p.signs.points.slice(i * 3, i * 3 + 3) as [number, number, number], [bx, , bz] = p.signs.points.slice(i * 3 + 3, i * 3 + 6) as [number, number, number], l = Math.hypot(bx - ax, bz - az); return /[A-Z]{3}/.test(q.text) && l > 2 ? [[-(bz - az) / l, (bx - ax) / l] as [number, number]] : []; });

describe('a game stall from every side', () => {
  it('has its name on all four, in all eight designs', () => {
    expect(kinds).toHaveLength(8);
    for (const kind of kinds) { const all = ways(drawn(kind)); for (const [x, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) expect(all.some(([a, b]) => a * x + b * z > 0.9), `${kind} ${x} ${z}`).toBe(true); }
  });
  it('has bulbs along its edges, and stays over its own ground', () => {
    for (const kind of kinds) {
      const p = drawn(kind), { wide, back, front } = stallGround(kind); expect(p.glow.triangles, kind).toBeGreaterThan(300); expect(p.solid.triangles, kind).toBeLessThan(6500);
      for (let i = 0; i < p.solid.points.length; i += 3) { expect(Math.abs(p.solid.points[i]!), kind).toBeLessThan(wide / 2 + 0.7); expect(p.solid.points[i + 2]!, kind).toBeGreaterThan(back - 0.3); expect(p.solid.points[i + 1]!, kind).toBeLessThan(STANDS.press.mark.over); }
      expect(front).toBeGreaterThan(0);
    }
  });
  it('shines at night like an open stand: lit boards and a pool before its counter', () => {
    const g = new BufferGeometry(); g.setAttribute('lit', new BufferAttribute(new Float32Array(12).fill(1), 1)); lightBoards(g, 6, 12);
    const lit = [...g.getAttribute('lit').array]; expect(new Set(lit.slice(0, 6))).toEqual(new Set([1])); expect(Math.min(...lit.slice(6))).toBeGreaterThan(1);
    const [s] = stalls, { at } = poolOf(s!); expect((at[0] - s!.x) * Math.sin(s!.turn) + (at[1] - s!.z) * Math.cos(s!.turn)).toBeGreaterThan(3);
    const world = readFileSync('src/grounds/world.ts', 'utf8'); expect(world).toContain('...stalls.map((s) => poolOf(s))'); expect(world).toContain('lightBoards(geometry, games[0]!, games[1]!)');
  });
});
