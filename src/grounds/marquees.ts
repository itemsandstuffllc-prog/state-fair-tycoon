import { doorSide, lookOf, onSide, place, sideFacing } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { slideOf } from './layout.ts';
import type { Ride } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { boxOf } from './shapes.ts';
import { drawMarquee } from './signs.ts';
import { STYLE } from './style.ts';

/** One of the few signs with bulbs: which landmark it is on, where that stands, and its name from the map. */
export interface Marquee { on: 'dairy' | 'tower' | 'slide'; name: string; at: Point; turn: number }

/** The landmarks that carry a marquee: the dairy building, the first drop tower and the giant slide. Nothing else has one. */
export function marqueesOf(map: GroundsMap, rides: readonly Ride[]): Marquee[] {
  const dairy = map.buildings.find((b) => lookOf(b) === 'dairy-barn'), tower = rides.find((r) => r.kind === 'tower'), slide = map.landmarks.find((l) => l.look === 'giant-slide'), run = slideOf(map), list: Marquee[] = [];
  if (dairy) { const box = boxOf(dairy.polygon); list.push({ on: 'dairy', name: dairy.name, at: [box.x, box.z], turn: box.turn }); }
  // A side of the tower's sign looks straight at the camera at each of its four headings.
  if (tower && map.signs) list.push({ on: 'tower', name: map.signs.dropTower, at: tower.at, turn: (STYLE.camera.heading * Math.PI) / 180 });
  if (slide && run) list.push({ on: 'slide', name: slide.name, at: [run.x, run.z], turn: run.turn });
  return list;
}

/** Draws the marquees on their landmarks. */
export function drawMarquees(p: Parts, map: GroundsMap, marquees: readonly Marquee[]): void {
  const { dairy: d, tower: t, slide: s, rim } = STYLE.marquee;
  for (const { on, name, at, turn } of marquees) place(p, at[0], 0, at[1], turn, () => {
    if (on === 'dairy') {
      const b = map.buildings.find((q) => lookOf(q) === 'dairy-barn')!, box = boxOf(b.polygon);
      onSide(p, box, sideFacing(box, doorSide(b, map)), () => drawMarquee(p, name, d.wide, d.high, d.y, d.z));
    } else if (on === 'tower') {
      for (let k = 0; k < 4; k++) place(p, 0, 0, 0, (k * Math.PI) / 2, () => drawMarquee(p, name, t.wide, t.high, t.y, t.wide / 2, 1));
      p.solid.at(0, 0, 0, Math.PI / 4, () => p.solid.round(t.wide * 0.76, 0, 2, 0, t.y + t.high, 0, rim, 4));
    } else drawMarquee(p, name, s.wide, s.high, STYLE.slide.high + s.over, -STYLE.slide.length / 2 + 2 + s.ahead);
  });
}
