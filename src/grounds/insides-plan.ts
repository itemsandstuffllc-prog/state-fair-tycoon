import { doorSide, lookOf } from './buildings.ts';
import type { View } from './camera.ts';
import type { Light } from './ground.ts';
import data from './insides.json';
import type { Building, GroundsMap, Point } from './map.ts';
import { boxOf, closed, inside, intoBox, nearestOn, random } from './shapes.ts';
import type { Box } from './shapes.ts';
import { massOf } from './style.ts';

// What is inside the buildings that guests can enter: where everything stands, and nothing about how it looks (see insides.ts). A building is a few rows of one kind
// of thing each, with aisles between them, along the walls and round the ends. Guests only ever walk in the aisles. All of it is in the building's own terms, along
// its length and then across, as boxOf gives them.

/**
 * When a roof comes off, how the rooms are laid out and how everything in them looks. The roof of the building that the middle of the view is on opens when the
 * narrow side of the screen shows no more than `open` metres, and closes again past `shut`. The button that looks inside fits a building to the share `fill` of the free screen, and holds its roof open until the view shows `slack` times as much. `near` and `hold` are
 * how far the middle may be from its walls, to open and to stay open. The lengths are metres, the times seconds, and those under `concert` hours, where `low` is how many of an audience one person stands for on Low.
 */
export const INSIDES = data;

/** What a row is made of. */
export type Kind = 'booths' | 'food' | 'tables' | 'panels' | 'produce' | 'pens' | 'seats' | 'tiers' | 'ring' | 'cases' | 'tractors' | 'plinths';

/** One row: its middle across the building, how deep it is, and its pieces along, with a way through between them. */
export interface Row { kind: Kind; v: number; deep: number; parts: readonly (readonly [number, number])[] }

/** The plan of one building. `cut` is how high its walls stand when the roof is off. */
export interface Room {
  id: string; box: Box; ring: readonly Point[]; cut: number; floor: string | null;
  /** The outline of the part that opens, and how far past it the roof goes. The dairy building's wing keeps its own roof. */
  walls: readonly Point[]; over: number;
  /** The ground that the rows and aisles cover: from and to along the building, and across it. */
  u: readonly [number, number]; v: readonly [number, number];
  rows: readonly Row[];
  /** The middles of the aisles, across, and of the ways that join them, along. */
  aisles: readonly number[]; crosses: readonly number[];
  /** How wide an aisle is. */
  wide: number;
  /** The stage of the concert hall: from and to along the building, half its width, which way it looks along, and the middle of the way behind it. Null elsewhere. */
  stage: { from: number; to: number; half: number; face: 1 | -1; back: number } | null;
}

interface Plan { floor: string | null; rows: [Kind, number][]; cut?: number; ends?: number; cross?: number; in?: number; stage?: number; rect?: number[]; walls?: Point[]; over?: number }
const PLANS = data.rooms as unknown as Record<string, Plan>;

/** The plan of a building that guests can enter, or null for one that stays shut. */
export function roomOf(b: Building, map: GroundsMap): Room | null {
  const plan = PLANS[b.id];
  if (!plan) return null;
  const box = boxOf(b.polygon), ring = b.polygon.map((p) => intoBox(p, box)), { ends = data.aisle.ends, cross = 0, rect } = plan, edge = plan.in ?? data.aisle.wall;
  const corners = rect ? [[rect[0]!, rect[1]!], [rect[2]!, rect[3]!]] : ring, along = corners.map((p) => p[0]!), over = corners.map((p) => p[1]!);
  const u = [Math.min(...along) + edge, Math.max(...along) - edge] as const, v = [Math.min(...over) + edge, Math.max(...over) - edge] as const;
  // The food court is on the side of the building where the map has it.
  const court = map.foodLots.find((r) => r.building === b.id) as { at?: Point } | undefined, rows = court?.at && intoBox(court.at, box)[1] > (v[0] + v[1]) / 2 ? [...plan.rows].reverse() : plan.rows;
  const behind = data.stage.behind, wide = (v[1] - v[0] - rows.reduce((n, [, deep]) => n + deep, 0)) / (rows.length + 1), deepStage = plan.stage ?? 0, far = deepStage && intoBox(doorSide(b, map), box)[0] > 0 ? -1 : 1;
  // The stage stands at the end that is further from the doors.
  const from = u[0] + ends + (far < 0 ? deepStage : 0), to = u[1] - ends - (far > 0 ? deepStage : 0), mid = (from + to) / 2;
  let at = v[0];
  const aisles = [at + wide / 2];
  const list = rows.map(([kind, deep]): Row => { at += wide; const row: Row = { kind, v: at + deep / 2, deep, parts: cross ? [[from, mid - cross / 2], [mid + cross / 2, to]] : [[from, to]] }; at += deep; aisles.push(at + wide / 2); return row; });
  return {
    id: b.id, box, ring, cut: plan.cut ?? massOf(b.kind, lookOf(b)).height - data.cut, floor: plan.floor, walls: plan.walls ?? ring, over: plan.over ?? data.over, u, v, rows: list, aisles, wide, crosses: [from - ends / 2, ...(cross ? [mid] : []), to + ends / 2],
    stage: deepStage ? { ...(far > 0 ? { from: u[1] - deepStage, to: u[1] - behind } : { from: u[0] + behind, to: u[0] + deepStage }), half: ((v[1] - v[0]) * data.stage.share) / 2, face: far > 0 ? -1 : 1, back: far > 0 ? u[1] - behind / 2 : u[0] + behind / 2 } : null,
  };
}

/** The plans of all buildings that guests can enter, in the order of the map. */
export const roomsOf = (map: GroundsMap): Room[] => map.buildings.flatMap((b) => roomOf(b, map) ?? []);

/** A spot of a building's own terms on the fair's ground, and the other way about the turn of something that looks along its second coordinate. */
export function outOf([u, v]: Point, box: Box): Point { const c = Math.cos(box.turn), s = Math.sin(box.turn); return [box.x + u * c + v * s, box.z - u * s + v * c]; }

/** How many metres the narrow side of the screen shows. */
export const showsOf = ({ height }: View, aspect: number): number => height * Math.min(1, aspect);

/** How far the middle of the view is from the walls of a building. Zero is over it. */
export function farFrom({ box, ring }: Room, { x, z }: View): number { const p = intoBox([x, z], box); return inside(p, ring) ? 0 : nearestOn(p, closed(ring)).distance; }

/** What the player has asked of the roofs: one that is held open while the view shows no more than so many metres and is no further off than that, and one that stays on although the view is close. */
export interface Ask { held: { id: string; shows: number; off: number } | null; shut: string | null }

/** The building whose roof is off, by its place in the list, or -1. Was is the one that was open before, which stays open a little longer. The one that is asked for comes first. */
export function roomOn(rooms: readonly Room[], view: View, aspect: number, was: number, { held, shut }: Ask = { held: null, shut: null }): number {
  const shows = showsOf(view, aspect), off = (k: number): number => farFrom(rooms[k]!, view);
  if (held) { const k = rooms.findIndex((r) => r.id === held.id); if (k >= 0 && shows <= held.shows && off(k) <= held.off) return k; }
  const stays = (k: number, same: boolean): boolean => rooms[k]!.id !== shut && shows <= (same ? data.shut : data.open) && off(k) <= (same ? data.hold : data.near);
  if (was >= 0 && stays(was, true) && off(was) === 0) return was;
  let best = -1, least = Infinity;
  rooms.forEach((_, k) => { if (stays(k, k === was)) { const d = off(k); if (d < least) { least = d; best = k; } } });
  return best;
}

/** A booth: its middle, which way it looks along the second coordinate, its size, and its category, or -1 for one that is not let. */
export interface Booth { u: number; v: number; face: 1 | -1; wide: number; deep: number; category: number }

/** Every booth of a building, back to back along its rows. `places` is how many there are and `lets` how many of each category are let: those stand together, from the food court on, or from the first row. */
export function boothsIn(room: Room, places: number, lets: readonly number[]): Booth[] {
  const lines = room.rows.filter((r) => r.kind === 'booths').flatMap((r) => [-1, 1].map((face) => ({ r, face: face as 1 | -1 }))), deep = (r: Row): number => r.deep / 2;
  if (!lines.length) return [];
  const first = room.rows.findIndex((r) => r.kind === 'food') > 0 ? [...lines].reverse() : lines, kinds = lets.flatMap((n, k) => Array<number>(n).fill(k));
  let left = places;
  const spots = first.flatMap(({ r, face }, i) => {
    const mine = Math.round(left / (first.length - i)), long = r.parts.reduce((n, [a, b]) => n + b - a, 0);
    left -= mine;
    let more = mine;
    return r.parts.flatMap(([a, b], k) => { const n = k === r.parts.length - 1 ? more : Math.round((mine * (b - a)) / long); more -= n; return Array.from({ length: n }, (_, j) => ({ u: a + ((b - a) * (j + 0.5)) / n, v: r.v + (face * deep(r)) / 2, face, wide: (b - a) / n, deep: deep(r) })); });
  });
  return spots.map((s, i): Booth => ({ ...s, category: kinds[i] ?? -1 }));
}

/** The seats before a stage, the best first: near the stage and near the middle, with a little chance, as people take them. Each looks at the stage. */
export function seatsOf(room: Room, many: number): Point[] {
  const rows = room.rows.filter((r) => r.kind === 'seats');
  if (!rows.length || !room.stage) return [];
  const { across, lines, pitch } = seatRows(room, many), toward = room.stage.face, [a, b] = rows[0]!.parts[0]!, front = toward < 0 ? b : a, next = random(77), out: { at: Point; far: number }[] = [];
  for (const r of rows) for (let i = 0; i < lines; i++) for (let k = 0; k < across; k++) { const at: Point = [front + toward * pitch * (i + 0.5), r.v + (k - (across - 1) / 2) * data.seat.wide]; out.push({ at, far: pitch * i + Math.abs(at[1]) * 0.5 + next() * 16 }); }
  return out.sort((p, q) => p.far - q.far).slice(0, many).map((q) => q.at);
}

/** How the seats of a concert hall are set out: how many stand side by side in each block, in how many lines, and how far the lines are apart. */
export function seatRows(room: Room, many: number): { across: number; lines: number; pitch: number } {
  const rows = room.rows.filter((r) => r.kind === 'seats'), across = Math.floor(rows[0]!.deep / data.seat.wide), lines = Math.ceil(many / (across * rows.length)), [a, b] = rows[0]!.parts[0]!;
  return { across, lines, pitch: (b - a) / lines };
}

// ---- Guests in the aisles ----

/** The way from a door to a spot in an aisle, along the aisles and never through a row. */
export function wayIn(room: Room, door: Point, aisle: number, u: number): Point[] {
  const { aisles, crosses } = room, low = aisles[0]!, high = aisles.at(-1)!, c0 = crosses[0]!, c1 = crosses.at(-1)!, v = aisles[aisle]!, clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
  const over = Math.max(low - door[1], door[1] - high), past = Math.max(c0 - door[0], door[0] - c1), way: Point[] = [door];
  if (over > past) {
    const from = door[1] > 0 ? high : low, e = clamp(door[0], c0, c1);
    way.push([e, from]);
    if (from !== v) { const c = crosses.reduce((a, b) => (Math.abs(b - e) + Math.abs(b - u) < Math.abs(a - e) + Math.abs(a - u) ? b : a)); way.push([c, from], [c, v]); }
  } else {
    const c = door[0] > (c0 + c1) / 2 ? c1 : c0, s = room.stage;
    // From a door behind the stage it goes round the stage first.
    if (s && door[0] * s.back > 0) { const side = v > 0 ? high : low; way.push([s.back, door[1]], [s.back, side], [c, side], [c, v]); } else way.push([c, clamp(door[1], low, high)], [c, v]);
  }
  way.push([u, v]);
  return way.filter((p, i) => i === 0 || Math.hypot(p[0] - way[i - 1]![0], p[1] - way[i - 1]![1]) > 0.01);
}

const long = (way: readonly Point[]): number => way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i]![0], p[1] - way[i]![1]), 0);

/** One piece of a stay: from one second to another, from one spot to another. Somebody who stands looks along the second coordinate, forward or back. */
export interface Leg { t0: number; t1: number; from: Point; to: Point; look: 1 | -1 }

/** What a party does between coming in at a door and going out there again: it walks to a spot, looks at what stands there, perhaps goes on to another near by, and walks back in time. Everything is drawn from the seed. */
export function stayIn(room: Room, door: Point, seed: number, seconds: number, pace: number): Leg[] {
  const next = random(seed * 7907 + 13), P = data.people, reach = seconds * pace * P.share * 0.5, { aisles, crosses } = room, c0 = crosses[0]!, c1 = crosses.at(-1)!, legs: Leg[] = [];
  let way: Point[] | null = null, aisle = 0;
  for (let t = 0; t < P.tries && !way; t++) { aisle = Math.floor(next() * aisles.length); const q = wayIn(room, door, aisle, c0 + next() * (c1 - c0)); if (long(q) <= reach) way = q; }
  // Whoever has hardly any time stays by the door.
  way ??= [door];
  let now = 0, at = door;
  const walk = (to: Point): void => { const d = Math.hypot(to[0] - at[0], to[1] - at[1]); if (d > 0.01) { legs.push({ t0: now, t1: now + d / pace, from: at, to, look: 1 }); now += d / pace; at = to; } }, stand = (until: number, look: 1 | -1): void => { if (until > now) { legs.push({ t0: now, t1: until, from: at, to: at, look }); now = until; } };
  const back = (): number => (long(way!) + Math.hypot(at[0] - way!.at(-1)![0], at[1] - way!.at(-1)![1])) / pace, aside = (look: 1 | -1, u: number): Point => [u, aisles[aisle]! + look * Math.max(0, Math.min(P.off, room.wide / 2 - 0.6))];
  const faces = (): 1 | -1 => (aisle === 0 ? 1 : aisle === aisles.length - 1 ? -1 : next() < 0.5 ? 1 : -1);
  for (const p of way.slice(1)) walk(p);
  if (way.length > 1) for (let n = 0; n < 6 && seconds - now - back() > P.stop[0]!; n++) {
    const look = faces(), from: Point = at;
    if (n) { const to = aside(look, Math.min(c1, Math.max(c0, from[0] + (next() - 0.5) * 2 * P.hop))); if (seconds - now - back() < (P.hop * 2) / pace + P.stop[0]!) break; walk(to); } else walk(aside(look, from[0]));
    stand(Math.min(seconds - back(), now + P.stop[0]! + next() * (P.stop[1]! - P.stop[0]!)), look);
  }
  stand(Math.max(now, seconds - back()), 1);
  for (const p of [...way].reverse()) walk(p);
  return legs;
}

/** Where a party is at a second of its stay. */
export function legAt(legs: readonly Leg[], second: number): { at: Point; walks: boolean; way: number } {
  const leg = legs.find((l) => second < l.t1) ?? legs.at(-1);
  if (!leg) return { at: [0, 0], walks: false, way: 0 };
  const t = Math.min(1, Math.max(0, (second - leg.t0) / Math.max(1e-6, leg.t1 - leg.t0))), du = leg.to[0] - leg.from[0], dv = leg.to[1] - leg.from[1], walks = (du !== 0 || dv !== 0) && t < 1;
  return { at: [leg.from[0] + du * t, leg.from[1] + dv * t], walks, way: walks ? Math.atan2(du, dv) : leg.look > 0 ? 0 : Math.PI };
}

/** The lamps under the roof. While an act is on they are low, and the stage is bright. */
export function lampsIn(room: Room, act: boolean): Light[] {
  const { every, reach, power, dim, color, stage } = data.light, tint = color as unknown as Light['color'], [a, b] = room.u, n = Math.max(1, Math.round((b - a) / every)), m = Math.max(1, Math.round((room.v[1] - room.v[0]) / every));
  const out = Array.from({ length: n * m }, (_, i): Light => ({ at: outOf([a + ((b - a) * ((i % n) + 0.5)) / n, room.v[0] + ((room.v[1] - room.v[0]) * (Math.floor(i / n) + 0.5)) / m], room.box), reach, power: act ? dim : power, color: tint }));
  return act && room.stage ? [...out, ...[-0.3, 0, 0.3].map((k): Light => ({ at: outOf([(room.stage!.from + room.stage!.to) / 2, k * (room.v[1] - room.v[0]) * data.stage.share], room.box), reach: stage.reach, power: stage.power, color: stage.color as unknown as Light['color'] }))] : out;
}
