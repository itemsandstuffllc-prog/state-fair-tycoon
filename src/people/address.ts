import { CROWD } from './settings.ts';

/** What the page's address asks for. */
export interface Asked { people: number; clothes: boolean; motion?: boolean; night: boolean; seed: number; time?: number; height?: number; at?: [number, number]; turn?: number }

/** Reads the page's address. What it does not say, or says wrongly, is left as the page has it. The number of people goes to the nearest the page offers. */
export function readAddress(query: string): Asked {
  const q = new URLSearchParams(query), number = (name: string): number | undefined => { const text = q.get(name); return text && Number.isFinite(Number(text)) ? Number(text) : undefined; }, people = number('people') ?? CROWD.start.people, seed = number('seed'), time = number('time'), height = number('height'), turn = number('turn'), motion = q.get('motion'), [x, z] = (q.get('at') ?? '').split(',').map((v) => (v === '' ? NaN : Number(v)));
  return {
    people: CROWD.counts.reduce((a, b) => (Math.abs(b - people) < Math.abs(a - people) ? b : a)), clothes: q.get('clothes') !== '0', night: q.get('night') === '1',
    seed: seed !== undefined && Number.isInteger(seed) && seed >= 0 ? seed : CROWD.seed,
    ...(motion === '1' || motion === '0' ? { motion: motion === '1' } : {}), ...(time !== undefined && time >= 0 ? { time } : {}), ...(height !== undefined && height > 0 ? { height } : {}),
    ...(turn !== undefined && Number.isInteger(turn) ? { turn } : {}), ...(Number.isFinite(x) && Number.isFinite(z) ? { at: [x, z] as [number, number] } : {}),
  };
}
