import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import { doorSide, newParts, roofTop } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { groundLayers } from '../../../src/grounds/ground.ts';
import { boothsOf, furnitureOf, servicesOf, slideOf, stallsOf, standsOf, takenGround, treeKinds, yardsOf } from '../../../src/grounds/layout.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import type { GroundsMap, Point } from '../../../src/grounds/map.ts';
import { cornersOf } from '../../../src/grounds/pens.ts';
import { closed, grow, inside, lengthOf, nearestOn, pointAlong } from '../../../src/grounds/shapes.ts';
import { drawPlainBrick, drawShowcase, lastWord } from '../../../src/grounds/showcase.ts';
import { SHOWCASE, frontOf, openBeside, plainBricksOf, showcaseGround, showcaseLamps, showcaseLights, showcasesOf } from '../../../src/grounds/showcase-plan.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { STYLE } from '../../../src/grounds/style.ts';

const map = sceneMap(readMap(data)), hall = map.buildings.find((b) => b.id === 'hometown-showcase')!, gallery = map.buildings.find((b) => b.id === 'willow-art-gallery')!;
const site = showcasesOf(map)[0]!, plain = plainBricksOf(map)[0]!, foodHall = map.attractions.find((a) => a.building === hall.id)!;
const rings = { plaza: site.plaza, terrace: site.terrace, steps: site.steps, path: site.path };

/** Points every half metre along a line. */
const along = (line: readonly Point[]): Point[] => { const n = Math.ceil(lengthOf(line) * 2); return Array.from({ length: n + 1 }, (_, i) => pointAlong(line, (lengthOf(line) * i) / n).at); };
/** The least gap between two outlines, or zero when they overlap. */
const gap = (a: readonly Point[], b: readonly Point[]): number => (along(closed(a)).some((p) => inside(p, b)) || along(closed(b)).some((p) => inside(p, a)) ? 0 : Math.min(...along(closed(a)).map((p) => nearestOn(p, closed(b)).distance)));
/** A square round a spot. */
const square = ([x, z]: Point, half: number): Point[] => [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];
const texts = (p: Parts): string[] => paintsOf(p.signs).map((q) => JSON.parse(q).text as string);
const triangles = (p: Parts): number => p.solid.triangles + p.glass.triangles + p.glow.triangles + p.signs.triangles + p.cover.triangles;
const drawn = (draw: (p: Parts) => void): Parts => { const p = newParts(); draw(p); return p; };
const showcase = drawn((p) => drawShowcase(p, site)), brick = drawn((p) => drawPlainBrick(p, gallery, plain));

describe('the looks', () => {
  it('give the showcase and the gallery a look of their own, and nobody else', () => {
    expect([hall.look, gallery.look]).toEqual(['showcase-hall', 'plain-brick']);
    expect(map.buildings.filter((b) => b.look === 'showcase-hall' || b.look === 'plain-brick')).toHaveLength(2);
  });
  it('make the showcase the tall one and the gallery a plain low one', () => {
    expect(roofTop(hall)).toBeCloseTo(SHOWCASE.front.peak, 6);
    expect(roofTop(gallery)).toBeLessThan(8);
  });
  it('fit inside the budget, and the gallery takes few triangles', () => {
    expect(triangles(brick)).toBeLessThan(1500);
    expect(triangles(showcase) + triangles(brick)).toBeLessThan(12500);
  });
});

describe('the sides of the showcase', () => {
  const way = doorSide(hall, map), f = site.frame;
  it('turns its main front to the way its guests come by', () => {
    expect(Math.sin(f.turn) * (way[0] - f.x) + Math.cos(f.turn) * (way[1] - f.z)).toBeGreaterThan(0);
    expect(f).toEqual(frontOf(hall, map));
    // The middle of the front lies on the outline.
    expect(nearestOn([f.x, f.z], closed(hall.polygon)).distance).toBeLessThan(1e-6);
    expect([f.wide, f.deep]).toEqual([31, 43]);
  });
  it('has the food hall on the side wall with the most open ground', () => {
    const { left, right } = openBeside(hall, map);
    expect(site.open).toEqual({ left, right });
    expect(site.side === 1 ? right : left).toBeGreaterThan((site.side === 1 ? left : right) + 10);
  });
  it('changes sides when the other side is the open one', () => {
    // A pond on the open side leaves the other one.
    const [a, b, c, d] = site.steps as [Point, Point, Point, Point], pond = { id: 'pond', name: 'Pond', polygon: grow([a, b, c, d], 12) }, other: GroundsMap = { ...map, water: [...map.water, pond] };
    expect(showcasesOf(other)[0]!.side).toBe(-site.side);
    const p = newParts();
    drawShowcase(p, showcasesOf(other)[0]!);
    expect(triangles(p)).toBe(triangles(showcase));
  });
  it('steps the three canopies down in order, away from the main front', () => {
    const { spring, from, wide, gap: between } = SHOWCASE.canopies, { terrace: t } = SHOWCASE;
    expect(spring).toHaveLength(3);
    spring.slice(1).forEach((y, i) => expect(y).toBeLessThan(spring[i]! - 0.5));
    expect(from).toBeGreaterThanOrEqual(t.from);
    expect(from + 3 * wide + 2 * between).toBeLessThanOrEqual(t.to);
  });
});

describe('the words on both buildings', () => {
  it('come from the map', () => {
    const name = hall.name.toUpperCase(), last = [...new Set(name.split(' ').at(-1)!)];
    expect(new Set(texts(showcase))).toEqual(new Set([name, foodHall.name.toUpperCase(), ...last]));
    expect(texts(brick)).toEqual([gallery.name.toUpperCase()]);
  });
  it('change with the map', () => {
    const p = drawn((q) => drawShowcase(q, { ...site, name: 'Some Other Barn', food: 'Big Lunch' }));
    expect(new Set(texts(p))).toEqual(new Set(['SOME OTHER BARN', 'BIG LUNCH', 'B', 'A', 'R', 'N']));
    expect(texts(drawn((q) => drawPlainBrick(q, gallery, { ...plain, name: 'Hut' })))).toEqual(['HUT']);
  });
  it('run down the blade sign from the last word of the name', () => { expect(lastWord('Hometown Showcase')).toBe('SHOWCASE'); expect(lastWord('Barn')).toBe('BARN'); });
});

describe('the ground of the showcase', () => {
  it('stays off every walkway, and its path ends at the edge of the nearest one', () => {
    for (const [what, ring] of Object.entries(rings)) for (const w of [...map.walkways, map.foodSpine]) expect(Math.min(...along(closed(ring)).map((p) => nearestOn(p, w.line).distance)), `${what} and ${w.id}`).toBeGreaterThanOrEqual((w.width ?? STYLE.widths.path) / 2);
    for (const end of site.path.slice(2)) expect(Math.min(...map.walkways.map((w) => nearestOn(end, w.line).distance - (w.width ?? STYLE.widths.path) / 2))).toBeLessThan(0.1);
    expect(Math.min(...along(map.foodSpine.polygon).map((p) => (inside(p, site.plaza) ? 0 : 1)))).toBe(1);
  });
  it('stays off service spots, lots, stands, booths, huts, stalls, yards, plots, rides, other buildings and water', () => {
    const spots = [...map.landmarks, ...map.stages, ...map.attractions].flatMap((s) => (s.at && !('building' in s && s.building) ? [s.at] : [])), slide = slideOf(map)!;
    for (const [what, ring] of Object.entries(rings)) {
      for (const s of map.guestServices) expect(inside(s.at, ring), `${what} and ${s.id}`).toBe(false);
      for (const s of servicesOf(map)) if (!s.indoors) expect(gap(ring, square(s.at, 3.5)), s.id).toBeGreaterThan(1);
      for (const l of [...map.foodLots, ...map.merchandise]) if (l.line) expect(gap(ring, [...l.line, l.line[0]!]), l.id).toBeGreaterThan(5.5);
      for (const s of [...map.foodLots.flatMap((r) => standsOf(r, map)), ...map.merchandise.flatMap((r) => boothsOf(r, map)), ...stallsOf(map), slide]) expect(gap(ring, square([s.x, s.z], 6))).toBeGreaterThan(1);
      for (const y of yardsOf(map)) expect(gap(ring, cornersOf(y))).toBeGreaterThan(2);
      for (const r of furnitureOf(map).rides) expect(gap(ring, square(r.at, 14))).toBeGreaterThan(1);
      for (const b of [...map.buildings, ...map.water]) if (b !== hall) expect(gap(ring, b.polygon), b.id).toBeGreaterThan(4);
      for (const f of map.parcels) if (f.polygon) expect(gap(ring, f.polygon), f.id).toBeGreaterThan(2);
      for (const p of spots) expect(gap(ring, square(p, 8))).toBeGreaterThan(1);
      for (const l of furnitureOf(map).lamps) expect(inside(l, ring), what).toBe(false);
      // Nothing of it lies under the hall itself.
      expect(along(closed(ring)).some((p) => inside(p, hall.polygon) && nearestOn(p, closed(hall.polygon)).distance > 0.01), what).toBe(false);
    }
  });
  it('keeps what stands on it on open ground, apart from each other and out of the way from the path to the doors', () => {
    const { x, z, turn } = site.frame, ahead = (p: Point): Point => { const c = Math.cos(turn), s = Math.sin(turn), dx = p[0] - x, dz = p[1] - z; return [dx * c - dz * s, dx * s + dz * c]; };
    site.standing.forEach((s, i) => {
      expect([site.plaza, site.terrace, site.steps].some((r) => inside(s.at, r)), s.kind).toBe(true);
      if (s.kind !== 'canopy post') { expect(inside(s.at, site.terrace) || inside(s.at, site.steps), s.kind).toBe(false); const [u, v] = ahead(s.at); if (v > 0) expect(Math.abs(u) - s.r, s.kind).toBeGreaterThan(3.4); }
      for (const o of site.standing.slice(i + 1)) if (!(s.kind === 'canopy post' && o.kind === 'canopy post')) expect(Math.hypot(s.at[0] - o.at[0], s.at[1] - o.at[1]), `${s.kind} and ${o.kind}`).toBeGreaterThan(s.r + o.r + 0.4);
    });
  });
  it('leaves out the trees in the way and keeps every other tree in its place and kind', () => {
    const covered = showcaseGround(map), looks = (b: typeof hall): typeof hall => { const { look, ...rest } = b; return look === 'showcase-hall' || look === 'plain-brick' ? rest : b; }, without = { ...map, buildings: map.buildings.map(looks) };
    const now = treeKinds(map, takenGround(map)), before = treeKinds(without, takenGround(without)), keep = (t: { x: number; z: number }): boolean => !covered([t.x, t.z]);
    expect(now.oaks).toEqual(before.oaks.filter(keep));
    expect(now.pines).toEqual(before.pines.filter(keep));
    const gone = before.oaks.length + before.pines.length - now.oaks.length - now.pines.length;
    expect(gone).toBeGreaterThan(0);
    expect(gone).toBeLessThan(12);
    for (const t of [...now.oaks, ...now.pines]) for (const ring of Object.values(rings)) expect(inside([t.x, t.z], ring)).toBe(false);
  });
  it('is laid as part of the ground, with the zigzag brick over the grass', () => {
    const layers = groundLayers(map), without = groundLayers({ ...map, buildings: map.buildings.map((b) => (b === hall ? { ...b, look: 'cream-hall' } : b)) }), count = (l: typeof layers): number => l.reduce((n, q) => n + q.model.triangles, 0);
    expect(count(layers)).toBeGreaterThan(count(without));
    expect(count(layers) - count(without)).toBeLessThan(600);
  });
});

describe('the lights of the showcase and the gallery', () => {
  it('stand by the two buildings, with one for every plaza lamp', () => {
    const lamps = site.standing.filter((s) => s.kind === 'lamp'), lights = showcaseLights(map);
    expect(showcaseLamps(map)).toHaveLength(lamps.length);
    for (const l of lamps) expect(lights.some((q) => q.at[0] === l.at[0] && q.at[1] === l.at[1])).toBe(true);
    for (const l of lights) expect(Math.min(nearestOn(l.at, closed(hall.polygon)).distance, nearestOn(l.at, closed(gallery.polygon)).distance)).toBeLessThan(40);
  });
});

describe('the gallery', () => {
  it('keeps its bench and its bike rack by the door, off every walkway', () => {
    for (const s of plain.standing) { expect(Math.hypot(s.at[0] - plain.frame.x, s.at[1] - plain.frame.z)).toBeLessThan(8); expect(inside(s.at, gallery.polygon)).toBe(false); for (const w of map.walkways) expect(nearestOn(s.at, w.line).distance).toBeGreaterThan((w.width ?? STYLE.widths.path) / 2 + s.r); }
  });
});
