import { roofTop } from './buildings.ts';
import { groundAt, headingOf } from './camera.ts';
import type { CameraSettings, Screen, View } from './camera.ts';
import { stallGround } from './games.ts';
import { stallsOf, standsOf } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { cornersOf } from './pens.ts';
import { centroid, grow, inside } from './shapes.ts';
import { standGround, standLook } from './stands.ts';
import type { GradeOf } from './stands.ts';
import { STANDS } from './style.ts';

// What a press on the map meets. The camera looks down on the grounds, so the line of sight through a pixel first passes over what stands nearer and ends on
// the ground behind it. The first thing it goes into is the one that is seen there.

/** Something on the map that a press can meet: a stand or an empty lot by its place in the count of lots, a game stall by its own, or a hall by the id of its building. */
export interface Target { kind: 'stand' | 'empty' | 'stall' | 'hall'; key: number | string; x: number; z: number; ring: readonly Point[]; high: number }

/** The outline of a target on the ground, with some room round it. */
export const ringOf = (t: Target, room = 0): readonly Point[] => (room > 0 ? grow(t.ring, room) : t.ring);

/** Everything on a map that a press can meet, with the stands of a fair on their lots. `halls` are the buildings that have stands inside. */
export function targetsOf(map: GroundsMap, gradeOf: GradeOf, halls: readonly string[]): Target[] {
  const { high, stall } = STANDS.press, patch = (x: number, z: number, turn: number, wide: number, back: number, front: number): Point[] => { const m = (back + front) / 2; return cornersOf({ x: x + Math.sin(turn) * m, z: z + Math.cos(turn) * m, turn, wide, deep: front - back }); };
  return [
    ...map.foodLots.flatMap((row) => standsOf(row, map)).map((s, i): Target => {
      const grade = gradeOf(i), k = s.scale ?? 1, { wide, back, front } = grade === null ? { wide: STANDS.empty.wide, back: -STANDS.empty.deep / 2, front: STANDS.empty.deep / 2 } : standGround(standLook(i, grade).type);
      return { kind: grade === null ? 'empty' : 'stand', key: i, x: s.x, z: s.z, ring: patch(s.x, s.z, s.turn, wide * k, back * k, front * k), high: grade === null ? 0 : high * k };
    }),
    ...stallsOf(map).map((s, i): Target => { const { wide, back, front } = stallGround(s.kind); return { kind: 'stall', key: i, x: s.x, z: s.z, ring: patch(s.x, s.z, s.turn, wide, back, front), high: stall }; }),
    ...map.buildings.filter((b) => halls.includes(b.id)).map((b): Target => { const [x, z] = centroid(b.polygon); return { kind: 'hall', key: b.id, x, z, ring: b.polygon, high: roofTop(b) }; }),
  ];
}

/** What is seen at a pixel, or null for open ground. `slack` is how many pixels a finger may miss by. From far off, where the names of the zones show, it is always null. */
export function pressedAt(targets: readonly Target[], view: View, at: Point, screen: Screen, s: CameraSettings, slack = 0): Target | null {
  const { far, step } = STANDS.press;
  if (view.height > far) return null;
  const [gx, gz] = groundAt(view, at, screen, s), a = headingOf(view, s), lean = 1 / Math.tan((s.pitch * Math.PI) / 180);
  for (const room of slack > 0 ? [0, (slack * view.height) / screen.height] : [0]) {
    const list = targets.map((t) => ({ t, ring: ringOf(t, room) }));
    for (let y = Math.ceil(Math.max(0, ...targets.map((t) => t.high)) / step) * step; y >= 0; y -= step) {
      const p: Point = [gx + Math.sin(a) * y * lean, gz + Math.cos(a) * y * lean], hit = list.find(({ t, ring }) => y <= t.high && inside(p, ring));
      if (hit) return hit.t;
    }
  }
  return null;
}
