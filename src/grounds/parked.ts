import { TUNABLES } from '@sim/tunables.ts';
import { Color, InstancedMesh, Object3D } from 'three';
import type { Material } from 'three';
import { allIn } from '../crowd/numbers.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import type { Walks } from '../crowd/walk.ts';
import { inHour } from '../day/clock.ts';
import { inView } from './camera.ts';
import type { Seen } from './camera.ts';
import { dropOffOf, gatePlaza, trolleyRoute, wayOut } from './layout.ts';
import type { Copy } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { geometryOf } from './materials.ts';
import { Model } from './model.ts';
import data from './parked.json';
import { closed, inside, nearestOn, random } from './shapes.ts';
import { MOTION } from './style.ts';

// The cars, pickups and buses on the painted stalls of the car parks. They fill up from the main gate outward, and how many there are follows the crowd of the hour.

/** Sizes, colours and counts of what is parked. They live in parked.json. */
export const PARKED = data;
/** What can be parked. */
export type Parked = 'car' | 'pickup' | 'bus';
/** One taken stall, or two end to end for a bus. They stand in the order in which the lots fill up. */
export interface Stall extends Copy { kind: Parked; color: string }

/** How full the lots are, from 0 to 1: the guests on the grounds who come by car, by the simulation's own numbers for its lots. A few cars of those who work here are always there. */
export function lotsFull(crowds: readonly HourCrowd[], hour: number): number {
  const { carShare, guestsPerCar, onSiteSpaces } = TUNABLES.access, last = crowds.at(-1), was = crowds.at(-2), now = last ? allIn(last) : 0, from = was ? allIn(was) : 0;
  return Math.min(1, Math.max(data.few, ((from + (now - from) * inHour(hour)) * carShare) / (guestsPerCar * onSiteSpaces)));
}

/** Every stall that something can stand on: inside the painted lots and off the streets, the lanes of the tractor and the shuttles, the gates, the brick before the main gate and the ways of those who walk in. */
export function stallsOfLots(map: GroundsMap, walks: Walks): Stall[] {
  const { stall: S, clear: C, loose, buses, colors } = data, next = random(data.seed), gate = map.gates.find((g) => g.main)!, out = wayOut(gate, map), { half, spot } = gatePlaza(map), plaza = [spot(-half, -34), spot(half, -34), spot(half, 16), spot(-half, 16)];
  // Outside the gates nobody has a zone.
  const feet = walks.links.flatMap((list, i) => list.filter((l) => l.to > i && (walks.knots[i]!.zone < 0 || walks.knots[l.to]!.zone < 0)).map((l): [Point[], number] => [[i, l.to].map((k): Point => [walks.knots[k]!.x, walks.knots[k]!.z]), C.feet]));
  const lane = trolleyRoute(map)?.line, stop = dropOffOf(map), lines: [readonly Point[], number][] = [...feet, ...map.bounds.streets.map((s): [Point[], number] => [s.line, C.street]), ...(map.transport?.shuttles ?? []).map((s): [Point[], number] => [s.line, C.shuttle]), ...map.walkways.map((w): [Point[], number] => [w.line, (w.width ?? 9) / 2 + C.way]), ...(lane ? [[lane, C.lane - 2.75 + MOTION.trolley.lane / 2] as [readonly Point[], number]] : [])];
  const open = (x: number, z: number, ring: Point[], lines: readonly (readonly [readonly Point[], number])[]): boolean => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]].every(([u, v]) => {
    const p: Point = [x + u! * S.wide, z + v! * S.deep];
    return inside(p, ring) && nearestOn(p, closed(ring)).distance > C.ring && lines.every(([line, far]) => nearestOn(p, line).distance > far) && map.gates.every((g) => Math.hypot(g.at[0] - p[0], g.at[1] - p[1]) > C.gate) && !inside(p, plaza) && nearestOn(p, closed(plaza)).distance > C.plaza && (!stop || Math.hypot(stop.at[0] - p[0], stop.at[1] - p[1]) > C.gate);
  });
  const free: { x: number; z: number; row: number }[] = [];
  for (const ring of map.parking.flatMap((p) => p.polygons)) {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    // Only the ways that come by this lot can be in the way on it.
    const by = lines.filter(([line]) => { const u = line.map((p) => p[0]), v = line.map((p) => p[1]); return Math.min(...u) < Math.max(...xs) + 12 && Math.max(...u) > Math.min(...xs) - 12 && Math.min(...v) < Math.max(...zs) + 12 && Math.max(...v) > Math.min(...zs) - 12; });
    // The lines are painted by the shader, round every whole step of the stalls' width and of the rows.
    for (let i = Math.floor(Math.min(...xs) / S.wide); i * S.wide < Math.max(...xs); i++) for (let j = Math.floor(Math.min(...zs) / S.every); j * S.every < Math.max(...zs); j++) for (const row of [0, 1]) { const x = i * S.wide, z = j * S.every + (row + 0.5) * S.deep; if (open(x, z, ring, by)) free.push({ x, z, row }); }
  }
  const one = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!, key = (x: number, z: number): string => `${x.toFixed(1)} ${z.toFixed(1)}`, taken = new Set<string>(), have = new Set(free.map((f) => key(f.x, f.z)));
  const by: Point = [gate.at[0] - out[1] * buses.aside, gate.at[1] + out[0] * buses.aside], list: (Stall & { rank: number })[] = [], rank = (x: number, z: number): number => Math.hypot(x - gate.at[0], z - gate.at[1]) + next() * data.scatter;
  // The buses stand together, each over two stalls end to end, with a stall left open between two of them.
  for (const f of free.filter((q) => q.row === 0 && have.has(key(q.x, q.z + S.deep)) && Math.round(q.x / S.wide) % buses.every === 0).sort((a, b) => Math.hypot(a.x - by[0], a.z - by[1]) - Math.hypot(b.x - by[0], b.z - by[1])).slice(0, buses.many)) {
    for (const k of [-1, 0, 1]) for (const d of [0, S.deep]) taken.add(key(f.x + k * S.wide, f.z + d));
    list.push({ kind: 'bus', x: f.x, z: f.z + S.deep / 2, turn: 0, color: one(colors.bus), rank: rank(f.x, f.z) });
  }
  for (const f of free) {
    if (taken.has(key(f.x, f.z))) continue;
    const kind: Parked = next() < data.pickup ? 'pickup' : 'car', nose = (f.row === 0) !== next() < data.backed;
    list.push({ kind, x: f.x + (next() - 0.5) * 2 * loose.across, z: f.z + (next() - 0.5) * 2 * loose.along, turn: (nose ? 0 : Math.PI) + (next() - 0.5) * 2 * loose.turn, scale: 0.95 + next() * 0.07, color: one(colors.car), rank: rank(f.x, f.z) });
  }
  return list.sort((a, b) => a.rank - b.rank).map(({ rank: _, ...s }) => s);
}

/** The body of a car, a pickup or a bus, front toward +z. The paint is white and takes the colour of each copy. What comes after `least` corners is only for the levels above Low, and what comes after `plain` is only worth drawing close up. */
export function parkedShape(kind: Parked): { model: Model; least: number; plain: number } {
  const m = new Model(), { glass, tyre, light, back, shade, bed } = data.colors, W = '#ffffff', [wide, long] = kind === 'bus' ? [2.4, 9.8] : kind === 'pickup' ? [1.9, 5] : [1.8, 4.4];
  /** The dark under it holds it to the ground, where there is no room in the picture for a shadow of its own. */
  const under = (): void => m.sheet([[-wide / 2 - 0.16, -long / 2 - 0.14], [wide / 2 + 0.16, -long / 2 - 0.14], [wide / 2 + 0.16, long / 2 + 0.14], [-wide / 2 - 0.16, long / 2 + 0.14]], 0.03, shade);
  const cab = (z: number, d: number, y: number, h: number, lean: number): void => {
    const a = d / 2, b = a - lean, w = wide / 2 - 0.06, v = w - 0.16, low = (x: number, k: number): [number, number, number] => [x, y, z + k], top = (x: number, k: number): [number, number, number] => [x, y + h, z + k];
    m.quad(low(-w, a), low(w, a), top(v, b), top(-v, b), glass); m.quad(low(w, -a), low(-w, -a), top(-v, -b), top(v, -b), glass);
    m.quad(low(w, a), low(w, -a), top(v, -b), top(v, b), glass); m.quad(low(-w, -a), low(-w, a), top(-v, b), top(-v, -b), glass);
    m.quad(top(-v, b), top(v, b), top(v, -b), top(-v, -b), W);
  };
  if (kind === 'bus') { m.box(wide, 1.25, long, 0, 0.4, 0, W); m.box(wide - 0.06, 0.95, long - 0.12, 0, 1.65, 0, glass); m.box(wide, 0.35, long, 0, 2.6, 0, W); }
  else if (kind === 'pickup') { m.box(wide, 0.72, long, 0, 0.35, 0, W); cab(0.35, 1.9, 1.07, 0.68, 0.3); m.sheet([[-0.8, -2.4], [0.8, -2.4], [0.8, -0.7], [-0.8, -0.7]], 1.085, bed); }
  else { m.box(wide, 0.62, long, 0, 0.3, 0, W); cab(-0.2, 2.5, 0.92, 0.56, 0.5); }
  const least = m.colors.length;
  under();
  const plain = m.colors.length, axle = long / 2 - (kind === 'bus' ? 2 : 0.85), high = kind === 'bus' ? 0.95 : kind === 'pickup' ? 0.78 : 0.66;
  for (const z of [-axle, axle]) m.box(wide + 0.06, high, kind === 'bus' ? 0.95 : 0.66, 0, 0, z, tyre);
  for (const x of [-1, 1]) for (const [z, color] of [[long / 2 + 0.01, light], [-long / 2 - 0.01, back]] as const) { const u = (wide / 2 - 0.25) * x, y = kind === 'bus' ? 0.75 : 0.62, s = z > 0 ? 1 : -1; m.quad([u - 0.18 * s, y, z], [u + 0.18 * s, y, z], [u + 0.18 * s, y + 0.18, z], [u - 0.18 * s, y + 0.18, z], color); }
  return { model: m, least, plain };
}

/** The cars in view: a draw call for each kind, and none while the lots are out of the picture. */
export class ParkedCars {
  readonly meshes: InstancedMesh[] = [];
  private readonly kinds: { mesh: InstancedMesh; least: number; plain: number; each: { at: Stall; nth: number }[]; places: Float32Array; paints: Float32Array }[];
  private readonly all: number;
  private shown = '';

  /** They are made of the same material as everything solid. */
  constructor(stalls: readonly Stall[], solid: Material) {
    const o = new Object3D(), c = new Color();
    this.all = stalls.length;
    this.kinds = (['car', 'pickup', 'bus'] as const).map((kind) => {
      const { model, least, plain } = parkedShape(kind), each = stalls.flatMap((at, nth) => (at.kind === kind ? [{ at, nth }] : [])), mesh = new InstancedMesh(geometryOf([model]), solid, each.length), places = new Float32Array(each.length * 16), paints = new Float32Array(each.length * 3);
      each.forEach(({ at }, i) => { o.position.set(at.x, 0, at.z); o.rotation.set(0, at.turn, 0); o.scale.setScalar(at.scale ?? 1); o.updateMatrix(); o.matrix.toArray(places, i * 16); c.set(at.color).toArray(paints, i * 3); });
      mesh.setColorAt(0, c);
      // Hardly a shadow falls on a car park, and looking for one costs Low more than the cars do.
      Object.assign(mesh, { receiveShadow: false, frustumCulled: false, visible: false, count: 0 });
      return { mesh, least, plain, each, places, paints };
    });
    this.meshes = this.kinds.map((k) => k.mesh);
  }

  /** How many stand on the lots when they are so full. */
  parked(full: number): number { return Math.round(this.all * full); }

  /** Puts the cars of the moment on those stalls that are in view. */
  show(seen: Seen, full: number, fine: boolean): void {
    const many = this.parked(full), key = `${many} ${seen.x} ${seen.z} ${seen.heading} ${seen.height} ${seen.across}`, close = seen.height < data.far;
    for (const { mesh, least, plain } of this.kinds) mesh.geometry.setDrawRange(0, !fine ? least : close ? Infinity : plain);
    if (key === this.shown) return;
    this.shown = key;
    for (const { mesh, each, places, paints } of this.kinds) {
      let n = 0;
      const to = mesh.instanceMatrix.array, paint = mesh.instanceColor!.array;
      for (let i = 0; i < each.length && each[i]!.nth < many; i++) if (inView(seen, each[i]!.at, 6)) { to.set(places.subarray(i * 16, i * 16 + 16), n * 16); paint.set(paints.subarray(i * 3, i * 3 + 3), n * 3); n++; }
      mesh.count = n; mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    }
  }
}
