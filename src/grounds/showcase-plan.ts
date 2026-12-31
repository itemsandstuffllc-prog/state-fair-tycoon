import { doorSide, lookOf, sideFacing } from './buildings.ts';
import type { Light } from './ground.ts';
import { boothsOf, servicesOf, standsOf } from './layout.ts';
import { mainWays } from './map.ts';
import type { Building, GroundsMap, Point } from './map.ts';
import { boxOf, closed, inside, nearestOn } from './shapes.ts';
import data from './showcase.json';
import { STYLE } from './style.ts';

/** Every size, colour and count of the showcase hall and of the plain brick gallery. The numbers live in showcase.json, in metres. */
export const SHOWCASE = data;

/** The looks in the map that are drawn as the showcase hall and as the plain brick building. */
export const SHOWCASE_LOOK = 'showcase-hall', PLAIN_LOOK = 'plain-brick';

/** The ground before a building's front wall: the middle of the wall's foot, and the way the wall looks. Across runs to the right of somebody who looks at the wall, and out runs away from it. */
export interface FrontFrame { x: number; z: number; turn: number; wide: number; deep: number }

/** Something that stands on the plaza or the terrace, with the round of ground it takes. */
export interface Standing { kind: 'lamp' | 'umbrella' | 'bed' | 'post' | 'planter' | 'canopy post' | 'bench' | 'rack'; at: Point; r: number }

/** Where a showcase hall stands on the grounds, in scene units. Side is 1 when the food hall is to the right of the main front, and -1 when it is to the left. */
export interface ShowcaseSite {
  id: string; name: string; food: string; frame: FrontFrame; side: 1 | -1;
  /** How far the ground beside the wall on each side of the main front stays open, in metres, over the length of the wall. */
  open: { left: number; right: number };
  terrace: Point[]; steps: Point[]; plaza: Point[]; path: Point[]; standing: Standing[];
}

/** A spot of a front's own ground, across and then out, on the fair's ground. */
export const inFront = (f: FrontFrame, x: number, z: number): Point => { const c = Math.cos(f.turn), s = Math.sin(f.turn); return [f.x + x * c + z * s, f.z + z * c - x * s]; };

/** The front of a building: the wall that looks at the way its guests come by, as its door does. */
export function frontOf(b: Building, map: GroundsMap): FrontFrame {
  const box = boxOf(b.polygon), side = sideFacing(box, doorSide(b, map)), long = side % 2 === 0, turn = box.turn + [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]!, wide = long ? box.length : box.width, deep = long ? box.width : box.length;
  return { x: box.x + (Math.sin(turn) * deep) / 2, z: box.z + (Math.cos(turn) * deep) / 2, turn, wide, deep };
}

/** How far the ground beside each side wall stays open, on average over the wall. A walkway, a building, water, a stand, a booth, a hut, a landmark and the edge of the site all end it. */
export function openBeside(b: Building, map: GroundsMap): { left: number; right: number } {
  const f = frontOf(b, map), { reach, step, stand, booth, hut, spot } = data.look, near = (p: Point, q: Point, r: number): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;
  const stands = map.foodLots.flatMap((r) => standsOf(r, map)), booths = map.merchandise.flatMap((r) => boothsOf(r, map)), huts = servicesOf(map).filter((s) => !s.indoors), spots = [...map.landmarks, ...map.stages, ...map.attractions].flatMap((s) => (s.at && !s.building ? [s.at] : []));
  const blocked = (p: Point): boolean => !inside(p, map.bounds.site.polygon) || [...map.buildings, ...map.water].some((o) => o !== b && inside(p, o.polygon)) || [...map.walkways, map.foodSpine].some((w) => nearestOn(p, w.line).distance < (w.width ?? STYLE.widths.path) / 2)
    || stands.some((s) => near(p, [s.x, s.z], stand)) || booths.some((s) => near(p, [s.x, s.z], booth)) || huts.some((s) => near(p, s.at, hut)) || spots.some((s) => near(p, s, spot));
  const run = (side: number): number => { let sum = 0, n = 0; for (let t = step / 2; t < f.deep; t += step, n++) { let out = step / 2; while (out < reach && !blocked(inFront(f, side * (f.wide / 2 + out), -t))) out += step; sum += out; } return sum / n; };
  return { left: run(-1), right: run(1) };
}

const known = new WeakMap<GroundsMap, ShowcaseSite[]>();

/** Every showcase hall on the map, with its terrace on the side that has the most open ground, and its plaza joined to the nearest walkway. */
export function showcasesOf(map: GroundsMap): ShowcaseSite[] {
  const old = known.get(map);
  if (old) return old;
  const { terrace: t, plaza: g, canopies: c } = data;
  const sites = map.buildings.filter((b) => lookOf(b) === SHOWCASE_LOOK).map((b): ShowcaseSite => {
    const frame = frontOf(b, map), open = openBeside(b, map), side = open.right >= open.left ? 1 : -1, w = frame.wide / 2, at = (x: number, z: number): Point => inFront(frame, x * side, z), foot = w + t.deep + t.steps * t.tread;
    const far = w + g.food, back = -frame.deep - g.past;
    // The path runs from the middle of the plaza's outer edge to the edge of the nearest walkway.
    const from = inFront(frame, 0, g.out), way = mainWays(map).map((k) => ({ line: k.line, half: (k.width ?? STYLE.widths.path) / 2, ...nearestOn(from, k.line) })).reduce((p, q) => (q.distance < p.distance ? q : p)), l = way.distance || 1, along: Point = [(way.at[0] - from[0]) / l, (way.at[1] - from[1]) / l];
    const reach = (k: number): Point => { const s = inFront(frame, (k * g.path) / 2, g.out); let d = 0; const p = (): Point => [s[0] + along[0] * d, s[1] + along[1] * d]; while (d < l * 1.5 && nearestOn(p(), way.line).distance > way.half + 0.02) d += 0.02; return p(); };
    const standing: Standing[] = [
      // Lamps stand on the food hall's side of the plaza too, so they change sides with it. What stands before the front does as well.
      ...data.lamps.map(([x, z]): Standing => ({ kind: 'lamp', at: at(x!, z!), r: 0.5 })),
      { kind: 'umbrella', at: at(data.umbrella.x, data.umbrella.z), r: data.umbrella.r }, { kind: 'bed', at: at(data.bed.x, data.bed.z), r: data.bed.r + 0.3 }, { kind: 'post', at: at(data.post.x, data.post.z), r: 0.8 },
      ...data.planters.map(([x, z]): Standing => ({ kind: 'planter', at: at(x!, z!), r: data.planter })),
    ];
    return {
      id: b.id, name: b.name, food: map.attractions.find((a) => a.building === b.id)?.name ?? '', frame, side, open,
      terrace: [at(w, -t.from), at(w + t.deep, -t.from), at(w + t.deep, -t.to), at(w, -t.to)],
      steps: [at(w + t.deep, -t.from), at(foot, -t.from), at(foot, -t.to), at(w + t.deep, -t.to)],
      plaza: [at(-g.left, 0), at(-g.left, g.out), at(far, g.out), at(far, back), at(w, back), at(w, 0)],
      path: [inFront(frame, -g.path / 2, g.out), inFront(frame, g.path / 2, g.out), reach(1), reach(-1)],
      standing: [...standing, ...c.spring.flatMap((_, i): Standing[] => [0, 1].flatMap((e) => [c.near, c.far].map((out): Standing => ({ kind: 'canopy post', at: at(w + out, -(c.from + i * (c.wide + c.gap) + e * c.wide)), r: 0.2 }))))],
    };
  });
  known.set(map, sites);
  return sites;
}

/** Every plain brick building on the map, with its front and what stands by its door. */
export function plainBricksOf(map: GroundsMap): { id: string; name: string; frame: FrontFrame; standing: Standing[] }[] {
  const { bench, rack } = data.plainBrick;
  return map.buildings.filter((b) => lookOf(b) === PLAIN_LOOK).map((b) => { const frame = frontOf(b, map); return { id: b.id, name: b.name, frame, standing: [{ kind: 'bench', at: inFront(frame, bench[0]!, bench[1]!), r: 1.1 }, { kind: 'rack', at: inFront(frame, rack[0]!, rack[1]!), r: 1.6 }] }; });
}

/** Tells whether a tree at a point would stand in the way of a showcase hall, its terrace, its plaza or its path, or of what stands by the gallery's door. */
export function showcaseGround(map: GroundsMap): (p: Point) => boolean {
  const { house, plaza } = data.trees, sites = showcasesOf(map), doors = plainBricksOf(map).flatMap((b) => b.standing);
  const by = (p: Point, ring: readonly Point[], gap: number): boolean => inside(p, ring) || nearestOn(p, closed(ring)).distance < gap;
  return (p) => sites.some((s) => by(p, s.plaza, plaza) || by(p, s.path, plaza) || by(p, s.terrace, house) || by(p, s.steps, house)) || doors.some((d) => Math.hypot(p[0] - d.at[0], p[1] - d.at[1]) < d.r + data.plainBrick.clear);
}

/** The light that the hall, its terrace and its plaza lamps throw on the ground at night, and the lamp over the gallery's door. */
export function showcaseLights(map: GroundsMap): Light[] {
  const { front, terrace: t, corner } = data.night, { reach, power } = data.lamp, { canopies: c, sideDoor: d } = data, warm = [1, 0.72, 0.36] as const, tone = (v: readonly number[]): Light['color'] => v as unknown as Light['color'];
  return [
    ...showcasesOf(map).flatMap(({ frame: f, side, standing }): Light[] => [
      ...front.map((l): Light => ({ at: inFront(f, l.x, l.z), reach: l.reach, power: l.power, color: tone(l.color) })),
      ...c.spring.map((_, i): Light => ({ at: inFront(f, side * (f.wide / 2 + t.out), -(c.from + i * (c.wide + c.gap) + c.wide / 2)), reach: t.reach, power: t.power, color: tone(t.color) })),
      { at: inFront(f, side * (f.wide / 2 + 3), -d.at), reach: corner.reach, power: corner.power, color: tone(corner.color) },
      ...standing.filter((s) => s.kind === 'lamp').map((s): Light => ({ at: s.at, reach, power, color: warm })),
    ]),
    ...plainBricksOf(map).map((b): Light => { const l = data.plainBrick.light; return { at: inFront(b.frame, 0, 2.5), reach: l.reach, power: l.power, color: tone(l.color) }; }),
  ];
}

/** Where the plaza's lamps glow at night: across, up and along the fair's ground. */
export const showcaseLamps = (map: GroundsMap): [number, number, number][] => showcasesOf(map).flatMap((s) => s.standing.filter((q) => q.kind === 'lamp').map(({ at }): [number, number, number] => [at[0], data.lamp.high, at[1]]));
