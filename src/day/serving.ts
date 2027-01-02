import type { HourCrowd } from '../crowd/numbers.ts';
import type { DayClock } from './clock.ts';
import type { PlacedStand } from './stand-lots.ts';
import type { StandNow } from './stands.ts';

// Which outdoor food stands are open and serving in the hour that the clock is in. All of it is what the simulation has played, so nothing is told any sooner.

/** What is asked of a day. */
interface ServedDay { readonly over: boolean; readonly clock: DayClock; readonly crowds: readonly HourCrowd[]; readonly foodStands: { readonly stands: readonly StandNow[] }; readonly lots: { readonly onLot: readonly (PlacedStand | null)[] } }

/** The lots whose stand sells something in this hour, each with its food. Nobody serves before the gates open or after they close, while a storm keeps everything outdoors shut, in a closed zone, or at a stand that the To fix list names as shut. */
export function servingNow(day: ServedDay): { lot: number; food: string }[] {
  const crowd = day.crowds.at(-1);
  if (!crowd || day.over || day.clock.hour <= 0 || crowd.storm) return [];
  const sells = new Set(day.foodStands.stands.filter((s) => !s.listed && s.hour.sales > 0).map((s) => s.id));
  return day.lots.onLot.flatMap((s, lot) => (s && sells.has(s.id) && !crowd.closed[s.lot!.zone] ? [{ lot, food: s.food }] : []));
}
