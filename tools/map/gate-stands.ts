import type { GroundsMap, Row } from '../../src/grounds/map.ts';
import data from './gate-stands.json';

/** Moves some food lots to the ground behind the main gate. The number of lots and the number of each kind stay, and so does the order of the rows that were there. */
export function withGateStands<M extends Pick<GroundsMap, 'foodLots'>>(map: M): M {
  const zone = 'gate-plaza';
  for (const { from, id } of data.rows) if (!map.foodLots.some((r) => r.id === from)) throw new Error(`no row ${from} to take the lots of ${id} from`);
  return { ...map, foodLots: map.foodLots.flatMap((row): Row[] => {
    const mine = data.rows.filter((r) => r.from === row.id).map(({ from: _, line, ...r }): Row => ({ ...row, ...r, zone, line: line as [number, number][] }));
    return [{ ...row, count: row.count - mine.reduce((n, r) => n + r.count, 0) }, ...mine];
  }) };
}
