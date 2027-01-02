import { describe, expect, it } from 'vitest';
import furnishing from '../../../src/grounds/furnish.json';
import roofing from '../../../src/grounds/style.json';
import main from '../../../src/grounds/main.ts?raw';
import worldCode from '../../../src/grounds/world.ts?raw';
import wearing from '../../../src/grounds/wear.json';
import { Crowd } from '../../../src/crowd/crowd.ts';
import { solidsOf } from '../../../src/crowd/ground.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { drawBuildings, newParts, roofTop } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import type { Seen } from '../../../src/grounds/camera.ts';
import { Quiet, furnish, hang, standIn } from '../../../src/grounds/furnish.ts';
import type { Prop } from '../../../src/grounds/furnish.ts';
import { SURFACE, groundLayers } from '../../../src/grounds/ground.ts';
import { furnitureOf, islandsOf, standsOf } from '../../../src/grounds/layout.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { PLAIN, SMALL, drawFine, drawIslands, drawProps, spanLights } from '../../../src/grounds/props.ts';
import { closed, inside, nearestOn } from '../../../src/grounds/shapes.ts';
import { paintsOf } from '../../../src/grounds/signs.ts';
import { boardOn, drawMats, drawStands, gradesOn } from '../../../src/grounds/stands.ts';
import type { Grade } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';
import { crackPicture, flawsOf, lotsWorn, padsOf, tracksOf, tread, wearField, withFlaws } from '../../../src/grounds/wear.ts';
import { EMPTY_LOT } from '../../../src/labels.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const kinds = Object.keys(furnishing.kinds) as Prop[];
/** A fair as the page opens it: its stands, its network and all that is laid and stood between them. */
function fairAt(start: 'rundown' | 'today', seed = 1) {
  const day = new DayController({ ...DEFAULT_SETTINGS, seed, start }), worn = start === 'rundown', gradeOf = gradesOn(day.lots.onLot), walks = new Walks(map, gradeOf), lots = lotsWorn(map, gradeOf), { lamps, trees } = furnitureOf(map);
  const plan = { things: furnish(map, walks, CROWD.ground.body, worn, lots), ...hang(map, walks.ground, worn, lamps) }, layers = groundLayers(map), wear = wearField(map, layers, { worn, lots, trees: [...trees.oaks, ...trees.pines] });
  tread(map, wear.bytes, tracksOf(walks), worn);
  // How clear each spot was before its thing stood there.
  const rooms = Object.fromEntries(kinds.map((k) => [k, plan.things[k].map((t) => walks.ground.roomAt(t.x, t.z))])) as Record<Prop, number[]>;
  standIn(walks.ground, plan.things);
  return { day, worn, gradeOf, walks, lots, lamps, plan, rooms, layers, wear, flaws: flawsOf(map, worn) };
}
const run = fairAt('rundown'), today = fairAt('today'), both = [run, today];
const drawn = (draw: (p: Parts) => void): Parts => { const p = newParts(); draw(p); return p; }, size = (p: Parts): number => p.solid.triangles + p.glass.triangles + p.glow.triangles + p.signs.triangles;

describe('what stands between the stands', () => {
  it('is as many of each as the data file says, fewer and worn at the run-down fair', () => {
    for (const { plan, worn } of both) for (const k of kinds) expect(plan.things[k], k).toHaveLength(furnishing.kinds[k][worn ? 'worn' : 'tidy']);
    for (const k of ['table', 'bench', 'bin', 'planter'] as const) expect(run.plan.things[k].length, k).toBeLessThan(today.plan.things[k].length * 0.6);
    for (const k of ['pallet', 'plank'] as const) { expect(today.plan.things[k]).toEqual([]); expect(run.plan.things[k].length).toBeGreaterThan(20); }
    expect(run.plan.things.weeds.length).toBeGreaterThan(today.plan.things.weeds.length * 5);
    expect(run.plan.spans.length).toBeLessThan(today.plan.spans.length); expect(run.plan.flags.length).toBeLessThan(today.plan.flags.length);
  });
  it('is never in anybody\'s way: not on a walkway, in a line, at a door or in something solid', () => {
    for (const { plan, walks, lots, rooms } of both) {
      // Asked of the network itself, and not of the class that placed them.
      const slots = walks.places.flatMap((p) => p.slots), bins = new Map<string, Point[]>();
      for (const s of slots) { const k = `${Math.floor(s.x / 5)},${Math.floor(s.z / 5)}`; bins.set(k, [...(bins.get(k) ?? []), [s.x, s.z]]); }
      for (const k of kinds) for (const [n, { x, z }] of plan.things[k].entries()) {
        const room = furnishing.kinds[k].room, i = Math.floor(x / 5), j = Math.floor(z / 5);
        expect(rooms[k][n], k).toBeGreaterThanOrEqual(room); if (furnishing.kinds[k].solid) expect(walks.ground.roomAt(x, z), k).toBeLessThan(CROWD.ground.body);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of bins.get(`${i + a},${j + b}`) ?? []) expect(Math.hypot(s[0] - x, s[1] - z), `${k} at a spot to stand`).toBeGreaterThan(room + 0.3);
        // Nothing lies on the mat of a stand, and nothing but weeds on an open lot.
        if (k !== 'weeds') for (const l of lots) if (l.empty) expect(Math.hypot(l.x - x, l.z - z)).toBeGreaterThan(5);
      }
      for (const k of ['table', 'bench', 'planter', 'crates', 'weeds'] as const) for (const { x, z } of plan.things[k].slice(0, 400)) walks.links.forEach((list, i) => { const a = walks.knots[i]!; if (Math.abs(a.x - x) > 30 || Math.abs(a.z - z) > 30) return; for (const l of list) { const b = walks.knots[l.to]!; expect(nearestOn([x, z], [[a.x, a.z], [b.x, b.z]]).distance, k).toBeGreaterThan(l.room + furnishing.kinds[k].room); } });
    }
  }, 120_000);
  it.each([['today', 1], ['today', 6], ['rundown', 9]] as const)('is not walked through by anybody in a played hour: %s, crowd %i', (start, seed) => {
    const { day, walks, plan } = start === 'today' ? today : run, hour = DAY.secondsPerHour, crowd = new Crowd(walks, 6000, seed), view: Seen = { x: -10, z: 80, heading: 0.49, across: 420, along: 420, height: 420 };
    day.open(3); for (let h = 0; h < 5; h++) day.goTo(h + 1);
    const bins = new Map<string, [number, number, number][]>();
    for (const k of [...PLAIN, 'planter', 'crates', 'bales'] as const) for (const { x, z } of plan.things[k]) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = `${Math.floor(x / 4) + i},${Math.floor(z / 4) + j}`; bins.set(key, [...(bins.get(key) ?? []), [x, z, furnishing.kinds[k].room]]); }
    let seen = 0, hit = 0;
    for (let t = 4 * hour; t < 5 * hour; t += hour / 40) { crowd.advance(t / hour, day.crowds.slice(0, 5), view); const { pose, count } = crowd.show(view); for (let i = 0; i < count; i++) { const u = pose[i * 4]!, v = pose[i * 4 + 1]!; seen++; for (const [x, z, r] of bins.get(`${Math.floor(u / 4)},${Math.floor(v / 4)}`) ?? []) if (Math.hypot(u - x, v - z) < r * 0.8) hit++; } }
    expect(seen).toBeGreaterThan(10000); expect(hit).toBe(0);
  }, 120_000);
  it('is the same every time the same fair is opened', () => {
    const again = fairAt('rundown');
    expect(again.plan).toEqual(run.plan); expect(again.flaws).toEqual(run.flaws); expect(Buffer.compare(again.wear.bytes, run.wear.bytes)).toBe(0);
  });
  it('has lamps out and bulbs dead at the run-down fair only', () => {
    expect(today.plan.dark.size).toBe(0); expect(run.plan.dark.size).toBe(Math.ceil((run.lamps.length - furnishing.lamps.at) / furnishing.lamps.dead.worn));
    const out = (p: Parts): number => p.solid.colors.filter((c) => c === furnishing.colors.out).length;
    expect(out(drawn((p) => drawFine(p, today.plan.things, today.plan, today.lamps, false)))).toBe(0); expect(out(drawn((p) => drawFine(p, run.plan.things, run.plan, run.lamps, true)))).toBeGreaterThan(100);
  });
  it('strings bulbs over people\'s heads, from lamp to lamp, clear of the buildings, with light under them', () => {
    for (const { plan, lamps } of both) for (const { from, to } of plan.spans) { const a = lamps[from]!, b = lamps[to]!; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(furnishing.strings.most); for (let t = 0; t <= 1; t += 0.05) { const at: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; expect(map.buildings.some((q) => q.kind !== 'stage' && inside(at, q.polygon))).toBe(false); } }
    expect(STYLE.lamps.high - furnishing.strings.sag - 0.7).toBeGreaterThan(2.4);
    for (const { plan, lamps, worn } of both) { const lights = spanLights(plan, lamps, worn); expect(lights.length).toBeGreaterThan(50); for (const { at } of lights) expect(plan.spans.some((s) => !s.cloth && nearestOn(at, [lamps[s.from]!, lamps[s.to]!]).distance < 0.01)).toBe(true); }
    expect(spanLights(undefined, [], false)).toEqual([]);
  });
  it('puts round planters at lamps of the food street, where the crowd walks round them', () => {
    const islands = islandsOf(map), rounds = solidsOf(map).rounds.filter((r) => r.what === 'island');
    expect(islands.length).toBeGreaterThan(8); expect(rounds.map((r) => r.at)).toEqual(islands);
    for (const q of islands) { expect(inside(q, map.foodSpine.polygon)).toBe(true); expect(furnitureOf(map).lamps).toContainEqual(q); expect(nearestOn(q, closed(map.foodSpine.polygon)).distance).toBeGreaterThanOrEqual(furnishing.islands.room); for (const w of [run.walks, today.walks]) expect(w.ground.roomAt(q[0] + 1, q[1])).toBe(0); }
    expect(furnishing.islands.seat + 0.21).toBeLessThan(furnishing.islands.room);
  });
});

describe('what each level of graphics shows', () => {
  it('leaves out at low all that stands between the stands, and the small things at medium', () => {
    expect([...PLAIN, ...SMALL].sort()).toEqual([...kinds].sort());
    for (const { plan, worn, lamps } of both) { const at = (list: readonly Prop[], draw: (p: Parts) => void): void => { const empty = drawn(draw), none = { ...plan, things: Object.fromEntries(kinds.map((k) => [k, list.includes(k) ? [] : plan.things[k]])) as typeof plan.things }; expect(size(empty)).toBeGreaterThan(size(drawn((p) => (list === PLAIN ? drawProps(p, none.things, worn) : drawFine(p, none.things, none, lamps, worn))))); }; at(PLAIN, (p) => drawProps(p, plan.things, worn)); at(SMALL, (p) => drawFine(p, plan.things, plan, lamps, worn)); }
    expect(main).toContain("world.detail = shown === 'low' ? 0 : shown === 'medium' ? 1 : 2");
    expect(worldCode).toContain('props.visible = detail > 0; props.geometry.setDrawRange(0, detail > 1 ? Infinity : large);'); expect(worldCode).toContain('drawStands(kit, stands, map.signs?.stands, gradeOf, onLot, EMPTY_LOT, small);'); expect(worldCode).toContain('of this.things.fine) mesh.visible = detail > 1;');
  });
  it('stays inside what each level may cost', () => {
    for (const { plan, worn, lamps } of both) {
      const props = size(drawn((p) => drawProps(p, plan.things, worn))), fine = size(drawn((p) => drawFine(p, plan.things, plan, lamps, worn)));
      expect(props).toBeLessThan(55_000); expect(props + fine).toBeLessThan(260_000);
    }
    // One mesh for the things and one for the bulbs: two more draw calls, whatever their number, and one for the lobes of the trees.
    expect(worldCode.slice(worldCode.indexOf('  settle('), worldCode.indexOf('  /** Sets how much detail')).match(/this\.add\(/g)).toHaveLength(2);
    // What every level draws: the boards, the mats, the islands and the roofs' seams.
    expect(size(drawn((p) => drawIslands(p, islandsOf(map), false)))).toBeLessThan(12_000);
  });
});

describe('the ground', () => {
  const at = (w: typeof run.wear, [x, z]: Point): number[] => { const i = (Math.floor(z + w.rows / 2) * w.columns + Math.floor(x + w.columns / 2)) * 4; return [...w.bytes.subarray(i, i + 4)]; };
  it('knows what is paved, and is bare on an open lot and before a counter', () => {
    const { lots, wear } = run;
    for (const l of lots.filter((q) => q.empty)) expect(at(wear, [l.x, l.z])[1]).toBeGreaterThan(200);
    for (const l of lots.filter((q) => !q.empty)) { const ahead: Point = [l.x + Math.sin(l.turn) * 4, l.z + Math.cos(l.turn) * 4]; expect(at(wear, ahead)[1]).toBeGreaterThan(40); }
    const [x, z] = map.foodSpine.line[Math.floor(map.foodSpine.line.length / 2)]!; expect(at(wear, [x, z])[0]).toBeGreaterThan(200);
  });
  it('is trodden along the ways that cross the lawn, harder at the run-down fair', () => {
    const tracks = tracksOf(run.walks), sum = (w: typeof run.wear, k: number): number => { let s = 0; for (let i = k; i < w.bytes.length; i += 4) s += w.bytes[i]!; return s; };
    expect(tracks.length).toBeGreaterThan(100); for (const [a, b] of tracks) expect(run.walks.ground.isPaved((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).toBe(false);
    for (const k of [1, 2]) expect(sum(run.wear, k), `sheet ${k}`).toBeGreaterThan(sum(today.wear, k) * 1.1);
  });
  it('has its potholes at the run-down fair only, never in the brick or under a hall, as many as the data file says', () => {
    expect(today.flaws.potholes).toEqual([]); expect(run.flaws.potholes).toHaveLength(wearing.potholes.worn);
    expect(run.flaws.patches).toHaveLength(wearing.patches.worn); expect(today.flaws.patches).toHaveLength(wearing.patches.tidy); expect(wearing.patches.tidy).toBeLessThan(wearing.patches.worn);
    for (const f of [...run.flaws.potholes, ...run.flaws.patches]) { expect(nearestOn(f.at, map.foodSpine.line).distance).toBeGreaterThan(STYLE.widths.brick / 2); expect(map.buildings.some((b) => inside(f.at, b.polygon))).toBe(false); }
  });
  it('lays them over the paths and under the brick, and changes no other layer', () => {
    const now = withFlaws(run.layers, run.flaws), extra = now.filter((l) => !run.layers.includes(l));
    expect(extra).toHaveLength(1); expect(extra[0]!.surface).toBe(SURFACE.paved); expect(now.filter((l) => run.layers.includes(l))).toEqual(run.layers);
    expect(now.indexOf(extra[0]!)).toBeLessThan(now.findIndex((l) => l.surface === SURFACE.brick));
  });
  it('has a pad under every ride, with its line inside it, brighter at today\'s fair', () => {
    const pads = padsOf(map), { rides } = furnitureOf(map), none = { patches: [], potholes: [] }, model = (worn: boolean) => withFlaws(run.layers, none, pads, worn).find((l) => !run.layers.includes(l))!.model;
    expect(pads.map((p) => p.at)).toEqual(rides.map((r) => r.at));
    pads.forEach(({ r }, i) => { const room = (STYLE.rideRoom as Record<string, number>)[rides[i]!.kind]!; expect(r).toBeLessThan(room); expect(r).toBeGreaterThan(room * 0.85); });
    const p = model(false).points; for (let i = 0; i < p.length; i += 3) expect(pads.some(({ at, r }) => Math.hypot(p[i]! - at[0], p[i + 2]! - at[1]) < r + 0.01)).toBe(true);
    expect(model(true).colors).toContain(wearing.pads.faint); expect(model(true).colors).not.toContain(wearing.pads.ink); expect(model(false).colors).toContain(wearing.pads.ink);
  });
  it('has cracks that repeat without a seam', () => {
    const cells = crackPicture(), n = wearing.cracks.size, inked = cells.filter((v) => v > 60).length / cells.length;
    expect(cells).toHaveLength(n * n); expect(inked).toBeGreaterThan(0.005); expect(inked).toBeLessThan(0.15); expect(crackPicture()).toEqual(cells);
    // A crack that leaves one edge comes in at the other.
    const edge = (x: number): number[] => Array.from({ length: n }, (_, y) => cells[y * n + x]!), left = edge(0), right = edge(n - 1), near = (y: number): number => Math.max(...[-2, -1, 0, 1, 2].map((d) => right[(y + d + n) % n]!));
    left.forEach((v, y) => { if (v > 200) expect(near(y)).toBeGreaterThan(0); });
  });
});

describe('the lots', () => {
  it('have a board with the words of the labels and their number on every open lot, and none on any other', () => {
    for (const { day, gradeOf } of both) {
      const copies = map.foodLots.flatMap((r) => standsOf(r, map)), { onLot } = day.lots;
      copies.forEach((_, i) => {
        const words = paintsOf(drawn((p) => drawStands(p, copies.slice(i, i + 1), [], () => gradeOf(i), [onLot[i] ?? null], EMPTY_LOT)).signs).map((q) => JSON.parse(q).text as string), open = onLot[i] === null;
        expect(words.includes(EMPTY_LOT.name), `lot ${i + 1}`).toBe(open); expect(words.includes(EMPTY_LOT.line)).toBe(open);
        if (!open) expect(words).toContain(onLot[i]!.sign);
      });
      const boards = solidsOf(map, gradeOf).lines.filter((l) => l.what === 'board');
      expect(boards.map((b) => b.line)).toEqual(copies.filter((_, i) => onLot[i] === null).map(boardOn));
    }
    expect(run.lots.filter((l) => l.empty).length).toBeGreaterThan(30);
    for (const t of [EMPTY_LOT.name, EMPTY_LOT.line]) expect(t).not.toMatch(/[^A-Z ]/);
  });
  it('stand their board on their own ground, and turn its words to the camera', () => {
    map.foodLots.flatMap((r) => standsOf(r, map)).forEach((c) => {
      const k = c.scale ?? 1, [a, b] = boardOn(c), long = Math.hypot(a[0] - b[0], a[1] - b[1]); expect(long).toBeCloseTo(STANDS.empty.board.wide * k);
      for (const q of [a, b]) { const x = q[0] - c.x, z = q[1] - c.z, u = x * Math.cos(c.turn) - z * Math.sin(c.turn), v = x * Math.sin(c.turn) + z * Math.cos(c.turn); expect(Math.abs(u)).toBeLessThan((STANDS.empty.wide / 2) * k); expect(Math.abs(v)).toBeLessThan((STANDS.empty.deep / 2) * k); }
      // It runs more across the picture than into it.
      expect(Math.abs(a[0] - b[0])).toBeGreaterThan(Math.abs(a[1] - b[1]));
    });
  });
});

describe('the stands', () => {
  it('have a better floor before the counter the better they are, and an open lot has none', () => {
    const lots = map.foodLots.flatMap((r) => standsOf(r, map)), pale = (g: Grade | null): number => drawn((p) => drawMats(p, lots, () => g)).solid.colors.filter((c) => c === STANDS.mats.pale).length;
    expect([pale(null), drawn((p) => drawMats(p, lots, () => 1)).solid.triangles]).toEqual([0, 0]); expect(drawn((p) => drawMats(p, lots, () => 2)).solid.triangles).toBe(lots.length * 2); expect(pale(2)).toBe(0); expect(pale(3)).toBeGreaterThan(0); expect(pale(4)).toBeGreaterThanOrEqual(pale(3));
  });
});

describe('the roofs', () => {
  it('get their patches and rust at the run-down fair only, and stand no taller than the markers over them', () => {
    const tidy = drawn((p) => drawBuildings(p, map)), worn = drawn((p) => drawBuildings(p, map, true));
    expect(worn.solid.triangles).toBeGreaterThan(tidy.solid.triangles + 400); expect(worn.signs.triangles).toBe(tidy.signs.triangles); expect(worn.glass.triangles).toBe(tidy.glass.triangles);
    expect(size(worn)).toBeLessThan(90_000);
    for (const b of map.buildings) expect(roofTop(b)).toBeGreaterThanOrEqual(0);
    expect(roofing.roofs.monitor.high + 0.75).toBeLessThan(STYLE.markerHeights.low + 1);
  });
  it('keep every piece over their own building, and every porch off the ground', () => {
    // The showcase hall has a plaza of its own, with other tests.
    const own = { ...map, buildings: map.buildings.filter((b) => b.look !== 'showcase-hall' && b.style !== 'showcase-hall') }, p = drawn((q) => drawBuildings(q, own, true)), outlines = own.buildings.map((b) => closed(b.polygon));
    for (let i = 0; i < p.solid.points.length; i += 27) { const at: Point = [p.solid.points[i]!, p.solid.points[i + 2]!]; expect(own.buildings.some((b, k) => inside(at, b.polygon) || nearestOn(at, outlines[k]!).distance < 10), `${at}`).toBe(true); }
  });
});

it('asks whether a spot is quiet of the network, which a walkway never is', () => {
  const quiet = new Quiet(new Walks(map, run.gradeOf), map, CROWD.ground.body), way = map.walkways[0]!.line;
  for (let i = 0; i + 1 < way.length; i++) expect(quiet.free([(way[i]![0] + way[i + 1]![0]) / 2, (way[i]![1] + way[i + 1]![1]) / 2], 0.3)).toBe(false);
});
