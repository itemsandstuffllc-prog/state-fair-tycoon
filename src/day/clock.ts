import { TUNABLES } from '@sim/tunables.ts';
import { DAY } from './settings.ts';

/** How many hours a fair day has. */
export const FAIR_HOURS: number = TUNABLES.calendar.hours;

/** The clock time the gates open, on the 24 hour clock. */
export const FIRST_HOUR: number = TUNABLES.calendar.firstHour;

/** The fair's clock. The hour counts from opening, so 0 is 9:00 and 14 is 23:00. */
export interface DayClock { hour: number; speed: number; playing: boolean }

/** A clock at 9:00, waiting to be started. */
export const newClock = (): DayClock => ({ hour: 0, speed: DAY.speeds[0]!, playing: false });

/** Moves the clock on by some real seconds. It stands still while paused and stops for good at 23:00. */
export function tickClock(clock: DayClock, seconds: number): DayClock {
  if (!clock.playing) return clock;
  const hour = Math.min(FAIR_HOURS, clock.hour + (Math.max(0, seconds) * clock.speed) / DAY.secondsPerHour);
  return { ...clock, hour, playing: hour < FAIR_HOURS };
}

/** How many hours the simulation should have played by a time. An hour is played as the clock enters it, so none are at 9:00 sharp. */
export const hoursDue = (hour: number): number => Math.min(FAIR_HOURS, Math.ceil(hour));

/** How far a time is into its hour, from 0 to 1. On the hour it is 1: the hour just gone is complete. */
export const inHour = (hour: number): number => (hour <= 0 ? 0 : hour - Math.ceil(hour) + 1);
