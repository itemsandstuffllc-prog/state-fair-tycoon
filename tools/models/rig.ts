// Turns an animal with bones into the game's own data: its mesh once, with a bone for each corner, and its clips as the bones' places and turns. Reads no files.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Clip, Picture, Rigged } from './glb.ts';

/** The only clips that may be baked. */
export const ALLOWED: readonly string[] = ['Idle', 'Walk', 'Eat', 'Call'];

/** One baked clip. The moves are whole numbers: for each bone its place (3) and its turn (4), each as a run along the frames, and each number only what it differs from the one before. */
export interface BakedClip { seconds: number; frames: number; moves: number[] }

/** One baked animal, scaled, in whole numbers of the file's units. */
export interface BakedAnimal {
  /** Metres a second it must go forward while it walks, so that no foot slides. */
  speed: number;
  /** The bones' own places in the rest pose, three numbers for each. */
  bones: number[];
  /** The bone of a part that some animals go without, such as a bell. */
  extra?: number;
  /** One line for each colour cell in use: that cell's colour in each palette. */
  colors: string[][];
  /** Each corner's place from its bone, its bone and its colour line. The places only hold what differs from the corner before. */
  points: number[]; of: number[]; ink: number[];
  /** Three corners for each triangle, counted back from the next corner that no triangle has had yet, which is 0. Small parts come last. */
  faces: number[];
  /** How many numbers of the faces make the lighter animal. */
  light: number;
  /** The most room it takes in any frame of any clip: behind, ahead and to each side of where it stands, and its height. */
  room: { back: number; front: number; side: number; high: number };
  /** The seconds of the eating clip between which its head is down, and how far ahead its mouth then is. */
  graze: { from: number; to: number; ahead: number };
  clips: Record<string, BakedClip>;
}

/** What to make of one animal. Speed is the pack's own walking speed, before scaling. Small takes the place of the common one. */
export interface RigRecipe { scale: number; speed: number; extra?: string; small?: number }
/** The units of the whole numbers, how often clips are sampled, how far the surface may move as triangles are saved, in the file's metres, and how small a part must be to be left out of the lighter animal, as a share of its height. Parts in the colours to keep, and those on the bones of the legs, are never left out. */
export interface RigUnits { unit: number; turn: number; rates: Record<string, number>; slack: number; small: number; keep: string[]; legs: string }

/** Finds a clip. Throws for a clip that is not allowed, whether the file has it or not. */
export function clipOf(clips: readonly Clip[], name: string): Clip {
  if (!ALLOWED.includes(name)) throw new Error(`the clip ${name} may not be baked`);
  const clip = clips.find((c) => c.name === name);
  if (!clip) throw new Error(`there is no clip named ${name}`);
  return clip;
}

/** The colour of a palette at a place on it, as #rrggbb. The first number runs across and the second down, both from 0 to 1. */
export function colorAt(p: Picture, u: number, v: number): string {
  const x = Math.min(p.width - 1, Math.max(0, Math.floor(u * p.width))), y = Math.min(p.height - 1, Math.max(0, Math.floor(v * p.height))), i = (y * p.width + x) * 3;
  return `#${[0, 1, 2].map((k) => p.dots[i + k]!.toString(16).padStart(2, '0')).join('')}`;
}

/** Where every node is at a second of a clip, or at rest without one, in the file's own metres. */
export function nodesAt(file: Rigged, clip: Clip | null, second: number): Matrix4[] {
  const at = file.nodes.map((n) => ({ place: new Vector3(...(n.translation ?? [0, 0, 0])), turn: new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), size: new Vector3(...(n.scale ?? [1, 1, 1])) }));
  for (const { node, path, times, values } of clip?.tracks ?? []) {
    let i = 0;
    while (i < times.length - 2 && second > times[i + 1]!) i++;
    const j = Math.min(i + 1, times.length - 1), t = j === i ? 0 : Math.min(1, Math.max(0, (second - times[i]!) / (times[j]! - times[i]!)));
    if (path === 'rotation') at[node]!.turn.fromArray(values, i * 4).slerp(new Quaternion().fromArray(values, j * 4), t);
    else at[node]![path === 'scale' ? 'size' : 'place'].fromArray(values, i * 3).lerp(new Vector3().fromArray(values, j * 3), t);
  }
  const own = at.map(({ place, turn, size }) => new Matrix4().compose(place, turn, size)), out: Matrix4[] = [], parent = new Map<number, number>();
  file.nodes.forEach((n, i) => n.children?.forEach((c) => parent.set(c, i)));
  const find = (i: number): Matrix4 => (out[i] ??= parent.has(i) ? find(parent.get(i)!).clone().multiply(own[i]!) : own[i]!.clone());
  own.forEach((_, i) => find(i));
  return out;
}

/** A loose mesh: corners that are shared where their place, bone and colour are the same. */
interface Loose { points: Vector3[]; of: number[]; ink: number[]; faces: [number, number, number][] }

/** The parts of a mesh: the triangles that hang together. */
function partsOf(m: Loose): [number, number, number][][] {
  const up = m.points.map((_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, parts = new Map<number, [number, number, number][]>();
  for (const [a, b, c] of m.faces) { up[top(a)] = top(b); up[top(b)] = top(c); }
  for (const f of m.faces) { const k = top(f[0]); if (!parts.has(k)) parts.set(k, []); parts.get(k)!.push(f); }
  return [...parts.values()];
}

/** The same part with fewer triangles and the same shape. Corners are drawn together one by one, the least missed first, as long as the surface and its edge move no more than slack, in metres. */
export function thinned(points: readonly Vector3[], faces: readonly [number, number, number][], slack: number): [number, number, number][] {
  type Sum = Float64Array;
  const out = faces.map((f) => [...f] as [number, number, number]), sums = new Map<number, Sum>(), near = new Map<number, Set<[number, number, number]>>(), sides = new Map<string, [number, number, Vector3] | null>(), e = new Vector3(), f = new Vector3();
  const normal = ([a, b, c]: readonly [number, number, number], v: Vector3): Vector3 => v.crossVectors(e.subVectors(points[b]!, points[a]!), f.subVectors(points[c]!, points[a]!));
  // How far a place is from a set of planes, squared and added up.
  const add = (i: number, n: Vector3, at: Vector3): void => { const d = -n.dot(at), v = [n.x, n.y, n.z, d], s = sums.get(i) ?? new Float64Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s[r * 4 + c]! += v[r]! * v[c]!; sums.set(i, s); };
  const missed = (a: Sum, b: Sum, p: Vector3): number => { const v = [p.x, p.y, p.z, 1]; let t = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) t += (a[r * 4 + c]! + b[r * 4 + c]!) * v[r]! * v[c]!; return t; };
  for (const face of out) {
    const n = normal(face, new Vector3()).normalize();
    face.forEach((i, k) => { add(i, n, points[i]!); if (!near.has(i)) near.set(i, new Set()); near.get(i)!.add(face); const j = face[(k + 1) % 3]!, key = i < j ? `${i} ${j}` : `${j} ${i}`; sides.set(key, sides.has(key) ? null : [i, j, n]); });
  }
  // The edge of an open part is held by planes that stand on it.
  for (const side of sides.values()) if (side) { const [i, j, n] = side, w = new Vector3().subVectors(points[j]!, points[i]!).cross(n).normalize(); add(i, w, points[i]!); add(j, w, points[i]!); }
  const normals = [new Vector3(), new Vector3()] as const;
  for (;;) {
    let best = slack * slack, pair: [number, number] | null = null;
    for (const [i, mine] of near) for (const j of new Set([...mine].flat())) {
      if (i === j) continue;
      const cost = missed(sums.get(i)!, sums.get(j)!, points[j]!);
      if (cost >= best) continue;
      // No face may turn over or close up, and no two may land on each other.
      const both = [...mine].filter((q) => q.includes(j)), rest = [...mine].filter((q) => !q.includes(j)), shared = [...new Set([...mine].flat())].filter((k) => k !== i && k !== j && [...near.get(j)!].some((q) => q.includes(k)));
      if (shared.length > both.length || rest.some((q) => { const was = normal(q, normals[0]), now = normal(q.map((k) => (k === i ? j : k)) as [number, number, number], normals[1]); return now.length() < 1e-9 || was.dot(now) < 0.9 * was.length() * now.length(); })) continue;
      best = cost; pair = [i, j];
    }
    if (!pair) break;
    const [i, j] = pair, to = sums.get(j)!;
    sums.get(i)!.forEach((v, k) => { to[k]! += v; });
    for (const face of near.get(i)!) { if (face.includes(j)) { for (const k of face) if (k !== i) near.get(k)!.delete(face); out.splice(out.indexOf(face), 1); } else { face[face.indexOf(i)] = j; near.get(j)!.add(face); } }
    near.delete(i);
  }
  return out;
}

/** Bakes one animal from its file and the palettes. */
export function bakeAnimal(file: Rigged, palettes: readonly Picture[], recipe: RigRecipe, units: RigUnits): BakedAnimal {
  const { scale, small = units.small } = recipe, { unit, turn: fine } = units, rest = nodesAt(file, null, 0), names = file.joints.map((j) => file.nodes[j]!.name);
  // The bones in the order of the file, with the part that can come off put last.
  const order = file.joints.map((_, i) => i).sort((a, b) => Number(names[a] === recipe.extra) - Number(names[b] === recipe.extra)), slot = new Map(order.map((joint, i) => [joint, i]));
  if (recipe.extra && !names.includes(recipe.extra)) throw new Error(`there is no bone named ${recipe.extra}`);
  const binds = order.map((j) => new Matrix4().fromArray(file.binds, j * 16)), homes = binds.map((b) => new Vector3().setFromMatrixPosition(b.clone().invert()));
  const m: Loose = { points: [], of: [], ink: [], faces: [] }, known = new Map<string, number>(), cells = new Map<string, number>(), colors: string[][] = [];
  for (const mesh of file.meshes) {
    const parent = file.nodes.findIndex((n) => n.children?.includes(mesh.node)), held = file.joints.indexOf(parent);
    if (!mesh.skinned && held < 0) throw new Error(`the part ${mesh.name} hangs from no bone`);
    const ids = Array.from({ length: mesh.points.length / 3 }, (_, i) => {
      if (mesh.skinned && Math.abs(mesh.weights[i * 4]! - 1) > 1e-6) throw new Error('a corner follows more than one bone');
      const p = new Vector3().fromArray(mesh.points, i * 3), bone = slot.get(mesh.skinned ? mesh.joints[i * 4]! : held)!, looks = palettes.map((q) => colorAt(q, mesh.uvs[i * 2]!, mesh.uvs[i * 2 + 1]!)), look = looks.join();
      if (!mesh.skinned) p.applyMatrix4(rest[mesh.node]!);
      if (!cells.has(look)) { cells.set(look, colors.length); colors.push(looks); }
      const ink = cells.get(look)!, key = `${p.toArray().map((v) => Math.round(v * 5000)).join()} ${bone} ${ink}`, old = known.get(key);
      if (old !== undefined) return old;
      known.set(key, m.points.length);
      m.of.push(bone); m.ink.push(ink);
      return m.points.push(p) - 1;
    });
    for (let i = 0; i < mesh.faces.length; i += 3) { const f = [0, 1, 2].map((k) => ids[mesh.faces[i + k]!]!) as [number, number, number]; if (new Set(f).size === 3) m.faces.push(f); }
  }
  const tall = Math.max(...m.points.map((p) => p.y)), sized = partsOf(m).map((faces) => { const at = faces.flat().map((i) => m.points[i]!), wide = [0, 1, 2].map((k) => { const v = at.map((p) => p.getComponent(k)); return Math.max(...v) - Math.min(...v); }).sort((a, b) => b - a); return { faces: thinned(m.points, faces, units.slack), size: units.keep.includes(colors[m.ink[faces[0]![0]]!]![0]!) ? 1 : wide[1]! / tall }; });
  const legs = new RegExp(units.legs), stays = sized.map((p) => p.size >= small || legs.test(names[order[m.of[p.faces[0]![0]]!]!]!)), big = sized.filter((_, i) => stays[i]).flatMap((p) => p.faces), tiny = sized.filter((_, i) => !stays[i]).flatMap((p) => p.faces), kept: number[] = [], seat = new Map<number, number>(), faces: number[] = [];
  for (const i of [...big, ...tiny].flat()) { const seen = seat.get(i); faces.push(seen === undefined ? 0 : kept.length - seen); if (seen === undefined) seat.set(i, kept.push(i) - 1); }
  const whole = (v: Vector3): number[] => v.toArray().map((n) => Math.round((n * scale) / unit)), own = kept.map((i) => m.points[i]!.clone().sub(homes[m.of[i]!]!));

  const clips: Record<string, BakedClip> = {}, room = { back: 0, front: 0, side: 0, high: 0 }, lows: { at: number; y: number; z: number }[] = [], v = new Vector3();
  for (const name of ALLOWED) {
    const clip = clipOf(file.clips, name), frames = Math.max(2, Math.round(clip.seconds * units.rates[name]!) + 1), rows: number[][] = [];
    for (let f = 0; f < frames; f++) {
      const second = (clip.seconds * f) / (frames - 1), nodes = nodesAt(file, clip, second), row: number[] = [], places: Vector3[] = [], turns: Quaternion[] = [];
      order.forEach((joint, b) => {
        const move = nodes[file.joints[joint]!]!.clone().multiply(binds[b]!), turn = new Quaternion(), size = new Vector3(), at = new Vector3();
        move.decompose(at, turn, size);
        if (size.toArray().some((s) => Math.abs(s - 1) > 1e-3)) throw new Error(`the clip ${name} stretches a bone`);
        at.copy(homes[b]!).applyMatrix4(move);
        // A turn and its opposite are the same. The one nearest the frame before keeps the runs smooth.
        const before = rows.at(-1)?.slice(b * 7 + 3, b * 7 + 7) ?? [0, 0, 0, 1];
        if (turn.x * before[0]! + turn.y * before[1]! + turn.z * before[2]! + turn.w * before[3]! < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
        places.push(at); turns.push(turn);
        row.push(...whole(at), ...turn.toArray().map((q) => Math.round(q / fine)));
      });
      rows.push(row);
      let low = { at: second, y: Infinity, z: 0 };
      kept.forEach((i, k) => {
        const b = m.of[i]!;
        v.copy(own[k]!).applyQuaternion(turns[b]!).add(places[b]!).multiplyScalar(scale);
        room.back = Math.max(room.back, -v.z); room.front = Math.max(room.front, v.z); room.side = Math.max(room.side, Math.abs(v.x)); room.high = Math.max(room.high, v.y);
        if (names[order[b]!] === 'Head' && v.y < low.y) low = { at: second, y: v.y, z: v.z };
      });
      if (name === 'Eat') lows.push(low);
    }
    clips[name] = { seconds: +clip.seconds.toFixed(4), frames, moves: rows[0]!.flatMap((_, k) => rows.map((row, f) => row[k]! - (f ? rows[f - 1]![k]! : 0))) };
  }
  // The head is down while it is in the lowest third of its way.
  const least = Math.min(...lows.map((l) => l.y)), most = Math.max(...lows.map((l) => l.y)), down = lows.filter((l) => l.y < least + (most - least) * 0.34), deepest = down.reduce((a, b) => (b.y < a.y ? b : a)), round = (n: number): number => +n.toFixed(3);
  const flat = own.map(whole), extra = recipe.extra === undefined ? {} : { extra: order.length - 1 };
  return {
    speed: +(recipe.speed * scale).toFixed(4), bones: homes.flatMap(whole), ...extra, colors, points: flat.flatMap((p, i) => p.map((n, k) => n - (i ? flat[i - 1]![k]! : 0))), of: kept.map((i) => m.of[i]!), ink: kept.map((i) => m.ink[i]!),
    faces, light: big.length * 3, room: { back: round(room.back), front: round(room.front), side: round(room.side), high: round(room.high) }, graze: { from: round(down[0]!.at), to: round(down.at(-1)!.at), ahead: round(deepest.z) }, clips,
  };
}
