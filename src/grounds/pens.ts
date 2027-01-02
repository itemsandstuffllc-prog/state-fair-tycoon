import plan from './animals.json';
import type { Building, GroundsMap, Point } from './map.ts';
import { inside, nearestOn, outward, pointAlong, random, turnTo } from './shapes.ts';
import type { Taken } from './shapes.ts';
import { STYLE } from './style.ts';

/** A thing on a pen's floor that animals eat or drink from and walk round. Its place is across and deep from the pen's middle. A round one has a radius and no width. */
export interface Fit { kind: 'trough' | 'bale' | 'hay' | 'dish' | 'tub' | 'hutch'; u: number; v: number; wide: number; deep: number; round: number; high: number }

/** A pen for animals: its middle, the way its open side looks, its size, the id of its barn, what it holds and what stands on its floor. A yard is a pen out of doors. A small pen is part of a larger one, behind low boards. */
export interface Pen { barn: string; x: number; z: number; turn: number; wide: number; deep: number; yard: boolean; kinds: readonly string[]; small: boolean; fits: readonly Fit[] }

/** How the animals are made: realistic bodies, modeled ones, or built in code. */
export type AnimalSetting = 'realistic' | 'modeled' | 'code';

/** Which animals live where, what they do and how they are drawn. The values live in animals.json. */
export const FARM = plan;

/** One animal, standing still, and the id of its barn. */
export interface Animal { barn: string; kind: string; x: number; z: number; turn: number; scale: number; color: string }

/** What one barn holds: a list of kinds for each pen and for each yard, taken in turn, and the size of its yards when it is not the usual one. */
interface Holds { pens: string[][]; yards: string[][]; room?: { wide: number; deep: number; off: number; most: number } }
const holdsOf = (barn: string): Holds => { const all = FARM.barns as Record<string, Holds>; return all[barn] ?? all.other!; };

/** True for a barn that is drawn with open sides: those in the barns' own zone. */
export const isOpenBarn = (b: Building): boolean => b.kind === 'barn' && b.zone === STYLE.barns.zone && !b.look;

/** An edge of an outline with the way that is out from it. */
interface Edge { a: Point; b: Point; long: number; along: Point; out: Point }

/** The edges of an outline, each with its way out. */
export function edgesOf(ring: readonly Point[]): Edge[] {
  const r = outward(ring);
  return r.map((a, i) => { const b = r[(i + 1) % r.length]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]), along: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; return { a, b, long, along, out: [-along[1], along[0]] }; });
}

/** Where the aisle runs out through the ends of a barn, given in the barn's own terms: where an edge crosses the line under the ridge. */
export function doorsOf(ring: readonly Point[]): { at: Point; out: Point }[] {
  return edgesOf(ring).filter(({ a, b }) => a[1] > 0 !== b[1] > 0).map(({ a, b, out }) => ({ at: [a[0] + ((b[0] - a[0]) * -a[1]) / (b[1] - a[1]), 0], out }));
}

const box = (kind: Fit['kind'], size: { wide: number; deep: number; high: number }, u: number, v: number): Fit => ({ kind, u, v, wide: size.wide, deep: size.deep, round: 0, high: size.high });
const drum = (kind: Fit['kind'], size: { round: number; high: number }, u: number, v: number): Fit => ({ kind, u, v, wide: 0, deep: 0, round: size.round, high: size.high });

/** Gives a pen under a roof its animals and its trough. A pen for small animals becomes a few smaller ones side by side. */
export function furnished(p: Omit<Pen, 'kinds' | 'small' | 'fits'>, index: number): Pen[] {
  const { pens } = holdsOf(p.barn), kinds = pens[index % pens.length] ?? [], { fits, small } = FARM, back = -p.deep / 2;
  if (!kinds.some((k) => small.kinds.includes(k))) {
    // Every so many pens there is a bale beside the trough.
    const bale = (index * 0.618 + 0.4) % 1 < fits.bale.share ? [box('bale', fits.bale, -p.wide * 0.25, back + fits.bale.in)] : [];
    return [{ ...p, kinds, small: false, fits: [box('trough', fits.trough, p.wide * 0.25, back + fits.trough.in), ...bale] }];
  }
  const wide = p.wide / small.split, c = Math.cos(p.turn), s = Math.sin(p.turn);
  return Array.from({ length: small.split }, (_, i): Pen => { const u = (i + 0.5) * wide - p.wide / 2; return { ...p, x: p.x + u * c, z: p.z - u * s, wide, kinds, small: true, fits: [box('dish', fits.dish, i % 2 ? wide * 0.15 : -wide * 0.15, back + fits.dish.in)] }; });
}

/** The pens under a barn's roof, along the open sides where they can be seen, with a gap at each door. */
export function pensUnder(ring: readonly Point[], barn = ''): Pen[] {
  const { wide, deep, gap } = STYLE.barns.pen, doors = doorsOf(ring);
  return edgesOf(ring).flatMap(({ a, along, out, long }) => {
    // The corners are left to one side only, so no two pens cross.
    const room = long - deep * 2 - 1, n = Math.floor(room / wide);
    return Array.from({ length: Math.max(0, n) }, (_, i) => {
      const s = deep + 0.5 + (room * (i + 0.5)) / n, back = deep / 2 + 0.2;
      return { barn, x: a[0] + along[0] * s - out[0] * back, z: a[1] + along[1] * s - out[1] * back, turn: turnTo(out), wide: room / n, deep, yard: false };
    }).filter((p) => !doors.some((d) => Math.hypot(d.at[0] - p.x, d.at[1] - p.z) < gap + p.wide / 2));
  }).flatMap(furnished);
}

/** The corners of a pen on the ground. */
export function cornersOf({ x, z, turn, wide, deep }: Pick<Pen, 'x' | 'z' | 'turn' | 'wide' | 'deep'>, margin = 0): Point[] {
  const c = Math.cos(turn), s = Math.sin(turn), w = wide / 2 + margin, d = deep / 2 + margin;
  return ([[-w, -d], [w, -d], [w, d], [-w, d]] as const).map(([u, v]): Point => [x + u * c + v * s, z - u * s + v * c]);
}

/** True when a patch of ground is free all over and keeps this far from every walkway. */
export function patchFree(p: Pick<Pen, 'x' | 'z' | 'turn' | 'wide' | 'deep'>, map: GroundsMap, taken: Taken, fromWay: number): boolean {
  const c = Math.cos(p.turn), s = Math.sin(p.turn), nu = Math.ceil(p.wide / 1.5), nv = Math.ceil(p.deep / 1.5);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = (i / nu - 0.5) * p.wide, v = (j / nv - 0.5) * p.deep, q: Point = [p.x + u * c + v * s, p.z - u * s + v * c];
    if (!taken.free(q) || map.walkways.some((w) => nearestOn(q, w.line).distance < fromWay)) return false;
  }
  return true;
}

/** What stands in a yard: a trough and a heap of hay, or for small animals two dishes, a low tub of water and a hutch. */
function yardFits(wide: number, deep: number, small: boolean, index: number): Fit[] {
  const { yardTrough: t, hay, dish, tub, hutch } = FARM.fits, w = wide / 2, d = deep / 2;
  return small ? [box('dish', dish, w - 1.6, -d + 1), box('dish', dish, -w + 2, d - 1.2), drum('tub', tub, -w + tub.in + 1, -d + tub.in), box('hutch', hutch, w - hutch.side, d - hutch.in)] : [box('trough', t, w - t.side, -d + t.in), drum('hay', hay, -w + hay.in, d - hay.in + (index % 2) * 0.3)];
}

/** Puts a few yards beside each barn that has animals out of doors, on ground that nothing else has. Marks them as taken. */
export function placeYards(map: GroundsMap, taken: Taken): Pen[] {
  const { yard } = STYLE.barns, fences = map.bounds.gatedGrounds, plots = map.parcels.flatMap((p) => (p.polygon ? [p.polygon] : [])), known = FARM.barns as Record<string, Holds>;
  let index = 0;
  return map.buildings.filter((b) => isOpenBarn(b) || known[b.id]?.room).flatMap((b) => {
    const mine: Pen[] = [], { yards, room = yard } = holdsOf(b.id);
    // The longest sides first, a pen at a time along each.
    for (const e of edgesOf(b.polygon).sort((p, q) => q.long - p.long)) for (let s = room.wide / 2; s < e.long && mine.length < room.most; s += 3) {
      const { at } = pointAlong([e.a, e.b], s), off = room.off + room.deep / 2, kinds = yards[mine.length % yards.length]!, small = kinds.some((k) => FARM.small.kinds.includes(k));
      const pen: Pen = { barn: b.id, x: at[0] + e.out[0] * off, z: at[1] + e.out[1] * off, turn: turnTo(e.out), wide: room.wide, deep: room.deep, yard: true, kinds, small, fits: yardFits(room.wide, room.deep, small, index) }, corners = cornersOf(pen);
      if (!corners.every((q) => fences.some((g) => inside(q, g.polygon)) && !plots.some((r) => inside(q, r)) && map.zones.some((k) => k.id === b.zone && k.polygons.some((r) => inside(q, r))))) continue;
      if (!patchFree(pen, map, taken, STYLE.widths.path / 2 + 1) || mine.some((q) => Math.hypot(q.x - pen.x, q.z - pen.z) < room.wide + 1)) continue;
      mine.push(pen);
      index++;
      taken.area(corners, 0.5);
    }
    return mine;
  });
}

/** True when a round patch of a pen's floor has nothing standing on it. */
const floorFree = (pen: Pen, u: number, v: number, r: number): boolean => pen.fits.every((f) => (f.round > 0 ? Math.hypot(u - f.u, v - f.v) > f.round + r : Math.abs(u - f.u) > f.wide / 2 + r || Math.abs(v - f.v) > f.deep / 2 + r));

/** The animals that are built in code, always the same ones. They stand where the living ones of the same kinds live, off the troughs and the hutches, and some pens stand empty. Where a pen holds two kinds they take turns. */
export function animalsIn(pens: readonly Pen[]): Animal[] {
  const next = random(41), { coats, herd, room, crowds } = STYLE.barns, colors = coats as Record<string, string[]>, space = room as Record<string, number>;
  return pens.flatMap((pen) => {
    const { kinds } = pen, out: Animal[] = [], few = pen.yard ? herd.yard : herd.pen;
    if (!kinds.length) return [];
    if (!pen.yard && next() > herd.full) return [];
    const count = Math.max(1, Math.round(few * (0.7 + next() * 0.6) * ((crowds as Record<string, number>)[kinds[0]!] ?? 1)));
    for (let tries = 0; tries < 60 && out.length < count; tries++) {
      const kind = kinds[out.length % kinds.length]!, need = space[kind]!, edge = need * (pen.yard ? 1.7 : 1.1);
      const u = (next() - 0.5) * (pen.wide - edge), v = (next() - 0.5) * (pen.deep - edge), c = Math.cos(pen.turn), s = Math.sin(pen.turn), x = pen.x + u * c + v * s, z = pen.z - u * s + v * c;
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < Math.max(need, space[q.kind]!)) || !floorFree(pen, u, v, need * 0.35)) continue;
      out.push({ barn: pen.barn, kind, x, z, turn: next() * 2 * Math.PI, scale: 0.92 + next() * 0.16, color: colors[kind]![Math.floor(next() * colors[kind]!.length)]! });
    }
    return out;
  });
}
