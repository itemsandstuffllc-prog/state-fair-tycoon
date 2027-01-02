import { random } from '../grounds/shapes.ts';
import { clipNumber, walkFor } from '../people/library.ts';
import data from './acts.json';

// Which clip shows what a figure does. The mixes live in acts.json. Nothing here knows who a guest is: it is told what they do,
// whether anybody is with them, and a number drawn for the purpose. Only the walk asks for the length of the legs, to keep the feet on the ground.

/** Everything a figure can be doing, as the crowd tells it: walking, held up for a moment, in a line, waiting on a ride's own ground, eating, talking, before a stage with an act on, before one with none, at a fence or a landmark, in the shade, at a game, and at the edge of the brick as the parade goes by. */
export const ACTS = ['walk', 'pause', 'line', 'board', 'eat', 'talk', 'stage', 'interval', 'look', 'rest', 'play', 'parade'] as const;
/** One of the things a figure can be doing. */
export type Act = (typeof ACTS)[number];

type Mix = readonly (readonly [clip: number, upTo: number])[];
const mixOf = (shares: Readonly<Record<string, number>>): Mix => { let sum = 0; const all = Object.values(shares).reduce((a, b) => a + b, 0); return Object.entries(shares).map(([name, part]) => [clipNumber(name), (sum += part) / all] as const); };
const MIXES = new Map(Object.entries(data.acts as Record<string, { alone: Record<string, number>; together?: Record<string, number> }>).map(([act, m]) => [act, { alone: mixOf(m.alone), together: mixOf(m.together ?? m.alone) }]));

const PERFORM = mixOf(data.perform.clips);

/** The clip of somebody who sits. It is only for spots that have a seat. */
export const SEATED = clipNumber(data.seated);

/** The clip for something a figure does without walking. Many is how many are in the party, and share a number drawn from 0 to 1. */
export function clipFor(act: Exclude<Act, 'walk'>, many: number, share: number): number {
  const m = MIXES.get(act)!, mix = many > 1 ? m.together : m.alone;
  return (mix.find(([, upTo]) => share < upTo) ?? mix.at(-1)!)[0];
}

/** The clip of a performer who stands on a stage, for a number drawn from 0 to 1. */
export const performFor = (share: number): number => (PERFORM.find(([, upTo]) => share < upTo) ?? PERFORM.at(-1)!)[0];

/** Every clip that a performer may show. */
export const performClips = (): number[] => PERFORM.map(([clip]) => clip);

/** Every clip that something a figure does may show, by name of what it does. */
export const clipsOf = (act: Exclude<Act, 'walk'>): number[] => { const m = MIXES.get(act)!; return [...new Set([...m.alone, ...m.together].map(([clip]) => clip))]; };

/** The walk for a figure's legs at the pace of its party. */
export const walkOf = walkFor;

/** How long a clip is kept before another is drawn, in seconds. */
export const keepFor = (share: number): number => data.for[0]! + (data.for[1]! - data.for[0]!) * share;

/** A number from 0 to 1 for a figure's next choice, from the seed, the figure's number and how many choices it has made. It knows nothing else. */
export const drawFor = (seed: number, figure: number, turn: number): number => { const next = random(Math.imul(seed + 3, 0x9e3779b1) ^ Math.imul(figure + 1, 0x85ebca6b) ^ Math.imul(turn + 1, 0xc2b2ae35)); next(); return next(); };
