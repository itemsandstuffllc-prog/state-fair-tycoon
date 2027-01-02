import type { Walks } from '../crowd/walk.ts';
import { CROWD } from '../crowd/settings.ts';
import { FURNISH, Quiet } from './furnish.ts';
import type { Hung, Span, Things } from './furnish.ts';
import type { Parts } from './buildings.ts';
import type { Light } from './ground.ts';
import { drawFine, spanLights } from './props.ts';
import { STYLE } from './style.ts';
import { furnitureOf, standsOf } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { lengthOf, nearestOn, pointAlong, random } from './shapes.ts';

// More strings of bulbs, for the highest levels: along the lawns on both sides of the food street, over the walks to poles between the stands, and inside the main gate.
// They hang from the poles and lamps that are there, and from a few poles more where nobody walks. They keep away from the chairlift and off the stands, whose names they would hide.

const S = FURNISH.garlands;

/** Where the strings hang: all the poles and lamps they may be tied to, how many of the last are poles of their own, and what is tied to which. */
export interface Garlands { posts: Point[]; own: number; hung: Hung }

/** Draws the strings and the poles of their own. */
export function drawGarlands(p: Parts, { posts, own, hung }: Garlands, worn: boolean): void {
  for (const [x, z] of posts.slice(posts.length - own)) { p.solid.round(S.thick, S.thick * 0.7, STYLE.lamps.high, x, 0, z, FURNISH.colors.iron, 5); p.glow.ball(0.16, x, STYLE.lamps.high + 0.12, z, FURNISH.colors.bulb); }
  drawFine(p, Object.fromEntries(Object.keys(FURNISH.kinds).map((k) => [k, []])) as unknown as Things, hung, posts, worn);
}

/** What they throw on the ground at night, which is less than older strings do, so that the stands stay the brightest. */
export const garlandLights = ({ posts, hung }: Garlands, worn: boolean): Light[] => spanLights(hung, posts, worn).map((l) => ({ ...l, power: l.power * S.light }));

/** How near two straight pieces come to each other. */
const apart = (a: readonly [Point, Point], b: readonly [Point, Point]): number => {
  const side = (p: Point, q: Point, r: Point): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0 && side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0) return 0;
  return Math.min(...a.map((p) => nearestOn(p, b).distance), ...b.map((p) => nearestOn(p, a).distance));
};

/** Hangs them. `poles` are those of the scenery, and `taken` is what hangs on them already. The same fair always gives the same ones. */
export function garlandsOf(map: GroundsMap, walks: Walks, { poles, held, hung }: { poles: readonly Point[]; held: number; hung: Hung }, worn: boolean): Garlands {
  const { line } = map.foodSpine, long = lengthOf(line), next = random(S.seed), quiet = new Quiet(walks, map, CROWD.ground.body, false), stands = map.foodLots.flatMap((r) => standsOf(r, map)), gate = map.gates.find((g) => g.main)!.at;
  const lifts = map.landmarks.flatMap((l) => (l.line ? l.line.slice(1).map((p, i): [Point, Point] => [l.line![i]!, p]) : []));
  const posts: Point[] = [...poles.slice(0, held), ...furnitureOf(map).lamps], first = posts.length, spans: Span[] = [], had = new Set(hung.spans.map(({ from, to }) => `${Math.min(from, to)} ${Math.max(from, to)}`)), many = new Map<number, number>();
  /** Where a spot is by the food street: how far along it, and how far off to which side. Null where the street has ended. */
  const along = (p: Point): { at: number; off: number } | null => { const near = nearestOn(p, line), at = Math.hypot(near.at[0] - line[0]![0], near.at[1] - line[0]![1]), off = (p[0] - near.at[0]) * near.along[1] - (p[1] - near.at[1]) * near.along[0]; return at > 0.5 && at < long - 0.5 ? { at, off } : null; };
  const tie = (from: number, to: number, clear: number): boolean => {
    const way: [Point, Point] = [posts[from]!, posts[to]!], far = Math.hypot(way[1][0] - way[0][0], way[1][1] - way[0][1]), key = `${Math.min(from, to)} ${Math.max(from, to)}`;
    if (had.has(key) || far < S.least || far > S.most || (many.get(from) ?? 0) >= S.each || (many.get(to) ?? 0) >= S.each || lifts.some((l) => apart(way, l) < S.lift) || stands.some((s) => nearestOn([s.x, s.z], way).distance < clear)) return false;
    had.add(key);
    for (const i of [from, to]) many.set(i, (many.get(i) ?? 0) + 1);
    if (next() < (worn ? S.worn : 1)) spans.push({ from, to, cloth: false });
    return true;
  };
  for (const side of [-1, 1]) {
    // From pole to pole along the lawns.
    const row = posts.flatMap((p, i) => { const a = along(p); return a && a.off * side > S.lawn[0]! && a.off * side < S.lawn[1]! ? [{ i, at: a.at }] : []; }).sort((a, b) => a.at - b.at);
    row.forEach(({ i, at }, k) => { const to = row.slice(k + 1).find((r) => r.at - at > S.least); if (to) tie(i, to.i, S.stands); });
    // Then over the walk, to a pole in every other gap between two stands, where nobody has their way.
    const lots = stands.flatMap((s) => { const a = along([s.x, s.z]); return a && a.off * side > S.lawn[1]! && a.off * side < S.row ? [a] : []; }).sort((a, b) => a.at - b.at);
    for (let k = 1; k < lots.length; k += S.every) {
      const a = lots[k - 1]!, b = lots[k]!, mid = pointAlong(line, (a.at + b.at) / 2), off = ((a.off + b.off) / 2) - side * S.ahead, spot: Point = [mid.at[0] + mid.along[1] * off, mid.at[1] - mid.along[0] * off];
      if (b.at - a.at > S.gap || !quiet.free(spot, S.room)) continue;
      posts.push(spot);
      const near = row.map((r) => ({ i: r.i, far: Math.abs(r.at - (a.at + b.at) / 2) })).sort((x, y) => x.far - y.far).slice(0, 2), ties = near.filter((r) => tie(r.i, posts.length - 1, S.beside));
      if (!ties.length) posts.pop();
    }
  }
  // Inside the gate each post goes to its nearest neighbours.
  const by = posts.flatMap((p, i) => (i < first && Math.hypot(p[0] - gate[0], p[1] - gate[1]) < S.gate ? [i] : []));
  by.flatMap((i) => by.flatMap((j) => (j > i ? [{ i, j, far: Math.hypot(posts[i]![0] - posts[j]![0], posts[i]![1] - posts[j]![1]) }] : []))).sort((a, b) => a.far - b.far || a.i - b.i || a.j - b.j).forEach(({ i, j }) => tie(i, j, S.stands));
  return { posts, own: posts.length - first, hung: { spans, flags: [], dark: new Set() } };
}
