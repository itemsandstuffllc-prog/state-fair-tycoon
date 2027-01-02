import { GLASSHOUSE, glasshousesOf } from './glasshouse-plan.ts';
import { hallWays } from './map.ts';
import type { GroundsMap, Point } from './map.ts';
import { dropOffOf, gatePlaza, servicesOf, trolleyRoute, wayOut } from './layout.ts';
import type { Ride } from './layout.ts';
import { Model } from './model.ts';
import { grow } from './shapes.ts';
import { plazaBrick, plazaPale } from './showcase.ts';
import { showcasesOf } from './showcase-plan.ts';
import { MOTION, STYLE } from './style.ts';

/** What the ground is made of. The number picks its pattern in the shader. */
export const SURFACE = { grass: 0, paved: 1, asphalt: 2, brick: 3, water: 4, parking: 5, gravel: 6, zigzag: 7 } as const;

/** One flat layer of ground. Layers are drawn in order, each over the last, so they need no gaps in height. */
export interface Layer { surface: number; model: Model }

/** A strip of even width along a line, with round joints. */
export function strip(m: Model, line: readonly Point[], width: number, color: string, shift = 0): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = line[i]!, [c, d] = line[i + 1]!, l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l, nz = (c - a) / l, h = width / 2, s = (k: number): Point => [nx * (shift + k), nz * (shift + k)], [p, q] = [s(-h), s(h)];
    m.sheet([[a + p[0], b + p[1]], [c + p[0], d + p[1]], [c + q[0], d + q[1]], [a + q[0], b + q[1]]], 0, color);
  }
  if (width > 2) for (const [x, z] of line) m.sheet(Array.from({ length: 12 }, (_, i): Point => [x + (Math.sin((i / 6) * Math.PI) * width) / 2, z + (Math.cos((i / 6) * Math.PI) * width) / 2]), 0, color);
}

/** Mixes two colours written as #rrggbb. */
export function mixColors(a: string, b: string, share: number): string {
  const part = (s: string, i: number): number => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * share).toString(16).padStart(2, '0')).join('')}`;
}

/** All the flat ground, from the grass up to the brick of the food street. */
export function groundLayers(map: GroundsMap): Layer[] {
  const layers: Layer[] = [], c = STYLE.ground, w = STYLE.widths;
  const layer = (surface: number, draw: (m: Model) => void): void => { const model = new Model(); draw(model); layers.push({ surface, model }); };
  const far = 3000;
  layer(SURFACE.grass, (m) => {
    m.sheet([[-far, -far], [far, -far], [far, far], [-far, far]], 0, c.outside);
    m.sheet(map.bounds.site.polygon, 0, c.grass);
    map.zones.forEach((z, i) => { for (const ring of z.polygons) m.sheet(ring, 0, mixColors(c.grass, STYLE.zoneColors[i % STYLE.zoneColors.length]!, c.zoneTint)); });
    for (const p of map.parcels) if (p.polygon) m.sheet(p.polygon, 0, c.parcel);
  });
  layer(SURFACE.parking, (m) => { for (const p of map.parking) for (const ring of p.polygons) m.sheet(ring, 0, c.parking); });
  layer(SURFACE.asphalt, (m) => {
    for (const s of map.bounds.streets) strip(m, s.line, w.street, c.street);
    for (const s of map.bounds.streets) strip(m, s.line, 0.3, c.streetLine);
    for (const r of map.rideAreas) m.sheet(r.polygon, 0, c.asphalt);
    const route = trolleyRoute(map);
    if (route) strip(m, route.line, MOTION.trolley.lane, c.lane);
  });
  layer(SURFACE.gravel, (m) => { strip(m, map.bounds.railroad.line, w.rail, c.ballast); for (const s of [-0.75, 0.75]) strip(m, map.bounds.railroad.line, 0.3, c.rail, s); });
  layer(SURFACE.paved, (m) => {
    for (const b of map.buildings) if (b.public !== false && b.zone) m.sheet(grow(b.polygon, w.apron), 0, c.apron);
    for (const row of [...map.foodLots, ...map.merchandise]) if (row.line) strip(m, row.line, 11, c.apron);
    for (const s of [...servicesOf(map).filter((q) => !q.indoors), dropOffOf(map)]) if (s) m.sheet(Array.from({ length: 14 }, (_, i): Point => [s.at[0] + Math.sin((i / 7) * Math.PI) * 5.4, s.at[1] + Math.cos((i / 7) * Math.PI) * 5.4]), 0, c.apron);
    for (const p of [...hallWays(map), ...map.walkways]) strip(m, p.line, p.width ?? w.path, c.path);
    m.sheet(map.foodSpine.polygon, 0, c.path);
    // The butterfly house has a pale forecourt, laid in slabs. The map's path comes up to its side.
    for (const { yard } of glasshousesOf(map)) {
      const { color, joint, jointEvery, jointWide } = GLASSHOUSE.yard, [a, b, d, e] = yard as [Point, Point, Point, Point], between = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      m.sheet(yard, 0, color);
      for (const [p, q, r, s] of [[a, b, e, d], [a, e, b, d]] as const) { const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / jointEvery); for (let i = 1; i < n; i++) strip(m, [between(p, q, i / n), between(r, s, i / n)], jointWide, joint); }
    }
  });
  layer(SURFACE.gravel, (m) => { for (const p of map.water) m.sheet(grow(p.polygon, 2.2), 0, c.bank); });
  layer(SURFACE.water, (m) => { for (const p of map.water) m.sheet(p.polygon, 0, c.water); });
  // The brick street with a pale band down each side, and the brick plaza at the main gate.
  const { half, spot: corner } = gatePlaza(map);
  const plaza = [corner(-half, -34), corner(half, -34), corner(half, 16), corner(-half, 16)];
  layer(SURFACE.brick, (m) => { strip(m, map.foodSpine.line, w.brick, c.brick); m.sheet(plaza, 0, c.brick); });
  layer(SURFACE.paved, (m) => {
    for (const s of [-1, 1]) strip(m, map.foodSpine.line, w.band, c.band, (s * w.brick) / 2);
    for (let a = -half; a <= half + 0.1; a += half / 4) strip(m, [corner(a, -34), corner(a, 16)], w.band, c.band);
    for (const b of [-34, -21.5, -9, 3.5, 16]) strip(m, [corner(-half, b), corner(half, b)], w.band, c.band);
  });
  // The plaza of the showcase hall: brick laid in a zigzag, with pale bands and a pale ring round its planting bed.
  const halls = showcasesOf(map);
  layer(SURFACE.zigzag, (m) => { for (const h of halls) plazaBrick(m, h); });
  layer(SURFACE.paved, (m) => { for (const h of halls) plazaPale(m, h); });
  return layers;
}

/** A light on the ground at night: where it is, how far it reaches, its colour and how strong it is. */
export interface Light { at: Point; reach: number; color: readonly [number, number, number]; power: number }

/** The night's light on the ground as a picture, four bytes a cell. Warm lamps, stands and rides add up. */
export function lightField(lights: readonly Light[], size: { width: number; height: number }, columns: number, rows: number): Uint8Array {
  const sum = new Float32Array(columns * rows * 3), cw = size.width / columns, ch = size.height / rows;
  for (const { at: [x, z], reach, color, power } of lights) {
    const a = Math.max(0, Math.floor((x - reach + size.width / 2) / cw)), b = Math.min(columns - 1, Math.floor((x + reach + size.width / 2) / cw));
    const c = Math.max(0, Math.floor((z - reach + size.height / 2) / ch)), d = Math.min(rows - 1, Math.floor((z + reach + size.height / 2) / ch));
    for (let row = c; row <= d; row++) for (let column = a; column <= b; column++) {
      const far = Math.hypot((column + 0.5) * cw - size.width / 2 - x, (row + 0.5) * ch - size.height / 2 - z) / reach;
      if (far >= 1) continue;
      const k = power * (1 - far) ** 2;
      for (let i = 0; i < 3; i++) sum[(row * columns + column) * 3 + i]! += k * color[i]!;
    }
  }
  const bytes = new Uint8Array(columns * rows * 4);
  for (let i = 0; i < columns * rows; i++) { for (let j = 0; j < 3; j++) bytes[i * 4 + j] = Math.round(255 * (1 - Math.exp(-sum[i * 3 + j]!))); bytes[i * 4 + 3] = 255; }
  return bytes;
}

/** Adds a few lights to a picture that lightField has made. Two lights on one spot add up as they do there. */
export function addLights(bytes: Uint8Array, lights: readonly Light[], size: { width: number; height: number }, columns: number, rows: number): void {
  const cw = size.width / columns, ch = size.height / rows;
  for (const { at: [x, z], reach, color, power } of lights) for (let row = Math.max(0, Math.floor((z - reach + size.height / 2) / ch)); row <= Math.min(rows - 1, Math.floor((z + reach + size.height / 2) / ch)); row++) for (let column = Math.max(0, Math.floor((x - reach + size.width / 2) / cw)); column <= Math.min(columns - 1, Math.floor((x + reach + size.width / 2) / cw)); column++) {
    const far = Math.hypot((column + 0.5) * cw - size.width / 2 - x, (row + 0.5) * ch - size.height / 2 - z) / reach, i = (row * columns + column) * 4;
    if (far < 1) for (let j = 0; j < 3; j++) bytes[i + j] = Math.round(255 - (255 - bytes[i + j]!) * Math.exp(-power * (1 - far) ** 2 * color[j]!));
  }
}

/** Where the night's lights stand: at the lamps, the stands, the rides, the main gate and the walls of buildings guests can enter. */
export function nightLights(map: GroundsMap, lamps: readonly Point[], stands: readonly { x: number; z: number }[], rides: readonly Pick<Ride, 'at' | 'kind'>[]): Light[] {
  const warm = [1, 0.72, 0.36] as const, { reach, pools: P } = STYLE.lamps, room = STYLE.rideRoom as Record<string, number>, gate = map.gates.find((g) => g.main)!, edges = map.buildings.filter((b) => b.public !== false && b.zone);
  return [
    ...lamps.map((at): Light => ({ at, reach, color: warm, power: P.lamp })),
    ...stands.map((s): Light => ({ at: [s.x, s.z], reach: P.booth[0]!, color: [1, 0.78, 0.45], power: P.booth[1]! })),
    // One warm round for each ride, a little wider than the ground it moves over, so that the walks between them stay dark.
    ...rides.map((r, i): Light => ({ at: r.at, reach: room[r.kind]! * P.ride.over, color: P.ride.colors[i % P.ride.colors.length] as unknown as Light['color'], power: P.ride.power })),
    ...[-30, -10, 10, 30].map((d): Light => { const o = wayOut(gate, map); return { at: [gate.at[0] - o[1] * d, gate.at[1] + o[0] * d], reach: P.gate[0]!, color: warm, power: P.gate[1]! }; }),
    ...edges.flatMap((b) => { const ring = grow(b.polygon, 1); return ring.map((p, i): Light => { const q = ring[(i + 1) % ring.length]!; return { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], reach: P.wall[0]!, color: warm, power: P.wall[1]! }; }); }),
  ];
}
