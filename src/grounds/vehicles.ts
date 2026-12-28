import { newParts } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { MAIN } from './rides.ts';
import { STYLE } from './style.ts';

const DARK = '#2b2d33', WOOD = '#a5835c', HAY = '#d9b95f';

/** An old tractor, front toward +z, standing on its wheels round the middle of its rear axle. */
export function tractor(): Parts {
  const p = newParts(), paint = '#2f7f86';
  p.solid.box(1, 0.9, 2.3, 0, 0.9, 1.4, paint);
  p.solid.box(0.9, 0.7, 0.1, 0, 1, 2.58, '#d9dee1');
  p.solid.box(1.1, 0.7, 1.4, 0, 0.7, -0.1, DARK);
  p.solid.box(0.8, 0.2, 0.7, 0, 1.5, -0.2, '#e0a92e'); p.solid.box(0.8, 0.7, 0.15, 0, 1.6, -0.6, '#e0a92e');
  p.solid.bar([0, 1.5, 0.6], [0, 2, 0.35], 0.1, DARK); p.solid.round(0.32, 0.32, 0.08, 0, 1.95, 0.32, DARK, 8);
  p.solid.box(0.16, 1.1, 0.16, 0.3, 1.8, 1.7, DARK);
  for (const x of [-0.95, 0.95]) { p.solid.wheel(0.95, 0.5, x, 0.95, -0.1, DARK, '#e0a92e', 14); p.solid.box(0.6, 0.12, 1.5, x, 1.95, -0.1, paint); }
  for (const x of [-0.75, 0.75]) p.solid.wheel(0.5, 0.32, x, 0.5, 2.1, DARK, '#e0a92e', 12);
  // A flat roof on four posts.
  for (const x of [-0.65, 0.65]) for (const z of [-0.7, 0.6]) p.solid.box(0.08, 1.4, 0.08, x, 1.9, z, DARK);
  p.solid.box(1.7, 0.14, 1.8, 0, 3.25, -0.05, paint, '#f4efe2');
  for (const x of [-0.35, 0.35]) p.glow.box(0.22, 0.22, 0.1, x, 1.5, 2.62, '#fff0c8');
  return p;
}

/** The hay wagon behind it: a flat bed with rails, bales down both sides to sit on, and a bar to the tractor. */
export function wagon(): Parts {
  const p = newParts();
  p.solid.box(2.5, 0.2, 5.6, 0, 1, 0, WOOD, '#c4a478');
  for (const x of [-1.2, 1.2]) { for (const y of [1.6, 2.1]) p.solid.box(0.08, 0.14, 5.6, x, y, 0, '#8a6a4a'); for (const z of [-2.7, -0.9, 0.9, 2.7]) p.solid.box(0.12, 1.2, 0.12, x, 1.1, z, '#8a6a4a'); }
  for (const x of [-0.8, 0.8]) for (const z of [-2, -0.7, 0.6, 1.9]) p.solid.box(0.65, 0.5, 1.15, x, 1.2, z, HAY, '#e8cf7f');
  p.solid.box(1.2, 0.5, 0.65, 0, 1.2, 2.35, HAY, '#e8cf7f');
  for (const z of [-1.8, 1.8]) { p.solid.box(2.2, 0.16, 0.2, 0, 0.5, z, DARK); for (const x of [-1.05, 1.05]) p.solid.wheel(0.5, 0.26, x, 0.5, z, DARK, '#c8402f', 12); }
  p.solid.bar([0, 0.7, 2.7], [0, 0.7, 4.9], 0.14, DARK);
  p.solid.box(0.8, 0.12, 0.3, 0, 0.7, -2.95, WOOD);
  return p;
}

/** A chairlift chair hanging from the cable, facing +z: a bench for two under a hard canopy in the copy's own colour. */
export function chair(): Parts {
  const p = newParts(), s = -STYLE.lift.seat;
  p.solid.bar([0, 0, 0], [0.8, -0.8, -0.25], 0.09, '#33363d'); p.solid.bar([0.8, -0.8, -0.25], [0.75, s, -0.2], 0.09, '#33363d');
  p.solid.box(1.5, 0.12, 0.6, 0, s, 0.1, '#4a4f55'); p.solid.box(1.5, 0.7, 0.1, 0, s + 0.1, -0.25, '#d9dee1');
  p.solid.box(1.4, 0.06, 0.06, 0, s + 0.5, 0.5, '#33363d'); p.solid.box(1.8, 0.14, 1.2, 0, -0.75, 0.05, MAIN);
  return p;
}

/** The big red wheel that lies flat at each end of the chairlift, round its own middle. */
export function liftWheel(): Parts {
  const p = newParts(), r = STYLE.lift.apart, at = (k: number): [number, number, number] => [Math.cos((k * Math.PI) / 4) * r, 0, Math.sin((k * Math.PI) / 4) * r];
  for (let k = 0; k < 8; k++) { p.solid.bar([0, 0, 0], at(k), 0.16, '#c2352b'); p.solid.bar(at(k), at(k + 1), 0.3, '#c2352b'); }
  p.solid.round(0.4, 0.4, 0.5, 0, -0.1, 0, '#2f66a3', 8);
  return p;
}
