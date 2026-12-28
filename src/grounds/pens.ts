import looks from './animals.json';
import type { Building, GroundsMap, Point } from './map.ts';
import { inside, nearestOn, outward, pointAlong, random, turnTo } from './shapes.ts';
import type { Taken } from './shapes.ts';
import { STYLE } from './style.ts';

/** A pen for animals: its middle, the way its open side looks, its size, and the id of its barn. A yard is a pen out of doors. */
export interface Pen { barn: string; x: number; z: number; turn: number; wide: number; deep: number; yard: boolean }

/** How the animals are made: built in code, or from the baked models. */
export type AnimalSetting = 'code' | 'modeled';

/** The colours of the modeled animals' parts, and the kind that only the models have. The values live in animals.json. */
export const ANIMAL_LOOKS = looks;

/** One animal, standing still, and the id of its barn. */
export interface Animal { barn: string; kind: string; x: number; z: number; turn: number; scale: number; color: string }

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

/** The pens under a barn's roof, along the open sides where they can be seen, with a gap at each door. */
export function pensUnder(ring: readonly Point[], barn = ''): Pen[] {
  const { wide, deep, gap } = STYLE.barns.pen, doors = doorsOf(ring);
  return edgesOf(ring).flatMap(({ a, along, out, long }) => {
    // The corners are left to one side only, so no two pens cross.
    const room = long - deep * 2 - 1, n = Math.floor(room / wide);
    return Array.from({ length: Math.max(0, n) }, (_, i): Pen => {
      const s = deep + 0.5 + (room * (i + 0.5)) / n, back = deep / 2 + 0.2;
      return { barn, x: a[0] + along[0] * s - out[0] * back, z: a[1] + along[1] * s - out[1] * back, turn: turnTo(out), wide: room / n, deep, yard: false };
    }).filter((p) => !doors.some((d) => Math.hypot(d.at[0] - p.x, d.at[1] - p.z) < gap + p.wide / 2));
  });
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

/** Puts a few yards beside each open barn, on ground that nothing else has. Marks them as taken. */
export function placeYards(map: GroundsMap, taken: Taken): Pen[] {
  const { yard, zone } = STYLE.barns, fences = map.bounds.gatedGrounds, plots = map.parcels.flatMap((p) => (p.polygon ? [p.polygon] : []));
  return map.buildings.filter(isOpenBarn).flatMap((b) => {
    const mine: Pen[] = [];
    // The longest sides first, a pen at a time along each.
    for (const e of edgesOf(b.polygon).sort((p, q) => q.long - p.long)) for (let s = yard.wide / 2; s < e.long && mine.length < yard.most; s += 3) {
      const { at } = pointAlong([e.a, e.b], s), off = yard.off + yard.deep / 2, pen: Pen = { barn: b.id, x: at[0] + e.out[0] * off, z: at[1] + e.out[1] * off, turn: turnTo(e.out), wide: yard.wide, deep: yard.deep, yard: true }, corners = cornersOf(pen);
      if (!corners.every((q) => fences.some((g) => inside(q, g.polygon)) && !plots.some((r) => inside(q, r)) && map.zones.some((k) => k.id === zone && k.polygons.some((r) => inside(q, r))))) continue;
      if (!patchFree(pen, map, taken, STYLE.widths.path / 2 + 1)) continue;
      mine.push(pen);
      taken.area(corners, 0.5);
    }
    return mine;
  });
}

/** The pen that the kind which only the models have is put into. */
export function extraPen(pens: readonly Pen[]): Pen | null {
  const { barn, pen } = ANIMAL_LOOKS.extra;
  return pens.filter((p) => p.barn === barn)[pen] ?? null;
}

/** The animals of the kind that only the models have, in their one pen, clear of those that are in it already. */
function extraIn(pens: readonly Pen[], others: readonly Animal[]): Animal[] {
  const { barn, kind, count, room, coats } = ANIMAL_LOOKS.extra, pen = extraPen(pens), next = random(17), out: Animal[] = [];
  if (!pen) return [];
  const c = Math.cos(pen.turn), s = Math.sin(pen.turn);
  for (let tries = 0; tries < 400 && out.length < count; tries++) {
    const u = (next() - 0.5) * (pen.wide - room * 2), v = (next() - 0.5) * (pen.deep - room * 2), x = pen.x + u * c + v * s, z = pen.z - u * s + v * c;
    if ([...others, ...out].some((q) => Math.hypot(q.x - x, q.z - z) < room)) continue;
    out.push({ barn, kind, x, z, turn: next() * 2 * Math.PI, scale: 0.94 + next() * 0.12, color: coats[out.length % coats.length]! });
  }
  return out;
}

/** The animals in the pens, always the same ones. Each barn has its own kinds, and some pens stand empty. The modeled setting adds its own kind and changes nothing else. */
export function animalsIn(pens: readonly Pen[], setting: AnimalSetting = 'code'): Animal[] {
  const next = random(41), { herds, coats, herd, room } = STYLE.barns, kinds = herds as Record<string, string[]>, colors = coats as Record<string, string[]>, space = room as Record<string, number>;
  const herdsIn = pens.flatMap((pen, i) => {
    const list = kinds[pen.barn] ?? kinds.other!, kind = list[Math.floor(i / 2) % list.length]!, need = space[kind]!, edge = need * (pen.yard ? 1.7 : 1.1), few = pen.yard ? herd.yard : herd.pen, out: Animal[] = [];
    if (!pen.yard && next() > herd.full) return [];
    const count = Math.max(1, Math.round(few * (0.7 + next() * 0.6) * (kind === 'cow' || kind === 'horse' ? 0.6 : 1)));
    for (let tries = 0; tries < 40 && out.length < count; tries++) {
      const u = (next() - 0.5) * (pen.wide - edge), v = (next() - 0.5) * (pen.deep - edge), c = Math.cos(pen.turn), s = Math.sin(pen.turn), x = pen.x + u * c + v * s, z = pen.z - u * s + v * c;
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < need)) continue;
      out.push({ barn: pen.barn, kind, x, z, turn: next() * 2 * Math.PI, scale: 0.92 + next() * 0.16, color: colors[kind]![Math.floor(next() * colors[kind]!.length)]! });
    }
    return out;
  });
  return setting === 'modeled' ? [...herdsIn, ...extraIn(pens, herdsIn)] : herdsIn;
}

