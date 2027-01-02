import { describe, expect, it } from 'vitest';
import names from '../../../assets/data/ohio/names.json';
import source from '../../../assets/data/ohio/map.json';
import { Walks } from '../../../src/crowd/walk.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { furnitureOf } from '../../../src/grounds/layout.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { kitGeometry } from '../../../src/grounds/materials.ts';
import { drawEntrances } from '../../../src/grounds/midway-draw.ts';
import { MIDWAY, boarding, fenceRides, leaving, railsOf } from '../../../src/grounds/midway.ts';
import { turnAt } from '../../../src/grounds/motion.ts';
import { Movers } from '../../../src/grounds/movers.ts';
import { LOOKS } from '../../../src/grounds/ride-parts.ts';
import { HUB, MAIN, SECOND, drawRideBase, drawRides, looksOf, turner, turnersOf } from '../../../src/grounds/rides.ts';
import { nearestOn } from '../../../src/grounds/shapes.ts';
import type { SignPaint } from '../../../src/grounds/signs.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import worldCode from '../../../src/grounds/world.ts?raw';
import { WAY_OUT } from '../../../src/labels.ts';
import { closedNames, findNames, nameKeys } from '../../../tools/map/real-names.ts';
import { map } from '../crowd/grounds.ts';

const { rides } = furnitureOf(map), looks = looksOf(rides), real = rides.flatMap((r, i) => (r.kind === 'tents' ? [] : [i])), walks = new Walks(map); fenceRides(map, walks);
const rails = railsOf(walks), forms = [...new Set(real.map((i) => looks[i]!.form))], far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The corners of some parts that stand lower than somebody's head. */
const low = (p: Parts): Point[] => [p.solid, p.glow, p.glass].flatMap(({ points }) => points.flatMap((y, i): Point[] => (i % 3 === 1 && y < 2.2 ? [[points[i - 1]!, points[i + 1]!]] : [])));
const size = (p: Parts): number => p.solid.triangles + p.glow.triangles + p.glass.triangles;
const drawn = (draw: (p: Parts) => void): Parts => { const p = newParts(); draw(p); return p; };
/** How much of everybody is in the way of things, from the middle of the body. */
const BODY = 0.3;

describe('how the rides look', () => {
  it('has a name on every ride, and never the same one twice or a real one', () => {
    const closed = closedNames([...names.places, ...names.rides.filter((r) => 'real' in r && typeof r.real === 'string' && !('generic' in r && r.generic)) as { real: string; name: string }[]], nameKeys(source));
    for (const worn of [false, true]) { const list = looksOf(rides, worn), called = real.map((i) => list[i]!.name); expect(called.every((n) => /^[A-Z' -]{4,24}$/.test(n))).toBe(true); expect(new Set(called).size).toBe(called.length); for (const n of called) expect(findNames(n, closed), n).toEqual([]); }
  });
  it('gives rides of one form, and any two that stand near each other, paints of their own', () => {
    for (const i of real) for (const j of real) if (i < j && (looks[i]!.form === looks[j]!.form || far(rides[i]!.at, rides[j]!.at) < 35)) expect(looks[i]!.main, `${i} ${j}`).not.toBe(looks[j]!.main);
    expect(new Set(real.map((i) => looks[i]!.main)).size).toBeGreaterThan(7);
  });
  it('has the spinners and the children\'s rides in more than one form', () => { expect(forms.length).toBeGreaterThanOrEqual(11); expect(turnersOf(map, rides).map((t) => t.kind)).toEqual([...real.filter((i) => looks[i]!.form !== 'funhouse').map((i) => looks[i]!.form), ...turnersOf(map, []).map((t) => t.kind)]); });
  it('turns every form as fast as its kind has always turned', () => { for (const t of [3, 17, 100]) { expect(turnAt('cups', t)).toBe(turnAt('spinner', t)); for (const k of ['ducks', 'planes', 'trucks']) expect(turnAt(k, t)).toBe(turnAt('carousel', t)); } expect(turnAt('spinner', 9 / 4)).toBeCloseTo(Math.PI / 2); expect(turnAt('carousel', 5)).toBeCloseTo(Math.PI / 2); });
});

describe('the two forms of a ride', () => {
  const still = (fine: boolean, worn = false): Parts => drawn((p) => drawRides(p, rides, worn, fine));
  it('are plain for far off and for Low, and much finer close up', () => {
    for (const f of forms) { const plain = size(drawn((p) => drawRideBase(p, f, 1, looks.find((l) => l.form === f)))) + (f === 'funhouse' ? 0 : size(turner(f))), fine = size(drawn((p) => drawRideBase(p, f, 1, looks.find((l) => l.form === f), { fine: true }))) + (f === 'funhouse' ? 0 : size(turner(f, { fine: true }))); expect(fine / plain, f).toBeGreaterThan(2.5); expect(plain, f).toBeLessThan(2600); }
    expect(size(still(false))).toBeLessThan(20_000); expect(size(still(true))).toBeLessThan(130_000);
  });
  it('lie one behind the other in one shape, and the picture takes one of them', () => {
    const movers = new Movers(map, rides), range = (): number[] => movers.meshes.map((m) => m.geometry.drawRange.start), before = range(); movers.near(true); const now = range(), ringed = now.filter((v) => v > 0).length;
    expect(before.every((v) => v === 0)).toBe(true); expect(ringed).toBe(forms.length); movers.near(false); expect(range()).toEqual(before);
    const wheel = movers.meshes[0]!.geometry; expect(wheel.drawRange.count).toBe(size(turner('wheel')) * 3); expect(wheel.getAttribute('position').count).toBe((size(turner('wheel')) + size(turner('wheel', { fine: true }))) * 3);
    expect(worldCode).toContain('const finely = this.shown > 1 && view.height < LOOKS.near;'); expect(worldCode).toContain('this.movers.near(finely); for (const { geometry, plain } of this.forms) formOf(geometry, plain, finely);'); expect(LOOKS.near).toBeGreaterThan(76); expect(LOOKS.near).toBeLessThan(112);
  });
  it('are painted steel without the grain of walls, and take the copy\'s own colours in two shades', () => {
    expect(worldCode).toContain("works = new Mesh(kitGeometry(still, close), material('mixed', { paint: 'moving' }))");
    const p = drawn((q) => { q.solid.tri([0, 0, 0], [1, 0, 0], [0, 1, 0], `${MAIN}#808080`); q.solid.tri([0, 0, 0], [1, 0, 0], [0, 1, 0], SECOND); }), g = kitGeometry(p), part = g.getAttribute('part'), color = g.getAttribute('color');
    expect([part.getX(0), part.getX(3)]).toEqual([4, 8]); expect(color.getX(0)).toBeLessThan(0.3); expect(color.getX(3)).toBe(1);
  });
  it('have mended panels and dead lamps at a run-down fair only', () => {
    const { patch, dead } = LOOKS.colors; for (const [worn, some] of [[true, true], [false, false]] as const) { const { colors } = still(true, worn).solid; expect(colors.includes(patch)).toBe(some); expect(colors.includes(dead)).toBe(some); }
    expect(still(true, true).glow.triangles / still(true).glow.triangles).toBeLessThan(0.75); const old = still(true, true).solid.triangles + still(true, true).glow.triangles; expect(old).toBeLessThan(size(still(true))); expect(old).toBeGreaterThan(size(still(true)) * 0.75);
  });
});

describe('the names on the rides', () => {
  const at = (worn: boolean): Parts => drawn((p) => drawEntrances(p, rails, looksOf(rides, worn), worn, false)), read = (p: Parts): SignPaint[] => paintsOf(p.signs).map((q) => JSON.parse(q) as SignPaint);
  it('stand over the way in, on both sides, with the word for the way out over the other opening', () => {
    for (const worn of [false, true]) { const list = looksOf(rides, worn), words = new Set(read(at(worn)).map((s) => s.text)); for (const { ride, ring } of rails) if (ring) expect(words.has(list[ride]!.name), list[ride]!.name).toBe(true); expect(words.has(WAY_OUT)).toBe(true); }
    // A name and a way out for each ride with a round fence, a way out for each building, and each of them twice.
    const round = rails.filter((r) => r.ring).length; expect(at(false).signs.triangles).toBe((round * 2 + (rails.length - round)) * 4);
    for (const { points } of [at(false).signs]) for (let i = 1; i < points.length; i += 3) expect(points[i]!).toBeGreaterThan(2.3);
  });
  it('stand on the wheel, the loops, the funhouses and the second tower too', () => { const words = read(drawn((p) => drawRides(p, rides))).map((s) => s.text); for (const i of real) if (['wheel', 'loop', 'funhouse'].includes(looks[i]!.form) || (looks[i]!.form === 'tower' && looks[i]!.nth)) expect(words).toContain(looks[i]!.name); });
  it('are written once, since the fine form has no signs of its own', () => { expect(drawn((p) => drawRides(p, rides, false, true)).signs.triangles).toBe(0); expect(drawn((p) => drawEntrances(p, rails, looks, false, true)).signs.triangles).toBe(0); });
});

describe('nobody is hit by a ride', () => {
  const inward = MIDWAY.ride.lane + BODY;
  it('keeps every part that is lower than a head inside the way of the riders along the fence', () => {
    for (const { ride, ring } of rails) if (ring) for (const fine of [false, true]) {
      const { form } = looks[ride]!, still = low(drawn((p) => drawRideBase(p, form, 1, looks[ride], { fine })));
      for (const [x, z] of still) expect(Math.hypot(x, z), `${form} ${fine}`).toBeLessThan(ring.r - inward);
      if (form in HUB) { // What turns upright comes down to the ground in the middle only.
        const { points } = turner(form, { fine }).solid, hub = HUB[form as keyof typeof HUB]; for (let i = 0; i < points.length; i += 3) { const reach = Math.hypot(points[i]!, points[i + 1]!); if (hub - reach < 2.2) expect(Math.hypot(Math.sqrt(Math.max(0, reach ** 2 - (hub - 2.2) ** 2)), points[i + 2]!), form).toBeLessThan(ring.r - inward); }
      } else for (const [x, z] of low(turner(form, { fine }))) if (form !== 'tower') expect(Math.hypot(x, z), `${form} turns`).toBeLessThan(ring.r - inward);
    }
  });
  it('has short rails that lead the line in, and end before the spot from where people join it', () => { expect(LOOKS.entrance.lead).toBeGreaterThan(0.7); expect(LOOKS.entrance.lead).toBeLessThan(1); });
  it('leaves the ways in and out, the line and everybody\'s spot free of the arch, the boards and the hut', () => {
    for (const fine of [false, true]) for (const rail of rails) {
      const { ring, ride } = rail; if (!ring) continue;
      const place = walks.places.find((p) => p.rail === rail)!, head: Point = [place.at.x, place.at.z], stuff = low(drawn((p) => drawEntrances(p, [rail], looks, false, fine)));
      const ways: Point[][] = [0, 0.3, 0.6, 1].flatMap((share) => [0, 1, 2].flatMap((mine) => { const { at, way } = boarding(ring, head, share, mine, 3, 0.5); return [[...way, [at.x, at.z] as Point], leaving(ring, [at.x, at.z], mine, 3)]; }));
      for (const s of stuff) { for (const w of ways) expect(nearestOn(s, w).distance, `${looks[ride]!.form} ${ride}`).toBeGreaterThan(BODY); for (const q of place.slots) expect(far([q.x, q.z], s)).toBeGreaterThan(BODY); }
    }
  });
});
