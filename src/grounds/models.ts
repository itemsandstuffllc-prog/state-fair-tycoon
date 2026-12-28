import type { Model, Vec } from './model.ts';
import data from './models.json';

/** One baked model, as tools/models writes it. A thing that stands still has one pose. Any other pose would hold only what differs from the first. */
interface Baked { parts: Record<string, number[]>; poses: { name: string; points: number[] }[] }

const MODELS = data.models as unknown as Record<string, Baked>, known = new Map<string, Vec[]>();

/** How many triangles a baked model has. */
export const trianglesOf = (name: string): number => Object.values(MODELS[name]!.parts).reduce((n, ids) => n + ids.length / 3, 0);

/** The corners of a model in one pose, in metres. Each is worked out once. */
function cornersIn(name: string, pose: number): Vec[] {
  const key = `${name} ${pose}`, old = known.get(key), { poses } = MODELS[name]!, first = poses[0]!.points, own = poses[pose]!.points;
  if (old) return old;
  const at = (i: number): number => (first[i]! + (pose ? own[i]! : 0)) * data.unit, corners = Array.from({ length: first.length / 3 }, (_, i): Vec => [at(i * 3), at(i * 3 + 1), at(i * 3 + 2)]);
  known.set(key, corners);
  return corners;
}

/** Draws a baked model in one of its poses, with a colour for each of its parts. It stands at the origin and looks along +z. */
export function drawBaked(m: Model, name: string, pose: number, colors: Readonly<Record<string, string>>): void {
  const corners = cornersIn(name, pose);
  for (const [part, ids] of Object.entries(MODELS[name]!.parts)) {
    const color = colors[part];
    if (!color) throw new Error(`the ${part} of the ${name} has no colour`);
    for (let i = 0; i < ids.length; i += 3) m.tri(corners[ids[i]!]!, corners[ids[i + 1]!]!, corners[ids[i + 2]!]!, color);
  }
}
