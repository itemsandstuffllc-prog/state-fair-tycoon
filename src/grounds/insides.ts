import { BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, Mesh, Object3D } from 'three';
import type { Vector3 } from 'three';
import type { Crowd, Party, Within } from '../crowd/crowd.ts';
import { CROWD } from '../crowd/settings.ts';
import { newParts } from './buildings.ts';
import type { Seen, View } from './camera.ts';
import { Flock } from './flock.ts';
import type { Light } from './ground.ts';
import { drawInside, pensIn } from './insides-draw.ts';
import type { Filled } from './insides-draw.ts';
import { INSIDES, lampsIn, legAt, outOf, roomOn, roomsOf, seatsOf, stayIn } from './insides-plan.ts';
import type { Ask, Leg, Room } from './insides-plan.ts';
import type { GroundsMap, Point } from './map.ts';
import { kitGeometry, material } from './materials.ts';
import { MAIN, SECOND } from './rides.ts';
import { faint } from './roofs.ts';
import { grow, inside, intoBox, random } from './shapes.ts';

// The big buildings open when the view comes close: the roof fades, and what is inside is drawn. All buildings stand in one mesh with the rest of the fair, so the
// roof of the open one is folded away there, and the same roof is drawn by itself for as long as it fades. With no building open nothing of this is drawn, and
// nothing is made for a building before it opens for the first time.

const D = INSIDES;

/** Cuts a triangle at a height: what is under it, and what is over it, each as triangles of nine numbers. */
export function cutAt(t: ArrayLike<number>, high: number): { under: number[]; over: number[] } {
  const under: number[][] = [], over: number[][] = [];
  for (let i = 0; i < 3; i++) {
    const a = [t[i * 3]!, t[i * 3 + 1]!, t[i * 3 + 2]!], j = (i + 1) % 3, b = [t[j * 3]!, t[j * 3 + 1]!, t[j * 3 + 2]!];
    (a[1]! <= high ? under : over).push(a);
    if (a[1]! <= high !== b[1]! <= high) { const k = (high - a[1]!) / (b[1]! - a[1]!), c = [a[0]! + (b[0]! - a[0]!) * k, high, a[2]! + (b[2]! - a[2]!) * k]; under.push(c); over.push(c); }
  }
  const fan = (ring: number[][]): number[] => ring.slice(2).flatMap((c, i) => [...ring[0]!, ...ring[i + 1]!, ...c]);
  return { under: fan(under), over: fan(over) };
}

/** A piece of one mesh that is folded away while a roof is off: where its numbers start, and what they are. */
interface Fold { of: BufferAttribute; from: number; was: Float32Array }

/** What has been made for a building that has been open. */
interface Made { inside: Mesh; plain: number; roof: Mesh; folds: Fold[]; flock: Flock | null; crowd: InstancedMesh | null }

/** Finds what stands over a height inside an outline in a mesh of plain triangles. Whole triangles that reach over it are folded away. Of solid ones the part below comes back as walls, and the part above is the roof. What stands inside the core goes with it: a closed building is drawn from outside only, as boxes put together, and their hidden sides would stand in the room. */
export function unroof(g: BufferGeometry, ring: readonly Point[], high: number, solid: boolean, core: readonly Point[] | null = null): { folds: Fold[]; walls: BufferGeometry | null; roof: BufferGeometry | null } {
  const at = g.getAttribute('position') as BufferAttribute, paint = g.getAttribute('color') as BufferAttribute | undefined, p = at.array as Float32Array, xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const folds: Fold[] = [], low: number[] = [], top: number[] = [], lowInk: number[] = [], topInk: number[] = [];
  let run = -1;
  const end = (to: number): void => { if (run >= 0) folds.push({ of: at, from: run, was: p.slice(run, to) }); run = -1; };
  for (let i = 0; i < p.length; i += 9) {
    const x = p[i]!, z = p[i + 2]!;
    let hit = x > x0 - 30 && x < x1 + 30 && z > z0 - 30 && z < z1 + 30, hidden = false;
    // Something may reach past the walls, so its middle decides.
    if (hit) { const m: Point = [(x + p[i + 3]! + p[i + 6]!) / 3, (z + p[i + 5]! + p[i + 8]!) / 3]; hidden = core !== null && inside(m, core); hit = hidden || (inside(m, ring) && (solid ? Math.max(p[i + 1]!, p[i + 4]!, p[i + 7]!) : (p[i + 1]! + p[i + 4]! + p[i + 7]!) / 3) > high); }
    if (!hit) { end(i); continue; }
    if (run < 0) run = i;
    if (!solid || !paint) continue;
    const { under, over } = cutAt(p.subarray(i, i + 9), high), n = paint.itemSize, k = (i / 3) * n, ink = [paint.array[k]!, paint.array[k + 1]!, paint.array[k + 2]!];
    if (hidden) under.length = 0;
    for (const v of under) low.push(v);
    for (const v of over) top.push(v);
    for (let v = 0; v < under.length; v += 3) lowInk.push(...ink);
    for (let v = 0; v < over.length; v += 3) topInk.push(...ink);
  }
  end(p.length);
  const make = (points: number[], inks: number[]): BufferGeometry => { const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); o.setAttribute('color', new BufferAttribute(new Uint8Array(inks), 3, true)); o.computeVertexNormals(); return o; };
  return { folds, walls: solid ? make(low, lowInk) : null, roof: solid ? make(top, topInk) : null };
}

/** Somebody in a seat of the concert hall, seen from behind and above: shoulders and a head, in colours of their own. */
function sitter(): BufferGeometry { const p = newParts(), { high } = D.seat; p.solid.box(0.4, 0.56, 0.26, 0, high, 0, MAIN); p.solid.box(0.2, 0.25, 0.22, 0, high + 0.58, 0.02, SECOND); return kitGeometry(p); }

/** All the insides of the fair. */
export class Insides {
  /** What is drawn of them now. */
  readonly group = new Group();
  readonly rooms: readonly Room[];
  /** How far the roof of the open building has faded, from 0 for solid to 1. */
  faded = 0;
  /** The building that is open or on its way, by its place in the list, or -1. */
  open = -1;
  /** The building whose roof is off and not on its way back, by its id, or null. */
  opened: string | null = null;
  /** How many of the parts of a building are drawn: all of them, or only the plain ones on Low. */
  plain = false;
  /** How many people sit in the concert hall, and for how many hours its doors have been open, or null. */
  concert: { people: number; since: number; day: number } | null = null;
  private readonly whole: readonly BufferGeometry[];
  private readonly solid: BufferGeometry;
  private readonly fills: ReadonlyMap<string, Filled>;
  private readonly worn: boolean;
  private readonly seed: number;
  private readonly changed: () => void;
  private readonly show: { value: number[] };
  private readonly made = new Map<number, Made>();
  /** The stays of the parties that are in the open building, by their number. */
  private readonly stays = new Map<number, { from: number; legs: Leg[] }>();

  /** Takes the mesh that all buildings are in and the others that have parts of them. Lids is how many roofs the stages have, since the same shader draws these. Fills says what is in each building. */
  constructor(map: GroundsMap, solid: BufferGeometry, others: readonly BufferGeometry[], fills: ReadonlyMap<string, Filled>, { worn, seed, lids, changed }: { worn: boolean; seed: number; lids: number; changed: () => void }) {
    this.rooms = roomsOf(map); this.solid = solid; this.whole = others; this.fills = fills; this.worn = worn; this.seed = seed; this.changed = changed;
    this.show = { value: Array<number>(Math.max(1, lids)).fill(1) };
  }

  /** The building that is open now, or null. */
  get room(): Room | null { return this.rooms[this.open] ?? null; }

  /** True while an act is on in the open building. */
  get act(): boolean { return !!this.room?.stage && this.concert !== null && this.concert.since >= D.concert.after; }

  /** Lets some seconds go by with the view where it is. Gives back what changed: nothing, the roof on its way, or which roofs are on as well, for the picture of the shadows and the lamps. */
  watch(view: View, aspect: number, seconds: number, ask?: Ask): { moved: boolean; turned: boolean } {
    const to = roomOn(this.rooms, view, aspect, this.open, ask), was = this.faded, open = this.open;
    this.opened = this.rooms[to]?.id ?? null;
    // One roof comes back before the next one goes.
    if (to !== this.open && this.faded <= 0) { if (this.open >= 0) this.close(); if (to >= 0) this.openUp(to); }
    const by = seconds / D.seconds;
    if (this.open >= 0) this.faded = to === this.open ? Math.min(1, this.faded + by) : Math.max(0, this.faded - by);
    if (this.open >= 0 && this.faded <= 0 && to !== this.open) { this.close(); if (to >= 0) this.openUp(to); }
    const f = this.faded, m = this.made.get(this.open);
    this.show.value[0] = 1 - f * f * (3 - 2 * f);
    if (m) { m.roof.visible = f < 1; m.roof.castShadow = f <= 0.5; }
    return { moved: was !== f || open !== this.open, turned: open !== this.open || was > 0.5 !== f > 0.5 };
  }

  /** Folds the roof of a building away and puts in what stands there. */
  private openUp(k: number): void {
    const m = this.made.get(k) ?? this.make(k);
    this.open = k; this.faded = 0;
    this.fold(m, true);
    this.group.add(m.inside, m.roof, ...(m.flock?.meshes ?? []));
    this.seat(m);
  }

  /** Gives the concert hall its audience, thinner on Low. */
  private seat(m: Made): void {
    const room = this.room!, seats = this.fills.get(room.id)?.seats, each = this.plain ? D.concert.low : 1;
    if (!room.stage || !seats) return;
    if (m.crowd?.userData.each !== each) { if (m.crowd) { this.group.remove(m.crowd); m.crowd.geometry.dispose(); m.crowd.dispose(); } m.crowd = this.sitters(room, seats, each); }
    this.group.add(m.crowd!);
  }

  /** Puts the roof back. */
  private close(): void {
    this.fold(this.made.get(this.open)!, false);
    this.group.clear(); this.stays.clear();
    this.open = -1; this.faded = 0;
  }

  private fold(m: Made, away: boolean): void {
    for (const { of, from, was } of m.folds) {
      if (away) (of.array as Float32Array).fill(0, from, from + was.length); else (of.array as Float32Array).set(was, from);
      of.addUpdateRange(from, was.length); of.needsUpdate = true;
    }
  }

  private make(k: number): Made {
    const room = this.rooms[k]!, fill = this.fills.get(room.id) ?? {}, about = (by: number): Point[] => grow(room.walls, by).map((p) => outOf(p, room.box)), outline = about(room.over), core = room.floor ? about(-D.wall.thick - 0.05) : null, p = newParts(), fine = newParts(), pens = pensIn(room);
    drawInside(p, fine, room, fill, this.worn);
    const { folds, walls, roof } = unroof(this.solid, outline, room.cut, true, core), kit = kitGeometry(p, fine), own = new Mesh(joined(walls!, kit), material('mixed', { paint: 'still' })), lid = new Mesh(roof!, faint('solid', this.show.value.length, this.show));
    roof!.setAttribute('stage', new BufferAttribute(new Float32Array(roof!.getAttribute('position').count), 1));
    for (const g of this.whole) folds.push(...unroof(g, outline, room.cut, false, core).folds);
    own.castShadow = own.receiveShadow = lid.receiveShadow = true;
    own.frustumCulled = lid.frustumCulled = false;
    lid.renderOrder = 1;
    const made: Made = { inside: own, plain: walls!.getAttribute('position').count + (p.solid.triangles + p.glow.triangles + p.glass.triangles) * 3, roof: lid, folds, flock: pens.some((q) => q.kinds.length) ? new Flock(pens, this.seed + k, 'realistic', this.changed) : null, crowd: null };
    this.made.set(k, made);
    return made;
  }

  /** Everybody who can sit in the hall, or one of so many, in the order in which the seats fill. Who somebody is and what they wear are even draws that know nothing of the seat. */
  private sitters(room: Room, seats: number, each: number): InstancedMesh {
    const list = seatsOf(room, seats).filter((_, i) => i % each === 0), g = sitter(), mesh = new InstancedMesh(g, material('mixed', { paint: 'moving' }), list.length), o = new Object3D(), c = new Color(), { skin, hair, tops } = CROWD.looks, next = random(this.seed * 31 + 5), pick = (from: readonly string[]): string => from[Math.floor(next() * from.length)]!;
    const tints = [new Float32Array(list.length * 3), new Float32Array(list.length * 3)];
    // From behind it is the hair that is seen.
    const turn = room.box.turn - room.stage!.face * (Math.PI / 2), heads = [...hair, ...skin.slice(0, 2)];
    list.forEach((at, i) => { const [x, z] = outOf(at, room.box), size = 0.9 + next() * 0.16; o.position.set(x, (1 - size) * D.seat.high, z); o.rotation.set(0, turn + (next() - 0.5) * 0.3, 0); o.scale.setScalar(size); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); c.set(pick(tops)).toArray(tints[0]!, i * 3); c.set(pick(heads)).toArray(tints[1]!, i * 3); });
    g.setAttribute('tintA', new InstancedBufferAttribute(tints[0]!, 3)); g.setAttribute('tintB', new InstancedBufferAttribute(tints[1]!, 3));
    mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.userData.each = each;
    return mesh;
  }

  /** Puts what moves in the open building where it is now: its animals, and the people in the seats of the hall. */
  pose(seconds: number, seen: Seen, sun: Vector3, night: boolean, still: boolean): void {
    const m = this.made.get(this.open);
    if (!m) return;
    m.inside.geometry.setDrawRange(0, this.plain ? m.plain : Infinity);
    m.flock?.pose(seconds, seen, sun, night, still);
    if (m.crowd && m.crowd.userData.each !== (this.plain ? D.concert.low : 1)) this.seat(m);
    // The seats fill as the doors open.
    if (m.crowd) { m.crowd.count = this.concert ? Math.round((this.concert.people * Math.min(1, this.concert.since / D.concert.fill)) / m.crowd.userData.each) : 0; m.crowd.visible = m.crowd.count > 0; }
  }

  /** The lamps of the open building. */
  get lamps(): Light[] { return this.room ? lampsIn(this.room, this.act) : []; }

  /** The stage that the band plays on while an act is on and can be seen, or null. */
  get band(): Crowd['band'] {
    const { room } = this, s = room?.stage;
    if (!room || !s || !this.act) return null;
    const [x, z] = outOf([(s.from + s.to) / 2, 0], room.box);
    return { deck: { x, z, turn: room.box.turn + s.face * (Math.PI / 2), high: D.stage.high, wide: s.half * 1.3, deep: s.to - s.from }, number: this.concert!.day };
  }

  /** The guests in the open building, for the crowd, which draws them with everybody else. Null with every roof on, and in the hall while its people sit: they are those in the seats. */
  get guests(): Within | null { return this.room && !(this.room.stage && this.concert) ? this.within : null; }

  private readonly within: Within = {
    has: ({ kind, id }) => this.room !== null && kind === 'hall' && id.slice(0, id.lastIndexOf('-')) === this.room.id,
    at: (p, now) => this.spotOf(p, now),
  };

  private spotOf(p: Party, now: number): { x: number; z: number; turn: number; walks: boolean } {
    const room = this.room!, s = p.place!.at;
    let stay = this.stays.get(p.id);
    if (!stay || stay.from !== p.t0) this.stays.set(p.id, stay = { from: p.t0, legs: stayIn(room, intoBox([s.x + Math.sin(s.turn) * CROWD.places.inside, s.z + Math.cos(s.turn) * CROWD.places.inside], room.box), p.id, p.t1 - p.t0, p.pace) });
    const { at, walks, way } = legAt(stay.legs, now - p.t0), [x, z] = outOf(at, room.box);
    return { x, z, turn: room.box.turn + way, walks };
  }
}

/** Two pieces of geometry as one: walls of plain triangles first, and then a kit with its parts. */
function joined(walls: BufferGeometry, kit: BufferGeometry): BufferGeometry {
  const g = new BufferGeometry(), a = walls.getAttribute('position').count, b = kit.getAttribute('position').count, size = kit.getAttribute('color').itemSize;
  for (const name of ['position', 'normal'] as const) { const list = new Float32Array((a + b) * 3); list.set(walls.getAttribute(name).array as Float32Array); list.set(kit.getAttribute(name).array as Float32Array, a * 3); g.setAttribute(name, new BufferAttribute(list, 3)); }
  const ink = new Uint8Array((a + b) * size).fill(255), from = walls.getAttribute('color').array;
  for (let i = 0; i < a; i++) for (let k = 0; k < 3; k++) ink[i * size + k] = from[i * 3 + k]!;
  ink.set(kit.getAttribute('color').array as Uint8Array, a * size);
  const part = new Float32Array(a + b); part.set(kit.getAttribute('part').array as Float32Array, a);
  g.setAttribute('color', new BufferAttribute(ink, size, true)); g.setAttribute('part', new BufferAttribute(part, 1));
  return g;
}
