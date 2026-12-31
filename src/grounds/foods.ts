import data from './foods.json';
import type { Point } from './map.ts';
import type { Model } from './model.ts';
import { flat, oval } from './pieces.ts';

/** What is painted for each food, made of flat pieces. The pictures and which name sells what live in foods.json. */
export const FOODS = data;

/** The name of a food's picture. */
export type Food = keyof typeof data.pictures;

// A plain sign has only the food on it, in the simulation's own words for it.
const sellers = new Map([...Object.entries(data.items).map(([item, food]) => [item.toUpperCase(), food as Food] as const), ...Object.entries(data.sells).flatMap(([food, names]) => names.map((n) => [n, food as Food] as const))]);

/** The food a stand sells, from the name on its sign. A plain sign says it outright. A name that the list does not know gets the first food. */
export const foodOf = (name: string): Food => sellers.get(name.toUpperCase()) ?? 'lemon';

/** Paints a food on a wall that looks along +z, round a spot. The size is half its height. The pieces lie a hair apart, so that none shows through another. */
export function paintFood(m: Model, food: Food, x: number, y: number, z: number, size: number): void {
  (data.pictures[food] as [string, (number | number[])[]][]).forEach(([color, shape], i) => {
    // Four numbers are an oval: its middle, then half its width and height. In the data y runs down, as on a sheet of paper.
    const [a, b, w, h] = shape as number[], ring = typeof shape[0] === 'number' ? oval(a!, -b!, w!, h!, w! * size > 0.12 ? 10 : 6) : (shape as number[][]).map(([p, q]): Point => [p!, -q!]);
    flat(m, ring, [x, y, z + 0.004 * (i + 1)], color, size);
  });
}
