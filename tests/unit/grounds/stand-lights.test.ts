import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, DataTexture } from 'three';
import { describe, expect, it } from 'vitest';
import { newParts } from '../../../src/grounds/buildings.ts';
import { FRONTS } from '../../../src/grounds/fronts.ts';
import { lightField } from '../../../src/grounds/ground.ts';
import { bulbGlows, signGlows } from '../../../src/grounds/halos.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import type { Copy } from '../../../src/grounds/layout.ts';
import { StageLights } from '../../../src/grounds/lights.ts';
import { kitGeometry } from '../../../src/grounds/materials.ts';
import { StandLights, lotFinder, poolOf } from '../../../src/grounds/stand-lights.ts';
import { drawStands } from '../../../src/grounds/stands.ts';
import type { Grade } from '../../../src/grounds/stands.ts';
import { STANDS } from '../../../src/grounds/style.ts';
import { map } from '../crowd/grounds.ts';

// A lamp post between three stands of the grades 3, 4 and 1, and the light on a field of 80 by 60 metres.
const stands: Copy[] = [{ x: -20, z: 0, turn: 0 }, { x: 0, z: 0, turn: Math.PI / 2 }, { x: 20, z: 0, turn: 0 }], grades: Grade[] = [3, 4, 1], size = { width: 80, height: 60 }, post = { at: [10, 20] as const, reach: 12, color: [1, 0.7, 0.4] as const, power: 1.3 };
function made(): { lights: StandLights; part: BufferAttribute; lit: BufferAttribute; picture: DataTexture; lot: (i: number, g: BufferGeometry) => number; kit: BufferGeometry; signs: BufferGeometry; glows: ReturnType<typeof bulbGlows> } {
  const p = newParts(), signs = new BufferGeometry(), picture = new DataTexture(lightField([post], size, 40, 30), 40, 30);
  drawStands(p, stands, map.signs!.stands, (i) => grades[i]!);
  // A bulb of something else, far from the stands.
  p.glow.box(0.2, 0.2, 0.2, 0, 3, 25, '#ffe3a0');
  const kit = kitGeometry(p);
  signs.setAttribute('position', new BufferAttribute(new Float32Array(p.signs.points), 3)); signs.setAttribute('lit', new BufferAttribute(new Float32Array(p.signs.colors.length).fill(1), 1));
  const find = lotFinder(stands), part = kit.getAttribute('part') as BufferAttribute, lit = signs.getAttribute('lit') as BufferAttribute;
  return { lights: new StandLights(stands, (i) => grades[i]!, kit, signs, picture, size), part, lit, picture, kit, signs, lot: (i, g) => find(g.getAttribute('position').getX(i), g.getAttribute('position').getZ(i)), glows: [...bulbGlows(p.glow), ...signGlows(p.signs)] };
}
const light = (t: DataTexture, x: number, z: number): number => (t.image.data as Uint8Array)[(Math.floor((z + 30) / 2) * 40 + Math.floor((x + 40) / 2)) * 4]!;

describe('the lights of the stands', () => {
  it('are off at a closed stand: its bulbs and window, its boards, its glows and the pool before it', () => {
    const q = made(), glowing = Array.from({ length: q.part.count }, (_, i) => i).filter((i) => q.part.getX(i) % 4 === 1);
    q.lights.set(new Set([0, 2]));
    const shut = glowing.filter((i) => q.lot(i, q.kit) === 1), open = glowing.filter((i) => q.lot(i, q.kit) === 0), other = glowing.filter((i) => q.lot(i, q.kit) === -1);
    expect(shut.length).toBeGreaterThan(100); expect(new Set(shut.map((i) => q.part.getX(i) % 4))).toEqual(new Set([3])); expect(new Set(open.map((i) => q.part.getX(i) % 4))).toEqual(new Set([1]));
    expect(other.length).toBe(30); expect(new Set(other.map((i) => q.part.getX(i)))).toEqual(new Set([1]));
    expect(q.lit.count).toBeGreaterThan(50); for (let i = 0; i < q.lit.count; i++) if (q.lot(i, q.signs) === 1) expect(q.lit.getX(i)).toBe(0); else expect(q.lit.getX(i)).toBeGreaterThan(0);
    const find = lotFinder(stands), seen = q.lights.shining(q.glows);
    expect(seen.some((g) => find(g.at[0], g.at[2]) === 1)).toBe(false); expect(seen.some((g) => find(g.at[0], g.at[2]) === 0)).toBe(true); expect(seen.some((g) => g.at[2] > 24)).toBe(true);
    expect(light(q.picture, 5, 0)).toBe(0); expect(light(q.picture, -20, 5)).toBeGreaterThan(150);
  });
  it('come back when it opens, as they were, and leave what has no light of its own alone', () => {
    const q = made(), still = Array.from({ length: q.part.count }, (_, i) => q.part.getX(i));
    q.lights.set(new Set()); q.lights.set(new Set([0, 1, 2]));
    expect(Array.from({ length: q.part.count }, (_, i) => q.part.getX(i))).toEqual(still);
    const all = (q.picture.image.data as Uint8Array).slice(); q.lights.set(new Set()); q.lights.set(new Set([0, 1, 2])); expect(q.picture.image.data).toEqual(all);
  });
  it('fall before the counter, brighter than a lamp post, and weaker at a poor stand', () => {
    const { at, reach } = poolOf(stands[1]!); expect(at[0]).toBeCloseTo(FRONTS.lights.pool.ahead); expect(at[1]).toBeCloseTo(0);
    expect(at[0]).toBeGreaterThan(STANDS.room.deep / 2); expect(reach).toBeLessThan(10);
    const q = made(); q.lights.set(new Set([0, 1, 2]));
    expect(light(q.picture, 5, 0)).toBeGreaterThan(light(q.picture, 10, 20)); expect(light(q.picture, 20, 5)).toBeLessThan(light(q.picture, -20, 5));
    const worth = (lot: number): number => Math.max(...Array.from({ length: q.lit.count }, (_, i) => (q.lot(i, q.signs) === lot ? q.lit.getX(i) : 0)));
    expect(worth(2)).toBeLessThan(worth(0) / 2);
  });
  it('keep the lamps that always burn, and the stages on top', () => {
    const q = made(), before = light(q.picture, 10, 20), stages = new StageLights([{ id: 'a', look: 'timber-stage', at: [-5, -20], turn: 0 }] as unknown as ConstructorParameters<typeof StageLights>[0], q.picture, size);
    q.lights.add([{ at: [30, -20], reach: 6, power: 2, color: [1, 1, 1] }]); stages.redraw(); stages.set(0, 1);
    const lit = (q.picture.image.data as Uint8Array).slice();
    q.lights.set(new Set([0])); stages.redraw(); q.lights.set(new Set()); stages.redraw();
    expect(light(q.picture, 10, 20)).toBe(before); expect(light(q.picture, 30, -20)).toBeGreaterThan(100); expect(q.picture.image.data).toEqual(lit);
  });
  it('tell every stand of the fair from its neighbours', () => { const all = map.foodLots.flatMap((r) => standsOf(r, map)), find = lotFinder(all); all.forEach((s, i) => expect(find(s.x + Math.sin(s.turn) * 3.2, s.z + Math.cos(s.turn) * 3.2), String(i)).toBe(i)); expect(find(5000, 0)).toBe(-1); });
  it('follow the same hour as the shutters, and the shaders know them', () => {
    const world = readFileSync('src/grounds/world.ts', 'utf8'), shade = readFileSync('src/grounds/materials.ts', 'utf8');
    expect(world).toMatch(/mesh\.instanceMatrix\.needsUpdate = true;\n {4}this\.power\.set\(open\);\n {4}this\.stageLights\.redraw\(\);\n {4}this\.shineOn\(\);/); expect(shade).toContain('if (part == 3) { part = 0;'); expect(shade).toContain('.85 * vLit, uNight)');
  });
});
