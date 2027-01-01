/**
 * One number that stands for everything in some results, to hold them against results from an older version of the code. Two computers can differ in the last digit
 * of a power, so a hash of the digits says "changed" on a second computer when nothing did. Here such a difference moves the number by next to nothing, while
 * any real change, a value of another size or a field more or less, moves it by far more than `NEAR`.
 */
export const NEAR = 1e-8;
/** Whether two fingerprints are of the same results, on this computer or on another. */
export const sameFingerprint = (a: number, b: number): boolean => Math.abs(a - b) < NEAR;

/** Every value and every field name, in order, each with a weight of its own. Large numbers count by their size relative to themselves, small ones as they are. */
export function fingerprint(results: unknown): number {
  let sum = 0, turn = 1;
  const add = (x: number) => { turn = (Math.imul(turn, 1664525) + 1013904223) >>> 0; const w = turn / 2 ** 31 - 1; sum += (w < 0 ? w - 1 : w + 1) * x; };
  const word = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); add(2 + (h >>> 0) / 2 ** 32); };
  const see = (x: unknown): void => {
    if (typeof x === 'number') add(Math.sign(x) * Math.log1p(Math.abs(x)));
    else if (Array.isArray(x)) { word(`[${x.length}`); x.forEach(see); }
    else if (x !== null && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if (v !== undefined) { word(k); see(v); } }
    else word(String(x));
  };
  see(results);
  return sum;
}
