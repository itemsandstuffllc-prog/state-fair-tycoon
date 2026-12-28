import { ShapeUtils, Vector2 } from 'three';
import type { Parts } from './buildings.ts';
import { GLASSHOUSE } from './glasshouse-plan.ts';
import type { Point } from './map.ts';
import { Model, heightIn } from './model.ts';
import type { Profile, Vec } from './model.ts';
import { closed, grow, pointAlong } from './shapes.ts';
import { signFace } from './signs.ts';

/** A colour that can be seen through. How much of it shows runs from 0 to 1. Only the glass model takes these. */
export const clear = (color: string, seen: number): string => `${color}${Math.round(seen * 255).toString(16).padStart(2, '0')}`;

/** The outline of the roof from one eave to the other: up from the straight sides, over the shoulders and in to a rounded point. */
export function glasshouseRoof(): Profile {
  const { wide, eaves, ridge, shoulder, crown, steps } = GLASSHOUSE.size, ends = [[wide / 2, eaves], shoulder, crown, [0, ridge]] as [number, number][];
  const at = (t: number): Point => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((i) => ends.reduce((sum, p, n) => sum + p[i]! * k[n]!, 0)) as unknown as Point; };
  const right = Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
  return [...right.slice(0, -1).map(([x, y]): Point => [-x, y]), ...right.reverse()];
}

/** How far the end wall reaches to each side at a height. */
function halfAt(profile: Profile, y: number): number {
  const right = profile.slice((profile.length - 1) / 2);
  for (let i = 1; i < right.length; i++) { const [a, h] = right[i - 1]!, [b, k] = right[i]!; if (y >= k && y <= h) return a + ((b - a) * (h - y)) / (h - k); }
  return y <= right.at(-1)![1] ? right.at(-1)![0] : 0;
}

/** Fills an upright outline that looks along +z, and the same outline mirrored about the middle. The two are the same triangles, so they match exactly. */
function pair(m: Model, ring: readonly Point[], z: number, color: string): void {
  for (const face of ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), [])) {
    const [a, b, c] = face.map((i) => ring[i!]!) as [Point, Point, Point], left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0, [p, q, r] = left ? [a, b, c] : [a, c, b];
    m.tri([p[0], p[1], z], [q[0], q[1], z], [r[0], r[1], z], color);
    m.tri([-p[0], p[1], z], [-r[0], r[1], z], [-q[0], q[1], z], color);
  }
}

/** A flat strip between two points, as an outline. */
function band([a, b]: Point, [c, d]: Point, thick: number): Point[] {
  const l = Math.hypot(c - a, d - b) || 1, x = (-(d - b) / l) * (thick / 2), y = ((c - a) / l) * (thick / 2);
  return [[a + x, b + y], [a - x, b - y], [c - x, d - y], [c + x, d + y]];
}

/** The giant butterfly, round its own middle and looking along +z: a gold rim, black wings with orange in them, black veins, white dots and a gold body. The right half is in the data and the left half mirrors it. It leans back a little, so that it faces the sky and the people who look down on it. */
export function drawButterfly(whole: Model): void {
  const m = new Model();
  const { layer, rim, edge, vein, spot, gold, black, white, wings, body, feeler, feelerThick, lean, ...paint } = GLASSHOUSE.butterfly;
  for (const wing of wings) {
    const ring = wing.ring as unknown as Point[], outer = grow(ring, rim), root = wing.root as unknown as Point, { from, to, count } = wing.spots;
    pair(m, outer, 0, gold);
    pair(m, ring, layer, black);
    pair(m, grow(ring, -edge), layer * 2, wing.color === 'amber' ? paint.amber : paint.orange);
    for (const end of wing.veins as unknown as Point[]) pair(m, band(root, end, vein), layer * 3, black);
    // White dots along the black edge.
    const line = closed(grow(ring, -edge / 2)).reverse(), start = nearStart(line, root);
    for (let i = 0; i < count; i++) { const [x, y] = pointAlong(start, from + ((to - from) * i) / (count - 1)).at; pair(m, Array.from({ length: 6 }, (_, k): Point => [x + Math.cos((k * Math.PI) / 3) * spot, y + Math.sin((k * Math.PI) / 3) * spot]), layer * 4, white); }
    // The back is plain gold, for whoever sees it through the glass from behind.
    m.at(0, 0, 0, Math.PI, () => pair(m, outer, 0.02, gold));
  }
  (feeler as unknown as Point[]).slice(1).forEach((b, i) => pair(m, band(feeler[i] as unknown as Point, b, feelerThick), layer * 3, black));
  pair(m, body as unknown as Point[], layer * 5, gold);
  for (let i = 0; i < m.colors.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k): Vec => { const at = (i + k) * 3, y = m.points[at + 1]!; return [m.points[at]!, y, m.points[at + 2]! - y * lean]; }) as [Vec, Vec, Vec]; whole.tri(a, b, c, m.colors[i]!); }
}

/** A closed line turned round so that it starts at its corner nearest a point. */
function nearStart(line: readonly Point[], [x, y]: Point): Point[] {
  const ring = line.slice(0, -1), far = ring.map((p) => Math.hypot(p[0] - x, p[1] - y)), i = far.indexOf(Math.min(...far));
  return [...ring.slice(i), ...ring.slice(0, i + 1)];
}

/** The glass shell and the steel in it. */
function drawShell(p: Parts, profile: Profile): void {
  const { size, frame: f, glass, stone, porch } = GLASSHOUSE, w = size.wide / 2, l = size.long / 2, e = size.eaves, pane = clear(glass.pane, glass.seen), high = heightIn(profile), top = (x: number): number => high([0, x]);
  const heavy = (i: number): boolean => i % f.mainEvery === 0;
  // A low stone wall all round, open at the porch.
  for (const s of [-1, 1]) { p.solid.box(0.36, size.base, size.long + 0.36, s * w, 0, 0, stone); const part = w - porch.wide / 2; p.solid.box(part, size.base, 0.36, s * (w - part / 2), 0, l, stone); }
  p.solid.box(size.wide, size.base, 0.36, 0, 0, -l, stone);
  profile.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = profile[i]!;
    p.glass.quad([x0, y0, l], [x1, y1, l], [x1, y1, -l], [x0, y0, -l], pane);
    p.glass.quad([x0, 0, l], [x1, 0, l], [x1, y1, l], [x0, y0, l], pane);
    p.glass.quad([x1, 0, -l], [x0, 0, -l], [x0, y0, -l], [x1, y1, -l], pane);
  });
  p.glass.quad([w, 0, l], [w, 0, -l], [w, e, -l], [w, e, l], pane);
  p.glass.quad([-w, 0, -l], [-w, 0, l], [-w, e, l], [-w, e, -l], pane);
  // End walls: uprights close together, and a few cross bars.
  const half = Math.floor((w - 0.3) / f.upright);
  for (const z of [-l, l]) {
    for (let i = -half; i <= half; i++) { const x = i * f.upright; p.solid.bar([x, size.base, z], [x, top(x), z], heavy(i) ? f.main : f.thin, heavy(i) ? f.heavy : f.steel); }
    for (const y of f.cross) { const x = halfAt(profile, y); p.solid.bar([-x, y, z], [x, y, z], y === e ? f.main : f.thin, y === e ? f.heavy : f.steel); }
  }
  // Ribs over the roof and down the sides, with lighter glazing bars between them.
  const over: Point[] = [[-w, size.base], ...profile, [w, size.base]], hoop = (z: number, thick: number, color: string): void => over.slice(1).forEach(([x, y], i) => p.solid.bar([over[i]![0], over[i]![1], z], [x, y, z], thick, color));
  const ribs = Math.round(size.long / f.ribEvery), panes = Math.round(size.long / f.paneEvery);
  for (let i = 0; i <= ribs; i++) hoop(-l + (size.long * i) / ribs, f.rib, f.heavy);
  for (let i = 1; i < panes; i++) { const z = -l + (size.long * i) / panes; if (Math.abs((z + l) / f.ribEvery - Math.round((z + l) / f.ribEvery)) > 0.01) hoop(z, f.thin, f.steel); }
  for (const i of [...f.rails, size.steps]) for (const k of new Set([i, profile.length - 1 - i])) { const [x, y] = profile[k]!, thick = i === 0 || i === size.steps ? f.rib : f.thin; p.solid.bar([x, y, -l], [x, y, l], thick, thick === f.rib ? f.heavy : f.steel); }
  for (const s of [-1, 1]) p.solid.bar([s * w, f.cross[0]!, -l], [s * w, f.cross[0]!, l], f.thin, f.steel);
}

/** The low glass porch with a flat roof and two pairs of glass doors, standing out from the front wall. */
function drawPorch(p: Parts): void {
  const { porch: h, size, glass, frame } = GLASSHOUSE, l = size.long / 2, w = h.wide / 2, z = l + h.deep, pane = clear(glass.pane, glass.seen), door = clear(glass.door, glass.doorSeen);
  p.solid.box(h.wide + h.over * 2, 0.3, h.deep + h.over, 0, h.high, l + (h.deep + h.over) / 2, frame.heavy, h.roof);
  for (const s of [-1, 1]) {
    p.solid.box(0.2, h.high, 0.2, s * w, 0, z, frame.heavy);
    p.solid.bar([s * w, h.doorHigh, l], [s * w, h.doorHigh, z], h.bar, frame.steel);
    p.solid.bar([s * w, 0.2, l], [s * w, 0.2, z], h.bar * 2, frame.steel);
  }
  p.glass.quad([w, 0, z], [w, 0, l], [w, h.high, l], [w, h.high, z], pane);
  p.glass.quad([-w, 0, l], [-w, 0, z], [-w, h.high, z], [-w, h.high, l], pane);
  p.glass.quad([-w, 0, z - 0.02], [w, 0, z - 0.02], [w, h.high, z - 0.02], [-w, h.high, z - 0.02], pane);
  p.solid.bar([-w, h.doorHigh, z], [w, h.doorHigh, z], h.bar * 1.6, frame.heavy);
  for (const s of [-1, 1]) {
    const x = s * h.doorsAt;
    p.glass.quad([x - h.doorWide, 0, z + 0.03], [x + h.doorWide, 0, z + 0.03], [x + h.doorWide, h.doorHigh, z + 0.03], [x - h.doorWide, h.doorHigh, z + 0.03], door);
    for (const k of [-1, 0, 1]) p.solid.box(k ? h.bar * 1.4 : h.bar * 1.8, h.doorHigh, h.bar * 1.4, x + k * h.doorWide, 0, z + 0.05, frame.heavy);
    for (const y of [0, 1]) p.solid.box(h.doorWide * 2, y ? h.bar : h.bar * 2.4, h.bar, x, y, z + 0.05, frame.steel);
  }
}

/** Beds, a path, leafy plants, flowers, small bright butterflies and lanterns inside the glass. */
function drawPlants(p: Parts): void {
  const { inside: g, size } = GLASSHOUSE, w = size.wide / 2 - 0.2, l = size.long / 2 - 0.2, q = g.pathWide / 2;
  p.solid.sheet([[-w, -l], [w, -l], [w, l], [-w, l]], 0.12, g.soil);
  p.solid.sheet([[-q, -l], [q, -l], [q, l + 0.2], [-q, l + 0.2]], 0.16, g.path);
  for (const [x, y, z, r, color] of g.leaves as [number, number, number, number, string][]) p.solid.ball(r, x, y, z, color, { rough: 0.16 });
  const flap = (a: Vec, b: Vec, c: Vec, color: string): void => { p.solid.tri(a, b, c, color); p.solid.tri(b, a, c, color); };
  for (const [x, z, y] of g.palms as [number, number, number][]) {
    p.solid.bar([x, 0, z], [x, y, z], 0.28, g.trunk);
    for (let k = 0; k < g.fronds; k++) p.solid.at(x, y, z, (k / g.fronds) * 2 * Math.PI, () => { const out = g.reach, c = g.frond[k % g.frond.length]!; flap([-0.42, 0.5, out * 0.5], [0.42, 0.5, out * 0.5], [0, 0, 0], c); flap([0.42, 0.5, out * 0.5], [-0.42, 0.5, out * 0.5], [0, -0.35, out], c); });
  }
  for (const [x, z, color] of g.flowers as [number, number, string][]) p.solid.ball(g.flower, x, g.flower * 0.9, z, color, { rough: 0.2 });
  (g.specks as [number, number, number, string][]).forEach(([x, y, z, color], i) => p.solid.at(x, y, z, i * 1.3, () => { const s = g.speck; for (const k of [-1, 1]) flap([0, 0, s * 0.7], [0, 0, -s * 0.7], [k * s, s * 0.55, 0], color); }));
  for (const z of g.lanterns) p.glow.ball(g.lantern, 0, g.lanternY, z, g.light);
}

/** A round planter with a clipped shrub either side of the doors, and a narrow evergreen at each front corner. */
function drawYardPlants(p: Parts): void {
  const { planter: a, evergreen: t, size } = GLASSHOUSE, l = size.long / 2;
  for (const s of [-1, 1]) {
    p.solid.round(a.r * 0.78, a.r, a.high, s * a.x, 0, l + a.z, a.pot, 10);
    p.solid.round(a.r * 0.86, a.r * 0.86, 0.04, s * a.x, a.high, l + a.z, a.soil, 10);
    p.solid.ball(a.r * 0.95, s * a.x, a.high + a.r * 0.75, l + a.z, a.shrub, { fine: true, tall: 1.1 });
    p.solid.round(t.r * 0.8, t.r, t.high * 0.3, s * t.x, 0.1, l + t.z, t.colors[0]!, 8);
    p.solid.round(t.r, 0, t.high * 0.7, s * t.x, 0.1 + t.high * 0.3, l + t.z, t.colors[1]!, 8);
  }
}

/** Draws the glasshouse round its own middle, with its front toward +z. The name on the plate is the place's name from the map. The forecourt and the path are part of the ground. */
export function drawGlasshouse(p: Parts, name: string): void {
  const { butterfly: b, plate: s, size } = GLASSHOUSE, l = size.long / 2;
  drawShell(p, glasshouseRoof());
  drawPorch(p);
  drawPlants(p);
  drawYardPlants(p);
  p.solid.at(0, b.y, l + b.off, 0, () => drawButterfly(p.solid));
  p.solid.box(s.wide, s.high, 0.12, 0, s.y, l + s.off, s.face);
  signFace(p, name, { wide: s.wide, high: s.high, y: s.y, z: l + s.off + 0.08, ink: s.ink, ground: s.face, edge: s.ink, lines: 1 });
}
