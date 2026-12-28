import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import { drawMainGate } from '../../../src/grounds/gate.ts';
import { ridesOf, takenGround } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { Movers } from '../../../src/grounds/movers.ts';
import { turnersOf } from '../../../src/grounds/rides.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), rides = ridesOf(map, takenGround(map));

describe('what moves', () => {
  const movers = new Movers(map, rides), matrices = (): number[][] => movers.meshes.map((m: InstancedMesh) => [...m.instanceMatrix.array]);
  it('has a wheel, a tower, carousels and swings among the rides', () => {
    const kinds = new Set(turnersOf(map, rides).map((t) => t.kind));
    for (const kind of ['wheel', 'tower', 'carousel', 'swing']) expect(kinds.has(kind), kind).toBe(true);
  });
  it('only moves the copies: every shape stays as it was built', () => {
    movers.pose(100);
    const before = matrices(), shapes = movers.meshes.map((m) => [m.geometry, m.geometry.getAttribute('position').array, (m.geometry.getAttribute('position') as { version?: number }).version]);
    movers.pose(130);
    matrices().forEach((list, i) => expect(list, `mesh ${i}`).not.toEqual(before[i]));
    expect(movers.meshes.map((m) => [m.geometry, m.geometry.getAttribute('position').array, (m.geometry.getAttribute('position') as { version?: number }).version])).toEqual(shapes);
    movers.pose(100);
    expect(matrices()).toEqual(before);
  });
  it('keeps the wheel\'s cabins upright', () => {
    const cabins = movers.meshes[1]!, m = new Matrix4();
    for (let i = 0; i < cabins.count; i++) { cabins.getMatrixAt(i, m); expect(new Vector3(0, 1, 0).transformDirection(m).y).toBeCloseTo(1); }
  });
});

describe('the name on the main gate', () => {
  it('reads the same way from outside and from inside', () => {
    const p = newParts();
    drawMainGate(p, 'Ab', [0, 0], [0, 1]);
    const { face } = STYLE.gate, points: [number, number, number][] = [];
    p.glow.colors.forEach((c, i) => { if (c === face) points.push([p.glow.points[i * 3]!, p.glow.points[i * 3 + 1]!, p.glow.points[i * 3 + 2]!]); });
    const front = points.filter((q) => q[2] > 0), back = points.filter((q) => q[2] < 0);
    expect(front.length).toBeGreaterThan(0); expect(back.length).toBe(front.length);
    // Turning half way round lays one row exactly on the other.
    front.forEach((q, i) => { expect(back[i]![0]).toBeCloseTo(-q[0]); expect(back[i]![1]).toBeCloseTo(q[1]); expect(back[i]![2]).toBeCloseTo(-q[2]); });
    // Seen from the front, the tall letter comes first, on the left.
    const tall = Math.max(...front.filter((q) => q[0] < 0).map((q) => q[1]));
    expect(tall).toBeGreaterThan(STYLE.gate.canopy + 1.1 + STYLE.gate.letter * 0.6);
    for (let i = 0; i < front.length; i += 3) { const [a, b, c] = [front[i]!, front[i + 1]!, front[i + 2]!]; expect((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])).toBeGreaterThan(0); }
  });
});

describe('what is left out of the picture', () => {
  it('holds every ride of a mesh in its round space at any second, so none vanishes while in view', () => {
    const movers = new Movers(map, rides), m = new Matrix4(), spot = new Vector3();
    movers.light(true);
    for (const t of [0, 9, 21, 60]) {
      movers.pose(t);
      for (const mesh of [...movers.meshes, ...movers.lights]) if (mesh.frustumCulled) for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        spot.setFromMatrixPosition(m);
        // The widest ride reaches 16 metres from its middle.
        expect(mesh.boundingSphere!.center.distanceTo(spot) + 16).toBeLessThanOrEqual(mesh.boundingSphere!.radius);
      }
    }
    expect(movers.meshes.filter((q) => q.frustumCulled).length).toBeGreaterThan(5);
  });
});
