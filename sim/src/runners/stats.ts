export const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const share = (xs: boolean[]): number => (xs.length ? xs.filter(Boolean).length / xs.length : 0);
export function quantile(xs: number[], q: number): number {
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q, lo = Math.floor(i);
  return s.length ? s[lo]! + (s[Math.min(lo + 1, s.length - 1)]! - s[lo]!) * (i - lo) : 0;
}
export const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
