import type { DayState } from '@sim/core/day.ts';
import type { ShowKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { DayClock } from './clock.ts';

// Whether the closing show is in the sky. It is known only from the hour the simulation has played, so nothing here can tell of it any sooner.

/** A closing show that can be seen. */
export type SkyShow = Exclude<ShowKind, 'none'>;

/** What called a show off: the weather of the day, the wind, or grounds that closed before its hour. */
export type CalledOff = 'rain' | 'storm' | 'wind' | 'closed';

/** What the look of the show needs to know about a day. */
interface ShownDay { readonly clock: DayClock; readonly readings: { readonly length: number }; readonly state: DayState }

/** The show that is in the sky at this moment, or null: only while the clock is in the show's hour, that hour has been played, the show went up and the grounds are open. */
export function showNow({ clock, readings, state }: ShownDay): SkyShow | null {
  const { hour } = T.show, { now, inputs } = state, { show } = inputs.policy;
  if (clock.hour <= hour || clock.hour >= hour + 1 || readings.length <= hour) return null;
  return now.show === 'on' && now.closeHour > hour && show !== 'none' ? show : null;
}

/** How far the clock is through the show's hour, from 0 to 1. */
export const showShare = ({ hour }: DayClock): number => Math.min(1, Math.max(0, hour - T.show.hour));

/** What called tonight's show off, in the order the simulation asks, or null when nothing did. */
export function calledOff({ now, inputs }: Pick<DayState, 'now' | 'inputs'>): CalledOff | null {
  const { weather, wind } = inputs.ctx;
  if (now.show !== 'cancelled') return null;
  if (weather === 'rain' || weather === 'storm') return weather;
  return inputs.policy.show === 'drones' && wind < T.show.droneWind ? 'wind' : 'closed';
}
