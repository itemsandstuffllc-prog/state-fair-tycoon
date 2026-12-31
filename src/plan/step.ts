/** One step down (-1) or up (1) from a value, inside a range. It never passes over `stop`, a value of its own that may lie between two steps, so a player can always step back to it. */
export function stepped({ by, least, most }: { by: number; least: number; most: number }, value: number, way: -1 | 1, stop: number): number {
  const at = value / by, next = way > 0 ? (Math.floor(at + 1e-9) + 1) * by : (Math.ceil(at - 1e-9) - 1) * by;
  if ((way > 0 && value >= most) || (way < 0 && value <= least)) return value;
  const crosses = way > 0 ? stop > value && stop < next : stop < value && stop > next;
  return crosses ? stop : Math.min(most, Math.max(least, next));
}
