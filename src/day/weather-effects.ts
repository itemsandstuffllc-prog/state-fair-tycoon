import { advanceHour } from '@sim/core/day.ts';
import type { DayState, HourChange } from '@sim/core/day.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { formatCount, formatMoney } from '../format.ts';
import data from './zones.json';

/** What the weather did to an hour: guests who rest in the shade, whom it sent indoors, and who went home as a storm began, and what it did to the sales of drinks, of all food and of the rides, in dollars against the same hour in mild weather. */
export interface Effects { guests: number; shade: number; indoors: number; left: number; drinks: number; food: number; rides: number }

/** Works out what the weather did to the last hour played. For the sales the hour is played a second time from the same moment under a normal sky, by the simulation itself, and thrown away again. Null when the weather did nothing. */
export function effectsOf(before: DayState, after: DayState, crowd: HourCrowd, change?: HourChange): Effects | null {
  const { ctx } = after.inputs, h = crowd.hour;
  if (ctx.weather !== 'hot' && ctx.weather !== 'rain' && !crowd.storm) return null;
  const mild = advanceHour({ ...before, inputs: { ...before.inputs, ctx: { ...before.inputs.ctx, weather: 'normal', stormFrom: 99, stormTo: 99 } } }, change).now;
  const food = [0, 1, 2].map((c) => after.now.foodHourly[c]![h]! - mild.foodHourly[c]![h]!);
  return { guests: after.now.hourlyCrowd[h]!, ...(crowd.moved ?? { shade: 0, indoors: 0, left: 0 }), drinks: food[0]!, food: food[0]! + food[1]! + food[2]!, rides: after.now.ridesHourly[h]! - mild.ridesHourly[h]! };
}

const than = (dollars: number): string => `${formatMoney(Math.abs(dollars))} ${dollars > 0 ? 'more' : 'less'} than in mild weather`;

/** One or two plain sentences with the numbers, or null when the weather moved nothing worth a word. Heat is whether it is the heat of the day, barns whether the barns are open, and storm whether it began this hour or goes on. */
export function effectWords(e: Effects, weather: 'hot' | 'rain' | 'storm', { hour, heat = false, barns = true, begins = false }: { hour: number; heat?: boolean; barns?: boolean; begins?: boolean }): string | null {
  const many = (n: number): boolean => n >= Math.max(1, e.guests * data.worth.guests), much = (d: number): boolean => Math.abs(d) >= data.worth.dollars, halls = barns ? 'barns and halls' : 'halls';
  if (weather === 'storm') {
    if (begins) return `A storm hit. ${formatCount(e.left)} guests went home${many(e.indoors) ? ` and ${formatCount(e.indoors)} went indoors` : ''}. Rides and outdoor stands are shut.`;
    return `The storm is still here. ${many(e.indoors) ? `${formatCount(e.indoors)} guests wait in the ${halls}` : 'Few guests are left'}${much(e.food) ? `, and food sales were ${than(e.food)}` : ''}.`;
  }
  if (weather === 'rain') {
    if (hour % 2 && many(e.indoors)) return `Rain keeps ${formatCount(e.indoors)} guests in the ${halls}.${much(e.drinks) ? ` Drink sales were ${than(e.drinks)}.` : ''}`;
    if (much(e.rides)) return `Rain keeps guests off the rides, which took ${than(e.rides)}.`;
    return many(e.indoors) ? `Rain keeps ${formatCount(e.indoors)} guests in the ${halls}.` : much(e.drinks) ? `In the rain drink sales were ${than(e.drinks)}.` : null;
  }
  if (!heat) return much(e.drinks) ? `${hour < T.weather.hotShiftHours[0]! ? 'It is warm already' : 'It is still a warm evening'}. Drink sales were ${than(e.drinks)}.` : null;
  const drinks = much(e.drinks) ? `Drink sales were ${than(e.drinks)}.` : null;
  if (many(e.shade) && (hour % 2 || !drinks)) return `It is hot. ${formatCount(e.shade)} guests rest in the shade${many(e.indoors) ? `, and ${formatCount(e.indoors)} went indoors` : ''}.`;
  if (many(e.indoors)) return `The heat keeps ${formatCount(e.indoors)} guests indoors.${drinks ? ` ${drinks}` : ''}`;
  return drinks && `It is hot. ${drinks}`;
}
