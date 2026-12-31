import data from './carts.json';
import { boothsOf, furnitureOf, servicesOf, stallPlacesOf, standsOf, trolleyRoute, wayOut, yardsOf } from './layout.ts';
import { stallSize } from './games.ts';
import type { GroundsMap, Point } from './map.ts';
import type { Model } from './model.ts';
import { drawBaked } from './models.ts';
import { cornersOf } from './pens.ts';
import { boxOf, closed, inside, nearestOn, turnTo } from './shapes.ts';
import { MOTION, STANDS, STYLE } from './style.ts';

/** Where the staff carts are parked, their size and their paint. The values live in carts.json, in metres. */
export const CARTS = data;

/** A parked cart: its middle, the way it looks, and the colour of its body. */
export interface Cart { x: number; z: number; turn: number; body: string }

/** The four corners of the ground a cart covers. */
export const cartCorners = ({ x, z, turn }: Pick<Cart, 'x' | 'z' | 'turn'>): Point[] => cornersOf({ x, z, turn, wide: CARTS.size.wide, deep: CARTS.size.long });

/** Draws a cart round its own middle, looking along +z. */
export const drawCart = (m: Model, { body }: Pick<Cart, 'body'>): void => drawBaked(m, 'cart', 0, { ...CARTS.paint, body });

/** Where a cart should stand, before anything makes it step aside, and the way it looks: beside a hut, behind a stand, or just inside a gate. */
function aimOf(spot: (typeof data.spots)[number], map: GroundsMap): { at: Point; turn: number } {
  const from = (x: number, z: number, turn: number, right: number, ahead: number): Point => [x + right * Math.cos(turn) + ahead * Math.sin(turn), z - right * Math.sin(turn) + ahead * Math.cos(turn)];
  if (spot.by === 'service') {
    const s = servicesOf(map).find((q) => q.id === spot.id && !q.indoors);
    if (s) return { at: from(s.at[0], s.at[1], s.turn, STYLE.services.room / 2 + 1, 0), turn: s.turn };
  } else if (spot.by === 'row') {
    const row = map.foodLots.find((r) => r.id === spot.id), s = row && standsOf(row, map)[spot.stand ?? 0];
    if (s) return { at: from(s.x, s.z, s.turn, 0, -STANDS.room.deep / 2 - 2), turn: s.turn + Math.PI / 2 };
  } else {
    const gate = map.gates.find((g) => g.id === spot.id);
    if (gate) { const out = wayOut(gate, map), turn = turnTo([-out[0], -out[1]]); return { at: from(gate.at[0], gate.at[1], turn, STYLE.widths.path, 8), turn }; }
  }
  throw new Error(`carts.json parks a cart at a place the map does not have: ${spot.id}`);
}

/** Every parked staff cart. Each stands as near to its place as it can, off every walkway, clear of all that is built, and never before a counter. Things are the lamps, trees and fences, which the map does not hold. */
export function cartsOf(map: GroundsMap, things: readonly Point[]): Cart[] {
  const { size: { wide, long }, clear: { way, thing, serving, hut }, bodies } = CARTS, reach = Math.hypot(wide, long) / 2, path = STYLE.widths.path / 2 + way, { room } = STANDS, stands = map.foodLots.flatMap((r) => standsOf(r, map)), route = trolleyRoute(map), carts: Cart[] = [];
  const solid = [...map.buildings, ...map.water].map((b) => b.polygon), huts = servicesOf(map).filter((s) => !s.indoors), spots = [...map.landmarks, ...map.stages, ...map.attractions].flatMap((f) => (f.at && !f.building ? [f.at] : []));
  const pens = [...yardsOf(map).map((y) => cornersOf(y, thing)), ...stallPlacesOf(map).map((s) => cornersOf({ ...s, ...stallSize(s.kind) }, thing))], round: [Point, number][] = [...things.map((t): [Point, number] => [t, thing]), ...map.merchandise.flatMap((r) => boothsOf(r, map)).map((b): [Point, number] => [[b.x, b.z], 2.4]), ...spots.map((s): [Point, number] => [s, 9])];
  const lines = [...map.walkways, map.foodSpine].map((w): [readonly Point[], number] => [w.line, path]).concat(map.bounds.streets.map((s): [readonly Point[], number] => [s.line, STYLE.widths.street / 2 + way]), route ? [[route.line, MOTION.trolley.lane / 2 + way]] : []);
  // A stand or a hut keeps its own ground, and the ground before its counter where its guests wait.
  const keeps = (x: number, z: number, turn: number, w: number, d: number, front: number): Point[] => cornersOf({ x: x + (Math.sin(turn) * front) / 2, z: z + (Math.cos(turn) * front) / 2, turn, wide: w, deep: d + front });
  const grounds = [...stands.map((s) => keeps(s.x, s.z, s.turn, room.wide * (s.scale ?? 1), room.deep * (s.scale ?? 1), serving)), ...huts.map((s) => keeps(s.at[0], s.at[1], s.turn, hut.wide, hut.deep, hut.front))];
  const good = (cart: Cart): boolean => {
    const at: Point = [cart.x, cart.z], ring = cartCorners(cart), edge = closed(ring), points = [at, ...ring], far = (p: Point): number => Math.hypot(p[0] - at[0], p[1] - at[1]);
    if (lines.some(([line, off]) => nearestOn(at, line).distance < off + reach && points.some((p) => nearestOn(p, line).distance < off))) return false;
    if (solid.some((b) => { const box = boxOf(b); return far([box.x, box.z]) < Math.hypot(box.length, box.width) / 2 + 5 && (inside(at, b) || ring.some((p) => inside(p, b) || nearestOn(p, closed(b)).distance < thing)); })) return false;
    if (pens.some((p) => far(p[0]!) < 40 && (points.some((q) => inside(q, p)) || p.some((q) => inside(q, ring))))) return false;
    if (round.some(([p, r]) => far(p) < reach + r && (inside(p, ring) || nearestOn(p, edge).distance < r))) return false;
    return !grounds.some((g) => far(g[0]!) < 25 && (points.some((p) => inside(p, g)) || g.some((p) => inside(p, ring)) || nearestOn(at, closed(g)).distance < wide / 2)) && !carts.some((c) => far([c.x, c.z]) < 4);
  };
  CARTS.spots.forEach((spot, i) => {
    const { at, turn } = aimOf(spot, map), body = bodies[i % bodies.length]!;
    // Wider and wider rings round the place, turned a quarter where that fits better.
    for (let k = 0; ; k++) {
      if (k > 900) throw new Error(`no room for a cart by ${spot.id}`);
      const a = k * 2.4, far = Math.sqrt(k) * 0.4, here = { x: at[0] + Math.cos(a) * far, z: at[1] + Math.sin(a) * far, body }, cart = [turn, turn + Math.PI / 2].map((t): Cart => ({ ...here, turn: t })).find(good);
      if (cart) { carts.push(cart); return; }
    }
  });
  return carts;
}

const parked = new WeakMap<GroundsMap, Cart[]>();

/** Every parked staff cart, clear of the lamps, trees and fences that the page puts up. The answer is kept for each map. */
export function parkedCarts(map: GroundsMap): Cart[] {
  let carts = parked.get(map);
  if (!carts) { const { lamps, trees, fences } = furnitureOf(map); carts = cartsOf(map, [...lamps, ...[...trees.oaks, ...trees.pines, ...fences.fair, ...fences.plots].map((t): Point => [t.x, t.z])]); parked.set(map, carts); }
  return carts;
}
