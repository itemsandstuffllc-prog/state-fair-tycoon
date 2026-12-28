/** Finds broken numbers in a result. */

/** Paths of every number in a value that is not finite. Settings such as a storm hour of 99 are ordinary numbers and pass. */
export function notFinite(x: unknown, path = ''): string[] {
  if (typeof x === 'number') return Number.isFinite(x) ? [] : [path];
  if (x === null || typeof x !== 'object') return [];
  return Object.entries(x).flatMap(([k, v]) => notFinite(v, path ? `${path}.${k}` : k));
}
