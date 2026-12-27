import { TUNABLES as T } from '../tunables.ts';
import { clamp, normal, pick, stream } from './rng.ts';
import type { DayContext, Weather } from './types.ts';

/** Day 0 is a Wednesday. */
export const dayOfWeek = (day: number): number => (day + 2) % 7;

/** Draws the weather and luck for one season. Depends only on seed and year, never on policy. */
export function seasonContexts(seed: number, year: number): { summer: string; days: DayContext[] } {
  const w = T.weather;
  const s = stream(seed, 'summer', year);
  const summer = w.summers[pick(s, w.summers.map((x) => x.weight))]!;
  const days: DayContext[] = [];
  let previous = -1;
  for (let day = 0; day < T.calendar.seasonDays; day++) {
    const r = stream(seed, 'weather', year, day);
    const repeat = r() < w.persistence;
    const drawn = pick(r, summer.odds);
    const kind = repeat && previous >= 0 ? previous : drawn;
    previous = kind;
    days.push(makeContext(seed, year, day, w.kinds[kind]!));
  }
  return { summer: summer.name, days };
}

/** One day with a chosen kind of weather, used by the season above and by single-day experiments. */
export function makeContext(seed: number, year: number, day: number, weather: Weather): DayContext {
  const w = T.weather;
  const r = stream(seed, 'day', year, day);
  const washoutRoll = r(), startRoll = r(), lengthRoll = r();
  const washout = weather === 'storm' && washoutRoll < w.washoutShare;
  const start = Math.round(w.stormStart[0] + startRoll * (w.stormStart[1] - w.stormStart[0]));
  const length = Math.round(w.stormHours[0] + lengthRoll * (w.stormHours[1] - w.stormHours[0]));
  const luck = stream(seed, 'luck', year, day);
  const demandNoise = clamp(1 + normal(luck) * T.demand.dailyNoiseSd, 0.85, 1.15);
  const concertNoise = clamp(1 + normal(luck) * T.concerts.drawSd, 0.6, 1.4);
  const teenMood = T.zones.names.map(() => Math.exp(normal(luck) * T.tension.moodSd));
  const inc = stream(seed, 'incident', year, day);
  const rolls: number[][] = [];
  for (let h = T.calendar.nightStart; h < T.calendar.hours; h++) rolls.push(Array.from({ length: 18 }, () => inc()));
  return {
    day, dow: dayOfWeek(day), weather, washout,
    stormFrom: weather !== 'storm' ? 99 : washout ? 1 : start,
    stormTo: weather !== 'storm' ? 99 : washout ? 10 : start + length,
    demandNoise, concertNoise, teenMood, wind: stream(seed, 'wind', year, day)(), rolls, press: 0, shifted: 0,
  };
}
