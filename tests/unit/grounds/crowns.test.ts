import { readFileSync } from 'node:fs';
import { MeshBasicMaterial, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CROWNS, Crowns, crownShape } from '../../../src/grounds/crowns.ts';
import { OAK } from '../../../src/grounds/features.ts';
import type { Copy } from '../../../src/grounds/layout.ts';

const seen = (height: number, x = 0) => ({ x, z: 0, heading: 0.5, across: height * 0.83, along: height * 0.78, height }), rows: Copy[] = Array.from({ length: 200 }, (_, i) => ({ x: (i % 20) * 9 - 90, z: Math.floor(i / 20) * 9 - 45, turn: i, scale: 1.2, tall: 1.1, color: '#c4dba4' }));

describe('the round crowns', () => {
  it('cost at most 60,000 triangles in a view, and no tree more than 1,500', () => { const n = crownShape().getAttribute('position').count / 3; expect(n).toBeLessThan(1500); expect(n * CROWNS.most).toBeLessThanOrEqual(60_000); });
  it('cover the plain crown, which stays inside them, and have a softer outline', () => {
    const at = crownShape().getAttribute('position'), v = new Vector3(), points = Array.from({ length: at.count }, (_, i) => v.fromBufferAttribute(at, i).toArray());
    for (const [[x, y, z, r]] of OAK) { const own = points.map(([a, b, c]) => Math.hypot(a! - x, (b! - y) / 0.86, c! - z)); expect(own.filter((d) => d > r * 0.9 && d < r * 1.25).length).toBeGreaterThan(200); }
    // Seen from above, the outline is filled all the way round.
    const far = Array.from({ length: 24 }, (_, k) => Math.max(...points.filter(([a, , c]) => Math.floor(((Math.atan2(c!, a!) + Math.PI) / (2 * Math.PI)) * 24) % 24 === k).map(([a, , c]) => Math.hypot(a!, c!)))); expect(Math.min(...far)).toBeGreaterThan(2); expect(Math.max(...far)).toBeLessThan(4);
  });
  it('stand on the trees in view, the nearest first, and only close up on the high settings', () => {
    const c = new Crowns(new MeshBasicMaterial()), m = new Matrix4(), p = new Vector3(); c.add(rows);
    c.show(seen(30), true); expect(c.mesh.visible).toBe(true); expect(c.mesh.count).toBeGreaterThan(8); expect(c.mesh.count).toBeLessThanOrEqual(CROWNS.most);
    for (let i = 0; i < c.mesh.count; i++) { c.mesh.getMatrixAt(i, m); p.setFromMatrixPosition(m); expect(rows.some((t) => t.x === p.x && t.z === p.z)).toBe(true); expect(Math.hypot(p.x, p.z)).toBeLessThan(60); }
    c.show(seen(70), true); expect(c.mesh.count).toBe(CROWNS.most);
    c.show(seen(30, 5000), true); expect(c.mesh.count).toBe(0);
    c.show(seen(30), false); expect(c.mesh.visible).toBe(false); c.show(seen(CROWNS.near), true); expect(c.mesh.visible).toBe(false);
  });
  it('are for High and up, and never on a tree that can fade before a stage', () => { const world = readFileSync('src/grounds/world.ts', 'utf8'); expect(world).toContain('this.crowns.show(seenBy(view, screen, s), this.shown > 1)'); expect(world).toContain('this.crowns.add(trees.oaks.filter((_, i) => !fading.has(i)))'); });
});
