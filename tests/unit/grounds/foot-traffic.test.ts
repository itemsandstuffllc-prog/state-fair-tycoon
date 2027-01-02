// The simulation plays by a number for the foot traffic past each game stall, worked out once from the source map, before it is pulled closer for the eye. A stall, path, hut, ride or food row that moves makes the numbers stale.
import { expect, test } from 'vitest';
import { footTraffic, readPage } from '@sim/runners/foot_traffic.ts';
import { TUNABLES } from '@sim/tunables.ts';

test('the foot traffic in the simulation is what the map gives (if not: run node src/runners/foot_traffic.ts in sim/ and copy the numbers over)', async () => {
  expect(Object.fromEntries(footTraffic(await readPage()).map((s) => [s.id, s.traffic]))).toEqual(TUNABLES.games.traffic);
});
