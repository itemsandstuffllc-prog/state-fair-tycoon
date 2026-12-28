import { CROWD } from './settings.ts';

// What helps the eye from far off. A person is a dozen pixels high from the game's usual height, and has to read as one at a glance, by day and at night.
// So with the height of the view everybody is drawn a little larger and fuller, with a firmer shade, lighter clothes and a floor under the light.
// Every number here hangs on the height of the view and on nothing else. None of it may ever know who a person is: the same factors, the same light and the
// same formula for the clothes go to everybody, and the colours of skin and hair are never touched. Near by it all fades out, but for a smaller floor under the light at night.

const A = CROWD.afar;

/** A colour or a light as red, green and blue. */
export type Three = [number, number, number];

/** How far out the view is, from 0 near by to 1 at the usual height and beyond. */
export function farOut(height: number): number { const t = Math.min(1, Math.max(0, (height - A.from) / (A.to - A.from))); return t * t * (3 - 2 * t); }

/** What everybody is drawn with at a view height: how much taller than life and how much wider on top of that, how much firmer the shade, how far the clothes are lifted, from 0 to 1, and the floor under the light by day and at night, as shares of the light of the sky. */
export interface Afar { tall: number; wide: number; shade: number; cloth: number; day: Three; night: Three }

/** What everybody is drawn with at a view height. Night runs from 0 to 1. The clothes are lifted more at night, since pale paving helps by day. */
export function afar(height: number, night = 0): Afar {
  const t = farOut(height), up = (most: number): number => 1 + (most - 1) * t, light = (of: readonly number[]): Three => of.map((v) => v * t) as Three;
  return { tall: up(A.tall), wide: up(A.wide), shade: up(A.shade), cloth: (A.cloth.day + (A.cloth.night - A.cloth.day) * night) * t, day: light(A.day), night: A.nightNear.map((v, i) => v + (A.night[i]! - v) * t) as Three };
}

/** A colour of cloth, lifted by a share from 0 to 1. The whole colour is made brighter by one factor, so it stays the same colour. Dark cloth gains most, and white stays white. */
export function liftCloth(color: Readonly<Three>, lift: number): Three {
  const bright = color[0] * 0.2126 + color[1] * 0.7152 + color[2] * 0.0722;
  return lift <= 0 || bright <= 0 ? [...color] : (color.map((v) => Math.min(1, v * bright ** -lift)) as Three);
}
