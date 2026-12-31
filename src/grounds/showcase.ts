import { drawMass, place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { clear } from './glasshouse.ts';
import { strip } from './ground.ts';
import type { Building, Point } from './map.ts';
import { tinted } from './materials.ts';
import { foldedRing, heightIn } from './model.ts';
import type { Model, Profile } from './model.ts';
import { flat, slab } from './pieces.ts';
import { boxOf, grow, intoBox, outward, random } from './shapes.ts';
import { SHOWCASE as S, inFront } from './showcase-plan.ts';
import type { FrontFrame, ShowcaseSite, Standing } from './showcase-plan.ts';
import { bothSides, signFace } from './signs.ts';
import { massOf } from './style.ts';

const C = S.colors, pane = (i: number): string => tinted(S.panes[((i % 4) + 4) % 4]!);

/** The last word of a name, for the blade sign. */
export const lastWord = (name: string): string => name.trim().split(/\s+/).at(-1)!.toUpperCase();

/** The outline of an opening with a round top: up from a level, over the arch and down again. */
function archRing(half: number, spring: number, foot: number, steps: number): Point[] {
  return [[half, foot], ...Array.from({ length: steps + 1 }, (_, i): Point => { const a = (Math.PI * i) / steps; return [Math.cos(a) * half, spring + Math.sin(a) * half]; }), [-half, foot]];
}

/** Dark glass in dark bars, in a rectangle on a wall that looks along +z. */
function gridWindow(p: Parts, x: number, low: number, wide: number, high: number, z: number, columns: number, rows: number, first = 0): void {
  p.solid.box(wide + 0.4, high + 0.4, 0.12, x, low - 0.2, z, C.dark);
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) { const w = wide / columns, h = high / rows; flat(p.glass, [[-w / 2 + 0.06, 0.06], [w / 2 - 0.06, 0.06], [w / 2 - 0.06, h - 0.06], [-w / 2 + 0.06, h - 0.06]], [x - wide / 2 + w * (i + 0.5), low + j * h, z + 0.08], pane(first + i * 3 + j)); }
}

/** Darker lines of brick along a wall that looks along +z. */
function courses(m: Model, x0: number, x1: number, low: number, high: number): void { for (let y = low; y < high - 0.2; y += S.hall.course) flat(m, [[x0, 0], [x1, 0], [x1, 0.07], [x0, 0.07]], [0, y, 0.015], C.course); }

/** Piers evenly along a wall from one spot to another, each a little proud of it. */
function piers(p: Parts, x0: number, x1: number, high: number): void {
  const { pierEvery, pier, proud } = S.hall, n = Math.max(1, Math.round((x1 - x0) / pierEvery));
  for (let i = 0; i <= n; i++) { p.solid.box(pier, high, proud * 2, x0 + ((x1 - x0) * i) / n, 0, 0, C.pier); }
}

/** The main front: a wall that rises to a shallow point, one giant arched window over the name band, doors set back under it, and a pier at each corner. */
function drawFront(p: Parts, { name, frame }: ShowcaseSite): void {
  const { front: f, arch: a, band: b, doors: d, hall: h, blade: s } = S, w = frame.wide / 2, top = f.eaves;
  const hole = archRing(a.half, a.spring, 0, a.steps);
  slab(p.solid, [[-w, 0], [-w, top], [0, f.peak], [w, top], [w, 0], ...hole], f.thick, [0, 0, -f.thick / 2], C.brick);
  // Lines of brick each side of the arch, and a ring of darker brick round it.
  for (let y = f.base + 0.5; y < f.peak - 0.6; y += h.course) {
    const up = y - a.spring, r = a.half + a.ring + 0.1, x0 = y < a.spring ? r : up < r ? Math.sqrt(r * r - up * up) : 0, x1 = y < top ? w : (w * (f.peak - y)) / (f.peak - top);
    if (x1 - x0 > 0.3) for (const k of x0 ? [-1, 1] : [0]) flat(p.solid, k ? [[k * x0, 0], [k * x1, 0], [k * x1, 0.07], [k * x0, 0.07]] : [[-x1, 0], [x1, 0], [x1, 0.07], [-x1, 0.07]], [0, y, 0.012], C.course);
  }
  const rim = (k: number): Point[] => archRing(a.half + k, a.spring, b.y + b.high, a.steps), inner = rim(0), outer = rim(a.ring);
  inner.slice(1).forEach((q, i) => flat(p.solid, [inner[i]!, outer[i]!, outer[i + 1]!, q], [0, 0, 0.03], C.arch));
  // A dark coping along the top.
  for (const k of [-1, 1]) p.solid.bar([0, f.peak + 0.12, -f.thick / 2], [k * w, top + 0.12, -f.thick / 2], f.thick + 0.3, C.coping);
  p.solid.box(1.2, 0.5, f.thick + 0.36, 0, f.peak - 0.1, -f.thick / 2, C.coping);
  for (const k of [-1, 1]) {
    const x = k * (w - f.pier / 2 + f.pierProud * 0.5);
    p.solid.box(f.pier, f.pierHigh, f.pier, x, 0, -f.pier / 2 + f.pierProud, C.pier);
    p.solid.box(f.pier + 0.3, f.base, f.pier + 0.3, x, 0, -f.pier / 2 + f.pierProud, C.base);
    p.solid.box(f.pier + 0.4, 0.35, f.pier + 0.4, x, f.pierHigh, -f.pier / 2 + f.pierProud, C.coping, C.cap);
    p.solid.box(w - f.pier - a.half, f.base, 0.2, k * ((w - f.pier + a.half) / 2), 0, 0.02, C.base);
    // The brick beside the doors, back to the wall behind them.
    p.solid.box(w - a.half, h.eaves, h.porch - f.thick, k * ((w + a.half) / 2), 0, -(h.porch + f.thick) / 2, C.brick);
  }
  p.solid.box(a.half * 2, h.eaves - b.y, h.porch - f.thick, 0, b.y, -(h.porch + f.thick) / 2, C.dark);
  // The window: panes between the bars, cut to the arch.
  const reach = a.half + 0.1, high = (x: number): number => a.spring + Math.sqrt(Math.max(0, reach * reach - x * x)), z = -a.back, step = (reach * 2) / a.columns, levels = [...a.rows, a.spring + reach];
  for (let i = 0; i < a.columns; i++) for (let j = 0; j + 1 < levels.length; j++) for (const half of [0, 0.5]) {
    const x0 = -reach + (i + half) * step, x1 = x0 + step / 2, low = levels[j]!, y0 = Math.min(levels[j + 1]!, high(x0)), y1 = Math.min(levels[j + 1]!, high(x1));
    if (Math.max(y0, y1) > low) p.glass.quad([x0, low, z], [x1, low, z], [x1, Math.max(low, y1), z], [x0, Math.max(low, y0), z], pane(i * 3 + j * 2));
  }
  for (let i = 1; i < a.columns; i++) { const x = -reach + i * step; p.solid.box(i % 4 ? 0.12 : 0.24, high(x) - a.spring, 0.14, x, a.spring, z + 0.08, C.dark); }
  for (const y of a.rows.slice(1)) { const x = Math.sqrt(Math.max(0, reach * reach - (y - a.spring) ** 2)); p.solid.box(x * 2, 0.14, 0.14, 0, y, z + 0.08, C.dark); }
  // The band with the name on it, lit from below.
  p.solid.box(a.half * 2 - 0.02, b.high, f.thick, 0, b.y, b.proud - f.thick / 2, C.band);
  signFace(p, name, { wide: a.half * 1.86, high: b.letter, y: b.y + (b.high - b.letter) / 2, z: b.proud + 0.02, ink: C.letter, ground: C.band, lines: 1 });
  p.glow.box(a.half * 2 - 1, 0.08, 0.1, 0, b.y - 0.1, b.proud - 0.08, C.light);
  // The doors, set back under the band.
  const back = -h.porch, wide = (a.half * 2 - 0.4) / d.count;
  p.solid.box(a.half * 2, b.y, 0.06, 0, 0, back + 0.03, C.dark);
  for (let i = 0; i < d.count; i++) {
    const x = -a.half + 0.2 + wide * (i + 0.5);
    for (const k of [-1, 1]) flat(p.glass, [[-d.wide / 2 + 0.06, 0.12], [d.wide / 2 - 0.06, 0.12], [d.wide / 2 - 0.06, d.high], [-d.wide / 2 + 0.06, d.high]], [x + (k * d.wide) / 2, 0, back + 0.1], pane(i + 1));
    flat(p.glass, [[-d.wide, d.high + 0.2], [d.wide, d.high + 0.2], [d.wide, b.y - 0.25], [-d.wide, b.y - 0.25]], [x, 0, back + 0.1], pane(i));
    for (const k of [-0.12, 0.12]) p.solid.box(0.06, 0.9, 0.08, x + k, 0.9, back + 0.14, C.cap);
  }
  // The blade sign up the left pier: teal, with a letter on each step and a line of light down both edges.
  const word = [...lastWord(name)], each = Math.min(s.most, s.letters / word.length), tall = each * word.length + s.cap * 2, bx = -(w - f.pier / 2 + f.pierProud * 0.5), bz = f.pierProud + 0.16 + s.deep / 2;
  p.solid.box(s.wide, tall, s.deep, bx, s.y, bz, C.blade);
  p.solid.box(s.wide * 0.6, 0.5, s.deep, bx, s.y + tall, bz, C.blade); p.solid.box(s.wide * 0.6, 0.4, s.deep, bx, s.y - 0.4, bz, C.bladeEdge);
  for (const y of [s.y + 1, s.y + tall - 1]) p.solid.box(0.3, 0.2, 0.4, bx, y, f.pierProud + 0.1, C.steel);
  for (const k of [-1, 1]) p.glow.box(0.09, tall - 0.3, 0.09, bx + k * (s.wide / 2 - 0.05), s.y + 0.15, bz + s.deep / 2, C.bulb);
  word.forEach((letter, i) => signFace(p, letter, { wide: s.wide - 0.3, high: each, x: bx, y: s.y + s.cap + each * (word.length - 1 - i), z: bz + s.deep / 2 + 0.03, ink: C.letter, ground: C.blade, lines: 1 }));
}

/** The body of the hall: brick walls and a low metal roof, lower over the food hall, whose roof is its own. */
function drawBody(p: Parts, { frame, side }: ShowcaseSite): void {
  const { hall: h, front: f, sideWindow: g } = S, w = frame.wide / 2, d = frame.deep, cut = w - h.food, profile: Profile = [[-w, h.eaves], [0, h.eaves + h.rise], [w, h.eaves]], at = heightIn(profile);
  // Depth behind the front first, then across, so that the ridge runs along the first.
  const ring = (from: number): Point[] => outward(([[from, -w], [d, -w], [d, cut], [h.block, cut], [h.block, w], [from, w]] as Point[]).map(([a, b]): Point => [a, b * side]));
  p.solid.at(0, 0, 0, Math.PI / 2, () => {
    const eaves = grow(ring(f.thick), 0.2);
    p.solid.walls(foldedRing(ring(h.porch), profile), 0, at, C.brick);
    p.solid.roof(eaves, profile, C.roof);
    p.solid.walls(foldedRing(eaves, profile), (q) => at(q) - 0.4, (q) => at(q) + 0.02, C.coping);
    for (let x = f.thick + 1; x < d; x += h.seam) for (const k of [-1, 1]) { const end = k === side && x > h.block ? cut : w; p.solid.bar([x, h.eaves + h.rise + 0.03, 0], [x, at([x, end]) + 0.03, k * end], 0.12, C.seam); }
    p.solid.bar([f.thick, h.eaves + h.rise + 0.05, 0], [d, h.eaves + h.rise + 0.05, 0], 0.4, C.seam);
    for (const [x, z] of [[16, -4], [24, -7.5], [33, -4]] as const) p.solid.box(2.2, 1.4, 1.8, x, at([x, z]) - 0.3, z * side, C.vent);
  });
  // The plain side wall, with a tall dark window near the front.
  place(p, -side * w, 0, -d / 2, -side * (Math.PI / 2), () => {
    const x = (t: number): number => -side * (t - d / 2), m = (g.from + g.to) / 2, long = g.to - g.from;
    courses(p.solid, -d / 2 + 0.2, d / 2 - f.pier, f.base, h.eaves);
    const a = x(g.to + 1.3), b = x(d - 0.6);
    piers(p, Math.min(a, b), Math.max(a, b), h.eaves - 0.7);
    p.solid.box(d - f.pier, 0.7, 0.24, x((d + f.pier) / 2), 0, 0, C.base);
    p.solid.box(long + 0.6, g.low - 3, 0.3, x(m), 3, 0, C.dark);
    gridWindow(p, x(m), g.low, long, g.high - g.low, 0.05, 3, 4, 1);
    p.solid.box(2.4, 3, 0.2, x(m), 0, 0, C.dark); flat(p.glass, [[-0.95, 0.1], [0.95, 0.1], [0.95, 2.7], [-0.95, 2.7]], [x(m), 0, 0.13], pane(2));
  });
  // The back wall, with wide doors for deliveries.
  place(p, 0, 0, -d, Math.PI, () => {
    const a = -w + 0.6, b = w - h.food - 0.6;
    p.solid.at(0, 0, 0, 0, () => { const x0 = side > 0 ? -b : a, x1 = side > 0 ? -a : b; courses(p.solid, x0, x1, 0.9, h.eaves); piers(p, x0, x1, h.eaves - 0.7); });
    const x = (-side * (a + b)) / 2;
    p.solid.box(5.4, 4.2, 0.3, x - 0.2, 0, 0, C.dark); for (let i = 0; i < 6; i++) p.solid.box(5, 0.56, 0.1, x - 0.2, 0.1 + i * 0.66, 0.18, C.vent); p.solid.box(6.4, 0.25, 1.8, x - 0.2, 4.4, 0.9, C.metal);
  });
}

/** A round-topped opening of dark glass with a ring of darker brick, on a wall that looks along +z. */
function archDoor(p: Parts, x: number, foot: number, half: number, spring: number, first: number, doors: boolean): void {
  const ring = archRing(half, spring, foot, 8), outer = archRing(half + 0.45, spring, foot, 8);
  ring.slice(1).forEach((q, i) => flat(p.solid, [ring[i]!, outer[i]!, outer[i + 1]!, q], [x, 0, 0.05], C.arch));
  flat(p.solid, ring, [x, 0, 0.03], C.dark);
  flat(p.glass, archRing(half - 0.14, spring, spring + 0.1, 8), [x, 0, 0.07], pane(first));
  for (let i = 0; i < 4; i++) { const w = (half * 2 - 0.2) / 4; flat(p.glass, [[0.06, foot + 0.1], [w - 0.06, foot + 0.1], [w - 0.06, spring - 0.1], [0.06, spring - 0.1]], [x - half + 0.1 + w * i, 0, 0.07], pane(first + i)); }
  for (const k of [-0.5, 0, 0.5]) p.solid.box(k ? 0.1 : 0.16, spring - foot + (k ? half * 0.82 : half * 0.96), 0.08, x + k * half, foot, 0.08, C.dark);
  if (doors) for (const k of [-0.13, 0.13]) p.solid.box(0.06, 0.8, 0.08, x + k, foot + 0.9, 0.14, C.cap);
}

/** The food hall side: a taller block with a glass corner by the main front, then two stories with a covered gallery along the upper one, an arched doorway, the terrace and its canopies. Drawn before the middle of the side wall, which looks along +z. */
function drawFoodSide(p: Parts, { food, frame, side }: ShowcaseSite): void {
  const { hall: h, front: f, gallery: g, glassCorner: q, sideDoor: e, foodDoor: o, terrace: t } = S, d = frame.deep, x = (along: number): number => side * (along - d / 2), long = d - h.block, m = x((d + h.block) / 2), left = Math.min(x(h.block), x(d)), right = Math.max(x(h.block), x(d));
  // The block: brick, a glass box over two stories at its corner, and a flat dark canopy over the door below it.
  courses(p.solid, Math.min(x(f.pier), x(h.block)), Math.max(x(f.pier), x(h.block)), f.base, h.eaves);
  const w = q.to - q.from, c = x((q.from + q.to) / 2), tall = q.high - q.low, step = w / q.columns;
  p.solid.box(w, 0.25, q.out, c, q.low - 0.25, q.out / 2, C.dark); p.solid.box(w + 0.2, 0.35, q.out + 0.1, c, q.high, q.out / 2, C.dark);
  p.solid.box(w - 0.1, tall, q.out - 0.1, c, q.low, q.out / 2 - 0.06, C.dark);
  for (let i = 0; i < q.columns; i++) for (let j = 0; j < q.rows; j++) { const k = tall / q.rows; flat(p.glass, [[0.05, 0.05], [step - 0.05, 0.05], [step - 0.05, k - 0.05], [0.05, k - 0.05]], [c - w / 2 + step * i, q.low + k * j, q.out], pane(i + j * 2)); }
  for (const k of [-1, 1]) for (let j = 0; j < q.rows; j++) place(p, c + (k * w) / 2, q.low + (tall / q.rows) * j, q.out / 2, (k * Math.PI) / 2, () => flat(p.glass, [[-q.out / 2 + 0.05, 0.05], [q.out / 2 - 0.05, 0.05], [q.out / 2 - 0.05, tall / q.rows - 0.05], [-q.out / 2 + 0.05, tall / q.rows - 0.05]], [0, 0, 0.02], pane(j)));
  p.solid.box(e.wide + 0.5, e.high + 0.5, 0.16, x(e.at), 0, 0, C.dark);
  for (const k of [-1, 1]) flat(p.glass, [[-e.wide / 4 + 0.08, 0.12], [e.wide / 4 - 0.08, 0.12], [e.wide / 4 - 0.08, e.high], [-e.wide / 4 + 0.08, e.high]], [x(e.at) + (k * e.wide) / 4, 0, 0.1], pane(k + 1));
  p.solid.box(e.canopyWide, 0.35, e.canopyDeep, x(e.at), e.canopyY, e.canopyDeep / 2, C.dark, C.metal);
  p.glow.box(e.canopyWide - 0.6, 0.06, 0.12, x(e.at), e.canopyY - 0.08, e.canopyDeep - 0.2, C.light);
  // The lower story, the walk along the upper one, and the wall with windows behind it.
  p.solid.box(long, g.floor, h.food, m, 0, -h.food / 2, C.brick, C.deck);
  p.solid.box(long + 0.1, 0.7, 0.2, m, 0, 0, C.base);
  courses(p.solid, left, right, 0.9, g.floor);
  p.solid.box(long + 0.2, 0.35, 0.3, m, g.floor - 0.1, 0, C.dark);
  const inner = h.food - g.back, under = g.high - ((g.high - g.low) * inner) / (h.food + g.over);
  p.solid.box(long, under - g.floor, inner, m, g.floor, -h.food + inner / 2, C.brick);
  for (let i = 0; i < g.windows; i++) place(p, left + (long * (i + 0.5)) / g.windows, 0, -g.back, 0, () => gridWindow(p, 0, g.floor + 0.9, 2.6, 2, 0, 2, 1, i));
  // The dark metal roof on thin posts.
  const y0 = g.high, y1 = g.low, z0 = -h.food, z1 = g.over, a = left - 0.3, b = right + 0.3;
  p.solid.quad([a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], C.metal);
  p.solid.quad([a, y1 - 0.35, z1], [b, y1 - 0.35, z1], [b, y1, z1], [a, y1, z1], C.dark);
  for (const [k, turn] of [[a, -1], [b, 1]] as const) { const near = [k, y1, z1] as const, far = [k, y0, z0] as const, low = [k, y0 - 0.5, z0] as const, foot = [k, y1 - 0.35, z1] as const; if (turn > 0) p.solid.quad(foot, low, far, near, C.dark); else p.solid.quad(low, foot, near, far, C.dark); }
  // The end of the gallery stays open under the roof, with brick only behind it.
  for (let v = a + 1.2; v < b; v += h.seam) p.solid.bar([v, y1 + 0.03, z1], [v, y0 + 0.03, z0], 0.1, C.metalSeam);
  for (let i = 0; i <= g.posts; i++) p.solid.box(0.2, g.low - g.floor, 0.2, left + 0.2 + ((long - 0.4) * i) / g.posts, g.floor, -0.25, C.steel);
  for (const y of [0.35, 0.7, g.rail]) p.solid.bar([left, g.floor + y, -0.25], [right, g.floor + y, -0.25], y === g.rail ? 0.1 : 0.05, C.steel);
  p.glow.box(long - 1, 0.08, 0.14, m, g.low - 0.5, -0.5, C.light);
  // The arched doorway with the food hall's name over it, and three more openings on the terrace.
  archDoor(p, x(o.at), 0, o.half, o.spring - 0.6, 0, true);
  p.solid.box(o.letters + 0.5, o.band, 0.3, x(o.at), o.y, 0.2, C.band);
  signFace(p, food, { wide: o.letters, high: o.sign, x: x(o.at), y: o.y + (o.band - o.sign) / 2, z: 0.37, ink: C.letter, ground: C.band, lines: 1 });
  o.more.forEach((k, i) => archDoor(p, x(k), t.high, 1.7, t.high + 1.05, i, false));
}

/** The raised terrace with its wide steps, café tables under dark umbrellas, and three curved canopies on posts. Drawn before the middle of the side wall. */
function drawTerrace(p: Parts, { frame, side }: ShowcaseSite): void {
  const { terrace: t, canopies: c, cafe } = S, d = frame.deep, x = (along: number): number => side * (along - d / 2), m = x((t.from + t.to) / 2), wide = t.to - t.from, foot = t.deep + t.steps * t.tread, rise = t.high / t.steps;
  p.solid.box(wide, t.high, t.deep, m, 0, t.deep / 2, C.brick, C.deck);
  p.solid.box(wide + 0.1, 0.12, 0.5, m, t.high, t.deep - 0.2, C.tread);
  for (let i = 0; i < t.steps - 1; i++) p.solid.box(wide - t.cheek * 2, rise * (t.steps - 1 - i), t.tread, m, 0, t.deep + t.tread * (i + 0.5), C.step, C.tread);
  for (const k of [-1, 1]) {
    // A low brick wall with a stone cap beside the steps, with a planter on its end, and a rail along the side of the terrace.
    const u = m + k * (wide / 2 - t.cheek / 2);
    p.solid.box(t.cheek, t.high * 0.72, foot - t.deep, u, 0, (t.deep + foot) / 2, C.brick); p.solid.box(t.cheek + 0.14, 0.14, foot - t.deep + 0.1, u, t.high * 0.72, (t.deep + foot) / 2, C.cap);
    flowers(p, u, foot - 0.9, 0.5, t.high * 0.72 + 0.14, k + 2);
    const v = m + k * (wide / 2 - 0.12);
    for (const y of [0.35, 0.7, t.rail]) p.solid.bar([v, t.high + y, 0.2], [v, t.high + y, t.deep], 0.06, C.steel);
    for (let i = 0; i <= 4; i++) p.solid.box(0.08, t.rail, 0.08, v, t.high, 0.2 + ((t.deep - 0.2) * i) / 4, C.steel);
  }
  for (const k of [-1, 0, 1]) { const u = m + (k * wide) / 4; p.solid.bar([u, t.high + 0.9, t.deep], [u, 0.95, foot - 0.3], 0.08, C.steel); for (const [z, y] of [[t.deep, t.high], [foot - 0.3, 0]] as const) p.solid.box(0.08, 0.95, 0.08, u, y, z, C.steel); }
  cafe.along.forEach((k, i) => cafe.out.forEach((z, j) => {
    const u = x(k + (j ? 0.7 : 0)), y = t.high;
    p.solid.box(0.06, cafe.high, 0.06, u, y, z, C.steel); p.solid.round(cafe.table, cafe.table, 0.06, u, y + 0.74, z, C.cap, 8);
    p.solid.round(cafe.shade, 0.05, cafe.drop, u, y + cafe.high - cafe.drop, z, i % 2 === j ? C.shade : C.metal, 8);
    for (let n = 0; n < 3; n++) { const a = n * 2.1 + i; p.solid.box(0.42, 0.46, 0.42, u + Math.cos(a) * 0.95, y, z + Math.sin(a) * 0.95, C.steel, C.wood); }
  }));
  // Each canopy is an open arbor of steel hoops, with panes only over the strip by the wall, so that the tables show from above.
  c.spring.forEach((spring, i) => {
    const mid = x(c.from + i * (c.wide + c.gap) + c.wide / 2), half = c.wide / 2, r = (half * half + c.rise * c.rise) / (2 * c.rise), over = Array.from({ length: c.slices + 1 }, (_, k): Point => { const u = -half + (c.wide * k) / c.slices; return [mid + u, spring + c.rise - r + Math.sqrt(r * r - u * u)]; });
    over.slice(1).forEach(([u, y], k) => { const [a, b] = over[k]!; p.glass.quad([a, b, c.cover], [u, y, c.cover], [u, y, c.near], [a, b, c.near], clear(C.canopy, c.seen)); });
    for (const z of c.hoops) { const end = z === c.near || z === c.far; over.slice(1).forEach(([u, y], k) => p.solid.bar([over[k]![0], over[k]![1] + 0.04, z], [u, y + 0.04, z], end ? 0.24 : 0.12, C.steel)); if (end) p.solid.bar([mid - half, spring, z], [mid + half, spring, z], 0.12, C.steel); }
    for (const k of [0, 2, 4, 6, 8]) { const [u, y] = over[k]!; p.solid.bar([u, y + 0.03, c.near], [u, y + 0.03, k % 8 ? c.cover : c.far], k % 8 ? 0.08 : 0.12, C.steel); }
    for (const k of [-1, 1]) for (const z of [c.near, c.far]) p.solid.box(0.24, spring, 0.24, mid + k * (half - 0.05), 0, z, C.steel);
    // A soft line of light under the crown.
    p.glow.box(0.12, 0.06, c.far - c.near - 2, mid, spring + c.rise - 0.3, (c.near + c.far) / 2, C.light);
  });
}

/** A dark pot of flowers standing on a level. */
function flowers(p: Parts, x: number, z: number, r: number, y: number, first: number): void {
  p.solid.round(r * 0.72, r, r * 1.05, x, y, z, C.pot, 8);
  p.solid.ball(r * 0.95, x, y + r * 1.25, z, C.leaf, { rough: 0.16, tall: 0.8 });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + first, k = i ? r * 0.72 : 0; p.solid.round(r * 0.34, 0, r * 0.4, x + Math.cos(a) * k, y + r * (i ? 1.55 : 1.95), z + Math.sin(a) * k, C.flowers[(first + i) % C.flowers.length]!, 5); }
}

/** What stands on the plaza, each round its own middle with its front along +z. */
const STANDING: Partial<Record<Standing['kind'], (p: Parts, i: number, name: string) => void>> = {
  lamp: (p) => { const { high, disc } = S.lamp; p.solid.round(0.42, 0.42, 0.6, 0, 0, 0, C.kerb, 8); p.solid.round(0.13, 0.1, high - 0.9, 0, 0.6, 0, C.dark, 6); p.solid.round(0.12, 0.5, 0.45, 0, high - 0.35, 0, C.dark, 8); p.glow.round(0.42, 0.42, 0.14, 0, high + 0.1, 0, C.light, 8); p.solid.round(disc, disc, 0.12, 0, high + 0.24, 0, C.dark, 12); },
  planter: (p, i) => flowers(p, 0, 0, S.planter, 0, i),
  post: (p, _i, name) => {
    // A wide board over people's heads, the same on both faces, since its name has to be read from the usual height.
    const { wide, board: b } = S.post;
    p.solid.box(wide + 0.3, 0.2, 0.7, 0, 0, 0, C.kerb); p.solid.box(wide, b.y - 0.2, b.deep, 0, 0.2, 0, C.dark); p.solid.box(b.wide + 0.24, b.high + 0.24, b.deep, 0, b.y - 0.12, 0, C.dark); p.solid.box(b.wide + 0.24, b.top, b.deep + 0.06, 0, b.y + b.high + 0.12, 0, C.yellow);
    bothSides(p, name, { wide: b.wide, high: b.high, y: b.y, z: 0, off: b.deep / 2 + 0.02, ink: C.letter, ground: C.dark, lines: 2 });
  },
  // A tall round shade, right over a ring of picnic tables, with a small second tier at its top. It stands so high that the camera sees under its near edge to every seat.
  umbrella: (p) => {
    const { tables, off, shade: { r, high, rise, valance, sides, pole, cap } } = S.umbrella, top = high + rise * (1 - cap.r / r) + cap.lift;
    p.solid.round(0.7, 0.7, 0.25, 0, 0, 0, C.kerb, 8); p.solid.round(pole, pole * 0.8, top, 0, 0, 0, C.steel, 6);
    p.solid.round(r, 0.12, rise, 0, high, 0, [C.blue, C.blueDark], sides);
    p.solid.round(cap.r, 0.1, cap.rise, 0, top, 0, [C.blueDark, C.blue], sides); p.solid.round(0.16, 0, 0.4, 0, top + cap.rise - 0.05, 0, C.blueDark, 6);
    p.solid.round(r * 0.98, r, valance, 0, high - valance, 0, [C.blueDark, C.blue], sides);
    for (let k = 0; k < tables; k++) p.solid.at(0, 0, 0, (k + 0.5) * ((2 * Math.PI) / tables), () => { p.solid.box(1.9, 0.08, 0.8, 0, 0.72, off, C.wood); for (const z of [-0.72, 0.72]) p.solid.box(1.9, 0.07, 0.3, 0, 0.42, off + z, C.wood); for (const u of [-0.65, 0.65]) p.solid.box(0.1, 0.72, 1.3, u, 0, off, C.steel); });
  },
  // Dark mulch with low shrubs, in a pale kerb.
  bed: (p) => {
    const { r, shrubs, lights } = S.bed, next = random(23);
    p.solid.round(r + 0.3, r + 0.3, 0.24, 0, 0, 0, C.kerb, 28); p.solid.round(r, r - 0.8, 0.22, 0, 0.23, 0, C.mulch, 28);
    for (let i = 0; i < shrubs; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.6) / shrubs) * (r - 0.9), s = 0.36 + next() * 0.34; p.solid.ball(s, Math.cos(a) * k, 0.45 + s * 0.4, Math.sin(a) * k, C.shrubs[Math.floor(next() * C.shrubs.length)]!, { rough: 0.18, tall: 0.85 }); }
    // Small lights along the inside of the kerb.
    for (let i = 0; i < lights; i++) { const a = (i / lights) * 2 * Math.PI, x = Math.cos(a) * (r - 0.25), z = Math.sin(a) * (r - 0.25); p.solid.box(0.1, 0.3, 0.1, x, 0.4, z, C.dark); p.glow.box(0.26, 0.14, 0.26, x, 0.7, z, C.light); }
  },
};

/** Draws a showcase hall with its terrace and what stands on its plaza. Its words are the hall's and the food hall's names from the map. The paving is part of the ground. */
export function drawShowcase(p: Parts, site: ShowcaseSite): void {
  const { frame: f, side } = site;
  place(p, f.x, 0, f.z, f.turn, () => {
    drawBody(p, site);
    drawFront(p, site);
    place(p, side * (f.wide / 2), 0, -f.deep / 2, side * (Math.PI / 2), () => { drawFoodSide(p, site); drawTerrace(p, site); });
  });
  site.standing.forEach((s, i) => { const draw = STANDING[s.kind]; if (draw) place(p, s.at[0], 0, s.at[1], f.turn, () => draw(p, i, site.name)); });
}

/** Lays the zigzag brick of a showcase hall's plaza, and of the path that joins it to the walkway. */
export function plazaBrick(m: Model, { plaza, path }: ShowcaseSite): void { m.sheet(plaza, 0, S.plaza.brick); m.sheet(path, 0, S.plaza.brick); }

/** Lays the pale bands of the plaza and of its path, and the pale ring round the planting bed. */
export function plazaPale(m: Model, { frame: f, side, plaza, path, standing }: ShowcaseSite): void {
  const { plaza: g, bed } = S, w = f.wide / 2, far = w + g.food, back = -f.deep - g.past, line = (a: Point, b: Point): void => strip(m, [inFront(f, a[0] * side, a[1]), inFront(f, b[0] * side, b[1])], g.band, g.pale), n = g.band / 2;
  for (let x = -g.left; x < far + 0.1; x += (g.left + far) / Math.round((g.left + far) / g.every)) { const u = Math.min(far - n, Math.max(n - g.left, x)); line([u, u > w ? back : 0], [u, g.out]); }
  // Before the front, and then along the food hall, so that a band runs right at the foot of the front.
  for (const [from, to] of [[g.out, 0], [0, back]] as const) { const k = Math.round((from - to) / g.every); for (let i = from ? 0 : 1; i <= k; i++) { const v = Math.min(g.out - n, Math.max(back + n, from + ((to - from) * i) / k)) + (from && i === k ? n : 0); line([from ? -g.left : w, v], [far, v]); } }
  // A band down each edge of the path.
  const [a, b, c, d] = path as [Point, Point, Point, Point], part = g.band / g.path, mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  m.sheet([a, mix(a, b, part), mix(d, c, part), d], 0, g.pale); m.sheet([mix(b, a, part), b, c, mix(c, d, part)], 0, g.pale);
  const middle = standing.find((s) => s.kind === 'bed')?.at ?? plaza[0]!;
  m.sheet(Array.from({ length: 32 }, (_, i): Point => { const k = (i / 16) * Math.PI, r = bed.r + bed.ring; return [middle[0] + Math.cos(k) * r, middle[1] + Math.sin(k) * r]; }), 0, g.pale);
}

/** Draws a plain brick building: a flat roof with a low edge and a few units on it, windows in a row, one door under a small canopy, the building's name on a small sign, a bench and a bike rack. */
export function drawPlainBrick(p: Parts, b: Building, { name, frame: f }: { name: string; frame: FrontFrame }): void {
  const box = boxOf(b.polygon), plainMass = massOf(b.kind, b.look), m = { ...plainMass, panes: S.plainBrick.panes }, ring = b.polygon.map((q) => intoBox(q, box)), { door: d, sign: s, bench, rack, hoops, units, sill, metal, dark, wood, frame: k } = S.plainBrick, { low, high, wide, every } = m.panes;
  place(p, box.x, 0, box.z, box.turn, () => {
    drawMass(p, ring, box, m);
    for (const [x, z, w, h, deep] of units as [number, number, number, number, number][]) p.solid.box(w, h, deep, x, m.height + 0.6, z, metal);
    // A stone sill under every window, a pale frame round it and a bar down its middle. The windows stand as the plain mass puts them.
    const r = outward(ring);
    r.forEach(([u, v], i) => { const [q, t] = r[(i + 1) % r.length]!, l = Math.hypot(q - u, t - v), n = Math.floor((l - 2) / every); for (let i = 0; i < n; i++) { const g = (i + 0.5) / n; p.solid.at(u + (q - u) * g, 0, v + (t - v) * g, Math.atan2(-(t - v), q - u), () => {
      p.solid.box(wide + 0.6, 0.18, 0.4, 0, low - 0.18, 0, sill);
      const x = wide / 2 + k.thick; flat(p.solid, [[-x, low], [x, low], [x, high + k.thick], [-x, high + k.thick]], [0, 0, 0.03], k.color); flat(p.solid, [[-k.bar / 2, low], [k.bar / 2, low], [k.bar / 2, high], [-k.bar / 2, high]], [0, 0, 0.09], k.color);
    }); } });
  });
  place(p, f.x, 0, f.z, f.turn, () => {
    p.solid.box(d.wide + 0.4, d.high + 0.2, 0.2, 0, 0, 0, dark);
    for (const k of [-1, 1]) flat(p.glass, [[-d.wide / 4 + 0.07, 0.1], [d.wide / 4 - 0.07, 0.1], [d.wide / 4 - 0.07, d.high], [-d.wide / 4 + 0.07, d.high]], [(k * d.wide) / 4, 0, 0.12], S.panes[0]!);
    p.solid.box(d.canopy, 0.2, d.deep, 0, d.y, d.deep / 2, dark, metal); p.glow.box(0.9, 0.06, 0.2, 0, d.y - 0.07, d.deep * 0.6, C.light);
    p.solid.box(s.wide, s.high, 0.12, 0, s.y, 0.1, s.face);
    signFace(p, name, { wide: s.wide, high: s.high, y: s.y, z: 0.18, ink: s.ink, ground: s.face, lines: 1 });
    p.solid.box(1.8, 0.08, 0.5, bench[0]!, 0.45, bench[1]!, wood); p.solid.box(1.8, 0.45, 0.08, bench[0]!, 0.55, bench[1]! - 0.24, wood); for (const k of [-0.7, 0.7]) p.solid.box(0.08, 0.45, 0.45, bench[0]! + k, 0, bench[1]!, dark);
    for (let i = 0; i < hoops; i++) { const x = rack[0]! + (i - (hoops - 1) / 2) * 0.6; p.solid.bar([x, 0, rack[1]! - 0.4], [x, 0.85, rack[1]! - 0.4], 0.07, metal); p.solid.bar([x, 0.85, rack[1]! - 0.4], [x, 0.85, rack[1]! + 0.4], 0.07, metal); p.solid.bar([x, 0.85, rack[1]! + 0.4], [x, 0, rack[1]! + 0.4], 0.07, metal); }
  });
}
